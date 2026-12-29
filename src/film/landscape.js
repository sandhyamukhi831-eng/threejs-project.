// Meadow, road, trees, fences, mountains and the sea that arrives at the end.
import * as THREE from 'three';
import { geo, mesh, random } from './kit.js';
import { TOTAL } from './story.js';

const SHORE = 34; // where the sand starts once she has stopped
const LOOP = 420;
const wrap = (z) => ((((z + LOOP / 2) % LOOP) + LOOP) % LOOP) - LOOP / 2;

export function createLandscape(scene) {
  const rnd = random(11);
  const land = new THREE.Group();
  scene.add(land);
  const flat = (color, w, d, y) => {
    const m = mesh(geo.box, color, [w, 1, d], [0, y, 0], land);
    m.castShadow = false;
    return m;
  };
  const grass = flat(0x5da83f, 900, 900, -0.5);
  const road = flat(0xc89a62, 26, 900, -0.44);
  const sand = flat(0xf0d49a, 900, 30, -0.38);
  const sea = flat(0x1f86b8, 900, 600, -0.45);

  const scrolling = [];
  const place = (object, x, z) => {
    object.position.set(x, 0, z);
    land.add(object);
    scrolling.push({ object, z });
  };

  const leaves = [0x3f8f3a, 0x6bb445, 0xe9a23b, 0xd884c4, 0xb98ae0];
  for (let i = 0; i < 170; i++) {
    const tree = new THREE.Group();
    const color = leaves[Math.floor(rnd() * leaves.length)];
    mesh(geo.cyl, 0x7a5232, [0.5, 4, 0.5], [0, 2, 0], tree);
    if (i % 3 === 0) {
      mesh(geo.round, 0x2f6f48, [2.6, 7, 2.6], [0, 6, 0], tree);
    } else {
      mesh(geo.rock, color, [2.8, 2.6, 2.8], [0, 5, 0], tree);
      mesh(geo.rock, color, [1.9, 1.8, 1.9], [1.6, 6.3, 0.6], tree);
    }
    tree.scale.setScalar(0.7 + rnd() * 0.7);
    place(tree, (i % 2 ? 1 : -1) * (21 + rnd() * 110), rnd() * LOOP);
  }
  for (let z = 0; z < LOOP; z += 7) {
    for (const x of [-15, 15]) {
      const fence = new THREE.Group();
      mesh(geo.box, 0x8a5a35, [0.4, 2, 0.4], [0, 1, 0], fence);
      mesh(geo.box, 0x9c6a40, [0.2, 0.25, 7], [0, 1.6, 0], fence);
      mesh(geo.box, 0x9c6a40, [0.2, 0.25, 7], [0, 0.9, 0], fence);
      place(fence, x, z);
    }
  }
  for (let i = 0; i < 220; i++) {
    const pebble = new THREE.Group();
    mesh(geo.rock, i % 4 ? 0xa87f52 : 0xd9b98a, [0.2 + rnd() * 0.5, 0.15, 0.2 + rnd() * 0.5], [0, 0.1, 0], pebble);
    place(pebble, (rnd() - 0.5) * 24, rnd() * LOOP);
  }

  const mountains = new THREE.Group();
  scene.add(mountains);
  for (let i = 0; i < 26; i++) {
    // Leave a gap ahead so the horizon over the sea stays open.
    const a = Math.PI * 0.82 + (i / 25) * Math.PI * 1.36;
    const h = 60 + rnd() * 80;
    const x = Math.cos(a) * 390;
    const z = Math.sin(a) * 390;
    mesh(geo.round, 0x6f8fa8, [h * 0.9, h, h * 0.9], [x, h / 2 - 2, z], mountains);
    mesh(geo.round, 0xf4f8ff, [h * 0.28, h * 0.31, h * 0.28], [x, h * 0.845 - 2, z], mountains);
  }

  return {
    update(t, walked) {
      const shore = SHORE + (TOTAL - walked);
      grass.position.z = shore - 450;
      road.position.z = shore - 450;
      sand.position.z = shore + 15;
      sea.position.z = shore + 330;
      sea.position.y = -0.45 + Math.sin(t * 1.3) * 0.04;
      for (const item of scrolling) {
        const z = wrap(item.z - walked);
        item.object.position.z = z;
        item.object.visible = z < shore - 3;
      }
    },
  };
}
