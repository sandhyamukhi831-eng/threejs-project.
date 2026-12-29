// Blocky villagers with swinging shoulders and hips.
import * as THREE from 'three';
import { geo, mesh } from './kit.js';

const SKIN = [0xf2c9a0, 0xc98e62, 0x8a5a3b, 0xf6dcb8];
const SHIRT = [0xe2483d, 0x2fb5a5, 0xf2b632, 0x6f5bd0, 0xef7fb0, 0x3f8fe0, 0xf4f1e8];
const HAIR = [0x2a1c14, 0x6b3f20, 0xd9a441, 0xdcdcdc];

export function createVillager(i) {
  const root = new THREE.Group();
  const skin = SKIN[i % SKIN.length];
  const shirt = SHIRT[i % SHIRT.length];
  mesh(geo.box, shirt, [0.62, 0.6, 0.34], [0, 0.88, 0], root);
  mesh(geo.box, skin, [0.42, 0.4, 0.4], [0, 1.39, 0], root);
  mesh(geo.box, HAIR[(i * 3) % HAIR.length], [0.46, 0.14, 0.44], [0, 1.63, -0.01], root);
  for (const x of [-0.09, 0.09]) mesh(geo.box, 0x1a1410, [0.05, 0.07, 0.02], [x, 1.43, 0.21], root);
  mesh(geo.box, 0x7a3b30, [0.16, 0.035, 0.02], [0, 1.3, 0.21], root);
  const limb = (x, y, w, length, color) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, 0);
    mesh(geo.box, color, [w, length, w], [0, -length / 2, 0], pivot);
    root.add(pivot);
    return pivot;
  };
  const arms = [limb(-0.43, 1.16, 0.22, 0.6, skin), limb(0.43, 1.16, 0.22, 0.6, skin)];
  const legs = [limb(-0.16, 0.58, 0.28, 0.58, 0x34405e), limb(0.16, 0.58, 0.28, 0.58, 0x34405e)];
  return {
    root,
    // mood: 'walk', 'dance' or 'cheer'
    pose(t, mood) {
      const swing = Math.sin(t * (mood === 'walk' ? 7 : 9) + i);
      legs[0].rotation.x = swing * 0.6;
      legs[1].rotation.x = -swing * 0.6;
      if (mood === 'walk') {
        arms[0].rotation.set(-swing * 0.6, 0, 0);
        arms[1].rotation.set(swing * 0.6, 0, 0);
      } else {
        const lift = mood === 'cheer' ? 2.7 : 1.8;
        arms[0].rotation.set(0, 0, -lift - swing * 0.35);
        arms[1].rotation.set(0, 0, lift - swing * 0.35);
      }
    },
  };
}
