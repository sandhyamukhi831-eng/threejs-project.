// Shared geometry, materials and small helpers.
import * as THREE from 'three';
import * as G from './geometry.js';

const materials = new Map();
export function mat(color, extra) {
  if (extra) return new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...extra });
  if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({ color, roughness: 0.85 }));
  return materials.get(color);
}

export const geo = {
  box: 'box', // built per size in mesh(), so the bevel never stretches
  ball: G.ball(),
  dot: G.dot(),
  skin: G.skin(),
  rock: G.foliage(),
  pebble: G.pebble(),
  cone: G.roof(),
  round: G.cone(),
  cyl: G.cylinder(),
  limb: G.limb(),
  shell: G.shell(),
  mountain: G.mountain(),
};

export function mesh(geometry, color, scale, position, parent) {
  const isBox = geometry === geo.box;
  const m = new THREE.Mesh(isBox ? G.roundedBox(...scale) : geometry, typeof color === 'number' ? mat(color) : color);
  if (!isBox) m.scale.set(...scale);
  m.position.set(...position);
  m.castShadow = true;
  m.receiveShadow = true;
  if (parent) parent.add(m);
  return m;
}

// Repeatable randomness, so every playback looks the same.
export function random(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const smooth = (a, b, x) => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
