# How late a bus is, and when it will be at the stop (task M11)

The positions of the buses come from [cyprusbus.info by Roman Iakimenok](https://cyprusbus.info). They name a line and a route, but no trip and no delay.
So the page works out which trip of the timetable a bus is driving, and from that how late it is and when it should be at each stop. It says "about", because
nobody measured it. Where it cannot tell the trip, it says nothing.

**Read this first.** The numbers below are from Tuesday 29 December 2026, 21:06 to 22:44 Cyprus time. That is a working day, but a late evening in the week
between Christmas and New Year: 168 buses at the start, 79 at the end, empty roads. The task asks for busy traffic. A recording of a morning has still to be made,
see "Left out".

**Pre-publication review, 30 December 2026, around 01:45 Cyprus time.** Both sources answered: seven positions, seven operator vehicles and two trip updates.
With all seven published timetables the page drew seven GPS buses, offered no delay estimates and dropped all seven after a simulated 181 seconds.
This is not a busy-traffic validation. The evening percentages below are from the original run, not a replay of the reviewed code.
Coverage in that table is among comparable bus observations, not all GPS reports. Correctness compares route and start, not a unique GTFS trip ID.
Before publication, repeat the comparison in busy weekday traffic for at least 30 minutes and check the 95% threshold.

The review fixed expired bus cards, keyboard focus on refreshed credits and duplicate timetable markers when more than two trips fit.
Each bus now has its own unmatched slot at the same cost, so a large batch of idle buses does not compete for identical slots.
The recorder now counts its 31 seconds from the actual operator request, not from before a possibly slow positions request.

## What the page does now

| Where | What |
|---|---|
| Card of a bus by GPS | A row "Timetable": "about 5 minutes late, on the 22:00 from Dionysios Solomos Square D", "on time" (up to one minute off), "about 2 minutes early", or "on time: it waits at … and leaves at 21:30". Each next stop has a time, "about 22:16". Without a sure trip the row is missing, and the text says why |
| Card of a stop | A departure whose bus is known shows the expected time and "by GPS, about 5 minutes late". The others say "by timetable". A bus that has passed the stop is gone from the list, also before its time. A late one stays in the list after its time. The open card follows the buses. Without any bus by GPS the card is exactly as before |
| The map | A trip that a reporting bus explains is drawn once, by GPS. A trip of the same line that no reporting bus explains is drawn paler where the timetable puts it, as on the other lines |
| `LAYERS.buses.delay(bus)` | Seconds late, less than zero is early, or `null`. Takes a bus of `LAYERS.buses.items`. For a bus by timetable (`{op, t, start}`) it answers for the bus that drives that trip |
| When the positions stop | A bus is gone 180 seconds after its last report. With it go its delay, its rows "by GPS" on an open card, and the timetable draws its trip again |
| Credit | "cyprusbus.info by Roman Iakimenok" as before in the list of layers, at the bottom of the map, in the map's credits and on the card of a bus; now also on the card of a stop that shows a time by GPS |

Seen on the real page on 29 December 2026 at 22:16 (`look.js`, zoom 14.2 from above): at the stop "The Mall of Cyprus - Verginas" three departures by GPS (line 3 about 5 minutes
late, line 47 on time, line 26 about 4 minutes late) and two by timetable; the card of that line 3 said "about 5 minutes late, on the 22:00 from Dionysios Solomos Square D".

## How a trip is found

1. **Where the bus is on its route.** This was there before: `b.p` is the route's pattern, `b.s1` the metres along it at the time of the report, `b.seen`.
2. **Which trips could it be.** All trips of the route with the same line number and the same long name (that is the direction), of yesterday's, today's and tomorrow's
   timetable, so that a trip after midnight is found.
3. **How late it would be on each.** The time of the report minus the time at which that trip should be at this place (`knot()`, read backwards). At its first stop
   (within 150 m, a station is large) before the time of the trip the bus waits: it is not early, it is on time.
4. **All buses of the route at once.** Each bus gets one trip and no trip gets two buses, so that the whole is as little early or late as possible (the Hungarian
   method). The price of a bus on a trip rises faster than its delay, so the buses keep the order of their trips: they seldom overtake each other.
   A minute early costs as much as 1.4 minutes late, a minute of waiting at the first stop as much as a minute late.
5. **Is it sure?** An answer is given only if all of this holds:
   - the bus is at most 5 minutes early and 30 minutes late, or waits at most 10 minutes for its time at its first stop;
   - no other answer for the whole route is nearly as good, and no other trip is nearly as good for this bus alone. "Nearly" is a price of 3: about 13 minutes
     more late, or 10 minutes more early. For this question a trip counts up to 20 minutes early, 45 late and 40 of waiting. So a bus that is on time for one
     trip but could be the next one running 10 minutes early gets no answer;
   - it is on a road of the route that the feed names for it. A bus that still drives the end of its trip before, in the other direction, is often named for the next one already;
   - it was not first seen at its last stop, and it has not stood still on the way for five minutes before a trip was sure. A parked bus fits one trip after the other as the clock goes on.
6. **Staying with it.** A bus that was sure keeps its trip, once it has left its first stop, until another trip fits better than its own. At the first stop there is
   no such loyalty: a bus there may just be parked.
7. **The delay** is the middle one of the last three reports on that trip. At its last stop it stays as it was on arrival.
8. **Never the same trip twice.** The trip that a bus gets is not drawn by timetable, sure or not. Neither are other trips nearly as good for that bus.
   A bus that is not on any road of its line hides the timetable's buses of the route it names, as before M11.

## Measured against the operators' feed

How: `tools/buses/record.js` wrote down, side by side, what the page gets from cyprusbus.info (once in 20 seconds) and the operators' GTFS-realtime feed (once in
31 seconds intended; the original recorder could poll sooner after a slow positions response; number plates are thrown away before anything is written). `tools/buses/measure.js` then runs the page's own `3d/buses.js` on the recorded positions
at the recorded moments, and compares each bus with the operators' vehicle of the same number: the trip by its route and start time, the delay with the operators'
delay at the next stop. Timetable: the files on the site, made on 29 December 2026 at 17:33 UTC from the version `…20261227062407`.

**Tuesday 29 December 2026, 21:05:52 to 22:43:36 Cyprus time (97.7 minutes).** 284 answers with positions, 187 from the operators, none failed. 278 moments compared
(the first two minutes only let the page settle). A report was 36 seconds old in the median when the page got it, 55 at 90%. Four of ten buses stood still.

| | All 97.7 minutes | 21:06 to 22:09, the rule was made on this | 22:09 to 22:44, not looked at before |
|---|---|---|---|
| Buses reporting, on average | 124 | 140 | 94 |
| On a route we know | 96.6% | 96.0% | 97.9% |
| Of these the operators name a trip | 97.7% | 97.6% | 97.8% |
| **Buses that get an answer** | **21,447 of 32,390 (66.2%)** | 15,364 of 23,304 (65.9%) | 6,083 of 9,086 (66.9%) |
| **Of these answers, the operators' trip** | **21,370 of 21,447 (99.6%)** | 15,296 of 15,364 (99.6%) | 6,074 of 6,083 (99.9%) |
| The same, judged at that very moment only | 99.4% | 99.3% | 99.9% |
| **Delay off, right trips: median** | **0.5 min** | 0.5 min | 0.5 min |
| **Delay off, right trips: at 90%** | **2.6 min** | 2.4 min | 3.2 min |
| Delay off, only buses on their way: median and 90% | 0.4 and 1.6 min | 0.4 and 1.5 min | 0.4 and 2.1 min |

- A count is one bus at one moment. 156 different buses got an answer at some moment; 144 of them always the right trip, 2 never.
- "Judged at that very moment" is stricter than fair. The operators give a bus at the terminal its next trip at some moment, sometimes only as it leaves. So an answer for a
  bus at its first stop also counts as right if the operators name that trip at some moment until five minutes after its time (41 such moments). One case of each
  kind: line 32 of EMEL, the page said "waits for the 21:10" while the operators still said 20:50; the bus left at 21:11 and they changed. Line 47 of NPT, the page said "waits for the
  21:30", the bus did not leave, and the operators had named the 22:00 all along: wrong for 35 moments, the largest single error.
- By kind: on its way 16,963 of 16,984 right (99.9%); waiting at its first stop 1,170 of 1,210 (96.7%); at its first stop after its time 327 of 335; at its last stop 2,910 of 2,918.
- The delay at the first and last stop is far from the operators' because their own figure is odd there: for a bus that waits 50 minutes for its trip they say "3,004 seconds early".
  On the way the page's delay on the operators' trip and the operators' own agree to 8 seconds in the median (40 seconds less to 62 more for 8 of 10): the timetables are the same.
- The buses under way were 0.7 minutes late in the median, 3.0 minutes early at 10% and 5.5 minutes late at 90%.

Why a bus gets no answer (all 97.7 minutes, of 32,390; in brackets how often the page's best guess would have been right):

| No answer because | Share | Best guess right |
|---|---|---|
| More than 5 minutes early, 30 late, or more than 10 minutes before its time at the first stop | 14.1% | 92% |
| First seen at its last stop | 10.1% | 79% |
| Another trip is nearly as likely | 5.6% | 52% |
| No trip of its route fits at all | 3.4% | 0% |
| Standing on the way, on the road of another route | 0.4% | |

### When the bus really was at the stop

This is what a visitor at a stop sees. The time on the card (the timetable's time plus the delay of the moment) against the moment when the bus, by its own later
reports, really passed the stop. Next to it, how far the timetable alone was off for the same stops. All 97.7 minutes.

| The stop was | By GPS off: median | at 90% | Timetable alone: median | at 90% | Times |
|---|---|---|---|---|---|
| up to 5 minutes ahead | 0.6 min | 2.0 min | 2.4 min | 6.1 min | 68,162 |
| 5 to 10 minutes ahead | 1.4 min | 3.3 min | 2.6 min | 6.6 min | 49,443 |
| 10 to 20 minutes ahead | 2.3 min | 5.1 min | 3.0 min | 7.3 min | 61,268 |
| ahead of a bus that still waited at its first stop | 2.4 min | 5.8 min | 2.4 min | 5.8 min | 16,631 |

For a bus that waits at its first stop the card says the timetable's time, because such a bus is not early. Those buses then came 2.0 minutes later than said in the median.

### How rule 1 was made stricter

The rule as the task words it (the best answer in order, 5 minutes early to 30 late, no answer where a second one for the route is about as good) gave **82.7% answers and 86.2% right trips** on
the first six minutes. That is below 95%. The reasons, each seen in the recording, and what was changed:

| Seen | Made stricter |
|---|---|
| By the operators' own trips, 18% of the buses under way were more than 5 minutes early this evening (EMEL 42%, OSEA 30%, Intercity 26%, OSYPA 14%, LPT 13%, NPT 3%). A bus that looks on time for one trip can be the next one, early | Another trip counts as a doubt up to 20 minutes early and 45 late, though an answer is given only within 5 and 30 |
| All nine buses of EMEL's line 30, every 10 minutes, were one trip later than the page said: by the operators 3 to 10 minutes early, by the page 0 to 7 minutes late. In order, and wrong together | Another trip must also be clearly worse for the bus alone, not only for the route as a whole. A line every 10 minutes gets almost no answers |
| The operators give a waiting bus its trip up to 50 minutes ahead. The next departure is often another bus's | An answer only up to 10 minutes before the time; no loyalty at the first stop |
| A bus stood 85 m from its first stop and looked under way | The first and the last stop are 150 m wide |
| A bus parked 100 m before its last stop fitted the next trip 25 minutes later | No new trip for a bus that has not moved for five minutes on the way |
| A bus on the road of the other direction, named for its next trip | No answer on another route than the feed names |
| A bus without a likely trip pushed the others onto worse trips, because "no trip" cost too much | "No trip" costs as much as 35 minutes late, at a first stop as 25 minutes of waiting |

The same recording to 22:09 with a looser rule, to show what the strictness costs:

| "Nearly as good" is a price of | Answers | Right trips |
|---|---|---|
| 3 (in the page) | 66.0% | 99.6% |
| 2 | 69.6% | 97.7% |
| 1 | 72.2% | 96.9% |

And with 15 minutes early allowed instead of 5 (`EARLY=900`), all else the same: **78.6% answers, 99.6% right**. The page keeps 5 minutes, because the task says so. See "Decisions".

## What the page does not know

- **The trip of every third bus.** It then shows the bus by GPS without a delay, and its departures by timetable.
- **Which bus at a terminal drives which departure.** It takes the next departure within 10 minutes for a bus that stands there. That was right 96.7% of the time. When it is
  wrong, the stop's card says "by GPS, the bus is at its first stop" for a departure that this bus will not drive.
- **Whether a line as a whole runs early.** Where trips follow each other closely, a line that is early together looks like the trips before, on time. The page then mostly says nothing; the wrong answers on line 30 (one bus, 16 moments) were of this kind.
- **Cancelled trips, extra buses, detours.** A trip that no bus drives is drawn paler where the timetable puts it. An extra bus gets no answer, or takes a trip that fits.
- **A bus that does not report.** 3.4% of the reporting buses were not on a route we know, and the page cannot count the buses that are silent.
- **The road ahead.** The expected time assumes that the bus stays as late as it is now. Ten to twenty minutes ahead that was 2.3 minutes off in the median.
- **The present.** A report is about 36 seconds old, and the stop's card takes the bus's place from it: a bus can have passed a stop up to a minute before it leaves the list.
- **Seconds.** The timetable is in whole minutes. "On time" is up to one minute off.
- **How right the operators are.** Their feed is the yardstick here, not the truth: it changes a bus's trip at the terminal at its own moment.
- **Busy traffic.** See below.

## Left out

- **The measurement in busy traffic.** The task was given at 21:03. Buses in a morning are later and closer together than these, and the share of answers and of right trips may both be
  lower. To measure it: `node tools/buses/record.js ~/buses-morning 150` at 06:45 on a working day (the folder must lie outside the checkout), then
  `node tools/buses/measure.js ~/buses-morning folder-with-the-site's-data/buses`. `--why` lists every wrong answer, `EARLY=900` or `UNSURE=2` tries another limit, `from=07:30 to=08:30` judges one hour.
- **The rule was made and measured on the same evening.** Only the last 35 minutes were not looked at before (99.9% right, 66.9% answers).
- **The ride along** (`3d/ride.js`) still says only the next stop of a bus by GPS, without a time or a delay.
- **The card of a line** and the search say nothing about delays.
- **Buses in order as proof.** The order decides which trip a bus gets, but an answer is not given on the order alone, after line 30.
- **No memory.** A page that is opened anew needs one report to give a delay, and three to steady it. It learns nothing from yesterday, such as lines that always run early.
- **Arrivals.** The card of a stop lists departures, as before: a bus that ends there is not in it.
- **Languages.** The new words are English only, like the rest (M5).
- **Not checked:** a phone, and the real map tilted at zoom 15 and more with the buses on: the test browser, which has no graphics chip, did not finish that picture in 30 seconds.
  The picture from above at zoom 14.2 came. On the tests' stand-in for the map the cards were read as text.

## Files

| File | What |
|---|---|
| `3d/buses.js` | "which trip a bus is on": `fit`, `assign`, `match`, `LAYERS.buses.delay`; the cards; `running()` draws the trips that no bus explains |
| `tools/buses/record.js` | records both feeds, without number plates, into a folder outside the checkout |
| `tools/buses/realtime.js` | reads the operators' protocol buffers; skips the label and the number plate of a vehicle |
| `tools/buses/replay.js` | runs the page's `3d/buses.js` outside a browser on recorded answers |
| `tools/buses/measure.js` | the numbers of this report |
| `tests/cyprus-3d/test.js` | eight tests "how late a bus is" with made-up answers: late, on time, early, waiting at the first stop, steadied over three reports, the stop's card, two buses close together, a bus that could be on two trips, a bus nobody planned, a parked bus, a trip without a bus drawn paler, midnight, the feed that stops |

## Decisions for the owner

1. **5 or 15 minutes early?** With 15, 79% of the buses get an answer instead of 66%, and the trips are as right (99.6%). This evening more than one bus in six was more than 5 minutes early by the
   operators' own trips. A card would then say "about 12 minutes early". It is one number: `EARLY` in `3d/buses.js`.
2. **A morning.** Should the numbers of a busy morning replace these before the feature is published? The two commands are above.
3. **Buses at a terminal.** "The bus is at its first stop" is right 96.7% of the time. If that is not enough, set `AHEAD` to 0: then a bus gets its trip only when it leaves.
4. **Line 30 of EMEL.** The operators' feed puts its buses 3 to 10 minutes ahead of the timetable, all of them. Either they run early, or the operators' system gives them the wrong trip. The
   page cannot tell, and somebody who rides the line could.
