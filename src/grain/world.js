// The sets: corrugated grain bin, golden corn, cutaway with hourglass, machine switch, rescue walls.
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
  for (let i = 0; i < 15; i++) {
    const a = 1.35 + (i / 14) * (Math.PI * 2 - 2.7), x = Math.sin(a) * 11.3, z = Math.cos(a) * 11.3;
    box(bin, 0.18, 22, 0.18, dark, x, 7, z);
    for (let y = 0; y < 14; y += 1.3) add(bin, new THREE.SphereGeometry(0.09, 8, 6), steel, x * 0.985, y, z * 0.985);
  }
  // ladder
  for (const x of [-7.6, -6.4]) box(bin, 0.14, 16, 0.14, yellow, x, 7, -8.2);
  for (let y = 0; y < 15; y += 0.6) box(bin, 1.2, 0.09, 0.09, yellow, -7, y, -8.2);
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
  for (const x of [-2.2, 2.2]) box(hatch, 0.28, 5.5, 0.4, red, x, 0, 0.15);
  for (const y of [-2.7, 2.7]) box(hatch, 4.7, 0.28, 0.4, red, 0, y, 0.15);
  // wooden walkway
  for (let i = 0; i < 9; i++) box(bin, 0.68, 0.22, 3.2, wood, 3.9 + i * 0.72, 1.09, -1.6);
  for (const x of [3.9, 6.6, 9.3]) { box(bin, 0.25, 1.2, 0.25, dark, x, 0.45, -3); box(bin, 0.16, 1.7, 0.16, yellow, x, 2.05, -3.1); }
  box(bin, 5.8, 0.14, 0.14, yellow, 6.6, 2.9, -3.1);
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
  const kernelGeo = new THREE.SphereGeometry(1, 7, 5);
  const kernelMat = mat('#ffffff', { roughness: 0.35, emissive: '#3a2400' });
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

  // ---------- rescue walls: four curved steel panels ----------
  const panels = [0, 1, 2, 3].map((i) => {
    const g = new THREE.Group(); bin.add(g);
    const front = i === 0;
    const m = mat('#b9c6d0', { metalness: 0.7, roughness: 0.3, side: THREE.DoubleSide, transparent: front, opacity: front ? 0.4 : 1, depthWrite: !front });
    const a0 = -Math.PI / 4 + (i * Math.PI) / 2;
    const p = add(g, new THREE.CylinderGeometry(1.75, 1.75, 2.6, 24, 1, true, a0, Math.PI / 2 - 0.04), m);
    p.castShadow = !front;
    for (const y of [-1.2, 1.3]) add(g, new THREE.TorusGeometry(1.75, 0.07, 8, 24, Math.PI / 2 - 0.04), red, 0, y, 0).rotation.set(Math.PI / 2, 0, Math.PI / 2 - a0 - Math.PI / 2 + 0.04);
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
  for (const x of [-6.15, 6.15]) box(cut, 0.3, 12, 2, steel, x, 1.6, -1.3);
  box(cut, 12.4, 10, 0.2, worn('#76899a', 21, { metalness: 0.4 }, [4, 4]), 0, 2.6, -2.2);
  add(cut, new THREE.ConeGeometry(6.5, 2.4, 40, 1, true), worn('#8d9dab', 22, { side: THREE.DoubleSide }), 0, 8.7, -1.3);
  for (const x of [-0.65, 0.65]) box(cut, 0.3, 1.6, 1, dark, x, -5.4, -1);
  cyl(cut, 0.55, 9, red, 4.6, -6, -0.6).rotation.z = Math.PI / 2;
  const stream = makeKernels(cut, 500);
  const glass = new THREE.MeshPhysicalMaterial({ color: '#dff4ff', transparent: true, opacity: 0.22, roughness: 0.03, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false });
  const hg = new THREE.Group(); hg.position.set(-2.1, 5.4, 0); hg.scale.setScalar(0.8); cut.add(hg);
  const prof = [[1.6, -3], [1.65, -2.2], [1.1, -1], [0.14, 0], [1.1, 1], [1.65, 2.2], [1.6, 3]].map(([x, y]) => new THREE.Vector2(x, y));
  add(hg, new THREE.LatheGeometry(prof, 40), glass).castShadow = false;
  for (const y of [-3.25, 3.25]) cyl(hg, 2, 0.45, wood, 0, y, 0, 40);
  for (const x of [-1.85, 1.85]) cyl(hg, 0.12, 6.2, wood, x, 0, 0);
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
    const q = Math.min(1, Math.max(0, (t - 27.2) / 5));
    top.position.y = 1 - q * 0.45; top.scale.setScalar(1 - q * 0.55);
    bottom.position.y = -2.7 + q * 0.4; bottom.scale.setScalar(0.45 + q * 0.55);
    thread.visible = q < 1;
  }

  // ---------- the machine switch, outside ----------
  const yard = new THREE.Group(); yard.position.x = -200; scene.add(yard);
  box(yard, 40, 0.5, 20, worn('#b59b6a', 30, {}, [8, 4]), 0, -0.25, 0);
  const tin = cyl(yard, 6, 14, worn('#aab8c2', 31, { metalness: 0.6 }, [6, 3]), 3.5, 7, -8, 64);
  tin.castShadow = false;
  for (let y = 0.5; y < 14; y += 1.2) add(yard, new THREE.TorusGeometry(6.02, 0.07, 8, 64), steel, 3.5, y, -8).rotation.x = Math.PI / 2;
  box(yard, 2, 2.8, 0.7, worn('#66717c', 32, { metalness: 0.4 }), -1.8, 2.6, -0.6);
  box(yard, 0.3, 2.6, 0.3, dark, -1.8, 0.9, -0.6);
  const lever = new THREE.Group(); lever.position.set(-1.8, 2.5, 0.15); yard.add(lever);
  box(lever, 0.2, 1.2, 0.2, steel, 0, 0.55, 0); add(lever, new THREE.SphereGeometry(0.28, 20, 14), red, 0, 1.2, 0);
  const lampMat = mat('#5cff7a', { emissive: '#22dd44', emissiveIntensity: 2 });
  add(yard, new THREE.SphereGeometry(0.2, 16, 12), lampMat, -1.8, 4.2, -0.4);
  cyl(yard, 1, 1.6, yellow, 3, 1.1, -0.8).rotation.z = Math.PI / 2;
  const pulley = new THREE.Group(); pulley.position.set(4.1, 1.1, -0.8); yard.add(pulley);
  add(pulley, new THREE.TorusGeometry(0.75, 0.13, 10, 32), dark).rotation.y = Math.PI / 2;
  for (let i = 0; i < 3; i++) box(pulley, 0.1, 1.45, 0.1, steel, 0, 0, 0).rotation.x = (i * Math.PI) / 3;
  cyl(yard, 0.45, 9, red, 3.2, 3.6, -2.4).rotation.z = -0.9;

  function dust(t) {
    motes.forEach((m, i) => m.position.set(rand(i + 40) * 12 - 8 + Math.sin(t * 0.4 + i) * 0.3, (rand(i + 41) * 9 + t * 0.15) % 9 + 0.3, rand(i + 42) * 8 - 6));
  }
  return { P, bin, cut, yard, shapeGround, shapeKernels, burst, surface, panels, inner, cutaway, lever, pulley, lampMat, dust };
}
