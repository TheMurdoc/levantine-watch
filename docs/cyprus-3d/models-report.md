# Twelve more landmarks in 3D: Nicosia and the south coast (task M6)

Written on 30 December 2026. The map now has 22 landmarks as models of our own (`3d/models.json`), and the two rings of city walls as before.

**The one to look at first: the Archbishop's Palace.** Open `#18.2/35.172904/33.367469/-83/60`. The camera location of the
[front view on Commons](https://commons.wikimedia.org/wiki/File:Nicosia_01-2017_img10_Archbishops_Palace.jpg) supports the east-facing entrance.
Check the depth of the south wing and the position of the steps: the photograph shows an uneven frontage, but the mapped edge is straight.

## How they were made
- **Outline:** OpenStreetMap, through the Overpass API on 30 December 2026, three requests (one to find the objects, one for their tags, one for the rings). They are in
  `tools/landmarks/outlines.txt`. The Venetian Column and Saint Paul's Pillar are single points there; the aqueduct is a line (`l`).
- **Sizes:** a size marked OpenStreetMap is measured on that outline. A size marked Wikipedia is a number on the English page named in the model's card. Every other
  number in the models is an estimate, and the card says which (`guessed`).
- **Photos:** about 75 small pictures from Wikimedia Commons, looked at to count windows, domes and arches by eye. They were kept outside the repository and are not
  part of any file. No 3D model of anybody else was opened.
- **Looked at:** each model twice in Blender (two sides each time) and twice on the real map with `tests/cyprus-3d/look.js`, each time by day from one side and at night from
  another. Between the two rounds the worst difference was repaired. The pictures are not in the repository.
- **New shapes for others** (`tools/landmarks/shapes.py`): `slab` (a free-standing wall of any outline, with openings that go through or not: gables, arcades, the
  aqueduct), `columns` (a colonnade), `hip` (a tiled roof sloping four ways), `vault` (a round roof over a barrel vault), `belfry` (one open storey of a bell tower),
  `tiers` (the seats of a theatre), `cross`. In `build.py`: `bell_tower` (foot, open storeys, lantern, dome) and `oval`. New surfaces: `ochre`, `cream`, `pale`,
  `granite`, `marble`, `bronze`, `earth`. `columns` and `hip` are tested by hand only: no model of this round ended up using them.
- **The ground a model stands on** (`hide`): its outline; 2 m to both sides of a line; 2.5 m around a single point. Saint Paul’s Pillar has its own small target (`pillar`) for the same card as the church.
- **One change in `3d/models.js`,** which the task did not expect: see "What the pictures of the real map showed".

## The twelve
All are under 6,000 triangles and 400 KB. "Front" means the side the first map picture was taken from.

| Model | Size and where it is from | Estimated | Triangles | KB |
|---|---|---|---|---|
| Famagusta Gate, Nicosia | Dome over the passage 11 m across ([Wikipedia](https://en.wikipedia.org/wiki/Famagusta_Gate)). Outline 45 by 24 m (OpenStreetMap way 255063675) | all heights (front 5.9 m at the ends, 10.2 m at the top of its round gable; roof 5.6 m); the doors and oval windows, counted on photos; how the dome shows on the roof; the outer doorway | 458 | 133 |
| Archbishop's Palace, Nicosia | Main front 53 m long (OpenStreetMap relation 17793305, with its courtyard) | height 10.6 m to the eaves; on each floor seven arches and two windows south of the five entrance arches, six windows north; one window every 4.6 m on the other walls; the roof. A step of 2.4 m in the north side is left out | 5,328 | 317 |
| Faneromeni Church, Nicosia | 39 by 20 m (OpenStreetMap way 180578607) | all heights (aisles 8.2 m, nave 12.2 m, dome about 22 m, tower about 25 m); five lower aisle windows to the south, six to the north; six upper windows a side; twelve windows in the drum; the place and the size of the bell tower | 2,787 | 268 |
| Venetian Column, Nicosia | Shaft about 6 m high and 70 cm thick ([Wikipedia](https://en.wikipedia.org/wiki/Iplik_Bazar%E2%80%93Korkut_Effendi)). Place: OpenStreetMap node 5943274855 | the six-sided base and its three steps (3 m), the capital and the globe: 10.7 m in all | 482 | 124 |
| Larnaca Castle | Outline 47 by 56 m (OpenStreetMap way 116724647) | all heights (battery 9 m, yard walls 5.4 m, house 8 m to the eaves); battlements; seven windows on the upper floor of the house; where the battery ends inside the walls | 951 | 213 |
| Kamares Aqueduct, Larnaca | Third span: 31 arches, possibly 33 ([Wikipedia](https://en.wikipedia.org/wiki/Kamares_Aqueduct)). 344 m along the mapped line (OpenStreetMap way 8053618) | height 9.5 m above the lowest ground, drawn level all along; 1.7 m thick; all arches 6.9 m wide | 1,388 | 229 |
| Panagia Angeloktisti, Kiti | Outline 23 by 24 m (OpenStreetMap way 149466626) | all heights (dome 12.9 m); vaults, windows; the roofs of the chapels in the south and the north | 1,091 | 185 |
| Limassol Castle | 47 by 25 m (OpenStreetMap way 175830695) | height 12 m, the block on the roof (14.8 m), the windows, the porch in the north | 805 | 145 |
| Agia Napa Cathedral, Limassol | 34 by 17 m, 21 m across the transept (OpenStreetMap way 255069598) | all heights (nave 13.2 m, dome 26 m, towers 23 m); five bays on the west and five along each aisle before the transept; twelve windows in the drum | 2,750 | 280 |
| Kourion Theatre | Up to 3,500 spectators in Roman times ([Wikipedia](https://en.wikipedia.org/wiki/Kourion)). 68 m across (OpenStreetMap way 37180336) | 17 rows of seats rising 7.6 m, four stairways, the walk on top, the foot of the stage building | 2,480 | 202 |
| Paphos Lighthouse | Tower 20 m high, light 36 m above the sea ([Wikipedia](https://en.wikipedia.org/wiki/Paphos_Lighthouse)). 6.2 m across at the foot (OpenStreetMap way 217500442) | the taper, the gallery, the lantern, the windows | 715 | 128 |
| Saint Paul's Pillar and Agia Kyriaki, Paphos | Church 30 by 15 m (OpenStreetMap way 26975773). The pillar stands 58 m north-west of its middle (node 246075582) | all heights (dome 15 m, bell tower 13.6 m), roofs, windows; the pillar is drawn 1.85 m high | 1,040 | 181 |

Review: the cathedral's south aisle had two overlapping window openings. The wall behind the front also covered its window and door. Both are corrected, and the apse windows now sit on flat faces rather than disappearing into corners at the cathedral and Angeloktisti. Run `$WORK/blender/bin/python tests/cyprus-3d/model-review.py` to check the geometry, source labels and file counts.

## Three differences each, model against photos of the real one
The first of each list is the one that was repaired between the two rounds.

**Famagusta Gate.** 1. The passage lies in a rampart as thick as the gate is long, but the map draws the rampart 15 m thick, so 20 m of the model's long sides stand
free; they looked like a stone house. Repaired as far as it goes: they now wear the colour of the bank. 2. The real front has a moulded edge along its gable, coats of
arms and an arch of large stones; the model's is plain. 3. The real roof is a set of white terraces; no photo showed me how the dome looks from above, so the low
dome on the roof is a guess. (Before building, the first plan had the front on a long side. The ring of the wall shows that the passage runs along the long axis,
with the outer doorway in the corner of the bastion.)

**Archbishop's Palace.** 1. The upper loggia had no rail; it has one now. Review also corrected the formerly symmetrical window groups and moved the steps with the five entrance arches. 2. The real loggias stand on slender columns; the model's arches are cut into the wall.
3. On the photos the south end of the front stands forward as a pavilion with arcades of its own; the outline is straight there, and so is the model. Its roof is one
tiled slope all round with a flat top, where the real one has several ridges.

**Faneromeni.** 1. The bell tower had two open storeys and was too broad; it now has three and is slimmer. 2. The real side walls have blind arches and pilasters
between the windows, and round gables over the transept; the model's are plain. 3. The marble mausoleum east of the church is not drawn, and the apse is simpler.

**Venetian Column.** 1. The steps were wider than the real ones; narrowed. 2. The real base carries coats of arms and an inscription, inside an iron fence; neither is
drawn. 3. The capital is carved; the model's is a plain cone under a six-sided block.

**Larnaca Castle.** 1. Battlements ran also along the side towards the yard; now only on the sides that look out. 2. On the photos the battery towards the sea looks
narrower than the whole south side; how far it reaches inside is my guess. 3. The yard is empty in the model: no trees, no open-air stage, no cannons, no outside stair.

**Kamares.** 1. Dark slivers showed where two straight pieces meet at a bend; a pier now stands at each bend. 2. The real arches differ in width and height, because
the channel is level and the ground falls towards the middle of the valley; the model's are all alike and its lower edge is under the ground. 3. The real piers widen
at the foot and the top carries a channel; the model is a plain wall.

**Angeloktisti.** 1. The chapel in the south had a flat roof; it now has a low pitched one. 2. The real walls are rough, of mixed stone, with a rounded buttress at
the south-east corner; the model's are even blocks. 3. From the east, the photo shows only the tiles of the dome above the arm of the cross: the model's drum is
probably too tall.

**Limassol Castle.** 1. It had a row of small windows on every side; the photo of the long side shows three low ones, and so does the model now. 2. The raised block on
the roof is read from one photo taken from below; its place and size may be wrong by some metres. 3. The real entrance is a stair with a rail at a corner; the model
has a plain porch in the north, where the outline juts out.

**Agia Napa Cathedral.** 1. The first revision mistakenly added two open storeys under each lantern. The [west front](https://commons.wikimedia.org/wiki/File:Limassol_-_Agia_Napa_1_Fassade.jpg) and [side view](https://commons.wikimedia.org/wiki/File:Limassol_Kathedrale_Agia_Napa.JPG) show solid square towers below octagonal bell chambers. The review corrected both towers and the five-bay frontage. 2. The real fronts are rich in
pilasters, cornices and pediments; the model's are flat walls with windows. 3. The real dome is ribbed; the model's is smooth, and its twelve windows are my reading of
one photo.

**Kourion Theatre.** 1. The model had five stairways with one in the middle; it now has four and none in the middle, so five wedges of seats,
as a description of the excavation has it ([ancientcyprus.com](https://www.ancientcyprus.com/reconstructions/kourion-theatre): "five wedges, with no stair on the axis"). The
real one has a stair along each end wall too; the model has none there. 2. The real theatre is
cut into the hill. On the map some of the back wall stands free; the model cannot dig into the terrain.
3. The stage is a plain low block; really only foundations are left, and seats are counted as 17 steps
on the site but 19 rows in the reports of the 1960s restoration.

**Paphos Lighthouse.** 1. The lantern was too small for the tower; widened. 2. The real gallery has an open iron rail; the model's is a closed ring. 3. The keeper's
house and the wall around it are not drawn: Mapbox's plain houses stand there.

**Saint Paul's Pillar and Agia Kyriaki.** 1. A window was drawn below the wall it belongs to and tore a dark hole into the south arm; moved. 2. The columns of the
old basilica and the walkway over the ruins are not drawn, because OpenStreetMap has no place for each column. The pillar alone, 1.85 m high, can hardly be seen
from above. 3. The real church has white half domes on lower parts too; the model has one, over the apse. The bell tower's place at the south-west corner is read
from photos.

## What the pictures of the real map showed
- **The basemap drew something of its own inside three models,** and that is repaired for all 22. At night a dark block stood in the yard of Larnaca Castle, around
  the foot of the church in Kiti and under the theatre of Kourion. It is not one of the page's two layers of houses (both had the building taken out): with our models
  and both layers switched off, the basemap still shows a low block for every building, although its buildings are switched off in the page's settings. By day the block
  has the colour of the ground and is hard to see; at night it is dark against a floodlit model. A model that fills its outline hides it; one with a yard, with a cross
  shape or on falling ground does not. `3d/models.js` now has one more layer, `models-clip`, of Mapbox's type `clip`: inside the outline of each model the basemap
  draws no building, no model and no tree of its own. It goes away with the switch "Landmarks in 3D" and when the map is too slow, as the models do. The three were
  photographed again afterwards, by day and at night: clean. Asking the basemap to hide the one building (`setFeatureState` with `hide`) did not work.
- The original map checks reported no duplicate building under the twelve. The column and the aqueduct have no building under them.
- Famagusta Gate stands inside the ring of the wall; its outer doorway comes out 0.3 m through the wall at the corner of the bastion. The wall itself was not changed.
- The aqueduct crosses its valley with a level top. Less of each arch is visible where the ground rises at the ends.
- At night the windows are lit and the stone stands in floodlight, as for the first ten. That is decoration. The lantern of the lighthouse is lit the same way: it
  does not flash, and it is not the real light.

## Not done, and why
- **Texts and pins.** Nine of the twelve are models only: they have a name, a card and a line in the search, but no text of 30 to 80 words in `3d/landmarks.json` and
  no tour stop. Famagusta Gate and the castles of Larnaca and Limassol already were landmarks; each has one pin and one card now.
- **A thicker rampart at Famagusta Gate**, a moat, and the hill behind Kourion: these are the ground of the map, not a model.
- **Names.** Greek and Turkish names come from OpenStreetMap, Wikidata or Wikipedia where they have one. These are my own translations, and nobody who reads the
  language has checked them: Ενετική Στήλη, Θέατρο Κουρίου, Φάρος Πάφου, Καθεδρικός Ναός Αγίας Νάπας, Στήλη Αποστόλου Παύλου και Αγία Κυριακή Χρυσοπολίτισσα;
  Panagia Angeloktisti Kilisesi, Agia Napa Katedrali, Kourion Tiyatrosu, Baf Deniz Feneri, Aziz Pavlus Sütunu ve Agia Kyriaki Kilisesi.
- **The first ten models with the new `clip` layer.** They were not photographed again. The layer can only take away what the basemap draws inside a model's outline,
  and a Mapbox tree that stood there.
- **A phone and a real graphics chip.** The pictures come from the test browser, which draws in software, 1280 by 800.
