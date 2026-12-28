// Hard-surface parts: bevelled plates, bolts, beams, flanges, motor, auger screw, control panel.
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export function createHard(THREE, P) {
  const { mat, worn, add, tex } = P;
  const metal = {
    galv: worn('#a9b8c2', 41, { metalness: 0.7, roughness: 0.36 }),
    iron: mat('#333d47', { metalness: 0.65, roughness: 0.45 }),
    chrome: mat('#dfe6ea', { metalness: 0.95, roughness: 0.18 }),
    red: worn('#c43a28', 42, { metalness: 0.25, roughness: 0.4 }),
    yellow: worn('#eeb022', 43, { metalness: 0.25, roughness: 0.42 }),
    green: worn('#2f7d63', 44, { metalness: 0.3, roughness: 0.42 }),
    rubber: mat('#17191c', { roughness: 0.85 }),
  };
  const stripes = mat('#ffffff', { map: tex(512, 96, (g) => {
    g.fillStyle = '#f2b92e'; g.fillRect(0, 0, 512, 96); g.fillStyle = '#1d1d1f';
    for (let x = -96; x < 560; x += 96) { g.beginPath(); g.moveTo(x, 96); g.lineTo(x + 48, 96); g.lineTo(x + 144, 0); g.lineTo(x + 96, 0); g.fill(); }
  }) });

  const rbox = (p, w, h, d, m, x, y, z, r = 0.05) => add(p, new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), m, x, y, z);
  const tube = (p, pts, r, m, seg = 48) => add(p, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((v) => new THREE.Vector3(...v)), false, 'catmullrom', 0.12), seg, r, 10), m);
  // a straight round bar between two points
  const bar = (p, a, b, r, m) => {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b), d = vb.clone().sub(va);
    const s = add(p, new THREE.CylinderGeometry(r, r, d.length(), 10), m);
    s.position.copy(va).addScaledVector(d, 0.5);
    s.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    return s;
  };
  // hex bolts with washers, drawn as two instanced meshes
  const hexGeo = new THREE.CylinderGeometry(1, 1, 0.8, 6), washerGeo = new THREE.CylinderGeometry(1.5, 1.5, 0.25, 14);
  const bolts = (p, list, size = 0.07) => {
    const d = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0);
    for (const [geo, lift] of [[washerGeo, 0.12], [hexGeo, 0.55]]) {
      const m = new THREE.InstancedMesh(geo, metal.chrome, list.length);
      list.forEach(([x, y, z, nx = 0, ny = 0, nz = 1], i) => {
        const n = new THREE.Vector3(nx, ny, nz).normalize();
        d.position.set(x, y, z).addScaledVector(n, lift * size);
        d.quaternion.setFromUnitVectors(up, n); d.scale.setScalar(size); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
      });
      m.receiveShadow = true; p.add(m);
    }
  };
  // flat plate with rounded corners, an optional window and a bevelled edge
  const rrect = (path, w, h, r) => {
    const x = -w / 2, y = -h / 2;
    path.moveTo(x + r, y); path.lineTo(x + w - r, y); path.quadraticCurveTo(x + w, y, x + w, y + r);
    path.lineTo(x + w, y + h - r); path.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    path.lineTo(x + r, y + h); path.quadraticCurveTo(x, y + h, x, y + h - r);
    path.lineTo(x, y + r); path.quadraticCurveTo(x, y, x + r, y);
    return path;
  };
  const plate = (p, w, h, t, m, x, y, z, { r = 0.2, hole } = {}) => {
    const s = rrect(new THREE.Shape(), w, h, r);
    if (hole) s.holes.push(rrect(new THREE.Path(), hole[0], hole[1], r * 0.8));
    return add(p, new THREE.ExtrudeGeometry(s, { depth: t, bevelSize: 0.035, bevelThickness: 0.035, bevelSegments: 3, curveSegments: 10 }), m, x, y, z - t / 2);
  };
  // I-beam running along x
  const beam = (p, len, h, m, x, y, z) => {
    const g = new THREE.Group(); g.position.set(x, y, z); p.add(g);
    for (const s of [-1, 1]) rbox(g, len, h * 0.16, h * 0.75, m, 0, s * h * 0.42, 0, 0.02);
    rbox(g, len, h * 0.75, h * 0.14, m, 0, 0, 0, 0.02);
    return g;
  };
  // bolted pipe joint, axis along x
  const flange = (p, r, m, x, y, z) => {
    const g = new THREE.Group(); g.position.set(x, y, z); p.add(g);
    for (const s of [-0.06, 0.06]) add(g, new THREE.CylinderGeometry(r, r, 0.1, 32), m, s, 0, 0).rotation.z = Math.PI / 2;
    const list = [];
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; for (const s of [-1, 1]) list.push([s * 0.11, Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8, s, 0, 0]); }
    bolts(g, list, r * 0.09);
    return g;
  };
  // screw conveyor along x: shaft and helical flighting; rotate .x to run it
  const auger = (p, len, r, x, y, z) => {
    const g = new THREE.Group(); g.position.set(x, y, z); p.add(g);
    const turns = len / (r * 1.5), n = Math.round(turns * 40), pos = [], idx = [];
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * turns * Math.PI * 2, px = -len / 2 + (i / n) * len;
      for (const k of [r * 0.25, r]) pos.push(px, Math.cos(a) * k, Math.sin(a) * k);
      if (i < n) { const b = i * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx); geo.computeVertexNormals();
    add(g, geo, mat('#cfd8de', { metalness: 0.85, roughness: 0.3, side: THREE.DoubleSide }));
    add(g, new THREE.CylinderGeometry(r * 0.27, r * 0.27, len + 0.2, 16), metal.iron).rotation.z = Math.PI / 2;
    return g;
  };
  // electric motor, shaft towards +z
  const motor = (p, x, y, z) => {
    const g = new THREE.Group(); g.position.set(x, y, z); p.add(g);
    const round = (r, len, m, pz) => { const s = add(g, new THREE.CylinderGeometry(r, r, len, 36), m, 0, 0, pz); s.rotation.x = Math.PI / 2; return s; };
    round(0.55, 1.3, metal.green, 0);
    for (let i = 0; i < 9; i++) round(0.66, 0.05, metal.green, -0.5 + i * 0.125);
    round(0.63, 0.18, metal.iron, 0.72); round(0.6, 0.35, metal.iron, -0.85);
    for (let i = -3; i <= 3; i++) rbox(g, 0.05, 0.8 - Math.abs(i) * 0.08, 0.02, metal.rubber, i * 0.12, 0, -1.04, 0.01);
    round(0.13, 0.5, metal.chrome, 1.0);
    rbox(g, 0.5, 0.3, 0.6, metal.iron, 0, 0.75, 0, 0.06);
    bolts(g, [[-0.17, 0.9, -0.2, 0, 1, 0], [0.17, 0.9, -0.2, 0, 1, 0], [-0.17, 0.9, 0.2, 0, 1, 0], [0.17, 0.9, 0.2, 0, 1, 0]], 0.04);
    for (const s of [-1, 1]) rbox(g, 0.35, 0.14, 1.4, metal.iron, s * 0.55, -0.66, 0, 0.04);
    bolts(g, [-1, 1].flatMap((s) => [-0.55, 0.55].map((q) => [s * 0.62, -0.59, q, 0, 1, 0])), 0.06);
    return g;
  };
  return { metal, stripes, rbox, tube, bar, bolts, plate, beam, flange, auger, motor };
}
