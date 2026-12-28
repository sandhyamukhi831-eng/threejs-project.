// The tourney ground: turf, stands, crowd, tents, castle, trees, mountains and clouds.
export function createArena(THREE, m, scene) {
  const { std, rnd, paint, speckle, pbr, M, add, ball, box, cyl, lathe, fold, tube, V } = m;
  const PI = Math.PI, dummy = new THREE.Object3D();

  const turf = speckle('#5c9631', ['#6fae3a', '#4b7f27', '#82bd46', '#8a7a3e'], 14000, 3, 8, 40, 40);
  pbr.blocks.normalMap.repeat.set(6, 3); pbr.blocks.roughnessMap.repeat.set(6, 3);
  const ground = add(scene, new THREE.PlaneGeometry(120, 120), std(0xffffff, 1, 0, { map: turf, ...pbr.soil }));
  ground.rotation.x = -PI / 2; ground.castShadow = false;
  const scatter = (geo, mat, n, place, colors) => {
    const mesh = new THREE.InstancedMesh(geo, mat, n);
    for (let i = 0; i < n; i++) {
      dummy.position.set(0, 0, 0); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1);
      place(dummy, i); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
      if (colors) mesh.setColorAt(i, new THREE.Color(colors[Math.floor(rnd() * colors.length)]));
    }
    mesh.receiveShadow = true; scene.add(mesh); return mesh;
  };
  scatter(new THREE.ConeGeometry(0.011, 0.1, 3), std(0xffffff, 1), 12000, (d) => {
    d.position.set((rnd() - 0.5) * 12, 0.035, (rnd() - 0.6) * 9);
    d.rotation.set((rnd() - 0.5) * 0.7, rnd() * 6, (rnd() - 0.5) * 0.7); d.scale.y = 0.6 + rnd();
  }, [0x74b33c, 0x5f9a32, 0x93c94f]);

  const grain = speckle('#8a5d34', ['#6e4726', '#a06f40', '#7c5230'], 2600, 2, 60, 1, 1);
  const wood = std(0xffffff, 1, 0, { map: grain, ...pbr.planks });
  for (let x = -8; x <= 8; x += 0.8) {
    box(scene, 0.11, 1.05 + rnd() * 0.15, 0.11, wood, x, 0.55, -3.6);
    for (const y of [0.45, 0.85]) box(scene, 0.82, 0.08, 0.05, wood, x + 0.4, y + (rnd() - 0.5) * 0.04, -3.53).rotation.z = (rnd() - 0.5) * 0.04;
  }
  for (let r = 0; r < 3; r++) for (let x = -7; x <= 7; x += 2) box(scene, 1.96, 0.14, 0.66, wood, x, 0.5 + r * 0.45, -4.4 - r * 0.7);

  // Crowd: instanced robes, heads, hats and arms
  const seats = [];
  for (let r = 0; r < 3; r++) for (let i = 0; i < 38; i++) seats.push([-7.6 + i * 0.41 + (rnd() - 0.5) * 0.15, 0.9 + r * 0.45, -4.4 - r * 0.7, rnd() * 6]);
  const n = seats.length, tunics = [0xa83232, 0x2f5d9f, 0xd1a23c, 0x3f7d4a, 0x74508f, 0xe4d9c0], tones = [0xe0ac86, 0xb97e58, 0xf0c4a0, 0x8d5a3b];
  const none = () => {};
  const bodies = scatter(lathe([[0.18, -0.28], [0.11, -0.05], [0.14, 0.14], [0.05, 0.28]], 12), std(0xffffff, 0.9), n, none, tunics);
  const heads = scatter(new THREE.SphereGeometry(0.1, 12, 10), std(0xffffff, 0.7), n, none, tones);
  const hats = scatter(new THREE.SphereGeometry(0.108, 12, 8, 0, PI * 2, 0, PI / 2.2), std(0xffffff, 0.9), n, none, [0x5a3720, 0xa83232, 0x2f5d9f, 0xd9b36a]);
  const limbs = scatter(new THREE.CylinderGeometry(0.03, 0.04, 0.34, 8), std(0xffffff, 0.9), n * 2, none, tunics);
  const crowd = (t, cheer) => {
    const set = (mesh, i, x, y, z, roll = 0) => {
      dummy.position.set(x, y, z); dummy.rotation.set(0, 0, roll); dummy.scale.set(1, 1, 1);
      dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
    };
    seats.forEach(([x, y, z, ph], i) => {
      const up = Math.abs(Math.sin(t * 4 + ph)), jy = y + up * cheer;
      set(bodies, i, x, jy, z); set(heads, i, x, jy + 0.37, z); set(hats, i, x, jy + 0.39, z);
      for (const s of [-1, 1]) {
        const raise = cheer > 0.05 || (i + s) % 7 === 0 ? 2.5 - up * 0.5 : 0.35;
        set(limbs, i * 2 + (s > 0 ? 1 : 0), x + s * (0.13 + Math.sin(raise) * 0.16), jy + 0.16 - Math.cos(raise) * 0.16, z, s * raise);
      }
    });
    for (const mesh of [bodies, heads, hats, limbs]) mesh.instanceMatrix.needsUpdate = true;
  };

  for (let x = -7.5; x <= 7.5; x += 3) {
    cyl(scene, 0.05, 0.07, 3.4, wood, x, 1.7, -5.05);
    ball(scene, 0.09, M.brass, x, 3.45, -5.05);
    tube(scene, [V(x, 3.15, -5), V(x + 1.5, 2.95, -5), V(x + 3, 3.15, -5)], 0.012, M.leather);
    for (let i = 0; i < 6; i++) {
      const u = (i + 0.5) / 6;
      const flag = add(scene, new THREE.ConeGeometry(0.2, 0.36, 4), i % 2 ? M.red : std(0xf4ead2, 0.9), x + u * 3, 2.96 - Math.sin(u * PI) * 0.2, -5);
      flag.rotation.x = PI; flag.scale.z = 0.08;
    }
  }

  const stripes = (a, b) => std(0xffffff, 0.85, 0, { side: THREE.DoubleSide, map: paint(256, (g, s) => {
    for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect(i * s / 12, 0, s / 12 + 1, s); }
  }) });
  [[-5, '#b3261e', -9], [0.8, '#d99a20', -11], [5.5, '#2e6b9e', -9.5]].forEach(([x, c, z]) => {
    const cloth = stripes(c, '#f1e6cc');
    add(scene, fold(lathe([[1.45, 0], [1.3, 1.9]], 96), 12, 0.05), cloth, x, 0, z);
    add(scene, fold(lathe([[1.7, 1.85], [1.05, 2.3], [0.45, 2.95], [0.04, 3.9]], 96), 12, 0.07), cloth, x, 0, z);
    cyl(scene, 0.025, 0.025, 0.9, wood, x, 4.3, z);
    box(scene, 0.55, 0.3, 0.02, std(c), x + 0.29, 4.55, z);
  });

  const masonry = paint(256, (g, s) => {
    g.fillStyle = '#8f8a80'; g.fillRect(0, 0, s, s);
    for (let r = 0; r < 8; r++) for (let c = -1; c < 5; c++) {
      g.fillStyle = ['#c9c2b2', '#b9b2a3', '#d3ccbd'][Math.floor(rnd() * 3)];
      g.fillRect(c * 64 + (r % 2) * 32 + 2, r * 32 + 2, 60, 28);
    }
  }, 6, 3);
  const stone = std(0xffffff, 1, 0, { map: masonry, ...pbr.blocks });
  box(scene, 9, 2.6, 0.8, stone, -10, 1.3, -18);
  for (let x = -14.3; x < -5.5; x += 0.8) box(scene, 0.42, 0.45, 0.8, stone, x, 2.8, -18);
  for (const [x, h] of [[-14.5, 6], [-9, 4.6], [-5.5, 5.4]]) {
    cyl(scene, 1, 1.1, h, stone, x, h / 2, -18);
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * PI * 2;
      box(scene, 0.34, 0.4, 0.3, stone, x + Math.cos(a) * 0.95, h + 0.2, -18 + Math.sin(a) * 0.95).rotation.y = -a;
    }
    add(scene, new THREE.ConeGeometry(0.95, 1.8, 16), std(0x3f5f86), x, h + 1.3, -18);
  }

  // Lumpy, noise-displaced shapes for foliage and rock
  const lumpy = (geo, amount) => {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const k = 1 + amount * (Math.sin(x * 7.1 + y * 3.3) * Math.sin(z * 6.7 - y * 5.2) + 0.5 * Math.sin((x + z) * 13));
      p.setXYZ(i, x * k, y, z * k);
    }
    geo.computeVertexNormals(); return geo;
  };
  const leaves = [std(0x3f7d2f, 1), std(0x57983a, 1)];
  for (let i = 0; i < 16; i++) {
    const x = -16 + i * 2.2 + rnd(), z = -13 - rnd() * 3;
    cyl(scene, 0.1, 0.16, 1.4, wood, x, 0.7, z);
    for (let j = 0; j < 3; j++) add(scene, lumpy(new THREE.IcosahedronGeometry(0.65, 3), 0.18), leaves[(i + j) % 2], x + (j - 1) * 0.45, 1.7 + (j % 2) * 0.55, z);
  }
  const rock = std(0xffffff, 1, 0, { vertexColors: true });
  for (let i = 0; i < 11; i++) {
    const h = 6 + rnd() * 6;
    const geo = lumpy(new THREE.ConeGeometry(4.5, h, 40, 14), 0.14), p = geo.attributes.position, col = [];
    for (let j = 0; j < p.count; j++) {
      const snow = p.getY(j) / h + 0.5 > 0.66 + 0.06 * Math.sin(p.getX(j) * 5);
      col.push(...(snow ? [0.9, 0.93, 1] : [0.15, 0.22, 0.34]));
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    add(scene, geo, rock, -30 + i * 6 + rnd() * 2, h / 2 - 1, -32).castShadow = false;
  }
  const white = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
  for (let i = 0; i < 48; i++) {
    const k = Math.floor(i / 6);
    const c = add(scene, new THREE.SphereGeometry(0.6 + rnd(), 14, 10), white, -20 + k * 5.6 + (i % 6) * 0.75, 9 + (k % 3) * 2 + rnd() * 0.5, -30);
    c.scale.y = 0.55; c.castShadow = false;
  }
  return { crowd };
}
