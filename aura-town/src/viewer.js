import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { applyPOM, pomStrength } from './pom.js';

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xbfdcf5, 90, 330);
scene.add(new THREE.Mesh(
  new THREE.SphereGeometry(500, 48, 24),
  new THREE.ShaderMaterial({
    side: THREE.BackSide, fog: false, depthWrite: false,
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec3 d; void main(){ vec3 c = mix(vec3(0.52,0.72,0.91), vec3(0.04,0.22,0.65), pow(max(d.y, 0.0), 0.55)); gl_FragColor = vec4(c, 1.0); \n#include <colorspace_fragment>\n }',
  }),
));

const sun = new THREE.DirectionalLight(0xfff0d8, 2.6);
const sunOffset = new THREE.Vector3(18, 34, 26);
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
sun.shadow.bias = -0.0002;
sun.shadow.normalBias = 0.03;
scene.add(sun, sun.target, new THREE.HemisphereLight(0xcfe6ff, 0x8a7a5a, 1.25));

const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.1, 1000);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;

export const VIEWS = {
  1: { name: 'Cast', eye: [0.5, 2.9, 12.5], target: [0.2, 1.5, 0], reach: 16 },
  2: { name: 'Milo', eye: [0.9, 2.3, 6.2], target: [0, 1.5, 1.4], reach: 7 },
  3: { name: 'Street', eye: [-27, 6.5, 5.5], target: [-6, 1.5, -3], reach: 30 },
  4: { name: 'River', eye: [16, 6, -20], target: [1, 0.3, -30], reach: 26 },
  5: { name: 'Town', eye: [34, 36, 58], target: [0, 0, -12], reach: 58 },
};

export function setView(key) {
  const v = VIEWS[key];
  camera.position.fromArray(v.eye);
  controls.target.fromArray(v.target);
  const c = sun.shadow.camera;
  c.left = c.bottom = -v.reach;
  c.right = c.top = v.reach;
  c.near = 1;
  c.far = 140;
  c.updateProjectionMatrix();
  sun.target.position.fromArray(v.target);
  sun.position.fromArray(v.target).add(sunOffset);
  camera.lookAt(sun.target.position);
  controls.update();
}

export async function load(url) {
  const gltf = await new GLTFLoader().loadAsync(url);
  gltf.scene.traverse((o) => {
    if (!o.isMesh) return;
    let p = o;
    while (p && !/^(Mountain|Cloud)/.test(p.name)) p = p.parent;
    o.castShadow = !p;
    o.receiveShadow = !p;
  });
  const jobs = new Map();
  gltf.scene.traverse((o) => {
    const m = o.isMesh && o.material;
    if (m && m.name.startsWith('pom:') && !jobs.has(m)) jobs.set(m, applyPOM(m, m.name.slice(4).replace(/_\d+$/, ''), url.slice(0, url.lastIndexOf('/') + 1)));
  });
  await Promise.all(jobs.values());
  scene.add(gltf.scene);
  setView(1);
}

export function render() {
  controls.update();
  renderer.render(scene, camera);
}

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
export const togglePOM = (on = !pomStrength.value) => { pomStrength.value = on ? 1 : 0; };
addEventListener('keydown', (e) => {
  if (e.key === 'p') togglePOM();
  if (VIEWS[e.key]) setView(e.key);
});
