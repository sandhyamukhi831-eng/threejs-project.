// Ship deck and the decompression chamber with a furnished cabin inside.
import { rand } from '../kit.js';

export function buildDeck(THREE, kit, scene) {
  const { canvasTex, mat, painted, add, box, cyl, ball, ring, pipe, label } = kit;
  const set = new THREE.Group();
  scene.add(set);

  const cream = painted('#e9dcbc', 1), coral = painted('#cf4f32', 2), teal = painted('#2b6c86', 3);
  const steel = mat('#aab6bf', { metalness: 0.85, roughness: 0.32 });
  const brass = mat('#c99a42', { metalness: 0.8, roughness: 0.35 });
  const dark = mat('#222c36', { metalness: 0.4 });
  const wood = painted('#8d5a34', 4);

  // Plank floor with grain and seams
  const planks = canvasTex(1024, 1024, (g) => {
    for (let i = 0; i < 16; i++) {
      g.fillStyle = `hsl(27, ${48 + rand(i) * 10}%, ${45 + rand(i + 5) * 14}%)`; g.fillRect(i * 64, 0, 64, 1024);
      for (let n = 0; n < 70; n++) {
        g.fillStyle = 'rgba(70,35,10,.22)';
        g.fillRect(i * 64 + rand(n + i * 80) * 60, rand(n + i * 90 + 1) * 1024, 2, 20 + rand(n) * 130);
      }
      g.fillStyle = '#3d2212'; g.fillRect(i * 64, 0, 4, 1024); g.fillRect(i * 64, rand(i + 9) * 1000, 64, 4);
    }
  }, [3, 3]);
  add(set, new THREE.PlaneGeometry(40, 40), mat('#ffffff', { map: planks, roughness: 0.6 })).rotation.x = -Math.PI / 2;

  // Sea, clouds, railing
  const water = add(set, new THREE.PlaneGeometry(400, 200), mat('#1d6f9c', { roughness: 0.25, metalness: 0.3 }), 0, -0.6, -121);
  water.rotation.x = -Math.PI / 2;
  const cloud = mat('#ffffff', { emissive: '#8899aa', emissiveIntensity: 0.5, roughness: 1, fog: false });
  for (let i = 0; i < 42; i++) ball(set, 1 + rand(i) * 2.2, cloud, -45 + (i % 6) * 17 + rand(i + 1) * 6, 6 + (i % 2) * 7 + rand(i + 2) * 2, -70).castShadow = false;
  for (let x = -16; x <= 16; x += 2) cyl(set, 0.08, 1.6, steel, x, 0.8, -12);
  for (const y of [0.9, 1.6]) cyl(set, 0.07, 32, steel, 0, y, -12).rotation.z = Math.PI / 2;
  ring(set, 0.55, 0.17, coral, -5, 1.1, -11.8);
  ring(set, 0.55, 0.17, coral, 7, 1.1, -11.8);

  // Chamber shell: cream outside, warm lining inside
  const shell = add(set, new THREE.CylinderGeometry(2.6, 2.6, 6, 56, 1, true), cream, 0, 2.8, -3.3);
  shell.rotation.x = Math.PI / 2;
  const lining = add(set, new THREE.CylinderGeometry(2.55, 2.55, 6, 56, 1, true), painted('#b98a55', 5, { side: THREE.BackSide }), 0, 2.8, -3.3);
  lining.rotation.x = Math.PI / 2;
  lining.castShadow = false;
  add(set, new THREE.CircleGeometry(2.55, 56), painted('#a5774a', 6), 0, 2.8, -6.25);
  for (const z of [-0.5, -2.4, -4.4, -6.2]) ring(set, 2.63, 0.13, teal, 0, 2.8, z);

  // Thick front flange with a round opening
  const face = new THREE.Shape().absarc(0, 0, 2.62, 0, Math.PI * 2);
  face.holes.push(new THREE.Path().absarc(0, -0.1, 1.55, 0, Math.PI * 2, true));
  const flange = new THREE.ExtrudeGeometry(face, { depth: 0.3, bevelSize: 0.05, bevelThickness: 0.05, curveSegments: 56 });
  add(set, flange, cream, 0, 2.8, -0.4);
  ring(set, 1.62, 0.09, steel, 0, 2.7, -0.04);
  ring(set, 2.05, 0.11, teal, 0, 2.75, -0.05);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    cyl(set, 0.11, 0.16, steel, Math.cos(a) * 2.36, 2.8 + Math.sin(a) * 2.36, 0, 6).rotation.x = Math.PI / 2;
  }
  label(set, 1.3, 0.32, 'UNDER PRESSURE', '#f4c542', '#24161f', 0, 0.56, 0.16);
  label(set, 0.7, 0.26, 'DDC-2', '#f1e6cf', '#24161f', -1.45, 4.35, 0.17);

  // Cabin: floor, bunk, lockers, table, lamps, gauges, porthole
  box(set, 3.4, 0.12, 5.8, painted('#7d8a8f', 7), 0, 1.19, -3.25);
  for (let i = 0; i < 4; i++) box(set, 0.8, 0.02, 0.28, i % 2 ? coral : teal, 0, 1.26, -1.2 - i * 0.55);
  for (const y of [2.1, 3.45]) {
    box(set, 1.1, 0.16, 2.8, wood, -1.75, y, -3.6);
    box(set, 1.0, 0.2, 2.6, painted('#3f6e9e', 8), -1.73, y + 0.17, -3.6);
    ball(set, 0.3, mat('#f4f0e6'), -1.7, y + 0.34, -2.5).scale.set(1.2, 0.5, 0.8);
  }
  for (const z of [-2.6, -3.7, -4.8]) {
    box(set, 0.6, 1.5, 0.95, painted('#9a4e2e', 9), 1.9, 2, z);
    ball(set, 0.06, brass, 1.58, 2.2, z + 0.25);
  }
  cyl(set, 0.62, 0.1, wood, 1.2, 2.15, -1.7);
  cyl(set, 0.07, 0.9, steel, 1.2, 1.7, -1.7);
  cyl(set, 0.13, 0.32, mat('#d8e8f5', { metalness: 0.6, roughness: 0.3 }), 1.0, 2.36, -1.6);
  ball(set, 0.22, mat('#f1e6cf'), 1.4, 2.24, -1.8).scale.y = 0.55;
  for (const z of [-1.4, -3.4, -5.4]) {
    ball(set, 0.2, mat('#fff3c4', { emissive: '#ffd27a', emissiveIntensity: 2 }), 0, 5.12, z).castShadow = false;
    ring(set, 0.26, 0.04, steel, 0, 5.1, z).rotation.x = Math.PI / 2;
  }
  const lamp = new THREE.PointLight('#ffc98a', 14, 9, 1.6);
  lamp.position.set(0, 4.4, -2);
  set.add(lamp);
  for (const [x, c] of [[-1, coral], [-0.75, teal], [0.75, brass], [1, coral]]) pipe(set, [[x, 4.9, -0.6], [x * 1.1, 5.05, -3], [x, 4.9, -6.1]], 0.07, c);
  ring(set, 0.55, 0.12, brass, 0, 3.5, -6.15);
  add(set, new THREE.CircleGeometry(0.52, 32), mat('#7cc8ee', { emissive: '#3c8ab5' }), 0, 3.5, -6.18);
  const jacket = ball(set, 0.42, painted('#31506b', 10), -1.4, 3.1, -5.6);
  jacket.scale.set(0.8, 1.7, 0.5);

  // Hinged glass hatch with a hand wheel
  const door = new THREE.Group();
  door.position.set(-1.75, 2.7, 0.2);
  set.add(door);
  ring(door, 1.68, 0.16, coral, 1.75, 0, 0);
  const glass = add(door, new THREE.CircleGeometry(1.55, 56), mat('#cdefff', { transparent: true, opacity: 0.1, roughness: 0.05, metalness: 0.3, depthWrite: false }), 1.75, 0, 0.04);
  glass.castShadow = false;
  for (const y of [-0.8, 0.8]) box(door, 0.55, 0.24, 0.2, teal, 0.1, y, 0.05);
  box(door, 0.22, 0.75, 0.22, steel, 3.45, 0, 0.14);
  const wheel = new THREE.Group();
  wheel.position.set(3.05, -1.35, 0.35);
  door.add(wheel);
  ring(wheel, 0.42, 0.06, coral, 0, 0, 0);
  for (let i = 0; i < 3; i++) cyl(wheel, 0.035, 0.84, coral).rotation.z = (i * Math.PI) / 3;
  ball(wheel, 0.1, steel);

  // Big dial gauge
  const gauge = new THREE.Group();
  gauge.position.set(2.05, 4.95, 0.15);
  set.add(gauge);
  cyl(gauge, 0.6, 0.18, steel, 0, 0, -0.08, 40).rotation.x = Math.PI / 2;
  ring(gauge, 0.58, 0.07, brass, 0, 0, 0.02);
  add(gauge, new THREE.CircleGeometry(0.56, 40), mat('#ffffff', {
    map: canvasTex(256, 256, (g) => {
      g.fillStyle = '#fbf6e8'; g.fillRect(0, 0, 256, 256);
      g.translate(128, 128); g.fillStyle = '#24161f';
      for (let i = 0; i <= 30; i++) { g.save(); g.rotate(-2.4 + i * 0.16); g.fillRect(-2, -116, 4, i % 5 ? 12 : 26); g.restore(); }
      g.font = '900 30px Arial'; g.textAlign = 'center'; g.fillText('FEET', 0, 56);
    }),
  }), 0, 0, 0.03);
  const needle = new THREE.Group();
  gauge.add(needle);
  box(needle, 0.05, 0.48, 0.03, coral, 0, 0.18, 0.08);

  // Outside clutter: saddles, pipework, gas bottles, crates, hose
  for (const z of [-1.6, -5]) for (const x of [-1.7, 1.7]) box(set, 0.55, 0.9, 0.7, teal, x, 0.45, z);
  pipe(set, [[2.3, 4, -1], [3.4, 3.6, -1], [3.6, 1.5, -1.4], [3.6, 0, -1.4]], 0.14, coral);
  pipe(set, [[-2.4, 3.6, -1.5], [-3.3, 3, -1], [-3.4, 0.3, 0], [-4.8, 0.14, 2.4], [-8, 0.14, 3]], 0.12, dark);
  for (let i = 0; i < 5; i++) {
    const c = painted(i % 2 ? '#2f8a55' : '#d9a421', 11 + i);
    cyl(set, 0.36, 2.2, c, 4.3 + i * 0.78, 1.1, -3 - (i % 2) * 0.3);
    ball(set, 0.36, c, 4.3 + i * 0.78, 2.2, -3 - (i % 2) * 0.3);
    cyl(set, 0.1, 0.35, brass, 4.3 + i * 0.78, 2.65, -3 - (i % 2) * 0.3);
  }
  for (const [x, y, z, s] of [[-4.6, 0.6, -2, 1.2], [-5.9, 0.6, -2.6, 1.2], [-5, 1.7, -2.3, 1]]) {
    box(set, s, s, s, wood, x, y, z).rotation.y = x;
    label(set, s * 0.6, s * 0.25, 'FRAGILE', '#f1e6cf', '#b3261e', x, y, z + s * 0.75);
  }
  for (const x of [-7.5, 8.5]) for (let i = 0; i < 4; i++) ring(set, 0.7, 0.14, dark, x, 0.15 + i * 0.27, 0).rotation.x = Math.PI / 2;

  return { set, door, wheel, needle };
}
