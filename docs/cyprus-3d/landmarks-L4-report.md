# Task L4: landmarks of Limassol: the castle, the library, the towers of 60 m and more

All 23 of the list that were to stand do stand: each has a model, a pin, a text and three names. Twenty models are new: the library of the university and
nineteen towers. `limassol-castle` and `one-limassol` stood already and were left as they are. `agia-napa-cathedral` had its model from M6 and got its pin and
text. The four marked `(settle)` were not built; why is in "Settled" below. No tower of 60 m or more that stands today was found beside those of the list (step 9): see "None may be missing".

Every model was built from its outline in OpenStreetMap by `tools/landmarks/build.py`. What was seen on photos and on the satellite picture stands in a
comment above each function. No photo, no model and no text was copied. The towers are built with `stack()`, new in `tools/landmarks/kinds.py`: a tower
whose every floor may have its own outline, with balconies as slabs.

**No height was measured.** Every height is a number from a source that is named in the table, and where two sources differ, both are named. The height of
a floor, the depth of every balcony, the slant of every roof and the place of every lit window are estimates; each card on the map says so under
"estimated". The library has no height in any source: its 10 m are an estimate from two photos.

## The models

Floors are counted on photos where a photo showed them, and taken from the source otherwise. Only the library has arches (3, at the door); no model of this
task has a dome. "Big" ones may have 6,000 triangles and 400 KB, all others 1,500 and 100 KB (the tool shrinks the picture of a model's skin until it is
under 98 KB).

| Landmark | Floors | Height, and where it is from | Estimated | Triangles | KB | Worst difference that is left |
|---|---|---|---|---|---|---|
| `cut-library` Library of the university | 1 high floor; 3 arches, 0 domes | 10 m, **an estimate** (no source) | all heights, the roof, the number of windows (about 4 to each side of the door) | 444 | 65 | Seen on two photos of the front only. The back and the sides are assumed, and the carved year on the parapet is plain stone. |
| `trilogy-west` | 39 | 170 m: [Wikipedia](https://en.wikipedia.org/wiki/Trilogy_Limassol), [its engineer](https://www.thorntontomasetti.com/project/trilogy-seafront-development). The [Skyscraper Center](https://www.skyscrapercenter.com/complex/3719) gives 163.1 m and 40 floors | how it widens, the slant of the roof, the box of the "Retreat" floors | 1,034 | 91 | The outline in OpenStreetMap is a box; the real plan is a curved wedge. The box that hangs out is at about the right height, not measured. |
| `trilogy-east` | 37 (architect and Skyscraper Center); Wikipedia counts 35 | 160 m: Wikipedia and its engineer. The Skyscraper Center gives 156.1 m | as above, without the box | 1,212 | 92 | As above. Which of its sides is the straight one was read from the satellite picture. |
| `limassol-del-mar` (big) | 27 (east tower); 18 stepping down to 13 (west wing) | 107 m and 68 m: Wikipedia's [list](https://en.wikipedia.org/wiki/List_of_tallest_buildings_in_Cyprus); 107 m and 27 floors also in [Forbes Cyprus](https://in-cyprus.philenews.com/insider/business/limassols-28-skyscrapers-factsfigures/); 17 and 27 storeys by [its architect](https://www.benoy.com/projects/del-mar-residences) | the waves of the balconies, where the west wing steps down | 3,397 | 172 | The waves are regular; on the real building they shift from floor to floor more freely. The pools on the foot are not drawn. |
| `the-icon` | 21 (3 in the foot, 6 below the pool, 2 for the pool, 10 above) | 125 m: [its developer](https://www.imperioproperties.com/live-in-the-icon-n3/), Forbes Cyprus, Wikidata, OpenStreetMap. Wikipedia's list: 100 m | **the height itself**, how far the tower widens, the frame over the roof | 388 | 54 | 125 m for 21 floors is about 6 m a floor. If 100 m is right, the model is a quarter too high. The pool that hangs out is a plain slab. |
| `the-oval` | 16 | 75 m: [Wikipedia](https://en.wikipedia.org/wiki/The_Oval_(Limassol)) and the [Skyscraper Center](https://www.skyscrapercenter.com/building/the-oval/28244) | the curve of the egg, by eye from three photos | 556 | 68 | The silver skin is one colour; the real one is made of thousands of panels with a seam at every floor. |
| `olympic-residence` (big) | 20 each | 76 m: Wikipedia's list. Forbes Cyprus and SKYDB: 63 m. The roofs are drawn at 67 m; plant rooms and a mast reach 76 m | the roof height, the lower building, the balconies | 2,154 | 141 | Two sources, 13 m apart. The footbridge to the beach is not drawn. |
| `city-of-dreams` (big) | 16 in the middle ([its builder](https://www.gekterna.com/city-of-dreams-mediterranean-integrated-casino-resort-cyprus/)); about 10 where the wings begin, 4 at their ends (counted on a photo). [Wikipedia](https://en.wikipedia.org/wiki/City_of_Dreams_Mediterranean) counts 14 | 75 m: Wikipedia's list. No second source for the height | where the floors step back | 786 | 95 | Only the hotel is the model. The low halls of the casino round it stay Mapbox's plain blocks. |
| `ritz-carlton-residences` | 33 ([its developer](https://www.marfields.com/projects/the-ritz-carlton-residences)) | 130 m: [Cyprus Business News](https://www.cbn.com.cy/article/107507/the-buildings-taking-limassol-onwards-and-upwards). Wikipedia's list: 138 m, 34 floors. OpenStreetMap: 128 m, 32 floors | how much narrower the tower is than its outline, the screen on the roof | 914 | 82 | Three sources, three heights (128, 130, 138 m). Seen on one photo from the sea and on the developer's pictures. |
| `dream-tower` | 27 | 119 m: Wikipedia's list. [Its contractor](https://www.hourie.com/projects/dream-tower-limassol): 27 floors, 120 m. OpenStreetMap: 108 m | the piers, which floors have gardens | 1,014 | 80 | **Seen on the developer's pictures only**, not on a photo of the finished tower. |
| `sky-tower-limassol` | 24 (Wikipedia); 23 in Forbes Cyprus | 105 m: [Skyscraper Center](https://www.skyscrapercenter.com/city/limassol), Forbes Cyprus, OpenStreetMap. Wikipedia's list: 103 m | the ribs, how the roof rises to a point | 760 | 84 | **Seen on the developer's pictures only.** |
| `only-tower` | 24 (Wikipedia); 23 by [its developer](https://dtagroup.com/projects/only-boutique-suites-residences/) and Forbes Cyprus; 21 in OpenStreetMap | 102 m: Wikipedia's list and Forbes Cyprus (as "i100") | **the pattern of the boxes that stand out is made up**; only its kind was seen | 406 | 64 | One photo, from a neighbour's roof. The boxes are of the right kind but not in their real places. |
| `sunmar-residence` | 25 | 116 m: [Skyscraper Center](https://www.skyscrapercenter.com/building/sunmar-residence/49223). Forbes Cyprus had 110 m for the plan of MARR Tower | the pattern of the balconies | 658 | 62 | **Seen on the architect's pictures only.** |
| `arc-ship` | 17 (Wikipedia); 18 in Forbes Cyprus | 66.5 m: Wikipedia's list. Forbes Cyprus: 62 m | the curve of the sail and of the fin | 688 | 80 | The pattern of the white screen on its side is plain. |
| `neocleous-tower` | 26 (Wikipedia); 23 in [DOM](https://dom.com.cy/en/live/digest/neocleous-tower-limassol-s-new-business-landmark/) | 120 m: Wikipedia's list and DOM | **the place and size of the tower inside its outline**: OpenStreetMap has the whole plot, 57 m long; the tower is drawn 35 by 13 m at its wide end | 467 | 70 | The place is by eye, to perhaps 5 m. Seen on the developer's pictures and on a satellite picture from the time of building. |
| `ararat-grand` | 24 (Wikipedia); 23 by [its builder](https://www.atlaspantou.com/project/ararat-grand-residences) and OpenStreetMap | 94 m: Wikipedia's list. OpenStreetMap: 69 m. **No second source for 94 m** | the piers, where the top steps back | 938 | 83 | 94 against 69 m. 23 floors of flats with a high top can be either. |
| `portgate-tower` | 15 (Wikipedia); 16 in OpenStreetMap | 60 m: Wikipedia's list. **No second source** | the round corners, the depth of the balconies, the place of the screen | 918 | 91 | The planted wall that [its architect](https://css-architects.com/big-see-architecture-award-portgate-tower/) names is not drawn. |
| `cedar-oasis-tower` | 17 as built: 15 over a lower building of 2 (counted on a photo). Wikipedia 16, Forbes Cyprus 18, OpenStreetMap 17 | 54 m: Wikipedia's list and Forbes Cyprus. OpenStreetMap: 70 m | the swell of the balconies, the fin, the hoop on the roof | 1,102 | 93 | **It may be under 60 m, or over.** It is built at 54 m, as two sources say; 17 floors of flats and offices would come to about 60 m. |
| `westminster-residences` | 17, as OpenStreetMap has it. The plan has 25 ([Cyprus Business News](https://www.cbn.com.cy/article/112718/westminster-residences-the-new-40-million-residential-tower-in-limassol)) | 63.5 m: OpenStreetMap only | **how high it stands today** | 1,016 | 82 | It is still being built; [a portal](https://ailiste.app/projects/westminster-residences/) called it half ready in October 2026. No photo of the site from 2026 was found, and the satellite picture shows the pit. The model is the plan, cut at 17 floors. |
| `blu-marine-poseidon` | 33 (Wikipedia and [DOM](https://dom.com.cy/live/digest/limassol-blu-marine-takes-shape/)) | 132 m: Wikipedia's list. **No second source** | the oval plan (OpenStreetMap draws a box), how it widens, the roof | 1,224 | 88 | Seen as a bare frame on one photo and on the developer's pictures. The second tower beside it is left out: it was not finished. |
| `agia-napa-cathedral` (M6's model, not changed) | – | 27 m, an estimate of M6 | – | 2,750 | 280 | Not looked at again in this task. |

## Looked at

- **In Blender:** each of the twenty from two sides, on contact sheets beside the photos.
- **On the real map by day:** all twenty, from the north-east side. All stand on their plot and on the ground, the pin over them, and no plain block of
  Mapbox's stands inside any of them.
- **On the real map at night:** see the last section, "What was not checked".

What was mended after looking: the waves of Del Mar (now spread evenly round the outline with `even()`), the balconies of Olympic Residence, the roof
of Sky Tower (its point stood over the height of the source), the screen of Portgate Tower (it stood 0.6 m over the 60 m).

## Settled: not built

| id | What it is | Height, and how it is known | Why it is not built |
|---|---|---|---|
| `visionnaire-residences` | A tower of flats, Georgiou A Street 89A | 17 floors by [its seller](https://antariahomes.com/en/project/visionnaireresidencestower/), who names the first quarter of 2028 for the handover. No height in any source; 17 floors of flats are about 55 to 60 m | It does not stand yet, and OpenStreetMap has no outline of it. |
| `amathountos-135` | Most likely "The Tower" of the St. Raphael Resort, Amathus Avenue 135 | OpenStreetMap: 60 m, 14 floors. Wikipedia's list: 53 m, 14 floors. Forbes Cyprus: 14 storeys, no height | 14 floors of flats come to 45 to 53 m, not to 60. Under 60 m by the better of the two sources. **The name is not certain**: it rests on the address and the number of floors. |
| `georgiou-7` | Most likely "The Signature", Vasileos Georgiou A Street 5 to 7 | 15 floors by [a seller](https://cypruspropertygallery.com/the-signature-en) and OpenStreetMap. No height in any source; 15 floors are about 50 to 57 m | Under 60 m by its floors, and the satellite picture showed it under construction. **The name is not certain.** |
| `freedom-tower` | The offices of Freedom24, Christaki Kranou Street 20 | No height in any source. About 8 floors on a photo of the front, so about 30 m | Far under 60 m. |

## None may be missing

The coast was looked at from the sea in twelve pictures of the real map, from the port to Pyrgos, and the map was asked in thirty places along it which
buildings it draws 55 m high or more. Nothing of what it answered is in the repository: the places below are named by their objects in OpenStreetMap, and
the heights are those of the sources named. Most of the tall blocks were our own landmarks. Five were not:

| Where | What it is | Height, and how it is known | Result |
|---|---|---|---|
| Viktoros Ougko Street 33 (way/958356560) | **A mistake in OpenStreetMap:** "22 floors". The satellite picture shows houses of two or three floors with tiled roofs | no tower | Not built. The map still draws a tall plain block there: a decision for the owner. |
| Amathus Avenue, the block of the Mediterranean Beach Hotel (way/1082555209) | "Mediterranean Residences" | 53 m in Wikipedia's list; OpenStreetMap: 55 m, 12 floors | under 60 m |
| Beside the Amathus Beach Hotel (way/1248734641) | most likely "Amathus Residences" | 55 m in Wikipedia's list; OpenStreetMap: 13 floors | under 60 m |
| Amathus Avenue 135d (way/442420638) | `amathountos-135` | see "Settled" | under 60 m by Wikipedia |
| Megalou Alexandrou Street, at the Parklane hotel (OpenStreetMap has two floors there; the satellite picture shows a tall block with two pools on its roofs) | "Park Tower at Parklane" | 11 storeys in [Forbes Cyprus](https://in-cyprus.philenews.com/insider/business/limassols-28-skyscrapers-factsfigures/), so about 40 m; no height in a source | under 60 m |

Then the lists were read against ours. Wikipedia's [list](https://en.wikipedia.org/wiki/List_of_tallest_buildings_in_Cyprus) has no finished building of
60 m or more in Limassol that our list lacks; its next ones are 180° Limassol (57 m), iHome Block A (56 m), Amathus Residences (55 m), The Tower,
Mediterranean Residences and Athanasiou Tower (53 m each). The [Skyscraper Center](https://www.skyscrapercenter.com/city/limassol) has seven buildings in
Limassol; the one that we lack, Trilogy North Residences, has 48.9 m there.

**Not settled:** two towers that may stand by now and that no source of 2026 showed finished. The second tower of Limassol Blu Marine ("Zeus Tower" in DOM): its foundation
was poured in November 2024. And a tower of 24 floors over the planned Grand Hyatt Limassol, announced in
[October 2021](https://www.alleagroup.com/allea-group-appoints-hill-international-to-provide-project-construction-management-services-for-luxury-mixed-use-development-in-limassol/):
it was not looked for on the ground. This look finds only what the map draws high: a tower that OpenStreetMap lacks, or draws low, is not found by it.

## Names and places that are not sure

1. **Neocleous Tower: the place.** The outline in OpenStreetMap is the whole plot. The tower stands at its wide end by eye; it may be off by some metres.
2. **Only Tower = "i100".** Wikipedia says so, and the numbers of the developer (23 floors, 37 flats) are those of "i100" in Forbes Cyprus.
3. **Sunmar Residence = MARR Tower.** The Skyscraper Center says that the one replaced the other. That the outline in OpenStreetMap at Ambelakion 7 is
   this tower rests on the address.
4. **Ritz-Carlton Residences, Dream Tower, Sky Tower, Westminster Residences:** OpenStreetMap has no name on these outlines. They were matched by street,
   by the number of floors and by the shape on the satellite picture, as the list of the task says.
5. **`amathountos-135` and `georgiou-7`:** see "Settled".
6. **Greek and Turkish names.** The towers carry their English trade names in all three languages, with "Πύργος" and "Kulesi" only where the name has a
   word to translate (Trilogy, Poseidon Tower). Four of them are on Wikidata (Trilogy, The Icon, The Oval, City of Dreams): none has a Turkish label there, and the one Greek label is the English name. The Turkish name of the library,
   "Kıbrıs Teknoloji Üniversitesi Kütüphanesi", is a translation of mine: no page uses it.
7. **Agia Napa Cathedral:** the page of the Deputy Ministry of Tourism calls it "Agia Napa Church" and gives 1906 as the year it was completed; one of
   its leaflets says 1903. The text follows the page. To make the pin and the model name one source, the link of M6's model was changed from Wikidata to
   that page; nothing else of the model was touched.

## The three that the owner should look at first

1. **The Icon:** 125 m or 100 m? Four sources say 125, Wikipedia says 100, and 21 floors fit 100 better. The model follows the four.
2. **Westminster Residences:** nobody could tell how high it stands today. If it is still a frame of a few floors, the model is ahead of the truth.
3. **Neocleous Tower:** the place inside the plot, and whether the slope of the roof runs the right way.

After these: Cedar Oasis (54 or 70 m), and the two heights of each Trilogy tower.

## What was not checked

- **Two sides, by day and at night, for every one:** not done in full. By day each of the twenty was seen on the real map from one side. At night nine were
  seen from the same side and twelve from the opposite one. After that the share of lit windows was lowered (the towers shone like lanterns, about half
  of each front lit; it is now about a quarter, in uneven bands), all nineteen towers were built again, and only five pictures were taken again at night:
  Ritz-Carlton Residences, Trilogy West, Del Mar, Olympic Residence and The Icon (with Sunmar Residence and Only Tower beside it). One picture of the
  first night round showed The Icon as Mapbox's plain block: it was taken while the file was being built again, and the new picture shows the model.
- **Beside a photo:** each model was compared with its photos in Blender, not on the map. Four towers were seen on pictures of the plan only (Dream Tower,
  Sky Tower, Sunmar Residence, Westminster Residences), and Blu Marine as a bare frame.
- **Agia Napa Cathedral and the castle** were not looked at again; their models are from earlier tasks.
- **`stack()` has no test of its own** in `tests/cyprus-3d/kinds-test.py`: it is a part, like `panes()`, and the twelve kinds there passed unchanged.
- **The big ones** (Del Mar, Olympic Residence, City of Dreams) were built with the small skin (`BAKE=512`) like the others, to save time.
- **Step 11, the towers of Nicosia and Ayia Napa: not done.** Wikipedia's list names them: 360 Nicosia (135 m), Ayia Napa Marina East Tower (114 m) and its
  West Tower, and Tower 25 in Nicosia (67 m).
- **Nobody who reads Greek or Turkish has checked the names.**
