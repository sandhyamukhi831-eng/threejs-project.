import * as THREE from 'three';

export function createEmbers(count = 350) {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const radius = 0.5 + Math.random() * 6;
    positions.set([Math.cos(angle) * radius, Math.random() * 9, Math.sin(angle) * radius], i * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    color: 0x66e0ff, size: 0.06, transparent: true, opacity: 0.85,
    depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(geo, mat);

  function update(dt, boost, glow) {
    const attr = geo.attributes.position;
    for (let i = 0; i < count; i++) {
      let y = attr.getY(i) + dt * (0.25 + (i % 5) * 0.08 + boost * 3);
      if (y > 9) y -= 9;
      attr.setY(i, y);
    }
    attr.needsUpdate = true;
    points.rotation.y += dt * 0.05;
    mat.color.copy(glow);
  }

  return { points, update };
}
