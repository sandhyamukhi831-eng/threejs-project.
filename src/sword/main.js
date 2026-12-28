import * as THREE from 'three';
import { createShort } from './short.js';

const canvas = document.querySelector('#video');
const short = createShort(THREE, canvas, { width: 1080, height: 1920 });

// Used by scripts/render-sword.mjs
window.DURATION = short.duration;
window.renderFrame = (t) => { short.render(t); return canvas.toDataURL('image/jpeg', 0.92); };

if (new URLSearchParams(location.search).has('render')) {
  short.render(0);
} else {
  const bar = document.querySelector('#seek'), button = document.querySelector('#play');
  bar.max = short.duration;
  let t = 0, last = null, playing = true;
  button.onclick = () => { playing = !playing; button.textContent = playing ? 'Pause' : 'Play'; };
  bar.oninput = () => { t = Number(bar.value); };
  const loop = (now) => {
    if (playing && last !== null) t = (t + (now - last) / 1000) % short.duration;
    last = now; bar.value = t; short.render(t);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
