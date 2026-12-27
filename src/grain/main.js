import { createShort } from './short.js';

const canvas = document.querySelector('#video');
const short = createShort(canvas, 720, 1280);
// Used by scripts/render-grain.mjs to draw exact frames
window.renderFrame = (t) => { playing = false; audio.pause(); short.render(t); return canvas.toDataURL('image/jpeg', 0.93); };

const audio = document.querySelector('#voice') ?? new Audio();
const play = document.querySelector('#play');
const seek = document.querySelector('#seek');
let playing = false, time = 0, last = performance.now();
if (play) {
  seek.max = short.duration;
  play.onclick = () => {
    playing = !playing; play.textContent = playing ? 'Pause' : 'Play';
    if (playing) { audio.currentTime = time; audio.play().catch(() => {}); } else audio.pause();
  };
  seek.oninput = () => { time = Number(seek.value); audio.currentTime = time; short.render(time); };
  short.render(0);
  requestAnimationFrame(function loop(now) {
    if (playing) {
      time = !audio.paused && audio.currentTime < short.duration ? audio.currentTime : time + (now - last) / 1000;
      if (time >= short.duration) { time = 0; audio.currentTime = 0; audio.play().catch(() => {}); }
      seek.value = time; short.render(time);
    }
    last = now; requestAnimationFrame(loop);
  });
}
