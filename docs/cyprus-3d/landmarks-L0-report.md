# Task L0: room for 150 landmarks, and builders for the common kinds of building

30 December 2026. Branch `task/L0`. For the next agents (L1 to L7, L9, L10) the short version is in the skill `add-a-3d-model`; this report says why.

## 1. The rules

### Which models stand (`3d/models.js`)

| Rule | Number | Where |
|---|---|---|
| Models at once | 90 on a laptop, 30 on a phone | `MOST` |
| Fewer when the map is slow | 5/6, 2/3, 1/2, 1/3 of that with steps 1 to 4 of `3d/speed.js`, none at step 5: 90, 75, 60, 45, 30, 0; on a phone 30, 25, 20, 15, 10, 0 | `L.most()` |
| Always the nearest | to the middle of the map, within 7 km up to zoom 14, half of that with each zoom, never under 2.5 km | `REACH`, `LEAST` |
| What is far away goes | a model that stands stays until 1.3 times the reach, so that it does not come and go at the edge | `STAY` |
| Small ones only from zoom 15 | small: under 25 m wide and under 20 m high. Wide is the longer side of the box round the outline, laid along its longest wall | `CLOSE`, `m.small` |
| A few at a time | 4 new models in one step (2 on a phone). The next step waits until those stand and the map has drawn one picture with them | `FEW` |
| Order | by distance; a small one waits as if it were twice as far away | `L.wanted()` |
| The plain building | Mapbox's building stays until the model stands, and is back when the model goes. The houses of the view are built again at most every 4 s while models arrive | `settle()`, `leave()`, `SETTLE` |
| A file that does not come | is given up when the map says so, or after 20 s. A new town does not wait for the old one; its plain building stays; the switch tries again | `PATIENCE` |

Why "the map has drawn one picture": the first picture with a new model is the expensive one, because the model goes to the graphics chip then. Without this wait,
several handfuls piled up between two pictures in the test browser, and one picture then took as long as all of them (36 models in one picture of 1.7 s).

### Pins and names (`3d/landmarks.js`)

- Up to zoom 17 a pin shows only when it is 56 pixels away from every landmark before it in `3d/landmarks.json`. The order of that list is the order of importance. From zoom 17
  on every pin shows. (Before: all from zoom 15.)
- The map library decides this at whole zooms. So at zoom 16.4 the pins are those of zoom 16, and stand up to 1.3 times farther apart than the rule asks. This was so before L0 too.
- The names are a layer of their own (`landmarks-names`) under the pins. The map library finds room for the upper layer first: every pin is in place before any name looks for
  room. A name shows only where it covers no pin and no other name, the more important one first (`symbol-sort-key`).
- While both layers are on, a model with a landmark has no name of its own any more. Before, it kept its name until its pin showed; in a crowd those names filled every gap
  that the pins leave on purpose.
- A landmark whose pin does not show is found by the search (three names) and by a click on its model. Both are tested.
- A landmark with a model still has one pin, one name, one card and one line in the search.

### `tools/landmarks/places.py`

- The 60 m rule is gone. Instead: no pin may lie inside the outline (`hide`) of a model with another `id`.
- A landmark without a Wikidata item is allowed when its `source` is no Wikipedia page. With a Wikipedia page as its source and no item it is an error.

### Sizes

| What | Limit | Checked by |
|---|---|---|
| A building made by `kinds.py` | under 1,500 triangles, under 100 KB (100,000 bytes), skin of 512 pixels | `tests/cyprus-3d/kinds-test.py` |
| A landmark of the owner's list that is not `big` | 130 KB | `owner.py`, and the test of the model files |
| Any model | under 400 KB and 6,000 triangles (as before) | the test of the model files |
| All models that a visitor to old Nicosia can load | 8 MB (those within 7.8 km of the middle of the walled city: 7 km is the widest reach, the walls are 800 m from their middle) | the test of the model files |

Today that sum is 1.88 MB for ten models: nine inside the walls and the GSP stadium, which is 6.8 km away and loads only at zoom 14 or farther out.

## 2. Numbers: 60 models in old Nicosia, before and after

`node tests/cyprus-3d/measure.js models [before] [phone] [real]`. The 60 are copies of the 26 models that exist, spread over the walled city by `tests/cyprus-3d/crowd.js`
for the run only; nothing of it is in the repository's data. `before` is `3d/models.js` of commit `a45b308`. The map waits over old Nicosia with the layer off until its tiles
are there; then the layer is switched on.

**Read this first.** The test browser on this computer draws without a graphics chip (SwiftShader). I looked for a real one and found none (`/dev/dxg` is there, but the
browser gets only software drawing). So the times below are not the times of a laptop or a phone. What they do show reliably: how many models come in one step, how many
files and bytes are asked for, and the memory.

| | Laptop window, stand-in map, before | after | Phone window, stand-in map, before | after | Laptop window, real map, before | after |
|---|---|---|---|---|---|---|
| Models standing in the end | 60 | 60 | 60 | 30 | 60 | 60 |
| Lists given to the map; most new models in one | 1; 60 | 15; 4 | 1; 60 | 15; 2 | 1; 60 | 15; 4 |
| Files asked for | 60, 12.7 MB | 60, 12.7 MB | 60, 12.7 MB | 30, 6.3 MB | 60, 12.7 MB | 60, 12.7 MB |
| Until all stand | 3.3 s | 15.5 s | 2.0 s | 7.2 s | 1.2 s | 103 s |
| Page held up for more than 50 ms while they came | 2 times, longest 2.28 s, 2.3 s in all | 13 times, longest 0.92 s, 7.0 s in all | once, 0.97 s | 6 times, longest 0.52 s, 1.5 s in all | 3 times, longest 4.13 s, 4.4 s in all | 56 times, longest 4.73 s, 31 s in all |
| Longest picture while they came | 2.28 s | 1.35 s | 0.98 s | 0.65 s | not counted: no picture came in that time | 23.9 s |
| Original 1° turn, typical picture (not a full turn) | 617 ms | 500 ms | 150 ms | 183 ms | 1.27 s | 3.25 s |
| Memory of the drawing process, without and with the models | 382 and 708 MB | 379 and 705 MB | 341 and 672 MB | 357 and 525 MB | 626 and 1,015 MB | 643 and 1,025 MB |

Window 1022 x 904 at pixel ratio 1.25 (the owner's laptop window) and 390 x 844 at pixel ratio 3. One run each. From run to run the times differ by up to a factor of two
(the longest hold-up "after" in the laptop window was 0.92 s, 1.59 s and 1.68 s in three runs), so read them as sizes, not as measurements.

What the numbers say, and what they do not:

- **Steps.** Before, all 60 models went to the map in one list. After, 15 lists with at most 4 new ones (phone: 15 lists with at most 2, and 30 models in all).
- **Bytes.** A laptop still loads all 60 (12.7 MB for these copies, which are large: the copies are the old models with skins of 1,024 pixels). A phone loads 30 of them,
  6.3 MB instead of 12.7 MB, and its drawing process holds about 150 MB less.
- **Hold-ups in the test browser are waiting for software drawing, not our code.** The browser's profiler on the real map, 40 s while the models came: 5.4 s in
  `texSubImage2D`, 4.4 s in `bufferData`, 1.5 s in `getProgramParameter` (all three are the map library handing pictures and shapes to the drawing), against 0.5 s for building
  the houses and 0.08 s for `3d/models.js` itself. With software drawing each picture with new models costs about the same whether it brings 4 models or 60, so many small
  steps take longer in sum than one big one: all 60 stand after 15.5 s instead of 3.3 s. The longest hold-up is shorter (0.9 to 1.7 s against 2.3 s; in the phone window
  0.5 s against 1.0 s), but there are many more of them. On a graphics chip the cost of a picture grows with the number of new models in it, and that is what the steps
  are for. **This could not be measured here.**
- **The real map** with software drawing is too slow to say anything: a picture takes one to three seconds, each step waits for one, and the 60 models need 103 s
  instead of 1.2 s to stand. On such a computer `3d/speed.js` would have stepped down long before; this run holds it at "High".
- **The houses.** Each change of the models that stand builds the houses of the view again. With one change for each handful that was fifteen times; now it is every four
  seconds at most while models arrive, and at once when the last one stands.

### Review: corrected turn, 60 copies

The original benchmark asked for +359°. Mapbox took the short way, −1°. The original row above does not measure a full turn.
The benchmark now performs three 120° rotations and checks the accumulated angle. The other rows above describe the original run.

| Stand-in map, 1022 × 904, 1.25×, SwiftShader | Before L0 | Review |
|---|---:|---:|
| Models standing / lists / largest batch | 60 / 1 / 60 | 60 / 15 / 4 |
| Files / MiB requested | 60 / 12.7 | 60 / 12.7 |
| Time until all stood | 2.7 s | 27.2 s |
| Longest main-thread hold while loading | 1,800 ms | 2,501 ms |
| Median frame interval during the verified turn | 550 ms | 1,400 ms |
| Drawing memory before → after | 380 → 703 MiB | 373 → 713 MiB |

These are single runs on a busy machine, with other checks running concurrently. Both logged a failed resource request on the
stand-in map; all 60 GLBs arrived. The results verify batching, not a speed improvement. The 60 copies deliberately repeat
older large assets. The actual 10 eligible Nicosia files total 1,971,692 bytes. Check frame times and load stalls on the owner's GPU
before treating the smoothness goal as met. The phone and real-map full-turn timings have not been remeasured.

## 3. The kinds of building (`tools/landmarks/kinds.py`)

Each function takes the outline (metres east and north of the anchor, from `outlines.txt`) and a few measures and gives a `Shape`. `Lay` lays the building along its longest
side; sides and corners are named by the compass. `start(name)` gives every building its own shade of each surface, its own stains and its own proportions from its name: the
same name gives the same building every time, two names never give copies. `write()` saves the file and makes its picture a little coarser, step by step, until the file is
under 100 KB. The pictures are Blender's, of made-up outlines (`kinds-test.py --pictures`).

| Kind | What it can do | Made-up example: triangles, KB | Picture |
|---|---|---|---|
| `church` | one aisle or three; vault, gable or domes on drums; apse; porch with arches on any side; belfry on the front or a tower at a corner | 850, 79 | ![church](pictures/kind-church.jpg) |
| `gothic` | buttresses, a tall pointed window in each bay, an apse with several sides, doors; a minaret at a corner; a room beside the apse | 700, 83 | ![gothic](pictures/kind-gothic.jpg) |
| `gothic(ruin=True)` | the same with broken walls and no roof | 544, 81 | ![ruin](pictures/kind-ruin.jpg) |
| `mosque` | hall with one dome, several, or a tiled roof; porch with arches; a minaret with one or two balconies at any corner, with a cap of lead or stone, or none | 843, 79 | ![mosque](pictures/kind-mosque.jpg) |
| `yard` | wings round a yard; arches below; arches or a wooden gallery above; flat, tiled, or a vault over each room; gate by compass side or at a place; chimneys | 1,427, 96 | ![yard](pictures/kind-yard.jpg) |
| `house` | two floors, stone below, plaster above, shutters, a closed wooden balcony on brackets over the street, tiles with wide eaves, a yard wall | 207, 48 | ![house](pictures/kind-house.jpg) |
| `office` | dressed stone, arcade, cornice, low tiled roof behind a parapet, flagpoles. The flags are plain: of no country | 495, 59 | ![office](pictures/kind-office.jpg) |
| `tower` | floors as slabs, glass between them, balconies in a pattern (`bands`, `alternate`, `stagger`, `none`), a lower building at its foot, a plant room or a garden on top; any outline, also rounded (`curved`), swelling (`belly`), with a slanted top. At night an uneven share of the glass is lit | 1,308, 87 (curved, 37 floors); 532, 76 (a block of 24 floors) | ![tower](pictures/kind-tower.jpg) ![block](pictures/kind-block.jpg) |
| `watchtower` | sloping foot, corbels, parapet or battlements, a door high up | 443, 67 | ![watchtower](pictures/kind-watchtower.jpg) |

The parts are there to use on their own: `minaret`, `bell_tower`, `oval` (moved from `build.py`; the 22 older models come out the same, point for point), `arcade`, `porch`,
`face`, `panes`, `shuttered`, `base`. New surfaces in `shapes.py`: `plaster`, `lime`, `wood`, `shutter`, `slabs`, `flag`, `rubble`; `material()` takes a seed and stains.

## 4. The four landmarks

Each was looked at twice in Blender (after the first look: the repairs below) and twice on the real map, by day and at night, from two sides, beside photos from Wikimedia
Commons. The pictures here are Blender's. Pictures of the real map are not in the repository: they would hold Mapbox's map.

| `id` | Kind | Triangles | File | Known | Estimated |
|---|---|---|---|---|---|
| `haydarpasa-mosque` | `gothic` | 697 | 82 KB | 21 by 13 m (OpenStreetMap) | all heights (walls 13.6 m, minaret 27.5 m), windows, doors, apse, the room beside it, the place of the minaret: as seen on photos |
| `iplik-pazari-mosque` | `mosque` | 456 | 62 KB | 16 by 10 m (OpenStreetMap) | all heights (hall 6.2 m, minaret 19.5 m), the tiled roof, the windows; porch and minaret as seen on photos |
| `kumarcilar-han` | `yard` | 1,312 | 94 KB | 35 by 26 m, yard 23 by 16 m, the entrance in the south (OpenStreetMap) | all heights, the number of rooms, vaults, chimneys, arches, gallery |
| `one-limassol` | `tower` | 1,380 | 87 KB | 170 m; 37 floors above ground (CTBUH), 38 (Wikipedia, OpenStreetMap); outline 25 by 21 m (OpenStreetMap) | the oval plan and how it swells and narrows, the height of a floor, balconies, slanted top, four floors for the lower building; which windows are lit |

![Haydar Pasha Mosque](pictures/L0-haydarpasa-mosque.jpg) ![İplik Pazarı Mosque](pictures/L0-iplik-pazari-mosque.jpg)
![Gamblers' Inn](pictures/L0-kumarcilar-han.jpg) ![ONE Limassol](pictures/L0-one-limassol.jpg)

Repairs after the first look:

- Haydar Pasha: the minaret was too thin and stood on a tall square block; it is thicker now and rises from the ground at the south-west corner. The square room north of the
  apse was missing (`turret`).
- İplik Pazarı: the minaret stood at the front of the porch; it stands against the hall now, beside the porch. The hall is whitewashed, the porch of cut stone (`porch_wall`).
- Gamblers' Inn: the gate was missing. The south wall is two pieces in OpenStreetMap, and the longest wall "that looks south" was the east one. `gate` now also takes the
  place of the entrance, which OpenStreetMap marks (node 5943274766).
- ONE: the glass was dark blue-grey; on photos the tower is bronze and pale. `tower` now takes `glass` and `slabs`.

Three differences that remain, each (by eye, against the photos):

- **Haydar Pasha Mosque.** 1. The real doors have carved frames, and the windows have tracery; the model has plain pointed openings. 2. The real buttresses step back and
  the roof has a parapet with spouts; the model's buttresses are plain and the roof is flat. 3. The real minaret stands on the corner of the church and is slimmer above its
  balcony; the model's is one shaft from the ground.
- **İplik Pazarı Mosque.** 1. The real minaret has many sides; the model's is round. 2. The six-sided fountain in the yard is not built. 3. The number and size of the
  windows of the hall are a guess, and so is the roof.
- **Gamblers' Inn.** 1. The real inn had 56 rooms; the model has as many as fit the outline at 4.4 m each. 2. The real south front has doors of shops to the street; the
  model has small windows only. 3. No stairs to the gallery, and the number of arches round the yard is not counted.
- **ONE Limassol.** 1. The real plan is no plain oval: its sides curve in and out, and OpenStreetMap draws a box of 25 by 21 m. 2. The real balconies differ from floor to
  floor; the model has the same band on every floor, and one piece of glass stands for three floors. 3. The real top is an open frame, and the lower building is larger than
  the model's.

## 5. Tests

`bash tests/cyprus-3d/run.sh` now also runs `tests/cyprus-3d/kinds-test.py` with Blender (ten made-up buildings, about 50 s). It stops with one line if Blender is missing.
On 30 December 2026 it printed: ten of ten kinds passed, `139 of 139 passed` for the page (129 before L0), `test_cyprus3d: ok`.

New page tests (all start with "many landmarks"): at most 90 at once and always the nearest, four at a time, the order, what is far away goes; small ones only from zoom 15
(and what "small" is); a phone (30, two at a time); every step of the speed on a laptop and on a phone, none at the slowest, all again with "High"; Mapbox's plain building
stays until the model stands, a missing file holds up no other and is asked for again with the switch; pins in a crowd.

Turned into rules that hold for any number of landmarks, so that the next tasks need not touch them:

| Test | Was | Is |
|---|---|---|
| a landmark with a model: one pin, one name … | a list of twelve ids; 60 m between a pin and another model | same `id` in both files, pin within 5 m of its model, same source; no pin inside the outline of another model; no model with a landmark has a name of its own |
| landmarks: a model is loaded only when the map comes near … | "Kolossi and Kourion" by name | what the rule of the loader lets stand round the place, read from `3d/models.json` |
| landmarks: a click opens the card, the search knows all three names … | three models by name, "2 models" | every model is found by each of its three names, as "Landmark" or as "Landmark in 3D", never as both |
| landmarks: … every model file is there and small | a list of twelve, "at least 22" | every model: reaches under the ground (not floating), is as high as it says, a landmark of the owner's list that is not `big` has at most 130 KB, the sum for old Nicosia is at most 8 MB |
| the real landmarks and tours | all pins from zoom 15 | all pins from zoom 17; each pin shows from the zoom that the rule gives |
| landmarks: on from the start … | waited 600 ms twice | waits for the pins themselves, up to 20 s, and says what was there |
| search: a landmark by its English, Greek and Turkish name … | waited 600 ms | waits for the card and the end of the flight |
| speed: our own landmark models go last … | waited for any filter | waits for the plain building under the model to go |

`tests/cyprus-3d/page.js`: `files` may hold a model (a Buffer); an address in an error message loses its token before it is kept.

### Review regressions

- A stalled file could block a different town for up to 20 seconds. The loader waits only for downloads still wanted, and the test returns to the first town too.
- A single-storey yard had upstairs windows above the roof. Staggered balconies on a rectangular tower were identical to continuous bands. Both cases now have geometry checks.
- ONE's roof reached 168.356 m, not 170 m. The slant now runs across the actual top slab; the rebuilt GLB reaches 170 m (87,152 bytes). The other three L0 shapes are unchanged.
- Source validation checks the whole Wikipedia domain, including subdomains and a trailing DNS dot. Unrelated domains ending in the same letters are allowed; a malformed host is a validation error rather than a traceback.

## 6. What the next agents must watch out for

1. **The sum of 8 MB.** Some 58 landmarks of the owner's list stand inside the walls of Nicosia; nine are built and weigh 1.7 MB, six of them from before L0 with 130 to
   340 KB each. That leaves about 6.4 MB for 49: 100 KB for a small one, and at most 200 KB for a `big` one. The test adds it up and fails above 8 MB. Do not raise it:
   make the model smaller (`write()` already makes the picture coarser; fewer triangles is the next step).
2. **The order of `3d/landmarks.json` is the order of importance.** A new landmark at the top hides pins that showed before. Put it where it belongs; when in doubt, at the end.
3. **`view[0]` at most 17.5,** and at least 17 for a landmark in a crowd, so that the search flies to a zoom at which its pin shows.
4. **A kind is shared.** If you change a kind, every landmark built with it changes: build them again, look at them, and run `kinds-test.py`. Prefer a new measure with a
   default that leaves the old buildings as they are. I compared the 22 older models before and after the move of `minaret`, `bell_tower` and `oval` by hand (every point,
   face and surface the same); nothing checks that automatically.
5. **Sides are compass sides,** not sides of the outline. With a broken wall the "longest wall that looks south" may not be the one you mean: give the place (`gate=(x, y)`).
6. **Small is under 25 m wide and under 20 m high.** Such a model stands only from zoom 15. A minaret of 20 m makes a small mosque "large": that is intended, it is seen from afar.
7. **Never put a picture of the real map into the repository.** Blender's pictures only.
8. **What is counted on a photo is an estimate** and goes under `guessed`.

## 7. What I could not check, and what I left out

- **Speed on a graphics chip.** See section 2. The owner should open the page on his laptop over old Nicosia once the next tasks have added landmarks, move the map and read
  the line under "Quality". If it jerks while models arrive, `FEW` (4) and `PAUSE` (150 ms) in `3d/models.js` are the two numbers to change.
- **A real phone.** The phone tests use a small window with touch, not a phone.
- **Names on the stand-in map.** The test browser has no letters, so the tests ask for the rule that the map library follows. That names do not cover pins or each other
  I saw on the real map, with the made-up crowd of 60, at zoom 15.3, 16.2 and 17, by day and at night.
- **The older models were not made smaller.** Six of them inside the walls of Nicosia have 130 to 340 KB.
- **Models that have no building of Mapbox under them are asked about again whenever the map comes to rest** (80 ms in 40 s on the real map). Left as it was.
- **One mishap:** while I looked at the crowd on the real map, a tile that failed to load put its address, with the public map token of the page, into the output of my
  terminal once. It was not written to a file, logged or committed. `page.js` now cuts tokens out of error messages.

## 8. Decisions for the owner

1. **ONE Limassol: 37 or 38 floors?** Your table says 37. The Council on Tall Buildings and Urban Habitat, the developer and the architect of record say 37 above ground;
   Wikipedia and OpenStreetMap say 38. The card and the text name both. The model has 37.
2. **Where do the four stand in the order of importance?** I put them at the end of `3d/landmarks.json`, so that no pin that showed before is hidden. Haydar Pasha Mosque
   probably belongs higher.
3. **56 pixels.** With 60 landmarks in the walled city nearly all pins already show at zoom 15, 56 pixels apart, and only some of their names have room. If that is too
   busy, `APART` in `3d/landmarks.js` is the number (80 would roughly halve the pins at zoom 15).
4. **The older models in old Nicosia** (Selimiye 328 KB, Büyük Han 344 KB, Archbishop's Palace 325 KB, Faneromeni 274 KB) take 1.3 of the 8 MB. Baking them again at 512
   pixels would free about 0.7 MB for the 49 that are still to come.
5. **Laptop: 90 at once.** That is every landmark in the picture, as asked. On the test browser's software drawing 60 models held about 320 MB more in the drawing process
   (copies of the old, large models). If a real laptop struggles, `MOST` is the number.
