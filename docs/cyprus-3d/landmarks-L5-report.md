# Task L5: landmarks in 3D: castles and abbeys of Kyrenia, Morphou and Karpas

All nine of the list stand: each has a model, a pin, a text and three names. None stood before. Six had a pin already; three pins are new (Agios Mamas in
Morphou, Agios Panteleimon in Myrtou, Panagia Kanakaria). The pin of Saint Barnabas moved 73 m, from the middle of the site to the church.

**No height was measured, and no source gives the height of any of these buildings.** Every height is an estimate from photos and from the widths in
OpenStreetMap, and each card on the map says so under "Estimated". The only heights that a source states are the 7 m of the ground floor of the royal rooms of
Saint Hilarion, and widths: the royal rooms (25 by 6 m), the refectory of Bellapais (30 by 10 m inside), the church of Apostolos Andreas (25.40 by 7.92 m).

## A castle on a rock is several files

One stiff model cannot follow a rock: at Saint Hilarion the royal rooms stand far above the gate. So each castle is a few files, and each stands at its own
place on the ground that the map has there. The page learned this in `3d/models.js`: a model in `3d/models.json` may have `stand` (where its own file stands,
if nothing is built at the pin), `pieces` (more files, each with its place) and `walls` (curtain walls and wall towers as flat rings with a height, drawn on
the ground like the town walls of Nicosia). The pieces come and go with their landmark and share its pin, its card and its line in the search. At night the
walls of a castle get the same floodlight as its rooms; the town walls are as they were.

`tools/landmarks/kinds.py` has the new shapes for others to use: `ruins()` (a group of rooms and round towers at a place of its own), `room()` (a ruin with
broken walls, or a room with a terrace, a vault or tiles, with battlements if wanted), `round_tower()` (whole, or the half that stands out of a wall) and
`wing()` (a row of rooms behind a walk of arches, for monasteries and guest houses). `church()` got three measures with defaults that leave older churches as
they are: `drum`, `dome` and `arch`.

**The satellite picture is shifted on a mountain.** At Saint Hilarion it lies about 22 m north of OpenStreetMap in the upper parts (the hall with its red roof
shows it) and about 7 m at the gate; at Buffavento about 6 m; at Kantara 3 m or less. Places were therefore taken from OpenStreetMap where it has them, and
places read from the picture were moved back by that much at Buffavento. This is the largest doubt about where the rooms of the castles stand.

## The models

Triangles and KB are the sum of all files of a landmark. All nine are **big** in the list (6,000 triangles and 400 KB) except `kanakaria` (1,500 and 100 KB).

| Landmark | Floors, domes, arches as counted | Height, and where it is from | Estimated | Triangles | KB | Worst difference that is left |
|---|---|---|---|---|---|---|
| `saint-hilarion-castle`, 4 files and 14 pieces of wall | Gate tower 2 floors (seen on a photo). Royal rooms 2 floors over a basement ([Wikipedia](https://en.wikipedia.org/wiki/Saint_Hilarion_Castle)). Rooms at the north-east edge: 3 rows of windows drawn, not counted. 0 domes. Arches: 1 in the gate wall, 3 tall ones in the church (drawn, not counted), 4 Gothic windows in the royal rooms (drawn; one was seen on a photo) | Royal rooms 12.4 m: **estimate**, on a ground floor of 7 m (Wikipedia). Walls of the lower ward 5.5 m, wall towers 8 m, gate tower 11.4 m, Prince John's tower 11.6 m: estimates | the place of the church, of the rooms at the north-east edge, of the kitchen and of Prince John's tower (by eye, to perhaps 10 m); the nine wall towers stand at corners of the wall in OpenStreetMap and are not a count | 2,618 | 266 | Only two photos were seen (the lower wall, one window). The middle ward has many more rooms than the five that are drawn, and the stables and cisterns of the lower ward are missing. |
| `buffavento-castle`, 4 files | Gate tower and the west building 2 floors ([Wikipedia](https://en.wikipedia.org/wiki/Buffavento_Castle)), all other rooms 1. 0 domes. 1 pointed arch, in the gate (Wikipedia) | 4.4 to 8 m: **estimates**, no source | the place and size of all ten rooms (by eye from above, moved 6 m south); which three kept a roof | 1,504 | 248 | Every room is a plain box. The source says the rooms are irregular; the three vaulted buildings west of the gate, the cisterns and the stair between the wards are not drawn. No curtain wall is drawn: none was seen from above. |
| `kantara-castle`, 4 files and 6 pieces of wall | Horseshoe tower and keep: high, without floors to count. 0 domes. Arches: 1 in the gate, 1 Frankish window in the north wall of the keep ([Wikipedia](https://en.wikipedia.org/wiki/Kantara_Castle)) | Horseshoe tower 13 m with its battlements, keep 10.6 m, barracks 7.6 m: **estimates**, from three photos | everything but the kind of each part: places are by eye from above | 2,164 | 253 | The barbican is one gate between two towers; the real one is a vaulted passage with a bent way behind twin towers. The room on the summit ("the Queen's Chamber" in the source) is drawn 25 m south-west of the keep, and that place is a guess. |
| `bellapais-abbey` | 1 floor; the east range had 2 and is drawn as a ruin of 2. 0 domes. Arches: 18 in the cloister (5, 5, 4, 4: **drawn, not counted**), 3 in the porch of the church and 4 openings in the belfry, 3 in a row and 1 above (counted on a photo), 6 windows in the north wall of the refectory and a round one in the east ([Wikipedia](https://en.wikipedia.org/wiki/Bellapais_Abbey)) | Refectory 11.4 m, church 9.6 m and 11.6 m over the nave, belfry 17.9 m, cloister 6.2 m: **estimates** | how deep the walks of the cloister are; how much of the east and west ranges stands | 2,953 | 275 | The arches of the cloister are plain; the real ones keep pieces of tracery, and some are broken. The forecourt with its gate tower is left out. The cellar under the refectory is only a deep foot. |
| `agios-mamas-morphou` | 1 floor. 1 dome on a high round drum (the photo shows windows all round; 5 are drawn). Arches: porch 6 along the north and 4 along the west (counted on a photo; the short side less sure). Bell tower with 3 open storeys | Walls 9.2 m, dome 17 m, bell tower 20.6 m: **estimates** | that the long porch is the north one and the bell tower stands at the north-east corner: worked out from one photo and the picture from above | 1,682 | 91 | The bell tower is the plain one of the kind; the real one is more slender and richer. The three Gothic doors that the list names are flat arched doors. |
| `agios-panteleimon-myrtou` | 1 floor. 0 domes. Arches: 6 pointed ones in the south walk, **a guess** | Walls 7.2 m, belfry 13.7 m: **estimates** | nearly all of it | 673 | 70 | **No photo was seen**: the search for one failed three times. It is drawn from the picture from above and from the description in its [source](https://en.wikipedia.org/wiki/St._Panteleimon_Monastery,_Myrtou). The buildings of the monastery round it are not modelled; the map's plain houses stand there. |
| `kanakaria` | 1 floor. 4 domes: one on a high drum over the nave, a low one west and one east of it, a small one on the porch (counted on two photos from the south). 1 arch, in the porch | Walls 7.6 m, high dome 13.3 m: **estimates** | the size and place of the domes | 550 | 66 | The aisles and the narthex have round tiled vaults; they are drawn as leaning roofs. The bell tower of 1888 that the source names was on no photo and is not drawn. |
| `apostolos-andreas-monastery` | Church 1 floor, west block 2, building towards the sea 2 (it stands lower). 0 domes. Arches: 7 in the south walk (the photo shows 8 or 9), 3 in the entrance front (counted), 10 in the guest house (9 or 10 on a photo). Belfry with 2 open storeys (counted) | Church 11 m, belfry 16.3 m: **estimates**. The church is 25.40 by 7.92 m ([Department of Antiquities](https://www.mcw.gov.cy/dmculture/DA/DA.nsf/All/5C63072411078AB9C22572750055D67D?OpenDocument&print)) | the roofs; the building towards the sea, where the old chapel is, is a plain block | 1,831 | 92 | The cells of 1930 over the south walk, with their wooden gallery, are left out. The church is drawn with a raised nave over the whole width of its outline; the source says it has one aisle of 7.92 m. Only one of the long guest houses is part of the model. |
| `saint-barnabas-monastery` | 1 floor. 2 flat domes on round drums (counted on two photos). Bell tower with 1 open storey, standing apart north-west of the front (seen). Arches of the walks: 8 west, 9 north, 13 south, **estimates**; one photo shows that they are pointed | Church walls 9.4 m, domes 14 m, bell tower 16.9 m: **estimates** | the south wing, which OpenStreetMap does not have: its place and length are from above | 2,089 | 99 | The west front has a round window and three arched ones over the door; the model has the plain front of the kind. |

## Looked at

Each was looked at in Blender from two sides, and on the real map from two sides by day and from one side at night (`tests/cyprus-3d/looks.js`). What the
pictures showed, and what was changed after them:

- The first reading of Kantara and Buffavento from above was wrong in places. A second reading with a grid of metres over the satellite picture moved
  Kantara's tall tower to the north of the gate, where the source has it, and took out a large building south-west of the castle: the source says that the
  largest cistern stood outside the walls, the map itself draws a house there, and it lies 60 m outside the 120 by 70 m that the source gives for the walls.
- The walls of the castles were black at night beside lit rooms. They now stand in the same light.
- The royal rooms of Saint Hilarion were 9.6 m high and 8 m wide. With the source's 7 m for the ground floor and 6 m for the width they are 12.4 by 6 m.
- `looks.js` landed off the mark on mountains (the map keeps the height of the ground of the last place). It now jumps twice. Views of Buffavento from nearer
  than zoom 17 look into the mountain.
- By day and at night all nine stand on the ground, the right way round, with no second building inside them. Agios Mamas: Mapbox's shops beside it stay.

## Names and places that are not sure

| Landmark | What is unsure |
|---|---|
| Saint Hilarion, Kantara | Greek: the list has "Κάστρο Αγίου Ιλαρίωνα" and "Κάστρο Καντάρας"; Wikidata and the Greek Wikipedia have "Κάστρο του Αγίου Ιλαρίωνα" and "Κάστρο της Καντάρας". The pins and cards use Wikidata's. |
| Buffavento | Greek: Wikidata has only "Βουφαβέντο". The pin had that; it now has the list's "Κάστρο Βουφαβέντο". |
| Bellapais | Greek: the list has "Αββαείο Πέλλα Πάις"; Wikidata and the Greek Wikipedia have "Αββαείο Μπελαπάις", which is used. |
| Saint Barnabas | Turkish: the list has "Aziz Barnabas Manastırı"; Wikidata and the Turkish Wikipedia have "St. Barnabas Manastırı ve İkon Müzesi", which is used. Greek: Wikidata has no label; the list's is used. |
| Agios Mamas | Turkish: OpenStreetMap has "Aziz Mamas Kilisesi", Wikidata "Saint Mamas Kilisesi". Greek: OpenStreetMap "Μοναστήρι Αγίου Μάμα", Wikidata "Άγιος Μάμας". The list's names are used. |
| Agios Panteleimon | Turkish: OpenStreetMap has "Aziz Panteleimon Kilisesi" for the church and "Aziz Pantelimon Manastırı" for the monastery. Greek: OpenStreetMap "Ιερά Μονή Αγίου Παντελεήμονος". The list's names are used. |
| Panagia Kanakaria | **Turkish: no label was found** on Wikidata, in OpenStreetMap or on the sign in a photo (which is in English). "Kanakarya Kilisesi, Boltaşlı" is the list's and is not checked. |
| Apostolos Andreas | Wikidata's place is 257 m west of the church in OpenStreetMap. The pin is at the church. |
| Kantara | OpenStreetMap draws a site of 78 by 83 m; the source says the wall encloses 120 by 70 m. The ground of the model is our own, by eye. |

`python3 tools/landmarks/places.py` (with the network) found nothing wrong: every pin is at its OpenStreetMap object, and Wikidata is within 46 m of all but
Apostolos Andreas.

| Landmark | Pin (lon, lat) | OpenStreetMap | Wikidata | Apart |
|---|---|---|---|---|
| Saint Hilarion Castle | 33.28058, 35.31218 | relation/2740924 | Q2302532 | 46 m |
| Buffavento Castle | 33.41002, 35.2874 | way/102190298 | Q301376 | 11 m |
| Kantara Castle | 33.92328, 35.40639 | way/102187375 | Q1271457 | 2 m |
| Bellapais Abbey | 33.3555, 35.30734 | relation/2747685 | Q3014390 | 13 m |
| Agios Mamas, Morphou | 32.991157, 35.200374 | way/187995076 | Q104923543 | 3 m |
| Agios Panteleimon, Myrtou | 33.076163, 35.309104 | way/1267441052 | Q45226226 | 12 m |
| Panagia Kanakaria | 34.165237, 35.478494 | way/679506994 | Q2048868 | 18 m |
| Apostolos Andreas Monastery | 34.57422, 35.65935 | way/193187864 | Q2578745 | 257 m |
| Monastery of Saint Barnabas | 33.880408, 35.174775 (was 33.88114, 35.17451, the middle of the site way/906948896) | way/291731797 | Q16677642 | 12 m |

## The texts

Seven texts state what the English Wikipedia page says. Kanakaria has no English page: its text states what the Greek page says. Agios Mamas has no
Wikipedia page: its text states what one paragraph of a page of the Department of Antiquities says, and is short (33 words) because that paragraph is short.

**The legend of the queen:** the word "Rigaina" is on none of the three pages. Buffavento's page has the legend in other words: a noblewoman built the castle in
1191, and it was called the Queen's Castle. The text of Buffavento tells it, as a legend. Kantara's page names "the Queen's Chamber", Saint Hilarion's "the
Queen's Window"; neither says that the castle is called the queen's.

## The three to look at first

1. **Saint Hilarion.** The outline against the sky depends on where the royal rooms and Prince John's tower stand, and both were placed by eye on a rock where
   the satellite picture is 22 m off. Somebody who knows the castle sees in a minute whether they are right.
2. **Agios Panteleimon, Myrtou.** Built without a photo.
3. **Kantara.** The place of the summit room is a guess, and the barbican is much simpler than the real one.

## Checks

Run from the top of the checkout after the last commit of models and page, with what they printed:

| Command | Printed |
|---|---|
| `for f in $(find 3d -name '*.js'); do node --check "$f"; done` | nothing, exit 0 |
| `node tests/cyprus-3d/test.js landmark` | `23 of 23 passed` |
| `python3 tools/landmarks/places.py --offline` | `115 landmarks, 4 tours, 1 stops that are not landmarks, 95 landmarks with a model` |
| `python3 tools/landmarks/owner.py L5` | `L5: 9 of 9 stand`, `nothing is missing` |
| `bash tests/cyprus-3d/run.sh` | `landmark source hosts: ok`, `13 of 13 kinds passed`, `142 of 142 passed`, `test_cyprus3d: ok` |

`places.py` without `--offline` was run once before and found nothing wrong; the distances to Wikidata are in the table above.

Not checked: a real phone or laptop (the tests run in a browser that draws in software), and the night picture of Bellapais, which missed its target.
