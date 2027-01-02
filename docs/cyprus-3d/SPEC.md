# Cyprus in 3D: what to build

One web page with the whole island in 3D, for a laptop or a phone, at https://themurdoc.github.io/levantine-watch/cyprus3d.
It should do for Cyprus what nicosia.abasis.ai does for the capital, with our own content. Mapbox draws the ground, the houses and
the streets. Everything on top is ours.

| Living Nicosia has | Here | Where |
|---|---|---|
| A miniature of the city on both sides of the buffer zone | The whole island as a miniature: small houses with roofs and lit windows, on the real mountains | works |
| Real sun | Time of day, "Now" follows the sun over Cyprus | works |
| Traffic, enforcement cameras, reports of drivers | The same for the whole island, straight from their providers, and the CCTV cameras | works |
| Real weather and air quality | Weather stations, air quality stations, a model's value where there is none | works |
| – | Ships, aircraft, airspace notices, sea warnings, GNSS interference | works |
| – | A search box for places, ships, aircraft, cameras and stations | works |
| – | Smooth on weak computers: the page counts its own pictures and leaves things out when they come too slowly. A setting "Quality" | measured with real tiles in software; hardware check pending (`speed-report.md`) |
| Moving cars | Cars drawn from the real state of the traffic: many where a road is busy, slow where it is jammed. Not real cars, and the page says so | works |
| – | The next 24 hours on a slider: temperature, wind, rain, cloud, waves and dust as a model forecasts them, hour by hour | works |
| – | Five layers that change every day: the rain radar of the last two hours, snow on Troodos on the last clear day, each dam's lake at the level of its last reading, the earthquakes of 30 days, the bikes at each nextbike station | works (M13) |
| Bus arrival times | Buses of all seven operators by GPS, by timetable where no bus explains a trip. How late a bus is, and when it should be at a stop, where the page can tell which trip it drives; else the departures by timetable | works |
| An audio tour with 15 stops | 91 landmarks with a pin and a short text, three tours of the island with 11 stops each and a walk through old Nicosia with 12, read aloud on request | works |
| – | The countryside, three rows: small trees where the map shows woods, orchards and vineyards (drawn, and the row says so), 92 wind turbines that face the wind of the nearest weather place and turn as fast as it says, 13 lighthouses that are lit at dusk and at night in their own rhythm | works (M9) |
| – | Life on the island, one layer that says "drawn, not observed": a solar water heater on most flat roofs, pools that glow at night, rows of umbrellas on the sandy beaches near hotels from May to October, palms by the sea, boats at the piers of the marinas, the salt lake of Larnaca as water or as salt by the month, flamingos on it in winter | works (M14) |
| – | Every district with its own look, by six plain rules about the place: inside the old walls, mountain villages, the plain and the coast, blocks of flats, towers, sheds. One row, "Houses by district", says that the look is a guess from the place and not a picture of the house | works (M17) |
| – | 137 landmarks and two rings of city walls as models of our own, built in Blender: ten from the first round, twelve in Nicosia and along the south coast from M6 (`models-report.md`), four from L0 with the kinds of building in `tools/landmarks/kinds.py` (`landmarks-L0-report.md`), sixteen in the south of old Nicosia from L1 (`landmarks-L1-report.md`), fourteen in its north from L2 (`landmarks-L2-report.md`), sixteen more there from L3: inns, houses, offices and the market (`landmarks-L3-report.md`), twenty in Limassol from L4: the library of the university and nineteen towers of 54 to 170 m, built floor by floor with `stack()` (`landmarks-L4-report.md`), nine in the north from L5: the castles of Saint Hilarion, Buffavento and Kantara, each in four or five pieces that stand on the rock where they are, Bellapais Abbey and five churches and monasteries (`landmarks-L5-report.md`), fourteen in the districts of Larnaca and Famagusta from L6: two watchtowers, two churches of Agios Sozomenos, and in old Famagusta the Venetian palace and nine churches, most of them ruins (`landmarks-L6-report.md`), sixteen in the ancient cities from L7: the gymnasium, theatre, stadium, agora and two basilicas of Salamis, five buildings of Kourion, the theatre and the basilica of Soloi, and in Paphos Tomb 3 of the Tombs of the Kings, Saranta Kolones and the odeon; each city has one stone of its own (`landmarks-L7-report.md`), six from L9, what else the Franks left: the Royal Chapel of Pyrga, the manors of Kouklia and Potamia, Panagia Stazousa, the ruin of Agia Aikaterini at Potamia and the medieval baths of Paphos (`landmarks-L9-report.md`). The page is ready for about 150 | works |
| – | A ride along with a bus or a ship, in three views | works |
| – | TV view: press T, or open the page with `?tv`, and the map shows the island by itself for hours: along with a bus, a ship or an aircraft, once round a landmark, a harbour, a village in the hills, where it rains, towards the sunset. No button that records a film: Mapbox's terms do not allow one | works (M15, `tv-report.md`) |
| – | From here to there by bus and on foot: the next ways, the best three, drawn on the map. By timetable, and the panel says so; a walk is a straight line times 1.3 | works (`journeys-report.md`) |
| – | Buses, ships and aircraft as 3D models close up | works |
| Greek, English and Russian | English, Greek, Turkish and Russian: a switch at the top, `?lang=el` in the address, English by default. Every word of the page, the names on the map, dates, numbers and the voice of "Read aloud". The texts of the 46 landmarks that a tour visits are translated by a machine and say so; the others stay English and say "in English" | works (M5, `translation-review.md`) |

## How the page is built
- `cyprus-3d.html` holds the page, its styles and its script. Features live in `3d/`. The `add-a-map-layer` skill says how they join.
- Words (M5): no word of the page stands in the code. `3d/i18n/en.json`, `el.json`, `tr.json` and `ru.json` have the same keys, and `txt('key', {name: value})` looks a word up
  in the page's language, then in English, and gives the key itself if the files did not come. A word with forms is `"{n} day|{n} days"`; Russian has three. No library.
  `LANG` is `?lang=` in the address, else the choice kept in the browser (`localStorage`, which may be blocked), else `en`; `LOCALE` is the form of its dates and numbers
  (`nf(x, digits)` writes a number), and `<html lang>` follows. The files are asked for in the `<head>`, and everything that draws a word waits for them in
  `worded(() => { ... })`, in the order of the page. The switch `#lang` keeps the choice, puts it in the address and loads the page again: the view is in the address and stays.
  The names on the map are Mapbox's own (`language` in the map's options; nothing is set for English). A place of ours has names in English, Greek and Turkish:
  `named(n)` takes the one of the page's language, in Russian the English one. What a source says stays as the source says it: the text of a warning, a ship's name, a station.
  The landmark texts are in `3d/i18n/landmarks.el.json`, `.tr.json` and `.ru.json` for the stops of the tours, with `machine: true` until somebody has read them.
  `docs/cyprus-3d/translation-review.md` is the table for that reader. `tests/cyprus-3d/words-test.js` checks the files, the tests named "words:" the page.
- The workflow publishes it as `cyprus3d`, with the token and the commit in it. The owner's token works only at that address, so Mapbox refuses the page anywhere else, on localhost too. `look.js` therefore
  opens the page's own address in a test browser and takes our files from the working folder. Do not start a server for it.
- A source that must always be in sight names itself with `thanks` in its layer: it stands at the bottom of the map while the layer is on.
- Library: Mapbox GL JS 3.37.1, from Mapbox's own address. Two looks: `miniature` (Mapbox `standard`) and `satellite` (`standard-satellite`).
- Houses: `houses()` takes the outlines in sight from Mapbox Streets v8, in memory only, and gives them to Mapbox's `building` layer as the source `houses`: roof,
  windows, and the height of the ground under each. What a house looks like follows from its place (M17, below). From zoom 15, the 6,000 nearest (2,500 on a phone). The layer `blocks` shows what that layer cannot
  draw (courtyards, outlines that cross the edge of a tile). A `building` layer needs a line along each wall to put windows in; it ignores the ground; and the source's
  tiles stop at zoom 14, so a layer that starts above 14 would never show anything. `glow()` lights the windows.
  The work is one function with pauses in it, `housesWork()`. `houses()` runs it in one go: that is what the houses are, and what the tests ask. The page itself only ever
  calls `housesSoon()` or `housesInPieces()`: the same work in pieces of 4 ms with room for a picture of the map in between, handed to Mapbox as text at an address of the
  browser's own, which Mapbox's worker reads. A feature never calls `houses()`. `HOUSES.last` says how the last time went.
- Ground: `mapbox-terrain-dem-v1`, three times its height from afar and true to scale from zoom 14.
- Live in the page itself: ships (Open Waters AIS, every two minutes), traffic (Mapbox), cameras and road reports (National Access Point, DATEX II). Everything else comes
  from `data/live.json` and is as old as the collector's last run, often hours. The page shows that age.
- Weather: a station's reading if it is younger than 90 minutes, otherwise Open-Meteo's value for now, in grey. The Department of Meteorology lists no station in the north. `wet()` lets rain fall where it rains now.
- The next 24 hours: `3d/forecast.js`, behind "+24 h" among the places. Nothing is asked before somebody opens it. Then one line stands above the places (two on a wide screen): play, a
  slider from "Now" to +24 h, and a line of text for the place in the middle of the map (temperature, wind in knots and Beaufort, rain, cloud, PM10, and within 15 km of a point at sea the waves).
  +1 is the next full hour, because the models count in full hours. While the slider stands on an hour, `shown` in the page holds that hour: the light is the sun's of that hour whatever was chosen
  under "Time of day" (none of its buttons is pressed; pressing one goes back to "Now"), the weather labels show Open-Meteo's values with the words "forecast 14:00" in another colour and frame,
  30 points off the coast show the waves, rain falls where the place in the middle has more than 0.1 mm for that hour, and from 50 µg/m³ of PM10 the sky is a warm haze (`map.setFog`), as
  thick as it gets at 300 and never quite opaque, so that the labels stay. Mapbox's own sky is asked from the map before (`map.getFog()`), kept in memory only, and given back at "Now". The buses and the cars follow the same hour (`LAYERS.buses.now`,
  `LAYERS.cars.now`); ships, aircraft and everything else stay as they are now, and their rows say how old they are. Play runs through the 24 hours in 20 seconds, stops when the map is touched, and
  steps by the hour with reduced motion, when no rain falls either. A round is three requests (the weather places, 30 points at sea, the 16 towns for PM10: about 110 of Open-Meteo's calls), at most one in
  30 minutes also after a failure, none while the tab is hidden. An answer has 28 hours, so it is good for three more hours if the next round fails; after that the page says that it has no forecast for
  an hour and shows no label rather than a reading. The labels go to the map at most once a second, so while it plays a label can be a moment behind: it carries its own hour. Rain is experimental in
  Mapbox: the page works without `map.setRain`. The tests are named "forecast"; `docs/cyprus-3d/forecast-report.md` has the numbers, what was seen on the real map and what is guessed.
- Five daily layers (M13), one script each; `docs/cyprus-3d/daily-layers-report.md` has their terms, how fresh each was and what was left out. Four ask their source from the visitor's
  browser and are off until somebody switches them on; `again(layer, ms, ask)` in the page is their clock: it asks while the layer is on and the tab is visible, at most once in `ms`,
  also after an answer that failed, and gives back a function to call when the layer is switched on. `dayOf(day)` names a day for a row ("Wed 20 Jan, 7 days ago").
  - `3d/radar.js`, "Rain radar": RainViewer's list once in ten minutes, the newest picture as a soft layer (opacity 0.72, tiles up to zoom 7). A line above the places has play, a slider
    through the pictures of two hours, and the time and age of the picture shown. While the newest picture is younger than 30 minutes the radar alone says where rain drops fall
    (`wet()` asks `LAYERS.radar.rain()`): where the picture has an echo within about two kilometres of the middle of the map. Older than 30 minutes: no drops; older than three hours: not shown.
  - `3d/snow.js`, "Snow on Troodos": one tile a day of NASA GIBS (VIIRS snow index), back to the last of eight days on which four fifths of the land round the high Troodos were seen.
    The row names that day, how much ground is white, and "cloud since" if it is not today. Under eight days of cloud it says "not known".
  - `3d/dams.js`, "Dams", on from the start: `dams` of `data/live.json` (`collector/dams.py`, the Water Development Department's own monitor, which a web page cannot ask) and
    `3d/dams.json` (the full lakes from OpenStreetMap, `tools/dams.py`). The volume is measured; where the water stands is drawn for the eye from the outline alone, deepest at the wall,
    and the rest of the full lake is a brown rim. The card has percent, million cubic metres, the day of the reading, a line of twelve months and the reading a year before.
  - `3d/quakes.js`, "Earthquakes": the EMSC's list of 30 days once an hour. A ring as wide as the magnitude, paler with age; from the side a thin line goes down from the ring to the
    depth, to the scale of the map. The row and every card say that the page is not a warning service; there is no alarm and no advice anywhere.
  - `3d/bikes.js`, "Shared bikes": nextbike's open feed, the numbers once a minute, the places once an hour. From zoom 13 a station shows as many small bikes as stand there, up to
    eight (more: eight and the number); farther out a dot. Numbers older than 15 minutes are not drawn.
- Search: `3d/search.js` looks through `3d/places.json` (OpenStreetMap, made by `tools/places.py`, loaded when somebody first searches) and through the layers' `items`.
  It asks no search service. A feature adds its own things with `FINDS`.
- Buses: `3d/buses.js` reads `data/buses/index.json` and one file for each operator, made by `collector/buses.py` from the operators' timetables (GTFS) once a week at most.
  Nothing is loaded before the layer is switched on, except the index at the first search. Its clock is `LAYERS.buses.now`, so a later feature (the slider
  of M4) can move it. `docs/cyprus-3d/buses-report.md` has the numbers and what was left out.
- Real positions of the buses: cyprusbus.info (`LAYERS.buses.live`), asked once in 20 seconds while the layer is on, in sight and shows the present. A bus belongs to the route with the same number
  and the same long name, and is drawn along that route from where it is to its last report, at most at 100 km/h. More than 60 metres off, it is drawn where it reports to be. A line with
  a bus that reports shows by timetable, paler, only the trips that no reporting bus explains (see the next point). After three minutes without news a bus is gone. Names come from our own timetable files, never from the feed, because the collector takes out
  military ones. The feed's `label` is a number plate at four operators: nobody may read it. The row says "by GPS, from cyprusbus.info by Roman Iakimenok" at any hour, also when no bus
  reports at night; only when no positions come, or when the clock was moved, it says "by timetable" and why. The tests are named "buses by GPS".
- How late a bus is: the positions name a line and a route, but no trip and no delay. So `3d/buses.js` ("which trip a bus is on") compares all buses of a route with all trips that should be on it:
  a bus on a trip is as late as the time of its report minus the time at which that trip should be at its place, steadied as the middle one of its last three reports. Each bus gets one trip and no
  trip two buses, at the lowest total price, where being late or early costs more the more it is; so buses keep the order of their trips. An answer is given from 5 minutes early to 30 minutes late,
  and up to 10 minutes before the time for a bus that waits at its first stop (it is "on time", not early). It is given only where no other trip would do nearly as well, for all buses together and
  for this bus alone: where two answers are about equally good, the page says nothing, and nothing new about a bus that has stood still on the way for five minutes. `LAYERS.buses.delay(bus)` gives the seconds, or null; a bus by timetable (`{op, t, start}`) asks for the bus that drives
  that trip. A bus's card says "about 4 minutes late", "on time" (up to a minute off) or "about 2 minutes early", always "about". A stop's card gives such a bus's expected time and "by GPS",
  drops it once it has passed, and keeps a late one after its time; an open card follows. A trip that a bus explains, or may explain, is never drawn a second time by timetable. A bus that is not on a
  road of its line hides the timetable's buses of its route. The operators' own feed has the trips and delays, but a web page cannot read it; `tools/buses/` records it next to the positions and
  measures the page against it. Nothing of it is in the page. `docs/cyprus-3d/live-buses-report.md` has the numbers. The tests are named "how late a bus is".
- Landmarks: `3d/landmarks.js` reads `3d/landmarks.json` with the page, because the layer is on from the start (50 kB). Each landmark has a place from OpenStreetMap, checked
  against Wikidata by `tools/landmarks/places.py` (one that OpenStreetMap does not draw says in `placed` who gave its place, and its card says so), and 30 to 80 words of our own that state only what the page in its `source` says. The order of the list is the order of importance:
  up to zoom 17 a pin shows only when it is 56 pixels away from every landmark before it, so that there are only as many pins as there is room for (in old Nicosia some 55 stand
  within a square kilometre); from zoom 17 on every pin shows. The map library decides this at whole zooms, so between two of them the pins stand a little farther apart. A name gives
  way to the name of a more important landmark (`symbol-sort-key`), the pin itself stays. A landmark whose pin does not show is still found by the search and by a click on its model.
  The search box finds landmarks by their English, Greek and Turkish names.
  A landmark that also stands on the map as a model (`3d/models.json`, below) has the same `id` in both files. While both layers are on, such a place has one pin and one name
  (the landmark's, above the model's roof; the model has no name of its own, which would fill the gaps that the pins leave on purpose), one card (the landmark's text first, then what the model's card says) and one line in the search. `tools/landmarks/places.py` and
  a test refuse the same place under two ids: no pin may lie inside the outline of a model with another `id`. A landmark without a Wikidata item is allowed when its `source` is no Wikipedia page.
- Tours: `3d/tours.js` reads `3d/tours.json` when "Tour" is first pressed. A stop is the id of a landmark, or an object with the same fields. A tour flies to a stop, turns
  round it at 3.5 degrees a second, shows its text for as long as reading takes (0.42 s a word and 4 s more) and moves on. Anything that moves the map pauses it, a ride
  along too; a tour that goes on ends the ride. No stop of a tour is a ride yet. With
  reduced motion it jumps and does not turn. "Read aloud" is the browser's `speechSynthesis`: off until pressed, hidden where the browser lists no voice. The old tour of the
  towns is "Round the island" in the same list. `docs/cyprus-3d/tours-report.md` has every landmark, its source and how its place was checked.
- Landmarks in 3D: `3d/models.js` places the GLB files of `3d/models/` that `3d/models.json` lists, near the middle of the map only: the nearest first, at most 90 at once (30 on a
  phone; 5/6, 2/3, 1/2 and 1/3 of that with the steps of `3d/speed.js`, none at the last), within 7 km up to zoom 14 and half of that with each zoom, never under 2.5 km. A model under
  25 m wide and under 20 m high stands only from zoom 15. They come four at a time (two on a phone), the next handful when the last one stands, a large one before a small one up
  to twice as far away; what is far away goes. A change of light reaches the models that stand at once, also while the page waits for the map to draw a handful that has just come (mended with task M14). Until a model stands, and when it is not loaded, Mapbox's plain building stays in its place. A visitor who looks at old Nicosia only
  must not load more than 8 MB of models: a test adds them up. It takes Mapbox's buildings under the models that stand out of
  `blocks` and `houses` (`HOUSES.filter`). It looks for them when the map rests or a move ends, and for a model that stands and was never looked under as soon as the tiles are there: with 25 models coming in old Nicosia the map does not rest for a long time. What the basemap itself still draws there (a low block for each building, a model for a well-known one, a tree) is cut out inside the
  model's outline by the layer `models-clip`. Blender builds the files: `tools/landmarks/build.py`, one function for each landmark, on the shapes in `shapes.py` and the kinds of building in `kinds.py` (church, Gothic church, mosque, yard building, town house, mansion, office of the British time, office or court round a yard or without one (`civic`), tower block, watchtower; `broken()` is a wall of a ruin with an uneven upper edge, `apse()` a round or many-sided east end; for ancient sites `theatre()` is a half bowl of seats, `shelter()` a roof on posts over an excavation, `pillars()` a row of columns of which some are stumps, `footings()` the low lines of walls that are left, `steps()` a flight of steps, and `start(name, stone='salamis')` gives all buildings of one city the same stone; `block()` is a plain building on any outline with a flat roof behind a low wall and rows of small windows, for the wings of a manor or a bath house). The outlines are in
  `outlines.txt` (OpenStreetMap, ODbL): a ring, a line (`l`, the aqueduct) or a single point (a column). The ground a model stands on (`hide` in `models.json`) is that ring, 2 m to both sides of the line, or 2.5 m around
  the point. The city walls are plain extrusions, because one stiff model cannot follow the ground over 1.6 km. A castle on a rock cannot either: such a landmark is several files. Its own file stands at `stand` (or at `at`, where the pin is), each of its `pieces` (`id`, `at`) at a place of its own, on the ground that the map has there, and its curtain walls and wall towers are `walls`: flat rings with a height, drawn like the town walls. The pieces come and go with their landmark, share its card, its name and its line in the search, and are not counted as landmarks; together they stay under 400 KB. The skill `add-a-3d-model` says how to add one; `docs/cyprus-3d/models-report.md` has every model of M6, its sizes and what is estimated.
- Journeys: `3d/journey.js` is the panel "From here to there" and, in a worker of its own, the search. The same file is both: without a `document` it is the worker. The page sends
  `{from, to, at, delays}`, the worker loads `data/buses/` itself (first the operators with a line within walking reach of the start or the end, and only when that finds no way the ones a chain
  of lines can reach), and answers with up to three ways. The rules are in `RULES` at the top of the file and the panel prints them from there: up to three changes, 1 km on foot at the ends,
  400 m between two stops, a walk is the straight line times 1.3 at 4.5 km/h, two minutes for a change. Delays come from `LAYERS.buses.delay`, only while the Buses layer is on; "Leave now"
  switches it on. "Where I am" asks the browser when it is pressed and is kept nowhere: the address says `me`, never the place. The address keeps the rest (`?from=lat,lon,name&to=…&at=…&way=1`).
  Its five layers and two sources are on the map only while the panel is open: an empty layer is not free in a browser that draws in software, and the timed tests felt it.
  `LAYERS.buses.journey` has `now` (its clock), `ways()` (the last answer) and `rules`. `SEARCH.find(text)` of `3d/search.js` finds the places, `LAYERS.buses.ride(bus)` of `3d/ride.js` starts
  "Ride along". Tests: `tests/cyprus-3d/journey-test.js` (the search alone, with the made-up net of `journey-net.js`) and the tests named "journey" in `test.js`.
  `tests/cyprus-3d/journey-measure.js` runs real pairs on the real timetables. `docs/cyprus-3d/journeys-report.md` has the numbers, ten checked journeys and what is simplified.
- Vehicles and the ride: `3d/ride.js`. It asks `LAYERS.buses.where(bus, time)` and `.next(bus, time)` where a bus is, by GPS (`gps` on the bus) or by timetable. The camera is Mapbox's free camera. The models come from `tools/vehicles/build.py`.
- TV view (M15): `3d/tv.js`, the button "TV" among the places, the key T, or `?tv` in the address (for a screen on a wall: it starts with the page). It has no camera of its own. A shot is a
  ride of `3d/ride.js` or a place shown the way `3d/tours.js` shows a stop, and `tv.js` only decides what comes next. `docs/cyprus-3d/tv-report.md` has the shots, the memory after eight
  hours and what Mapbox's terms say about films. The tests are named "tv:".
  - For it `ride.js` has `RIDE`: `RIDE.bus(b)`, `.ship(v)`, `.plane(f)` start a ride as the buttons in the cards do, `RIDE.can` is what those buttons ask first, `RIDE.view(name)` chooses
    behind, front or above, `RIDE.who()` says what is ridden with now (`{item, view, words}`) and `RIDE.stop()` lets go. And `tours.js` has `LAYERS.landmarks.shot`: `visit(stop, fly, padding)`
    goes to a stop (`{c, view}`) by the tour's flight or by a jump and resolves when it is there, `settle()` jumps there once more when the height of the ground has come, `turn(rate)` goes
    round it, `leave()` ends it. No panel, no text, no voice; a tour that runs ends first.
  - The programme is live, place, live, place, weather, place. Live is a bus (one that reports by GPS before one by timetable), a ship faster than 3 knots seen in the last 15 minutes, or an
    aircraft whose position is under 10 minutes old, in turn, within 31.9–34.8° E and 34.3–35.9° N; no military aircraft. A place is a landmark (once round it in 24 seconds), a harbour, a
    village at 300 m or more, or one of the page's own views of the towns. Weather is a place of the layer "Weather" with rain, or, while the sun stands between 10° above and 3° below the
    horizon and goes down, a coast from which the sea is open towards it. Whatever is missing gives its turn to a place. A shot lasts 14 to 24 seconds.
  - Never the same one twice within 15 minutes. When nothing else is left, the shot that is on stays.
  - North and south alike: `3d/tv.json` (OpenStreetMap, `tools/tv.py`, 42 kB, asked for when the TV view first starts) has the middle line of the UN buffer zone. Shots on land are counted
    on each side, and the next place comes from the side that has had fewer; buses report only in the south, so a place in the north follows them. The line is a guess where the zone has a gap
    (at Dhekelia) and where it bulges (Athienou, Louroujina). Places on or within 400 m of the ground of `3d/districts.json` are not in the file.
  - A flight only to a place within 12 km of the middle of the map. Otherwise the picture fades to dark (under Mapbox's mark and credits, which stay), the page waits for the tiles, four
    seconds at most, and fades back. Tiles that are only slow: another shot, and from then on each shot is shown as far as it has come after its four seconds. A tile that fails, twice, or a
    browser that is offline: back to the last good picture, standing still, and the line says so; one HEAD request to our own site, first after 10 seconds and then less often, tells when to go on.
  - The panels go (`body.tv`). One line says what is on, how old it is and where it is from; our line of credits and Mapbox's mark and credits stay, also during a ride. While it runs the light
    is "Now" and the layer "Buses" is on; both are given back. T or Escape ends it, and so does any touch of the map; the arrow keys take the next or the last shot, Space holds.
    With reduced motion nothing flies, turns or rides: still pictures that fade.
  - `TV.speed` runs its clock faster (60: an hour in a minute), `TV.now()` says what is on, `TV.shots()` lists the last 200. `node tests/cyprus-3d/tv-measure.js` runs eight hours on such a
    clock and prints the memory; `node tests/cyprus-3d/tv-look.js folder` runs it on the real map and takes pictures (keep them out of the repository).
- The map library swaps the object behind a source of the type `model` a moment after it was added, and it cannot say what lies under the mouse in such a layer. So call `map.getSource()` every
  time, and keep such layers out of `ids`.
- Cars: `3d/cars.js`, from zoom 15, up to 400 near the middle of the map (150 on a phone, times `SPEED.share`). It reads Mapbox's traffic lines in sight (`congestion`, `class`), in memory only, puts the
  pieces from several tiles together into roads, and lets cars drive along them: speed and number by the kind of road and its traffic, which is our guess (the tables at the top of the file), the
  number also by the hour of the day in Cyprus (`LAYERS.cars.now`, for the slider of M4). **In Cyprus Mapbox's traffic lines run against the traffic**: where people drive on the left it turns
  them round, so that a positive `line-offset` is right everywhere. So the cars drive against the line and keep to its right, which is the left of the road, and the layer `traffic` has a positive offset.
  A car follows the one in front, follows a bus that drives, and goes round one that stands. All cars are one mesh drawn once for each car, in a layer of our own (`type: 'custom'`); Mapbox cannot be
  asked what lies under the mouse there, so a click looks for the nearest car itself. While cars move the map draws every picture and never comes to rest (`idle`): a feature that waits for
  `idle` must also listen to `moveend`. `LAYERS.cars.still = true` makes them stand, as reduced motion does: `look.js` sets it for its picture. `LAYERS.cars.list()` says where each one is,
  `LAYERS.cars.last` what the last picture cost. `docs/cyprus-3d/cars-report.md` has the numbers and what is guessed. The tests are named "cars:".
- Life on the island (M14): `3d/life.js`, one row, "Life on the island: drawn, not observed", on from the start, from zoom 15. `3d/life.json` (OpenStreetMap, made by `tools/life.py`, about 390 kB) is asked
  for when the map first comes nearer than zoom 14 with the layer on: the outlines of 3,871 pools, 4,631 single trees outside woods and orchards, 205 lines for rows of umbrellas on 52 sandy beaches
  within 300 m of a hotel, 1,437 berths at the piers of 19 marinas and boat harbours, the six salt lakes of Larnaca, and `bare`: ground on which nothing of home life is drawn (military land,
  industry, quarries, airfields, cemeteries), which does not say what is what. Nothing is drawn on military land, and nothing names it.
  - Roofs: `housesWork()` in the page hands every house to `HOUSES.roofs()` with all its pieces, the height of its roof and whether the miniature gives it tiles. A flat roof of a house or a small block
    gets one heater (85 in 100 do), a block of flats 2 to 12; none on a church, a mosque, a shed, a tower (over 45 m), a hall (over 2,500 m²), a landmark of ours or bare ground. Which roof, and where
    on it, follows from the building's number and the box round all its pieces alone: the same roof has the same heaters every time. While the layer is off `HOUSES.roofs()` gives nothing, and the
    houses are built as before. When the file has come, or the layer is switched on, `HOUSES.roofless` asks `housesWork()` for the roofs alone: the houses in sight are gone through once more,
    and Mapbox is not handed them again.
  - The seasons are the calendar's, by the date in Cyprus (`LAYERS.life.now`, which is the hour that the map shows): umbrellas from May to October, salt on the lake from June to October and water
    from November to May, flamingos from November to March. Nobody measured the lake or counted the birds, and the cards say so.
  - Heaters, umbrellas, palms, trees and flamingos are one mesh of seven small shapes in a layer of our own (`type: 'custom'`), each shape drawn once for all of its kind: seven orders to the
    graphics chip. Their places go to the chip when the view has changed, never in every picture. They are drawn larger than life, as the cars are (a heater 1.7 times at zoom 15, a flamingo 9 times).
    Only flamingos move, and they move in the chip: the layer asks for the next picture only while a flying one is in reach, and never with reduced motion. The boats are `3d/models/ship-sail.glb` and
    `ship-small.glb` in a `model` layer on GeoJSON, which Mapbox draws in one go each. Pools, their glow and the lake are plain areas.
    A change of light changes the colour of the pools and their glow and nothing else. No property of the boats is set then, and their filter only when it differs: for a `model` layer Mapbox
    answers either by reading every boat anew.
  - A click on a pool, a lake or a boat is the page's own; what stands in our own layer is found by the layer itself, the nearest within 16 pixels. Every card says what is real (the place, from
    OpenStreetMap) and what is drawn. `LAYERS.life.list()` says what is drawn now, `LAYERS.life.last` what the last look cost, `LAYERS.life.still = true` stops the flamingos for a picture.
  - With `SPEED.share` at a half or a quarter, every second or fourth heater, umbrella, tree, flamingo and boat is drawn, always the same ones. `docs/cyprus-3d/life-report.md` has the numbers and
    what is guessed. The tests are named "life:", and `tests/cyprus-3d/life-test.py` runs `tools/life.py` on a made-up island.
- Every district with its own look (M17): `3d/districts.js`, one row, "Houses by district: the look is a guess from the place, not a picture of the house", on from the start. `housesWork()` in the
  page asks `HOUSES.district()` for the look of every house and hands Mapbox what it says: the shape of the roof, the colours of wall, roof and shutters, and whether the house has windows at all.
  `docs/cyprus-3d/districts-report.md` has the rules, the numbers and where the rules get it wrong. The tests are named "districts:".
  - The rules, the first that fits, the same on both sides of the buffer zone, and never a list of single buildings: (0) on the ground of `3d/districts.json`: no look, a plain block without
    windows, nothing of ours on it, no card; (1) higher than 40 m: tower; (2) an industrial kind, or a plain building on Mapbox's industrial land: shed; (3) inside the walls of Nicosia or Famagusta
    (the line round the pieces of wall in `3d/models.json`): walled; (4) ground at 500 m or more: mountain; (5) flats, a hotel, or 9.5 m and more: flats; (6) the rest: plain. A church, a mosque or a
    school wears the colours of its district and nothing more. `LAYERS.districts.rule()` and `.look()` are the rules as plain functions, for the tests.
  - `3d/districts.json` (OpenStreetMap, made by `tools/districts.py`, 94 kB) is the UN buffer zone and military land on both sides of it, as outlines that do not say which is which. It and
    `3d/models.json` are asked for when the map first comes nearer than zoom 14 with the row on. Until both are there, when one fails, and while the row is off, the houses are exactly what they
    were before this task.
  - A colour is one of seven or so of its look, a little lighter or darker (at most 4 in 100), both by the building's number: the same house has the same colours every time.
    Windows are lit at night as before; only by day do shutters and glass have a colour of their own.
  - What it costs: Mapbox's engine paints the windows on the walls and builds the roofs. A flat roof is about 17 triangles for a house, every other roof about 50. Every roof that had a rim
    (`parapet`) is flat now. That pays for the small things: a bay window, a balcony, a yard wall, a wide door, and for a block of flats a balcony and an awning on each floor, a dark band round
    the ground floor, four columns and one or two cars. Each is a box of about 12 triangles in the source `districts`, drawn by a second `building` layer in one go. They stand round the houses
    within 400 m of the middle of the map, at most 1,500 of them (500 on a phone, times `SPEED.share`), and are found again when the middle has moved 70 m; Mapbox is not handed the houses again
    for that. Below zoom 15 there are no houses of ours, and the plain layer `blocks` differs by colour alone: glass for what is higher than 40 m, sheet metal for an industrial kind.
  - The block of flats stays whole behind its dark ground floor, because the layer `blocks` stands inside every house and would fill a gap.
  - The map has most village houses 3 m high, and a tiled roof that must fit into 3 m leaves no wall to see. So the tiled roof of a house under 5.2 m is drawn on top of its walls, at most 2.2 m
    above what the map says (`rise`). The card of such a house says so. Flat roofs and houses of two floors are as high as the map says.
  - A click that finds nothing else checks the rendered house first, then `blocks` if it finds no house. The card names the rule and separates the map's outline and height from the guessed appearance.
- The countryside (M9): `3d/nature.js`, three rows, all on from the start. `docs/cyprus-3d/nature-report.md` has the numbers and what is guessed. The tests are named "nature:", and
  `tests/cyprus-3d/nature-test.py` runs `tools/nature.py` on a made-up island.
  - "Woods and orchards", from zoom 14.5: the page reads `landuse` of Mapbox Streets v8 in sight (`class` wood, `type` orchard or vineyard), in memory only, and draws up to 4,000 trees
    (1,000 on a phone, times `SPEED.share`), the nearest to the middle of the map. A tree stands on a crossing of a net that lies over the whole island: 11 m for woods, 8 m for orchards,
    rows 5 m apart with a vine every 2.5 m for vineyards; the rows of a field run one of eight ways, by the field's number. From afar every second, fourth or eighth crossing of the same
    net has its tree, so a tree never moves and a tree that stands from afar stands from near. Pines above 450 m, pines and round trees below, round trees in orchards, short green rows
    in vineyards. None on a road or a railway, within 5 m of a building, or in a block of 100 m with eight buildings or more (there the basemap has a few trees of its own). They are
    drawn larger than life, 2.3 times at zoom 14.5 and 1.1 times from 17.5. Trees have no card; the row says "trees drawn where the map shows woods and fields".
    The work is one function with pauses, done in pieces of 4 ms like the houses. `LAYERS.woods.list()` says what is drawn, `.last` what the last look and the last picture cost,
    `.look()` looks at once (for the tests).
  - "Wind turbines": `3d/turbines.json` (OpenStreetMap, `tools/nature.py`). A dot at every zoom, and from zoom 11.5 the model `3d/models/turbine.glb` (Blender, `tools/turbine.py`: mast,
    head and rotor are nodes of their own) for the nearest 48 (16 on a phone), in a source of the type `model`. `orientation` turns the whole turbine to where the wind comes from,
    `nodeOverrides: {rotor: {orientation: [0, 0, degrees]}}` turns the rotor. The wind is that of the nearest place of the layer "Weather" that has one: a station's reading, a model's
    value, or the forecast of the hour on the slider. Under 6 knots and above 49 a rotor stands; between, it turns 6 to 15 times a minute (15 from 23 knots): our estimate, and the
    card says so. While a rotor that turns is in sight the map draws again and again, at most half of the time; with reduced motion nothing turns.
    `LAYERS.turbines.still = true` stops them for a picture, `.list()` says which stand and how fast they turn.
  - "Lighthouses": `3d/lighthouses.json`. When the light of the map is dusk or night each is lit: a small glow that always faces the eye, in the colour and the rhythm that
    OpenStreetMap gives (`s`: seconds lit, dark, lit, dark ...), steady without one and with reduced motion. A light that changes asks for one picture at that moment, and only if it is
    in sight. Where OpenStreetMap has a point, a white tower is drawn (and the card says that it is drawn); where it has an outline, the basemap's building stands; at Paphos the
    light sits on our own model. `LAYERS.lighthouses.clock` is the clock of the rhythms (a test sets another), `.list(time)` says which are lit.
  - Nothing military: a lighthouse or a turbine on military land has `bare` in its file and no name, number or link. The page shows the light or the turbine, and no dot, no card and
    no line in the search.
  - Trees, towers and lights are one mesh of four small shapes and a square in a layer of our own (`type: 'custom'`, `nature`): five orders to the graphics chip at most. While
    "Woods and orchards" and "Lighthouses" are both off the layer is hidden.
- Smooth: `3d/speed.js`, see "Smooth" below. What is decided when the map is made is in `SPARE` in the page: no smoothing of edges where pixels are small or the quality is low,
  and on a phone 8 unseen tiles of each kind instead of about 30.
- The address keeps the view: `#zoom/latitude/longitude/bearing/pitch`.
- The Mapbox token is not in the repository. The workflow puts it in when it publishes. On any other computer the page asks for one.

## Smooth: what every feature that draws must know
`3d/speed.js` counts the map's real pictures while it moves, and nothing while it stands still. A picture is the time from one to the next as the browser reports it
(`requestAnimationFrame`), counted only if something moved in it, and not during a flight or a zoom, when any computer is busy with new tiles. When the typical picture (the one in the middle) of the last two seconds of movement takes longer than
40 ms, the page leaves one thing out, and waits a second of movement before it counts again. It never puts anything back by itself.

| Step | What goes | How |
|---|---|---|
| 1 | the shadows of the houses | `building-cast-shadows` of the layer `houses` |
| 2 | the farther houses: 2,400 of 6,000 stay, on a phone 1,000 of 2,500 | `HOUSES.most` |
| 3 | Mapbox's own landmark models while the map moves; they are back after a second of rest | `show3dLandmarks` of the basemap. Each change makes Mapbox load those tiles again |
| 4 | some sharpness: ratio 0.75 on a 1× display; above 1×, three quarters of the native ratio clamped to 1–1.5 | the page answers for `devicePixelRatio`, because Mapbox has no switch |
| 5 | our own landmark models. Mapbox's plain buildings come back in their place; pins, names and cards stay, and the row says so | `3d/models.js` |

"Quality" under the layers: **Automatic** as above. **High**: everything, whatever it costs. **Low**: steps 1 to 4 from the start, and no further. The choice is kept in the
browser (`quality`), and so is the step that automatic ended on (`quality-step`): the next visit starts one step better, so a slow phone is slow for two seconds and not
for ten, and one bad afternoon is forgotten after a few visits. Pressing "Automatic" again starts with everything. If the graphics memory runs out
(`webglcontextlost`), automatic goes to step 4 at once. Nothing here ends a ride along or a tour.

| For a feature | |
|---|---|
| `SPEED.level` | 0 (everything) to 5 |
| `SPEED.share` | how much of a decoration there is room for: 1 at steps 0 and 1, 0.5 at 2 and 3, 0.25 from 4. Cars and trees draw that share of what they would |
| `speed-changed` on `document` | the step has changed: draw again |
| `SPEED.moved()` | call it in every picture in which you moved something on a map that stands still (a car, a bus). Then those pictures count too. The camera's own movement counts by itself |
| `SPEED.frame` | the typical picture of the last two seconds of movement, in ms; `null` before the map has moved |
| `SPEED.quality` | `automatic`, `high`, `low`, or `held` |
| `SPEED.hold(3)` | in the console: holds a step until the page is loaded again, to compare steps. The tests hold step 0, because their browser draws without a graphics chip |
| `SPEED.count(ms)` | what the counter calls for each picture. A test calls it to play a slow computer |

A feature draws nothing while its layer is off, moves many small things in one go, asks `SPEED.share` how many, and never calls `houses()`.

## Good views, seen on Mapbox's real data on 26 December 2026
| What | Address |
|---|---|
| Nicosia, Eleftheria Square and the walled city | `#16.2/35.169/33.3608/-8/66` |
| Kyrenia, castle and harbour, the mountains behind | `#15.9/35.3385/33.3203/168/70` |
| Limassol, old port and marina | `#16.1/34.6712/33.042/24/66` |
| Larnaca, Finikoudes | `#16.1/34.9125/33.6365/-35/66` |
| Paphos, castle and harbour | `#16.1/34.756/32.4088/18/66` |
| Famagusta, the walled city | `#16/35.1245/33.9425/-30/66` |
| Platres, a village on the slope | `#16.4/34.8895/32.8655/0/64` |
| Troodos | `#11.3/34.93/32.88/-25/70` |

## Done means
1. All tests pass: `bash tests/cyprus-3d/run.sh`. Each feature added its own. `node tests/cyprus-3d/measure.js` measures the first view, the houses and the memory.
2. No error in the console, on a laptop and on a phone.
3. The page says for every moving thing how old it is and where it comes from.
4. Every source is in `sources.yaml` with its terms, and credited on the page.
5. The first view needs less than 2 MB of our own files. Measure it and report it.

## Decided, and easy to change
| Decision | Why |
|---|---|
| English first, then Greek and Turkish, for every place on the island; in Greek the Greek name first, in Turkish the Turkish one, in Russian the English one | one rule for everyone, on both sides of the UN buffer zone |
| A change of language loads the page again | every feature draws its words once; the view is in the address and stays |
| Miniature look first | the owner wants the small houses |
| No pictures from cameras | no source publishes them |
| Mapbox's search, directions and other services are not used | each has its own price and terms |
| No account, no server of our own | GitHub Pages is free. Map loads are free up to 50,000 a month |
