import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const $ = (id) => document.getElementById(id);
const loading = $("loading"), loadBar = $("load-bar"), loadStatus = $("load-status");
const menu = $("menu"), hud = $("hud"), pausePanel = $("pause");
const startBtn = $("start-button");
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9eb6c6);
scene.fog = new THREE.Fog(0x9eb6c6, 90, 330);

const camera = new THREE.PerspectiveCamera(65, innerWidth/innerHeight, .1, 500);
const renderer = new THREE.WebGLRenderer({antialias:false, powerPreference:"low-power"});
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.25));
renderer.shadowMap.enabled = false;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
document.body.appendChild(renderer.domElement);

const hemi = new THREE.HemisphereLight(0xc9e2ff, 0x59634c, 2.0); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffe0b3, 2.2); sun.position.set(-80,120,50); scene.add(sun);

const mat = (color, rough=.85) => new THREE.MeshStandardMaterial({color,roughness:rough});
const asphalt = mat(0x343b40), sidewalk = mat(0x777b79), grass = mat(0x526d49);
const white = mat(0xe8e5d9), yellow = mat(0xe6b73c), dark = mat(0x20272c);
const world = new THREE.Group(); scene.add(world);

function box(w,h,d,material,x,y,z,parent=world){
  const m = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), material);
  m.position.set(x,y,z); m.castShadow=false; m.receiveShadow=false; parent.add(m); return m;
}
function road(x,z,w,d){
  box(w,.12,d,asphalt,x,.02,z);
  if(w>d){
    for(let p=-w/2+5;p<w/2-3;p+=12) box(4,.025,.16,yellow,x+p,.09,z);
  } else {
    for(let p=-d/2+5;p<d/2-3;p+=12) box(.16,.025,4,yellow,x,.09,z+p);
  }
}
function building(x,z,w,d,h,seed){
  const colors=[0x8d9697,0xb5a99a,0x6c777c,0xc0b9a9,0x747b7e,0x9d8f83];
  const base=mat(colors[seed%colors.length]);
  const b=box(w,h,d,base,x,h/2,z);
  // Recessed-looking window bands and roof details add architectural depth.
  const rows=Math.max(2,Math.floor(h/3.2));
  for(let r=0;r<rows;r++){
    const y=1.5+r*3.0;
    if(y>h-1) break;
    const count=Math.max(2,Math.floor(w/2.8));
    for(let i=0;i<count;i++){
      const wx=x-w/2+1.1+i*(w-2.2)/Math.max(1,count-1);
      const winmat=mat((seed+r+i)%4===0?0x293c4b:0x526a75,.35);
      box(.75,1.15,.045,winmat,wx,y,z-d/2-.025);
      box(.75,1.15,.045,winmat,wx,y,z+d/2+.025);
    }
  }
  box(w+.2,.25,d+.2,dark,x,h+.12,z);
  if(seed%3===0) box(w*.45,.8,d*.45,mat(0x737a7b),x,h+.55,z);
}
function makeCity(){
  // A broad street grid with varied building footprints, parks and street furniture.
  road(0,0,260,18); road(0,52,260,16); road(0,-52,260,16);
  road(0,104,260,16); road(0,-104,260,16);
  road(0,0,18,260); road(52,0,16,260); road(-52,0,16,260);
  road(104,0,16,260); road(-104,0,16,260);
  let seed=1;
  for(let gx=-2;gx<=2;gx++) for(let gz=-2;gz<=2;gz++){
    const cx=gx*52, cz=gz*52;
    if(Math.abs(cx)<1&&Math.abs(cz)<1) continue;
    const offsets=[[-15,-15],[15,-15],[-15,15],[15,15]];
    offsets.forEach(([ox,oz],i)=>{
      if((seed+i)%7===0){
        // Small landscaped courtyard with trees.
        box(19,.18,19,grass,cx+ox,0,cz+oz);
        for(let t=0;t<4;t++) makeTree(cx+ox+(t%2?6:-6),cz+oz+(t>1?6:-6));
      } else {
        const w=11+(seed*7%7), d=11+(seed*3%7), h=12+(seed*13%48);
        building(cx+ox,cz+oz,w,d,h,seed++);
      }
    });
  }
  // lamp posts and traffic lights at major intersections
  for(let x=-104;x<=104;x+=52) for(let z=-104;z<=104;z+=52){
    if(Math.abs(x)<1&&Math.abs(z)<1) continue;
    box(.22,5,.22,dark,x+11,2.5,z+11);
    box(2,.16,.16,white,x+12,5,z+11);
  }
}
function makeTree(x,z){
  const trunk=mat(0x59432e), leaves=mat(0x315b3c);
  const t=new THREE.Mesh(new THREE.CylinderGeometry(.22,.32,2,6),trunk);t.position.set(x,1,z);world.add(t);
  const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(1.7,1),leaves);crown.position.set(x,3,z);world.add(crown);
}
makeCity();

// A simple player capsule is only a fallback while the downloadable animated character loads.
const player = new THREE.Group(); scene.add(player);
const fallback = new THREE.Mesh(new THREE.CapsuleGeometry(.42,.95,4,8), mat(0x263b52));
fallback.position.y=1.1; player.add(fallback);
const loader = new GLTFLoader();
let character=null, carModel=null;
const assetUrls = {
  character: "https://threejs.org/examples/models/gltf/Soldier.glb",
  car: "https://threejs.org/examples/models/gltf/ferrari.glb"
};
function report(p,msg){loadBar.style.width=`${p}%`;loadStatus.textContent=msg;}
async function loadCharacter(){
  try{
    const gltf=await loader.loadAsync(assetUrls.character);
    character=gltf.scene; character.scale.setScalar(1.05); character.position.y=0;
    character.traverse(o=>{if(o.isMesh){o.frustumCulled=true;o.castShadow=false;}});
    player.remove(fallback); player.add(character);
    const mixer=new THREE.AnimationMixer(character);
    const clips=gltf.animations;
    const idle=clips.find(c=>/idle/i.test(c.name))||clips[0];
    const walk=clips.find(c=>/walk/i.test(c.name))||clips[0];
    const run=clips.find(c=>/run/i.test(c.name))||walk;
    const actions={idle:mixer.clipAction(idle),walk:mixer.clipAction(walk),run:mixer.clipAction(run)};
    Object.values(actions).forEach(a=>a.play());
    Object.values(actions).forEach(a=>a.enabled=false);
    actions.idle.enabled=true; actions.idle.setEffectiveWeight(1);
    return {mixer,actions};
  }catch(e){console.warn("Character model could not load; using lightweight fallback.",e);return null;}
}
const car = new THREE.Group(); scene.add(car); car.position.set(5,0,8);
function makeFallbackCar(){
  const body=box(2.15,.65,4.2,mat(0x9b2525,.4),0,.85,0,car);
  box(1.65,.75,1.9,mat(0x263d4a,.3),0,1.48,-.25,car);
  for(const x of [-1,1]) for(const z of [-1.35,1.35]){
    const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.43,.43,.28,12),dark);
    wheel.rotation.z=Math.PI/2;wheel.position.set(x, .48,z);car.add(wheel);
  }
}
makeFallbackCar();
async function loadCar(){
  try{
    const gltf=await loader.loadAsync(assetUrls.car);
    carModel=gltf.scene;
    const box3=new THREE.Box3().setFromObject(carModel), size=box3.getSize(new THREE.Vector3());
    const scale=4.5/Math.max(size.x,size.z);
    carModel.scale.setScalar(scale);
    const b2=new THREE.Box3().setFromObject(carModel);
    carModel.position.y=-b2.min.y*scale;
    car.add(carModel);
    // hide primitive car body only after the real model is present
    car.children.filter(c=>c!==carModel).forEach(c=>c.visible=false);
  }catch(e){console.warn("Car model could not load; using detailed fallback vehicle.",e);}
}
const characterPromise=loadCharacter();
const carPromise=loadCar();

const keys={};
let started=false, paused=false, inCar=false, yaw=0, pitch=.22, speed=0, velocity=new THREE.Vector3();
let animData=null, last=performance.now(), toastTimer=0;
const clock=new THREE.Clock();
addEventListener("keydown",e=>{keys[e.code]=true;if(["Space","ArrowUp","ArrowDown"].includes(e.code))e.preventDefault();if(e.code==="Escape"&&started)togglePause();if(e.code==="KeyE"&&started&&!paused)toggleVehicle();});
addEventListener("keyup",e=>keys[e.code]=false);
let dragging=false,lastX=0,lastY=0;
renderer.domElement.addEventListener("mousedown",e=>{dragging=true;lastX=e.clientX;lastY=e.clientY;});
addEventListener("mouseup",()=>dragging=false);
addEventListener("mousemove",e=>{if(!dragging||!started||paused)return;yaw-=(e.clientX-lastX)*.004;pitch=Math.max(-.1,Math.min(.65,pitch+(e.clientY-lastY)*.003));lastX=e.clientX;lastY=e.clientY;});
renderer.domElement.addEventListener("click",()=>{if(started&&!paused)renderer.domElement.requestPointerLock?.();});
document.addEventListener("pointerlockchange",()=>{});
addEventListener("mousemove",e=>{if(document.pointerLockElement===renderer.domElement&&started&&!paused){yaw-=e.movementX*.0025;pitch=Math.max(-.1,Math.min(.65,pitch+e.movementY*.002));}});
function showToast(s){const t=$("toast");t.textContent=s;t.style.opacity=1;clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.style.opacity=0,2300);}
function toggleVehicle(){
  if(!inCar){
    if(player.position.distanceTo(car.position)<5){inCar=true;player.visible=false;$("activity").textContent="Drive around";$("activity-help").textContent="WASD to drive · E to leave the car";$("speed-box").classList.remove("hidden");showToast("You entered the vehicle.");}
    else showToast("Get closer to the red car first.");
  }else{
    inCar=false;player.visible=true;player.position.copy(car.position).add(new THREE.Vector3(2,0,0));speed=0;$("speed-box").classList.add("hidden");$("activity").textContent="Explore the city";$("activity-help").textContent="Walk to your car and press E to drive.";showToast("You left the vehicle.");
  }
}
function togglePause(){paused=!paused;pausePanel.classList.toggle("hidden",!paused);if(paused)document.exitPointerLock?.();}
$("resume-button").onclick=()=>{paused=false;pausePanel.classList.add("hidden");};
$("menu-button").onclick=()=>{paused=false;started=false;pausePanel.classList.add("hidden");hud.classList.add("hidden");menu.classList.remove("hidden");document.exitPointerLock?.();};
startBtn.onclick=()=>{started=true;menu.classList.add("hidden");hud.classList.remove("hidden");renderer.domElement.requestPointerLock?.();showToast("Welcome to the city. Find the red car.");};

function update(dt){
  if(!started||paused)return;
  const forward=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));
  const right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
  if(inCar){
    const accel=(keys.KeyW?1:0)-(keys.KeyS?1:0);
    speed+=accel*dt*18; speed*=Math.pow(.985,dt*60);
    speed=Math.max(-12,Math.min(42,speed));
    if(keys.Space)speed*=Math.pow(.92,dt*60);
    car.rotation.y += ((keys.KeyA?1:0)-(keys.KeyD?1:0))*dt*(.9+Math.abs(speed)*.025)*Math.sign(speed||1);
    const dir=new THREE.Vector3(-Math.sin(car.rotation.y),0,-Math.cos(car.rotation.y));
    car.position.addScaledVector(dir,speed*dt);
    car.position.x=THREE.MathUtils.clamp(car.position.x,-122,122);car.position.z=THREE.MathUtils.clamp(car.position.z,-122,122);
    $("speed").textContent=String(Math.round(Math.abs(speed)*3.2)).padStart(3,"0");
  }else{
    let move=new THREE.Vector3();
    if(keys.KeyW)move.add(forward);if(keys.KeyS)move.sub(forward);
    if(keys.KeyD)move.add(right);if(keys.KeyA)move.sub(right);
    if(move.lengthSq()>0){
      move.normalize();const run=keys.ShiftLeft||keys.ShiftRight;
      player.position.addScaledVector(move,dt*(run?9:5));
      player.rotation.y=Math.atan2(-move.x,-move.z);
      if(animData){const chosen=run?"run":"walk";Object.entries(animData.actions).forEach(([k,a])=>{a.enabled=k===chosen||k==="idle";a.setEffectiveWeight(k===chosen?1:0);});}
    }else if(animData){Object.entries(animData.actions).forEach(([k,a])=>{a.enabled=k==="idle";a.setEffectiveWeight(k==="idle"?1:0);});}
    if(keys.Space&&player.position.y<=.01)velocity.y=6.5;
    velocity.y-=18*dt;player.position.y=Math.max(0,player.position.y+velocity.y*dt);if(player.position.y===0)velocity.y=0;
  }
  if(animData)animData.mixer.update(dt);
}
function cameraUpdate(){
  const target=inCar?car.position.clone().add(new THREE.Vector3(0,1.2,0)):player.position.clone().add(new THREE.Vector3(0,1.25,0));
  const distance=inCar?9:7;
  const offset=new THREE.Vector3(Math.sin(yaw)*distance,2.8+pitch*3,Math.cos(yaw)*distance);
  camera.position.copy(target).add(offset);camera.lookAt(target);
}
function animate(){
  requestAnimationFrame(animate);
  const dt=Math.min(clock.getDelta(),.04);
  update(dt);cameraUpdate();
  renderer.render(scene,camera);
}
animate();
Promise.all([characterPromise,carPromise]).then(([a])=>{animData=a;report(100,"City ready. Loading complete.");setTimeout(()=>loading.classList.add("hidden"),500);});
let fake=0;const fakeTimer=setInterval(()=>{fake=Math.min(85,fake+Math.random()*13);report(fake,["Building the streets...","Loading the character...","Preparing your vehicle..."][Math.floor(Math.random()*3)]);if(fake>=85)clearInterval(fakeTimer);},180);

addEventListener("resize",()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.25));});
