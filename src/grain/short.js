// "The Golden Floor": every frame is a pure function of time t (seconds).
import * as THREE from 'three';
import { buildCharacter, disposeCharacter } from './vendor/cartoon-kit/build.ts';
import { local } from './vendor/cartoon-kit/skeleton.ts';
import { LINES, SEGMENTS, TRANSITION, DURATION } from './timeline.js';
import { WORKER, BOSS, RESCUER, FACES } from './cast.js';
import { buildWorld, rand } from './world.js';

const clamp = (x) => Math.min(1, Math.max(0, x));
const ease = (x) => { const k = clamp(x); return k * k * (3 - 2 * k); };
const ramp = (t, a, b) => ease((t - a) / (b - a));
const mix = (a, b, k) => a + (b - a) * k;
// piecewise curve through [time, value] points
const track = (t, pts) => {
  if (t <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) return mix(pts[i - 1][1], pts[i][1], ramp(t, pts[i - 1][0], pts[i][0]));
  return pts[pts.length - 1][1];
};

export function createShort(screen, width, height) {
  screen.width = width; screen.height = height;
  const out = screen.getContext('2d');
  const canvas = document.createElement('canvas'); // the 3D view, composited onto the screen canvas
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(width, height, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap; // PCF honours shadow.radius, which sets how soft the edge is
  renderer.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#8fc9ee');
  const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 400);

  const studio = new THREE.Scene();
  studio.background = new THREE.Color('#90a8bd');
  for (const [c, x, y, z] of [['#fff6da', 2, 8, 4], ['#ffc46b', -8, 1, 2], ['#c8912a', 0, -8, 0]]) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(3), new THREE.MeshBasicMaterial({ color: c }));
    s.position.set(x, y, z); studio.add(s);
  }
  for (const [w, h, x, y, z] of [[0.7, 14, -7, 3, 7], [0.5, 12, 8, 4, 5], [12, 0.6, 0, 9, -3]]) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.3), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 5, 5) }));
    s.position.set(x, y, z); s.lookAt(0, 0, 0); studio.add(s);
  }
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(studio, 0.04).texture;
  scene.environmentIntensity = 0.55;
  const hemi = new THREE.HemisphereLight('#cfe6ff', '#a8761f', 0.8);
  const sun = new THREE.DirectionalLight('#ffe3ad', 2.8);
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 4.5; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, far: 70 });
  scene.add(hemi, sun, sun.target);
  const lightDir = [0.68, 0.6, 0.42];

  const world = buildWorld(THREE, scene);
  const { mat, add, box } = world.P;

  // ---------- props worn or held ----------
  const capMat = mat('#2fa36b', { roughness: 0.55 }), brimMat = mat('#e8503a');
  const makeCap = () => {
    const g = new THREE.Group();
    add(g, new THREE.SphereGeometry(0.47, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), capMat).scale.y = 0.8;
    add(g, new THREE.CylinderGeometry(0.34, 0.34, 0.06, 24, 1, false, -Math.PI / 2, Math.PI), brimMat, 0, 0.02, 0.36).scale.z = 1.25;
    add(g, new THREE.SphereGeometry(0.08, 12, 8), brimMat, 0, 0.39, 0);
    scene.add(g); return g;
  };
  const cap = makeCap();
  const helmet = (color) => {
    const g = new THREE.Group(), m = mat(color, { roughness: 0.35 });
    add(g, new THREE.SphereGeometry(0.56, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), m).scale.y = 0.85;
    add(g, new THREE.CylinderGeometry(0.68, 0.68, 0.07, 32), m);
    box(g, 0.14, 0.12, 1.1, m, 0, 0.44, 0);
    scene.add(g); return g;
  };
  const bossHat = helmet('#f6f2e6'), hats = [helmet('#e8503a'), helmet('#e8503a')];
  const phone = new THREE.Group(); box(phone, 0.2, 0.38, 0.08, mat('#1d232b'), 0, 0, 0); scene.add(phone);
  const bucket = new THREE.Group(); add(bucket, new THREE.CylinderGeometry(0.34, 0.26, 0.5, 20), mat('#3b7fc4', { metalness: 0.3 })); scene.add(bucket);

  // ---------- clear coat: a glossy lacquer layer over paint and metal ----------
  const coated = new Map();
  const coat = (m) => {
    if (!m.isMeshStandardMaterial || m.isMeshPhysicalMaterial) return m;
    if (!coated.has(m)) {
      const c = new THREE.MeshPhysicalMaterial();
      THREE.MeshStandardMaterial.prototype.copy.call(c, m);
      c.defines = { STANDARD: '', PHYSICAL: '' };
      Object.assign(c, { clearcoat: 1, clearcoatRoughness: 0.07, envMapIntensity: 1.1 });
      coated.set(m, c);
    }
    return coated.get(m);
  };
  scene.traverse((o) => { if (o.isMesh && o.material.metalness > 0.1) o.material = coat(o.material); });
  for (const g of [cap, bossHat, ...hats, bucket, phone]) g.traverse((o) => { if (o.isMesh) o.material = coat(o.material); });

  // ---------- characters ----------
  let built = [];
  const toCam = (x, z) => Math.atan2(camera.position.x - x, camera.position.z - z);
  function person(style, o) {
    const turn = o.turn ?? toCam(o.x, o.z), hips = [o.x, o.y + 1.21 - (o.crouch ?? 0), o.z];
    const L = (r, u, f) => local(hips, turn, r, u, f);
    const foot = (side, lift = 0) => ({ p: local([o.x, o.y + 0.034, o.z], turn, side * 0.3, lift, 0), heading: turn - side * 0.5 });
    const pose = {
      hips, turn, lean: o.lean, footR: foot(1, o.liftR), footL: foot(-1, o.liftL),
      handR: o.handRAt ?? L(...(o.handR ?? [0.62, 0.3, 0.15])), handL: o.handLAt ?? L(...(o.handL ?? [-0.62, 0.3, 0.15])),
      head: o.head, face: o.face,
    };
    const g = buildCharacter(pose, style, { cam: camera.position.toArray(), light: lightDir, ground: o.ground ?? o.y, shadowStrength: (o.shadow ?? 0.4) * 0.6, shadow: '#5a3200' });
    // the solid parts of the card throw a real shadow from the sun
    g.traverse((m) => { if (m.isMesh && !m.material.transparent) m.castShadow = true; });
    scene.add(g); built.push(g);
    const jt = g.userData.joints, dir = camera.position.clone().sub(jt.head), dist = dir.length();
    dir.normalize();
    return { g, jt, L, head: jt.head.clone().addScaledVector(dir, 0.42), k: 1 - 0.42 / dist, turn };
  }
  // put a hat on top of a character's head
  const wear = (hat, who, lift = 0.36) => {
    hat.visible = true;
    hat.position.copy(who.head).add(new THREE.Vector3(0, lift * who.k, 0));
    hat.rotation.set(-0.12, who.turn, 0);
    hat.scale.setScalar(who.k);
  };
  const blink = (t, face) => (t % 2.9 < 0.1 && face.eyes === 'O' ? { ...face, eyes: 'line' } : face);

  // ---------- the worker's story ----------
  const LEDGE = [4.8, 1.2, -1.2];
  function workerState(t) {
    const dip = track(t, [[16.3, 0], [20, 0.45], [27, 0.9], [46, 1.0]]);
    const o = { x: 0, z: 0, y: -dip, face: FACES.calm, ground: -dip };
    const buried = track(t, [[18.6, 0.04], [21.2, 0.45], [23.9, 0.85], [25.6, 1.35], [27, 1.9], [36, 2.0]]);
    if (t < 3.6) {                                   // hook: she jumps onto the floor
      const k = clamp((t - 0.5) / 1.1);
      o.x = mix(3.4, 0, k); o.z = mix(-1, 0, k);
      o.y = mix(1.2, -0.05, k) + Math.sin(k * Math.PI) * 2.4;
      o.face = k < 1 ? FACES.grin : t < 2.4 ? FACES.calm : FACES.scared;
      o.crouch = k === 1 ? Math.max(0, 0.45 - (t - 1.6)) : 0;
      o.handR = k < 1 ? [0.9, 1.7, 0.2] : [0.75, 0.6, 0.3]; o.handL = k < 1 ? [-0.9, 1.7, 0.2] : [-0.75, 0.6, 0.3];
      o.liftR = o.liftL = Math.sin(k * Math.PI) * 0.4;
    } else if (t < 12) {                             // on the walkway
      Object.assign(o, { x: LEDGE[0] - 0.7, y: LEDGE[1], z: LEDGE[2] + 0.5, ground: LEDGE[1] });
      o.face = t < 7.2 ? FACES.calm : t < 9.4 ? FACES.shock : FACES.sly;
      if (t >= 7.2 && t < 9.4) { o.handR = [-0.2, 2.2, 0.3]; o.handL = [-0.9, 1.0, 0.4]; o.lean = [-0.16, 0]; }
      if (t >= 9.4) { o.handR = [0.2, 1.0, 0.45]; o.handL = [-0.2, 1.0, 0.45]; }
    } else if (t < 14.3) {                           // steps down and walks in
      const k = clamp((t - 12) / 2.2), step = Math.sin(k * Math.PI * 6);
      o.x = mix(LEDGE[0] - 0.7, 0, k); o.z = mix(LEDGE[2] + 0.5, 0, k);
      o.y = mix(LEDGE[1], -0.08, ease(k * 2.4)); o.ground = o.y;
      o.liftR = Math.max(0, step) * 0.35; o.liftL = Math.max(0, -step) * 0.35;
      o.face = FACES.sly; o.handR = [0.85, 0.7, step * 0.3]; o.handL = [-0.85, 0.7, -step * 0.3];
    } else if (t < 42) {                             // in the corn
      o.y = -dip - buried; o.shadow = buried < 0.15 ? 0.4 : 0;
      if (t < 16.3) {
        o.face = FACES.grin;
        o.crouch = 0.6 * Math.sin(clamp((t - 14.3) / 0.9) * Math.PI);
        if (t < 14.75) o.handRAt = [0.5, 0.35, 0.6]; else { o.handR = [0.75, 1.9, 0.3]; o.handL = [-0.75, 0.9, 0.2]; }
      } else if (t < 21.6) {
        o.face = t < 18.2 ? FACES.scared : FACES.shock;
        const w = Math.sin(t * 9) * 0.15;
        o.handR = [0.9, 0.9 + w, 0.3]; o.handL = [-0.9, 0.9 - w, 0.3];
      } else if (t < 24.2) {                         // one leg up, the other deeper
        o.face = FACES.strain;
        o.liftR = 0.95 * Math.sin(clamp((t - 21.7) / 2.3) * Math.PI);
        o.lean = [0.14 * Math.sin((t - 21.6) * 2), 0]; o.handR = [1.05, 1.2, 0.2]; o.handL = [-1.05, 0.7, 0.2];
      } else {
        const w = Math.sin(t * 11) * 0.2;
        o.face = t < 27 ? FACES.scared : t < 36 ? FACES.strain : t < 40 ? FACES.scared : FACES.tired;
        o.handR = [0.85, 1.7 + w, 0.35]; o.handL = [-0.85, 1.7 - w, 0.35];
        if (t >= 32 && t < 36) { o.handL = [-1.15, 1.8 + w * 0.3, 0.45]; o.lean = [0.05 * Math.sin(t * 14), 0]; }
      }
    } else {                                         // out: crawls, stands, reaches
      const k = ramp(t, 42, 43.9);
      o.x = mix(1.8, 3.4, k); o.z = mix(0.6, 0.4, k); o.y = mix(-dip - 0.9, 0, k);
      o.shadow = k > 0.9 ? 0.4 : 0; o.ground = 0;
      o.crouch = 0.75 * (1 - ramp(t, 43.6, 44.6)); o.face = t < 44.6 ? FACES.tired : t < 46.6 ? FACES.flat : t < 48.6 ? FACES.shock : FACES.sly;
      o.handR = [0.8, mix(-0.2, 0.3, ramp(t, 43.6, 44.6)), 0.5]; o.handL = [-0.8, mix(-0.2, 0.3, ramp(t, 43.6, 44.6)), 0.5];
      const r = ramp(t, 47.9, 49.1);
      if (r > 0) { o.crouch += r * 0.55; o.x -= r * 3.4; o.z += r * 0.6; o.y -= r * dip * 0.6; o.ground = o.y; o.lean = [-0.5 * r, 0.12 * r]; o.handRAt = [mix(o.x + 0.7, o.x - 1, r), mix(1.6, o.y + 1, r), mix(0.7, 1.4, r)]; }
    }
    return { o, dip, buried };
  }

  // ---------- captions ----------
  const cv = document.createElement('canvas'); cv.width = 900; cv.height = 260;
  // words are spread over each line by their length, so single-word timing is estimated
  const words = LINES.map(([a, b, text]) => {
    const list = text.split(' '), total = list.reduce((n, w) => n + w.length + 1, 0);
    let at = a;
    return list.map((w) => { const d = ((b - a) * (w.length + 1)) / total; const r = { w, a: at, b: at + d }; at += d; return r; });
  });
  let shown = '';
  function caption(t) {
    const i = LINES.findIndex(([a, b]) => t >= a - 0.05 && t < b + 0.3);
    let chunk = [], on = -1;
    if (i >= 0) {
      const list = words[i];
      let n = list.findIndex((w) => t < w.b); if (n < 0) n = list.length - 1;
      chunk = list.slice(n - (n % 3), n - (n % 3) + 3); on = n % 3;
    }
    const key = chunk.map((c) => c.w).join(' ') + on;
    if (key === shown) return;
    shown = key;
    const g = cv.getContext('2d');
    g.clearRect(0, 0, 900, 260);
    g.font = '900 76px "Arial Black", Arial, sans-serif'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    const space = 22, ws = chunk.map((c) => g.measureText(c.w.toUpperCase()).width);
    const total = ws.reduce((a, b) => a + b, 0) + space * Math.max(0, ws.length - 1), s = Math.min(1, 860 / total);
    g.translate(450, 130); g.scale(s, s);
    let x = -total / 2;
    chunk.forEach((c, n) => {
      g.lineWidth = 18; g.strokeStyle = '#1a1010'; g.strokeText(c.w.toUpperCase(), x, 0);
      g.fillStyle = n === on ? '#ffd23a' : '#fff'; g.fillText(c.w.toUpperCase(), x, 0);
      x += ws[n] + space;
    });
    g.setTransform(1, 0, 0, 1, 0, 0);
  }

  // smooth path through the keys: keeps moving through each one and never overshoots
  const slope = (keys, i, get) => {
    const d = (a, b) => (get(keys[b]) - get(keys[a])) / (keys[b][0] - keys[a][0]);
    if (i === 0) return d(0, 1) * 0.6;
    if (i === keys.length - 1) return d(i - 1, i) * 0.6;
    const a = d(i - 1, i), b = d(i, i + 1);
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  };
  const along = (keys, t, which) => {
    let i = 0;
    while (i < keys.length - 2 && t >= keys[i + 1][0]) i++;
    const h = keys[i + 1][0] - keys[i][0], u = clamp((t - keys[i][0]) / h), u2 = u * u, u3 = u2 * u;
    return [0, 1, 2].map((c) => {
      const get = (k) => k[which][c];
      return (2 * u3 - 3 * u2 + 1) * get(keys[i]) + (u3 - 2 * u2 + u) * h * slope(keys, i, get)
        + (3 * u2 - 2 * u3) * get(keys[i + 1]) + (u3 - u2) * h * slope(keys, i + 1, get);
    });
  };

  const va = new THREE.Vector3(), vb = new THREE.Vector3();
  function draw3d(t, segment) {
    const { keys } = SEGMENTS[segment];
    camera.position.fromArray(along(keys, t, 1));
    const look = new THREE.Vector3().fromArray(along(keys, t, 2));
    camera.position.x += Math.sin(t * 1.3) * 0.05 + Math.sin(t * 2.9) * 0.015; // handheld drift
    camera.position.y += Math.sin(t * 1.9) * 0.03;
    if (t > 16.3 && t < 19.5 && look.x > -100) camera.position.y += Math.sin(t * 41) * 0.035; // the floor shudders
    camera.lookAt(look);
    camera.rotateZ(Math.sin(t * 0.8) * 0.012);
    camera.updateMatrixWorld();

    const x = Math.round(look.x / 200) * 200;
    sun.position.set(x + 11, 10, 6.5); sun.target.position.set(x, 0, -1); sun.target.updateMatrixWorld();
    world.bin.visible = x === 0; world.cut.visible = x === 200; world.yard.visible = x === -200;

    built.forEach((g) => { scene.remove(g); disposeCharacter(g); });
    built = [];
    for (const h of [cap, bossHat, ...hats, phone, bucket]) h.visible = false;
    const { o, dip, buried } = workerState(t);

    if (x === 0) {
      const flow = t < 16.3 ? 0 : (Math.min(t, 36) - 16.3) * 0.55;
      const walls = t >= 38.4 && t < 46.4;
      world.shapeGround(dip);
      world.shapeKernels(dip, flow, walls && t > 39.8 ? 1.75 : 0);
      world.dust(t);
      world.panels.forEach((p, n) => {
        const down = ramp(t, 38.7 + [3, 1, 0, 2][n] * 0.32, 39.2 + [3, 1, 0, 2][n] * 0.32);
        p.visible = walls; p.position.y = mix(7, -dip + 0.15, down) - (t > 42 ? 0.3 : 0);
      });
      // corn inside the walls is scooped lower than the corn outside
      world.inner.visible = walls && t > 39.8;
      world.inner.position.y = -dip - 1.6 * ramp(t, 40.2, 42);
      if (t >= 1.6 && t < 2.6) world.burst(t - 1.6, 0, 0, 0);
      else if (t >= 40 && t < 42) world.burst((t - 40) % 0.66, 1.1, -dip, 0.6);
      else world.burst(-1);

      const me = person(WORKER, { ...o, face: blink(t, o.face) });
      // the lucky cap: worn, falls in, grabbed, lost in the struggle, and sinking again
      if (t < 7.2 || (t >= 15.3 && t < 24.6)) { // seen from above, the cap rides higher and tips back so it never covers her eyes
        const above = Math.max(0, Math.atan2(camera.position.y - me.head.y, Math.hypot(camera.position.x - me.head.x, camera.position.z - me.head.z)));
        wear(cap, me, 0.27 + above * 0.55); cap.scale.multiplyScalar(1.14); cap.rotation.x = 0.16 - above * 1.1; }
      else {
        cap.visible = true; cap.scale.setScalar(1); cap.rotation.set(0.15, 0.6, 0.1);
        if (t < 15.3) {
          const f = clamp((t - 7.2) / 1.1), rest = [0.55, 0.12, 0.55];
          cap.position.set(mix(4.1, rest[0], f), mix(4.4, rest[1], f) + Math.sin(f * Math.PI) * 1.6, mix(-0.7, rest[2], f));
          cap.rotation.z = (1 - f) * 7;
          if (t >= 14.75) cap.position.copy(me.jt.handR).lerp(va.copy(me.head).add(vb.set(0, 0.27, 0)), ramp(t, 14.9, 15.3));
        } else {
          const f = ramp(t, 24.6, 25.3), sink = ramp(t, 46.8, 50.4);
          cap.position.set(mix(o.x, -1.9, f), mix(o.y + 3.2, -dip + 0.1, f), mix(o.z, 1.2, f));
          if (t >= 32 && t < 46) cap.position.set(-2.4, -0.55 * dip + 0.05, 1.5);
          if (t >= 46) { cap.position.set(-1.9, mix(-dip * 0.55 + 0.1, -dip * 0.55 - 0.22, sink), 1.2); cap.rotation.z = 0.1 + sink * 0.6; }
        }
      }

      // the boss
      if (t >= 3.6 && t < 12.6) {
        const away = ramp(t, 9.8, 10.5);
        const boss = person(BOSS, { x: mix(6.3, 8.4, ramp(t, 10.4, 12.5)), y: 1.2, z: -1.6, turn: toCam(6.3, -1.6) + away * Math.PI,
          face: t < 6.8 ? FACES.stern : FACES.calm,
          handR: t < 6.8 ? [0.5, 2.3 + Math.sin(t * 9) * 0.15, 0.5] : [0.7, 0.3, 0.1], handL: [-0.7, 0.45, 0.1] });
        wear(bossHat, boss, 0.3);
      } else if (t >= 32 && t < 36) {                // pulls, and can't move her
        const heave = Math.max(0, Math.sin((t - 32.2) * 3.6));
        const boss = person(BOSS, { x: 1.85, y: -dip * 0.55, z: 0.15, turn: -0.85, crouch: 1.05 - heave * 0.15, lean: [-0.34 + heave * 0.3, 0], face: FACES.strain,
          handRAt: me.jt.handL.toArray(), handLAt: [me.jt.handL.x + 0.1, me.jt.handL.y - 0.1, me.jt.handL.z] });
        wear(bossHat, boss, 0.3);
      } else if (t >= 38.4) {
        const point = t >= 44.6 && t < 47.4;
        const px = t < 42 ? -3.6 : 6.4, py = t < 42 ? -dip * 0.2 : 1.2, pz = t < 42 ? -1.6 : -1.5;
        const boss = person(BOSS, { x: px, y: py, z: pz, face: point ? FACES.flat : t < 42 ? FACES.scared : FACES.calm,
          handL: point ? [-1.55, 1.9, 0.5] : [-0.7, 0.3, 0.1] });
        wear(bossHat, boss, 0.3);
      }
      // rescuers
      if (t >= 38.4 && t < 42.3) {
        for (const [n, sx] of [[0, -2.7], [1, 2.7]]) {
          const busy = Math.sin(t * 7 + n * 2.6);
          const r = person(RESCUER, { x: sx, y: -dip * 0.25, z: n ? 0.2 : -0.4, turn: toCam(sx, 0) + (n ? -0.5 : 0.5), face: FACES.stern,
            handR: n ? [0.15, 0.8 + busy * 0.4, 0.8] : [0.5, 1.4, 0.7], handL: n ? [-0.4, 0.9 + busy * 0.4, 0.7] : [-0.15, 1.4, 0.7] });
          wear(hats[n], r, 0.3);
          if (n) { bucket.visible = true; bucket.position.copy(r.jt.handR); }
        }
      }
    } else if (x === 200) {
      world.cutaway(t);
      const down = ramp(t, 27.2, 31.8);
      person(WORKER, { x: 200, y: -2.3 - down * 1.1, z: -0.4, face: t < 30.4 ? FACES.scared : FACES.shock, shadow: 0,
        handR: [0.95, 1.8 + Math.sin(t * 8) * 0.2, 0.2], handL: [-0.95, 1.8 - Math.sin(t * 8) * 0.2, 0.2] });
    } else {
      const starting = t < 30;                         // the insert where someone switches it on
      const off = starting ? t < 18.55 : t >= 37.0;
      const flip = starting ? ramp(t, 18.4, 18.65) : 1 - ramp(t, 36.9, 37.15);
      world.lever.rotation.z = mix(-2.3, 0.45, flip);
      const reach = starting ? 1 - ramp(t, 18.85, 19.4) : 0;
      world.hand.visible = starting;
      const a = world.lever.rotation.z;
      world.hand.position.set(world.lever.position.x - Math.sin(a) * 1.25 - (1 - reach) * 1.6, world.lever.position.y + Math.cos(a) * 1.25 - (1 - reach) * 0.4, 0.55);
      const spin = starting ? (off ? 0 : (t - 18.55) * 9) : off ? 37 * 9 + (1 - Math.exp(-(t - 37) * 3)) * 3 : t * 9;
      world.pulley.rotation.z = -spin; world.driven.rotation.z = -spin * 0.49;
      world.lampMat.color.set(off ? '#ff5a48' : '#5cff7a'); world.lampMat.emissive.set(off ? '#dd2211' : '#22dd44');
      if (!starting) {
        const run = ramp(t, 35.9, 36.8);
        const boss = person(BOSS, { x: mix(-197.2, -200.2, run), y: 0, z: 0.7, face: off ? FACES.scared : FACES.strain,
          liftR: run < 1 ? Math.max(0, Math.sin(t * 18)) * 0.4 : 0, liftL: run < 1 ? Math.max(0, -Math.sin(t * 18)) * 0.4 : 0,
          handRAt: t > 36.8 && t < 37.3 ? [-200.9, 3.1, 0.5] : undefined, handR: off && t >= 37.3 ? [0.2, 2.2, 0.35] : [0.7, 0.6, 0.2],
          head: off && t >= 37.3 ? { tilt: 0.12 } : undefined });
        wear(bossHat, boss, 0.3);
        if (t >= 37.3) { phone.visible = true; phone.position.copy(boss.jt.handR); }
      }
    }

    renderer.render(scene, camera);
  }

  // copy the 3D view to the screen; blur > 0 adds a zoom smear
  function paint(alpha, zoom, blur) {
    for (let i = 0; i < (blur > 0.02 ? 5 : 1); i++) {
      const z = zoom * (1 + blur * i * 0.03);
      out.globalAlpha = alpha / (i + 1);
      out.drawImage(canvas, (width - width * z) / 2, (height - height * z) / 2, width * z, height * z);
    }
    out.globalAlpha = 1;
  }

  function render(t) {
    t = Math.min(DURATION - 0.001, Math.max(0, t));
    let n = SEGMENTS.length - 1;
    while (t < SEGMENTS[n].from) n--;
    // the nearest place change, if t is inside its dissolve
    const next = SEGMENTS.findIndex((sg, i) => i > 0 && Math.abs(t - sg.from) < TRANSITION / 2);
    if (next < 0) {
      draw3d(t, n);
      paint(1, 1, 0);
    } else {
      const k = clamp((t - SEGMENTS[next].from) / TRANSITION + 0.5), mid = Math.sin(k * Math.PI);
      draw3d(t, next - 1);
      paint(1, 1 + 0.35 * k * k, mid);
      draw3d(t, next);
      paint(ease(k), 1 + 0.3 * (1 - k) * (1 - k), mid);
    }
    caption(t);
    out.drawImage(cv, 0, height * 0.769 - (width * 260) / 900 / 2, width, (width * 260) / 900);
  }
  return { render, duration: DURATION };
}
