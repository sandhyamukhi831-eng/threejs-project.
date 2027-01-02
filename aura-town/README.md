# Aura Town

A draft town and cast, generated entirely by Python code as high-poly meshes, viewed with Three.js.

```bash
pip install numpy pillow
python3 build_world.py     # writes public/aura_town.glb
npm install
npm run dev
```

| File | What it builds |
| --- | --- |
| `geometry.py` | Rounded boxes, lathes, tubes, noise blobs and the GLB writer |
| `characters.py` | Milo, Jax, Dad, Baker, grandmas, babies and townspeople |
| `procedural.py` | Branching trees, picket fences, arched stone bridge, well |
| `textures.py` | Tiling height maps (brick, shingles, cobbles, pavers, planks, stone) |
| `src/pom.js` | Parallax occlusion mapping with self shadowing (press `P` to compare) |
| `world.py` | Terrain, street, bakery and houses, river, waterfall, boat, trees, mountains, clouds |

Limbs and heads are separate named nodes (for example `Milo.arm.R`), ready to animate.
