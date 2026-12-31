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
6. **Small:** under 6,000 triangles and 400 KB. The texture is baked at 1024 pixels (`BAKE=512` while you try things out). A landmark of the owner's list is much smaller: see below.
7. **On the map:** `python tools/landmarks/build.py --index`, then `node tests/cyprus-3d/look.js out.png 17.2/lat/lon/20/62`, by day and at night, from two sides. Does it stand on the ground, in
   the right place, the right way round, with no second building inside it? More buildings to take out go into `HIDE`. At night a dark block inside a yard is the basemap's own
   building: the layer `models-clip` cuts it out inside the model's outline, so check that the outline in `models.json` (`hide`) covers the yard.
8. `bash tests/cyprus-3d/run.sh`. The test of the model files checks names, sizes and the index.

## A landmark of the owner's list (tasks L1 to L10)

Most landmarks are one of a few kinds of building. Do not write a function with 60 lines for each: dress a kind.

1. **What to build:** `tools/landmarks/wanted.json` lists the landmarks task by task, with `id`, three names, the OpenStreetMap object, the size and a hint. `big: true` marks the
   few that may be larger. `python3 tools/landmarks/owner.py L3` says what task L3 still lacks: a landmark stands when it has a model, a pin and a text. It ends with an error until all stand.
2. **The outline:** `python3 tools/landmarks/outline.py L3` brings the outlines of a task from OpenStreetMap into `outlines.txt` (one request for all; a block that is there stays).
   `outline.py --show id` prints size, corners and direction. `outline.py --near 35.17861,33.36267 30` lists what stands within 30 m, for a building whose number is not known.
3. **The kind:** `tools/landmarks/kinds.py`. Each function takes the outline and a few measures, lays the building along its longest side, and gives a `Shape`. Sides and corners are
   named by the compass (`'s'`, `'nw'`), whatever way the outline is turned. The name seeds colour, stains and proportions: the same name always gives the same building, two names
   never give copies. In `build.py`, one line each:
   ```python
   def agios_x():       return church(OSM['agios-x']['o'][0], 'agios-x', aisles=3, roof='domes', domes=2, porch_at='s', belfry='sw')
   def latin_ruin():    return gothic(OSM['latin-ruin']['o'][0], 'latin-ruin', bays=4, ruin=True)                  # whole: minaret_at='sw', doors='ws', turret='ne'
   def a_mosque():      return mosque(OSM['a-mosque']['o'][0], 'a-mosque', roof='dome', porch_at='n', arches=3, minaret_at='nw', balconies=1, cap='lead')
   def an_inn():        return yard(OSM['an-inn']['o'][0], OSM['an-inn']['i'][0], 'an-inn', upper='posts', top='tiles', gate='s')   # gate=(1.3, -16.8): where OpenStreetMap marks the entrance
   def a_house():       return house(OSM['a-house']['o'][0], 'a-house', street='n', yard=.4)
   def post_office():   return office(OSM['post-office']['o'][0], 'post-office', front='e', flags=2)
   def a_court():       return civic(OSM['a-court']['o'][0], 'a-court', hole=OSM['a-court']['i'][0], floors=2, arcade=('s', 'e'), gallery='posts')   # no yard: leave `hole` out; ridge= less than half the narrowest wing
   def a_tower():       return tower(OSM['a-tower']['o'][0], 'a-tower', 39, 170, pattern='stagger', top='garden')   # curved=2, belly=, slant=, glass=, slabs= for one that is no box
   def a_watchtower():  return watchtower(OSM['a-watchtower']['o'][0], 'a-watchtower', 8, top='parapet', door='s')
   ```
   Read the docstring of the kind for the rest. What a kind cannot say, add to the `Shape` it gives back (`s = church(...); s.box(...); return s`) or give the kind a new
   measure with a default that leaves the buildings that exist as they are. The parts are there to use: `minaret`, `bell_tower`, `oval`, `arcade`, `porch`, `face`, `panes`, `broken` (a wall of a ruin with an uneven upper edge), `apse` (a round or many-sided east end).
   `block(s, look, ring, high, rows=((sill, width, height, every), ...), sides='ew', doors=(('w', .3, 1.3, 2.4, 'pointed'),))` is a plain building on any outline with a flat roof behind a low wall and
   rows of small windows: a manor of several wings is several blocks of different heights that do not overlap (see `kouklia_manor()` of task L9), a bath house is one block with domes on it.
   An ancient site is mostly low: `footings(s, look, lines)` draws the lines of walls that are left, each (from, to) or (from, to, height), `pillars(s, look, p, q, n, r, high, stand=.3)`
   a row of columns of which only a part stands (the rest are stumps; `gone=` leaves some out, `beam=` lays a beam on those that stand), `steps(s, p, q, deep, high, n)` a flight of steps.
   `theatre(name, centre, turn, orchestra, rows, outer, ...)` is a half bowl: it draws every third row of seats (give `rows` as that third) and paints the others, cuts `stairs`
   between the wedges, and takes `z=` below zero where the bowl lies in a slope; it gives back `(shape, look, frame)`. `shelter(ring, name, high, posts=...)` is the roof on
   posts over an excavation; it gives back `(shape, look, lay)`, and the floors and walls under it are yours to add. The buildings of one ancient city share one stone:
   `start(name, stone='salamis')`, with `salamis`, `kourion`, `soli` and `paphos` so far; a new city gets its own name. See the functions of task L7 in `build.py`.
   A tower that is no box (it widens, curves, steps back, or its balconies differ from floor to floor) is built with `stack()`: it takes the outline of every floor and of
   its slab, and makes balconies as slabs, not as rails. `rounded()` gives an oval or a box with round corners, `even()` spreads the corners of a curved outline evenly,
   `out()` moves each side out by its own depth, `podium()` is the lower building at the foot, `moved()` shifts the outline of a second part. See the towers of task L4 in `build.py`.
   Then `LANDMARKS`, `INFO` and, if the front is not in the south, `VIEWS`, as above. What you counted on a photo goes under "estimated".
   Does the outline in OpenStreetMap take in more than the building (a park, a neighbour that is a model of its own)? Then give the model its own ground in `GROUND`:
   `footprint()` takes that before the outline, and `places.py` fails as long as another pin lies inside the ground of a model.
4. **Sizes.** A building of a kind: under 1,500 triangles and under 100 KB, with a skin of 512 pixels (the kind asks for it; `write()` saves the picture a little coarser until the
   file fits). `owner.py` allows 130 KB for a landmark that is not `big`. A `big` one inside the walls of Nicosia: at most 200 KB, better 150. The reason is one sum: a visitor who
   looks at old Nicosia only loads every model round it, and that must stay under 8 MB for some 58 landmarks. The test of the model files adds it up and fails above 8 MB.
   A model under 25 m wide and under 20 m high is "small" for the page: it stands only from zoom 15 on.
5. **The pin:** an entry in `3d/landmarks.json` with the same `id`, `c` at the model's anchor, 30 to 80 words of your own with facts from `source` only, `names` in Greek and
   Turkish, `osm`, `wikidata`. The order of that list is the order of importance: up to zoom 17 a pin gives way to every landmark before it that is nearer than 56 pixels, so put a
   new landmark where it belongs, not at the top. `view[0]` at most 17.5. `python3 tools/landmarks/places.py` checks the place against OpenStreetMap and Wikidata (`--offline`
   without the internet): no pin may lie inside the outline of another model, and a landmark without a Wikidata item needs a `source` that is no Wikipedia page.
6. **Look at it twice in Blender and twice on the map,** by day and at night (`light('night')` in a script for `look.js`), beside photos. Write three differences into your report.
   `node tests/cyprus-3d/above.js folder id=lat,lon ...` shows roofs from straight above in the satellite look, with nothing of ours on top: look there first, to see which outline is the
   building and where its porch, dome or minaret is. `node tests/cyprus-3d/looks.js folder day id_a=18.7/lat/lon/bearing/58 id_b=...` takes many views of the map in one go, and waits for each model.
7. **Tests:** `bash tests/cyprus-3d/run.sh`. You need not touch them for a new landmark: they hold rules for any number (same `id` in both files, pin at the model, not inside
   another model, small enough, not floating, as high as it says, found by its three names). `tests/cyprus-3d/kinds-test.py` builds each kind from a made-up outline; if you
   change a kind, it must still pass, and the landmarks that were built with it must be built again and looked at.

Something wide, such as a wall around a town, does not go into a GLB: it could not follow the ground. See `walls()`.

## A castle on a rock (task L5)

One stiff model cannot follow a rock either: a ward that is 40 m higher than the gate would hang in the air or sink. Build such a landmark in a few pieces:

1. **Pieces.** Each group of rooms on ground that is nearly level is a file of its own: `ruins(name, origin, rooms, towers)` in `kinds.py` takes rooms as (east, north, turn, length, width,
   height, more) and round towers as (east, north, radius, height, more), in metres from the anchor of the landmark, and builds them round `origin`. A room is a ruin with broken walls, or
   has `roof='terrace'`, `'vault'` or `'tiles'`; `teeth=True` gives battlements. Walls start 8 m below the ground. The first file has the `id` of the landmark; the others end in `-2`, `-3`.
2. **Where they stand.** `PIECES[id]` in `build.py` lists the other files with their `origin`; `STAND[id]` is the origin of the first one if nothing stands at the pin. The pin stays at the
   anchor of the OpenStreetMap object. `build.py id` builds all pieces of a landmark; the index gives the page `stand` and `pieces`.
3. **Walls.** Curtain walls and wall towers go into `CASTLE[id]` as lines with a height and a thickness, and as points with a radius: the page draws them on the ground as it is at each
   corner, like the town walls. Take the lines from OpenStreetMap (`barrier=city_wall`) where it has them.
4. **The outline of a castle in OpenStreetMap is its site,** not its walls, and may be too small (Kantara): then give the landmark its own `GROUND`. Say on the card (`guessed`) that the
   rooms were placed by eye from above.
5. **Looking at it.** `looks.js` jumps twice to each view, because on a mountain the first jump lands off the mark. A view from too near looks into the hillside: start at zoom 17.

`wing()` is one wing of a monastery or a guest house: rooms on one floor behind a walk of arches. `room()` and `round_tower()` are the parts of `ruins()`, for an abbey that is half a ruin.
A vehicle: a function in `tools/vehicles/build.py`, looking north, in its real size. `paint` is the part that takes a colour on the page.
