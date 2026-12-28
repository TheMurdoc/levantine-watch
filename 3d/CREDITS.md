# Credits for the data in this folder

`places.json` holds names and positions of places in Cyprus from OpenStreetMap: © OpenStreetMap contributors
(https://www.openstreetmap.org/copyright). It is a part of their database, changed by `tools/places.py`, and so it is available
under the same licence, the Open Database License 1.0 (https://opendatacommons.org/licenses/odbl/1-0/).

Made on 26 December 2026 from Geofabrik's extract of Cyprus of 25 December 2026 (https://download.geofabrik.de/europe/cyprus.html).

`landmarks.json` holds the places of landmarks from OpenStreetMap, each the middle of the object named in its `osm` field: © OpenStreetMap
contributors, under the same licence, the Open Database License 1.0. They were asked from the Overpass API on 28 December 2026 and are checked
by `tools/landmarks/places.py`. The Greek and Turkish labels in `names` and the numbers in `wikidata` are from Wikidata (public domain, CC0). The
texts are our own; each states facts from the English Wikipedia page in its `source` and copies no sentence of it.

`models.json` and the landmarks in `models/` are built on outlines from OpenStreetMap: © OpenStreetMap contributors, Open Database License 1.0, as above. They were read on
28 December 2026 through the Overpass API and are in `tools/landmarks/outlines.txt`. The shapes, the stone and the vehicles are our own, made in Blender by the scripts in `tools/`.
