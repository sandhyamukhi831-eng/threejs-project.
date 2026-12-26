import * as THREE from 'three';

// A low-poly horse built from primitives. It faces +x and gallops in a circle.
export function createHorse(radius = 5) {
  const group = new THREE.Group();
  const body = new THREE.Group();
  const coat = new THREE.MeshStandardMaterial({ color: 0xe8ecff, emissive: 0x66e0ff, emissiveIntensity: 0.12, roughness: 0.6, flatShading: true });
  const hair = new THREE.MeshStandardMaterial({ color: 0x9fb8ff, emissive: 0x66e0ff, emissiveIntensity: 0.6, flatShading: true });

  function part(parent, geo, mat, x, y, z = 0, rz = 0) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.rotation.z = rz;
    parent.add(mesh);
    return mesh;
  }

  part(body, new THREE.CapsuleGeometry(0.42, 0.9, 4, 10), coat, 0, 1.5, 0, Math.PI / 2); // barrel
  part(body, new THREE.SphereGeometry(0.46, 10, 8), coat, 0.5, 1.53);                    // chest
  part(body, new THREE.SphereGeometry(0.47, 10, 8), coat, -0.5, 1.56);                   // rump
  part(body, new THREE.CylinderGeometry(0.17, 0.32, 1, 8), coat, 0.95, 1.98, 0, -0.7);   // neck
  part(body, new THREE.CylinderGeometry(0.13, 0.22, 0.65, 8), coat, 1.48, 2.24, 0, -2.0); // head
  for (const z of [-0.11, 0.11]) part(body, new THREE.ConeGeometry(0.07, 0.24, 5), coat, 1.25, 2.53, z, 0.2);
  for (let i = 0; i < 7; i++) {
    part(body, new THREE.ConeGeometry(0.09, 0.4, 5), hair, 0.55 + i * 0.1, 1.98 + i * 0.085, 0, 0.9);
  }
  const tail = new THREE.Group();
  tail.position.set(-0.9, 1.7, 0);
  part(tail, new THREE.ConeGeometry(0.17, 1.1, 7), hair, -0.45, -0.25, 0, 2.08);
  body.add(tail);

  // Each leg has a hip pivot and a knee pivot. phase sets its place in the stride.
  const legs = [
    { x: 0.55, z: 0.25, phase: 0.0, bend: -1 },
    { x: 0.55, z: -0.25, phase: 0.6, bend: -1 },
    { x: -0.55, z: 0.25, phase: 3.0, bend: 1 },
    { x: -0.55, z: -0.25, phase: 3.6, bend: 1 },
  ].map((leg) => {
    const hip = new THREE.Group();
    hip.position.set(leg.x, 1.4, leg.z);
    part(hip, new THREE.CylinderGeometry(0.15, 0.09, 0.7, 7), coat, 0, -0.33);
    const knee = new THREE.Group();
    knee.position.y = -0.66;
    part(knee, new THREE.CylinderGeometry(0.085, 0.06, 0.62, 7), coat, 0, -0.29);
    part(knee, new THREE.CylinderGeometry(0.08, 0.11, 0.14, 7), hair, 0, -0.65);
    hip.add(knee);
    body.add(hip);
    return { ...leg, hip, knee };
  });
  group.add(body);

  let angle = 1.2;
  let stride = 0;

  function update(dt, boost, glow) {
    angle += dt * (0.45 + boost * 0.5);
    stride += dt * (8 + boost * 6);
    group.position.set(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
    group.rotation.y = -angle - Math.PI / 2;
    body.position.y = 0.08 + Math.abs(Math.sin(stride / 2)) * 0.22;
    body.rotation.z = Math.sin(stride) * 0.06;
    tail.rotation.z = Math.sin(stride) * 0.18;
    for (const { hip, knee, phase, bend } of legs) {
      hip.rotation.z = Math.sin(stride + phase) * 0.65;
      knee.rotation.z = bend * Math.max(0, Math.cos(stride + phase)) * 1.1;
    }
    coat.emissive.copy(glow);
    hair.emissive.copy(glow);
  }

  return { group, update };
}
