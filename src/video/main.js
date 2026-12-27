import * as THREE from 'three';
import { createShort } from './short.js';

const canvas = document.querySelector('#video');
const short = createShort(THREE, canvas, 720, 1280);
const play = document.querySelector('#play');
const seek = document.querySelector('#seek');
let time = 0, playing = true, last = performance.now();

play.onclick = () => { playing = !playing; play.textContent = playing ? 'Pause' : 'Play'; };
seek.max = short.duration;
seek.oninput = () => { time = Number(seek.value); };

// Used by scripts/render.mjs to draw exact frames
window.renderFrame = (t) => { playing = false; short.render(t); return canvas.toDataURL('image/jpeg', 0.93); };

function loop(now) {
  if (playing) {
    time = (time + Math.min(0.1, (now - last) / 1000)) % short.duration;
    seek.value = time;
    short.render(time);
  } else if (document.activeElement === seek) short.render(time);
  last = now;
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
