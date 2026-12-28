// Procedural models: every shape here is generated from a few numbers and a seed.
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const rnd = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// paint a whole geometry one colour (kept as a vertex colour, so parts can be merged into one mesh)
function tint(THREE, geo, color) {
  const c = new THREE.Color(color), n = geo.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return geo.index ? geo.toNonIndexed() : geo;
}

// A dent-corn kernel, about 2 units across: squared-off crown with a dent, narrowing to a pale tip.
export function cornKernel(THREE) {
  const g = new THREE.SphereGeometry(1, 10, 8);
  g.rotateZ(-Math.PI / 2); // poles along x: -x is the tip, +x the crown
  const p = g.attributes.position, col = new Float32Array(p.count * 3);
  const sq = (v, e) => Math.sign(v) * Math.abs(v) ** e;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = (x + 1) / 2, wide = 0.45 + 0.72 * Math.min(1, k * 1.5);
    x = sq(x, 0.7); y = sq(y, 0.75) * wide; z = sq(z, 0.75) * wide;
    const dent = Math.max(0, 1 - (y * y + z * z) * 2.2) * (x > 0.5 ? 1 : 0);
    x -= dent * 0.34;
    p.setXYZ(i, x, y, z);
    const tip = Math.max(0, (-x - 0.45) / 0.55);
    col.set([1 + tip * 0.1, 1 + tip * 0.45 - dent * 0.12, 1 + tip * 2.6], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

// A long leaf: a strip that rises from the stem, arches over and narrows to a point.
function leaf(THREE, y, turn, len, seed) {
  const g = new THREE.PlaneGeometry(1, 1, 2, 9), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const side = p.getX(i) * 2, k = p.getY(i) + 0.5;
    const w = 0.14 * Math.sin(Math.min(1, k * 0.9 + 0.1) * Math.PI);
    p.setXYZ(i, side * w, y + Math.sin(k * 2.3) * len * 0.42 - k * k * len * 0.12 + (side ? 0.035 : -0.02) + Math.sin(k * 14 + seed) * 0.02 * Math.abs(side), k * len * 0.85);
  }
  g.rotateY(turn); g.computeVertexNormals();
  return tint(THREE, g, ['#5f8f2e', '#76a536', '#8cb33f', '#a9a243'][Math.floor(rnd(seed) * 4)]);
}

// One maize plant: tapered jointed stem, alternating leaves, one or two ears with silk, and a tassel.
function stalk(THREE, seed) {
  const h = 2.5 + rnd(seed) * 0.7, parts = [];
  parts.push(tint(THREE, new THREE.CylinderGeometry(0.03, 0.075, h, 7).translate(0, h / 2, 0), '#8aa63c'));
  for (let i = 1; i < 6; i++) parts.push(tint(THREE, new THREE.CylinderGeometry(0.078 - i * 0.007, 0.082 - i * 0.007, 0.05, 7).translate(0, (h * i) / 6.5, 0), '#c2b455'));
  for (let i = 0; i < 9; i++) parts.push(leaf(THREE, 0.25 + i * (h - 0.6) / 9, i * Math.PI + (rnd(seed + i) - 0.5) * 1.4 + seed, 0.8 + rnd(seed + i + 20) * 0.6, seed * 13 + i));
  for (let n = 0; n < 1 + (rnd(seed + 7) > 0.5 ? 1 : 0); n++) {
    const profile = [[0.001, 0], [0.09, 0.06], [0.11, 0.24], [0.085, 0.42], [0.02, 0.55]].map(([r, y]) => new THREE.Vector2(r, y));
    const turn = rnd(seed + 30 + n) * 6.3, y = h * (0.42 + n * 0.16);
    const place = (g) => g.rotateX(0.42).translate(0, 0, 0.08).rotateY(turn).translate(0, y, 0);
    parts.push(tint(THREE, place(new THREE.LatheGeometry(profile, 9)), '#c9cf6a'));
    for (let s = 0; s < 4; s++) parts.push(tint(THREE, place(new THREE.CylinderGeometry(0.004, 0.008, 0.2, 4).translate(0, 0.1, 0).rotateZ((s - 1.5) * 0.45).translate(0, 0.53, 0)), '#8a4a26'));
  }
  for (let i = 0; i < 7; i++) parts.push(tint(THREE, new THREE.CylinderGeometry(0.006, 0.016, 0.45, 4).translate(0, 0.22, 0).rotateZ(i ? 0.35 + rnd(seed + i + 40) * 0.6 : 0).rotateY(i * 1.05).translate(0, h - 0.03, 0), '#d9bd6a'));
  return mergeGeometries(parts);
}

export function buildCountryside(THREE, parent, P) {
  const { mat, add } = P;
  const m = new THREE.Object3D();
  const scatter = (geo, material, count, place) => {
    const mesh = new THREE.InstancedMesh(geo, material, count);
    for (let i = 0; i < count; i++) { place(i, m); m.updateMatrix(); mesh.setMatrixAt(i, m.matrix); }
    mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; parent.add(mesh); return mesh;
  };

  // cornfield: rows of plants behind and beside the machine, five different plants reused
  const plantMat = mat('#ffffff', { vertexColors: true, roughness: 0.75, side: THREE.DoubleSide });
  const spots = [];
  for (let row = 0; row < 12; row++) for (let x = -24; x <= 24; x += 0.75) {
    const z = -5.4 - row * 1.25, s = spots.length;
    if (x > 0.2 && x < 13 && z > -17) continue; // room for the bin and drive
    spots.push([x + (rnd(s) - 0.5) * 0.35, z + (rnd(s + 1) - 0.5) * 0.3]);
  }
  for (let v = 0; v < 5; v++) {
    const mine = spots.filter((_, i) => i % 5 === v);
    scatter(stalk(THREE, v * 3 + 1), plantMat, mine.length, (i, o) => {
      o.position.set(mine[i][0], 0, mine[i][1]);
      o.rotation.set((rnd(i + v) - 0.5) * 0.08, rnd(i + v * 9) * 6.3, (rnd(i + v + 3) - 0.5) * 0.08);
      o.scale.setScalar(0.85 + rnd(i * 3 + v) * 0.35);
    });
  }

  // ground out to the horizon, then rolling hills from layered waves
  add(parent, new THREE.PlaneGeometry(220, 90).rotateX(-Math.PI / 2), mat('#a38b52'), 0, -0.05, -52).castShadow = false;
  const hills = new THREE.PlaneGeometry(220, 34, 160, 24).rotateX(-Math.PI / 2), hp = hills.attributes.position;
  for (let i = 0; i < hp.count; i++) {
    const x = hp.getX(i), z = hp.getZ(i), rise = Math.sin(((z + 17) / 34) * Math.PI);
    hp.setY(i, rise * (3.4 + Math.sin(x * 0.07) * 1.8 + Math.sin(x * 0.19 + z * 0.2) * 0.8 + Math.sin(x * 0.53 + z) * 0.2));
  }
  hills.computeVertexNormals();
  add(parent, hills, mat('#6f9a48', { roughness: 0.9 }), 0, 0, -52).castShadow = false;

  // pebbles: one lumpy rock, scattered at many sizes
  const rock = new THREE.IcosahedronGeometry(1, 1), rp = rock.attributes.position;
  for (let i = 0; i < rp.count; i++) { // equal corners move together, so the rock stays closed
    const k = 0.7 + rnd(Math.round(rp.getX(i) * 50) * 7 + Math.round(rp.getY(i) * 50) * 13 + Math.round(rp.getZ(i) * 50)) * 0.6;
    rp.setXYZ(i, rp.getX(i) * k, rp.getY(i) * k * 0.6, rp.getZ(i) * k);
  }
  rock.computeVertexNormals();
  scatter(rock, mat('#9b8a6c', { roughness: 0.95, flatShading: true }), 420, (i, o) => {
    o.position.set(rnd(i + 70) * 28 - 14, 0.02, rnd(i + 71) * 13 - 4);
    o.rotation.set(0, rnd(i + 72) * 6.3, 0);
    o.scale.setScalar(0.025 + rnd(i + 73) ** 4 * 0.16);
  });

  // clouds: each one a random cluster of squashed balls
  const cloud = new THREE.MeshBasicMaterial({ color: '#f4f9ff' });
  const ball = new THREE.IcosahedronGeometry(1, 3);
  for (let c = 0; c < 7; c++) {
    const puffs = [];
    for (let i = 0; i < 9; i++) {
      const r = 0.7 + rnd(c * 20 + i) * 1.3 * (1 - Math.abs(i - 4) / 6);
      puffs.push(ball.clone().scale(r * 1.3, r * 0.75, r).translate((i - 4) * 1.05, rnd(c + i * 5) * 0.6 + r * 0.25, rnd(c * 3 + i) - 0.5));
    }
    add(parent, mergeGeometries(puffs), cloud, -42 + c * 14 + rnd(c) * 5, 10 + rnd(c + 1) * 6, -64).castShadow = false;
  }
}
