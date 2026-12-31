# Task L2: landmarks of old Nicosia, the north side

All sixteen of the list stand as models, and all sixteen have a pin, a text and three names. Two were there from task L0 (`haydarpasa-mosque`, `iplik-pazari-mosque`)
and were left as they are. Kyrenia Gate had a pin and got its model. Thirteen are new in both files.

Every model was built from its outline in OpenStreetMap by `tools/landmarks/build.py`. What was counted on photos and on the satellite picture stands in a
comment above each function. No photo, no model and no text was copied.

**No height was measured, and none was found in a source.** Every height in this task is an estimate from photos, and each card on the map says so under
"estimated". Widths and lengths are those of the outlines in OpenStreetMap, except for Aziziye Tekke, which has no outline (see below).

## The models

Floors, domes and arches are what was counted on photos (Wikimedia Commons) and on the satellite picture. "Arches" are the open arches of porches and gates; windows
are not in this number. The two from L0 are in the table for the sake of the list; their numbers are those of `landmarks-L0-report.md`.

| Landmark | Floors | Domes | Arches | Height (all estimated) | Triangles | KB | Worst difference that is left |
|---|---|---|---|---|---|---|---|
| Kyrenia Gate | 2 (the passage, a room above it) | 1 | 1 on each face | passage 4.3 m, room 9.6 m, dome 11 m | 278 | 53 | The inscriptions and the carved stones are a plain pale tablet. The lower part is drawn as one block with two sloping shoulders; its real steps are finer. |
| Arabahmet Mosque | 1 | 8 (1 large, 4 at the corners, 3 over the porch) | 3 in front, 1 at each end | hall 7.6 m, minaret 25 m | 950 | 84 | The drum of the large dome is drawn lower than it is, and the half domes that lean against it are left out. |
| Turunçlu Mosque | 1 | 0 | 6 (north) and 4 (west), as Wikipedia counts them; a photo shows four or more | hall 6.4 m, minaret 22 m | 776 | 74 | The two porches stand outside the outline, 3.3 m deep: whether the outline is the hall alone was read from the satellite picture and is not sure. |
| Haydar Pasha Mosque (big, from L0) | 1 | 0 | 0 | walls 13.6 m, minaret 27.5 m | 697 | 81 | see `landmarks-L0-report.md` |
| Laleli Mosque | 1 | 0 | 3 (porch, north) | hall 5 m, minaret 17 m | 436 | 57 | The fountain outside its door and the garden wall with its gate are not drawn. The house that touches it in the north-east (way/1596738316) is not drawn either: see below. |
| Sarayönü Mosque | 1, with two rows of windows | 0 | 5 (front, north-north-west) | hall 8.4 m, minaret 21 m | 667 | 68 | The arches are drawn pointed, not as horseshoes, and the carved stone of the front is plain. The cap of the minaret was not seen on any photo. |
| Akkavuk Mosque | 1 | 0 | 3 | walls 5.6 m, ridge 8 m | 245 | 52 | **No photo was found.** It is the kind of building its Wikipedia page describes, on its outline, under the roof of tiles that the satellite picture shows. The glass in the arches is not drawn. |
| İplik Pazarı Mosque (from L0) | 1 | 0 | 3 | hall 6.2 m, minaret 19.5 m | 456 | 61 | see `landmarks-L0-report.md` |
| Yeni Cami | 1 | 0 | 6 drawn (four show on one photo, more on another) | hall 6.4 m, minaret 25 m | 509 | 64 | The porch is drawn along the north side only. Its Turkish page calls it L-shaped, and the English page of the quarter says that it runs on along one side. The fountain and the four tombs in the yard are not drawn. |
| Ruin of the old Yeni Cami | none left | 0 | 0 | tower 12.6 m, walls up to 9 m | 182 | 50 | Only one photo was found. Which of the two walls is the longer one, and where they are broken, is a guess. |
| Dükkânlar Önü Mosque | 1, with two rows of windows | 0 | 1 (the wide arch of the front) | hall 6.3 m, minaret 17.5 m | 377 | 57 | Only one photo of the rebuilt mosque was found (2024). The front is drawn across more than half of the north-west side; how wide it really is against the hall was not seen. |
| Mevlevi Tekke (big) | 1 | 6 (in a row over the tombs) | 1 (the gate) | tombs 4.4 m, hall 5.4 m to the eaves, 8.2 m to the ridge | 693 | 95 | The low rooms east of the hall, the trees and the east side of the yard are left out. The door of the hall was not seen: one is drawn towards the yard. |
| Aziziye Tekke | 1 | 1 (the tomb) | 0 | room 5.2 m, tomb 4.5 m, dome 6.8 m | 153 | 36 | **Its size is an estimate**, not an outline: see below. The yard with its fountain and the hall before it are not drawn. |
| Agios Loukas | 1 | 0 | 0 | walls 6 m, belfry about 13.6 m | 907 | 74 | It is drawn with one aisle; it has two. The belfry is thicker than the slim one on the photo. The apse was not seen and is assumed. |
| Our Lady of Tyre (Armenian church) | 1 | 0 | 3 (porch, north) | walls 9.4 m, belfry about 17 m | 1,180 | 94 | **The place of the belfry is not sure**: the photos show it over the roofs, not its foot. It is drawn at the south-west corner of the nave. The buildings of the monastery are not drawn. |
| Bedesten (big) | 1 | 1 | 3 (south wall, west part) and three doorways in the north wall | north church 11.4 m, nave 13 m with its roof, dome 16.8 m | 612 | 91 | The carving of the north front, the gargoyles and the tracery are not drawn: the great doorway is a plain pointed arch under a gable. How the outline is shared between the two churches is read from the satellite picture. |

All small ones are under 1,500 triangles and 100 KB. The big ones are far under 6,000 triangles and 400 KB, and under the 200 KB that the skill asks for inside the
walls. The picture of the surface is 512 pixels wide, that of Mevlevi Tekke and the Bedesten 640.

The fourteen new files are 0.97 MB together. All model files of the map are 7.9 MB now.

## How each was looked at

- **From above:** `tests/cyprus-3d/above.js` (new) takes the satellite look of the page straight from above with nothing of ours on it. Seventeen pictures, looked at and thrown away.
- **Photos:** 82 thumbnails from Wikimedia Commons, on sheets beside the pictures from Blender, looked at and thrown away. None is in the repository.
- **In Blender:** two pictures of each, from two sides (`build.py name --pictures folder`).
- **On the real map:** `tests/cyprus-3d/looks.js` (new) takes many views in one go. Each of the fourteen new models from two opposite sides by day, and from one side at night
  (the night pictures: see "What could not be checked").

What the looks changed:

| Landmark | What was wrong | What was done |
|---|---|---|
| Kyrenia Gate | the dome was as wide as the room | made smaller, as on the photos |
| Turunçlu Mosque | one porch of five arches | six arches in the north and a second porch of four in the west, as its page says and the satellite picture shows |
| Sarayönü Mosque | **the outline of the list is not the mosque** | see below |
| Sarayönü Mosque | on the map a plain house of four floors stood right before the porch | it is the yard, which OpenStreetMap maps as the mosque; it is taken out with the model (`HIDE`) |
| Ruin of the old Yeni Cami | the tower stood in the north-west of the outline, where the satellite picture seems to show it | moved to the south-west: tall things lean to the north on that picture (the roof of the Bedesten lies about 5 m north of its outline), and the page of the municipality says that the minaret and the south-west corner were left |
| Mevlevi Tekke | a wall ran round the whole plot, through a newer house that stands across its eastern edge | only the walls towards the street are drawn |
| Yeni Cami, Aziziye Tekke | two tests of the page failed at first: the pin and the card of Yeni Cami named two different pages, and the card of Aziziye Tekke gave no size with its source | answered in `INFO`: one page for both, and the estimated size with the words "not measured". No test was changed |

## Names and places that are not sure

1. **Sarayönü Mosque stands on another outline than the list says.** way/399320051 (13 by 9 m, seven corners, named "Sarayönü Camii" in OpenStreetMap) is, on the
   satellite picture, a yard with trees. The building with the roof of tiles and the flat porch is the one that touches it in the south-east: way/400056651
   (17 by 15 m, no name). The photos of the inside show a hall with three wide arches across it, which does not fit into 13 by 9 m. So the model and the pin
   stand on way/400056651, 15 m from the middle of the first; Wikidata's place (Q20949715) is 4 m from it. `wanted.json` still names the first. The old block is kept in `outlines.txt` as `sarayonu-yard`.
2. **Aziziye Tekke has no outline.** The pin and the model stand on the point that OpenStreetMap calls "Mescit" (node/12625670965). From above, a small room and,
   east of it, a dome are seen there; the Turkish Wikipedia describes the same order (yard, prayer room, tomb, from west to east). Sizes and direction are estimates
   (`GROUND` and `AZIZIYE` in `build.py`), and the card says so. Wikidata puts the tekke (Q6035460) 38 m east of the point and the tomb (Q138647930) about 17 m south
   of it; neither place shows such a roof from above. The map draws no house for the market at this place, so nothing stands inside the model.
3. **The church of the old Yeni Cami.** The owner knows it as "Eleusis church". The page of the Turkish municipality of Nicosia and the Turkish Wikipedia say that there
   are signs that it was dedicated to "Eleusa (Merhametli Meryem Ana)", the Virgin Eleousa. The text says "Virgin Eleousa". The English Wikipedia names no dedication.
4. **The tower in OpenStreetMap** (node/12493112697 at 35.17865, 33.36616) is the minaret of the present Yeni Cami, at its north-west corner, not the stair tower of the
   ruin, which stands 25 m further north-west inside way/1120787818.
5. **"Kuruçeşme Yeni Cami".** The source of the text says that Kuruçeşme Street runs along the other side of the mosque. That some maps call the mosque by that name
   is from the task, not from the page: it is the one statement in the texts of this task that its source does not carry.
6. **Laleli Mosque, the house in the north-east** (way/1596738316, 8 by 8 m). From above it has a roof of tiles of its own. Wikipedia says that the school beside the
   mosque has left no trace, and names nothing else there. It is not drawn. The minaret is "at the north-eastern side": it may stand between the two.
7. **Dükkânlar Önü Mosque.** OpenStreetMap still calls the building "Arabahmet Kültür Evi". Wikidata (Q19894838) is 6 m from its middle, the outline has the round
   foot of a minaret at its western corner, and a photo of 2024 shows the rebuilt mosque. The year 2017 and the two bodies are from the Turkish Wikipedia; the English page stops at 2011.
8. **Akkavuk Mosque:** the English Wikipedia says built in 1902, the Turkish one says finished on 26 August 1904. The text follows its source, the English page.
9. **Greek names.** The list writes "Τέμενος …", as the map does for every mosque so far, and that was kept. Wikidata has "Τζαμί της Αραμπαχμέτ", "Τζαμί Σαραγιονού",
   "Τζαμί Ακκαβούκ", "Τζαμί Λάλελι" and "Μπεζεστένι (Λευκωσία)". It has no Greek label for Turunçlu Mosque, Yeni Cami, Dükkânlar Önü Mosque, the Mevlevi Tekke,
   Aziziye Tekke and Agios Loukas: for these the Greek name is the list's, and nobody has checked it on a sign.
10. **Turkish names.** Wikidata has "Lefkoşa Mevlevihanesi" (list: Mevlevi Tekkesi Müzesi), "Ermeni Kilisesi (Lefkoşa)" (list: Ermeni Kilisesi (Tire Meryem Ana)),
    "Ayluka Kilisesi" (list: Ayluka (Aziz Luka) Kilisesi) and "Turunçlu Camii" (list: Turunçlu Fethiye Camii; the English Wikipedia gives both). The list's names were kept.
11. **Kyrenia Gate** has "Πύλη της Κερύνειας" on its pin (Wikidata, from task M3) and "Πύλη Κερύνειας" on the model's card (the list). The pin was not touched.

## Words
The sources say "North Nicosia, Northern Cyprus", "Green Line", "Kıbrıs Harekâtı" and "Turkish invasion". The texts say "the northern part of the walled city",
"UN buffer zone", and "damaged in 1974". Aziziye Tekke and Dükkânlar Önü Mosque lie at the buffer zone, and their texts say so in those words.

## What could not be checked
- **A phone**, and a computer with a graphics chip: all pictures are from the test browser, which draws in software.
- **Every height.**
- **The inside of the yards** of Mevlevi Tekke, Laleli Mosque and the Armenian monastery: the satellite picture shows trees there.
- **The night from the second side.** By day every new model was looked at from two opposite sides on the real map, at night from one. On those fourteen night pictures
  each model stands, no dark block is inside one, and windows are lit.
- **A second photo** of Akkavuk Mosque (none found), of the ruin of the old Yeni Cami, of the rebuilt Dükkânlar Önü Mosque and of Agios Loukas (one each).

## Checks
| Command | What it printed |
|---|---|
| `bash tests/cyprus-3d/run.sh` | `11 of 11 kinds passed`, then `140 of 141 passed`: one test failed, see below. Run again by itself after the fix: `1 of 1 passed`. The collector's test, which that run did not reach: `test_cyprus3d: ok` |
| `node --check` for every script in `3d/` | nothing, as it should |
| `node tests/cyprus-3d/test.js landmark` | `22 of 22 passed` |
| `python3 tools/landmarks/places.py --offline` | `74 landmarks, 3 tours, 0 stops that are not landmarks, 48 landmarks with a model` |
| `python3 tools/landmarks/places.py` (asks OpenStreetMap and Wikidata) | no error. Every pin of this task is within 25 m of the middle of its object; Wikidata is 4 to 38 m away (38 m: Aziziye Tekke) |
| `python3 tools/landmarks/owner.py L2` | `L2: 16 of 16 stand`, `nothing is missing` |

The whole suite was not run a second time in one go after the fix.

**One test was changed, and not weakened.** "search: … a town comes before a ship of the same name" asks the search for "kyrenia" and expected exactly two lines: the
weather of the town and Kyrenia Castle, the only real model with that word. Kyrenia Gate is a model now, so the search rightly gives three lines. The expected list
has the gate in it now; the town must still come first, and the list must still match exactly.

`kinds.py` got new measures for the mosque (`dome`, `corner_domes`, `depth`, `arch`, `outside`, `porch_roof`, `upper`, `windows`) and a roof of tiles for the Gothic
church. Each has a default that leaves the buildings of L0 and L1 as they are; none of those files was built again.

## The three that the owner should look at first
1. **Sarayönü Mosque**: is the building with the tiled roof (way/400056651) the mosque, and the small outline north-west of it its yard? If not, model and pin must move 15 m, and the yard must come back.
2. **Aziziye Tekke**: does the small room with the dome beside it stand where the point is, and is it about as large as drawn?
3. **Our Lady of Tyre**: at which corner does the belfry stand? And for the **ruin of the old Yeni Cami**: do the tower and the two walls stand the right way round?
