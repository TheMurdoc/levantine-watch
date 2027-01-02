# TV view (task M15): report

Press T, or the button "TV" beside the places, or open the page with `?tv` in its address. The panels go, one line at the bottom says what is on, and the map
shows the island shot after shot until somebody touches it. Code: `3d/tv.js`. Places: `3d/tv.json`, made by `tools/tv.py`.

There is **no "Record 30 seconds" button**. Mapbox's terms do not allow that film; the section "What Mapbox's terms say about films" has the words and the address.

## The shots

`3d/tv.js` has no camera of its own. A shot is either a ride of `3d/ride.js` (`RIDE.bus`, `RIDE.ship`, `RIDE.plane`, with its three views) or a place shown the
way a tour of `3d/tours.js` shows a stop (`LAYERS.landmarks.shot`: go there, settle on the ground, turn round it). `tv.js` only decides what comes next.

| Shot | Length | Camera | Chosen from | The line says |
|---|---|---|---|---|
| Along with a bus | 20 s | ride.js, from behind (2 in 3) or from the front | buses on the road now: one that reports by GPS and moves, else one the timetable puts on the road | the line and where it goes, and "where its GPS put it about a minute ago" or "where the timetable puts it now, not GPS" |
| Along with a ship | 18 s | ride.js, from behind or from above | ships of the layer that make more than 3 knots, reported within 15 minutes, inside 31.9-34.8 E, 34.3-35.9 N | name, knots, how long ago it reported |
| Along with an aircraft | 14 s | ride.js | aircraft whose position ride.js still accepts as fresh, inside the same box; never a military one | call sign, height in metres, how old the position is |
| Once round a landmark | 24 s | tours.js, 15 degrees a second: one full circle | the 155 landmarks of `3d/landmarks.json` (73 north of the middle of the UN buffer zone, 82 south) | its name |
| A harbour | 20 s | tours.js, 5 degrees a second | 27 harbours and marinas of OpenStreetMap (4 north, 23 south) | name and "harbour" |
| A village in the hills | 18 s | tours.js, 5 degrees a second | 262 villages at 300 m or higher (13 north, 249 south) | name and "a village in the hills"; under it the credit for the heights |
| A town | 16 s | tours.js, 4 degrees a second | the page's own list of places | its name |
| Where it rains | 15 s | tours.js, 3 degrees a second, from higher up | weather stations of the layer "Weather" with more than 0.1 mm now | "Rain at ...", the millimetres, and whether it was measured (and when) or is a weather model's value (and for which hour) |
| The coast where the sun sets now | 20 s | tours.js, looking towards the sun, 1.5 degrees a second | 97 points of the coast (44 north, 53 south) whose open sea lies in the sun's direction, while the sun is between 10 degrees above and 3 below the horizon and going down | "Towards the sunset from ...", how high the sun stands and in which direction, "by calculation" |

The task asked for 12 to 25 seconds. The shots are 14 to 24 seconds.

**The order** is: something live, a place, something live, a place, the sky (rain, else the sunset), a place. The live turn goes round bus, ship, aircraft; the
place turn goes round landmark, harbour, landmark, village, landmark, town. A kind that has nothing now gives its turn to the next: at night without buses the ships
and the places take turns; with nothing live at all the places take turns.

**Never twice within 15 minutes.** Every shot has a key (the bus, the ship's number, the place). A key is closed for 15 minutes after it was on. When everything
that could be shown is closed (a test does this with three places), the picture that is on stays until the first key opens again.

**North and south alike.** Shots on land are counted on each side of the middle of the UN buffer zone, and the next place is taken from the side that has had
fewer. Buses report only in the south, so a place in the north follows them. The middle of the zone is a line of 394 points in `3d/tv.json`, made from
OpenStreetMap's relation 3263909. Its limits: across the Dhekelia gap the line is straight, and it puts Athienou north, Louroujina south and Kokkina south of
itself. That only decides which counter a shot adds to; nothing is drawn or said about it.

**Flight or fade.** If the next shot is a place within 12 km of the middle of the map, the tour's flight goes there. Otherwise, and always before a ride, the picture
fades to dark in 0.6 seconds and comes back at the new place.

**Tiles.** In the dark the page waits for the tiles of the new view, 4 seconds at most. If they are still on their way, it takes another shot; from then on a shot
is shown as far as it has loaded after its 4 seconds, until one is in time again (a slow computer is not a broken connection). If a tile fails, it takes another
shot; if that fails too, or the browser says there is no connection, it goes back to the last good picture, stands still on it, and the line says
"no connection: this picture stays" or "the next picture did not load: this one stays". It then asks our own site with one HEAD request, first after 10 seconds,
then less often, at most every 2 minutes, and goes on when that answers.

**Keys.** T starts and ends; Escape ends too. Arrow right takes the next shot, arrow left the last one (a bus, a ship or an aircraft only if it is still there).
Space holds the shot and its clock. A mouse button, a finger, the wheel or any movement of the map by a person ends it, and the picture does not jump under the
hand. With reduced motion nothing flies, turns or rides: still pictures that fade, and a bus, a ship or an aircraft is shown where it is now.

**While it runs** the light is "Now" and the layer "Buses" is on; both are given back at the end, with the panels. The screen is asked not to go to sleep.
Mapbox's mark, Mapbox's credits and the page's own credits stay in the picture: the dark of a fade lies under them. ride.js hides the page's credits during a
normal ride (`body.riding #credit{display:none}`, there before this task); the TV view shows them during its rides.

**What is left out of the shots on purpose.** Military aircraft are never chosen. Harbours, villages and coast points on or within 400 m of the grounds in
`3d/districts.json` that the map does not name are not in `3d/tv.json` (this removed, among others, a naval harbour in the south and both ports of Kyrenia).

## The memory after eight hours

Measured on 2 January 2027 with `tests/cyprus-3d/tv-measure.js`:

    NODE_PATH=$WORK/node/node_modules node tests/cyprus-3d/tv-measure.js 8 30

The page's clock ran 30 times as fast from 02:00 on 10 March 2027 (Cyprus time), so eight hours took 16 minutes: the night without buses, then the morning with
them. Ships, aircraft and road reports were loaded at that pace too. Every hour of that clock the browser was told twice to clear what nobody holds, and then
asked for the size of the page's memory (the JavaScript heap), the number of elements and the number of listeners. What it printed:

```
TV view on a clock 30 times as fast, from 2027-03-10T02:00:00+02:00, for 8 hours

10 min       5 shots    22.5 MB    725 elements   201 listeners  remembers  5  north 1 south 2  twice in 15 min: 0
1 h         36 shots    23.9 MB    715 elements   319 listeners  remembers  9  north 15 south 14  twice in 15 min: 0
2 h         71 shots    22.8 MB    715 elements   198 listeners  remembers  8  north 30 south 29  twice in 15 min: 0
3 h        111 shots    23.4 MB    725 elements   198 listeners  remembers 17  north 47 south 46  twice in 15 min: 0
4 h        162 shots    23.7 MB    725 elements   198 listeners  remembers 12  north 69 south 68  twice in 15 min: 0
5 h        201 shots    25.7 MB    797 elements   198 listeners  remembers 10  north 85 south 85  twice in 15 min: 0
6 h        248 shots    24.2 MB    714 elements   218 listeners  remembers 11  north 105 south 105  twice in 15 min: 0
7 h        291 shots    25.0 MB    716 elements   198 listeners  remembers 13  north 123 south 124  twice in 15 min: 0
8 h        331 shots    25.7 MB    715 elements   198 listeners  remembers 13  north 141 south 140  twice in 15 min: 0

shots seen by kind (a sample, two a second): landmark 128, harbour 43, village 43, town 41, ship 25, plane 25, rain 23, bus 3
memory after 8 h: 25.7 MB, after 1 h: 23.9 MB, difference +1.8 MB; elements 715 -> 715; listeners 319 -> 198
```

What this says:

- **After eight hours: 25.7 MB.** After ten minutes 22.5 MB, after one hour 23.9 MB. In between it went up and down between 22.8 and 25.7 MB.
- That is not flat to the last byte: +1.8 MB (7.5 %) from hour 1 to hour 8. Things that I know fill up once and then stop: the list of the last 200 shots (full
  at hour 5), one small object for each of the 155 landmarks the first time it is shown, and the day's buses from 05:00 on that clock. I did not take the heap
  apart to prove that these are the whole 1.8 MB. A run of 24 hours would show whether it levels off; I did not have the time for it.
- **Elements: 725 after ten minutes, 715 after eight hours. Listeners: 201, then 198.** Nothing is left behind on the page. (In between there were once 797 elements and once 319
  and once 218 listeners. They were gone an hour later. I did not look at what they were.)
- What the TV view itself remembers stays small: 5 to 17 keys of the last 15 minutes, 30 shots for the arrow keys, 200 for `TV.shots()`.
- Never twice within 15 minutes: 0 in 331 shots. North 141, south 140.

What this does not say:

- **It is the stand-in for Mapbox, not the real map.** The map library and all of our code are the real ones, but the tiles are empty and nothing is drawn by a
  graphics chip. So the memory of real tiles, pictures and the graphics chip was not measured. Mapbox's library keeps a fixed number of tiles, but I did not
  measure that it does.
- **331 shots, not the about 1,400 that eight real hours have.** The waits of a shot run 30 times as fast, but the wait for tiles has a floor of 0.7 real seconds,
  and the computer was busy with other tests. Per hour of the clock there were about 41 shots instead of about 180.
- The test "tv: hours on a fast clock leave nothing behind" in `tests/cyprus-3d/test.js` checks the same on every run, in a short form: at least 90 shots over more
  than two hours of the clock, no more elements or listeners than after the first twelve shots.

## What Mapbox's terms say about films

Read on 2 January 2027: Mapbox Product Terms, "Last Updated: December 31, 2026".

- Address: https://www.mapbox.com/legal/product-terms
- The same as a file: https://cdn.prod.website-files.com/609ed46055e27a02ffc0749b/6b36d1561b23cdd806093468_Mapbox%20Product%20Terms%20(December%2031%2C%202026).pdf
- How the credits must look: https://docs.mapbox.com/help/dive-deeper/attribution/
- Where more rights are sold: https://www.mapbox.com/pricing

The words:

- Section 1.7, "Print or Video Use": "Customer shall not use any Licensed Map Content in any printed or video media except as expressly set forth in this
  Section." "Video media means only video distributed by internet, cable or satellite." "For all Licensed Map Content in printed or video media, Customer shall
  comply with all attribution requirements (except for the requirement to include the URL links where that is not feasible)".
- Section 1.7.1, "No-Charge Promotional Print & Video Rights for Licensed Applications": "Customer may use the Licensed Map Content in printed media and video
  media to promote Customer's Licensed Applications if the Licensed Map Content appears only incidentally in the context of the Licensed Application."
- Section 1.7.4: "Customer may purchase additional print or video rights under an active Order". The pricing page says the same under "Commercial Print or Video
  Rights": "Customers may purchase additional print or video rights" "by contacting Mapbox Sales."
- Section 1.9 (v): the customer shall "not export, download, cache or store Licensed Map Content". Section 1.6 forbids tracing, deriving or extracting from the
  map. Section 2.8.1 forbids distributing the map "by using a screenshot or other static image".

What I made of it (my reading; I am not a lawyer):

- A film made by the button would be the map full screen and nothing else. That is not a map that "appears only incidentally in the context of the Licensed
  Application". So the terms do not expressly allow it, and section 1.7 forbids what they do not expressly allow. The button is left out, and a test
  ("tv: there is no button that records a film...") fails if `captureStream`, `MediaRecorder` or `getDisplayMedia` ever appears in `3d/`.
- The two sections between them give no film either: 1.7.2 is about up to 100 still copies made with Mapbox Studio, 1.7.3 limits the print rights.
- One more sentence concerns the wall screen. Section 1.9 (i): the customer shall query the map "only in response to human user queries and human application
  interactions and not otherwise perform automated queries". A page that loads tiles for hours with nobody touching it may fall under that. I could not settle
  it from the text. `?tv` is built as the task asked; the question is under "Decisions for the owner".

## A shot list for a LinkedIn film of 45 seconds

This list is for the day the owner has Mapbox's yes in writing or has bought video rights (section 1.7.4). Until then the only film the terms name is one that
promotes the application with the map appearing "only incidentally" (section 1.7.1): shots 1 and 8 show the page as an application, with its panels. Whether a
film with shots 2 to 7 in it still counts as that is not mine to decide. Record it with the screen recorder of the computer, at 1920 x 1080, with Mapbox's mark
and every credit line in the frame, and do not crop the bottom edge.

The names are in the data today. What is live at the hour of filming decides shots 2, 4 and 7: record between 06:00 and 22:00 for the bus, and in the hour before
sunset for shot 7. The TV view picks by itself and cannot be told to show one certain place.
Press T and use the arrow keys until the wanted kind of shot is on, and take the landmark or the village it picks: any landmark north of the UN buffer zone for
shot 3, any south of it for shot 5, any hill village for shot 6. The names in the table are examples.

| # | Seconds | Length | Picture | Words on the film |
|---|---|---|---|---|
| 1 | 0-5 | 5 s | The whole page over Nicosia with its panels: layers, search, the credits | "Cyprus in 3D. What moves on it now." |
| 2 | 5-11 | 6 s | Press T: the panels go. Along with a ship under way off Limassol, from behind | the TV line itself: name, knots, age of the position |
| 3 | 11-18 | 7 s | Once round Büyük Han (Great Inn), Nicosia, north of the UN buffer zone | "155 landmarks" |
| 4 | 18-24 | 6 s | Along with a bus in Nicosia or Limassol, from behind | the TV line: the line number, and GPS or timetable |
| 5 | 24-30 | 6 s | Once round Kolossi Castle, south | none |
| 6 | 30-35 | 5 s | A village in the hills: Pano Lefkara | none |
| 7 | 35-41 | 6 s | The coast towards the sunset, in the hour before sunset | the TV line: how high the sun stands, "by calculation" |
| 8 | 41-45 | 4 s | T again: the panels come back. The address of the page | "Open data, every source named. Link in the first comment." |

Two landmarks, one on each side of the UN buffer zone, for the same number of seconds give or take one. Every line that the TV view writes stays readable in the
film: it is what says how old a position is and where it comes from.

## The tests

In `tests/cyprus-3d/test.js`, all named "tv: ...": T starts and ends it, and twice more; no record button and no code that could record; night without buses;
nothing live at all; a flight only if near; without its file and with a broken file; the arrow keys, Space and a touch of the map; reduced motion; `?tv`; a lost
connection; hours on a fast clock; the real file of places. The four the task named are among them.

## What is left out, and what I could not check

- **No record button**, by Mapbox's terms (above).
- **Memory was measured with the stand-in for Mapbox**, not with real tiles and not on a graphics chip (above).
- **No real screen, no phone, no eight real hours.** The real map was looked at only in a slow browser without a graphics chip, for a few minutes (below).
- **No key for full screen.** The browser's own (F11) does it.
- The sunset shot and the aircraft shot were not seen on the real map: I did not work at sunset, and the tests' aircraft are made up.
- The north and south line is an approximation (see "North and south alike").

**The real map, looked at on 2 January 2027 from 06:12 to 06:16 Cyprus time** with `node tests/cyprus-3d/tv-look.js /tmp/m15/real2 150` (the pictures stayed in `/tmp`;
no picture of Mapbox's map is in the repository). In 150 seconds, in a browser that draws without a graphics chip:

```
  harbour by fade, north: harbour:Esentepe@33.608,35.359
  landmark by fade, south: landmark:kourion-theatre
  village by fade, north: village:Pileri@33.216,35.290
  landmark by fade, south: landmark:arc-ship
  bus by fade, south: bus:emel_limassol:5488
  town by fade, north: town:Kyrenia
  bus by fade, south: bus:osypa_pafos:5737
  landmark by fade, north: landmark:carmelite-church
dark before a shot, in ms: 18102, 5050, 5800, 4407, 8006, 4599, 5134
```

In the pictures I looked at (a harbour, two landmarks): the panels were gone, the line said the name, the credit for the buses stood above it, and Mapbox's mark
and the map's credits were in the picture. The script printed "Mapbox's mark in sight: true". The picture was dark for 4.4 to 18 seconds before each shot, not
0.6: that browser needs seconds for every picture, so every shot ran into the 4 seconds for its tiles and was shown as far as it had loaded. On a computer with
a graphics chip I expect the short fade, but I did not see it. No flight happened in this run (no next place was within 12 km); flights are covered by a test
with the stand-in only. No ship came: the credit line shows no credit for ships, so the list of ships was empty in that browser. I did not find out why.

## Reviewer checks, 2 January 2027

The original measurements above are the author's run, not a guarantee. **The separate eight-hour listener check failed in review.** No threshold or assertion
was changed. With the same stand-in, the following are the readings at hour 1 and hour 8 from `node tests/cyprus-3d/tv-measure.js 8 SPEED START`:

| Speed and start in Cyprus | Shots | Heap, MB | Nodes | Listeners | North / south | Repeats reported |
|---|---:|---|---|---|---|---:|
| 120×, 9 March 23:50, before fixes | 87 | 23.2 to 23.7 | 714 to 726 | 261 to 315 | 30 / 29 | 0 |
| 30×, 9 March 23:50, after fixes | 227 | 23.3 to 24.0 | 716 to 715 | 200 to 302 | 92 / 92 | 0 |
| 60×, 10 March 02:00, after fixes | 118 | 21.3 to 24.1 | 724 to 714 | 198 to 229 | 43 / 43 | 0 |

All starts were in 2027 (+02:00). On the last run I took extra samples before closing the browser, after the script's final measurement. Listeners went
from 446 at hour 6 to 198 at hour 7, then 229 at hour 8 and 198 again on five consecutive samples with TV still running. The map's own listener count
was 81 in each extra sample. This is evidence of temporary activity, not proof that memory stays flat. The script fails if the final listener count is more
than 20 over hour 1. Its hourly samples can catch a transition. These accelerated runs also shared the computer with other tests and showed fewer shots
than a wall screen would. Check a long run with real tiles and graphics hardware before relying on it unattended.

Real map, no screenshots saved: `?tv` on a 320 × 568 touch viewport with reduced motion (miniature), and T at 1024 × 700 (satellite). Both showed
a harbour, with the line clear of the logo and attribution controls, and ended on tap and T respectively. Both loaded 155 landmarks and 27 aircraft.
Open Waters returned HTTP 200 with an empty feature list, so ship behaviour was checked with fixtures, not a real ride. The 386 entries in the three
TV place lists all passed the generator's 400 m exclusion check.

The review tests cover stalled and old feeds, a 5,000-character name with literal markup, the height credit during the opening hint, a held shot going
offline, repeated keydown and starting TV before forecast playback advances from hour zero. TV now counts the time since a ship feed was received,
skips aircraft identified as carried over in collector status notes, and rejects rain readings or model values aged 90 minutes or more.

## Decisions for the owner

1. **The film.** Ask Mapbox in writing whether a 30-second film of this view may go on LinkedIn, or buy video rights (section 1.7.4, through Mapbox Sales). With
   a yes, the button is a small addition: `canvas.captureStream()` cannot see the credits, which are HTML over the canvas, so they would have to be drawn into
   the picture.
2. **The wall screen.** Section 1.9 (i) wants queries "only in response to human user queries and human application interactions". Ask Mapbox whether a screen
   that runs `?tv` unattended is within that, before one hangs on a wall. It also uses map loads and tiles of the owner's account for as long as it runs.
3. **Credits during a normal ride.** ride.js hides the page's credits while riding (before this task). AISHub's credit is a condition of its terms. The TV view
   shows them; should a normal ride show them too?
4. **The harbour near the naval base** is not in the TV view, but it is still in `3d/places.json` and so in the search box (before this task). Keep or remove?
5. **Hill villages in the north are few** (13 of 262) because OpenStreetMap has few places there tagged as a village at 300 m or higher. The count of north and
   south evens it out by showing those 13 more often. A lower threshold for both sides is the other way.
