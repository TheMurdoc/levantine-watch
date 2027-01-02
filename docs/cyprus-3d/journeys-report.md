# From here to there by bus and on foot: report (M12)

Written on 1 January 2027. The timetables are the published ones of `data/buses/`, made on 28 December 2026 from the operators' GTFS files
(CyNAP, CC BY 4.0), valid from 27 December 2026 to 27 March 2027 (Pame Express to 29 January 2027).

## What it does
`3d/journey.js` is one file with two halves. In the page it is the panel "From here to there". In a worker of its own it is the search. The page
sends the two points, the time and the delays it knows; the worker loads the timetables it needs, searches, and sends back up to three ways.
Nothing is sent anywhere else: there is no server and no routing service.

The panel says the rules in its own words: up to three changes, up to 1 km on foot to the first stop and from the last, 400 m between two stops,
a walk is the straight line times 1.3 at 4.5 km/h, and a change needs at least 2 minutes. It also says that every time is a timetable time,
unless a bus reports its place, and then the time begins with "about".

## Numbers
All times are for leaving after 08:00 on Monday 11 January 2027, on an AMD Ryzen 9 6900HX laptop, with other work running on it (load 4 to 6).

| What | Measured |
|---|---|
| Nicosia, Eleftheria Square to Paphos, harbour, warm timetable, in the page's worker on the real page | 28 to 32 ms (three runs) |
| The same, in node (`journey-measure.js`), middle of five | 31 ms |
| The same, the first time (the timetables are read and put in order) | 222 ms in node; 570 ms and 1,769 ms in two runs of the test browser, which draws in software |
| Slowest of the 15 pairs below, warm, in node | 31 ms (Nicosia to Paphos, and Pissouri to Kiti) |
| Slowest seen at any time, warm, when the machine was very busy (load 18 to 35) | 106 ms (Nicosia to Platres, a Sunday) |
| Operators loaded for Nicosia to Paphos | 5 of 7: NPT, EMEL, OSYPA, Intercity, Pame Express. Not LPT, not OSEA |
| Operators loaded for Larnaca to Agia Napa | 3 of 7: LPT, OSEA, Intercity |
| Operators loaded for a journey inside Paphos | 2 of 7: OSYPA, Intercity |
| `3d/journey.js` | 64.5 kB, loaded with the page; the worker starts at the first search |
| Tests | 13 of the search alone (`journey-test.js`), 13 in a browser (`test.js`, names begin with "journey") |

The goal was 300 ms with a warm timetable. It is met with room to spare on this machine. The first search of a visit is slower, because the
files must come over the network (2.5 to 7 seconds in three runs of the test browser) and be put in order once.

"Only the operators that can matter" works in two steps. First the operators that have a line within walking reach of the start or of the end.
Only if that finds no way at all, the operators that can link the two through up to four lines. So a faster way through a third operator's
area can be missed when the first step already finds a way. I found no such case in the 15 pairs.

## What a closed panel costs the map
Nothing, since 2 January 2027. The first version kept its five layers and two sources on the map all the time, empty and hidden. In the test
browser, which draws in software, that was measurable: at street level in Nicosia it drew 16.8 pictures in 8 seconds on average (11 runs),
against 19.2 without the journey script (11 runs). Now the layers and sources are added when the panel opens and removed when it closes:
18.8 on average, 20.5 in the middle of 6 runs, against 20 for the page without the script in the same rounds. The numbers are noisy; one run
of the six was much slower than the rest. It mattered because two older tests measure the clock (the forecast that plays, and the cars that
must have moved after 2.5 seconds) and fail when a picture takes too long. They still fail now and then on this machine without the journey
script at all: the forecast test failed 1 time in 8 with the script and 1 time in 8 without it.

## Ten real journeys: operator checks and gaps
What the page finds first for each pair, after 08:00 on Monday 11 January 2027. "Checked" means I read the departure on the operator's own
page or in the operator's own timetable service. The original checks were on 1 January 2027; the review on 2 January adds evidence for journeys 3 and 5.

| # | From, to | What the page finds | Checked against the operator |
|---|---|---|---|
| 1 | Nicosia, Eleftheria Square to Paphos, harbour | 08:55 to 11:17, one change. Walk 4 min. Intercity 26, 09:00 Solomos Square to 11:00 Karavella. Walk 4 min. OSYPA 610, 11:05 to 11:15 Harbour. Walk 1 min | The origin departures match. The planner boards 610 at Ag. Sofia Church, not the Municipal Market; the time there is not independently confirmed. Intercity lists 09:00 from Solomos Square on weekdays ([Intercity, Nicosia to Paphos](https://intercity-buses.com/en/routes/nicosia-paphos-paphos-nicosia/)). OSYPA lists 610 from the Municipal Market every 20 minutes from 09:25 to 11:45, which gives 11:05 ([Pafos Buses, 610](https://www.pafosbuses.com/pafos-city-suburbs-routes-1/610)) |
| 2 | Nicosia, Eleftheria Square to Limassol, old port | 08:40 to 10:22, no change. Walk 4 min. Intercity 25, 08:45 Solomos Square to 10:16 Molos. Walk 6 min | Matches: 08:45 from Solomos Square, "1 hour and 45 minutes approximately" to the end of the line ([Intercity, Nicosia to Limassol](https://intercity-buses.com/en/routes/nicosia-limassol-limassol-nicosia/)). The file has 10:30 at the New Port |
| 3 | Nicosia, Eleftheria Square to Larnaca, Finikoudes | 08:10 to 09:28, no change. Walk 4 min. Intercity 42, 08:15 Solomos Square to 09:15 Makariou and Filiou Tsigaridi. Walk 12 min | The [full Intercity timetable](https://intercity-buses.com/en/routes/larnaca-nicosia-nicosia-larnaca/) lists 08:15 from Solomos Square on weekdays. I could not see it in the [newer view](https://intercity-buses.com/en/routes/niclarnew/). The arrival is from the file |
| 4 | Larnaca, Finikoudes to Agia Napa, monastery | 08:07 to 09:13, no change. Walk 12 min. Intercity 43, 08:20 Makariou and Filiou Tsigaridi to 09:11 Agia Napa Monastery. Walk 2 min | Matches: 08:20 from the Nikolaidis Building, which is that stop ([Intercity, Larnaca to Agia Napa and Paralimni](https://intercity-buses.com/en/routes/larnaca-ayia-napa-paralimni-paralimni-ayia-napa-larnaca/)). The second way, OSEA 711 at 08:22, is not checked: OSEA's site refused me |
| 5 | Limassol, old port to Platres | 09:14 to 10:28, no change. Walk 2 min. EMEL 64, 09:16 Old Port to 10:25 Pano Platres Village Center. Walk 3 min | The [EMEL route page](https://limassolbuses.com/route-64-lemesos-saittas-troodos/) lists both stops in order. The [operator’s route sheet](https://limassolbuses.com/wp-content/uploads/2024/06/64EN.pdf) agrees on the 09:10 origin departure but gives 09:20 at Old Port, four minutes later than the file. Its applicability in January 2027 is unclear |
| 6 | Paphos, harbour to Polis Chrysochous | 08:37 to 10:07, two changes. OSYPA 611, 08:39 Harbour to 08:43 Tombs of the Kings. OSYPA 618, 08:46 to 08:55 Karavella. OSYPA 645, 09:00 Karavella to 10:00 Polis. Walk 6 min | 645 and 618 match: 645 leaves Karavella at 09:00 on weekdays ([Pafos Buses, 645](https://www.pafosbuses.com/polis-latchi-bus-routes-1/645)), 618 leaves Tombs of the Kings every 15 minutes from 08:15, so 08:45 ([Pafos Buses, 618](https://www.pafosbuses.com/pafos-city-suburbs-routes-1/618)). 611 fits but cannot be checked to the minute: the page gives "08:25 to 10:35, every 10 to 15 minutes" from the other end ([Pafos Buses, 611](https://www.pafosbuses.com/pafos-city-suburbs-routes-1/611)) |
| 7 | Paphos, harbour to Paphos Airport | 08:03 to 08:49, one change. OSYPA 610, 08:05 Harbour to 08:08. OSYPA 612, 08:11 to 08:40 Airport. Walk 8 min | Both match. 610 leaves the Harbour every 15 minutes from 08:05 to 09:05 ([Pafos Buses, 610](https://www.pafosbuses.com/pafos-city-suburbs-routes-1/610)). 612 leaves Tombs of the Kings at 08:10; all 17 departures of the day are the same in the file ([Pafos Buses, 612](https://www.pafosbuses.com/pafos-airport-bus-routes-1/612)) |
| 8 | Larnaca Airport to Larnaca, Finikoudes | 08:18 to 08:48, no change. Walk 3 min. LPT 432, 08:21 Airport to 08:35 Artemidos and Faneromenis. Walk 12 min. Second: LPT 425, 08:30 Airport to 08:47 Apolloniou Kitieos, walk 7 min | Both match to the minute, at both stops, for Monday 4 January, the week the operator's timetable service shows ([Cyprus Public Transport, routes and timetables](https://www.publictransport.com.cy/routes/page/routes-and-timetables)). The third way, 430 at 08:40, I did not look up |
| 9 | Agia Napa, monastery to Paralimni | 08:19 to 08:46, no change. Intercity 43, 08:21 Monastery to 08:41 Paralimni Municipality. Walk 5 min | The bus is the 07:30 from Larnaca, which the operator lists ([Intercity, Larnaca to Agia Napa and Paralimni](https://intercity-buses.com/en/routes/larnaca-ayia-napa-paralimni-paralimni-ayia-napa-larnaca/)). The operator gives no time at the monastery, only the departure. The second way, OSEA 501 at 08:38, is not checked |
| 10 | Nicosia, Eleftheria Square to Kakopetria | 08:13 to 09:52, no change. Walk 3 min. NPT 405, 08:17 Bastion Davila to 09:47 Kakopetria Square. Walk 4 min | The departure matches, the arrival differs by 5 minutes between two weeks. The operator's service shows only the present week: for Monday 4 January, 08:17 at Bastion Davila and 09:42 at Kakopetria Square. The file has exactly that for 4 January, and 09:47 for 11 January, when the Christmas timetable has ended. The week of 11 January could not be read at the operator yet |

These are not ten end-to-end confirmations. For 1, 2, 4, 6, 7 and 9 the comparisons include origin departures or frequencies, not necessarily the boarding stop. For 8 and 10 the comparison is for another week. The departure in 3 is listed; the boarding time in 5 conflicts with the operator’s route sheet.

Five more pairs were run and read, not checked against the operators: Limassol to Paphos (Intercity 56 at 08:14 from Agios Antonios; the
operator lists the 08:00 from the New Port, which is this bus, on its [Limassol to Paphos page](http://intercity-buses.com/en/routes/limassol-paphos-paphos-limassol/)),
Nicosia to the Makario Stadium, Nicosia to Troodos Square (first way at 10:39, two changes), Pissouri to Kiti, and Nicosia to Kyrenia harbour.

## What the checks found
- The operator comparisons above are partial. The 08:15 in journey 3 appears in one timetable view but not the other.
- The file and the operators' pages are not the same list everywhere. Intercity's page has an 18:00 from Larnaca to Agia Napa that the file does
  not have. Its Nicosia to Limassol page starts the day with 05:40 and 06:10, the file with 05:30 and 06:00. Its Nicosia to Paphos page has a
  15:00, the file a 14:45 that starts at the Olympic Swimming Pool. The page shows what the file says. I cannot tell which of the two is right.
- OSYPA's page says line 612 to the airport starts at the Tombs of the Kings bus station, and so does the file. From the harbour its nearest
  stop is more than 1 km of walking away by our rule, so the page changes from 610. A person would perhaps walk.
- Pissouri to Kiti comes out as 10:47 to 16:24 with three changes, west to Paphos first and then back east. It is the first arrival that the
  timetables give, and it looks strange. The page shows it as it is.
- Nicosia to Kyrenia: the published timetables have no stop north of the UN buffer zone. The page says that no stop is within reach of the
  end, and that the timetables it has end at the buffer zone. It does not guess.

## After midnight, Sundays, holidays, the clock change, a timetable that has run out
- A bus belongs to the day its trip started. A trip that started at 23:40 and is on the road at 00:20 is found, because the search reads the
  day before, the day itself and the day after.
- Sundays and holidays are whatever the operators' calendars say for that date. The search asks for the date, not for the day of the week.
- The clock of Cyprus is read for each day on its own, so a bus at 08:00 is at 08:00 on the Sunday the clocks change. The test runs the night
  bus before the change and the Sunday line after it, each at the hour that the clocks show.
- If nothing runs any more today, the page says so and shows the first ways of tomorrow, or of the first day that has one, up to a week on.
- If the asked day is after the last day of an operator's timetable, the page names the operator and the day it ended. Real case: Pame Express
  ends on 29 January 2027, and the other six on 27 March 2027. For Saturday 27 March at 23:00 the search finds nothing. The page then says
  that no way was found for the next seven days, and names the timetables that end within them. For Monday 29 March it names all seven as ended.
- All five are in the tests with the made-up net (`tests/cyprus-3d/journey-net.js`). With the real timetables I ran Sunday 10 January at 23:30
  (first way Monday 04:42, Intercity 26 at 04:50) and the last valid day. The real clock change of 28 March 2027 is
  outside the published timetables. The review also ran the real files on 6 January at 00:01 Cyprus time; this tests the files, not actual operations.

## What is simplified
- "Where I am" is cleared when the panel closes. The shared address uses `me`. Because the address also records the centre of the map,
  automatic framing uses the full walk allowance around a public stop or the other endpoint rather than the exact private point.
  The view can still reveal the general area of a trip. Manually moving the map changes the shared view as usual.
- A walk is a straight line times 1.3 at 4.5 km/h. No streets, no hills, no crossings, no UN buffer zone: two stops on two sides of a
  motorway count as near. The limits (1 km, 400 m) are for the walked length, so the straight line is at most 769 m and 308 m.
- A change needs the walk or 2 minutes, whichever is longer. Nothing is known about a bus that waits for another.
- "Best" is the earliest arrival, where a change counts like 5 minutes. A way is left out if another, counted so, leaves no earlier and
  arrives no later. No two of the three share a bus. A walk all the way is offered up to 2 km, and a bus that is no faster than it is left out.
- Leaving times are rounded down and arrival times up to the minute, so a way shown as 11:17 arrives at 11:16 and some seconds.
- Delays: a bus that reports its place and whose trip the page can tell (M11) moves all its later stops by the delay it has now. It does not
  catch up and does not fall further behind in the search. Buses that are not on the road yet are on time. "Leave now" switches the Buses
  layer on to have the delays, and asks again every 30 seconds.
- The files do not say where a bus only lets people off, or that one bus drives on as another line. So the page may offer a stop where
  boarding is not allowed, and it counts a change where a person stays on the bus.
- Fares are not in the files and not in the page.
- Stops can be found by name only while the Buses layer is on. Otherwise: a place from the search, a click on the map, "Where I am", or
  two numbers like "35.17, 33.36".
- The worker reads its own copy of the timetables. When the Buses layer is on as well, the browser has them twice in memory (the second
  download comes from its cache).
- Trips that run more than 24 hours past the start of their day are not found. The real timetables have none.

## What was not checked
- OSEA (lines 501 and 711): its site answered 403 to me, so nothing of OSEA is checked against the operator.
- EMEL line 64: which Old Port departure applies on 11 January (09:16 or 09:20). See journey 5.
- Intercity line 42: the arrival time at Larnaca, not the 08:15 departure. See journey 3.
- NPT and LPT for the week of 11 January: the operator shows only the present week. I compared Monday 4 January.
- A real phone. The sheet was looked at in a test browser at 390 by 844 and tested at 320 pixels.
- "Ride along" on the real map with a real bus. It is tested with the made-up net, where the first bus is on the road.
- Delays on the real map with real buses. The tests give the page a late bus and check that the way changes.
- The 300 ms on another laptop than this one.

## How to repeat
```
node tests/cyprus-3d/journey-test.js                                  # the search alone, made-up net
NODE_PATH="$WORK/node/node_modules" node tests/cyprus-3d/test.js "journey"   # the panel in a browser
node tests/cyprus-3d/journey-measure.js "" 2027-01-11T08:00           # the 15 real pairs and their times
```
`journey-measure.js` reads `data/buses/` of a checkout that has run the collector, or `$WORK/levantine-watch/data/buses`.
