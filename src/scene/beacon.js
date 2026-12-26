import * as THREE from 'three';

export function createBeacon() {
  const group = new THREE.Group();
  group.position.y = 3;

  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0x9fb8ff, emissive: 0x66e0ff, emissiveIntensity: 0.6,
    metalness: 0.3, roughness: 0.2, flatShading: true,
  });
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(1.1), crystalMat);
  crystal.scale.y = 1.7;

  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xc9d2ff, emissive: 0x66e0ff, emissiveIntensity: 0.35,
    metalness: 0.9, roughness: 0.25,
  });
  const rings = [2.2, 2.8, 3.4].map((r, i) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.035, 12, 160), ringMat);
    ring.rotation.set(Math.PI / 2 + i * 0.5, i * 0.7, 0);
    return ring;
  });

  const light = new THREE.PointLight(0x66e0ff, 60, 40);
  group.add(crystal, ...rings, light);

  function update(t, dt, boost, glow) {
    crystal.rotation.y += dt * (0.4 + boost * 4);
    group.position.y = 3 + Math.sin(t * 0.8) * 0.15;
    rings.forEach((ring, i) => {
      ring.rotation.x += dt * (0.15 + i * 0.07 + boost) * (i % 2 ? -1 : 1);
      ring.rotation.y += dt * 0.1;
    });
    crystalMat.emissive.copy(glow);
    ringMat.emissive.copy(glow);
    light.color.copy(glow);
    crystalMat.emissiveIntensity = 0.6 + boost * 1.5;
  }

  return { group, update };
}
