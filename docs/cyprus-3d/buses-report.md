# Buses on the 3D map: what the timetables hold (task M2)

Since 28 December 2026 the page draws most buses by GPS (`SPEC.md`, "Real positions of the buses"). This report is about the timetables: the departures at a stop, the lines
whose buses do not report, and the times when no positions come.

Everything here is by timetable, not GPS. The numbers come from the seven GTFS zips from the addresses in `sources.yaml`
(all seven carry the version `…20261226063439`) and the finished files dated 27 December 2026. The index records 03:32:35 UTC as their fetch time.
Make the numbers again with `python collector/buses.py --out data --summary`.

## The operators

| Operator (name in its file) | Dates covered | Lines | Stops | Trips in the timetable | Busiest hour | Trips on the road in that hour |
|---|---|---|---|---|---|---|
| NPT, Nicosia (NPT) | 26 Dec 2026 to 26 Mar 2027 | 80 | 1,793 | 33,513 | Thu 7 Jan 2027, 08:00 to 09:00 | 227 |
| EMEL, Limassol (ΕΜΕΛ) | 26 Dec 2026 to 26 Mar 2027 | 90 | 1,409 | 9,408 | Mon 28 Dec 2026, 14:00 to 15:00 | 155 |
| LPT, Larnaca (LPT) | 26 Dec 2026 to 26 Mar 2027 | 37 | 1,044 | 9,307 | Mon 11 Jan 2027, 14:00 to 15:00 | 79 |
| OSYPA, Paphos (ΟΣΥΠΑ) | 26 Dec 2026 to 26 Mar 2027 | 42 | 884 | 3,237 | Mon 11 Jan 2027, 15:00 to 16:00 | 98 |
| OSEA, Famagusta district (ΟΣΕΑ) | 26 Dec 2026 to 26 Mar 2027 | 27 | 450 | 1,772 | Tue 29 Dec 2026, 15:00 to 16:00 | 50 |
| Intercity Buses (INTERCITY) | 26 Dec 2026 to 26 Mar 2027 | 9 | 124 | 931 | Mon 28 Dec 2026, 15:00 to 16:00 | 53 |
| Pame Express, Nicosia park and ride (PAME EXPRESS) | 28 Dec 2026 to 29 Jan 2027 | 1 | 23 | 80 | Mon 28 Dec 2026, 15:00 to 16:00 | 14 |

- A line is all routes with the same number. The files have one route for each direction and each variant: 660 routes that run, 286 lines.
- A trip is one row of `trips.txt`. Most run on many days. Together: 58,248 trips, 1,652,457 stop times, 5,346 different stops.
  353 stops are used by more than one operator, with the same id, name and place in each file. The page shows such a stop once.
- "Busiest hour" is the first clock hour, on any day covered, with the most trips on the road at some moment of it. Where several days tie, it is the first.
- Seen on the page on Monday 28 December 2026 at 08:30:00 Cyprus time: 302 buses including trips at their final second. At 08:30:01: 280 buses (NPT 85, EMEL 65, LPT 35, Intercity 35, OSYPA 29, OSEA 26, Pame Express 5).
  That was the page on the tests' stand-in for the map, with the real seven files. See "Not checked" below.
- The Pame Express timetable ends on 29 January 2027, two months before the others. From 30 January the row of the layer will say "Ended: Pame Express 29 Jan 2027".
- All seven files: zone `Asia/Nicosia`, whole minutes, no `calendar.txt` (every day of service is listed in `calendar_dates.txt`), arrival equal to departure at every stop.
  The latest time is 29:00 (NPT), five in the morning of the next day. No file has a stop north of the UN buffer zone: the northernmost stop is in Kaimakli, Nicosia (35.19° N),
  and there is none in the city of Famagusta. I know of no open timetable for the buses there, so the two sides are not alike in this layer, and the page cannot make them so.

## Three trips against the operators' own pages

| Line | The operator's page says | The timetable file says | Same? |
|---|---|---|---|
| OSYPA 612, from Tombs of the Kings Bus Station, every day | [pafosbuses.com, route 612](https://www.pafosbuses.com/pafos-airport-bus-routes-1/612): 06:50, 08:10, 09:30, 10:40, 11:50, 13:10, 14:10, 15:00, 16:20, 17:00, 17:40, 19:00, 19:40, 20:40, 21:40, 23:00, 24:20. From the airport the last one is 01:00 | Monday 11 and Sunday 10 January 2027: the same 17 departures, the last at 24:20. From the airport the last is 25:00, which is 01:00 of the next day | yes, all 17, and the two after midnight |
| OSYPA 613, from Karavella Bus Station, every day | [pafosbuses.com, route 613](https://www.pafosbuses.com/pafos-airport-bus-routes-1/613): 05:20, 07:25, 09:30, 11:00, 13:00, 16:00, 17:30, 18:30, 19:30, 21:30, 22:30, 23:30 | Monday 11 January 2027: the same 12 departures | yes, all 12 |
| NPT 13 (the operator calls it X13), from Makario Stadium Station | [publictransport.com.cy, Express route X13](https://www.publictransport.com.cy/cms/page/express-route-x13): Monday to Friday 05:15 to 21:15 every 30 minutes; Saturday 05:30 to 22:30 every hour; Sunday 06:30 to 21:30 every hour | Monday 11 January 2027: every 30 minutes from 05:15 to 21:15, but no 06:45 (32 trips, not 33). Saturday 9 January: 05:30 to 22:30 every hour. Sunday 10 January: 06:30 to 21:30 every hour | Saturday and Sunday yes. On weekdays one departure is missing in the file, in each direction (06:45 from the stadium, 07:45 from Solomos Square) |

A fourth, because it differs: Intercity Buses line 25, Nicosia to Limassol, Monday to Friday from Solomos Square. The operator's
[route page](https://intercity-buses.com/en/routes/nicosia-limassol-limassol-nicosia/) lists 27 departures and starts 05:40, 06:10, 06:30. The file has 27 too, and starts 05:30, 06:00, 06:30.
From 06:30 on they agree, except that the page's 14:15 to North Limassol is in the file as 14:10 from the stop Kinyra, not from the square. I could read that page only through a search engine's copy
(my own request to the site failed), and its [newer page](https://intercity-buses.com/en/routes/niclimnew/) showed me only its first three times, the same 05:40, 06:10, 06:30.
The operator says that new timetables apply from 5 December 2026. So the published file is ten minutes off for the first two buses of the day.

In all four cases the raw zip says the same as the finished file: the differences are in what the publisher gives out, not in the collector.

## The files

| File | Bytes | Compressed locally (`gzip -9nc`) |
|---|---|---|
| `index.json` | 57,315 | 13,001 |
| `npt.json` | 912,236 | 235,555 |
| `emel.json` | 465,576 | 161,011 |
| `lpt.json` | 392,092 | 102,264 |
| `osypa.json` | 274,550 | 88,706 |
| `osea.json` | 168,508 | 41,678 |
| `intercity.json` | 150,585 | 32,142 |
| `pame.json` | 4,762 | 2,423 |
| All | 2,425,624 | 676,780 |

The limits are 1.5 MB for an operator and 5 MB together. The largest is 0.91 MB, all together 2.43 MB. The zips hold about 90 MB when unpacked.
If a file ever does not fit, the collector first lets shapes be 6 and 12 metres off, then drops the Greek names of stops, then goes to 25 and 50 metres, and only then
gives up on that operator and keeps its last file. `shapes_within_m` and `greek` in the index say what was used. An operator may only use what the others leave of the 5 MB.

The first view loads no bus data. The static shell is `cyprus-3d.html` (57,121 bytes), `3d/search.js` (12,947) and `3d/buses.js` (24,566): 94,634 bytes. With the [published live.json](https://themurdoc.github.io/levantine-watch/data/live.json) snapshot generated at 02:48:03 UTC on 27 December (431,714 bytes), that is 526,348 bytes before compression, below 2 MB. The snapshot varies and predates this branch's deployment.
The index comes with the first search or when the layer is switched on, the seven operators' files only when the layer is switched on.

## What is left out

To get to these sizes:
- **Half of the shape points.** 382,229 points became 183,033: a point is dropped when the line stays within 3 metres without it. Places are rounded to 0.00001 degrees, about a metre.
- **Every stop time as a row of its own.** 1,652,457 rows became 4,497 patterns of minutes between stops, and for each pattern the times at which a bus starts. Nothing is lost by this:
  every time of every trip can be worked out again.
- **Arrival times.** In all seven files a bus arrives and leaves in the same minute at every stop, so the file keeps one time. If a later timetable has waiting times, the departure is kept.
- **Trips that cannot be drawn:** fewer than two stops with a time, a service that never runs, a route that is not in `routes.txt`, or time running backwards. None in these seven files.
  154 of the 814 routes are in the files without any trip (67 of them EMEL's): they are not lines on the map.

Not needed for the map, so not kept:
- English and Greek labels identifying military sites or units: 16 operator stop rows, 15 distinct stops. The map uses the stop code instead, without dropping the stop or its departures. Check new labels at each feed revision: matching known terms cannot recognise every possible name.
- Fares, the publisher's e-mail, the operators' phone numbers, fare zones, the short codes in `stop_desc`.
- The Greek names of routes and headsigns. After masking, 5,652 of the 5,727 stop rows retain a Greek alias, and the search finds them. The files have no Turkish names.
- The ids of trips, routes, services and shapes. So nothing here can be matched to the real-time feed, which is not used anyway.
- Headsigns of exactly 17 characters. The publisher cuts every headsign there ("Alampra Bus Stati"). For those trips the card names the last stop instead.

Not done on the page:
- The lines are not all drawn. The line of a bus, or of a line found by the search, is drawn in the line's own colour while its card is open. Buses are in our own colour for each
  operator, as the task asks; the colours are ours, not those of the operators' buses.
- A bus that waits at a terminus between two trips is not drawn: the timetable has no trip for it.
- Between stops the marker moves at an estimated pace along the shape. For stops sharing a minute, the marker reaches the last of that group by second 59. When the group includes the terminus, the final stop takes precedence at the published arrival time. These are not measured passing times.
- Departures look through the remaining timetable for five departures. From seven days ahead the card shows the date instead of just a weekday.
- With the layer off, the search finds lines but not stops: the stops are in the operators' files, which are loaded only when the layer is switched on.

## Not checked

- **The real map.** Mapbox refused the token in the work folder for the map's style and tiles (403), so `look.js` made no picture. The buses, stops, cards and the phone layout
  were looked at on the tests' stand-in for the map, which has no fonts: the names of stops and the line numbers on the buses were not seen drawn.
- **A run of the workflow.** It was not started. The collector was run by hand against the seven zips; the weekly rule, the carry-over from the site and a failed download
  are covered by `collector/tests/test_buses.py` with made-up files. The site has no bus files yet, so the first real run downloads all seven.
- **The Intercity page**, read only through a search engine's copy, as said above.

## Recovery and review

The collector asks for each ZIP at most once per week, even after a failed attempt. It normally restores the finished files from Pages. If the index or an operator file fails, the collector can recover it from a compressed copy in `state.json` (1,070,185 bytes of bus state in the local run; the map never requests this file). If state alone is missing, the published index records attempts separately from successful download dates. An empty runner with no accessible state, no accessible files and no working publisher has no copy to recover.

Review on 28 December 2026: replaying the seven local operator files through the Pages recovery path produced the sizes above. A second empty run a week later with every request timing out recovered all seven operator files byte-for-byte from state. No new ZIPs were requested from the publisher. On the test map, 45 buses were still running at 00:00 Cyprus time on 27 March, after the final service date. The row now waits for each operator's last overnight trip before marking it ended. By 06:00 the count was zero and the row reported expiry.

Review on 27 December 2026: the seven real files gave 5,346 distinct stops, 353 shared. At 08:30 on 28 December a 320 × 568 test viewport at night with reduced motion showed five departures from NPT and Intercity Buses at Dionysios Solomos Square. The card used 318 pixels without horizontal overflow. Preparing 302 boxes averaged 4.8 ms across 20 calls on the stand-in map, not a measurement of GPU frame time. At 00:00 on 29 December, 36 trips were active, 22 already under way. A separate synthetic stop north of the UN buffer zone exercised Turkish and Greek keyboard search, not actual northern coverage.
