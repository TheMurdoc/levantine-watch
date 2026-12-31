# Landmarks in 3D, task L9: what else the Franks left

Built on 31 December 2026. Six landmarks of the owner's list stand on the map as models, each with a pin and a text. The extra, `koprulu-manor`, was not built: see "The extra".
All outlines are from OpenStreetMap (`tools/landmarks/outlines.txt`, ODbL). Nothing was taken from Mapbox, from a photo or from somebody's 3D model: photos were looked at and counted on, by eye.

## What stands

| `id` | Floors, domes, arches as counted | Height, and where it is from | What is estimated | Triangles, KB | Worst difference that is left |
|---|---|---|---|---|---|
| `pyrga-royal-chapel` | 1 floor, no dome, no arch outside. Three doors (west, north, south), one window over the west door, three in the east wall, a small belfry on the south eaves. Eight photos, and Enlart's plan | 6.3 m (walls 4.6 m, ridge 6.1 m): estimate from photos, against the doors | all heights; size and place of doors, windows and belfry | 221, 48 KB | The walls are of rough dark field stones with pale corners. The model has the pale corners and, after the second look, small stones of many shades, but they still lie in even courses |
| `kouklia-manor` **big** | 1 floor, 2 in the east wing and the gate tower, 3 rows of windows in the block at the south end of the east wing. No dome. Eight pointed arches in the south wing (five show on the photos). Fourteen photos | 10.9 m: estimate. Only the Gothic hall inside has a source: 5.7 m high, 27.3 by 6.8 m (Visit Cyprus) | all heights outside; place and size of the gate tower, read from above; the number of arches; windows and doors | 719, 207 KB | The east side really stands on a slope and is a storey higher towards the valley than towards the yard. The model stands on level ground |
| `potamia-manor` **big** | West part 1 floor, east part 2 floors in the one building that kept its height. No dome. Arches: those of the walks, as the kind draws them (16 round the garden, 7 along the south building). Five photos, and the paper of Illampas and others (2021) | 10.9 m: estimate from photos. The paper says the east part is "mainly one storey high" and that one vaulted room kept its original height | the whole east part (see "Places"); all heights; arches all round the garden, where the paper names one open walk and a portico | 1,119, 90 KB | The medieval part is drawn as two blocks only. More walls lie in ruins east of them, and sheet roofs stand south of them: both are left out |
| `agia-aikaterini-potamia` | none: the feet of walls | 2.6 m at the highest corner: estimate | everything except the outline: no photo was found | 370, 65 KB | Nobody has seen it. From above only lines of walls and heaps of stone show under trees |
| `stazousa-abbey` | 1 floor, no dome over the nave, a half dome over the apse. Nave of two bays, a lower narthex in the west, a low apse in the east; three buttresses a side; two doors. Eleven photos, and Jeffery (1918) after Enlart | 10.6 m (nave 9.2 m, narthex 7.3 m, apse 4.7 m): estimate from photos, against the doors | all heights; how long the narthex is; windows and buttresses | 379, 59 KB | The tops of the walls are uneven on the photos, with the round backs of the vaults showing. The model has straight wall tops and two low slopes |
| `paphos-medieval-baths` | 1 floor, four domes (two large, one smaller, one small), no arch outside. A door and five small round-headed openings in the north wall, a door in the east wall. Twelve photos | 5.8 m (walls 4 m, domes 1.4 m more): estimate from photos, against the door | all heights; places and sizes of the domes, read from above; which part of the outline is the block that stands | 615, 64 KB | The walls are rough rubble with many repairs, the model's are even. The small glass lights in the domes are left out |

All six are under their limits (1,500 triangles and 100 KB; **big** 6,000 and 400 KB). `kouklia-manor` has a skin of 1,024 pixels, the others of 512.

Each was looked at twice in Blender (two sides) and on the real map: by day from two or three sides, and at night. On the map each stands at its place, the right way round, on the ground,
with one pin and one name, and with no second building inside it. After the first look three things were changed: the walls of the Royal Chapel got smaller stones of many shades, Stazousa got its lower narthex (Jeffery's text says so, and the photos from the
north-west agree), and the pins got the same source as the models.

## New in the tools
- `kinds.py`: `block()`, a plain building on any outline with a flat roof behind a low wall, rows of small windows and doors on chosen sides. A manor of several wings is several blocks of
  different heights; the baths are one block with domes. `looks_to()` gives the direction a wall looks to. `tests/cyprus-3d/kinds-test.py` builds a "manor" of two blocks.
- `build.py`: one function for each landmark, with what was counted in the comment above it.

## Texts and their sources
| `id` | Source of the text | Kind of source |
|---|---|---|
| `pyrga-royal-chapel` | gov.cy, cultural heritage: "Royal Chapel" of Agia Aikaterini | Department of Antiquities |
| `kouklia-manor` | culture.gov.cy: Palaipafos (Kouklia) | Department of Antiquities |
| `potamia-manor` | Illampas and others, "Documentation and structural appraisal of the Medieval Manor of Potamia", SAHC 2021 | University of Cyprus. **Not on the owner's list of kinds of source** |
| `agia-aikaterini-potamia` | George Jeffery, "A description of the historic monuments of Cyprus", Government Printing Office, Nicosia 1918, full text at archive.org | A book by the government's architect. **Not on the list** |
| `stazousa-abbey` | larnakaregion.com: Panagia Stazousa | Larnaka Tourism Board. **Not on the list** |
| `paphos-medieval-baths` | explorepafos.org: Frankish Baths | Pafos Regional Board of Tourism. **Not on the list** |

No Department of Antiquities page was found for the last four. The page of the baths uses a word for the time after 1571 that one side would not accept; the text here says "Ottoman rule".

`tools/landmarks/places.py`, asked with the internet on 31 December 2026: all six pins are at the middle of their OpenStreetMap object. Wikidata puts the Royal Chapel 2 m from it, Panagia Stazousa 6 m and the
baths 4 m; none of the three objects carries a Wikidata tag in OpenStreetMap. The two manors and Agia Aikaterini have no Wikidata item.

## Names and places I am not sure of
**Names**
- The Turkish names of five landmarks are the ones of the owner's list and were not found on Wikidata, on a sign or on a page of the place: "Kraliyet Şapeli, Pirga", "Lüzinyan Konağı, Kukla",
  "Kraliyet Konağı, Bodamya", "Panaya Stazusa Manastırı", "Azize Katerina Kilisesi, Bodamya".
- The baths: Wikidata (Q106859520) calls them "Frankish Baths" and in Turkish "Ebubekir Hamamı". The pin has "Medieval Baths (Frankish Baths), Paphos", "Φράγκικα Λουτρά, Πάφος" and
  "Ebubekir Hamamı, Baf" instead of the list's "Μεσαιωνικά Λουτρά" and "Orta Çağ Hamamı". The Turkish name rests on Wikidata alone.
- Potamia: the Greek name is "Μεσαιωνική Αγρέπαυλη, Ποταμιά", as the Department of Antiquities and the University of Cyprus call it, not the list's "Βασιλική Έπαυλη". The English name of the list stays.
  OpenStreetMap calls it the manor of Caterina Cornaro; the pin does not, because the sources do not confirm that she lived there.
- Pyrga (Q30752668) and Stazousa (Q28471807) have Wikidata items without a Greek or Turkish label.
- `tools/landmarks/wanted.json` still holds the names of the list.

**Places**
- `potamia-manor`: OpenStreetMap draws only the west part, a farm of the Ottoman time that is restored. The pin stands there. The medieval part is 20 to 45 m east of it and is not in
  OpenStreetMap: its two blocks were placed by eye from above, to about 2 m. The model's ground is the hull round both parts.
- `agia-aikaterini-potamia`: the place is OpenStreetMap's. That Jeffery's "mound of debris ... at a short distance from the chiftlik" is this ruin, 120 m west of the manor, is likely but not proven.
- `kouklia-manor`: the gate tower was placed from above. The satellite picture lies about 2 m east and 3 m north of OpenStreetMap there (measured at two corners), and that was taken off.
- `paphos-medieval-baths`: the four domes were placed from above; the satellite picture seems to lie about 1.5 m north of the outline. The source of the text names two chambers under domes
  and two under vaults; from above and on the photos three large domes show, and that is what the model has.

## The three to look at first
1. `potamia-manor`: is it right that the restored farm and the ruin east of it are one landmark, with the pin on the farm? Are the two blocks of the ruin where they stand?
2. `paphos-medieval-baths`: three large domes and a small one, against a text that says two domes and two vaults; and the names.
3. `agia-aikaterini-potamia`: drawn without a photo. Somebody who has been there can say whether more than the feet of walls stands.

## The extra: `koprulu-manor` was not built
OpenStreetMap (way/908517861) names a site of 314 by 210 m "Lusignan Mansion", ruins. Seen from above, most of it is scrub. In its north, about 90 m north of the middle of the outline
(35.1007, 33.7128), stands a walled yard of about 45 by 30 m with roofless rooms along its west and east sides, whose walls throw shadows; part of the east side has roofs and is in use.
No source was found that says these walls are Frankish, or what they are. Jeffery wrote in 1918 of Kouklia in the district of Famagusta that nothing seemed to remain of the medieval village
except the tomb slabs that pave a bridge. A model would have needed a text with facts, and a place for walls that are certain: neither is there. The owner decides (below).

## Another Frankish remain (point 9 of the task)
None was added: the time went into the six. Three that visitors can see and that are not on the map yet, for a later task: the medieval sugar mill beside Kolossi Castle, the sugar refinery
at Kouklia-Stavros, and Panagia Katholiki at Kouklia. Their outlines and photos were not looked at.

## What I could not check
- No photo of `agia-aikaterini-potamia`. No photo of the Potamia manor after its restoration from the ground: its west part was seen from above only.
- The Turkish names above.
- The heights: none of the six has a measured height outside. Every one is an estimate, and the cards say so.
- The page on a real phone and on a laptop with a graphics chip: the pictures were taken in the test browser, which draws in software.
