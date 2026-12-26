import * as THREE from 'three';

export function createRocks(count = 28) {
  const group = new THREE.Group();
  const geo = new THREE.IcosahedronGeometry(1, 0);
  const mat = new THREE.MeshStandardMaterial({ color: 0x6b6f8f, roughness: 0.85, flatShading: true });
  const rocks = [];

  for (let i = 0; i < count; i++) {
    const rock = new THREE.Mesh(geo, mat);
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.3;
    const radius = 6 + Math.random() * 11;
    const baseY = 0.2 + Math.random() * 3;
    rock.position.set(Math.cos(angle) * radius, baseY, Math.sin(angle) * radius);
    rock.scale.set(0.2 + Math.random() * 0.5, 0.2 + Math.random() * 0.9, 0.2 + Math.random() * 0.5);
    rock.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    rocks.push({ rock, baseY, phase: Math.random() * 6.28 });
    group.add(rock);
  }

  function update(t, dt) {
    group.rotation.y += dt * 0.02;
    for (const { rock, baseY, phase } of rocks) {
      rock.position.y = baseY + Math.sin(t * 0.6 + phase) * 0.25;
      rock.rotation.y += dt * 0.15;
    }
  }

  return { group, update };
}
