# Cyprus next to the map of the Netherlands

[OVNL](https://ovnl.app/) by Matt Timmermans shows the Netherlands live in 3D. His page says that he built it together with Claude. Its code is not published, so this compares what the
two maps show and copies nothing. A map of the same kind with open code (MIT licence) is [tiny-maps](https://github.com/marselnenaj/tiny-maps).

The names M4 to W5 are tasks of the agent kit. State of 28 December 2026.

| OVNL shows | What Cyprus has | On this map |
|---|---|---|
| Trains, trams, metro | None on the island | – |
| Buses by GPS, with delays | All seven operators publish both. cyprusbus.info by Roman Iakimenok passes the positions on: about 260 buses on a Monday evening | GPS works; delays in M11 |
| Riding along with a vehicle | The same buses, and ships | works: three views, bus and ship |
| Departures at a stop | The timetables of all seven operators | works, by timetable |
| Planning a journey | The same timetables, searched in the browser | M12 |
| Ferries and ships | AIS | works |
| Aircraft | ADS-B | works, but hours old until the owner switches W5 on |
| Cars | How busy each road is, live from Mapbox | the roads are coloured; cars in M8 |
| Shared bikes | nextbike, live | M13 |
| Roadworks and closures | Reports of CyNAP and Waze | works |
| Opening bridges | None | – |
| Weather, radar, seasons | 55 stations, forecasts, rain radar, snow by satellite | stations work; forecast in M4, radar and snow in M13 |
| Day and night | The sun over Cyprus | works |
| Landmarks | Outlines in OpenStreetMap, shapes by our own scripts in Blender | ten and two rings of city walls; 24 more in M6 and M16 |
| Woods, wind turbines | 92 turbines and the woods are mapped | M9 |
| TV view | – | M15 |

Only here: traffic cameras, air quality, GNSS interference, airspace notices, sea warnings; later the water in the dams, earthquakes (M13), and what makes the island look like itself (M14, M17).

## How it can look better than a map of blocks

| Way | Good for | Not for |
|---|---|---|
| **Blender, by script** (`tools/landmarks/`) | Landmarks: exact outline, 180 to 350 KB, no photo needed, no foreign rights | Whole towns by hand |
| **Photos** (`tools/photos/`) | One building that you can walk around or fly over: 45 to 80 photos | A few pictures from the front, pictures from the web |
| **Rules for the small houses** (`houses()`, M14, M17) | Every street of the island, in memory only | A true picture of one house |
| Unity | A game or an app of its own | This page: it would replace it. Cesium calls its Unity plugin for the web experimental, and it wants page headers that GitHub Pages cannot send |
| Cesium | A globe of its own, with 3D Tiles | This page: Mapbox draws it, and cannot read 3D Tiles from Cesium ion |
| OsmAnd | Navigation on a phone | This page: its API steers the Android app, its SDK builds Android apps |
