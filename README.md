# The Beacon

A cinematic, interactive Three.js scene built with Vite: a glowing crystal over a night sea, circled by a galloping horse.

## Run it

Needs [Node.js](https://nodejs.org) 20.19+ or 22.12+.

```bash
npm install
npm run dev
```

Open the address Vite prints (usually http://localhost:5173).

For a production build:

```bash
npm run build     # writes dist/
npm run preview   # serves dist/ locally
```

## Controls

| Input | Action |
| --- | --- |
| Drag | Orbit the camera |
| Scroll or pinch | Zoom |
| Click or tap | Send a pulse |
| C | Toggle camera drift |
| M | Change colour mood |

## Layout

```
index.html           page and canvas
vite.config.js       build settings
src/main.js          renderer, camera, input, animation loop
src/style.css        full-screen layout and hint text
src/scene/           sky, ocean, beacon, rocks, embers, horse, colour moods
```
