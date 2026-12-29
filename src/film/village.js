// The deck on the shell: houses, clock tower, gardens, bunting and villagers.
import * as THREE from 'three';
import { geo, mat, mesh, random } from './kit.js';
import { createVillager } from './characters.js';

export const DECK_Y = 12;

function house(rnd, windowMaterial) {
  const g = new THREE.Group();
  const walls = [0xf3e3c3, 0xf2b9a0, 0xbfe0d2, 0xf6d36b, 0xd8c4ee];
  const roofs = [0xc9483a, 0x3f7fb5, 0x8a4b8f, 0xd98032, 0x4f8a57];
  const h = 1.3 + rnd() * 1.2;
  mesh(geo.box, walls[Math.floor(rnd() * 5)], [1.8, h, 1.6], [0, h / 2, 0], g);
  const roof = mesh(geo.cone, roofs[Math.floor(rnd() * 5)], [1.55, 1.2, 1.4], [0, h + 0.6, 0], g);
  roof.rotation.y = Math.PI / 4;
  mesh(geo.box, 0x6b4128, [0.4, 0.7, 0.06], [0, 0.35, 0.81], g);
  for (const x of [-0.55, 0.55]) {
    mesh(geo.box, windowMaterial, [0.35, 0.4, 0.06], [x, h * 0.65, 0.81], g);
    mesh(geo.box, windowMaterial, [0.06, 0.4, 0.35], [x > 0 ? 0.91 : -0.91, h * 0.65, 0], g);
  }
  mesh(geo.box, 0x8d6e63, [0.3, 0.7, 0.3], [0.5, h + 0.9, -0.3], g);
  return g;
}

export function createVillage() {
  const rnd = random(23);
  const root = new THREE.Group();
  root.position.y = DECK_Y;
  const windows = mat(0x9ed4ff, { emissive: 0xffb347, emissiveIntensity: 0 });

  mesh(geo.cyl, 0x9b6a43, [8.6, 0.8, 11], [0, -0.4, 0], root);
  mesh(geo.cyl, 0xc9483a, [8.9, 0.25, 11.3], [0, -0.75, 0], root);
  mesh(geo.box, 0xd9b98a, [2.4, 0.08, 18], [0, 0.04, 0], root);
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    const colors = [0xe2483d, 0xf2b632, 0x2fb5a5, 0xf4f1e8];
    mesh(geo.box, colors[i % 4], [0.25, 0.9, 0.25], [Math.cos(a) * 8.3, 0.45, Math.sin(a) * 10.6], root);
  }

  for (const [x, z] of [[-3, -7], [3, -7], [-5.4, -3.5], [5.4, -3.5], [-3.2, -1.5], [3.2, -2], [-5.8, 1.5], [5.8, 1.8], [-3.4, 4], [3.4, 3.6], [-4.6, 6.8]]) {
    const h = house(rnd, windows);
    h.position.set(x, 0, z);
    h.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2;
    root.add(h);
  }

  const tower = new THREE.Group();
  mesh(geo.box, 0xf3e3c3, [2, 5.5, 2], [0, 2.75, 0], tower);
  mesh(geo.cone, 0x3f5f9f, [1.8, 2.4, 1.8], [0, 6.7, 0], tower).rotation.y = Math.PI / 4;
  const face = mesh(geo.cyl, 0xffffff, [0.7, 0.1, 0.7], [0, 4.4, 1.03], tower);
  face.rotation.x = Math.PI / 2;
  mesh(geo.box, 0x222222, [0.08, 0.5, 0.05], [0, 4.6, 1.11], tower);
  mesh(geo.box, 0x222222, [0.35, 0.08, 0.05], [0.16, 4.4, 1.11], tower);
  const bell = mesh(geo.round, 0xe0a92e, [0.55, 0.7, 0.55], [1.4, 3.4, 0], tower);
  tower.position.set(0, 0, -9);
  root.add(tower);

  for (let i = 0; i < 90; i++) {
    const x = (rnd() < 0.5 ? -1 : 1) * (1.6 + rnd() * 0.5);
    const z = (rnd() - 0.5) * 16;
    mesh(geo.pebble, 0x3f8f3a, [0.22, 0.2, 0.22], [x, 0.2, z], root);
    mesh(geo.pebble, [0xff6f91, 0xffd93d, 0xffffff, 0xb98ae0][i % 4], [0.09, 0.09, 0.09], [x, 0.42, z], root);
  }

  const flags = [];
  for (const z of [-4.5, 0.5, 5.5]) {
    for (let i = 0; i <= 14; i++) {
      const x = -4.5 + (i / 14) * 9;
      const y = 3.6 - Math.sin((i / 14) * Math.PI) * 0.7;
      const flag = mesh(geo.cone, [0xe2483d, 0xf2b632, 0x2fb5a5, 0x6f5bd0][i % 4], [0.22, 0.45, 0.04], [x, y, z], root);
      flag.rotation.x = Math.PI;
      flags.push(flag);
    }
  }

  const people = [];
  for (let i = 0; i < 26; i++) {
    const v = createVillager(i);
    const lane = ((i % 3) - 1) * 0.75;
    root.add(v.root);
    people.push({ v, lane, start: (i / 26) * 16, pace: 0.5 + rnd() * 0.5 });
  }
  // Mira, the narrator, and Grandpa wait at the front rail.
  const mira = createVillager(4);
  const grandpa = createVillager(10);
  mira.root.position.set(-0.7, 0, 9.4);
  grandpa.root.position.set(0.7, 0, 9.4);
  mira.root.scale.setScalar(1.25);
  grandpa.root.scale.setScalar(1.5);
  root.add(mira.root, grandpa.root);

  return {
    root,
    update(t, glow) {
      windows.emissiveIntensity = glow;
      const mood = t > 38 ? (t > 52 ? 'cheer' : 'walk') : t > 18 && t < 23 ? 'dance' : 'walk';
      for (const p of people) {
        const hurry = t > 38 && t < 47 ? 2 : 1;
        p.v.root.position.set(p.lane, 0, ((p.start + t * p.pace * hurry) % 16) - 7.3);
        p.v.pose(t, mood);
      }
      mira.pose(t, t > 52 ? 'cheer' : 'dance');
      grandpa.pose(t * 0.6, t > 57 ? 'cheer' : 'walk');
      flags.forEach((f, i) => (f.rotation.z = Math.sin(t * 4 + i) * 0.2));
      bell.rotation.z = t > 38 && t < 43 ? Math.sin(t * 12) * 0.7 : 0;
    },
  };
}
