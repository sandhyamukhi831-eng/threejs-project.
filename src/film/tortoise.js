// Moss, the giant tortoise, plus the hatchlings waiting on the beach.
import * as THREE from 'three';
import { geo, mat, mesh, random, smooth } from './kit.js';
import { createVillage } from './village.js';

const SKIN = 0x7f9c5a;
const DARK = 0x66804a;
const SHELL = 0x6d5436;

export function createTortoise() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const dome = new THREE.SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2);
  mesh(dome, SHELL, [10.5, 6.1, 13.5], [0, 5.5, 0], body);
  mesh(geo.cyl, 0xd8c184, [10.8, 1.2, 13.8], [0, 5.2, 0], body);
  // Raised plates around the shell.
  for (const [ring, count] of [[0.28, 14], [0.62, 10]]) {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const c = Math.cos(ring);
      const p = mesh(geo.rock, i % 2 ? 0x8a6c43 : 0x7d6140, [2.2, 0.7, 2.6],
        [Math.cos(a) * 10.3 * c, 5.5 + Math.sin(ring) * 7, Math.sin(a) * 13.2 * c], body);
      p.lookAt(p.position.x * 2, p.position.y + 8, p.position.z * 2);
      p.rotateX(Math.PI / 2);
    }
  }
  const rnd = random(31);
  for (let i = 0; i < 50; i++) {
    const a = rnd() * Math.PI * 2;
    mesh(geo.rock, 0x5f9b45, [0.5 + rnd() * 0.8, 0.35, 0.5 + rnd() * 0.8], [Math.cos(a) * 10.4, 5.9, Math.sin(a) * 13.4], body);
  }

  const village = createVillage();
  body.add(village.root);

  const legs = [[-8.5, 8], [8.5, -8], [8.5, 8], [-8.5, -8]].map(([x, z]) => {
    const hip = new THREE.Group();
    hip.position.set(x, 6.4, z);
    mesh(geo.cyl, SKIN, [2.3, 5.4, 2.3], [0, -2.7, 0], hip);
    mesh(geo.ball, DARK, [2.7, 1.2, 3], [0, -5.4, 0.4], hip);
    for (const dx of [-1.4, 0, 1.4]) mesh(geo.round, 0xe8dcc0, [0.45, 1, 0.45], [dx, -5.7, 3.1], hip).rotation.x = Math.PI / 2;
    root.add(hip);
    return hip;
  });

  mesh(geo.round, SKIN, [1.6, 5, 1.6], [0, 5, -15], body).rotation.x = -Math.PI / 2;

  const neck = new THREE.Group();
  neck.position.set(0, 6, 11.5);
  body.add(neck);
  mesh(geo.cyl, SKIN, [2.4, 7, 2.4], [0, 0.8, 2.6], neck).rotation.x = 1.25;
  const head = new THREE.Group();
  head.position.set(0, 2, 7);
  neck.add(head);
  mesh(geo.ball, SKIN, [3.4, 2.9, 3.8], [0, 0, 0], head);
  mesh(geo.ball, 0x9db56f, [2.8, 1.5, 2.8], [0, -1.1, 1.5], head);
  mesh(geo.box, 0x3f4f30, [3, 0.16, 0.2], [0, -0.9, 4.15], head);
  for (const x of [-0.7, 0.7]) mesh(geo.ball, 0x2c3a22, [0.18, 0.14, 0.1], [x, -0.1, 4], head);
  const eyes = [-1, 1].map((side) => {
    const eye = new THREE.Group();
    eye.position.set(side * 2.2, 0.8, 2.3);
    eye.rotation.y = side * 0.55;
    mesh(geo.ball, mat(0xffffff, { roughness: 0.25 }), [1, 1.05, 0.7], [0, 0, 0], eye);
    mesh(geo.ball, mat(0x3a2413, { roughness: 0.15 }), [0.55, 0.62, 0.3], [0, 0, 0.6], eye);
    mesh(geo.ball, mat(0xffffff, { emissive: 0xffffff }), [0.14, 0.14, 0.08], [0.2, 0.22, 0.88], eye);
    head.add(eye);
    mesh(geo.ball, DARK, [1.2, 0.35, 0.9], [side * 2.2, 1.9, 2.2], head).rotation.z = -side * 0.2;
    return eye;
  });

  return {
    root,
    update(t, walked, glow) {
      const moving = 1 - smooth(46, 50, t);
      const phase = walked * 0.42;
      legs.forEach((leg, i) => {
        const p = phase + (i < 2 ? 0 : Math.PI);
        leg.rotation.x = Math.sin(p) * 0.26 * moving;
        leg.position.y = 6.4 + Math.max(0, Math.cos(p)) * 0.8 * moving;
      });
      body.position.y = Math.abs(Math.sin(phase)) * 0.25 * moving;
      body.rotation.z = Math.sin(phase) * 0.012 * moving;
      const bow = smooth(50, 55, t);
      neck.rotation.x = bow * 0.38 + Math.sin(t * 1.4) * 0.025;
      head.rotation.x = -bow * 0.15;
      head.rotation.y = Math.sin(t * 0.7) * 0.12 * (1 - bow);
      const blink = t % 4.3 < 0.16 ? 0.1 : 1;
      eyes.forEach((e) => (e.scale.y = blink));
      village.update(t, glow);
    },
  };
}

export function createHatchlings(scene) {
  const rnd = random(41);
  const list = [];
  for (let i = 0; i < 46; i++) {
    const g = new THREE.Group();
    const dome = new THREE.Group();
    mesh(geo.ball, SHELL, [0.9, 0.55, 1.1], [0, 0.55, 0], dome);
    mesh(geo.ball, 0x8a6c43, [0.55, 0.3, 0.65], [0, 0.98, 0], dome);
    mesh(geo.ball, SKIN, [0.4, 0.36, 0.45], [0, 0.6, 1.2], dome);
    for (const x of [-0.18, 0.18]) mesh(geo.ball, 0x14100c, [0.08, 0.1, 0.07], [x, 0.72, 1.58], dome);
    for (const [x, z] of [[-0.8, 0.6], [0.8, 0.6], [-0.8, -0.6], [0.8, -0.6]]) mesh(geo.ball, DARK, [0.3, 0.2, 0.4], [x, 0.2, z], dome);
    g.add(dome);
    g.scale.setScalar(0.7 + rnd() * 0.7);
    scene.add(g);
    list.push({ g, x: (rnd() - 0.5) * 44, z: 27 + rnd() * 16, delay: rnd() * 3, a: (rnd() - 0.5) * 0.8 });
  }
  return {
    update(t) {
      for (const h of list) {
        const k = smooth(45.5 + h.delay, 53 + h.delay, t);
        h.g.visible = t > 44;
        h.g.position.set(h.x, -0.9 + Math.min(1, k * 3) * 0.9 + Math.abs(Math.sin(t * 6 + h.delay * 9)) * 0.12, h.z + (1 - k) * 12);
        h.g.rotation.y = Math.PI + h.a + Math.sin(t * 3 + h.delay * 5) * 0.1;
      }
    },
  };
}
