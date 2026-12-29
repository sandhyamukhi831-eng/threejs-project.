import * as THREE from 'three';
import './film.css';
import { DURATION, distance } from './story.js';
import { createSky } from './sky.js';
import { createLandscape } from './landscape.js';
import { createTortoise, createHatchlings } from './tortoise.js';
import { moveCamera } from './camera.js';
import { createCaptions } from './captions.js';

const canvas = document.querySelector('#film');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(1);
renderer.setSize(1080, 1920, false); // fixed 9:16 frame, scaled by CSS
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, 9 / 16, 0.5, 1500);
const sky = createSky(scene);
const landscape = createLandscape(scene);
const tortoise = createTortoise();
scene.add(tortoise.root);
const hatchlings = createHatchlings(scene);
const captions = createCaptions();

// Every frame depends only on the time, so seeking and recording are repeatable.
function draw(t) {
  const walked = distance(t);
  const glow = sky.update(t);
  landscape.update(t, walked);
  tortoise.update(t, walked, glow);
  hatchlings.update(t);
  moveCamera(camera, t);
  renderer.render(scene, camera);
  captions.render(renderer, t);
}

// ?t=30 opens a paused still at that second.
const still = Number.parseFloat(new URLSearchParams(location.search).get('t'));
let time = Number.isFinite(still) ? still : 0;
let paused = Number.isFinite(still);
let recorder = null;
let last = performance.now();

function record() {
  if (recorder) return;
  const chunks = [];
  recorder = new MediaRecorder(canvas.captureStream(30), { videoBitsPerSecond: 12_000_000 });
  recorder.ondataavailable = (e) => chunks.push(e.data);
  recorder.onstop = () => {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob(chunks, { type: recorder.mimeType }));
    link.download = `our-village-has-legs.${recorder.mimeType.includes('mp4') ? 'mp4' : 'webm'}`;
    link.click();
    recorder = null;
  };
  time = 0;
  paused = false;
  recorder.start();
}

window.addEventListener('keydown', (e) => {
  if (recorder) return;
  if (e.code === 'Space') paused = !paused;
  else if (e.code === 'KeyR') time = 0;
  else if (e.code === 'KeyV') record();
  else if (e.code === 'ArrowRight') time = Math.min(DURATION - 0.1, time + 5);
  else if (e.code === 'ArrowLeft') time = Math.max(0, time - 5);
  else return;
  e.preventDefault();
});

renderer.setAnimationLoop((now) => {
  const dt = Math.min((now - last) / 1000, 0.1);
  last = now;
  if (!paused) time += Math.max(0, dt);
  if (time >= DURATION) {
    if (recorder?.state === 'recording') recorder.stop();
    time = recorder ? DURATION - 0.001 : 0;
  }
  draw(time);
});
