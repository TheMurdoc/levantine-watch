# Credits for the data in this folder

`places.json` holds names and positions of places in Cyprus from OpenStreetMap: © OpenStreetMap contributors
(https://www.openstreetmap.org/copyright). It is a part of their database, changed by `tools/places.py`, and so it is available
under the same licence, the Open Database License 1.0 (https://opendatacommons.org/licenses/odbl/1-0/).

Made on 26 December 2026 from Geofabrik's extract of Cyprus of 25 December 2026 (https://download.geofabrik.de/europe/cyprus.html).

`landmarks.json` holds the places of landmarks from OpenStreetMap, each the middle of the object named in its `osm` field: © OpenStreetMap
contributors, under the same licence, the Open Database License 1.0. They were asked from the Overpass API on 28 December 2026 and are checked
by `tools/landmarks/places.py`. The Greek and Turkish labels in `names` and the numbers in `wikidata` are from Wikidata (public domain, CC0). The
texts are our own; each states facts from the page in its `source` and copies no sentence of it. That page is the English Wikipedia page of the place; for a few places it is the
Turkish or the Greek Wikipedia page, or the page of a municipality, a ministry, a museum, Evkaf, the Department of Antiquities, a public office or a paper in a journal, where the English Wikipedia has none or says less.

`models.json` and the landmarks in `models/` are built on outlines from OpenStreetMap: © OpenStreetMap contributors, Open Database License 1.0, as above. They were read on
28 December 2026 through the Overpass API (the twelve of task M6 on 30 December 2026; those of the owner's list were brought in by `tools/landmarks/outline.py` and committed on that day) and are in `tools/landmarks/outlines.txt`. The shapes, the stone and the vehicles are our own, made in Blender by the scripts in `tools/`.
A size on a model's card names where it is from: "OpenStreetMap" means measured on that outline, "Wikipedia" a number stated on the English Wikipedia page of the place, "Petit Futé" one stated on that guide's page of the place. Photos on Wikimedia Commons were looked at to count
windows, domes and arches; none of them, and no part of one, is in these files.

`dams.json` holds the outline of the full lake behind each of 21 dams and the line of its wall, from OpenStreetMap: © OpenStreetMap contributors, Open Database License 1.0,
as above. Each lake names its object in `osm`. Made by `tools/dams.py` on 31 December 2026 with one request to the Overpass API. The names of the dams are those of the Water
Development Department's list; the Greek and Turkish names are OpenStreetMap's where it has them.

`turbines.json` and `lighthouses.json` hold the places of 92 wind turbines and 13 lighthouses from OpenStreetMap, with the sizes, the makers and the rhythm of the lights
where it has them: © OpenStreetMap contributors, Open Database License 1.0, as above. Made by `tools/nature.py` on 1 January 2027 with one request to the Overpass API. Each names
its object in `osm`, except two lighthouses that stand on ground about which the page says nothing. `s` is a light's rhythm in seconds; where `sg` is 1 the length of a flash is
our guess. `models/turbine.glb` is our own, made in Blender by `tools/turbine.py`.

The live positions of the buses come from https://cyprusbus.info by Roman Iakimenok, who passes on the operators' GPS feed (National Access Point of Cyprus). The page asks for them while
its bus layer is on. Nothing of them is stored in this folder. Please keep his name and the link in the map's credits and on the card of a bus.

`tv.json` holds what the TV view (`3d/tv.js`, task M15) shows besides the landmarks, made by `tools/tv.py` on 2 January 2027: the middle line of the UN buffer zone
(OpenStreetMap, relation 3263909, one request to the Overpass API), and from `places.json` the harbours, the towns, villages and hamlets whose ground lies at 300 m or more, and
the beaches, capes and harbours from which the sea is open towards the setting sun: © OpenStreetMap contributors, Open Database License 1.0, as above. The heights in `high`
are from the Copernicus DEM (GLO-90, 2021 release, https://doi.org/10.5270/ESA-c5d3d65), read through Open-Meteo's elevation service (https://open-meteo.com/en/docs/elevation-api):
Copernicus and Open-Meteo must both be named wherever these heights are used. The page names them under the line of the TV view while it shows a village in the hills.
Places on or within 400 m of the ground of `districts.json` are not in the file.
