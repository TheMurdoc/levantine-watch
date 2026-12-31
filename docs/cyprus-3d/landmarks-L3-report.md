# Task L3: landmarks of old Nicosia, the north side: inns, houses, offices

All fifteen of the list stand as models, and all have a pin, a text and three names. So do the three extras (the municipal market, Dervish Pasha Mansion, the
library of Sultan Mahmud II). `kumarcilar-han` stood already and was left as it is. `venetian-column` had its model from M6 and got its pin and text, under the name
"Sarayönü Square and the Venetian Column". The tour "Old Nicosia on foot" is in `3d/tours.json`.

Every model was built from its outline in OpenStreetMap by `tools/landmarks/build.py`. What was counted on photos and on the satellite picture stands in a comment
above each function. No photo, no model and no text was copied.

**No height was measured, and none was found in a source.** Every height in this task is an estimate from photos, or, where no photo showed the whole
building, from a number of floors; each card on the map says so under "estimated". Widths and
lengths are those of the outlines in OpenStreetMap, except for Samanbahçe, whose rows were read from the satellite picture.

## The models

Floors, domes and arches are what was counted on photos (Wikimedia Commons) and on the satellite picture. "Arches" are open arches of arcades, porches and gates;
windows are not in this number. "Big" ones may have 6,000 triangles and 400 KB, all others 1,500 and 100 KB.

| Landmark | Floors | Domes | Arches | Height (estimated, unless a source is named) | Triangles | KB | Worst difference that is left |
|---|---|---|---|---|---|---|---|
| Great Hamam | 1 | 1 | 1 (the door, half under the street) | hall 6.4 m to the eaves, 8.5 m to the ridge; bath rooms 4.8 m; dome 7.3 m | 264 | 52 | The carved door is a plain arch. It is not drawn sunk: the door stands on the ground of today, although it lies about 2 m below it (the card says so). |
| Eaved House | 2 | 0 | 6 to the yard (3 on each wing) | walls 6.9 m, roof 8.2 m, chimney 9.2 m | 463 | 60 | The open wooden gallery to the yard is a closed wall with shutters. |
| Lapidary Museum | 2 | 0 | 2 (the door, the great window in the yard) | walls 7 m, roof 8.3 m, yard wall 3.2 m | 373 | 59 | The tracery of the great Gothic window is a plain pointed opening. The size of the yard is read from the satellite picture. |
| Samanbahçe Houses (big) | 1 | 1 (the fountain) | 0 | walls 3.3 m, ridge 4.8 m, fountain 3.4 m | 1,194 | 143 | Sixteen rows, each to about a metre from the satellite picture; one house for every 8.6 m of a row, not house by house. The rooms and sheds in the yards between the rows are left out. |
| Law Courts (big) | 2 | 0 | 9 (south) and 3 (east), as counted on one photo | walls 8.6 m, roof 10.7 m | 955 | 104 | The north and west walls were not seen. **The tower is not on this outline**: see "not sure", 1. |
| Evkaf Building | 2 (OpenStreetMap says 3; the photo shows 2) | 0 | 1 (the door) | walls 8.4 m, roof 10.7 m | 376 | 58 | Only one photo, of the front. The other three walls are assumed, and the garden with the bust is not drawn. |
| Land Registry | 2 (assumed) | 0 | 0 | walls 7.8 m, roof 10 m | 150 | 52 | **No photo was found.** A plain office on its outline under the tiled roof that the satellite picture shows. |
| Ombudsman's Office | 3 (OpenStreetMap) | 0 | 0 | walls 9.9 m, roof 11.4 m | 472 | 64 | **No photo was found.** A plain plastered house on its outline; door and windows are assumed. |
| Walled City Museum | 5 (an estimate; not counted) | 0 | 0 | 16 m, for five floors | 396 | 62 | Three of the nine bronze figures stand at the door. Only the windows beside the door were seen. A lower part with tiles at its south end is not drawn. |
| Lusignan House | 2 | 0 | 1 (the door); those to the yard are drawn by its length | walls 7.2 m, roof 8.5 m, chimney 9.5 m | 408 | 58 | **The street front was not seen on any photo**: all fourteen show the yard. The Gothic door and the wooden bay are where Wikipedia describes them, not where a photo shows them. |
| Post Office on Sarayönü | 3 | 0 | 3 (the front, north) | walls 12.3 m, roof 14.5 m | 1,012 | 85 | Two photos, both of the front. The south wing and the other walls are assumed. |
| Mısırlızade Inn | 2 | 0 | those to the yard, drawn by its length | walls 6.9 m, roof 8.2 m, chimney 9.2 m | 427 | 58 | The outline is one wing only, the one along the street. The yard, and what is left round it, is not drawn. Photos were small ones in a paper. |
| Law Office (big) | 2 | 0 | 14 along the south front as drawn, 3 in the tower | walls 8.6 m, roof 10.5 m, tower 13.2 m, flagpoles 17.4 m | 1,397 | 152 | The walls to the yard and the north, east and west fronts were not seen. Which wing holds the Law Office is not known: see "not sure", 2. |
| Municipal Market (extra, big) | 1; two rows of shops inside the middle hall | 0 | 0; 3 gates, 1 of them seen | walls 4.8 m, middle hall 9.3 m, gate 8.6 m | 526 | 96 | The roofs are simpler than they are, to about two metres. The outer walls were not seen and are blank. Which entrance is the gate of 1939 is assumed: see "not sure", 8. |
| Dervish Pasha Mansion (extra) | 2 | 0 | 1 (the door); those to the yard are drawn by its length | walls 7 m, roof 8.3 m, chimney 9.3 m | 332 | 59 | The outline is the wing on the street. The wings round the yard are not drawn. |
| Sultan Mahmud Library (extra) | 1 | 1 and 2 small ones over the porch | 2 at the front of the porch, 1 at each end | walls 6.3 m, dome 9.6 m, porch 4.1 m | 450 | 62 | The two small domes are from the page of Evkaf; no photo showed the porch from above. |

Together the sixteen new files are 1.2 MB. The Venetian Column (124 KB, from M6) and the Gamblers' Inn (92 KB) were not touched.

## Looked at
- **In Blender:** each model from two sides, and again after each change.
- **On the real map** (`tests/cyprus-3d/looks.js`): each of the fifteen, the two small extras and the square with the column by day from two opposite sides (seen
  from the south-south-west and from the north-north-east), and at night from one. The market by day from three sides, with Aziziye Tekke beside it. On these
  pictures every model stands on its outline and on the ground, turned the right way (the columns of the post office look north to the courts, the arcades of the
  two court buildings look south, the eaves of the Eaved House hang over the street). No plain house of the map stands inside a model, and no neighbour is gone:
  the trees of the park at Samanbahçe stay, the yard of the Law Office is open, Aziziye Tekke stands in its notch outside the market. At night windows are lit and
  no model is a dark block.
- **Beside photos:** the pictures of the models were laid next to thumbnails from Wikimedia Commons (looked at and thrown away) and to the satellite
  picture. The worst differences that were mended: the eaves of the Eaved House stood on the wrong wall; the front of the post office with its columns was on the
  south wall and faces north now; the roof of the Law Office covered its yard; the roof of the Evkaf building had a step; the outline of the market took in Aziziye Tekke.

## New in the tools
- `kinds.py`: **`civic`**, an office or court of the British time and after: one or more floors on any outline, with or without a yard, tiles that slope to all
  sides, and on chosen sides an arcade with a verandah above it. `tests/cyprus-3d/kinds-test.py` builds one.
- `build.py`: `wall_to(ring, side)` finds the wall of an outline that looks to one side; `hang()` puts an upper hall on struts over the street; `eave()`;
  `market_gate()`, a stone gate with a flat lintel and, if wanted, a stepped top.
- `footprint()` takes our own ground (`GROUND`) before the outline in OpenStreetMap. Two models need that: at Samanbahçe the outline is the whole quarter with
  its park, and the trees of the park must stay; at the market the outline takes in Aziziye Tekke.

## The tour
"Old Nicosia on foot", twelve stops, about 2.5 km in a straight line from stop to stop, at most 380 m between two: Kyrenia Gate, Samanbahçe Houses, Sarayönü
Square, Great Hamam, Büyük Han, Selimiye Mosque; the crossing at Ledra Street (Lokmacı); Faneromeni Church, Shacolas Tower, Ömeriye Mosque, Archbishop's Palace,
Famagusta Gate. Six lie north of the UN buffer zone, five south of it, and the crossing in it. The crossing is a stop of its own, with a text from the Wikipedia
page of Ledra Street; it stands in the middle of the piece of the street that OpenStreetMap draws through the buffer zone (way/1245272964). The page test knows
five more ids as northern now: `samanbahce`, `venetian-column`, `buyuk-hamam`, `buyuk-han`, `selimiye`.

## Names and places that are not sure

1. **The tower of the Law Courts stands on the other outline.** The list gives way/467191939 for the Law Courts: that is the block at the square, 35 by 24 m, with
   arcades. The tower with the three round arches, which the Wikipedia page describes as the entrance, is a step of 5.7 by 3.7 m in the middle of the south wing of
   relation/8762332, the building round the yard that the list calls Hukuk Dairesi. OpenStreetMap marks "Lefkoşa Kaza Mahkemesi" there, and Wikidata (Q20760338)
   puts "Law Courts" there, 49 m from the pin. So the tower is drawn on `hukuk-dairesi`, and `law-courts` has arcades and a verandah only. If the owner wants the
   tower's pin to say "Law Courts", the two pins change places.
2. **Which wing is the Law Office.** The task asked to look. No source that could be opened says it: the page of the office (edevlet.gov.ct.tr) gives the address
   "Sarayönü Sk" only, and other maps put the mark on the south wing. The text therefore says what else is in the building (High Court, District Court, land
   registry) and does not name a wing. Both `law-courts` and `hukuk-dairesi` carry the same Wikidata item, because both are parts of what that item means.
3. **The square and the column.** The pin is named for both, as the list asks. Its source is the Wikipedia page of the quarter (İplik Pazarı–Korkut Efendi), which
   the model's card already used and which carries the height of the shaft and the years 1550 and 1915. Its Wikidata item is that of the square (Q4812893, 3 m from
   the pin), because the item of the quarter (Q16849708) has a coordinate 5 km away.
4. **Ombudsman's Office.** That the office is in this house is from OpenStreetMap alone (node/8173344084, "Celaliye Sokak 2-4"); the text says so. Its own page says
   what the office does, and gives no address that could be read. No photo.
5. **Land Registry.** The list says "Tapu ve Kadastro Dairesi". The page of the department puts its head office in the Ministry of the Interior and the *district*
   office at "Saray Bahçesi", beside the courts. So the Turkish name is "Lefkoşa Kaza Tapu Dairesi", as in OpenStreetMap, and the text says which office this is.
6. **Post Office.** The page of the post (posta.gov.ct.tr) forbids robots, so it was not opened: its facts (built in 1925 by the colonial administration, Turkish and
   Greek Cypriots worked there together) were read in the excerpt that a search shows. **The owner should open the page once and compare.**
7. **Mısırlızade Inn.** The list says the main door is in the south and a second one in the east. The paper says that there were two entrances, one at a corner
   towards Eski Polis Street and one in the east, on M. Asım Efendi Street. The text names the east one only; the model has a door in the east and one in the south end.
8. **The gates of the market.** OpenStreetMap marks three entrances. The Turkish Wikipedia says that the gate of 1932, with the name in Turkish and in Greek, is in
   the north-west. The photos show a stepped gate with the year 1939 and do not say where it is. It is drawn at the entrance in the north, towards the Bedesten; the
   two others are plain. The card says that this is assumed.
9. **Aziziye Tekke and the market.** The outline of the market in OpenStreetMap takes in the small domed house in its south, which task L2 built as Aziziye Tekke.
   The market's model and its ground leave that piece out, so the two do not stand in each other.
10. **Greek names.** Wikidata has "Μπουγιούκ Χαμάμ" (the list: Μεγάλο Χαμάμ); that one was taken, because it is the name the place is known by. It has no Greek
    label for the Eaved House, the Lapidary Museum, the Evkaf building, Lusignan House, Dervish Pasha Mansion, the library and the market: for these the Greek name
    is the list's, and nobody has checked it on a sign. "Παντοπούλειο" in the list may be meant as "Παντοπουλείο". The Greek and Turkish names of the square with
    the column ("Πλατεία Σεραγίου και Ενετική Στήλη", "Sarayönü Meydanı ve Venedik Sütunu") are put together by me.
11. **The crossing.** Its Greek and Turkish names on the tour stop are those of the street on its Wikipedia page ("Οδός Λήδρας", "Lokmacı"). OpenStreetMap calls
    the northern post "Lokmacı Sınır Kapısı"; that word for it was not taken.
12. **Evkaf building:** three floors in OpenStreetMap, two on its photo; two are drawn. Wikidata's place for it is 27 m from the middle of the outline.

## Words
The sources say "North Nicosia", "Northern Cyprus", "Green Line", "Turkish Republic of Northern Cyprus" and "Kuzey Kıbrıs Türk Cumhuriyeti". The texts say "the
northern part of Nicosia", "UN buffer zone", "the Turkish Cypriot post" and "the district of Nicosia". No military site or unit is named.

## What could not be checked
- **A phone**, and a computer with a graphics chip: all pictures are from the test browser, which draws in software.
- **Every height.** The five floors of the Walled City Museum are an estimate too: a note of mine from the first hour says that its sources name them, and I could
  not find that source again.
- **A photo** of the Land Registry and of the Ombudsman's Office (none found), the street front of Lusignan House, the back of the post office, the walls of the
  market, the yard of the Law Office.
- **The page of the post** and the page of the Law Office: closed to robots, or not reachable from here.
- **A reader of Greek and of Turkish** for the names.
- **The night from the second side**, and the market at night: by day every model was looked at from two sides, at night from one, and the market by day only.
- **One picture** of the second round lacked something that the map had not sent in time (the browser said "connection timed out" once); the models stood on it.

## The three that the owner should look at first
1. **Law Courts and Law Office** on Sarayönü: is the tower on the right pin, and which wing is the Law Office?
2. **The municipal market:** is the stepped gate of 1939 the northern entrance, and are the halls right? It is the largest and the least certain shape of this task.
3. **Samanbahçe:** sixteen rows read from above. Do the rows, the lanes and the fountain lie where they are?

## Checks
| Command | What it printed |
|---|---|
| `for f in $(find 3d -name '*.js'); do node --check "$f"; done` | nothing, exit 0 |
| `node tests/cyprus-3d/test.js landmark` | `22 of 22 passed` |
| `python3 tools/landmarks/places.py --offline` | `91 landmarks, 4 tours, 1 stops that are not landmarks, 65 landmarks with a model`, exit 0 |
| `python3 tools/landmarks/places.py` (with the network, once) | the table of all pins, no line "WRONG", exit 0. Farthest from Wikidata among the new ones: Law Courts 49 m (see "not sure", 1), Evkaf building 27 m |
| `python3 tools/landmarks/owner.py L3` | `L3: 15 of 15 stand`, `nothing is missing` |
| `blender/bin/python tests/cyprus-3d/kinds-test.py` | first `11 of 12 kinds passed`: two made-up buildings of the new kind `civic` had the same proportions. The kind now lets the name choose the height of the roof where none is given (the models that stand all give one, so none changed). Then `12 of 12 kinds passed` |
| `bash tests/cyprus-3d/run.sh` | twice. First, while two other browsers took pictures: `139 of 141 passed`. Second, alone: `12 of 12 kinds passed`, `140 of 141 passed`. See below. The collector's test, which the run did not reach: `test_cyprus3d: ok` |

Two tests failed in those runs:
- `search: a line is found before the layer is on …` failed in the first run, and rightly: the word "plateia" now finds the bus stop of the test and also the new pin
  "Sarayönü Square and the Venetian Column", whose Greek name begins with "Πλατεία". The exact list in the test got that second line, as task L2 did for Kyrenia Gate.
  Nothing was loosened. It passed in the second run.
- `cars: many on busy roads and few on a quiet one …` failed in both full runs at "the row counts them" and passed three of three times alone. Task L1 met the same
  (`landmarks-L1-report.md`): the test reads the number of cars in two steps. It was not touched, and nothing of this task touches the cars. **It is still open.**
