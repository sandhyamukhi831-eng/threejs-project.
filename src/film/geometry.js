// High-poly geometry: rounded boxes, sculpted skin and shell, leafy crowns, shingled roofs.
import * as THREE from 'three';

// Small layered sine noise. It depends only on position, so seams stay closed.
export function noise(x, y, z) {
  return (
    Math.sin(x * 1.7 + y * 2.3) * Math.sin(y * 1.9 + z * 2.1) * Math.sin(z * 1.5 + x * 2.7) +
    0.5 * Math.sin(x * 4.1 - z * 3.7) * Math.sin(y * 4.7 + x * 3.1)
  );
}

// Move every vertex along its direction from the centre by fn(x, y, z).
function sculpt(geometry, fn) {
  const p = geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const k = 1 + fn(x, y, z);
    p.setXYZ(i, x * k, y * k, z * k);
  }
  geometry.computeVertexNormals();
  return geometry;
}

const boxes = new Map();
export function roundedBox(w, h, d) {
  const key = `${w.toFixed(2)},${h.toFixed(2)},${d.toFixed(2)}`;
  if (boxes.has(key)) return boxes.get(key);
  const r = Math.min(0.12, Math.min(w, h, d) * 0.28);
  const geometry = new THREE.BoxGeometry(w, h, d, 8, 8, 8);
  const p = geometry.attributes.position;
  const n = geometry.attributes.normal;
  const half = [w / 2, h / 2, d / 2];
  for (let i = 0; i < p.count; i++) {
    const v = [p.getX(i), p.getY(i), p.getZ(i)];
    // Pull the outer grid lines into the bevel, keeping the faces flat.
    const inner = v.map((value, axis) => {
      const limit = half[axis] - r;
      const step = Math.round((value / half[axis]) * 4); // -4 .. 4
      const flat = Math.abs(step) <= 1 ? step * limit : Math.sign(step) * limit;
      const edge = Math.abs(step) <= 1 ? 0 : (Math.abs(step) - 1) / 3;
      return { flat, out: Math.sign(step) * edge };
    });
    const length = Math.hypot(inner[0].out, inner[1].out, inner[2].out) || 1;
    const dir = inner.map((c) => c.out / length);
    if (dir.every((c) => c === 0)) continue;
    p.setXYZ(i, inner[0].flat + dir[0] * r, inner[1].flat + dir[1] * r, inner[2].flat + dir[2] * r);
    n.setXYZ(i, ...dir);
  }
  boxes.set(key, geometry);
  return geometry;
}

export const ball = () => new THREE.SphereGeometry(1, 48, 32);
export const dot = () => new THREE.SphereGeometry(1, 24, 16);
export const skin = () => sculpt(new THREE.SphereGeometry(1, 128, 96), (x, y, z) => noise(x * 7, y * 7, z * 7) * 0.018);
export const foliage = () => sculpt(new THREE.SphereGeometry(1, 40, 28), (x, y, z) => noise(x * 4, y * 4, z * 4) * 0.14);
export const pebble = () => sculpt(new THREE.SphereGeometry(1, 16, 12), (x, y, z) => noise(x * 2, y * 2, z * 2) * 0.18);
export const cylinder = () => new THREE.CylinderGeometry(1, 1, 1, 64, 4);
export const cone = () => new THREE.ConeGeometry(1, 1, 48, 12);

// A leg or neck with skin folds.
export function limb() {
  const geometry = new THREE.CylinderGeometry(1, 1, 1, 96, 64);
  const p = geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const k = 1 + Math.sin(y * 46 + noise(x * 3, y * 3, z * 3) * 2) * 0.025 + noise(x * 8, y * 20, z * 8) * 0.02;
    p.setXYZ(i, x * k, y, z * k);
  }
  geometry.computeVertexNormals();
  return geometry;
}

// Four-sided roof with rows of shingles.
export function roof() {
  const source = new THREE.ConeGeometry(1, 1, 4, 24);
  const p = source.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const row = Math.round((p.getY(i) + 0.5) * 24);
    const k = row % 3 === 0 ? 1.07 : 1;
    p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k);
  }
  const geometry = source.toNonIndexed();
  geometry.computeVertexNormals();
  return geometry;
}

// The tortoise shell: a dome divided into raised plates with dark grooves.
export function shell() {
  const geometry = new THREE.SphereGeometry(1, 320, 160, 0, Math.PI * 2, 0, Math.PI / 2);
  const seeds = [];
  for (let i = 0; i < 70; i++) {
    const y = 1 - (i + 0.5) / 70;
    const r = Math.sqrt(1 - y * y);
    const a = i * 2.39996;
    seeds.push([Math.cos(a) * r, y, Math.sin(a) * r]);
  }
  const p = geometry.attributes.position;
  const colors = [];
  const light = new THREE.Color(0x8a6c43);
  const dark = new THREE.Color(0x3d2e1c);
  const color = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    let near = 9;
    let next = 9;
    for (const s of seeds) {
      const d = Math.hypot(x - s[0], y - s[1], z - s[2]);
      if (d < near) {
        next = near;
        near = d;
      } else if (d < next) next = d;
    }
    const plate = Math.min(1, (next - near) / 0.06); // 0 in a groove, 1 on a plate
    const ridge = Math.sin(near * 110) * 0.004;
    const k = 1 + plate * 0.035 + plate * ridge + noise(x * 14, y * 14, z * 14) * 0.004;
    p.setXYZ(i, x * k, y * k, z * k);
    color.copy(dark).lerp(light, plate * (0.75 + 0.25 * Math.sin(near * 55)));
    colors.push(color.r, color.g, color.b);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

// A craggy mountain with its snow painted on.
export function mountain() {
  const geometry = new THREE.ConeGeometry(1, 1, 96, 48);
  const p = geometry.attributes.position;
  const colors = [];
  const rock = new THREE.Color(0x6f8fa8);
  const snow = new THREE.Color(0xf4f8ff);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const k = 1 + noise(x * 5, y * 7, z * 5) * 0.16;
    p.setXYZ(i, x * k, y, z * k);
    const c = y + noise(x * 9, y * 3, z * 9) * 0.05 > 0.2 ? snow : rock;
    colors.push(c.r, c.g, c.b);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}
