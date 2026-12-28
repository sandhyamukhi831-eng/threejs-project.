// The whole film is a function of time: render(t) draws the same frame every time.
import { DURATION, LINES, HITS } from './timeline.js';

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

  const std = (color, roughness = 0.75, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const plate = new THREE.MeshPhysicalMaterial({ color: 0x59636f, roughness: 0.3, metalness: 0.9, clearcoat: 0.6 });
  const steel = std(0xdde3ea, 0.22, 0.95);
  const brass = std(0xc9a14a, 0.35, 0.8);
  const skin = std(0xd9a37c, 0.6);
  const teal = std(0x1f6f6b, 0.9);
  const leather = std(0x5a3720, 0.8);
  const dark = std(0x2b2f36, 0.85);

  const add = (parent, geo, mat, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
    parent.add(m); return m;
  };
  const ball = (p, r, mat, x, y, z) => add(p, new THREE.SphereGeometry(r, 24, 18), mat, x, y, z);
  const box = (p, w, h, d, mat, x, y, z) => add(p, new THREE.BoxGeometry(w, h, d), mat, x, y, z);
  const cyl = (p, rt, rb, h, mat, x, y, z, n = 24) => add(p, new THREE.CylinderGeometry(rt, rb, h, n), mat, x, y, z);

  // A limb is a tapered cylinder stretched between two points.
  const limb = (p, r1, r2, mat) => {
    const m = add(p, new THREE.CylinderGeometry(r2, r1, 1, 16), mat);
    m.userData.set = (a, b) => {
      const d = b.clone().sub(a);
      m.position.copy(a).addScaledVector(d, 0.5);
      m.scale.set(1, d.length(), 1);
      m.quaternion.setFromUnitVectors(UP, d.normalize());
    };
    return m;
  };
  // Two-bone reach: where the elbow goes.
  const elbow = (s, h, len, bend) => {
    const d = h.clone().sub(s);
    const dist = Math.min(d.length(), len * 2 - 0.001);
    const out = Math.sqrt(Math.max(len * len - dist * dist / 4, 0));
    d.normalize();
    const side = bend.clone().addScaledVector(d, -bend.dot(d)).normalize();
    return s.clone().addScaledVector(d, dist / 2).addScaledVector(side, out);
  };

  function fighter({ body, legs, helm }) {
    const root = new THREE.Group(); scene.add(root);
    for (const z of [-0.14, 0.14]) {
      const hip = V(0, 0.92, z), knee = V(helm ? -0.05 : 0.05, 0.5, z * 1.3), foot = V(0, 0.08, z * 1.5);
      limb(root, 0.11, 0.085, legs).userData.set(hip, knee);
      limb(root, 0.085, 0.065, legs).userData.set(knee, foot);
      ball(root, 0.095, plate, knee.x, knee.y, knee.z);
      box(root, 0.27, 0.13, 0.14, helm ? plate : leather, helm ? -0.06 : 0.06, 0.07, foot.z);
    }
    cyl(root, 0.19, 0.27, 0.34, body, 0, 0.9, 0);
    cyl(root, 0.235, 0.18, 0.52, body, 0, 1.25, 0);
    cyl(root, 0.2, 0.2, 0.07, leather, 0, 1.03, 0);
    box(root, 0.04, 0.08, 0.09, brass, 0.2, 1.03, 0);
    const head = new THREE.Group(); head.position.set(0, 1.74, 0); root.add(head);
    cyl(root, 0.09, 0.11, 0.14, helm ? plate : skin, 0, 1.56, 0);
    if (helm) {
      cyl(head, 0.165, 0.175, 0.26, plate, 0, -0.02, 0);
      add(head, new THREE.SphereGeometry(0.165, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), plate, 0, 0.11, 0);
      box(head, 0.03, 0.028, 0.22, dark, -0.168, 0.02, 0);
      box(head, 0.02, 0.22, 0.025, brass, -0.172, -0.03, 0);
      for (let i = 0; i < 7; i++) ball(head, 0.055 - i * 0.004, std(0xb3261e, 0.9), 0.03 + i * 0.045, 0.29 - i * i * 0.006, 0);
    } else {
      ball(head, 0.15, skin, 0, 0, 0).scale.set(0.95, 1.1, 0.95);
      for (const z of [-0.055, 0.055]) {
        ball(head, 0.026, std(0xffffff, 0.3), 0.128, 0.015, z);
        ball(head, 0.014, std(0x1b2430, 0.2), 0.15, 0.015, z);
        box(head, 0.02, 0.016, 0.065, leather, 0.14, 0.062, z);
      }
      ball(head, 0.032, skin, 0.148, -0.035, 0);
      box(head, 0.01, 0.012, 0.07, std(0x8a4b3c), 0.132, -0.085, 0);
      add(head, new THREE.SphereGeometry(0.172, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2.3), steel, -0.005, 0.045, 0);
      cyl(head, 0.235, 0.235, 0.015, steel, -0.005, 0.09, 0);
    }
    const arms = [-0.25, 0.25].map((z) => {
      ball(root, 0.12, plate, 0, 1.43, z).scale.y = 0.85;
      return {
        shoulder: V(0, 1.42, z), side: Math.sign(z),
        upper: limb(root, 0.085, 0.07, body), lower: limb(root, 0.072, 0.055, helm ? plate : leather),
        joint: ball(root, 0.078, plate), hand: ball(root, 0.062, helm ? plate : leather),
      };
    });
    const reach = (i, target) => {
      const a = arms[i], e = elbow(a.shoulder, target, 0.36, V(-0.3, -1, a.side));
      a.upper.userData.set(a.shoulder, e); a.lower.userData.set(e, target);
      a.joint.position.copy(e); a.hand.position.copy(target);
    };
    return { root, head, reach };
  }

  const hero = fighter({ body: teal, legs: dark, helm: false });
  const champ = fighter({ body: plate, legs: plate, helm: true });

  // Sword: origin at the pommel, tip along +y.
  const sword = new THREE.Group(); scene.add(sword);
  ball(sword, 0.045, brass, 0, 0, 0);
  cyl(sword, 0.023, 0.023, 0.27, leather, 0, 0.165, 0);
  box(sword, 0.34, 0.045, 0.055, brass, 0, 0.31, 0);
  ball(sword, 0.032, brass, -0.17, 0.31, 0); ball(sword, 0.032, brass, 0.17, 0.31, 0);
  box(sword, 0.062, 0.98, 0.014, steel, 0, 0.82, 0);
  box(sword, 0.012, 0.9, 0.02, std(0x8d949c, 0.4, 0.9), 0, 0.79, 0);
  const tip = cyl(sword, 0, 0.0438, 0.12, steel, 0, 1.37, 0, 4);
  tip.rotation.y = Math.PI / 4; tip.scale.z = 0.22;

  // Fingers wrapped round the blade while he holds it
  const fingers = [];
  for (const off of [-0.09, 0.09]) for (let j = -1.5; j <= 1.5; j++) {
    const f = add(sword, new THREE.TorusGeometry(0.043, 0.013, 8, 20), leather, 0, 0.98 + off + j * 0.027, 0);
    f.rotation.x = Math.PI / 2; f.scale.y = 0.6; fingers.push(f);
  }

  // Arena
  const ground = add(scene, new THREE.PlaneGeometry(120, 120), std(0x5f9a32, 1), 0, 0, 0);
  ground.rotation.x = -Math.PI / 2;
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const dummy = new THREE.Object3D();
  const scatter = (geo, mat, n, place, colors) => {
    const m = new THREE.InstancedMesh(geo, mat, n);
    for (let i = 0; i < n; i++) {
      dummy.position.set(0, 0, 0); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1);
      place(dummy, i); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix);
      if (colors) m.setColorAt(i, new THREE.Color(colors[Math.floor(rnd() * colors.length)]));
    }
    m.receiveShadow = true; scene.add(m); return m;
  };
  scatter(new THREE.ConeGeometry(0.012, 0.09, 4), std(0x74b33c, 1), 9000, (d) => {
    d.position.set((rnd() - 0.5) * 12, 0.03, (rnd() - 0.6) * 9); d.rotation.z = (rnd() - 0.5) * 0.6;
  });
  const wood = std(0x8a5d34, 0.9);
  for (const y of [0.45, 0.85]) box(scene, 16, 0.09, 0.08, wood, 0, y, -3.6);
  for (let x = -8; x <= 8; x += 1) box(scene, 0.12, 1.1, 0.12, wood, x, 0.55, -3.6);
  for (let r = 0; r < 3; r++) box(scene, 16, 0.16, 0.7, wood, 0, 0.5 + r * 0.45, -4.4 - r * 0.7);
  const seats = [];
  for (let r = 0; r < 3; r++) for (let i = 0; i < 38; i++) seats.push([-7.6 + i * 0.41 + (rnd() - 0.5) * 0.15, 0.9 + r * 0.45, -4.4 - r * 0.7, rnd() * 6]);
  const bodies = scatter(new THREE.CylinderGeometry(0.11, 0.18, 0.55, 10), std(0xffffff, 0.9), seats.length,
    (d, i) => d.position.set(seats[i][0], seats[i][1], seats[i][2]), [0xa83232, 0x2f5d9f, 0xd1a23c, 0x3f7d4a, 0x74508f, 0xe4d9c0]);
  const heads = scatter(new THREE.SphereGeometry(0.11, 12, 10), std(0xffffff, 0.7), seats.length,
    (d, i) => d.position.set(seats[i][0], seats[i][1] + 0.38, seats[i][2]), [0xe0ac86, 0xb97e58, 0xf0c4a0, 0x8d5a3b]);
  const banner = [0xc2342b, 0xf4ead2];
  for (let i = 0; i < 34; i++) {
    const f = add(scene, new THREE.ConeGeometry(0.24, 0.42, 4), std(banner[i % 2], 0.9), -8 + i * 0.49, 2.95, -5);
    f.rotation.x = Math.PI; f.scale.z = 0.1;
  }
  for (let x = -7.5; x <= 7.5; x += 3) cyl(scene, 0.06, 0.06, 3.3, wood, x, 1.65, -5.05);
  [[-6, 0xb3261e], [0.5, 0xd99a20], [6.5, 0x2e6b9e]].forEach(([x, c]) => {
    cyl(scene, 1.4, 1.4, 2, std(0xf1e6cc), x, 1, -10);
    add(scene, new THREE.ConeGeometry(1.7, 2, 12), std(c), x, 3, -10);
    cyl(scene, 0.03, 0.03, 0.8, wood, x, 4.3, -10);
    box(scene, 0.6, 0.32, 0.02, std(c), x + 0.3, 4.5, -10);
  });
  for (let i = 0; i < 11; i++) {
    const h = 6 + rnd() * 6, x = -30 + i * 6 + rnd() * 2;
    add(scene, new THREE.ConeGeometry(4.5, h, 7), std(0x6d819b, 1), x, h / 2 - 1, -32).castShadow = false;
    add(scene, new THREE.ConeGeometry(4.5 * 0.3, h * 0.3, 7), std(0xf4f8ff, 1), x, h * 0.85 - 1 + 0.02, -31.9).castShadow = false;
  }
  const cloud = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
  for (let i = 0; i < 36; i++) {
    const c = add(scene, new THREE.SphereGeometry(0.7 + rnd(), 12, 10), cloud, -18 + Math.floor(i / 4) * 4.5 + rnd() * 2, 9 + (Math.floor(i / 4) % 3) * 2 + rnd() * 0.4, -30);
    c.scale.y = 0.55; c.castShadow = false;
  }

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
      const p = hand.clone().addScaledVector(dir, off).sub(hero.root.position);
      p.z = grip > 0.9 ? -0.055 : i ? 0.025 : -0.025;
      hero.reach(i, p);
    });
    for (const f of fingers) f.visible = grip > 0.9;
    const taunt = t > 4 && t < 7.5 ? Math.sin((t - 4) / 3.5 * Math.PI) : 0;
    champ.reach(0, V(-0.2 - taunt * 0.2, 1.05 + taunt * 0.55, -0.36));
    champ.reach(1, V(-0.2 - taunt * 0.2, 1.05 + taunt * 0.55 + fall * 0.5, 0.36));
    hero.head.rotation.y = Math.sin(t * 0.7) * 0.08;

    const cheer = t > 34 ? 0.09 : 0.02;
    seats.forEach(([x, y, z, ph], i) => {
      const jump = Math.abs(Math.sin(t * 4 + ph)) * cheer;
      dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1);
      dummy.position.set(x, y + jump, z); dummy.updateMatrix(); bodies.setMatrixAt(i, dummy.matrix);
      dummy.position.y += 0.38; dummy.updateMatrix(); heads.setMatrixAt(i, dummy.matrix);
    });
    bodies.instanceMatrix.needsUpdate = true; heads.instanceMatrix.needsUpdate = true;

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
