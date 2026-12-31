# Task L1: landmarks of old Nicosia, the south side

All sixteen of the list stand as models, and all eighteen have a pin, a text and three names (the sixteen, and `archbishops-palace` and `faneromeni`, which M6 had built).
Every model was built from its outline in OpenStreetMap by `tools/landmarks/build.py`. What was counted on photos and on the satellite picture stands in a
comment above each function. No photo, no model and no text was copied.

**No height was measured by us.** Only three heights have a source: the dome and the bell towers of the Cathedral of Apostle Barnabas (Petit Futé) and the 4 m of
Kasteliotissa (the `height` tag in OpenStreetMap). Every other height is an estimate from photos, and each card on the map says so under "estimated".

## The sixteen models

Floors, domes and arches are what was counted on photos. "Arches" are the open arches of porches, arcades and gates; windows are not in this number.

| Landmark | Floors | Domes | Arches | Height, and where it is from | Triangles | KB | Worst difference that is left |
|---|---|---|---|---|---|---|---|
| Paphos Gate | 0 above the passage | 0 | 1 | 8 m to the roof, estimated | 146 | 53 | What stands on its roof is not drawn. The long house above the gate is the map's own plain building, not ours. |
| Cathedral of Saint John the Theologian | 1 | 0 | 3 (porch, west) | walls 7.6 m, tower about 18 m, estimated | 1,116 | 90 | The room over the porch is left out. |
| Cathedral of Apostle Barnabas (big) | 1 | 1 | 5 (porch, west) | dome 22.3 m high and 14 m across, towers 18 m: [Petit Futé](https://www.petitfute.co.uk/v39615-nicosie/c1173-visites-points-d-interet/c925-edifice-religieux/c927-eglise-cathedrale-basilique-chapelle/2012067-cathedrale-apostolos-varnavas.html). Walls 11.3 m, estimated | 2,030 | 141 | The apse is not drawn: it is not in the outline. The porch was seen on one photo only. |
| House of Hadjigeorgakis Kornesios | 2 | 0 | arches towards the garden, not counted | 8.2 m to the eaves, estimated | 614 | 70 | One roof of tiles over the whole house, where the corner in the north-west has a flat roof. The bath in the garden is not drawn: its place is not in OpenStreetMap. |
| Axiothea Mansion | 2 | 0 | arches towards the yard, not seen | 7.4 m to the eaves, estimated | 766 | 78 | No photo of the yard was found. Its arches, and every window and door, are those of this kind of house. |
| Archangel Michael Trypiotis | 1 | 1 | 4 (porch, south) | walls 8.6 m, tower about 21 m, estimated | 1,421 | 89 | One apse is drawn, there are three. The places of the porch and the tower along the south side are read from the satellite picture. |
| Kasteliotissa Hall | 1 | 0 | 0 | 4 m: OpenStreetMap (`height`). Ridge about 5 m, estimated | 560 | 52 | Only one photo was found. The small gate with steps at its end is not drawn. |
| Panagia Chrysaliniotissa | 1 | 2 | 4 and 3 (porch, west and south) | walls 6.4 m, top 11 m, estimated | 1,010 | 80 | The apse is hidden by trees on the satellite picture: one round apse is assumed. |
| Agios Kassianos | 1 | 0 | porch in the west, not counted | walls 6.8 m, top 12 m, estimated | 962 | 79 | The corner where the belfry stands (north-west is drawn) is not sure. |
| Agios Antonios | 1 | 0 (a small one on the tower) | 0 | walls 8 m, tower about 21 m, estimated | 1,005 | 88 | The cross wing at the west end is drawn as part of the aisle. The porch is not drawn. |
| Ömeriye Mosque (big) | 1 | 0 | 0 | walls 10.4 m, minaret 31 m, estimated | 1,367 | 130 | Windows were not counted. The Gothic doorway in the west is plain. |
| Taht-el-Kale Mosque | 1 | 0 | 3 in front, 2 at the sides | hall 5.8 m, minaret 14.5 m, estimated | 472 | 61 | That the porch looks north is read from the shadow on the satellite picture. |
| Bayraktar Mosque | 1 | 1 (the tomb) | 3 (porch) | hall 6 m, minaret 19 m, estimated. Lifted 7 m: see below | 561 | 61 | It stands on a foot of 7 m that the real one does not have. |
| Araplar Mosque (extra) | 1 | 1 | 0 | walls 5.6 m, minaret 12 m, estimated | 448 | 62 | The dome is drawn wider than it is. The corner of the minaret (north-west is drawn) is not sure. |
| Ömeriye Hamam (extra) | 1 | 3 (1 large, 2 small) | 0 | walls 5.2 m, top 11 m, estimated | 381 | 55 | More small domes and the walls of the yard are left out. |
| Agios Savvas (extra) | 1 | 0 | 5 (arcade, south) | walls 7.4 m, belfry about 16 m, estimated | 985 | 80 | Wikipedia says two aisles; one aisle under one roof is drawn, and the small gables across the roof are left out. |

All small ones are under 1,500 triangles and 100 KB. The two big ones are under 6,000 triangles and 400 KB; their picture of the surface is 640 pixels wide, that
of the others 512.

### Bayraktar Mosque stands on the wall
The mosque stands on the Constanza bastion. The map draws the wall of Nicosia as a band 7 m high, and the mosque's outline lies in that band. On the first picture
of the real map only its roof looked out of the wall. The model is now lifted by those 7 m and stands on a foot of earth. Its card says so. Its top is therefore
at 26 m on the map, though the building itself is drawn 19 m high.

## What was looked at
- Each model twice in Blender, from two sides, next to photos from Wikimedia Commons.
- Each on the real map (`tests/cyprus-3d/look.js`) in groups of neighbours, from two sides by day and once at night. Place, direction and ground were right for
  all but Bayraktar Mosque, which was fixed as above and looked at again.
- Saint John was looked at once more from near, because a neighbour's house hides it from the north: the model stands alone in its outline, the tower at the
  south-east corner and the porch in the west.
- Five of the 27 pictures failed the first time (the page did not load within 30 seconds) and were taken again.
- A model is small in these pictures. Faults of a metre or two in the place of a porch or a tower would not show in them.

## A fault of the page that the sixteen brought out
With the sixteen, 25 models come at Selimiye where 9 came before. The page looked for Mapbox's plain building under a model only when the map rested or a move
ended. While handfuls of models keep coming the map does not rest, and the list of models may arrive after the move has ended, when the new tiles are not there
yet. Then a model stood inside its plain building until the map rested: in two of nine measured runs on a busy computer for 10.3 and 16.7 seconds after the move
began, and in the second of them 13.2 seconds after the test `landmarks: Mapbox's building under a model stays out ...` began to wait, which waits 8. The test
was right. `3d/models.js` now looks under a model that stands as soon as the tiles are there: 4.7 to 5.8 seconds after the move began in nine of nine runs, of
which 4 are the page's own pause between two changes of the houses. A new test (`a model that stands is looked under without waiting for the map to rest`)
lets the tiles come only when the first model stands and never at the moment when the map rests; it fails on the page as it was. Its first form held one
model back and counted on the map not resting meanwhile: that failed once in a full run, so it was written again without a clock in it.

The whole suite (`bash tests/cyprus-3d/run.sh`) ran three times on 31 December: 140 of 140 before this fault was known; then 140 of 141, where the first form
of the new test failed; then 140 of 141 with the new test passing, where `cars: many on busy roads ...` failed once at "the row counts them". That test reads
the number of cars in two steps, was not touched, and passed three of three times alone afterwards. With two runs of the landmark tests at the same time (four
browsers) `a landmark with a model ...` failed once at "without the models the pin stands on the ground", a wait of 8 seconds for a picture; in the
task's check, run alone, it passed four of four times after the fix.

## Names and places I am not sure of
- **Kasteliotissa**: the Turkish name "Kastelyotissa" is a transliteration of mine. Wikidata (Q79247546) has no Turkish label.
- **Axiothea Mansion**, **Agios Kassianos**, **Agios Savvas**, **Araplar Mosque**, **Cathedral of Apostle Barnabas**: no Wikidata item was found, so the Greek and
  Turkish names are those of the task list. "Aksiotea Konağı", "Aziz Kasyanos Kilisesi", "Aziz Savvas Kilisesi" and "Aziz Barnabas Katedrali" were not found on a
  sign or on a page of the place.
- **Panagia Chrysaliniotissa**: the Greek and the Turkish name were changed to the labels on Wikidata (Q12882686): "Παναγία η Χρυσαλινιώτισσα" and "Panayia
  Hrisaliniotissa Kilisesi".
- **Paphos Gate**: Wikidata's Greek label is "Πύλη της Πάφου"; the list's "Πύλη Πάφου" was kept. The English Wikipedia page describes the gate's place wrongly;
  the text of the pin does not repeat that. The model stands on OpenStreetMap's outline (way 1086932111).
- **Bayraktar Mosque**: Wikipedia words the direction of the building differently from what the outline and the satellite picture show. The outline was followed.
- **Araplar Mosque**: the pin's source is a booklet of the Deputy Ministry of Tourism, which writes "Arablar". The spelling of the list was kept.
- **Agios Savvas**: the city guide on the government's publications site gives 1851; Wikipedia gives 1850 and 1851 and two aisles. The pin and the model's card
  both follow the city guide: `places.py` allows a landmark without a Wikidata item only when its source is no Wikipedia page, and the page test asks for one
  source for the pin and the model.

## The three that the owner should look at first
1. **Bayraktar Mosque**: the lift onto the wall is a decision. The other way is to cut the wall open around it.
2. **Paphos Gate**: it is plain, and it sits under the map's own building. The gap in the wall of the map is at its place.
3. **Axiothea Mansion**: the side towards the yard is drawn without a photo.
