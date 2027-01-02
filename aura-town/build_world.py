"""Build the aura-town scene: python build_world.py  ->  public/aura_town.glb"""
import os
import time
from geometry import GLB, Kit
import world
import characters
import textures

start = time.time()
glb = GLB()
kit = Kit(glb)
world.build(kit)
cast = glb.node(None, name="Characters")
characters.cast(kit, cast)
os.makedirs("public", exist_ok=True)
glb.save("public/aura_town.glb")
textures.save_all("public/tex")
print(f"triangles on screen {glb.tris_total:,}  |  unique {glb.tris_unique:,}  |  nodes {len(glb.nodes):,}  |  "
      f"{os.path.getsize('public/aura_town.glb') / 1e6:.1f} MB  |  {time.time() - start:.1f}s")
