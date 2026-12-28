// Builds the two fighters: a quilted squire-knight and a fully plated champion.
export function createFighter(THREE, m, scene, helm) {
  const { V, M, add, ball, box, cyl, lathe, fold, limb, tube } = m;
  const root = new THREE.Group(); scene.add(root);
  const PI = Math.PI;

  for (const z of [-0.14, 0.14]) {
    const hip = V(0, 0.92, z), knee = V(helm ? -0.05 : 0.05, 0.5, z * 1.3), foot = V(0, 0.08, z * 1.5);
    limb(root, 0.11, 0.082, helm ? M.plate : M.dark).userData.set(hip, knee);
    limb(root, 0.082, 0.058, helm ? M.plate : M.leather).userData.set(knee, foot);
    ball(root, 0.088, M.plate, knee.x, knee.y, knee.z).scale.set(1, 1.15, 1);
    const face = helm ? -1 : 1;
    const wing = cyl(root, 0.075, 0.075, 0.012, M.plate, knee.x, knee.y, knee.z + Math.sign(z) * 0.085); wing.rotation.x = PI / 2;
    ball(root, 0.082, helm ? M.plate : M.leather, face * 0.06, 0.055, foot.z).scale.set(1.9, 0.7, 0.95);
  }

  const torso = new THREE.Group(); torso.scale.x = 0.84; root.add(torso);
  if (helm) {
    add(torso, lathe([[0.19, 1.02], [0.195, 1.1], [0.24, 1.27], [0.245, 1.37], [0.19, 1.47], [0.09, 1.53]]), M.plate);
    for (let i = 0; i < 5; i++) {
      const y = 0.99 - i * 0.055, r = 0.205 + i * 0.014;
      add(torso, lathe([[r + 0.018, y - 0.035], [r, y + 0.035]]), M.plate);
      add(torso, new THREE.TorusGeometry(r + 0.018, 0.005, 6, 48), M.brass, 0, y - 0.035, 0).rotation.x = PI / 2;
    }
    tube(root, [V(-0.165, 1.5, 0), V(-0.212, 1.32, 0), V(-0.17, 1.08, 0)], 0.007, M.steel);
  } else {
    add(torso, fold(lathe([[0.27, 0.72], [0.215, 0.95], [0.19, 1.03], [0.225, 1.2], [0.238, 1.36], [0.19, 1.46], [0.09, 1.53]], 96), 20, 0.09), M.cloth);
    add(torso, lathe([[0.255, 1.4], [0.19, 1.49], [0.11, 1.57], [0.105, 1.63]]), M.mail);
    add(torso, lathe([[0.2, 0.99], [0.203, 1.06]]), M.leather);
    box(root, 0.02, 0.085, 0.095, M.brass, 0.172, 1.025, 0);
  }

  const head = new THREE.Group(); head.position.set(0, 1.74, 0); root.add(head);
  cyl(root, 0.085, 0.1, 0.14, helm ? M.mail : M.skin, 0, 1.58, 0);
  if (helm) {
    add(head, lathe([[0.15, -0.16], [0.135, -0.11], [0.165, -0.03], [0.17, 0.06], [0.14, 0.14], [0.075, 0.19], [0, 0.205]]), M.plate);
    add(head, lathe([[0.15, -0.135], [0.182, -0.07], [0.205, -0.015], [0.18, 0.045], [0.168, 0.085]], 24, 1.5 * PI - 1.1, 2.2), M.steel);
    add(head, lathe([[0.196, 0.008], [0.193, 0.028]], 24, 1.5 * PI - 0.85, 1.7), M.dark);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) {
      const a = 1.5 * PI + (i - 2) * 0.17, rad = [0.19, 0.201, 0.21][r] - 0.008;
      ball(head, 0.007, M.dark, Math.sin(a) * rad, -0.07 + r * 0.02, Math.cos(a) * rad);
    }
    for (const z of [-0.172, 0.172]) ball(head, 0.022, M.brass, -0.02, 0.05, z);
    tube(head, [V(-0.16, 0.08, 0), V(-0.08, 0.195, 0), V(0.04, 0.215, 0), V(0.14, 0.14, 0)], 0.011, M.steel);
    for (let i = 0; i < 5; i++) {
      tube(head, [V(0.01, 0.2, (i - 2) * 0.012), V(0.09 + i * 0.012, 0.34 - Math.abs(i - 2) * 0.03, (i - 2) * 0.045), V(0.23 + i * 0.01, 0.22 - i * 0.025, (i - 2) * 0.07)], 0.02, M.red);
    }
  } else {
    ball(head, 0.142, M.skin, 0, 0, 0).scale.set(0.95, 1.12, 0.93);
    ball(head, 0.075, M.skin, 0.06, -0.09, 0).scale.set(1, 0.75, 1.15);
    for (const z of [-0.05, 0.05]) {
      ball(head, 0.022, M.white, 0.118, 0.012, z);
      ball(head, 0.011, M.iris, 0.138, 0.012, z);
      tube(head, [V(0.128, 0.047, z - 0.032), V(0.142, 0.058, z), V(0.128, 0.05, z + 0.032)], 0.007, M.leather);
      ball(head, 0.03, M.skin, -0.005, -0.01, z * 2.7).scale.set(0.8, 1.2, 0.5);
    }
    tube(head, [V(0.134, 0.02, 0), V(0.158, -0.035, 0), V(0.134, -0.045, 0)], 0.014, M.skin);
    tube(head, [V(0.124, -0.082, -0.038), V(0.134, -0.088, 0), V(0.124, -0.082, 0.038)], 0.006, M.lip);
    add(head, new THREE.SphereGeometry(0.168, 40, 24, PI + 0.95, PI * 2 - 1.9), M.mail).scale.y = 1.08;
    add(head, lathe([[0.245, 0.062], [0.205, 0.082], [0.174, 0.095], [0.165, 0.15], [0.115, 0.21], [0, 0.245]]), M.steel);
    add(head, new THREE.TorusGeometry(0.174, 0.007, 6, 48), M.leather, 0, 0.098, 0).rotation.x = PI / 2;
  }

  const arms = [-0.25, 0.25].map((z) => {
    const side = Math.sign(z);
    for (let i = 0; i < 3; i++) {
      const cap = add(root, new THREE.SphereGeometry(0.128 - i * 0.012, 28, 14, 0, PI * 2, 0, PI / 2), M.plate, 0, 1.42 - i * 0.042, z + side * i * 0.012);
      cap.rotation.x = side * 0.3; cap.scale.y = 0.85;
    }
    const hand = m.hand(helm ? M.plate : M.leather); root.add(hand);
    return {
      shoulder: V(0, 1.42, z), side,
      upper: limb(root, 0.08, 0.064, helm ? M.plate : M.cloth, !helm),
      lower: limb(root, 0.072, 0.048, helm ? M.plate : M.leather),
      joint: ball(root, 0.072, M.plate), hand,
    };
  });

  // Two-bone reach: the hand closes round `axis` at `target`, the elbow follows.
  const reach = (i, target, axis = V(0, 1, 0)) => {
    const a = arms[i], wrist = target.clone(); wrist.z -= 0.05;
    const d = wrist.clone().sub(a.shoulder);
    const dist = Math.min(d.length(), 0.719);
    d.normalize();
    const bend = V(-0.3, -1, a.side);
    bend.addScaledVector(d, -bend.dot(d)).normalize();
    const e = a.shoulder.clone().addScaledVector(d, dist / 2).addScaledVector(bend, Math.sqrt(0.1296 - dist * dist / 4));
    a.upper.userData.set(a.shoulder, e); a.lower.userData.set(e, wrist);
    a.joint.position.copy(e);
    a.hand.position.copy(target); a.hand.quaternion.setFromUnitVectors(V(0, 1, 0), axis);
  };
  return { root, head, reach };
}
