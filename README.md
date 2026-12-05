# URBAN DRIVE — 3D Browser Game

A lightweight third-person open-world driving prototype built with HTML, CSS, JavaScript and Three.js.

## Run it
Because this project uses JavaScript modules, run it through a local web server (not by double-clicking `index.html`).

### Easiest options
- VS Code: install the **Live Server** extension, right-click `index.html`, choose **Open with Live Server**.
- Python: open a terminal in this folder and run `python -m http.server 8000`, then visit `http://localhost:8000`.
- Upload the folder to a static host that serves ES modules, such as GitHub Pages.

Internet is required on first load because Three.js and the GLB character/vehicle models are loaded from their public example-host URLs.

## Controls
- W / A / S / D: walk or drive
- Shift: run
- Space: jump on foot / handbrake in car
- E: enter or leave the red car (stand close to it)
- Drag mouse: rotate camera
- Escape: pause

## Performance
The renderer uses low-power mode, capped pixel ratio, no real-time shadows, fog and a deliberately compact city. For a 4 GB RAM computer, close other browser tabs and use Chrome/Edge hardware acceleration.

## Models
- Character: Three.js example `Soldier.glb` (animated humanoid).
- Vehicle: Three.js example `ferrari.glb`.
If either remote model fails to load, the game falls back to a simple locally-built placeholder so the prototype remains playable.

## Important
This is an original small open-world prototype, not GTA V and not a copy of Rockstar's game or assets. It is a starting point that can be expanded with missions, traffic, pedestrians, interiors, audio and save data.
