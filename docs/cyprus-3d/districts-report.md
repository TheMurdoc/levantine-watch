# Every district with its own look (task M17)

1 January 2027. One new row on the 3D map: **"Houses by district: the look is a guess from the place, not a picture of the house"**, on from the start.
The code is `3d/districts.js`. The page's `housesWork()` asks it for the look of every small house. Switched off, the houses are exactly as they were before this task:
that is also the "before" of every number and picture here.

## The rules

Six looks, and one rule for ground where there is no look. The first rule that fits decides. There is no list of single buildings anywhere.
What a rule may use: the building's height and `type` (Mapbox Streets, in memory only), Mapbox's industrial land round it, the height of the ground under it
(`map.queryTerrainElevation`), the two rings of walls in `3d/models.json`, and the ground of `3d/districts.json`.

| # | If | Look | What is drawn |
|---|---|---|---|
| 0 | it stands on the ground of `3d/districts.json` | none | a plain block as below zoom 15: no windows, no roof shape, nothing on or round it, no water heater, no card |
| 1 | it is higher than 40 m | tower | bands of glass between slabs, a flat roof |
| 2 | its `type` is an industrial one (`industrial`, `warehouse`, `hangar`, `barn`, `shed` and eight more), or it has no kind of its own and stands on Mapbox's industrial land | shed | sheet metal in seven shades, a low gable, a wide door, no windows |
| 3 | its middle is inside a ring of old walls (Nicosia, Famagusta) | walled | warm sandstone and whitewash, a low hipped tiled roof, tall shutters in green or blue, a wooden bay window on the upper floor |
| 4 | the ground under it is 500 m or more above the sea | mountain | grey and brown stone, a steep tiled roof (two in three gabled), a wooden balcony |
| 5 | it is a home, and it is `apartments`, `dormitory` or `hotel`, or 9.5 m (three floors) or higher | flats | pale walls, a flat roof, on every upper floor a balcony and an awning, a dark ground floor with four columns and one or two cars |
| 6 | everything else | plain | white and ochre, a low tiled or a flat roof as before, a yard wall |

- **Both sides of the buffer zone by the same rules.** Nothing in the rules knows on which side a house stands. A test builds the same house on both sides and compares.
- **Rule 0.** `3d/districts.json` (94 kB, 692 areas, made by `tools/districts.py` with one request to Overpass, OpenStreetMap as of 1 January 2027) holds the UN buffer zone and military land
  on both sides of it as bare outlines. The file does not say which outline is which and has no name, no kind and no number in it; a test reads it and checks that. On this ground a
  house gets no style, no sign, no small thing, no card and no mention. The credit is "Ground where houses stay plain: © OpenStreetMap contributors, ODbL".
- A church, a mosque, a school and the like wear the colours of their district and nothing more: nothing is put on their walls.
- **Colours** come from the building's number: one of 4 to 9 wall colours of its look, made up to 4 in 100 lighter or darker. The same house has the same colours every time.
- **Lit windows at night** as before: at night the window colour is the page's own, the shutters' colour is only used by day. A test compares.
- **Below zoom 15 the difference is only the colour**: the layer `blocks` has glass for what is higher than 40 m and metal for five industrial kinds. This is a paint rule of the page
  itself, so it stays when the row is off. See "Where the rules get it wrong", point 9.
- If `3d/districts.json` or `3d/models.json` does not come, the row says "not available: the houses look as before", and they do.

## What costs what

Mapbox's engine paints the windows on the walls, without triangles, and builds the roof. Measured in the page: a flat roof is about 17 triangles for a house, any other
roof 45 to 55, and a small box of ours about 12. Before this task every house without tiles had a roof with a rim (`parapet`), which is one of the dear ones.
Now such a roof is flat, and that pays for everything new: balconies, awnings, bay windows, yard walls, columns, cars and doors. All of these are boxes in one source of their own
(`districts`), drawn by a second `building` layer in one go. They stand only within 400 m of the middle of the map, round at most 1,500 houses (500 on a phone),
times the share of M10's speed steps.

## The original measurements, before review

The real map at the page's own address, test browser without a graphics chip, 1280 × 800. In one and the same view with the same tiles, the row off ("before") and on ("after").
`node tests/cyprus-3d/districts-measure.js` counts the triangles that Mapbox has built for our layers (its buffers, in memory only).

| Place (zoom/lat/lon/bearing/pitch) | Houses | Triangles before | after | Change | Looks | Boxes |
|---|---|---|---|---|---|---|
| Old Nicosia `16.6/35.1742/33.3628/-8/62` | 6,000 | 504,445 | 436,664 | −13.4 % | walled 3,800, plain 1,718, none 297, flats 176, shed 5, tower 4 | 513 (5,810 triangles) |
| Limassol `16.3/34.6838/33.0452/24/64` | 6,000 | 465,365 | 414,578 | −10.9 % | plain 4,842, flats 1,151, shed 6, tower 1 | 1,786 (21,071) |
| Kakopetria `16.6/34.9872/32.9040/0/62` | 1,172 | 72,744 | 71,641 | −1.5 % | mountain 1,170, shed 2 | 309 (3,090) |
| Kyrenia `16.3/35.3395/33.3185/168/66` | 4,487 | 339,408 | 301,472 | −11.2 % | plain 4,121, flats 243, none 113, shed 10 | 515 (5,547) |
| **On average** | | **345,491** | **306,089** | **−11.4 %** | | |

By layer, before → after: the houses 297,712 → 222,728, 263,188 → 191,330, 49,179 → 52,438 and 230,736 → 186,461; the layer `blocks` the same;
the water heaters of M14 the same in Nicosia and Limassol (65,500 and 65,164), 43,504 → 44,296 in Kyrenia, and 9,308 → 1,856 in Kakopetria.
The last is M14's own rule at work: a heater stands on a flat roof, and in a mountain village nearly every roof is tiled now.
In Kakopetria the houses alone cost more than before (+3,259), because steep roofs are dear; the fewer heaters there bring the place under its old number.

These triangle counts were taken before the last change for speed (the looks are kept per house, see below). That change does not touch what is handed to the map:
the number of features is the same after it (11,696, 11,996, 2,342 and 8,851), and all tests pass. I did not count the triangles again after it.

**How long the page works on the houses.** `node tests/cyprus-3d/districts-time.js`: the work of `housesWork()` with everything in it (the look of each house, the text for Mapbox, the boxes),
eight times each way in turns in the same view, the middle one.

| Place | Before | After | |
|---|---|---|---|
| Old Nicosia | 580 ms | 588 ms | +1 % |
| Limassol | 544 ms | 597 ms | +10 % |
| Kakopetria | 46 ms | 41 ms | −11 % |
| Kyrenia | 133 ms | 141 ms | +6 % |

So **the triangles are fewer everywhere, but the building of the houses is not faster, and in Limassol it is slower**: about 50 ms more in half a second, most of it for 1,786 boxes
and for 8 % more text (each house now carries its colours). The task asked for "no slower"; for this one number I did not reach it in Limassol and Kyrenia. The work is done in
pieces between pictures as M10 made it. The longest pieces were 18, 15, 7, 11 ms before and 20, 22, 8, 10 ms after. These figures do not establish that no frame waits longer.

What I could not measure is the time of a picture on a real graphics chip. The test browser draws in software and gave 1.2 to 2.4 seconds a picture with nothing else changed,
which is not a hardware measurement. The new decorations add a separate building layer.

## The four places, before and after

**None of these is a picture of Mapbox's map**: no picture of it may be in a file of ours (AGENTS.md). They are made by `tests/cyprus-3d/districts-pictures.js` on the stand-in map
of the tests, with building outlines from OpenStreetMap (© OpenStreetMap contributors, ODbL) round the same four points, and the height of the ground set by hand
(150, 20, 700 and 15 m). What is drawn is the page's own code before review: the row off, then on. The picture script uses 3 m per floor or 3 m if neither height nor floors are known.
The real map I looked at with `look.js` at the same places, by day and at night; those pictures are outside the repository.

| | Before | After |
|---|---|---|
| Old Nicosia | ![](pictures/districts-nicosia-before.jpg) | ![](pictures/districts-nicosia-after.jpg) |
| Limassol | ![](pictures/districts-limassol-before.jpg) | ![](pictures/districts-limassol-after.jpg) |
| Kakopetria | ![](pictures/districts-kakopetria-before.jpg) | ![](pictures/districts-kakopetria-after.jpg) |
| Kyrenia | ![](pictures/districts-kyrenia-before.jpg) | ![](pictures/districts-kyrenia-after.jpg) |

In these pictures: Nicosia 842 buildings (walled 779, none 63; 98 boxes), Limassol 467 (plain 331, flats 136; 1,086 boxes), Kakopetria 392 (mountain 391, shed 1; 389 boxes),
Kyrenia 367 (plain 287, flats 80; 1,099 boxes).

## Next to a photo of a real street: three differences each, and the worst fixed

The photos are on Wikimedia Commons. They are linked here, not copied.

**Old Nicosia**, next to [Grammou and Pericleous streets](https://commons.wikimedia.org/wiki/File:Grammou_and_Pericleous_streets_old_walled_Nicosia_Cyprus_2.jpg) in the south
and [a small street in the Arab quarter](https://commons.wikimedia.org/wiki/File:A_tiny_street_in_the_old_Arab_quarter,_North_Nicosia,_Cyprus_02.jpg) in the north:
1. Real fronts are often plastered white or cream above a sandstone base; ours were sandstone all over. **Worst, fixed**: two whitewash shades are among the wall colours now.
2. Real shutters are slatted leaves beside the window, and the bay window is a timber box on the street side. Ours colours the window itself, and the bay window is a plain box on
   the longest wall, which may face a yard.
3. The map has several houses as one outline, so our roofs are too few and too big, where the real street has a new roof every six metres.

**Limassol**, next to [Anexartisias Street](https://commons.wikimedia.org/wiki/File:Anexartisias_Street_03.jpg):
1. Our awnings were loud stripes of colour on every floor of every block; the real ones are few and faded. **Worst, fixed**: eight muted colours, three of them near the wall's own.
2. The real ground floor on a shopping street is shops with signs. Ours is always a dark floor on columns with cars.
3. Real balconies go round the corner in the colour of the wall. Ours is one strip on the longest wall. The heights are the map's, and many blocks are lower there than in the street.

**Kakopetria**, next to [a small street](https://commons.wikimedia.org/wiki/File:Kakopetria_small_street.jpg) and
[old Kakopetria](https://commons.wikimedia.org/wiki/File:Palea_Kakopetria_20180404_img_38.jpg):
1. The map has most houses there 3 m high, and a steep roof that must fit into 3 m left no wall to see: the village was roofs lying on the ground. **Worst, fixed**: the tiled
   roof of a house lower than 5.2 m is drawn on top of its walls, at most 2.2 m more than the map's height. The card of such a house says so.
2. Real walls are warm stone and mud brick with white plaster upstairs. Ours were grey; the colours are warmer now, but one house still has one colour from top to bottom.
3. Real balconies stand on posts under their own roof and sometimes bridge the lane. Ours is a plain box.

**Kyrenia**, next to [a modern street in Girne/Kyrenia](https://commons.wikimedia.org/wiki/File:Moderne_Straße_in_Girne-Kyrenia_(2003).jpg):
1. Low houses were red roofs on the ground, as in Kakopetria. **Worst, helped by the same fix.**
2. The real shopping street has awnings and concrete canopies at street level. Ours has none on a low house.
3. Real roofs there are mostly flat, with tanks and screens. Ours has tiles on six in seven small houses, as before this task.

## Where the rules get it wrong

1. **Inside the walls everything is an old house.** A concrete office block inside the walls of Nicosia gets sandstone and shutters (unless it is higher than 40 m). The old quarters
   outside walls, such as those of Limassol, Larnaca, Paphos and round Kyrenia's harbour, get the look of the plain.
2. **500 m is one number.** A modern villa or a hotel in the mountains gets stone and a steep roof. A stone village below 500 m gets white and ochre, and a white village above it
   gets grey stone. A village on a slope across the line has both looks. Ground is the mean of the terrain samples along the first outer ring, including its closing point.
3. **Three floors make a block of flats.** Mapbox has most buildings as plain `building`, so an office, a clinic or a tall house of 9.5 m gets balconies, awnings and cars.
4. **40 m make a tower of glass**, whatever it is: a silo or a chimney with a building's outline too. Landmarks with a model of our own are left out before, by `3d/models.js`.
5. **A shed needs the right kind or the right land.** A supermarket or a farm hall outside Mapbox's industrial land looks like a big white house with a flat roof; a house
   without a kind inside industrial land becomes a shed.
6. **A church without its kind in the map** is a house like its neighbours, with whatever the rule puts on a house.
7. **Small things stand on the longest wall**, because the page does not know the street side. A bay window or a balcony can face a yard or a neighbour. Only the yard wall looks
   where the neighbours are. They stand only near the middle of the map; farther away a house has its roof and colours only.
8. **Rule 0 follows OpenStreetMap's outlines.** Where an outline is too wide or out of date, ordinary houses stay plain; where one is missing, a building gets a look. And a patch of
   plain blocks among styled houses can itself be seen. See the decisions.
9. **Below zoom 15 only towers and sheds differ in colour.** The layer `blocks` is Mapbox's own outlines, and a paint rule there can use height and kind, but not the ground's
   height or a ring of walls. So old Nicosia and a mountain village are the same colour as everything else until the houses come in at zoom 15.
10. **Heights are the map's.** Where it has 3 m for a house of two floors, the house is low here too; only a tiled roof is drawn higher (`RISE`).
11. **Flat roofs have no rim any more.** That is what pays for the rest, and from the street it is hardly seen, but from above a flat roof is plainer than before.

## Tests

Six original tests in `tests/cyprus-3d/test.js`, named "districts:": each rule with one made-up block, the order of the rules and the edge between two looks (499.9 and 500 m, 40 and 40.01 m,
9.49 and 9.5 m, and a walk south out of old Nicosia in steps of five metres that crosses the line of the walls once); the same house twice, a little difference from house to house, and the same on both sides of the buffer zone; the buffer zone
stays plain and empty and the file names nothing; what each look is handed to the map as, and the boxes near the middle; the row says so when its file does not come; the row and the
card say that the look is a guess, off is as before, and lit windows at night are as before. No existing test was changed.

## Review on 1 January

Eight regression tests cover zooming back out, reuse of a cached style after a change of land or building type, balconies on low and tall flats, a decoration hit on a 320 px phone at midnight, a visible house with no block hit, terrain readings, an empty exclusion area and a timeout followed by recovery.
The original card tests called the card directly. On the real map in Limassol, 75 sample points hit houses and none hit the underlying blocks. The click handler now uses the rendered style first. It opened district cards at all four places; other layers still take precedence. Escape closes a district card.
Zooming back to 14.8 now hides both detailed layers, including after switching another row. The real-map check returned zero hits on both layers. No real-map image was saved in the checkout.

The style remains an approximation: the engine gets roof shapes, not a specified pitch. The ground floor is a dark band, not a void. Columns and cars require at least 9.5 m height and 80 m² of bounding box. Upper-floor balconies no longer skip alternate floors on tall blocks. The exclusion test uses the centre of the bounding box, not the entire footprint. A building straddling a boundary or a projecting detail can cross it.

The review reran `districts-measure.js` after the floor fix. The click-only change followed. Counts include blocks, houses, heaters and details. Times are the two builds printed by that script, not the eight-run medians above.

| Place | Triangles off → on | Build ms off → on |
|---|---:|---:|
| Old Nicosia | 474,486 → 436,864 | 895 / 715 → 1,129 / 916 |
| Limassol | 465,365 → 416,138 | 892 / 640 → 937 / 967 |
| Kakopetria | 72,744 → 71,641 | 73 / 70 → 109 / 74 |
| Kyrenia | 339,408 → 301,612 | 308 / 277 → 381 / 315 |
| Mean triangles | 338,001 → 306,564 | |

Treat these as indicative only. The script reported errors; their details were filtered out. Background tests shared the processor during part of the run, and Nicosia's underlying blocks differed (111,213 off versus 142,767 on). The other three pairs had equal block counts. The target of no slowdown remains unmet. Switching the row off is a comparison within the new page, not a separate run of main.

## Not checked

- A picture's time on a real graphics chip, a laptop or a phone.
- Sheds on Mapbox's industrial land beyond their count in the four views (5, 6, 2 and 10).
- Famagusta's walls on the real map. The rule is the same as for Nicosia and a made-up house inside them is tested.

## Decisions for the owner

1. **The roof on top of low walls (`RISE`)**: up to 2.2 m more than the map's height, on tiled houses lower than 5.2 m. It is drawn for the eye and the card says so, but it is a
   height that the map does not have. `RISE = 0` in `3d/districts.js` undoes it, and the mountain villages become roofs on the ground again.
2. **Building time**: +10 % in Limassol, +6 % in Kyrenia, with 11 % fewer triangles. Fewer boxes (`MOST`, `NEAR`) would buy it back at the cost of balconies.
3. **The plain patch.** Houses on the ground of rule 0 had windows like all others before; now they are plain blocks, as the task asked. The patch can be seen as a patch.
   The other way would be to give them the look of their neighbours and keep only the cards and the small things away.
4. **The pictures here are the stand-in map** with OpenStreetMap's outlines. The script fetches the part of Mapbox's library that builds roofs (no map data) so that the
   pictures have roofs.
5. **Below zoom 15**: is glass and metal enough there, or should old Nicosia be tinted by an area of our own under the blocks?
6. **The street side**: OpenStreetMap's roads could tell which wall faces the street. That would be a file of a few megabytes, and I left it out.
