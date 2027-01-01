# The countryside: woods, orchards and vineyards, wind turbines, lighthouses (task M9)

1 January 2027. Three new rows on the 3D map, all on from the start:

| Row | What it shows | From where | What is drawn by us |
|---|---|---|---|
| **Woods and orchards**: "trees drawn where the map shows woods and fields" | small trees, from zoom 14.5 | where Mapbox's own map has a wood, an orchard or a vineyard, read in sight and in memory only | every tree |
| **Wind turbines**: "they turn with the wind at the nearest weather place" | 92 turbines: a dot at every zoom, a model from zoom 11.5 | places, sizes and makers from OpenStreetMap (`3d/turbines.json`); the wind from the layer "Weather" | the model, and how fast it turns |
| **Lighthouses**: "lit when the map shows dusk or night" | 13 lights | places and rhythms from OpenStreetMap (`3d/lighthouses.json`) | the glow; a tower where OpenStreetMap has only a point |

The code is `3d/nature.js`. `tools/nature.py` makes the two files, `tools/turbine.py` builds `3d/models/turbine.glb` in Blender.

## Numbers

### Trees

| | |
|---|---|
| Kinds | pine (13 triangles), round tree (15), a piece of a row of vines (6). The lighthouse tower has 58 |
| Most at a time | 4,000 on a laptop, 1,000 on a phone, times `SPEED.share` when the map is slow (always the same trees stay) |
| Net of the woods | a tree every 11 m from zoom 16.5; every 22 m from 15.5; every 44 m from 14.5. Each tree stands up to 4.6 m off its crossing (9.2 m for one in four), but inside the wood |
| Net of the orchards | 8 m by 8 m from zoom 17; 16 m from 16; 32 m from 15; 64 m below |
| Net of the vineyards | rows 5 m apart, a piece of row every 2.5 m, from zoom 17.5; doubled with each zoom step down to 14.5, with longer pieces |
| Which way rows run | one of eight ways, by the number that Mapbox gives the field; a field without a number gets the second of the eight |
| Pines | every wood tree where the ground is 450 m or higher; below that 9 in 16 are pines and the rest round trees |
| Where none stands | on a road or railway (5 to 11 m to each side of its middle line: squares of 6 m), within 5 m of a building's box, in a block of 100 m by 100 m that has eight buildings or more |
| Larger than life | 2.3 times at zoom 14.5, 1.55 times at 16, 1.1 times from 17.5 |
| Orders to the graphics chip | one for each kind that is in sight: three for the trees, one for towers, one for lights |

Seen on the real map on 1 January 2027 (the pictures may not be kept, see "Pictures"):

| View | Trees drawn | What I saw |
|---|---|---|
| Platres, `#16.4/34.8895/32.8655/0/64` | 3,393, pines | pines in the woods round the village, none on the E-roads or beside a house, the village itself free |
| Forest north of Platres, `#15.2/34.905/32.872/0/64` | 4,000 (the most), pines | an unbroken wood to about 600 pixels from the middle |
| Orange groves west of Morphou, `#16.6/35.182/32.944/0/58` | 2,072 round trees | straight rows, each field with its own direction, the roads free |
| Vineyards near Omodos, `#16.6/34.842/32.802/20/58` | 1,013 pieces of row | green rows in a handful of fields; at that moment the pieces were too dark, and I made them lighter and wider afterwards |

What OpenStreetMap has on the whole island, for scale (one request, not kept): 10,586 orchards, 516 of them north of 35.2°N; 1,249 vineyards, none north of 35.2°N. The rule is the same
on both sides of the UN buffer zone; where nobody has mapped a field, no tree is drawn.

"Always in the same places" means: a crossing of the net has the same tree every time, whatever the zoom, the bearing or the day. Which woods the page knows of depends on the pieces of
Mapbox's map that are loaded for the view: the same view gave 3,224 trees in one picture and 3,393 after the map had turned, because more pieces had come. A tree never moves; it can be missing
at the far edge.

### Wind turbines

`3d/turbines.json`: 92 turbines, 11.5 kB. OpenStreetMap as of 1 January 2027, 11:20 UTC.

| Wind farm, as OpenStreetMap names it | Turbines | Power in OpenStreetMap | Maker in OpenStreetMap |
|---|---|---|---|
| Orites wind farm | 41 | 82 MW | Vestas V90 |
| Alexigros wind farm | 21 | 31.5 MW | Vensys; these 21 have a size: 85 m to the hub, 82.3 m across |
| Klavdia wind farm | 10 | 20 MW | – |
| Aghia Anna wind farm | 6 | 10.8 MW | – |
| Moglia Koshi wind farm | 6 | 10.8 MW | Vestas |
| Kampi wind farm | 3 | 2.4 MW | Enercon |
| in no farm | 5 | three of 4 MW each (Vestas V150-4.5MW), two without any number | |
| **All** | **92** | **169.5 MW** where given | |

All 92 are in the government-controlled area; OpenStreetMap has none north of the buffer zone. None stands on military land.
The model: 320 triangles, 19.5 kB, three nodes (`mast`, `head`, `rotor`). At most 48 stand as models at once (16 on a phone).

![The turbine as Blender built it: from the front and from the side](pictures/nature-turbine.jpg)

### Lighthouses

`3d/lighthouses.json`: 13 lighthouses, 1.6 kB.

| | Light in OpenStreetMap | Rhythm on the map | Tower on the map |
|---|---|---|---|
| Akamas LightHouse | Fl(2) 15s, white, 211 m above the sea, 17 sea miles | 2 flashes in 15 s; the length of a flash is our guess | drawn by us |
| Famagusta Lighthouse | Fl(2) 15s, white, tower 23 m | 2 flashes in 15 s; length guessed | drawn by us, 23 m |
| Klidhes | Fl(4) 20s, white, 20 m | 0.5 s four times, then 16.5 s dark: OpenStreetMap's own sequence | drawn by us |
| Cape Kiti | Fl(3) 15s, white, 20 m | 0.5 s three times: OpenStreetMap's sequence | the basemap's building |
| Paphos Point | Fl 15s, white, 36 m above the sea | 1.5 s lit, 13.5 s dark: OpenStreetMap's sequence | our own model of task M6, 20 m |
| Kyrenia harbour, two | Q green; Fl 3s red | one quick flash a second; one flash in 3 s; lengths guessed | the basemap's buildings |
| Karpaz Gate Marina | none | steady | the basemap's building |
| three without a name (34.023 E 35.051 N; 33.320 E 35.343 N; 33.039 E 34.665 N) | none | steady | drawn by us, 12 m: a guess |
| two on ground about which the page says nothing | Fl 5s and Fl 15s, white | OpenStreetMap's sequences | none: the light alone |

Nine have a rhythm, five of these from OpenStreetMap's own `sequence`, four with a flash whose length we guessed (`sg` in the file).

## How the places were checked

- **Turbines against published figures.** The [Cyprus Mail of 10 July 2017](https://archive.cyprus-mail.com/2017/07/10/wind-vs-sun-debate-cloudier-think/) says
  "six wind farms with a combined capacity of 157.5 megawatts". The file has six named farms with 87 turbines and 82 + 31.5 + 20 + 10.8 + 10.8 + 2.4 = 157.5 MW.
  [The Wind Power's list for Cyprus](https://www.thewindpower.net/country_windfarms_en_78_cyprus.php) (updated 1 August 2026) has the same farms by power: Orites 82, Alexigros 31.5,
  Agia Anna 20 (OpenStreetMap calls it "Klavdia"), Ayia Anna 10.8, Kosi 11.0, Kambi 2.4, and Kellia 12.
  Kellia is the three Vestas V150 that stand in the file without a farm: [The Wind Power](https://www.thewindpower.net/windfarm_en_38702_kellia.php) gives 34°59'16.8" N, 33°36'20.9" E
  (the file: 34.988 N, 33.606 E), and the [builder](https://wincono.com/kellia-wind-farm-completed-and-in-operation/) says 4.5 MW each, "for the time being reduced to 4MW", hub 90 m, rotor 150 m.
  157.5 + 12 = 169.5 MW, which is the sum in the file.
  **What does not fit:** The Wind Power has an eighth farm, "Kambi (7,1 MW)", and counts 176.8 MW. OpenStreetMap has no power for it. The two turbines without any number
  near 33.262 E, 34.707 N may be part of it; I could not tell, and the file says nothing about them but their place.
- **Turbines on the real map.** At `#13.6/34.742/32.645/20/62` and `#15.3/34.7445/32.6445/120/72` the 41 models of Orites stand along the ridges south of the F612, each on its dot, on the ground.
- **Lighthouses against a second list.** Wikipedia's [list of lighthouses in Cyprus](https://en.wikipedia.org/wiki/List_of_lighthouses_in_Cyprus) gives coordinates. For the four
  lighthouses that I compared, the file is within about 20 m. Both may go back to the same list of lights, so this shows that nothing was garbled on the way, not
  that two surveys agree. One thing disagrees: OpenStreetMap says `height=40` for the lighthouse of Paphos, and [Wikipedia](https://en.wikipedia.org/wiki/Paphos_Lighthouse) a tower
  of 20 m with the light 36 m above the sea. The page uses the model of 20 m that it already had; the file keeps OpenStreetMap's 40, and the card does too (see "Decisions").
- **Lighthouses on the real map, at night.** At Kyrenia harbour (`#15.6/35.3418/33.33/150/62`) the green and the red light glow on the heads of the two moles. At Paphos the light then stood 40 m up,
  behind the landmark's pin, because OpenStreetMap says `height=40` for a tower that is 20 m high; it now sits on our own model of the lighthouse.
- **The tool on a made-up island:** `tests/cyprus-3d/nature-test.py`.

## The time of a picture, before and after

`node tests/cyprus-3d/nature-measure.js`, on the real map, 1 January 2027. The test browser draws **without a graphics chip**: these numbers say how much more work there is, not how fast
the owner's laptop is. The map turns two degrees a picture; the number is the middle one of twelve.

| View | Trees | Triangles of ours | A picture without the trees | With them | With them, once more | Our own code in a picture |
|---|---|---|---|---|---|---|
| Platres, zoom 16.4 | 3,393 | 44,119 | 1,073 ms | 1,062 ms | 1,151 ms | 0.06 ms |
| Forest north of Platres, zoom 15.2 | 4,000 | 52,002 | 1,442 ms | 1,571 ms | 1,452 ms | 0.04 ms |

An earlier run of the same script, before the last change to the code, gave 1,034 / 977 / 1,170 ms and 1,494 / 1,571 / 1,522 ms, and 0.02 and 0.05 ms for our own code.

What holds: our own code needs 0.02 to 0.06 ms in a picture, because nothing is computed per picture: the places of the trees go to the chip once when the view has changed, and a picture is
three orders. Finding the trees took 55 ms near Platres and 96 ms over the forest (35 and 65 ms in the earlier run), cut into pieces of 4 ms with room for a picture between them, as the houses are.
The old trees stay in the picture until all the new ones are found.
What does not hold: the difference between "with" and "without" (-11 to +78 ms near Platres, +10 to +129 ms over the forest) is no larger than the difference between two equal runs (89 and 119 ms).
So these runs cannot say what the drawing of 52,000 triangles costs; they only say that it is a small part of a picture that the processor draws. **Whether it is under 5 ms on the laptop's
graphics chip I could not measure here.** The largest difference was 9 in 100 of a picture and the smallest 1 in 100. If the share were the same on the laptop, where a picture of a town took
about 45 ms (`cars-report.md`), that would be between half a millisecond and 4 ms. That is a guess by proportion, not a measurement.

To check on the laptop: go to Platres, press **High** under "Quality", move the map for ten seconds and read "Measured while the map moved"; click "Woods and orchards" off and do the same.
In the console `LAYERS.woods.last` says what was drawn, `ms` (our code in a picture) and `built` (finding the trees).

When nothing runs: with "Woods and orchards" off no tree is looked for or drawn; with "Lighthouses" off too, the layer is hidden and the map does not call it. Trees never ask for a picture.
A rotor that turns in sight asks for pictures, at most half of the time; a light that changes asks for one picture at that moment. With reduced motion neither does.

## What is real, what is a model's value, and what is guessed

| | Real (and from where) | Drawn or guessed by us |
|---|---|---|
| Trees | that Mapbox's map has a wood, an orchard or a vineyard there (from OpenStreetMap, through Mapbox Streets) | every single tree: its place, kind, size and colour. That woods above 450 m are all pines and lower ones 9 in 16. That an orchard's trees stand 8 m apart and look like olives: only 219 of 10,586 orchards in OpenStreetMap say olive. The direction of the rows |
| Turbine | its place; for 21 the hub height and rotor; for 90 the power; for 74 the maker (OpenStreetMap) | the shape of the model. The size of the 71 without one: drawn 85 m and 82 m like the others, and the card says "That is a guess". For 44 of them the type is known (41 Vestas V90, 3 Vestas V150) and with it a rotor of 90 m and 150 m; I did not use that, because OpenStreetMap does not say it as a size (see "Decisions") |
| Wind | what the layer "Weather" has for the nearest place on land at that moment (`now.wind`, `now.dir`): a measurement or a model's value, as that layer says. The card names the place and how far away it is | that the wind at a station ten metres above the ground, up to tens of kilometres away, is the wind at the hub. It is not |
| Turning | nothing | under 6 knots still, 6 turns a minute at 6 knots, 15 from 23 knots, stopped above 49 knots: round numbers for turbines of this size, our estimate. Which way a turbine faces in a calm: the way of the last wind |
| Light | place, colour, range, height above the sea, the number of flashes and the period; for five the exact sequence (OpenStreetMap) | the length of a flash for four lights (1 s, or a quarter of the period if that is less; 0.3 s for a quick light). When each rhythm starts: the lights are not in step with the real ones. That a lighthouse is lit when **the map** shows dusk or night: nobody reports it |
| Tower | `height` for one (Famagusta) | the shape; the height of the others: the light's height above the sea less the ground (between 6 and 40 m), else 12 m |

## Military sites

`tools/nature.py` asks OpenStreetMap for military land and points, uses them and keeps nothing of them. A lighthouse or a turbine on such land, or within 80 m of such a point, stays in the file
with its place and its light or power, and loses its name, its names in other languages, its OpenStreetMap number, its Wikidata number and its farm; `bare` marks it, and the file does not say why.
Two lighthouses are so. The page shows their light at dusk and at night and nothing else: no dot, no tower, no card, no line in the search. No turbine is so.
Trees are drawn in every wood that Mapbox's map shows, whatever the land is: they have no card and no name, and a hole in a forest would say more than a forest does.

## What I left out

- **Scrub** (`class` scrub in Mapbox's data, a large part of the hills): no bushes. It would take most of the 4,000 wherever it lies next to a wood.
- **Lights that are no lighthouse in OpenStreetMap.** Five major lights have `seamark:type=light_major` and no `man_made=lighthouse`: "Yeni Erenkoy" (34.209 E, 35.561 N) and four without a name
  (33.926 E 35.142 N; 33.033 E 34.650 N; 33.332 E 35.345 N; 33.944 E 34.977 N). 38 minor lights and one light float are also there. A lighthouse at Cape Kormakitis, which Wikipedia's list has, I did not find in OpenStreetMap by its name. None of these is on the map.
- **The red lamps on turbines.** 44 turbines carry `seamark:light:category=air_obstruction` (a red flashing light). Not drawn.
- **A beam that sweeps.** The light is a glow that goes on and off.
- **Trees beyond the 4,000 nearest.** With the map tilted far, the woods towards the horizon are bare.
- **One card for Paphos lighthouse.** The landmark's pin and the lighthouse's dot are two things with two cards.
- **Pictures of the layer in the repository**, see below.

## Pictures

No picture of Mapbox's map may be in a file of ours (AGENTS.md), so the pictures that I took of the real map with `tests/cyprus-3d/look.js` are not here. The one picture in this report is
Blender's, of our own model.

## Tests

`node tests/cyprus-3d/test.js "nature:"`, nine tests on the stand-in map with made-up woods, turbines, weather and lights:
the same trees twice in the same place (and after going away and coming back, and nearer, and on a slow map); at most 1,000 on a phone; nothing when off, far away or hidden;
a turbine in a calm, in a wind and in a storm; with reduced motion; a light by day, at dawn, at dusk and at night in its rhythm; steady with reduced motion;
the real files; missing files. `python3 tests/cyprus-3d/nature-test.py` runs the tool on a made-up island.

## Independent review, 1 January 2027

The checked-in files agree with the totals: 92 distinct turbine positions, 87 in farms, 21 with dimensions and 169,500 kW where tagged; 13 lights, nine with rhythms,
four of those with estimated flash lengths and two with no identifying fields. This checks the files, not the completeness of the original Overpass response. I did not
download it again. The Paphos light matches the 20 m model by location; the separate lighthouse card still reports the file's 40 m, not a second measurement.

The review reproduced and corrected these failures:

- The importer accepted an Overpass timeout remark, even though the missing part could include exclusion areas. It now refuses such replies before caching or replacing data.
  A point exactly on the edge of an excluded area now counts as inside. The test uses a made-up outline.
- Watts without a prefix were counted as kilowatts. A sequence without a character was ignored, and zero or huge flash groups could stop the import.
- A small variation along a row could put a tree outside the field. Switching the layer off during a search still let it query roads.
- An empty file and a zero-length flash cycle looked available. More than 32 point lights overflowed the drawing buffers. The new test draws 128 at midnight in Cyprus.
- An old model wind was labelled “now”. The card now gives the model time in Cyprus, or says that the time is unknown.

The six additional browser tests include a delayed file on a 320 × 568 touch viewport, keyboard searches by Greek and Turkish names and literal HTML-like text.
In a separate withheld-response check the turbine row said “not available” after the page's 20-second timeout and all 13 lights remained loaded.
The offline first-view measurement was 593 kB of project files, before compression. The offline harness blocked the Google Fonts request.

Before these fixes, the real forest view at zoom 15.2 gave 4,000 trees and 52,002 triangles. Software rendering took 2,018 / 1,547 / 1,529 ms per picture
(on / off / on). The layer's smoothed drawing time was 0.066 ms. Finding the trees took 119.5 ms of work, including a 7.2 ms land-use query.
The 4 ms target between pauses is not a hard limit: one synchronous map query can take longer. Neither the drawing time alone nor these noisy software frames
establish a 5 ms incremental cost on a laptop. Check the same view with hardware acceleration before claiming that target.

## Decisions for the owner

1. **Lights that OpenStreetMap does not call a lighthouse** (five major, 38 minor): add them as lights without a tower, or keep to `man_made=lighthouse` as the task says. I kept to the task.
2. **Rotor size from the type.** A Vestas V90 has a rotor of 90 m and a V150 one of 150 m; OpenStreetMap gives the type, not the size. Using it would make 44 turbines truer in size
   (the three at Kellia are drawn about half as wide as they are), but the hub height would still be a guess. Say if the tool should do it.
3. **Paphos lighthouse, 40 m or 20 m.** The file and the card repeat OpenStreetMap's `height=40`; the model is 20 m. Correcting it belongs in OpenStreetMap.
4. **Two cards at Paphos lighthouse** (the landmark's and the lighthouse's). One could open the other.
5. **Three rows** instead of one, so that the trees can be switched off without the turbines. They can be made one.
6. **Scrub**: bushes on the hills, or leave them bare.
7. **The 5 ms** need a look on the laptop (see above): it is the one number of the task that I could not measure.
