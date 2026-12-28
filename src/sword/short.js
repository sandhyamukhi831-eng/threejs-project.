// The whole film is a function of time: render(t) draws the same frame every time.
import { DURATION, LINES, HITS } from './timeline.js';
import { createModels } from './models.js';
import { createFighter } from './fighter.js';
import { createArena } from './arena.js';

export function createShort(THREE, canvas, { width, height, fit = false }) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const UP = V(0, 1, 0);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(width, height, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  // fit: letterbox a 9:16 picture inside a wider canvas
  const vw = fit ? Math.min(width, Math.round(height * 9 / 16)) : width;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x8fc4ee);
  scene.fog = new THREE.Fog(0xb9d8f0, 18, 60);
  const camera = new THREE.PerspectiveCamera(40, vw / height, 0.05, 200);
  scene.add(camera);

  // A small sky-and-ground environment so the armour has something to reflect.
  const env = new THREE.Scene();
  env.background = new THREE.Color(0x9ccaf0);
  const panel = (c, x, y, z, s) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(s, 16, 12), new THREE.MeshBasicMaterial({ color: c }));
    m.position.set(x, y, z); env.add(m);
  };
  panel(0xffffff, 6, 8, 5, 3); panel(0x4f7a2a, 0, -14, 0, 11); panel(0xffe2b0, -8, 3, 2, 2);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(env, 0.04).texture;

  scene.add(new THREE.HemisphereLight(0xcfe6ff, 0x556b2f, 0.9));
  const sun = new THREE.DirectionalLight(0xfff1d6, 2.2);
  sun.position.set(3, 7, 5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 20 });
  sun.shadow.radius = 4; sun.shadow.bias = -0.0005;
  scene.add(sun);

  const m = createModels(THREE);
  const { add, rnd } = m;
  const hero = createFighter(THREE, m, scene, false);
  const champ = createFighter(THREE, m, scene, true);
  const sword = m.sword(); scene.add(sword);
  const arena = createArena(THREE, m, scene);

  // Sparks and dust
  const glow = new THREE.MeshBasicMaterial({ color: 0xffd36b });
  const sparks = Array.from({ length: 40 }, () => {
    const m = add(scene, new THREE.BoxGeometry(0.012, 0.07, 0.012), glow);
    m.castShadow = false;
    return { m, v: V(rnd() - 0.7, rnd() - 0.2, rnd() - 0.5).normalize().multiplyScalar(1 + rnd() * 2) };
  });

  // Captions: one word at a time, on a sprite fixed to the camera.
  const words = [];
  for (const [a, b, text] of LINES) {
    const list = text.split(' '), total = list.reduce((s, w) => s + w.length + 2, 0);
    let at = a;
    for (const w of list) {
      const end = at + (b - a) * (w.length + 2) / total;
      words.push([at, end, w]); at = end;
    }
  }
  const cap = document.createElement('canvas'); cap.width = 1024; cap.height = 220;
  const g = cap.getContext('2d');
  const capTex = new THREE.CanvasTexture(cap); capTex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: capTex, depthTest: false, depthWrite: false, fog: false, toneMapped: false }));
  sprite.renderOrder = 10; camera.add(sprite);
  let shown = null;
  const caption = (t) => {
    const w = words.find(([a, b]) => t >= a && t < b)?.[2] ?? '';
    if (w === shown) return;
    shown = w; g.clearRect(0, 0, 1024, 220);
    g.font = '900 130px Montserrat, "Arial Black", sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.lineWidth = 26; g.strokeStyle = '#111'; g.strokeText(w, 512, 110, 980);
    g.fillStyle = '#fff'; g.fillText(w, 512, 110, 980);
    capTex.needsUpdate = true;
  };

  // Keyframes
  const ease = (x) => x * x * (3 - 2 * x);
  const track = (keys, t) => {
    let i = 0;
    while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
    const a = keys[i], b = keys[i + 1];
    const k = ease(Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0]))));
    return a.slice(1).map((v, j) => v + (b[j + 1] - v) * k);
  };
  // time, hand x, hand y, sword angle (degrees, pommel to tip), grip point along the sword
  const SWORD = [
    [0, -0.45, 1.2, 70, 0.16], [1.6, -0.6, 1.6, 125, 0.16], [2.2, -0.6, 1.62, 128, 0.16], [2.5, -0.25, 1.35, 8, 0.16],
    [3.4, -0.35, 1.25, 25, 0.16], [6.8, -0.4, 1.25, 80, 0.16], [9.4, -0.38, 1.3, 85, 0.16], [11.0, -0.32, 1.32, -90, 0.98],
    [25.0, -0.32, 1.32, -90, 0.98], [28.0, -0.4, 1.4, -75, 0.98], [31.6, -0.74, 1.82, -52, 0.98], [32.6, -0.76, 1.84, -48, 0.98],
    [33.0, -0.2, 1.47, -160, 0.98], [34.6, -0.3, 1.35, -150, 0.98], [38.0, -0.4, 1.15, -100, 0.98], [46, -0.4, 1.15, -95, 0.98],
  ];
  // time, camera x, y, z, look-at x, y, z
  const CAM = [
    [0, 0.2, 1.5, 6.2, -0.05, 1.25, 0], [2.3, -0.1, 1.55, 4.6, 0, 1.35, 0], [3.8, 0.9, 1.7, 2.1, 0.55, 1.45, 0],
    [6.8, -1.0, 1.7, 2.6, -0.45, 1.45, 0], [9.4, 0.5, 1.55, 3.0, -0.4, 1.3, 0], [12.0, 0.25, 1.55, 1.9, -0.32, 1.35, 0],
    [15.8, -0.28, 1.36, 1.25, -0.32, 1.28, 0], [20.0, -0.55, 1.45, 0.95, -0.32, 1.3, 0], [24.8, 0.15, 1.25, 1.15, -0.32, 1.35, 0],
    [28.0, -1.7, 1.9, 3.0, -0.3, 1.45, 0], [31.4, -0.2, 1.3, 4.4, -0.1, 1.55, 0], [33.0, 0.55, 1.75, 2.5, 0.35, 1.6, 0],
    [34.4, 0.5, 1.7, 3.0, 0.5, 1.35, 0], [37.0, 1.3, 2.6, 3.4, 1.1, 0.4, 0], [40.5, 0.4, 1.8, 5.2, 0.3, 0.9, 0],
    [46, -0.3, 1.6, 4.0, -0.35, 1.25, 0],
  ];

  function render(t) {
    t = Math.min(DURATION, Math.max(0, t));
    const [hx, hy, deg, grip] = track(SWORD, t);
    const a = deg * Math.PI / 180;
    const dir = V(Math.cos(a), Math.sin(a), 0), hand = V(hx, hy, 0);
    sword.position.copy(hand).addScaledVector(dir, -grip);
    sword.quaternion.setFromUnitVectors(UP, dir);

    // The blow knocks the champion over backwards.
    const fall = Math.min(1, Math.max(0, (t - 33.9) / 1.5));
    const wobble = t > 33 && t < 33.9 ? Math.sin((t - 33) * 16) * 0.08 * (33.9 - t) : 0;
    champ.root.position.set(0.66 + fall * 0.25, fall * fall * 0.2, 0);
    champ.root.rotation.z = -fall * fall * 1.5 + wobble;
    champ.head.rotation.z = t > 33 ? -0.25 * Math.min(1, (t - 33) * 8) : 0;

    // The hero's body is at x = -0.75; arm targets are relative to it.
    const lean = Math.max(0, 1 - Math.abs(t - 33) / 0.6) * 0.12;
    hero.root.position.set(-0.75 + lean, Math.sin(t * 2.2) * 0.006, 0);
    [-0.09, 0.09].forEach((off, i) => {
      hero.reach(i, hand.clone().addScaledVector(dir, off).sub(hero.root.position), dir);
    });
    const taunt = t > 4 && t < 7.5 ? Math.sin((t - 4) / 3.5 * Math.PI) : 0;
    champ.reach(0, V(-0.2 - taunt * 0.2, 1.05 + taunt * 0.55, -0.36));
    champ.reach(1, V(-0.2 - taunt * 0.2, 1.05 + taunt * 0.55 + fall * 0.5, 0.36));
    hero.head.rotation.y = Math.sin(t * 0.7) * 0.08;

    arena.crowd(t, t > 34 ? 0.09 : 0.02);

    const hit = HITS.findLast((h) => t >= h && t < h + 0.6);
    const age = hit === undefined ? 0 : t - hit;
    const origin = hit === HITS[0] ? V(0.42, 1.38, 0.1) : V(0.45, 1.72, 0.05);
    for (const s of sparks) {
      s.m.visible = hit !== undefined;
      s.m.position.copy(origin).addScaledVector(s.v, age);
      s.m.position.y -= 3 * age * age;
      s.m.quaternion.setFromUnitVectors(UP, s.v.clone().normalize());
      s.m.scale.setScalar(Math.max(0.01, 1 - age / 0.6));
    }

    const [cx, cy, cz, lx, ly, lz] = track(CAM, t);
    const shake = hit === undefined ? 0 : Math.sin(age * 90) * 0.035 * (1 - age / 0.6);
    camera.position.set(cx + shake, cy + shake * 0.6, cz);
    camera.lookAt(lx, ly, lz);

    caption(t);
    const dist = 1, h = 2 * dist * Math.tan(camera.fov * Math.PI / 360), w = h * camera.aspect;
    sprite.scale.set(w * 0.92, w * 0.92 * 220 / 1024, 1);
    sprite.position.set(0, -h * 0.2, -dist);

    renderer.setScissorTest(false); renderer.setClearColor(0x000000); renderer.clear();
    renderer.setViewport((width - vw) / 2, 0, vw, height);
    renderer.setScissor((width - vw) / 2, 0, vw, height);
    renderer.setScissorTest(true);
    renderer.render(scene, camera);
  }

  return { render, duration: DURATION };
}
