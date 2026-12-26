import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { MOODS } from './scene/moods.js';
import { createSky } from './scene/sky.js';
import { createOcean } from './scene/ocean.js';
import { createBeacon } from './scene/beacon.js';
import { createRocks } from './scene/rocks.js';
import { createEmbers } from './scene/embers.js';
import { createHorse } from './scene/horse.js';
import './style.css';

const canvas = document.querySelector('#scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 500);

const uniforms = {
  uTime: { value: 0 },
  uPulse: { value: 10 },
  uGlow: { value: new THREE.Color(MOODS[0].glow) },
  uHorizon: { value: new THREE.Color(MOODS[0].horizon) },
  uZenith: { value: new THREE.Color(MOODS[0].zenith) },
};

const beacon = createBeacon();
const rocks = createRocks();
const embers = createEmbers();
const horse = createHorse();
const moon = new THREE.DirectionalLight(0x9fb4ff, 1.4);
moon.position.set(-8, 10, 4);
scene.add(
  createSky(uniforms), createOcean(uniforms),
  beacon.group, rocks.group, embers.points, horse.group,
  moon, new THREE.HemisphereLight(0x8090ff, 0x101020, 0.8)
);

// Colors are tuned for output without an OutputPass, to match the 3D viewer preview.
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.9, 0.6, 0.3);
composer.addPass(bloom);

const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 2.4, 0);
controls.enableDamping = true;
controls.enablePan = false;
controls.minDistance = 7;
controls.maxDistance = 30;
controls.maxPolarAngle = Math.PI * 0.52;
controls.autoRotateSpeed = 0.5;

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const introFrom = new THREE.Vector3(14, 12, 30);
const introTo = new THREE.Vector3(0, 3.8, 14);
const INTRO_SECONDS = 5;
let intro = reducedMotion ? 1 : 0;
let drift = !reducedMotion;
let mood = 0;
camera.position.copy(reducedMotion ? introTo : introFrom);

function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.fov = w < h ? 68 : 50; // keep the rings in frame on phones
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
  composer.setPixelRatio(renderer.getPixelRatio());
  composer.setSize(w, h);
}
window.addEventListener('resize', resize);
resize();

let downX = 0;
let downY = 0;
canvas.addEventListener('pointerdown', (e) => {
  intro = 1; // any touch hands the camera to the viewer
  downX = e.clientX;
  downY = e.clientY;
});
canvas.addEventListener('pointerup', (e) => {
  if (Math.hypot(e.clientX - downX, e.clientY - downY) < 6) uniforms.uPulse.value = 0;
});
canvas.addEventListener('wheel', () => { intro = 1; });
window.addEventListener('keydown', (e) => {
  const key = e.key.toLowerCase();
  if (key === 'c') drift = !drift;
  if (key === 'm') mood = (mood + 1) % MOODS.length;
});

const clock = new THREE.Clock();
const targetColor = new THREE.Color();

renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;
  uniforms.uTime.value = t;
  uniforms.uPulse.value += dt;
  const boost = Math.max(0, 1 - uniforms.uPulse.value / 1.5);

  for (const [uniform, name] of [['uGlow', 'glow'], ['uHorizon', 'horizon'], ['uZenith', 'zenith']]) {
    uniforms[uniform].value.lerp(targetColor.set(MOODS[mood][name]), dt * 2);
  }

  beacon.update(t, dt, boost, uniforms.uGlow.value);
  rocks.update(t, dt);
  embers.update(dt, boost, uniforms.uGlow.value);
  horse.update(dt, boost, uniforms.uGlow.value);

  if (intro < 1) {
    intro = Math.min(1, intro + dt / INTRO_SECONDS);
    camera.position.lerpVectors(introFrom, introTo, 1 - Math.pow(1 - intro, 3));
  }
  controls.autoRotate = drift && intro >= 1;
  controls.update(dt);
  composer.render();
});
