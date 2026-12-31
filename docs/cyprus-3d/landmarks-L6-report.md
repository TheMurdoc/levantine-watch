# Task L6: landmarks in 3D: Larnaca and Famagusta

All seventeen of the list stand: each has a model, a pin, a text and three names. `kamares`, `angeloktisti` and `larnaca-castle` had their model from M6
and stay as they were; the first two got their pin and text here. Fourteen models are new. The three extras (`agios-sozomenos-cave`, `sea-gate`,
`land-gate`) are **not built**: the time went into the seventeen.

**No height was measured.** One height comes from a source: Rigaina's Tower, 8 m (House of Representatives, "The Latins of Cyprus"). Every other height is
an estimate from photos against the widths in OpenStreetMap, and each card on the map says so under "Estimated".

## How they were made

- Looked first: photos of each from Wikimedia Commons (by eye only, none copied), and the place from above with its outline laid over it. The counts stand
  in a comment above each function in `tools/landmarks/build.py`, section "task L6".
- Widths are the outlines of OpenStreetMap in `tools/landmarks/outlines.txt`. Three places are not in OpenStreetMap and were read by eye from above: the
  Pyla Tower (its plan and its turn), the front of the Venetian Palace inside the outline of the whole site, and the chapel of Agios Symeon beside Saint
  George of the Greeks.
- Ruins are built as they stand. Nothing is built up again: walls that are gone are left as a low foot, and broken walls have an uneven upper edge.
- New for others in `tools/landmarks/kinds.py`: `broken()` (a wall of a ruin whose upper edge runs unevenly between two heights, with openings that are left
  out where the wall is too low for them) and `apse()` (a round or many-sided east end, with its half dome or open to the sky). `watchtower()` got eight
  measures with defaults that leave older towers as they are: `foot`, `every`, `cordon`, `rim`, `door_kind`, `door_size`, `slits`, `arms`.
- A landmark that OpenStreetMap does not draw says in `placed` who gave its place. Its card then shows "Place: ..." instead of the credit for an outline,
  and `tools/landmarks/places.py` prints it in its table instead of failing. Only the Pyla Tower uses it.

## The models

Limits: **big** is 6,000 triangles and 400 KB; all others 1,500 triangles and 100 KB. All were baked with `BAKE=512`. Heights are those of the file.

| id | Floors | Domes | Arches | Height | Source of the height | Triangles | KB |
|---|---|---|---|---|---|---|---|
| `pyla-tower` | 3 levels: closed basement, floor of the door, upper floor | 0 | 0 (a square door) | 12.6 m | estimate; a source says 7 m, see below | 142 | 43 |
| `rigaina-tower` | 2 levels | 0 | 0 (a flat door) | 8.2 m with what is left of the parapet | 8 m: House of Representatives, "The Latins of Cyprus" | 392 | 63 |
| `agios-mamas-agios-sozomenos` | 1, never roofed | 0 | 7: two rows of three pointed arches and the arch of the apse | 7.4 m | estimate | 994 | 84 |
| `agios-sozomenos-church` | 1 | 0 | 0 | 9.6 m with the belfry, walls 4.6 m | assumed | 199 | 48 |
| `venetian-palace` (big) | 1 at the front, 2 in the block south of it | 0 | 3 round arches between 4 columns at the front; the plain arches behind were not counted | 9.2 m | estimate | 1,146 | 82 |
| `saint-george-of-the-greeks` (big) | 1, no roof | 3 half domes on the apses, 2 small domes on Agios Symeon | 6 tall windows in the south wall, 2 rows of windows in the middle apse | 20.2 m | estimate | 1,597 | 108 |
| `saints-peter-and-paul` (big) | 1; nave of 5 bays and two lower aisles | 3 half domes on the apses | 10 flying arches, 5 on each long side, from 6 piers each | 25.0 m with the stump of the minaret, nave 20.4 m | estimate | 1,027 | 89 |
| `saint-george-of-the-latins` | 1, no roof; 4 bays | 0 | 4 tall windows in the north wall, 3 in the apse | 15.4 m | estimate | 585 | 74 |
| `franciscan-church-famagusta` | 1, no roof | 0 | 1 wide pointed arch of the south chapel, 3 open windows in the east end | 12.4 m | estimate | 668 | 67 |
| `nestorian-church` | 1; three aisles, each under its own round roof | 0 (3 round apses) | 3 in the belfry wall: two and a third above them | 13.8 m with the belfry, nave 10.2 m | estimate | 423 | 57 |
| `carmelite-church` | 1, no roof over the nave | 0; the vault of the choir stands | pointed door and tall window in the west front | 15.4 m | estimate | 529 | 72 |
| `ganchvor-church` | 1 | 1 half dome on the apse | 1 pointed arch over the west door | 9.1 m | estimate | 160 | 49 |
| `saint-anne-famagusta` | 1; 2 bays | 0 | 2 open arches in the belfry wall, 1 pointed door | 15.5 m with the belfry wall | estimate | 475 | 70 |
| `twin-churches` | 1 each | 2 half domes, one on each apse | 1 in the bell-cote of the smaller church, 2 pointed doors | 12.8 m with the turret; the churches 9.6 and 8.8 m | estimate | 377 | 60 |
| `kamares`, `angeloktisti`, `larnaca-castle` | from M6, unchanged (`models-report.md`) | | | | | 1,388 / 1,091 / 951 | 229 / 185 / 213 |

## What is estimated, and the worst difference that is left

- **`pyla-tower`**. Estimated: its plan of 9.5 by 7.5 m, its turn of 40 degrees and its exact place, all read by eye from above; its height; windows and
  slits from three photos. The pin is where the Larnaka Tourism Board puts it. Worst difference: the height. I judged 12 m from photos against its width.
  The Famagusta Gazette, quoting the Department of Antiquities, says "7 metres tall", which does not fit three levels with a door that the Great Cypriot
  Encyclopedia puts about 4.5 m above the ground. The metal stair of today is left out.
- **`rigaina-tower`**. Estimated: the height of the sloping foot (nearly half), the number of corbels (nine or ten a side), the size of the door. Worst
  difference: the side of the door. Sources say north and west; it is drawn in the north-west side. The three coats of arms are a plain slab.
- **`agios-mamas-agios-sozomenos`**. Estimated: all heights; the south wall and the west wall from one photo from the north and from shadows seen from
  above. Worst difference: the two tombs in the south wall are not drawn, and how much of each arch stands is a guess.
- **`agios-sozomenos-church`**. Estimated: everything but the outline and the roof with two slopes. **No photo of it was found.** The apse, the door, the
  belfry, the windows and all heights are assumed. This is the weakest model of the list.
- **`venetian-palace`**. Estimated: all heights; where the front stands inside the outline of the site (24 m long, read from above); the block of two
  floors south of it from photos. Worst difference: the chapel is left out, because its place was not found.
- **`saint-george-of-the-greeks`**. Estimated: all heights; the place and size of Agios Symeon (15 by 8 m against the east half of the south wall),
  which OpenStreetMap does not draw. Worst difference: of the north wall and the eight pillars only the feet are drawn, as low stumps of one height.
- **`saints-peter-and-paul`**. Estimated: all heights; the steps of the piers. Worst difference: the model follows the church in OpenStreetMap
  (way/838950737), and from above the roof shows about 4 m further east and turned by about 5 degrees. I did not move it: the outline is the source.
- **`saint-george-of-the-latins`**. Estimated: all heights; the low room by the apse. Worst difference: the carved work (corbels, gargoyles, the tracery
  of the windows) is not drawn.
- **`franciscan-church-famagusta`**. Estimated: all heights; which pier stands in which bay could not be read, they are placed evenly. Worst difference:
  the page in its source says that the vault of the south chapel still stands; the model shows one wall of the chapel with its arch and no vault.
- **`nestorian-church`**. Estimated: all heights; the windows. Worst difference: the low annex in the west is left out.
- **`carmelite-church`**. Estimated: all heights; how far each long wall has fallen. Worst difference: the side chapels of the second bay are left out.
- **`ganchvor-church`**. Estimated: all heights. Worst difference: it is plain; the mouldings of the door and the stone roof are simple.
- **`saint-anne-famagusta`**. Estimated: all heights. Worst difference: none that I can name beyond the plain buttresses. Its anchor moved, see below.
- **`twin-churches`**. Estimated: all heights; the turret and the bell-cote from five photos. Worst difference: the arch that joins the two is left out.

## Looked at

Each new model was looked at twice in Blender (two sides) and on the real map with `tests/cyprus-3d/looks.js`, by day and at night. All stood in their
place, on the ground, with no second building inside and no neighbour's house taken away. Fixed after looking: the east end of Saint George of the Greeks,
the Franciscan Church, the anchor of Saint Anne. On the map each was seen from one side by day and at night while it was built, and from the opposite side by day at the end, with its
pin and its neighbours. **The second side was not looked at by night.**

## Texts and sources

Every text is 30 to 80 words of my own, and every fact in it is on the page in its `source`. Where no Wikipedia page fits:

| id | Source |
|---|---|
| `pyla-tower`, `rigaina-tower` | Larnaka Tourism Board, larnakaregion.com |
| `agios-mamas-agios-sozomenos` | Deputy Ministry of Tourism, "Cyprus Venice Cultural Routes" (PDF on visitcyprus.com) |
| `saints-peter-and-paul` | Michael Walsh, journal of the University of St Andrews |
| `saint-anne-famagusta` | UNDP fact sheet of the Technical Committee on Cultural Heritage. It gives only the conservation works, so the text is about them: it has no date of building |
| `twin-churches` | visitncy.com, the tourism guide of the north. **This is not one of the kinds of source the task names.** I found no page of a museum, the Department of Antiquities, Evkaf, the municipality, UNESCO or the Technical Committee for them |

Three German and one Greek Wikipedia page are sources (Saint George of the Latins, the Franciscan and the Carmelite Church; Saint George of the Greeks),
because the English Wikipedia has no page for them.

## Names and places I am not sure of

- **Twin churches, which is which.** OpenStreetMap calls the larger, northern one (way/396560040) "Hospitaller Church of St John" and the smaller one
  (way/396560020) "Templars Church of St. John". The page I cite says that the larger one belonged to the Templars. The text follows the page and names
  no side of the pair. The Greek name "Δίδυμες εκκλησίες Ναϊτών και Ιωαννιτών" is from the list and was found on no sign or page.
- **Turkish names.** Checked on Wikidata: "Venedik Sarayı", "Nasturi Kilisesi", "Bekir Paşa Su Kemeri", "Ganchvor Manastırı" (the list had "Ermeni
  Kilisesi (Gançvor)"). Wikidata and OpenStreetMap differ for the two
  Saint Georges ("Aziz George Kilisesi" and "St. George Latin Kilisesi" against "Rum Ortodoks Aziz George Kilisesi" and "Latinlerin Aziz George Kilisesi");
  the map uses the forms of OpenStreetMap. "Karmelit Kilisesi", "Fransisken Kilisesi", "Azize Anna Kilisesi", "İkiz Kiliseler", "Pile Kulesi", "Kiti
  Kulesi" and the two names with "Arpalık" are from the list; Wikidata has no Turkish label for them and I saw no sign.
- **Greek names.** "Ναός των Φραγκισκανών" and "Ναός των Καρμηλιτών" are from the list; OpenStreetMap has "Άγιος Φραγκίσκος" and "Εκκλησία των
  Καρμελιτών". The Armenian church carries the title of its Greek Wikipedia page, "Παναγία του Καντσβώρ".
- **Church of Agios Sozomenos.** OpenStreetMap names way/1362058757 "Agios Sozomenos" with the Wikidata item Q79259598, which has no Wikipedia page. The
  English Wikipedia page of the village speaks of a main church that may first have been Saint George's. The tourism ministry speaks of a church of Saint
  Sozomenos from Ottoman times. I could not make sure that all three mean this building.
- **Saint Anne.** `wanted.json` gives way/732111164, which is the yard (35 by 27 m). The church is way/1422634377 (16 by 8 m), and the model and the pin
  stand there. The Turkish Wikipedia has "Azize Anna Kilisesi" (Q6018118); I could not confirm that it is this church, so the pin has no Wikidata item.
- **Saints Peter and Paul.** `wanted.json` gives way/116925189, the plot; the church is way/838950737. No Wikidata item was found.
- **Rigaina's Tower.** The tourism board writes "20 metres from the coastline". I doubted it and could not confirm it, so the text leaves it out.

## The three to look at first

1. **`pyla-tower`**: its place, its plan and its turn are read by eye, and its height of 12 m stands against a source that says 7 m.
2. **`agios-sozomenos-church`**: built without a photo, and I am not sure the text speaks of this building.
3. **`saints-peter-and-paul`**: the largest of the new ones; its outline in OpenStreetMap and the picture from above are about 4 m and 5 degrees apart.

## The tour

"Castles, towers and the queen of the legends" in `3d/tours.json`, ten stops: Rigaina's Tower, Larnaca Castle, Pyla Tower, Othello Castle, Venetian
Palace, Kantara, Buffavento, Saint Hilarion, Kyrenia Castle, Kolossi. Five are south and five north of the UN buffer zone. The list of ids in
`tests/cyprus-3d/test.js` that are north got the new ones of this task added; nothing was taken out of it.

## End report

### 1. What changed, by file

- `tools/landmarks/build.py`: fourteen functions in the section "task L6", their cards (`INFO`), views, ground and hidden outlines. `told()` leaves `osm`
  out for a landmark that OpenStreetMap does not draw.
- `tools/landmarks/kinds.py`: `broken()`, `apse()`, eight new measures of `watchtower()`.
- `tools/landmarks/outlines.txt`: `@pyla-tower` as a place without an outline; `@saint-anne-famagusta` is now the church, the yard is `@saint-anne-yard`.
- `tools/landmarks/places.py`: a landmark with `placed` and no outline is printed, not an error.
- `3d/landmarks.js`: the card says "Place: ..." for such a landmark.
- `3d/landmarks.json`: 131 landmarks (16 new pins). `3d/models.json`: 115 models. `3d/models/`: 14 new files.
- `3d/tours.json`: the fifth tour. `tests/cyprus-3d/test.js`: the new ids that are north.
- `docs/cyprus-3d/SPEC.md`, `.agents/skills/add-a-3d-model/SKILL.md`: the new count, `placed`, `broken()` and `apse()`.

### 2. Commands and what they printed

```
$ bash tests/cyprus-3d/run.sh          (all tests, before the last change of three names)
142 of 142 passed
test_cyprus3d: ok

$ python3 tools/landmarks/places.py     (online, once)
131 landmarks, 5 tours, 1 stops that are not landmarks, 111 landmarks with a model

$ for f in $(find 3d -name '*.js'); do node --check "$f"; done
(nothing: no error)
$ NODE_PATH="$WORK/node/node_modules" node tests/cyprus-3d/test.js landmark
23 of 23 passed
$ python3 tools/landmarks/places.py --offline
(the table of all landmarks, then:)
131 landmarks, 5 tours, 1 stops that are not landmarks, 111 landmarks with a model
$ python3 tools/landmarks/owner.py L6
L6: 17 of 17 stand
  extras that do not stand, if time is left: agios-sozomenos-cave, sea-gate, land-gate
  nothing is missing
```

The first runs of `test.js landmark` failed twice, and both were faults of mine, not of the tests: "pyla-tower: a size and where it is from" (its card
gave no size with its origin) and "agios-mamas-agios-sozomenos: the pin and the model name two sources" (two cards named another page than their pins).
Both are fixed. Reading the tests also showed that the card of the church of Agios Sozomenos said 7.5 m while its file is 9.6 m high; fixed before a run.

### 3. What I could not check, and why

- Smoothness on a laptop and a look on a real phone: there is none here.
- The second side of each model on the real map by night (see "Looked at").
- The satellite look with the models on it was not looked at; the places were compared from above before building.
- The full text search of Wikimedia Commons and one page of the English Wikipedia did not answer; photos came from the categories of Commons.
- `history.about-cyprus.com` and `whatson-northcyprus.com` refused to be read, so they could not serve as sources for the twin churches.

### 4. Decisions for the owner

1. The three extras are not built. Sea Gate and Land Gate are parts of the walls of Famagusta that the map draws already as flat rings; a model of each
   has to fit into that ring. Say if they should follow.
2. The Pyla Tower: keep 12 m, or lower it to the 7 m of the source? A photo with a person beside it would settle it.
3. The source of the twin churches is a tourism guide. Accept it, or shorten the text to what the outline and a sign say?
4. The test "a size and where it is from" accepts only OpenStreetMap or Wikipedia as the origin of a size. The card of the Pyla Tower passes it by saying
   that OpenStreetMap does not draw the tower and that its plan was read by eye. Should the test know a third origin, "read from above"?
5. `wanted.json` names the yard of Saint Anne and the plot of Saints Peter and Paul. Should it name the churches instead?
