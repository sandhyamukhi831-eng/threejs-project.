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

## The short: "The Door She Can't Open"

A 30-second vertical (720×1280, 30 fps) animated explainer about saturation divers, with a 2D card character in 3D sets, word captions and a generated sound bed. There is no voiceover yet.

### Preview

```bash
npm install
npm run dev
```

Open http://localhost:5173/video.html and use the Play button and seek bar.

### Render the MP4

Needs ffmpeg, Python 3 with NumPy, and Playwright's browser:

```bash
pip install numpy
npx playwright install chromium
npm run dev        # keep running
npm run render     # in a second terminal; writes renders/diving-short.mp4
```

If Vite prints a different address, pass it: `npm run render -- http://localhost:5174/video.html`.

### Files

```
video.html              preview page
src/video/short.js      captions, camera shots, lights, timeline
src/video/cards.js      character art and expressions
src/video/kit.js        materials, textures, mesh helpers
src/video/sets/         deck and chamber, sea, blood vessel
scripts/render.mjs      frame-exact MP4 render
scripts/audio.py        sound effects and drone
```

Edit `LINES` and `SHOTS` in `short.js` to change the script or camera.

## The short: "The Golden Floor"

A 50-second vertical animated short about getting trapped in a grain bin, timed to a voiceover.

1. Put the voiceover at `assets/voiceover.m4a` (it is not committed, because this repository is public).
2. Preview: `npm run dev`, open http://localhost:5173/grain.html and press Play.
3. Render: `node scripts/render-grain.mjs` (needs ffmpeg, Python 3 with NumPy and `npx playwright install chromium`).
   It writes `renders/golden-floor.mp4`. No dev server is needed.

```
grain.html                  preview page
src/grain/timeline.js       line timings and camera shots
src/grain/short.js          acting, props, captions
src/grain/world.js          bin, corn, cutaway, switch, rescue walls
src/grain/hard.js           hard-surface parts: bevelled plates, bolts, beams, motor, auger
src/grain/cast.js           character styles and faces
src/grain/vendor/           character system from cartoon-shorts-kit (MIT, licences included)
scripts/render-grain.mjs    MP4 render
scripts/audio-grain.py      original music and sound effects, ducked under the voice
```

Caption timing follows the pauses between lines; timing of single words is estimated.

`src/grain/procedural.js` generates the corn kernels, cornfield, hills, clouds and pebbles from code (no model files).
