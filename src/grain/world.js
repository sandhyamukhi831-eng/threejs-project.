// The sets: corrugated grain bin, golden corn, cutaway with hourglass, machine switch, rescue walls.
import { createHard } from './hard.js';
import { cornKernel, buildCountryside } from './procedural.js';

export const rand = (i) => { const s = Math.sin(i * 91.7) * 43758.5; return s - Math.floor(s); };

export function createProps(THREE) {
  const tex = (w, h, draw, repeat) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'));
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
    return t;
  };
  const mat = (color, o) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
  const worn = (color, seed, o, repeat = [2, 2]) => mat('#ffffff', { map: tex(512, 512, (g) => {
    g.fillStyle = color; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2200; i++) {
      g.fillStyle = i % 3 ? 'rgba(70,40,15,.10)' : 'rgba(255,255,255,.13)';
      g.fillRect(rand(i + seed) * 512, rand(i + seed + 1) * 512, 1 + rand(i + 2) * 4, 2 + rand(i + 3) * (i % 30 ? 5 : 50));
    }
  }, repeat), ...o });
  const add = (p, geo, m, x = 0, y = 0, z = 0) => {
    const s = new THREE.Mesh(geo, m); s.position.set(x, y, z); s.castShadow = s.receiveShadow = true; p.add(s); return s;
  };
  const box = (p, w, h, d, m, x, y, z) => add(p, new THREE.BoxGeometry(w, h, d), m, x, y, z);
  const cyl = (p, r, h, m, x, y, z, n = 24) => add(p, new THREE.CylinderGeometry(r, r, h, n), m, x, y, z);
  return { tex, mat, worn, add, box, cyl };
}

export function buildWorld(THREE, scene) {
  const P = createProps(THREE);
  const { tex, mat, worn, add, box, cyl } = P;
  const steel = mat('#98a7b3', { metalness: 0.75, roughness: 0.38 });
  const dark = mat('#2c343d', { metalness: 0.5, roughness: 0.5 });
  const wood = worn('#96603a', 3);
  const red = worn('#c63f2c', 5), yellow = worn('#eab02a', 6);
  const H = createHard(THREE, P);
  const { metal, rbox, tube, bar, bolts, plate } = H;

  // ---------- the bin ----------
  const bin = new THREE.Group(); scene.add(bin);
  const shellGeo = new THREE.CylinderGeometry(11.5, 11.5, 22, 120, 110, true, 1.2, Math.PI * 2 - 2.4);
  const pos = shellGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const k = 1 + Math.sin(pos.getY(i) * 7) * 0.008;
    pos.setX(i, pos.getX(i) * k); pos.setZ(i, pos.getZ(i) * k);
  }
  shellGeo.computeVertexNormals();
  const wall = add(bin, shellGeo, worn('#8d9dab', 11, { side: THREE.BackSide, metalness: 0.55, roughness: 0.42 }, [8, 3]), 0, 7, 0);
  wall.castShadow = false;
  const arc = Math.PI * 2 - 2.7, rows = [];
  for (let i = 0; i < 15; i++) {
    const a = 1.35 + (i / 14) * arc, x = Math.sin(a) * 11.25, z = Math.cos(a) * 11.25;
    const post = new THREE.Group(); post.position.set(x, 7, z); post.rotation.y = a; bin.add(post);
    rbox(post, 0.34, 22, 0.08, metal.galv, 0, 0, 0, 0.03);
    rbox(post, 0.1, 22, 0.24, metal.iron, 0, 0, -0.1, 0.03);
    for (let y = -6.6; y < 10; y += 0.55) for (const q of [-0.11, 0.11])
      rows.push([x + Math.cos(a) * q - Math.sin(a) * 0.05, 7 + y, z - Math.sin(a) * q - Math.cos(a) * 0.05, -Math.sin(a), 0, -Math.cos(a)]);
  }
  bolts(bin, rows, 0.045);
  for (const y of [0.9, 4.2, 7.5, 10.8]) {
    const hoop = add(bin, new THREE.TorusGeometry(11.3, 0.11, 8, 120, arc), metal.galv, 0, y, 0);
    hoop.rotation.set(Math.PI / 2, 0, Math.PI / 2 - (1.35 + arc)); hoop.castShadow = false;
  }
  // caged ladder with wall brackets
  for (const x of [-7.65, -6.35]) rbox(bin, 0.13, 16, 0.22, metal.yellow, x, 7, -8.2);
  for (let y = 0; y < 15; y += 0.6) bar(bin, [-7.65, y, -8.2], [-6.35, y, -8.2], 0.055, metal.chrome);
  for (let y = 2.6; y < 14; y += 1.5) {
    tube(bin, [[-7.7, y, -8.2], [-7.85, y, -7.5], [-7, y, -7], [-6.15, y, -7.5], [-6.3, y, -8.2]], 0.05, metal.yellow, 24);
    for (const x of [-7.65, -6.35]) bar(bin, [x, y, -8.2], [x, y, -9], 0.06, metal.iron);
  }
  for (const a of [-0.55, 0, 0.55]) bar(bin, [-7 + Math.sin(a) * 1.2, 2.6, -8.2 + Math.cos(a) * 1.2], [-7 + Math.sin(a) * 1.2, 13.1, -8.2 + Math.cos(a) * 1.2], 0.035, metal.yellow);
  // open hatch with the sky and fields behind the walkway
  const view = tex(512, 640, (g) => {
    const s = g.createLinearGradient(0, 0, 0, 420); s.addColorStop(0, '#4fa8e8'); s.addColorStop(1, '#d9f1ff');
    g.fillStyle = s; g.fillRect(0, 0, 512, 640);
    g.fillStyle = '#fff';
    for (const [x, y, r] of [[90, 120, 34], [130, 108, 46], [175, 124, 30], [360, 200, 28], [395, 188, 40]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    g.fillStyle = '#7fae49'; g.fillRect(0, 420, 512, 220);
    g.fillStyle = '#e6b83a'; for (let x = -200; x < 700; x += 60) { g.beginPath(); g.moveTo(256, 420); g.lineTo(x, 640); g.lineTo(x + 30, 640); g.fill(); }
    g.fillStyle = '#b8402e'; g.fillRect(320, 360, 110, 70); g.fillStyle = '#6e2a20'; g.beginPath(); g.moveTo(308, 362); g.lineTo(375, 312); g.lineTo(442, 362); g.fill();
  });
  const hatch = new THREE.Group(); hatch.position.set(6.6, 3.9, -8.9); hatch.rotation.y = -0.62; bin.add(hatch);
  add(hatch, new THREE.PlaneGeometry(4.2, 5.2), new THREE.MeshBasicMaterial({ map: view, toneMapped: false }), 0, 0, 0.1).castShadow = false;
  plate(hatch, 5.1, 6.1, 0.34, metal.red, 0, 0, 0.3, { r: 0.45, hole: [4.1, 5.1] });
  const rim = [];
  for (let y = -2.7; y <= 2.71; y += 0.6) for (const x of [-2.3, 2.3]) rim.push([x, y, 0.5]);
  for (let x = -1.7; x <= 1.71; x += 0.566) for (const y of [-2.8, 2.8]) rim.push([x, y, 0.5]);
  bolts(hatch, rim, 0.075);
  const leaf = new THREE.Group(); leaf.position.set(-2.6, 0, 0.45); leaf.rotation.y = -2.55; hatch.add(leaf);
  plate(leaf, 4.1, 5.1, 0.16, metal.galv, 2.1, 0, 0, { r: 0.4 });
  for (const y of [-1.5, 0, 1.5]) rbox(leaf, 3.5, 0.22, 0.14, metal.iron, 2.1, y, -0.13, 0.05);
  tube(leaf, [[3.5, 0.5, -0.1], [3.5, 0.5, -0.42], [3.5, -0.5, -0.42], [3.5, -0.5, -0.1]], 0.07, metal.chrome, 20);
  for (const y of [-1.9, 1.9]) {
    add(hatch, new THREE.CylinderGeometry(0.17, 0.17, 0.8, 20), metal.iron, -2.6, y, 0.55);
    add(hatch, new THREE.SphereGeometry(0.13, 16, 10), metal.chrome, -2.6, y + 0.45, 0.55);
    rbox(leaf, 0.7, 0.34, 0.1, metal.iron, 0.3, y, -0.1, 0.03);
  }
  // steel grating walkway on I-beams (deck top stays at y = 1.2)
  for (const z of [-3.05, -0.15]) H.beam(bin, 6.5, 0.34, metal.red, 6.8, 0.93, z);
  for (let x = 3.65; x <= 9.95; x += 0.17) rbox(bin, 0.06, 0.1, 3, metal.galv, x, 1.15, -1.6, 0.015);
  for (const z of [-2.9, -2, -1.2, -0.3]) rbox(bin, 6.4, 0.06, 0.07, metal.iron, 6.8, 1.1, z, 0.015);
  H.beam(bin, 3.1, 0.14, H.stripes, 3.6, 1.1, -1.6).rotation.y = Math.PI / 2;
  const deckBolts = [];
  for (let x = 3.8; x < 10; x += 0.5) deckBolts.push([x, 0.93, 0.02]);
  bolts(bin, deckBolts, 0.05);
  for (const x of [3.9, 6.6, 9.3]) {
    for (const z of [-3.05, -0.15]) { rbox(bin, 0.22, 1.3, 0.22, metal.iron, x, 0.15, z); rbox(bin, 0.5, 0.08, 0.5, metal.iron, x, -0.45, z, 0.02); }
    bar(bin, [x, 0.8, -0.15], [x, -0.2, -3.05], 0.05, metal.iron);
    bar(bin, [x, 1.2, -3.15], [x, 3, -3.15], 0.07, metal.yellow);
    add(bin, new THREE.CylinderGeometry(0.17, 0.17, 0.07, 20), metal.iron, x, 1.23, -3.15);
    add(bin, new THREE.SphereGeometry(0.1, 14, 10), metal.yellow, x, 3, -3.15);
  }
  for (const y of [2.15, 2.95]) bar(bin, [3.9, y, -3.15], [9.3, y, -3.15], 0.065, metal.yellow);
  // light shaft
  const beam = new THREE.MeshBasicMaterial({ color: '#ffe7a8', transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const shaft = add(bin, new THREE.CylinderGeometry(1.2, 3.6, 18, 32, 1, true), beam, -3.2, 8, -4);
  shaft.rotation.z = -0.25; shaft.castShadow = shaft.receiveShadow = false;
  const motes = Array.from({ length: 140 }, (_, i) => {
    const m = add(bin, new THREE.SphereGeometry(0.012 + rand(i) * 0.02, 6, 4), new THREE.MeshBasicMaterial({ color: '#fff0c0' }));
    m.castShadow = false; return m;
  });

  // ---------- golden corn: a shaped surface plus thousands of kernels ----------
  const surface = (r, dip) => -dip * Math.exp(-(r * r) / 7) + Math.sin(r * 2.3) * 0.04;
  const R = 11.4, rings = 46, seg = 90;
  const sGeo = new THREE.PlaneGeometry(1, 1, seg, rings);
  const cornMap = tex(512, 512, (g) => {
    g.fillStyle = '#c98912'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = ['#f7c42e', '#eaa81c', '#ffd957', '#d99512'][i % 4];
      g.beginPath(); g.ellipse(rand(i) * 512, rand(i + 1) * 512, 9, 6.5, rand(i + 2) * 3, 0, 7); g.fill();
    }
  }, [1, 1]);
  const ground = add(bin, sGeo, mat('#ffffff', { map: cornMap, roughness: 0.55, side: THREE.DoubleSide }));
  ground.castShadow = false;
  function shapeGround(dip) {
    const p = sGeo.attributes.position, uv = sGeo.attributes.uv;
    let n = 0;
    for (let j = 0; j <= rings; j++) for (let i = 0; i <= seg; i++, n++) {
      const r = R * Math.pow(j / rings, 1.4), a = (i / seg) * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r;
      p.setXYZ(n, x, surface(r, dip), z); uv.setXY(n, x / 3.5, z / 3.5);
    }
    p.needsUpdate = uv.needsUpdate = true; sGeo.computeVertexNormals(); sGeo.computeBoundingSphere();
  }
  const kernelGeo = cornKernel(THREE);
  const kernelMat = mat('#ffffff', { roughness: 0.35, emissive: '#3a2400', vertexColors: true });
  const makeKernels = (parent, count) => {
    const k = new THREE.InstancedMesh(kernelGeo, kernelMat, count);
    const c = new THREE.Color();
    for (let i = 0; i < count; i++) k.setColorAt(i, c.set(['#ffcb2f', '#f4ae18', '#ffdd5e', '#eda012'][i % 4]));
    k.receiveShadow = true; k.frustumCulled = false; parent.add(k); return k;
  };
  const kernels = makeKernels(bin, 11000);
  const d = new THREE.Object3D();
  const putKernel = (mesh, i, x, y, z, s) => {
    d.position.set(x, y, z); d.rotation.set(rand(i + 5) * 1.2 - 0.6, rand(i + 6) * 6.3, rand(i + 7) * 1.2 - 0.6);
    d.scale.set(0.115 * s, 0.07 * s, 0.085 * s); d.updateMatrix(); mesh.setMatrixAt(i, d.matrix);
  };
  // flow: distance the kernels have slid towards the middle; hole: radius kept clear inside the rescue walls
  function shapeKernels(dip, flow, hole) {
    for (let i = 0; i < kernels.count; i++) {
      let r = 0.05 + R * Math.pow(rand(i), 0.72);
      r = ((r - flow * (0.6 + rand(i + 1)) * Math.min(1, 3 / (r + 0.5))) % R + R) % R;
      const a = rand(i + 2) * Math.PI * 2;
      putKernel(kernels, i, Math.cos(a) * r, surface(r, dip) + rand(i + 3) * 0.08 + 0.02, Math.sin(a) * r, r < hole ? 0 : 0.8 + rand(i + 4) * 0.6);
    }
    kernels.instanceMatrix.needsUpdate = true;
  }
  // loose kernels thrown up by jumps and scoops
  const spray = makeKernels(bin, 160);
  function burst(age, x, y, z) {
    for (let i = 0; i < spray.count; i++) {
      const on = age >= 0 && age < 1, a = rand(i + 31) * 6.3, v = 1 + rand(i + 32) * 2.4;
      putKernel(spray, i, x + Math.cos(a) * v * age, y + (2.5 + rand(i + 33) * 3) * age - 6 * age * age, z + Math.sin(a) * v * age, on ? 1 : 0);
    }
    spray.instanceMatrix.needsUpdate = true;
  }

  // ---------- rescue walls: four ribbed, interlocking panels ----------
  const panels = [0, 1, 2, 3].map((i) => {
    const g = new THREE.Group(); bin.add(g);
    const front = i === 0;
    const skin = mat('#c3d0da', { metalness: 0.75, roughness: 0.28, side: THREE.DoubleSide, transparent: front, opacity: front ? 0.4 : 1, depthWrite: !front });
    const a0 = -Math.PI / 4 + (i * Math.PI) / 2, span = Math.PI / 2 - 0.04;
    const sheet = add(g, new THREE.CylinderGeometry(1.75, 1.75, 2.6, 32, 1, true, a0, span), skin);
    sheet.castShadow = !front;
    const at = (a, r, y) => [Math.sin(a) * r, y, Math.cos(a) * r];
    const rivets = [];
    for (const y of [-1.2, 0.4, 1.32]) {
      const rail = add(g, new THREE.TorusGeometry(1.77, y === 0.4 ? 0.04 : 0.09, 10, 32, span), y === 0.4 ? metal.galv : metal.red, 0, y, 0);
      rail.rotation.set(Math.PI / 2, 0, Math.PI / 2 - (a0 + span));
    }
    for (let n = 0; n <= 4; n++) {
      const a = a0 + (span * n) / 4;
      bar(g, at(a, 1.81, -1.25), at(a, 1.81, 1.3), n % 4 ? 0.035 : 0.075, n % 4 ? metal.galv : metal.iron);
      for (let y = -0.9; y < 1.2; y += 0.3) rivets.push([...at(a, 1.84, y), Math.sin(a), 0, Math.cos(a)]);
    }
    bolts(g, rivets, 0.032);
    tube(g, [at(a0 + span * 0.35, 1.75, 1.35), at(a0 + span * 0.38, 1.75, 1.75), at(a0 + span * 0.62, 1.75, 1.75), at(a0 + span * 0.65, 1.75, 1.35)], 0.06, metal.iron, 24);
    for (const y of [-0.5, 0.9]) add(g, new THREE.CylinderGeometry(0.1, 0.1, 0.4, 14), metal.yellow, ...at(a0, 1.79, y));
    return g;
  });
  const inner = add(bin, new THREE.CircleGeometry(1.72, 48), mat('#ffffff', { map: cornMap }));
  inner.rotation.x = -Math.PI / 2; inner.castShadow = false;

  // ---------- cutaway: the bin sliced open, beside an hourglass ----------
  const cut = new THREE.Group(); cut.position.x = 200; scene.add(cut);
  box(cut, 60, 0.5, 8, worn('#6f7f4a', 20, {}, [12, 2]), 0, -6.6, -1);
  const corn = mat('#ffffff', { map: cornMap, roughness: 0.5 });
  const heap = new THREE.Shape();
  heap.moveTo(-6, -4); heap.lineTo(-0.5, -4.6); heap.lineTo(0.5, -4.6); heap.lineTo(6, -4); heap.lineTo(6, 1.5);
  heap.quadraticCurveTo(2.5, 1.2, 1.2, -0.4); heap.quadraticCurveTo(0, -1.6, -1.2, -0.4); heap.quadraticCurveTo(-2.5, 1.2, -6, 1.5);
  const slab = new THREE.ExtrudeGeometry(heap, { depth: 1.4, bevelEnabled: false, curveSegments: 24 });
  const uv = slab.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 3.5, uv.getY(i) / 3.5);
  add(cut, slab, corn, 0, 0, -2);
  for (const x of [-6.2, 6.2]) H.beam(cut, 12, 0.55, metal.galv, x, 1.6, -0.9).rotation.z = Math.PI / 2;
  const seams = [];
  for (let y = -3.8; y < 7.2; y += 0.55) for (const x of [-6.2, 6.2]) seams.push([x, y, -0.62]);
  bolts(cut, seams, 0.08);
  for (const x of [-4, 4]) { bar(cut, [x, -6.4, -1], [x * 0.9, -4.2, -1], 0.2, metal.iron); bar(cut, [x, -6.4, -1], [x * 0.2, -4.6, -1], 0.09, metal.iron); }
  box(cut, 12.4, 10, 0.2, worn('#76899a', 21, { metalness: 0.4 }, [4, 4]), 0, 2.6, -2.2);
  add(cut, new THREE.ConeGeometry(6.5, 2.4, 40, 1, true), worn('#8d9dab', 22, { side: THREE.DoubleSide }), 0, 8.7, -1.3);
  for (const x of [-0.65, 0.65]) box(cut, 0.3, 1.6, 1, dark, x, -5.4, -1);
  const trough = add(cut, new THREE.CylinderGeometry(0.68, 0.68, 9, 32, 1, true, Math.PI, Math.PI), mat('#c43a28', { metalness: 0.35, roughness: 0.4, side: THREE.DoubleSide }), 3.8, -5.95, -0.5);
  trough.rotation.z = Math.PI / 2;
  const screw = H.auger(cut, 9, 0.56, 3.8, -5.95, -0.45);
  for (const x of [-0.7, 2.4, 5.3, 8.3]) H.flange(cut, 0.8, metal.iron, x, -5.95, -0.55).children.slice(0, 2).forEach((d) => { d.visible = false; });
  for (const y of [-5.28, -6.62]) bar(cut, [-0.7, y, -0.2], [8.3, y, -0.2], 0.07, metal.iron);
  H.motor(cut, -1.6, -5.9, -0.5).rotation.y = Math.PI / 2;
  const stream = makeKernels(cut, 500);
  const glass = new THREE.MeshPhysicalMaterial({ color: '#dff4ff', transparent: true, opacity: 0.22, roughness: 0.03, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false });
  const hg = new THREE.Group(); hg.position.set(-2.1, 5.4, 0); hg.scale.setScalar(0.8); cut.add(hg);
  const prof = [[1.6, -3], [1.65, -2.2], [1.1, -1], [0.14, 0], [1.1, 1], [1.65, 2.2], [1.6, 3]].map(([x, y]) => new THREE.Vector2(x, y));
  add(hg, new THREE.LatheGeometry(prof, 40), glass).castShadow = false;
  for (const y of [-3.25, 3.25]) cyl(hg, 2, 0.45, wood, 0, y, 0, 40);
  const turned = [[0.001, -3.05], [0.2, -3], [0.11, -2.6], [0.17, -1.8], [0.08, -0.9], [0.19, 0], [0.08, 0.9], [0.17, 1.8], [0.11, 2.6], [0.2, 3], [0.001, 3.05]].map(([x, y]) => new THREE.Vector2(x, y));
  for (const x of [-1.85, 1.85]) add(hg, new THREE.LatheGeometry(turned, 20), wood, x, 0, 0);
  for (const y of [-3, 3]) add(hg, new THREE.TorusGeometry(2, 0.07, 10, 48), mat('#c99a42', { metalness: 0.85, roughness: 0.3 }), 0, y, 0).rotation.x = Math.PI / 2;
  const top = add(hg, new THREE.ConeGeometry(1.2, 1.7, 32), corn); top.rotation.x = Math.PI;
  const bottom = add(hg, new THREE.ConeGeometry(1.4, 1.5, 32), corn);
  const thread = cyl(hg, 0.07, 2.9, corn, 0, -1.45, 0, 8);
  function cutaway(t) {
    for (let i = 0; i < stream.count; i++) {
      const k = (rand(i) + t * (0.35 + rand(i + 1) * 0.2)) % 1;
      const x = (rand(i + 2) - 0.5) * (2.6 * (1 - k) + 0.25);
      putKernel(stream, i, x, -0.9 - k * 5.4, -0.55 + rand(i + 3) * 0.08, 1.1);
    }
    stream.instanceMatrix.needsUpdate = true;
    screw.rotation.x = t * 6;
    const q = Math.min(1, Math.max(0, (t - 27.2) / 5));
    top.position.y = 1 - q * 0.45; top.scale.setScalar(1 - q * 0.55);
    bottom.position.y = -2.7 + q * 0.4; bottom.scale.setScalar(0.45 + q * 0.55);
    thread.visible = q < 1;
  }

  // ---------- the machine switch, outside ----------
  const yard = new THREE.Group(); yard.position.x = -200; scene.add(yard);
  box(yard, 40, 0.5, 20, worn('#b59b6a', 30, {}, [8, 4]), 0, -0.25, 0);
  const tin = cyl(yard, 6, 14, worn('#aab8c2', 31, { metalness: 0.6 }, [6, 3]), 6.4, 7, -10, 64);
  tin.castShadow = false;
  for (let y = 0.5; y < 14; y += 1.2) add(yard, new THREE.TorusGeometry(6.02, 0.07, 8, 64), steel, 6.4, y, -10).rotation.x = Math.PI / 2;
  // control enclosure
  const px = -1.8;
  plate(yard, 2.1, 2.9, 0.6, metal.galv, px, 2.6, -0.6, { r: 0.18 });
  plate(yard, 1.82, 2.62, 0.07, worn('#7f8c96', 32, { metalness: 0.55 }), px, 2.6, -0.24, { r: 0.12 });
  bolts(yard, [-0.78, 0.78].flatMap((x) => [-1.16, 1.16].map((y) => [px + x, 2.6 + y, -0.18])), 0.06);
  for (const y of [1.8, 3.4]) add(yard, new THREE.CylinderGeometry(0.08, 0.08, 0.45, 14), metal.iron, px - 0.98, y, -0.22);
  rbox(yard, 1.5, 0.26, 0.03, H.stripes, px, 1.55, -0.16, 0.01);
  rbox(yard, 0.34, 1.5, 0.05, metal.iron, px + 0.45, 2.55, -0.18, 0.02);
  for (const x of [-0.45, -0.1]) {
    add(yard, new THREE.CylinderGeometry(0.17, 0.17, 0.08, 24), metal.chrome, px + x, 2.25, -0.17).rotation.x = Math.PI / 2;
    add(yard, new THREE.CylinderGeometry(0.11, 0.13, 0.14, 24), x < -0.2 ? metal.red : metal.green, px + x, 2.25, -0.1).rotation.x = Math.PI / 2;
  }
  H.beam(yard, 2.6, 0.3, metal.iron, px, 0.75, -0.75).rotation.z = Math.PI / 2;
  rbox(yard, 1.1, 0.12, 0.9, metal.iron, px, 0.06, -0.75, 0.03);
  const lever = new THREE.Group(); lever.position.set(px + 0.45, 2.55, 0.1); yard.add(lever);
  add(lever, new THREE.CylinderGeometry(0.2, 0.2, 0.3, 24), metal.iron).rotation.x = Math.PI / 2;
  bar(lever, [0, 0, 0.15], [0, 1.15, 0.2], 0.085, metal.chrome);
  add(lever, new THREE.SphereGeometry(0.24, 24, 16), metal.red, 0, 1.25, 0.2);
  const lampMat = mat('#5cff7a', { emissive: '#22dd44', emissiveIntensity: 2 });
  add(yard, new THREE.CylinderGeometry(0.3, 0.34, 0.18, 24), metal.iron, px - 0.3, 4.14, -0.6);
  add(yard, new THREE.SphereGeometry(0.22, 24, 16), lampMat, px - 0.3, 4.34, -0.6);
  for (const a of [0, Math.PI / 2]) add(yard, new THREE.TorusGeometry(0.29, 0.025, 8, 24, Math.PI), metal.chrome, px - 0.3, 4.24, -0.6).rotation.y = a;
  tube(yard, [[px + 0.5, 4.05, -0.6], [px + 0.5, 4.6, -0.6], [px + 1.6, 4.7, -0.9], [1.1, 3.4, -1.4], [1.1, 1.9, -1.2]], 0.07, metal.iron);
  // the hand of "someone", seen only when the machine is switched on
  const hand = new THREE.Group(); yard.add(hand);
  rbox(hand, 0.5, 0.42, 0.45, worn('#d9972f', 45), 0, 0, 0, 0.16);
  for (let i = 0; i < 3; i++) rbox(hand, 0.14, 0.36, 0.2, worn('#d9972f', 46), -0.16 + i * 0.16, -0.1, -0.27, 0.07);
  bar(hand, [-0.1, 0.05, 0.1], [-2.6, -0.6, 1.4], 0.22, mat('#3c4a5c'));
  // drive: motor, belt, grooved pulleys and guard, turning the auger
  H.motor(yard, 1.1, 1.0, -1.45);
  rbox(yard, 1.7, 0.35, 1.8, worn('#9a948a', 33), 1.1, 0.05, -1.45, 0.08);
  const wheel = (r, x, y) => {
    const g = new THREE.Group(); g.position.set(x, y, -0.3); yard.add(g);
    add(g, new THREE.TorusGeometry(r, 0.1, 12, 40), metal.iron);
    for (let i = 0; i < 3; i++) rbox(g, 0.1, r * 1.9, 0.08, metal.chrome, 0, 0, 0, 0.02).rotation.z = (i * Math.PI) / 3;
    add(g, new THREE.CylinderGeometry(0.16, 0.16, 0.28, 20), metal.red).rotation.x = Math.PI / 2;
    return g;
  };
  const pulley = wheel(0.34, 1.1, 1.0), driven = wheel(0.7, 2.6, 2.1);
  for (const s of [1, -1]) tube(yard, [[1.1 - 0.2 * s, 1.0 + 0.28 * s, -0.3], [2.6 - 0.41 * s, 2.1 + 0.57 * s, -0.3]], 0.07, metal.rubber, 4);
  // inclined auger tube with bolted joints
  const run = new THREE.Group(); run.position.set(2.6, 2.1, -0.9); run.rotation.z = 0.62; yard.add(run);
  add(run, new THREE.CylinderGeometry(0.46, 0.46, 7, 32), metal.red, 3.5, 0, 0).rotation.z = Math.PI / 2;
  for (let x = 0.1; x < 7; x += 1.7) H.flange(run, 0.62, metal.iron, x, 0, 0);
  for (const x of [0.6, 3]) { bar(yard, [2.6 + x, 2.1 + x * 0.55, -0.9], [2.6 + x, 0, -0.2], 0.09, metal.iron); bar(yard, [2.6 + x, 2.1 + x * 0.55, -0.9], [2.6 + x, 0, -1.8], 0.09, metal.iron); }
  // silo seams
  const studs = [];
  for (let y = 1.1; y < 9; y += 1.2) for (let a = -1.3; a < 0.7; a += 0.11) studs.push([6.4 + Math.sin(a) * 6.02, y, -10 + Math.cos(a) * 6.02, Math.sin(a), 0, Math.cos(a)]);
  bolts(yard, studs, 0.06);

  buildCountryside(THREE, yard, P);

  function dust(t) {
    motes.forEach((m, i) => m.position.set(rand(i + 40) * 12 - 8 + Math.sin(t * 0.4 + i) * 0.3, (rand(i + 41) * 9 + t * 0.15) % 9 + 0.3, rand(i + 42) * 8 - 6));
  }
  return { P, bin, cut, yard, shapeGround, shapeKernels, burst, surface, panels, inner, cutaway, lever, pulley, driven, hand, lampMat, dust };
}
