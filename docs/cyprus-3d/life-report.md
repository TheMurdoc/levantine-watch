# Life on the island (task M14)

1 January 2027. One new row on the 3D map: **"Life on the island: drawn, not observed"**, on from the start, from zoom 15.
The code is `3d/life.js`, the places are in `3d/life.json` (OpenStreetMap, made by `tools/life.py`), the roofs come from the page's own houses.

## What is there, in numbers

| Kind | How many | Where from | What is drawn |
|---|---|---|---|
| Water heaters | as many as there are flat roofs in sight, at most 1,800 at a time (1,800 over Finikoudes at zoom 16.1) | the page's own houses, in memory only | a tank on legs and two panels that face south; one on a house (85 in 100 flat roofs), 2 to 12 on a block of flats |
| Swimming pools | 3,871 | OpenStreetMap, outlines | a blue area; a light rim and a glow at dusk and at night |
| Rows of umbrellas | 205 lines, 27.3 km, on 52 beaches; an umbrella and two sunbeds every 5.6 m, so about 4,900 on the island | OpenStreetMap: 98 beaches with `surface=sand`, 52 of them within 300 m of a hotel | rows at 9, 15 and 21 m from the water, May to October |
| Single trees | 4,631: 221 palms, 32 conifers, 4,378 others | OpenStreetMap `natural=tree` | a palm, a cypress-like cone or a round tree |
| Boats | 1,437 berths (658 sailing, 779 motor) at 233 piers of 19 marinas and harbours | OpenStreetMap: piers, marinas, harbours | `ship-sail.glb` and `ship-small.glb`, at rest, without a name |
| Salt lake of Larnaca | 6 lakes | OpenStreetMap | water from November to May, white salt from June to October |
| Flamingos | 344 in 14 groups, 4 of the groups fly up in turn | nobody: the page places them | 16 triangles standing, 17 flying; November to March |

Left out by the tool, and counted: 106 pools that OpenStreetMap has as a point only, 3 indoor pools, 31 pools and 459 trees excluded by the military clearance rule, 2,178 trees inside a wood, a forest or an orchard.

Against the numbers of the task (28 December): trees 7,272 there, 7,274 here (4,631 kept + 6 duplicates + 2,178 + 459). Pools 3,866 there; here 4,014 in all (3,871 kept + 3 duplicates + 106 + 31 + 3), I do not know which of them
the task's count left out. Beaches 250 there; 98 of them are tagged as sand. Marinas and harbours 34 there, 36 here.

`3d/life.json` is 403,203 bytes (about 161 kB with gzip). It is asked for once, when the map first comes nearer than zoom 14 with the layer on.

## Pictures

**None of these is a picture of Mapbox's map**: no picture of it may be in a file of ours (AGENTS.md). They are made by `tests/cyprus-3d/life-pictures.js` on the stand-in map of the tests:
plain ground, no sea, no road, no house. What stands on it at Finikoudes, Protaras and the lake is exactly what the page draws from `3d/life.json` at the real places, plus our own landmark models.
Because the heaters need houses and the stand-in has none, **the village street is made up**: 23 boxes of our invention, to show the rule for roofs. On the real map I looked at the same places
(see "What I saw on the real map"); those pictures are not in the repository.

| | By day | At night |
|---|---|---|
| Finikoudes, Larnaca, in July: three rows of umbrellas, 11 palms, 32 other trees, the boats of the marina at the right edge | ![](pictures/life-finikoudes-day.jpg) | ![](pictures/life-finikoudes-night.jpg) |
| Protaras, Fig Tree Bay, in July: 77 pools, umbrellas on two beaches | ![](pictures/life-protaras-day.jpg) | ![](pictures/life-protaras-night.jpg) |
| A village street (made up): a heater on each flat roof but one, twelve on the block of flats, none on tiles, on the church (the tall box on the right) or on the shed | ![](pictures/life-street-day.jpg) | ![](pictures/life-street-night.jpg) |

| Finikoudes in January: the beach is empty | The salt lake in January: water, 344 flamingos | The salt lake in July: salt, no bird | A group of flamingos |
|---|---|---|---|
| ![](pictures/life-finikoudes-winter.jpg) | ![](pictures/life-lake-winter.jpg) | ![](pictures/life-lake-summer.jpg) | ![](pictures/life-flamingos.jpg) |

### What I saw on the real map

With `look.js`-like pictures of the published page and this checkout's files (software drawing, 1000 x 700):
- Over the old town of Larnaca the heaters stand inside the parapets of the flat roofs and all face south. That churches, mosques, sheds, towers and landmarks get none is tested on made-up
  buildings; I did not go through the real ones one by one.
- At Finikoudes the three rows lie on the sand between the water and the promenade, and the palms stand along the promenade. At the marina the boats lie at the piers, in the water.
- At Protaras the pools lie between the hotels; at night they are the brightest thing in the picture, with a soft rim. The heaters were hard to see at night; after that I made them darker still, so that no white tank shines on a dark roof,
  and saw that on the stand-in only.
- Over the lake in January the flamingos were first too small and too pale to be seen from zoom 15.6. They are now drawn 9 times life size at zoom 15 (2 times at zoom 19) and pinker.
  I saw the new size on the stand-in only (picture above), not again on the real map.
- Not looked at on the real map: a village in the hills, Protaras by day, Limassol and Paphos, the satellite look by eye (a test covers that the layer is drawn in both looks).

## The time of a picture, before and after

The task asks for at most 4 ms a picture over Larnaca at zoom 16. **I could not measure that.** This machine has no graphics chip that the test browser can use; it draws with the
processor (SwiftShader), where one picture of the real map takes 2 to 3 seconds and the time changes by half from one run to the next. What I measured instead
(`node tests/cyprus-3d/measure.js life real`, window 1022 x 904, pixel ratio 1.25, the view of the place button "Larnaca", `16.1/34.9125/33.6365/-35/66`, cars off):

| | Before (layer off) | After, January | After, July |
|---|---|---|---|
| Drawn of ours | nothing | 1,800 heaters, 11 palms, 31 trees; 175 boats and 5 pools in the picture | the same and 317 umbrellas |
| Triangles of our own layer | 0 | 65,684 in at most 7 orders to the chip | 77,730 in at most 7 |
| Triangles of the boats (Mapbox's `model` layer) | 0 | about 16,000 in 2 orders | about 16,000 in 2 |
| Our code in one picture (JavaScript) | 0 | 0.1 ms (longest 0.2) | 0.1 ms (longest 2.8, once) |
| Putting the list together, once when the view has changed | 0 | 8.9 ms | 6.5 ms |
| Our code and the drawing of our triangles **by the processor** | 0 | 136 ms | 160 ms |
| From one picture to the next, real map, by the processor | 3,283 ms (11 pictures in 30 s) | 2,000 ms (14) | 2,650 ms (9) |
| The same on the stand-in map (1,501 made-up heaters) | 550 ms, and 1,200 ms when asked again at the end | 467 ms | 1,133 ms |

The last two rows prove nothing: "before" is slower than "after", and the same measurement twice differs by a factor of two. At the end of the run on the real map the layer was switched
off once more and the counter showed 25 pictures in 30 s with a typical gap of 67 ms, which cannot be the map drawing; I did not find out why and do not use that line.
What does hold: our JavaScript is 0.1 ms a picture, because nothing is computed per picture (the places are sent to the chip only when the view changes, and flamingos move in the chip).
The drawing of our triangles was 5 to 7 in 100 of a whole picture when the processor drew both. If that share were the same on the laptop, whose picture of a town took about 45 ms
(`cars-report.md`), it would be 2 to 3 ms. **That is a guess by proportion, not a measurement**; a graphics chip need not split its time as a processor does.

How it obeys M10: the layer has no animation timer of its own. When `SPEED.share` goes to a half or a quarter, every second or fourth heater, umbrella, tree, flamingo and boat is drawn (always the same
ones), and on a small screen the most of each kind is 40 in 100 of the numbers above. Test: "life: both looks, the credit while the layer is on, fewer when the map is slow, pools that glow at night".

To check on the laptop: go to Larnaca, zoom to 16, press **High** under "Quality", move the map for ten seconds and read "Measured while the map moved: … ms for a picture"; click the row
"Life on the island" off and do the same. In the console, `LAYERS.life.last` says what was drawn and `ms`, our own code in a picture.

When nothing runs: layer off, farther away than zoom 15, a hidden tab. In summer, and anywhere without a flying flamingo in reach, the layer asks for no picture: the map rests.
With reduced motion the flamingos stand or hang still and no picture is asked for.

## What is real and what is decoration

| | Real (and from where) | Decoration |
|---|---|---|
| Heaters | that a building stands there, and its kind (Mapbox Streets `building`, read in memory, never stored) | every heater: which roof has one, how many, where on the roof. Nobody looked at the roof. The same roof has the same heaters every time, from the building's number |
| Pools | place and outline (OpenStreetMap, 1 January 2027, 10:16 UTC) | the colour, the glow at night; whether it is filled |
| Umbrellas | the beach, that it is sand, that a hotel is within 300 m (OpenStreetMap) | the rows, their number, spacing and colour; the season is the calendar's (May to October), not the weather's or the lifeguards' |
| Trees | the place of each tree; for 139 palms and 32 conifers also the kind (OpenStreetMap) | the shape and size; 82 trees drawn as palms by a guess: untagged trees within 150 m of the sea in Larnaca, Limassol and Paphos |
| Boats | the piers, the marinas and harbours (OpenStreetMap) | every boat: its berth, its kind, its heading. 8 in 10 berths are taken. No names, no real boats |
| Salt lake | its outline (OpenStreetMap) | water or salt by the month (June to October salt). Nobody measured the water; in a wet year it stays longer |
| Flamingos | nothing but the lake | all of them: number, groups, places, flight. They come by the calendar (November to March), not by a count |

Every card says so: a click on a pool, a boat, the lake, an umbrella, a tree, a flamingo or a heater opens "Drawn, not observed" with what is OpenStreetMap's and what is ours.
The credit "Pools, trees, beaches, piers, salt lake: © OpenStreetMap contributors, ODbL" stands in the map's credits while the layer is on.

### Military sites

The generator uses a 30 m margin around mapped military areas and 80 m around tagged points for pools, trees, beach rows and boats. Heaters use a different rule: a 25 m margin around the simplified exclusion mask, checked at the roof centre and each heater. Neither rule can catch an unmarked site.
Mapbox's tiles do not say where such land is, so the page needs to know it for the roofs. The file therefore holds 1,343 outlines called `bare`: military land mixed with industry,
quarries, landfills, airfields, power stations and cemeteries, rounded to 10 m, with no name and no word about which is which. The page never shows them and no card mentions them.
See "Decisions".

## What I left out

- **Street lamps** (275 in OpenStreetMap): not drawn. They were in "Know", not in "Do", and 275 on the island would be seen almost nowhere.
- **106 pools that are only a point** in OpenStreetMap: a pool without an outline would have an invented shape.
- **Boats in 17 of the 36 harbours**: OpenStreetMap has no pier near them, and I did not invent berths.
- **The woods of M9** are not in this checkout. Instead of checking against them, the tool leaves out single trees inside OpenStreetMap's woods, forests and orchards.
- **Sails down, umbrellas shut at night**: the sailing boat is the model that was there, with its sails up; the umbrellas stay open in the dark.
- **Heaters on tiled roofs**: only roofs that the miniature draws flat get one (all larger and taller houses, 1 in 7 small ones).
- **The 4 ms on a real graphics chip**, see above.

## Tests

- `tests/cyprus-3d/life-test.py`: `tools/life.py` on a made-up island (a pool, trees in and out of a wood, a beach with and without a hotel, a marina, a military site that gets nothing), then the real file.
- `tests/cyprus-3d/test.js`, ten tests named "life:" (the last two are named below, with one for the landmarks' light): the same roof twice (also in another order, from another place and in two pieces); summer and winter; off, far away or hidden means that
  nothing runs and the file is not asked for; reduced motion; rest in summer; the cards; both looks, the credit, fewer when slow, the glow; a broken file.

### Publication review

The generator now checks the whole bounding circle of a pool rather than its first corner and refuses empty or incomplete Overpass answers. Regenerated from OpenStreetMap on 1 January 2027 (10:16:48, 10:17:48 and 10:18:51 UTC). The new file omits seven more outlines under the conservative clearance rule, not necessarily seven pools inside a site. Three duplicate pool outlines and six duplicate tree records are gone. The other distinct geometry is unchanged. A fresh check of the mapped exclusions found no tree, boat centre or beach row sampled every two metres in their margins.

On the stand-in map with the real file at 320 × 568, reduced motion, a July night and zoom 16, Tab reached the 48 px layer button and Enter toggled it. The Larnaca and Protaras miniature views had 317 and 281 umbrellas; Kyrenia in satellite had eight berths within the view bounds. The page remained 320 px wide throughout. This is emulation, not a physical phone.

Browser regressions cover roof courtyards, the end of a long roof over excluded ground, an empty file, an out-of-bounds mask, an answer arriving while the layer is off, and crossing midnight into November on the forecast slider during continuous rendering. The last case used to wait for the map to rest. The layer now checks on forecast changes and on the hour.

Review run, 1 January 2027: `bash tests/cyprus-3d/run.sh` printed `16 of 16 kinds passed`, `199 of 199 passed`, `test_cyprus3d: ok` and exited 0. The snapshot was refreshed during that run, so `python3 tests/cyprus-3d/life-test.py` was also run separately on the final file: 3,871 pools, 4,631 trees, 205 rows, 1,437 boats, ok. The report existence check passed. No previous assertion was removed.

`node tests/cyprus-3d/measure.js first` reported 534 kB of our own files, including 46 kB for the life script but not the data file. The one browser error traced to the stand-in blocking Google Fonts. In a separate test a fetch that never answered timed out after 20 seconds, the row said "not available", the roof hook returned null and the map stayed ready.

| Requirement | Reviewer finding |
|---|---|
| Roofs | Tested repeatability, type and landmark exclusions, courtyards and boundary crossings. A real Larnaca view at zoom 16 before the data refresh reached 1,800 heaters. Building classification still depends on the source tags. |
| Pools | Distinct outlines and night glow checked. A point alone is not a pool outline. |
| Beaches | Checked the hotel and sand rules, all twelve months and the October to November transition. |
| Palms | Coastal proximity is a proxy, not a road match. The woodland filter is tested; M9 itself is absent. |
| Marinas | Both anonymous models use fixed berths. The boat card test calls the card function directly, not a physical tap on a hull. |
| Salt lake | The file produces 344 birds, not a survey. The number in view varies with distance, screen size and quality. |
| Drawing and speed | Zoom, visibility, credits, both looks, reduced motion and quality changes tested. Instanced draw calls are visible in the custom code. Neither the internal boat draw count nor the 4 ms total GPU cost was independently measured. |
| Exclusions | Checked the refreshed mapped data and synthetic boundaries. This is not certification of unmapped sites. Review the public mixed exclusion mask before publishing. |
| Tests and pictures | Six additional browser regressions plus generator tests. Inspected all ten stand-in pictures. The illustrated street is synthetic, not a real village view. |

### Original implementation run, before publication review

On the final code the run passes: **193 of 193, `test_cyprus3d: ok`, the script ended with 0** (1 January, 11:18 to 11:44, on the commit with repair 4). Before that it had passed
twice (192 of 192 at 09:39, 193 of 193 at 10:19) and then failed once more at 10:46 with one test, for a reason in this layer that repair 4 mends. It had failed four times before that, partly because of this layer and partly because of checks that fail by themselves now and then. All whole runs (`bash tests/cyprus-3d/run.sh`, two test browsers at a time, drawing without a graphics chip; the first and the
third took 48 minutes, the last two 26, and I do not know what else the computer was doing during the slow ones):

| Run | Result | Failed |
|---|---|---|
| Mine, 1 January, 05:23 | 188 of 190 | forecast "Now, the left end…" (`Timeout 6000ms`), shared bikes "off until switched on…" (the click opened no card) |
| The owner's, before 07:02 | 187 of 190 | forecast "on a phone…" (`1280x800: the slider lies on #credit`), shared bikes (the same), one more that I did not see |
| Mine, 07:52, with the two repairs below and a third that I took out again | 190 of 193 | forecast "play runs through the 24 hours…" (`after 2.6 s it stands on +1 h`), forecast "a change of look…" (`Timeout 6000ms`), "houses in pieces…" |
| The owner's, 09:06 to 09:31, on the two repairs | 191 of 192 | "landmarks: a model is loaded only when the map comes near…" (`lit windows at night`) |
| Mine, 09:39, the same code | **192 of 192** | none |
| Mine, 10:19, with repair 3 and its test | **193 of 193** | none |
| Mine, 10:46, the same code, committed | 192 of 193, `EXIT 1` | "houses in pieces…" (`[1, true]` for `[1, false]`: the houses were still being built after 1.5 s), as at 07:52 |
| Mine, 11:18, with repair 4, committed | **193 of 193**, `EXIT 0` | none |

**What was wrong in the layer, and is mended** (each with a test that fails on the old code and passes on the new):

1. **Every change of light made Mapbox read all boats anew.** The layer set the boats' filter to "none" and their shine for the night whenever the light changed. For a `model` layer Mapbox
   answers both by loading the source again, also when nothing has changed: 36 loads of boat tiles for two changes of light over the old port of Limassol. The forecast changes the light with
   every hour, so every step of its slider brought that work. Now the filter is set only when it differs, and the boats have no shine of their own.
   Test: "life: a change of light changes the colours and does not make the map read the boats, the pools or the lake anew".
2. **When the file came, or the layer was switched on, all houses were built again and handed to Mapbox again**, only to find the roofs. Over Larnaca that is 12,000 houses.
   Now `housesWork()` goes through the houses for the roofs alone (`HOUSES.roofless`) and hands Mapbox nothing.
   Test: "life: when the layer is switched on, only the roofs are looked at: the houses are not handed to the map again".

3. **Not this layer's, found on the way: a change of light could reach the landmark models late.** When a handful of models has just come, `3d/models.js` waits for the map's next
   picture before it hands over anything, and it also held back the light of a new hour. In a busy test browser that picture takes one to three seconds, and the test
   "landmarks: a model is loaded only when the map comes near…" asks for the lit windows at once. Six of that test at a time, with a clock in it: the windows were dark at first and
   lit 1.6 s later in 1 of 12 on the commit before this task, and lit 3.0 s later in 1 of 12 on this branch. Two at a time it passed 12 of 12 on both. `3d/models.js` now hands the
   same models over in the new light at once; nothing new goes to the graphics chip for that.
   Test: "landmarks: a change of light reaches the models at once, also while the map has not yet drawn the ones that have just come".

4. **Looking at the roofs took fifty times as long as building the houses.** For every flat roof the layer asked whether it stands on bare ground, and for that it went along every
   corner of every outline near it. One outline of the file has 1,409 corners and lies round all of old Nicosia. With 4,000 made-up houses there, as in the test "houses in pieces…":
   building them took 5 to 15 ms with the layer off and 370 to 460 ms with it on, and each time the map was asked for two more pictures although the heaters were the same.
   That test gives the page 1.5 s to build them twice; with the layer on that took 0.8 to 1.0 s on a quiet computer, and more on a busy one. Now only the edges near the house are looked at
   (found once for each square of a hundredth of a degree), and the same heaters again ask for no picture: 110 to 190 ms, and the two builds of the test take 0.36 s
   (0.30 s with the layer off). The heaters are the same as before: 1,800 of them, the same sum of places, on the old and on the new code.

A change that I took out again: asking for the file only when the map has come to rest. I took it for the reason why "houses in pieces" failed at 07:52; the run of 10:46 showed
that it was not.

**What is wrong in the checks themselves.** I changed none of them. They can fail again in any run.

- **Shared bikes, "off until switched on…"** clicks on the station as soon as the helper `jump` returns. `jump` returns when the map is at rest, or at the first picture after four seconds
  with the tiles loaded, and then the station's sign need not be placed yet: in a busy test browser a picture takes two to eight seconds. I ran the test with a clock in it, two at a time
  as the whole run does. With the layer on and only the boats' filter mended: the sign came after the click in 3 of 12. With the layer switched off: in 1 of 12, then in 2 of 12.
  With both repairs and the third change: 2 of 12. The final code, without the third change, I did not measure this way. These are small numbers: they show a test that fails now and
  then with and without the layer, not how much the layer added to it. One line would mend it, and it is the owner's to
  decide: wait for the sign before the click, with the helper `until` that the file has for this.
- **Forecast "on a phone…"** changes the size of the window, waits 300 ms, opens a card, waits 200 ms and measures where the slider lies. The layer has no part in that picture: at the
  zoom of the whole island its credit is not among the map's credits (measured: 40 px high with the layer on and off) and nothing of it is drawn. `daily-layers-report.md` has the same
  failure on the commit before task M13.
- **Forecast "play runs through…"** counts the hours that it can see in a few seconds of the wall clock, and the test browser needs a good part of a second for a picture.
  Alone, four times each, in turn, at 08:48: with the layer on it passed 2 of 4, with the layer switched off in the code 1 of 4 ("the hours it went through: 3,8,12,19,24",
  "after 2.6 s it stands on +0 h"). Alone, eight times each, in turn, at 09:33: 8 of 8 on the commit before this task and 8 of 8 on this branch. So it depends on what the computer
  does at that moment, not on the layer. `daily-layers-report.md` has three of six before task M13.
- **Forecast "Now…" and "a change of look…"** wait 6 seconds for each step. Repair 1 takes this layer's work out of every step; whether that is enough I cannot say from one run.

## Decisions for the owner

1. **Pictures.** The report's pictures show the stand-in map, because a screenshot of Mapbox's map in the repository is against AGENTS.md. If you read the rule differently, `look.js` makes the real ones.
2. **`bare` in a public file.** The outlines of military land are in `3d/life.json`, unlabelled and mixed with six other kinds of ground. They are public in OpenStreetMap, but the file is ours.
   The other way: leave them out and accept heaters on roofs inside such sites (pools, trees and boats would still be left out by the tool).
3. **The lake from farther away.** Everything starts at zoom 15, as the task says. The salt lake is 2 km wide and would be worth showing from zoom 11.
4. **More flat roofs.** In Cyprus most houses have a flat roof; the miniature gives 6 of 7 small houses tiles, so a village shows few heaters. Changing that is a change to `houses()`, not to this layer.
5. **Flamingos 9 times life size** at zoom 15. Smaller they cannot be seen; larger they look like ostriches from close by (they shrink to 2 times at zoom 19).
6. **The calendar.** May to October, June to October, November to March are my choice of whole months. Say if other months are right.
7. **Refreshing the file** is by hand: `python3 tools/life.py` (three requests to Overpass, about 27 MB, a minute). No workflow runs it.
8. **On from the start.** Like the cars. One word in `3d/life.js` (`on: false`) makes it a choice.
