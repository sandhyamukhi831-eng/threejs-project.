# Our Village Has Legs

A 62 second vertical (9:16) animated short built with Three.js and Vite. A village of blocky
villagers lives on the back of Moss, a giant tortoise. One unbroken camera move follows her from
morning to night. Original story and characters. No narration or music yet.

The earlier scene, The Beacon, is still here at `/ocean.html`.

## Run it

Needs [Node.js](https://nodejs.org) 20.19+ or 22.12+.

```bash
npm install
npm run dev
```

Open the address Vite prints (usually http://localhost:5173).

| Key | Action |
| --- | --- |
| Space | Pause or play |
| R | Restart |
| Left / Right | Skip 5 seconds |
| V | Record the whole film and download it (keep the tab visible) |

Add `?t=30` to the address to open a paused still at second 30.

## Layout

```
index.html            the film
ocean.html            the earlier Beacon scene
src/film/main.js      renderer, clock, controls, recording
src/film/story.js     captions, sky moods, walking speed
src/film/camera.js    camera keyframes
src/film/sky.js       sky, sun, clouds, stars
src/film/landscape.js meadow, road, trees, mountains, sea
src/film/tortoise.js  Moss and the hatchlings
src/film/village.js   houses, clock tower, decorations
src/film/characters.js blocky villagers
src/film/captions.js  highlighted captions
src/film/kit.js       shared helpers
src/film/geometry.js  high-poly shapes: shell plates, skin folds, bevels, shingles
src/main.js, src/scene/  The Beacon
```
