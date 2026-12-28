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

## Sword short: the murder stroke

An original 46 s vertical (9:16) animated short about the Mordhau, built from procedural Three.js models.

```bash
npm install
npm run dev                       # then open http://localhost:5173/sword.html
npx playwright install chromium   # once
npm run render:sword              # writes renders/sword-short.mp4 (needs ffmpeg)
```

- Script and caption timing: `src/sword/timeline.js`
- Camera and animation: `src/sword/short.js`
- Procedural models (blade, hands, limbs, textures): `src/sword/models.js`
- PBR materials (generated normal and roughness maps): `src/sword/pbr.js`
- Fighters: `src/sword/fighter.js`
- Arena, crowd and scenery: `src/sword/arena.js`
- Music and sound effects: `scripts/audio-sword.mjs`
- Narration (optional): save it as `assets/sword-voice.mp3`, then render again
- Render on GitHub: once this is on `main`, use Actions > Render sword short > Run workflow, then download the artifact
