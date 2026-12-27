// Seabed, leaking pipeline, diving bell, fish and light shafts.
import { rand } from '../kit.js';

export const SEA_Y = -40;

export function buildSea(THREE, kit, scene) {
  const { canvasTex, mat, painted, add, box, cyl, ball, ring, pipe, label } = kit;
  const set = new THREE.Group();
  set.position.y = SEA_Y;
  scene.add(set);
  const yellow = painted('#e0a51f', 21), red = painted('#b83d2c', 22);
  const steel = mat('#8fa3ad', { metalness: 0.8, roughness: 0.4 });
  const glow = mat('#e8fbff', { emissive: '#bff2ff', emissiveIntensity: 2.5 });

  const sand = canvasTex(512, 512, (g) => {
    g.fillStyle = '#94845f'; g.fillRect(0, 0, 512, 512);
    g.strokeStyle = 'rgba(255,250,220,.35)'; g.lineWidth = 9;
    for (let y = 0; y < 520; y += 40) { g.beginPath(); for (let x = 0; x <= 512; x += 16) g.lineTo(x, y + Math.sin((x / 512) * Math.PI * 6) * 10); g.stroke(); }
    for (let i = 0; i < 2500; i++) { g.fillStyle = 'rgba(60,45,20,.18)'; g.fillRect(rand(i) * 512, rand(i + 1) * 512, 3, 3); }
  }, [8, 8]);
  add(set, new THREE.PlaneGeometry(90, 90), mat('#ffffff', { map: sand, roughness: 1 }), 0, -3, 0).rotation.x = -Math.PI / 2;

  const main = painted('#c9ced0', 23);
  cyl(set, 0.55, 34, main, 0, -2.3, -1, 32).rotation.z = Math.PI / 2;
  for (let i = -15; i <= 15; i += 3) {
    ring(set, 0.62, 0.11, steel, i, -2.3, -1).rotation.y = Math.PI / 2;
    box(set, 0.5, 0.5, 1.4, painted('#59656b', 24), i + 1, -2.85, -1);
  }
  ring(set, 0.6, 0.22, yellow, 1.6, -2.3, -1).rotation.y = Math.PI / 2;
  pipe(set, [[1.6, -1.75, -1], [1.9, -0.6, -1], [1.3, 0.4, -1.3], [2.1, 1.6, -1.6], [1.5, 3.2, -2]], 0.11, mat('#0c0a0d', { roughness: 0.15, metalness: 0.5 }));

  for (let i = 0; i < 80; i++) {
    const r = add(set, new THREE.DodecahedronGeometry(0.2 + rand(i) * 0.8, 1), painted(i % 3 ? '#5d6f68' : '#7c6a5c', 30), rand(i + 1) * 36 - 18, -3, -3 - rand(i + 2) * 14);
    r.scale.y = 0.65; r.rotation.set(i, i * 2, 0);
  }
  for (let i = 0; i < 36; i++) {
    const x = rand(i + 50) * 24 - 12, z = -3 - rand(i + 51) * 9, h = 0.6 + rand(i + 52) * 1.8;
    pipe(set, [[x, -3, z], [x + 0.25, -3 + h * 0.5, z], [x - 0.15, -3 + h, z]], 0.07, mat(['#2f8f5b', '#d9566b', '#e8862f'][i % 3]));
  }

  // Diving bell in a frame, with lamps
  const bell = new THREE.Group();
  bell.position.set(3.3, 1.6, -4.5);
  set.add(bell);
  ball(bell, 1.5, yellow);
  ring(bell, 0.68, 0.16, steel, -0.1, 0.1, 1.42);
  add(bell, new THREE.CircleGeometry(0.66, 32), mat('#8fe0ff', { emissive: '#2d93bd' }), -0.1, 0.1, 1.44);
  for (const y of [-1.7, 1.7]) ring(bell, 1.75, 0.11, red, 0, y, 0).rotation.x = Math.PI / 2;
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; cyl(bell, 0.07, 3.4, steel, Math.cos(a) * 1.75, 0, Math.sin(a) * 1.75); }
  for (const x of [-1.5, 1.5]) ball(bell, 0.2, glow, x, -1.5, 1.1);
  cyl(bell, 0.1, 24, steel, 0, 13.5, 0);
  label(bell, 1.1, 0.34, 'BELL 1', '#f1e6cf', '#24161f', 0, -0.95, 1.5);
  const lamp = new THREE.PointLight('#bff2ff', 25, 14, 1.6);
  lamp.position.set(1, 1, 1);
  set.add(lamp);

  const beam = new THREE.MeshBasicMaterial({ color: '#9fe6ff', transparent: true, opacity: 0.06, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  for (let i = 0; i < 7; i++) {
    const s = add(set, new THREE.CylinderGeometry(0.2, 1.2 + rand(i), 22, 20, 1, true), beam, -12 + i * 4, 7, -9);
    s.rotation.z = 0.25; s.castShadow = s.receiveShadow = false;
  }

  const fish = Array.from({ length: 26 }, (_, i) => {
    const f = new THREE.Group();
    const skin = mat(['#ffd166', '#bfe3ff', '#ff8a5c'][i % 3], { roughness: 0.3, metalness: 0.3 });
    ball(f, 0.2, skin).scale.set(1.8, 0.8, 0.45);
    add(f, new THREE.ConeGeometry(0.16, 0.28, 3), skin, -0.45, 0, 0).rotation.z = -Math.PI / 2;
    for (const z of [-0.09, 0.09]) ball(f, 0.035, mat('#111111'), 0.22, 0.03, z);
    f.scale.setScalar(0.6 + rand(i) * 0.7);
    set.add(f);
    return f;
  });
  const dots = Array.from({ length: 120 }, (_, i) => ball(set, 0.015 + rand(i) * 0.03, glow, rand(i + 1) * 16 - 8, 0, rand(i + 2) * 10 - 6));

  function update(t) {
    fish.forEach((f, n) => f.position.set(((rand(n) * 30 + t * (0.8 + rand(n + 2))) % 30) - 15, 0.5 + rand(n + 1) * 6 + Math.sin(t * 2 + n) * 0.2, -4 - rand(n + 3) * 7));
    dots.forEach((d, n) => { d.position.y = -3 + ((rand(n + 5) * 10 + t * (0.3 + rand(n))) % 10); });
  }
  return { set, update };
}
