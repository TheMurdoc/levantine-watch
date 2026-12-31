# Task L7: landmarks in 3D: Salamis, Kourion, Soloi, Paphos

All sixteen of the list stand: each has a model, a pin, a text and three names. Thirteen models are new. `kourion-theatre`, `paphos-lighthouse` and
`agia-kyriaki` had their model from M6 and stay as they were; they got their pin and text here. The three extras (`salamis-campanopetra`,
`salamis-epiphanios`, `paphos-odeon`) are built too, each with a pin and a text. The platform of the temple of Zeus stands in the file of `salamis-agora`
(its outline is `salamis-agora-2` in `outlines.txt`). The pin of `tombs-of-the-kings` moved from the middle of the site to Tomb 3, 76 m away, and its text says that the tomb is drawn raised.

**No height was measured.** Every height in the models is an estimate from photos and from shadows seen from above, against the widths in
OpenStreetMap, and each card on the map says so under "Estimated". Three measures come from a written source and are named in the table.

## How they were made

- Looked first: the place from above with its outline laid over it, and the photos of the articles on Salamis, Kourion, Soloi, Saranta Kolones, the
  Tombs of the Kings and the archaeological park of Paphos in the English, German and Turkish Wikipedia (by eye only, none copied). The search of
  Wikimedia Commons by name of a building answered "too busy", so for three buildings no photo that surely shows them was seen: the stadium and
  amphitheatre of Salamis, the basilica of Saint Epiphanios, and the agora of Salamis apart from the platform of its temple. The counts stand in a
  comment above each function in `tools/landmarks/build.py`, section "task L7".
- Ruins are built as they stand. Nothing is built up again: columns that fell are stumps or are left out, walls end unevenly, stages are a low foot.
- One stone for each city: `start(name, stone='salamis')` (also `kourion`, `soli`, `paphos`) draws the shade and the stains of the stone from the name of
  the city and not from the name of the building. The texts of one city lead to the next building.
- Theatres: every third row of seats is drawn and the skin shows the others. The theatre of Soloi lies in a slope that the ground of the map hardly
  shows: on the map its back stood up as a bare wall of 8 m. A bank of earth is now drawn behind the outer wall (`bank='earth'`), and the card says so.
- New for others in `tools/landmarks/kinds.py`: `theatre()` (a half bowl with stairways, a walk, a rim, a stage foot, `z=` for a slope, `rough=` for
  upper rows that lost their seats, `bank=` for a hill), `shelter()` (a roof on posts over an excavation, on any outline), `pillars()` (a row of columns
  of which a share stands, a share is a stump and a share is gone), `footings()` (the low lines of walls that are left), `steps()` (a flight of steps),
  and `stone=` in `start()`. `tests/cyprus-3d/kinds-test.py` builds a theatre and a shelter and both pass. In `shapes.py` four surfaces are new:
  `roofing`, `rust`, `rock`, `mosaic`. Surfaces that came later draw their numbers from their own generator, so no older building changed.
- Looked at on the real map with `tests/cyprus-3d/looks.js`: two views of each by day (29 pictures), one of each by night at the view of its pin.
- The temple of Zeus was first a second file of the agora. The page test wants a landmark in pieces to have at least two pieces, so it went into the
  file of the agora: the ground between them is level.

## The models

Limits: **big** is 6,000 triangles and 400 KB; all others 1,500 triangles and 100 KB. All were baked with `BAKE=512`. Heights are those of the file.
None of these buildings has a floor above the ground or a dome.

| id | Floors, domes, arches as counted | Height | Source of the height | Triangles | KB |
|---|---|---|---|---|---|
| `salamis-gymnasium` (big) | 0 floors, 0 domes. Columns that stand, by their shadows: about 17 west, 10 north, 12 south, 8 taller ones east. Round arches in the walls of the baths were seen on photos but not counted; those in the model are placed by eye | 8.5 m (walls of the baths 6 to 8.6 m, columns 4.8 and 7.4 m) | estimate | 4,762 | 180 |
| `salamis-theatre` (big) | 0 arches. 18 rows laid again (Wikipedia): 4 steps drawn, 3 more for the rubble above | 9.8 m | estimate | 1,387 | 86 |
| `salamis-amphitheatre` | nothing counted: two banks, 3 steps of seats | 2.1 m | estimate | 130 | 23 |
| `salamis-agora` (big), with the temple of Zeus | 0 arches. Stumps of columns not counted: one place in two is left empty | 3.4 m: stumps up to 2.4 m; the platform of the temple 2.4 m, 3.4 m with a stump on it | estimate. The platform is 28 by 22 m after Visit North Cyprus; from above it looks about 22 by 16 m | 1,035 | 67 |
| `kourion-eustolios` | 1 roof in two bands; no walls | 7.5 m in the middle, 5.2 m at the edge | estimate | 526 | 62 |
| `kourion-basilica` | 0 floors; 2 columns stand, two rows of feet | 4.2 m | estimate | 448 | 58 |
| `kourion-agora` (big) | 0 arches; a row of 14 places for columns and a row of 6 | 4.4 m | estimate | 796 | 76 |
| `kourion-stadium` (big) | 7 rows of seats on one stretch (Department of Antiquities: seven rows) | 2.9 m | estimate | 286 | 43 |
| `apollo-hylates-temple` | 4 columns in the front, 2 of them stand with their beam and a corner of the gable; 8 steps | 9.2 m | estimate | 326 | 57 |
| `soli-theatre` (big) | 17 rows up to the walk: 6 steps drawn | 9.4 m | estimate | 1,275 | 78 |
| `soli-basilica` | 1 roof; under it 12 feet of columns in two rows (Lefke Municipality: twelve) | 8.2 m in the middle, 6 m at the edge | estimate | 808 | 65 |
| `tombs-of-the-kings` (big) | Tomb 3: 3 Doric columns on each side between corner piers, 12 in all | 3.4 m of rock above the floor of the yard; columns 2.6 m | estimate | 764 | 53 |
| `saranta-kolones` (big) | 0 floors; 2 round arches stand; 4 corner towers and a horseshoe gate tower inside, round corner towers outside | 6.8 m at the higher arch | estimate. The yard of 35 by 35 m and the wall of 3 m are from Wikipedia | 1,860 | 98 |
| `salamis-campanopetra` (extra) | 3 apses; column feet in rows, a few columns stand | 4.2 m | estimate | 900 | 58 |
| `salamis-epiphanios` (extra) | 1 apse; 4 rows of broken columns | 3.1 m | estimate | 794 | 63 |
| `paphos-odeon` (extra) | 12 rows laid again: 4 steps drawn | 5.8 m | estimate | 965 | 69 |

## What is estimated, and the worst difference that is left

| id | Estimated | Worst difference left |
|---|---|---|
| `salamis-gymnasium` | All heights; the yard (drawn 48 by 35 m from above; the source gives 50 by 38 m); the place of every hall; which columns are stumps | The columns are plain white shafts: the real ones are cream marble on bases with carved heads. The pools, the statues and the niches with mosaics are left out |
| `salamis-theatre` | Height, how far up the seats were laid again, the stairways, the foot of the stage | The rubble above the laid rows is three even steps; the real one is an uneven slope |
| `salamis-amphitheatre` | Nearly all of it | It is a guess from a picture from above: two banks and three steps of stone. The source speaks of eight rows on the north side |
| `salamis-agora` | Number, place and height of the stumps; the steps of the temple from one photo | One column still stands (Visit North Cyprus: "only one of these columns" survived). I did not find it from above and it is not drawn |
| `kourion-eustolios` | Height and slope of the roof, the posts; what lies under the roof only stands for what is there | The real roof has a strip of glass along the middle and red-brown frames that curve; here it is two flat slopes |
| `kourion-basilica` | All heights; which columns stand | The baptistery and the yards north-west of it are not in the model |
| `kourion-agora` | Everything: OpenStreetMap has a point only | The Department of Antiquities says the bath and the nymphaeum lie on the north-west side. The block of rooms in the model was placed by eye and may stand on the wrong side of the square |
| `kourion-stadium` | Height of the ring; where the seven rebuilt rows stand along it | The place of the rebuilt stretch is a guess; the two gaps in the long sides are left out |
| `apollo-hylates-temple` | All heights, the eight steps, how much of the walls stands | The heads of the columns are plain discs; the real ones are carved, and the blocks of the wall are larger than drawn |
| `soli-theatre` | All heights, the orchestra, the stairways; the bank of earth | The model follows the outline of OpenStreetMap, but from above the theatre seems to lie about 12 m north of it |
| `soli-basilica` | Height of the roof and its posts; what lies under it only stands for what is there | The mosaics are one plain surface: no swan, no patterns |
| `tombs-of-the-kings` | Everything but the place: the tomb lies under the ground and is drawn raised by 3.4 m | It reads as a block of rock with a hole. The real one is a hole in flat rock. The steps down are left out |
| `saranta-kolones` | All heights; the place of the two arches and of the piers | The ditch is not drawn (the ground of the map has no holes); the towers of the outer wall are plain squares and rounds |
| `salamis-campanopetra` | All heights; cross walls, apses and columns placed from above | One photo only was seen |
| `salamis-epiphanios` | All heights; rows of columns, apse | Four rows of columns are drawn; the source speaks of three aisles on each side of the nave, which would be six. No photo was seen |
| `paphos-odeon` | Height, orchestra, stairways, foot of the stage | From behind the hill of the map covers part of the bowl |

## Sources of the texts

Every fact in a text is on the page in its `source`. Where a building has no page of its own on Wikipedia, the source is not Wikipedia.

- Kourion (House of Eustolios, basilica, agora, stadium, sanctuary of Apollo Hylates): Department of Antiquities,
  https://www.culture.gov.cy/dmculture/da/da.nsf/All/CB2E60AEDED0A248C225719B0038B505
- Odeon of Paphos: Department of Antiquities, https://www.culture.gov.cy/dmculture/DA/DA.NSF/All/59FFC9310818070EC225719B003A2EB8?OpenDocument
- Soloi (theatre, basilica): Lefke Municipality, https://lefkebelediyesi.com/en/gezilecek-yerler/soli-antik-kenti/
- Salamis gymnasium, theatre, agora and temple of Zeus: ToposText, which carries the entry of the Princeton Encyclopedia of Classical Sites,
  https://topostext.org/place/352339PSal
- Kampanopetra and Saint Epiphanios: Visit North Cyprus, https://www.visitncy.com/discover/salamis-ruins/
- Stadium and amphitheatre of Salamis: https://deadseaquake.info/EarthquakeCatalogOfTheDeadSea/Sites/Archaeo/Salamis.html
- Saranta Kolones, Paphos Lighthouse, Agia Kyriaki, Tombs of the Kings: their own pages on the English Wikipedia.
- Theatre of Kourion: the page on Kourion of the English Wikipedia, https://en.wikipedia.org/wiki/Kourion. The page test wants the pin to name the
  same source as the model, and the model of M6 names this page; so the text is written from it and not from the Department of Antiquities.

**Two of these are not of the kinds the task names** (museum, Department of Antiquities, Evkaf, municipality, UNESCO, Technical Committee):
ToposText is a library of ancient texts and encyclopedia entries, and deadseaquake.info is a catalogue of earthquake research. I found no page of
the preferred kinds that describes the single buildings of Salamis. Visit North Cyprus is a tourism site. The owner may want to replace them.

## Names and places I am not sure of

- **What Wikidata has.** Checked on 31 December 2026: Saranta Kolones has "Σαράντα Κολώνες" and "Saranta Kolones Kalesi", the Tombs of the Kings
  "Τάφοι των Βασιλέων" and "Kral Mezarları (Baf)": the map uses these (without "(Baf)"). For the odeon Wikidata has the Turkish "Paphos Odeonu" and for
  the theatre of Kourion "Roma Tiyatrosu, Kourion"; the map says "Baf Odeonu" and "Kourion Tiyatrosu", in line with the names M6 gave. The stadium of
  Kourion, the temple of Apollo Hylates, the basilica of Kampanopetra (there "Basilica of Campanopetra") and the lighthouse have an English label only.
  The gymnasium, theatre, agora and Saint Epiphanios of Salamis, the House of Eustolios, the basilica and agora of Kourion and both buildings of Soloi
  have no entry of their own that I found.
- **All other Greek and Turkish names are formed by rule** from the name of the place and the word for the building, and were not seen on a sign:
  "Γυμνάσιο Σαλαμίνας" / "Salamis Gymnasionu", "Θέατρο Σαλαμίνας" / "Salamis Tiyatrosu", "Αγορά Σαλαμίνας" / "Salamis Agorası", "Οικία Ευστολίου" /
  "Eustolios Evi", "Βασιλική Κουρίου" / "Kourion Bazilikası", "Αγορά Κουρίου" / "Kourion Agorası", "Στάδιο Κουρίου" / "Kourion Stadyumu",
  "Ναός του Απόλλωνα Υλάτη" / "Apollon Hylates Tapınağı", "Θέατρο Σόλων" / "Soli Tiyatrosu", "Βασιλική Σόλων" / "Soli Bazilikası",
  "Βασιλική Καμπανόπετρας" / "Kampanopetra Bazilikası", "Βασιλική Αγίου Επιφανίου" / "Aziz Epiphanios Bazilikası", "Ωδείο Πάφου".
  A speaker of each language should read them.
- **`salamis-gymnasium`:** its outline in OpenStreetMap carries the Wikidata number of the whole city (Q767089). The pin therefore has no `wikidata`.
- **`salamis-amphitheatre`:** the outline in OpenStreetMap is one long shape named as an amphitheatre. The source describes a stadium beside the
  gymnasium and an amphitheatre. The pin is named "Stadium and Amphitheatre of Salamis", as in the task.
- **`kourion-agora`:** a point only in OpenStreetMap; the model covers about 60 by 65 m round it, placed by eye.
- **`soli-theatre`:** about 12 m between the outline and what is seen from above (see the table).
- **`paphos-odeon`:** the coordinate on Wikidata lies about 590 m from the outline in OpenStreetMap. The model follows OpenStreetMap.
- **`tombs-of-the-kings`:** the pin is now on Tomb 3 (OpenStreetMap node 564687139), no longer in the middle of the site; it keeps the Wikidata number
  of the whole site (Q1796353).

## The three the owner should look at first

1. **`tombs-of-the-kings`:** a block of rock 3.4 m high stands where the real ground is flat. It was asked for, and the card says so, but it is the
   strangest sight of the round. Is the height right, or should the block be lower and wider?
2. **`kourion-agora`:** the only one without an outline. If the block of rooms stands on the wrong side, it should be turned or taken out.
3. **`soli-theatre`:** the bank of earth is drawn for the eye, and the model may stand 12 m too far south.
