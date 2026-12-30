---
name: add-a-3d-model
description: Build a landmark, a vehicle or another object as a 3D model with Blender and put it on the 3D map. Use it for every new or changed GLB file in 3d/models/.
---

# Add a 3D model

1. **Blender without a window.** It runs as a Python module, in a folder of its own, because it needs Python 3.13:
   ```sh
   "$WORK/blender/bin/python" tools/landmarks/build.py kolossi --pictures /tmp/look
   ```
   Is it missing? Then stop: the owner runs `bash ~/cyprus-3d-agent-kit/setup-blender.sh` once. Without the kit: `pip install uv`, `uv venv --python 3.13 blender`,
   `uv pip install --python blender/bin/python bpy numpy pillow shapely scipy`, and on Ubuntu `sudo apt-get install -y libgl1 libxrender1 libxi6 libxfixes3 libsm6 libxkbcommon0`.
2. **The outline comes from OpenStreetMap,** never from Mapbox, a photo or somebody's 3D model. Ask https://overpass-api.de/api/interpreter once for the exact elements
   (`way(83759314);out geom;`), turn them into metres east and north of an anchor (111319.49 m for a degree of latitude, times the cosine for longitude), and add a block to
   `tools/landmarks/outlines.txt`.
   A line there starts with `o` (outer ring), `i` (a courtyard) or `l` (a line, such as an aqueduct). Something that is one point on the map (a column) gets a block with the
   anchor only.
3. **One function in `tools/landmarks/build.py`** returns a `Shape`. Look at `kolossi()` first, then at `lazarus()`. `Frame` turns the building's own directions into the map's.
   `hall()` is a block with real openings, `wall()` one side of it, `turned()` anything from a lathe (towers, minarets, domes), `prism()` any outline pulled up. `slab()` is a free-standing wall of any profile with openings (a gable, an arcade), `columns()` a colonnade,
   `hip()` a tiled roof sloping four ways, `vault()` a round roof, `belfry()` an open storey of a bell tower (`bell_tower()` in `build.py` stacks them), `tiers()` the seats of a theatre. Walls start at `FOOT`, below
   the ground, because the ground of the map is not level. No two faces in the same place: they flicker, and on the map they turn black. That is the first thing to suspect when a band is dark: a lid level with a wall's top, a
   nave and an aisle that share a wall. Raise, lower or shrink one of them by a few centimetres.
4. **Say what is true.** An entry in `INFO`: names in English, Greek and Turkish, what is known about the size with its source, what you estimated. A height without a source is an estimate.
5. **Look at it.** Open both pictures (`VIEWS` says from where, if the front is not in the south). Then compare with photos of the real thing on the web, by eye only: count the windows, the domes, the arches; which side is the door on? Fix it. Look again.
6. **Small:** under 6,000 triangles and 400 KB. The texture is baked at 1024 pixels (`BAKE=512` while you try things out).
7. **On the map:** `python tools/landmarks/build.py --index`, then `node tests/cyprus-3d/look.js out.png 17.2/lat/lon/20/62`, by day and at night, from two sides. Does it stand on the ground, in
   the right place, the right way round, with no second building inside it? More buildings to take out go into `HIDE`. At night a dark block inside a yard is the basemap's own
   building: the layer `models-clip` cuts it out inside the model's outline, so check that the outline in `models.json` (`hide`) covers the yard.
8. `bash tests/cyprus-3d/run.sh`. The test of the model files checks names, sizes and the index.

Something wide, such as a wall around a town, does not go into a GLB: it could not follow the ground. See `walls()`.
A vehicle: a function in `tools/vehicles/build.py`, looking north, in its real size. `paint` is the part that takes a colour on the page.
