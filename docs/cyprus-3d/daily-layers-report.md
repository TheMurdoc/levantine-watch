# Five layers that change every day (task M13)

Rain radar, snow on Troodos, water in the dams, earthquakes, shared bikes. Written on 31 December 2026. Every number below was seen on that day,
from the developer's computer in Cyprus, unless it says otherwise.

## The sources: terms, address, how fresh

| Layer | Address | Terms in one line | How fresh on 31 December 2026 |
|---|---|---|---|
| Rain radar | `https://api.rainviewer.com/public/weather-maps.json`, tiles from `https://tilecache.rainviewer.com` | Free for personal, educational and small community use, without a key; a visible credit with a link to rainviewer.com is mandatory; no promise that it answers; tiles up to zoom 7 (https://www.rainviewer.com/api.html) | 13 pictures ten minutes apart. On the real map at 20:43: "picture of 20:40, 3 min ago" |
| Snow | `https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_NOAA20_NDSI_Snow_Cover/default/{day}/GoogleMapsCompatible_Level8/8/101/151.png` | Free and open, no key; NASA asks for an acknowledgement (below) (https://earthdata.nasa.gov/gibs) | One picture a day. The picture of 31 December was there in the evening and clear: snow on about 4 km² round Mount Olympus. 30 December was clear too, 27 to 29 December lay under cloud |
| Dams | `https://dams.wdd.moa.gov.cy/api/data`, through the collector | The monitor states no terms. The Department publishes its daily dam figures as open data under CC BY 4.0 (https://www.data.gov.cy/en/dataset/467) | Readings of 31 December for all 21 dams. Kouris: 45.34 of 115 million m³, 39.4 % |
| Earthquakes | `https://www.seismicportal.eu/fdsnws/event/1/query?format=json&minlat=33.8&maxlat=36.2&minlon=31&maxlon=35.5&limit=500&start={30 days ago}` | CC BY 4.0 with the credit "EMSC-CSEM SeismicPortal, https://www.seismicportal.eu"; no bulk copy of the database; for information only (https://www.seismicportal.eu/terms.html) | 45 earthquakes since 1 December, 41 of them inside the page's box and its 30 days. The newest was of 26 December, the strongest 4.1. The answer may be kept for 15 seconds (`cache-control`) |
| Shared bikes | `https://gbfs.nextbike.net/maps/gbfs/v2/nextbike_cy/gbfs.json`, which names `station_information.json` and `station_status.json` | CC0-1.0, stated in the feed's `system_information.json`; GBFS 2.3; an answer is good for 60 seconds | 323 stations, 303 of them renting, 896 bikes. Every station had reported within the minute |
| The lakes' outlines | OpenStreetMap through `https://overpass-api.de/api/interpreter`, once, into `3d/dams.json` | ODbL 1.0: credit, and what is made from it keeps the licence (https://www.openstreetmap.org/copyright) | OpenStreetMap as of 31 December 2026, 18:14 UTC |

NASA's acknowledgement in full: "We acknowledge the use of imagery provided by services from NASA's Global Imagery Browse Services (GIBS), part of NASA's Earth Science
Data and Information System (ESDIS)." The page's credit line says "Snow: NASA GIBS, VIIRS on NOAA-20" with a link.

All five answer a web page directly except the dams (see below). None needs a key. `docs/cyprus-3d/sources.yaml` has each of them with the day its terms were read.

## The dams: which source, and why not the one in the task

The task named `cyprus-water.appspot.com`. Its terms were read first, as asked: "Use of cyprus-water data and functionality is licensed under CC BY 2.0", fair use, no
guarantee, by Computing at UCLan Cyprus, which takes the numbers from the Water Development Department's website (https://cyprus-water.appspot.com/guide). The terms would
allow it. The data does not: **it stopped on 17 June 2026**. Every later date answers with the figures of 17 June, without saying so. "27 December: Kouris 41.9 %" was a
reading six months old. The Department had 39.4 % on 31 December.

The Department's own page is the better source and is used instead: its "Cyprus Dams Monitor" at https://dams.wdd.moa.gov.cy/, linked from its page "Reservoir Storage"
(https://www.gov.cy/moa-wdd/en/documents/dams-and-off-stream-ponds/reservoir-storage/). One address has 21 dams with capacity and place, the last reading of each month
since 2022 and every daily reading of twelve months (80 kB).

Two things follow from that choice.
- **A web page cannot read it.** The monitor sends no `Access-Control-Allow-Origin` and says `Cross-Origin-Resource-Policy: same-origin`. So `collector/dams.py` asks it,
  once in three hours (its answer allows 100 requests in its window), and writes `dams` into `data/live.json`. The page reads that file anyway. This is the one layer of
  the five that is not "straight from the source", and its numbers are as old as the collector's last successful run, at most a day behind the Department. The row and the
  card always name the day of the reading.
- **Its terms are not written down.** The monitor states none. The same Department publishes the same daily figures in the national open data catalogue under CC BY 4.0;
  that file was last renewed on 7 November 2024. The page credits the Department with a link in the map's credits and on every card, as CC BY 4.0 asks. See "Decisions for the owner".

## Left out because the terms do not allow it

- **The bed of each lake from Mapbox's heights.** The water level would be exact with the ground under the lake. Mapbox's terms forbid taking heights out of its map, and
  nobody publishes the beds. So where the water stands is drawn for the eye from the outline alone (deepest at the wall, shallower towards the banks and the far ends),
  and every card says: "The volume is measured. Where the water stands in the lake is drawn for the eye". The percent and the million cubic metres are the Department's.
- **RainViewer above zoom 7, or kept.** Its free terms give tiles up to zoom 7 and ask to spare its servers. The page asks for the newest picture only, the other twelve
  when somebody presses play, and stores nothing. No tile is in the repository; the tests use pictures drawn by hand.
- **RainViewer for a commercial or large page.** The free terms are for personal, educational and small community use. This page fits as it is. If it grows, see the decisions.
- **A copy of the EMSC's list.** Its terms forbid copying the database in bulk. The page asks for 30 days in one box, in the visitor's browser, and keeps nothing. The collector
  does not archive it. The tests use three earthquakes that are made up.
- **Anything of the Department's monitor besides the numbers**: its texts, charts and design have no licence.
- **Any warning or advice about earthquakes.** Not a licence, but the EMSC's disclaimer and the task agree: the data is "for informational purposes only". The row and every
  card say "not a warning service". No sound, no banner, no colour of alarm, no "what to do".

## Left out for other reasons

- **cyprus-water.appspot.com**: stale since 17 June 2026, see above. It is under `not_used` in `sources.yaml`.
- **nextbike's `free_bike_status.json`**: every single bike with its number and place (947 on 31 December). The task asks for how many stand at a station; the page has no
  use for single bikes and does not ask for them.
- **RainViewer's forecast pictures and its satellite pictures**: the list had none on 31 December (`nowcast: []`, `infrared: []`).
- **Snow outside Troodos.** The picture has a few "snow" pixels on chalk and salt on a clear day. Only the box 32.70-33.10 E, 34.85-35.02 N is whitened.
- **The dams on the dashboard (`index.html`)**: the collector writes them into `data/live.json`, the 3D map shows them, the dashboard does not yet.
- **A dam north of the buffer zone.** The Department lists none, so the layer has none. The row "Dams" does not claim the whole island: the card names the Department. No
  open source with daily readings for the reservoirs in the north was found, and none was invented.

## What each layer does, and what is our guess

| Layer | Asked | Measured | Our guess or drawing |
|---|---|---|---|
| Rain radar (`3d/radar.js`, off) | the list once in 10 minutes | the echo in each picture | An echo fainter than 48 of 255 in opacity counts as no rain. Drops fall when the picture shown has an echo within about 2 km of the middle of the map. A picture older than 30 minutes has no drops, one older than 3 hours is not shown |
| Snow (`3d/snow.js`, off) | 1 to 8 tiles when switched on, then once an hour | the snow index of each 375 m pixel, and what was cloud | "Clear" means four fifths of the land in the box were seen. "Snow" means an index of 20 or more. Both limits are ours |
| Dams (`3d/dams.js`, on) | nothing of its own; the collector once in 3 hours | million m³ in each dam, by day | Where the water stands. The full lake is OpenStreetMap's outline |
| Earthquakes (`3d/quakes.js`, off) | once an hour | place, depth, magnitude, by the institute that the card names | The ring's width in pixels (5 for magnitude 1.4, 22 for 4.1, 62 for 6). The depth line is to the scale of the map |
| Shared bikes (`3d/bikes.js`, off) | numbers once a minute, places once an hour | the bikes at each station | Numbers older than 15 minutes are not drawn |

Nothing is asked while the tab is hidden, and a failed answer waits as long as a good one. `again(layer, ms, ask)` in `cyprus-3d.html` is the one clock for all four.

## Seen on the real map on 31 December 2026 (`tests/cyprus-3d/look.js` and the same with the Department's real readings put in)

- Kouris at `#12.6/34.745/32.925/0/45`: the lake in blue inside a brown rim, the water towards the wall, the row "39 % full on Thu 31 Dec, today", 21 dams.
- Troodos at `#12.2/34.936/32.863/0/45`: a white patch on Mount Olympus, the row "Thu 31 Dec, today: snow on about 4 km²". The radar's line above the places:
  "20:40 · 3 min ago", with the link to RainViewer. No rain over Cyprus at that time, so no echo and no drops were seen on the real map.
- The credits with all five on: "Earthquakes: EMSC-CSEM SeismicPortal · Bikes: nextbike Cyprus · Radar: RainViewer · Snow: NASA GIBS, VIIRS on NOAA-20" above the places,
  each with its link, after the ships' credit; "Dams: Water Development Department. Lakes: © OpenStreetMap contributors, ODbL" in the map's own credits at the bottom.
  With that the map's own credits were three lines high at 1280 pixels and the places stood on their first line: seen in the picture, then mended (the dock now stands on
  top of them from the third line on) and held by the test "the daily layers on a laptop and a tablet". The mended page was photographed again at 1280 pixels, as a
  visitor gets it today, without readings: the places end two pixels above the three lines of credits, the list of layers ends above the places, and the line has
  Mapbox's link "© OpenStreetMap" to OpenStreetMap's copyright page next to the dams' credit. Kouris is then the map's own lake with our outline and the dam's mark.
- Limassol's old port at `#15.6/34.6725/33.043/0/40`: green plates with one, three, four and eight small bikes (eight in two rows), and a "0" on a dark plate for an
  empty station. The row: "1 min ago", 323 stations.
- The island from the side at `#8.3/34.95/33.1/0/68` with the earthquakes on: 41 rings on the ground and the sea, a dashed line down from each to a dot at its
  depth, the deep ones south-west of Paphos the longest. The rings are thin from that far and that flat; from above they are plain. The radar had echoes north-east of
  Karpas, drawn softly over the sea.
- A phone of 390 pixels with all five on: four lines of credit, the radar's line, the places, nothing on top of another.

## Tests

`tests/cyprus-3d/test.js`, named "dams", "earthquakes", "shared bikes", "rain radar", "snow" and "the daily layers": 16 tests. For each source there is one that is
empty (no readings, HTTP 204, no station, no picture, cloud on every day), one that is an error (the file missing, HTTP 500, a request that fails, HTTP 404) and one
that is a week old. Those answers are made by hand in the shape of the real ones, because a test must choose its own clock and its own rain. One test reads the real
answers saved on 31 December 2026 (`tests/cyprus-3d/daily/`, with their terms): RainViewer's list, five of the EMSC's earthquakes, five of nextbike's stations and
NASA's pictures of 28, 30 and 31 December. The snow it expects (16 and 20 pixels, 36 % and 98 % of the land seen) was counted from the files by a second program.
`collector/tests/test_dams.py` reads a trimmed copy of the monitor's real answer of 31 December.
`tests/cyprus-3d/page.js` answers the five addresses from `daily`; without it they fail, so no test reaches a real source.

No older test was changed. The first full run found four of them failing, each for the same reason: a layer that is on adds its credit, and the line of credits
above the places grew. Two things were done about it in the page. The dams' credit went into the map's own credits at the bottom, where the other sources of
`data/live.json` stand (`CREDITS` in `cyprus-3d.html`), so the line above the places is as it was until somebody switches a layer on. And what ends above that line now
makes room for it at any height: the search results on a phone (`--credit`), a card and the tour (`--raised`). The line itself breaks instead of
running under the list of layers. A new test, "the daily layers on a laptop and a tablet", holds that with all five on.
The second full run found two more of the same kind, and again the page was mended, not the test: on a tablet the list of layers now ends above the places when
the map's own credits are three lines high (`--credits-over`), and the dams' credit names OpenStreetMap without a second link to its copyright page, because the
test of the landmarks counts those links. That page is linked from the same line by Mapbox's own credit, and by the landmarks' credit while they are on.

## Two older tests that fail now and then, with and without this task

"forecast on a phone: one line above the places; on a tablet and a laptop it stays clear of the layers and the card" (task M4) failed in the fourth full run ("the
card covers the slider") after passing in the first three. Run three times next to a second browser, as the full run does, it failed once on the commit before this
task (813e11a) with the same words, and not on this branch. It waits 300 ms after opening a card and then measures. It was not changed either.


"forecast: play runs through the 24 hours in about 20 seconds, and touching the map stops it" (task M4) failed in the third full run of 31 December ("the hours it
went through: 3,7,19,24") after passing in the first two. Run alone it failed three times of six on this branch, and three times of six on the commit before this
task (813e11a): "after 2.6 s it stands on +1 h", "the hours it went through: 3,10,15,21,24". It counts how many hours it can see while the slider plays, and the test
browser, which draws without a graphics chip, sometimes needs more than a second for a picture. The test was not changed. One thing was mended on the way: the
earthquakes' depth sheet and its hook into the map's pictures are now there only while that layer is on, so a layer that is off costs nothing.

The fourth full run also failed "the daily layers on a laptop and a tablet", a test of this task: the snow's row came after more than 15 seconds. That one was a fault
of the page and is mended: `3d/snow.js` read its small picture back from a canvas that the browser keeps with the graphics chip, and that waits for the map's own
picture (6 to 16 seconds in the test browser with every layer on). The canvas now stays in memory.

## Not checked

- **Rain drops on the real map.** No rain fell on Cyprus while this was built, so the drops were seen only in the tests, where a made-up picture has rain over
  Nicosia and none over Famagusta.
- **A lake that is full, and one that is nearly empty, on the real map.** Seen in the tests only. On the real map only Kouris (39 %) was looked at.
- **The collector on GitHub.** `collector/dams.py` was run against a saved answer and against the monitor from this computer, not in a workflow: none was started.
  Until `main` has it, the published `data/live.json` has no `dams`, and the row says "no readings from the Water Development Department".
- **A real phone, and a computer with a graphics chip.** The test browser draws in software. How smooth the radar plays there says nothing about a real one.
- **Snow under cloud on the real map.** 30 and 31 December were clear. The saved pictures of 27 to 29 December are cloud all over and were read by the same code.
- **Whether RainViewer's "small community use" covers this page.** That is theirs to say.

## Decisions for the owner

1. **The dams' terms.** The monitor has no written terms. The page uses its numbers with the credit that the Department's open data licence (CC BY 4.0) asks for. Ask the
   Department (the catalogue names a contact), or switch the layer off until it answers: `on: false` in `3d/dams.js` and the line in `collector/collect.py`.
2. **The collector asks the monitor eight times a day** once this branch is on `main`. No limit or schedule in `live.yml` was changed.
3. **RainViewer** is free for personal, educational and small community use. If the page becomes commercial or large, it needs their agreement or another radar.
4. **The limits that are ours**: the echo of 48, snow from an index of 20, clear from four fifths, 15 minutes for the bikes, 30 minutes for the rain drops. Each is one
   number at the top of its script.
5. **The dashboard** does not show the dams yet. Say if it should.
6. **Where the dams' credit stands.** In the map's own credits at the bottom (on a phone behind the "i"), like the weather's and the aircraft's, not in the line above
   the places, which stays for the sources whose terms ask to be in sight. Its "© OpenStreetMap contributors, ODbL" is text; the link to OpenStreetMap's copyright
   page in that line is Mapbox's. If the lakes should carry their own link, the test "landmarks: on from the start" must count the landmarks' link another way.
