// "The Door She Can't Open": every frame is a pure function of time t (seconds),
// so the live preview and the MP4 render are identical.
import { cardTexture, drawDiver } from './cards.js';
import { createKit, smooth } from './kit.js';
import { buildDeck } from './sets/deck.js';
import { buildSea, SEA_Y } from './sets/sea.js';
import { buildBlood, BLOOD_Y } from './sets/blood.js';

export const DURATION = 30;

const LINES = [
  [0.2, 3.4, 'The door is right there.'],
  [3.5, 6.8, 'Opening it could kill her.'],
  [7.0, 10.6, 'She works 300 feet down,'],
  [10.7, 14.6, 'where the pressure packs gas into her body.'],
  [14.8, 18.0, 'Let it out too fast,'],
  [18.1, 21.0, 'and it fizzes in her blood.'],
  [21.2, 24.8, 'So she waits, about a day per 100 feet.'],
  [25.0, 27.6, 'Three long days.'],
  [27.8, 30.0, 'Then she gets the sky back.'],
];

// [time, camera position, look-at]. A repeated time is a cut hidden by a flash.
const SHOTS = [
  [0, [2.5, 3.2, 15], [0, 2.3, 0]], [3.4, [0, 2.7, 8], [0, 2.5, 0]], [6.8, [-1, 2.8, 6.5], [0, 2.6, 0]],
  [7.0, [0, -35, 18], [0.5, -39, -1]], [10.6, [3.5, -38.5, 10.5], [0, -39.7, 0]], [14.7, [-0.5, -39.3, 6.8], [-0.6, -39.9, 0]],
  [14.8, [0, 80, 14], [0, 80, 0]], [21.1, [1, 80.5, 7], [0, 80, 0]],
  [21.2, [-4, 3.5, 11], [0, 2.3, 0]], [24.8, [3, 3, 9], [0, 2.4, 0]],
  [27.6, [0, 2.8, 9], [0, 2.4, 0]], [30, [0, 3.6, 17], [1, 2.4, 0]],
];

const rimColor = '#e0a51f';

export function createShort(THREE, canvas, width, height) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(width, height, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.autoClear = false;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color();
  scene.fog = new THREE.Fog('#7fc4f0', 30, 100);
  const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 300);

  // Soft studio reflections for the metal and painted surfaces
  const studio = new THREE.Scene();
  studio.background = new THREE.Color('#8fb4d6');
  for (const [c, x, y, z] of [['#ffffff', 0, 8, 4], ['#ffd9a8', -8, 2, 2], ['#6b4a30', 0, -8, 0]]) {
    const panel = new THREE.Mesh(new THREE.SphereGeometry(3), new THREE.MeshBasicMaterial({ color: c }));
    panel.position.set(x, y, z);
    studio.add(panel);
  }
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(studio, 0.04).texture;

  const hemi = new THREE.HemisphereLight('#dff2ff', '#7a4a2a', 0.8);
  const sun = new THREE.DirectionalLight('#ffe9c4', 2.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, far: 60 });
  scene.add(hemi, sun, sun.target);

  const kit = createKit(THREE);
  const deck = buildDeck(THREE, kit, scene);
  const water = buildSea(THREE, kit, scene);
  const vessel = buildBlood(THREE, kit, scene);

  // Mira: one upright card per expression
  const moods = Object.fromEntries(['calm', 'worry', 'shock', 'focus', 'happy', 'blink'].map((m) =>
    [m, cardTexture(THREE, 512, 768, (g) => drawDiver(g, m))]));
  const miraMat = new THREE.MeshBasicMaterial({ map: moods.calm, alphaTest: 0.5, side: THREE.DoubleSide, toneMapped: false });
  const mira = kit.add(scene, new THREE.PlaneGeometry(2.1, 3.15), miraMat);
  mira.receiveShadow = false;
  mira.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: moods.calm, alphaTest: 0.5 });
  const helmet = kit.ball(scene, 0.85, new THREE.MeshPhysicalMaterial({ color: '#bfe9ff', transparent: true, opacity: 0.16, roughness: 0.03, clearcoat: 1, depthWrite: false }));
  helmet.castShadow = false;
  const helmetRim = new THREE.Group();
  scene.add(helmetRim);
  kit.ring(helmetRim, 0.88, 0.09, kit.mat(rimColor, { metalness: 0.7, roughness: 0.3 }));

  // Captions and flash, drawn by a flat overlay camera
  const overlay = new THREE.Scene();
  const flat = new THREE.OrthographicCamera(-4.5, 4.5, 8, -8, 0, 10);
  flat.position.z = 5;
  const cap = document.createElement('canvas');
  cap.width = 900; cap.height = 320;
  const capTex = new THREE.CanvasTexture(cap);
  capTex.colorSpace = THREE.SRGBColorSpace;
  const capMesh = new THREE.Mesh(new THREE.PlaneGeometry(9, 3.2), new THREE.MeshBasicMaterial({ map: capTex, transparent: true, toneMapped: false }));
  capMesh.position.y = -4.2;
  const flash = new THREE.Mesh(new THREE.PlaneGeometry(9, 16), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, toneMapped: false }));
  overlay.add(flash, capMesh);
  capMesh.renderOrder = 1;

  let lastCaption = '';
  function caption(t) {
    const line = LINES.find(([a, b]) => t >= a && t < b);
    let text = '';
    if (line) {
      // Two or three words at a time, timed by their share of the line
      const words = line[2].split(' ');
      const chunks = [];
      for (let i = 0; i < words.length; i += 2) chunks.push(words.slice(i, i + 2).join(' '));
      text = chunks[Math.min(chunks.length - 1, Math.floor(((t - line[0]) / (line[1] - line[0])) * chunks.length))];
    }
    if (text === lastCaption) return;
    lastCaption = text;
    const g = cap.getContext('2d');
    g.clearRect(0, 0, 900, 320);
    g.font = '900 92px Arial, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.lineWidth = 20; g.strokeStyle = '#111';
    g.strokeText(text, 450, 160, 860);
    g.fillStyle = '#fff';
    g.fillText(text, 450, 160, 860);
    capTex.needsUpdate = true;
  }

  const va = new THREE.Vector3(), vb = new THREE.Vector3();
  function render(t) {
    t = Math.min(DURATION - 0.001, Math.max(0, t));
    let i = 0;
    while (i < SHOTS.length - 2 && t >= SHOTS[i + 1][0]) i++;
    const [a, b] = [SHOTS[i], SHOTS[i + 1]];
    const k = smooth((t - a[0]) / (b[0] - a[0]));
    camera.position.copy(va.fromArray(a[1]).lerp(vb.fromArray(b[1]), k));
    camera.position.x += Math.sin(t * 1.7) * 0.05;
    camera.lookAt(va.fromArray(a[2]).lerp(vb.fromArray(b[2]), k));

    const sea = t >= 7 && t < 14.8, blood = t >= 14.8 && t < 21.2, onDeck = !sea && !blood;
    const sky = blood ? '#4a0510' : sea ? '#0a5585' : '#7fc4f0';
    scene.background.set(sky);
    scene.fog.color.set(sky);
    scene.fog.near = sea ? 12 : 30;
    scene.fog.far = sea ? 40 : 100;
    deck.set.visible = onDeck; water.set.visible = sea; vessel.set.visible = blood;
    hemi.intensity = sea ? 0.9 : 0.8;
    hemi.color.set(sea ? '#7fd4ff' : '#dff2ff');
    const floor = sea ? SEA_Y : blood ? BLOOD_Y : 0;
    sun.position.set(7, floor + 12, 9);
    sun.target.position.set(0, floor, -1);
    sun.target.updateMatrixWorld();

    let mood = t < 3.5 ? 'calm' : t < 7 ? 'worry' : t < 14.8 ? 'focus' : t < 21.2 ? 'shock' : t < 27.8 ? 'focus' : 'happy';
    if (mood !== 'happy' && mood !== 'calm' && mood !== 'shock' && t % 2.7 < 0.12) mood = 'blink';
    if (t >= 23.5 && t < 27.8 && mood === 'focus') mood = 'calm';
    miraMat.map = mira.customDepthMaterial.map = moods[mood];
    const breathe = 1 + Math.sin(t * 3.4) * 0.012;
    const size = sea ? 1 : blood ? 0.8 : 0.75;
    mira.scale.set(size * (2 - breathe), size * breathe, size);
    if (sea) mira.position.set(-1 + Math.sin(t) * 0.3, SEA_Y - 0.6 + Math.sin(t * 1.4) * 0.2, 0.4);
    else if (blood) mira.position.set(0, BLOOD_Y - 0.6 + Math.sin(t * 3) * 0.15, 2.5);
    else {
      // She stays in the cabin until the hatch swings open, then steps down to the deck
      const out = smooth((t - 28.3) / 1.1);
      const hop = out === 1 ? Math.abs(Math.sin((t - 29.4) * 6)) * 0.3 : Math.sin(out * Math.PI) * 0.5;
      mira.position.set(out * 0.4, 2.43 - out * 1.22 + hop, -0.9 + out * 2.7);
    }
    mira.rotation.z = Math.sin(t * 2.2) * 0.025;
    helmet.visible = sea;
    helmet.position.copy(mira.position).add(va.set(0, 0.63, 0.1));
    helmetRim.visible = sea;
    helmetRim.position.copy(helmet.position);

    // Hatch opens at the end; the gauge falls during the three-day wait
    deck.door.rotation.y = -1.9 * smooth((t - 27.6) / 0.8);
    deck.wheel.rotation.z = -7 * smooth((t - 26.8) / 0.8);
    deck.needle.rotation.z = -2.4 + 4.8 * (1 - smooth((t - 21.5) / 6));
    water.update(t);
    vessel.update(t);

    const cut = Math.min(...[7, 14.8, 21.2].map((c) => Math.abs(t - c)));
    flash.material.opacity = Math.max(0, 1 - cut / 0.22);
    caption(t);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.clearDepth();
    renderer.render(overlay, flat);
  }
  return { render, duration: DURATION };
}
