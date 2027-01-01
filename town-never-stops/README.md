# The town that never stops

A vertical (9:16) story short built with Three.js and Vite. The whole film is one function of time, `frame(t)`.

```bash
npm install
npm run dev
```

Click the picture to play. To hear it, put the soundtrack at `public/audio.m4a` (not committed).

| File | Contents |
| --- | --- |
| `src/main.js` | timeline, camera, acting, captions |
| `src/world.js` | town, faces, characters |
| `src/renderer.js`, `src/shaders.js` | Three.js passes: shadows, cel shading, bloom |
| `src/geometry.js` | matrices and shapes |
| `src/words.json` | caption timing, estimated from the pauses in the voiceover |
| `tools/` | offline MP4 and sound helpers (Python). The MP4 uses `webgl-renderer.js`, which needs no packages |

## Look (MP4 renderer)
`tools/webgl-renderer.js` draws the cel + PBR shading (roughness/metal), ambient occlusion,
ground-bounce light and volumetric light shafts used in the delivered video.
`src/renderer.js` (the Three.js browser version) does not have these passes yet and has not been run.
