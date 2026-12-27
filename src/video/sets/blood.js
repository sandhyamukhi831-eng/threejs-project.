// Inside a blood vessel: biconcave red cells and growing gas bubbles.
import { rand, smooth } from '../kit.js';

export const BLOOD_Y = 80;

export function buildBlood(THREE, kit, scene) {
  const { canvasTex, mat, add } = kit;
  const set = new THREE.Group();
  set.position.y = BLOOD_Y;
  scene.add(set);

  const wall = canvasTex(512, 512, (g) => {
    g.fillStyle = '#6d0d1b'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 260; i++) {
      g.fillStyle = i % 2 ? 'rgba(190,35,50,.3)' : 'rgba(40,0,8,.3)';
      g.beginPath(); g.ellipse(rand(i) * 512, rand(i + 1) * 512, 8 + rand(i + 2) * 30, 4 + rand(i + 3) * 12, 0, 0, 7); g.fill();
    }
  }, [6, 3]);
  const tube = add(set, new THREE.CylinderGeometry(10, 6, 50, 48, 1, true), mat('#ffffff', { map: wall, side: THREE.BackSide, emissive: '#2a0006' }), 0, 0, -12);
  tube.rotation.x = Math.PI / 2;
  tube.castShadow = false;

  add(set, new THREE.CircleGeometry(6.2, 48), mat('#ffffff', { map: wall, emissive: '#3a0008' }), 0, 0, -36);

  // Disc with a dimple on both sides
  const profile = [[0, 0.1], [0.25, 0.14], [0.5, 0.27], [0.72, 0.25], [0.85, 0], [0.72, -0.25], [0.5, -0.27], [0.25, -0.14], [0, -0.1]];
  const cellGeo = new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), 36);
  const cellMat = mat('#c4182c', { roughness: 0.35, emissive: '#3a0008', side: THREE.DoubleSide });
  const cells = Array.from({ length: 70 }, (_, i) => add(set, cellGeo, cellMat, rand(i) * 13 - 6.5, 0, -rand(i + 7) * 16 + 1));
  const bubbleMat = new THREE.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: 0.38, roughness: 0.02, metalness: 0.2, clearcoat: 1, emissive: '#553333', depthWrite: false });
  const bubbles = Array.from({ length: 40 }, (_, i) => add(set, new THREE.SphereGeometry(0.12 + rand(i + 9) * 0.45, 28, 20), bubbleMat, 0, rand(i + 5) * 8 - 4, rand(i + 6) * 3 - 0.5));
  const glint = mat('#ffffff', { emissive: '#ffffff', emissiveIntensity: 1.5 });
  for (const b of bubbles) {
    const r = b.geometry.parameters.radius;
    add(b, new THREE.SphereGeometry(r * 0.13, 8, 8), glint, -r * 0.45, r * 0.45, r * 0.75);
  }
  const lamp = new THREE.PointLight('#ff9a8a', 30, 20, 1.4);
  lamp.position.set(0, 2, -4);
  set.add(lamp);

  function update(t) {
    cells.forEach((c, n) => {
      c.position.y = ((rand(n + 3) * 20 + t * (0.5 + rand(n))) % 20) - 10;
      c.rotation.set(t * 0.6 + n, t * 0.4 + n * 2, n);
    });
    bubbles.forEach((s, n) => {
      s.scale.setScalar(Math.max(0.001, smooth((t - 16.3 - rand(n) * 3) / 1.5)));
      s.position.x = rand(n + 4) * 6 - 3 + Math.sin(t * 2 + n) * 0.15;
    });
  }
  return { set, update };
}
