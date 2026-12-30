# Smooth on a laptop and on a phone: what was measured, and what was not (task M10)

**Real tiles now work at the published address.** The 29 December integration used the checkout's own files at
https://themurdoc.github.io/levantine-watch/cyprus3d with Mapbox GL JS 3.37.1. Chromium used SwiftShader, not a laptop GPU or a physical phone.
The owner's 26 December figures remain the only hardware frame measurements.

## Found with M11, 30 December 2026: a step during a ride showed Mapbox's landmarks again
From step 3 on, Mapbox's landmark models are away while the map moves. A ride along moves the camera picture by picture, so between two pictures no movement is under way. When the
page took a further step at such a moment (4 or 5), it showed those models again until the next picture hid them, and Mapbox loaded their tiles twice. In the test browser the next
picture came 1.0 second later; the test "real slow pictures step down by themselves" looked 1.5 seconds later, so it passed on a quiet computer and failed on a busy one. Now a step
changes nothing about those models while the map has moved in the last pictures; only a second of rest brings them back. The test asks at once after every step.

### The tests on this computer: three more that failed once each, and what is known
The whole check ran seven times on 29 and 30 December (Ryzen 9 6900HX, 16 threads, two tests side by side, the test browser draws without a graphics chip and
keeps all 16 threads busy by itself). Three runs passed with 114 of 114, the last one on the commit with the change above. Four failed with 113 of 114, each with
another test, and each of those tests passes alone:
- "speed: real slow pictures step down by themselves": the fault described above, in the page. Repaired.
- "speed: the setting is obeyed, remembered, and works with the keyboard": `page.reload: Timeout 30000ms exceeded`, once. Measured: after the page says it is ready,
  the test browser still has drawing ordered that takes it between 4 ms and 12.3 s to finish on a quiet computer (eight tries), and a reload waits for that. With the
  drawing finished first, a reload took 0.32 to 0.48 s. It is the same before M11 (a reload took 0.35 to 4.3 s on the commit before it, 0.6 to 16 s on this one, five
  and nine tries, no difference to be seen). Nothing of the page is at fault and the test was not changed: it gives a reload the browser's usual 30 seconds.
- "houses in pieces: the same houses as all at once" (built twice where once was expected) and "tour: the button opens a list" (paused where it should run): once
  each, while other programs ran beside the tests. The cause is not found. Neither touches the buses.

## After merging GPS buses and the new map address, 29 December

| Test | Result |
|---|---|
| `measure.js first real`, 1022 × 904, ratio 1.25 | Nine local files, 191 KiB including the larger GPS bus script. The dashboard feed was separate (83 KiB transferred). No vehicle GLBs. Map load event at 8.019 s and tiles ready at 8.131 s in this run, not a network guarantee. |
| `measure.js houses real`, Nicosia 16.4, five trials, 12,005 features | Synchronous build plus serialization: 114.5–190.3 ms. Split: 38–49 pieces; longest individual piece 9.3–24.1 ms, including the indivisible outline query (9.0–23.8 ms). Final handoff 5.5–13.9 ms. Total piece time 174.6–247.5 ms. Splitting reduces the longest uninterrupted task, not total CPU work. |
| `measure.js memory phone real`, 390 × 844, ratio 3 | All 20 stops completed. From stop 1 to 20: collected JS heap 24 → 27 MiB, renderer RSS 389 → 494 MiB, drawing process RSS 486 → 644 MiB. Sampled peaks 35, 596 and 668 MiB respectively. Tiles at stop 20: 198. Automatic reached step 1 at stop 9 and stayed there. |

The two tours were paused at their first stops and advanced with Next to avoid skipping places while real tiles loaded. This exercises travel and loading,
not continuous circling. Drawing-process RSS stayed between 630 and 651 MiB over the last ten stops. These process figures are not additive or a phone memory
budget. The test does not prove a low-memory phone will survive. The two turning trials recorded just one and two frame intervals respectively, including a
39-second gap in software. They cannot establish a frame-rate improvement. Test turning on real hardware using the three checks below.

## Earlier review on 29 December 2026, before the address change

The real style again returned HTTP 403. The public dashboard snapshot (401,956 bytes) did load separately in a 320 × 568 reduced-motion browser with the stand-in map:
23 aircraft and 39 landmarks. The first-view benchmark counts the page and its assets separately from that feed. It previously hung waiting for an already-fired
load event; it now listens from startup and uses the same page clock for both times. A repeat gave 180 KiB in nine local files, with the fixture feed counted separately.

The simulated phone (390 × 844, ratio 3) completed twenty stops. From stop 1 to stop 20, heap went from 12 to 14 MiB, renderer RSS from 237 to 232 MiB,
and drawing-process RSS from 399 to 385 MiB. It reached step 5 at stop 3. This run started before the review fixes. Empty tiles do not exercise a steady supply
of new houses. A separate regression suppressed idle events: four more builds previously left five blob URLs alive. Finished house sources now release superseded
URLs even on a continuous ride. A late worker error also used to deliver a packed blob instead of 320 features; the page now restarts that build in the fallback format.

With other browser tests running, five 9,000-outline trials took 164 to 313 ms in one go versus 8 to 24 ms for the longest individual piece, plus 13 to 20 ms
for handoff. These are not frame times. In the nine-second turning runs the longest event-loop gap was **worse** in pieces (1,171 ms versus 318 ms), with
only 8 versus 12 frames in software. The runs are too busy to establish smoothness. The stand-in also reported a failed resource request (it blocks external
fonts). The earlier measurements below are retained for comparison, not a guarantee on hardware.

Automatic now checks at the two-second crossing (40 frames of 50 ms) and saves the recovered step at startup, so successive fast visits no longer stay at step 4.

## Original before and after with stand-in tiles

| What | Before | After | How measured |
|---|---|---|---|
| One picture over Nicosia at zoom 16.4, owner's laptop | 45 to 50 ms with everything; 20 ms without Mapbox's landmark models; shadows of the houses about 3 ms | **not measured** | the owner, 26 December. After: see "Three things to look at" |
| The page held up while the houses of a new view are built, 6,000 houses | 125 to 185 ms in one go (building 67 to 133 ms, then Mapbox turns them into text: 48 to 58 ms) | pieces of 4 ms, the longest 6 to 16 ms; then 5 ms to hand them over | `measure.js houses`, five times each, 9,000 made-up outlines, this computer (Ryzen 9 6900HX) |
| The same while the map turns for 9 s and the houses are built 6 times | held up 110 to 175 ms each time | 33 to 68 ms at the worst, which is what one picture costs in that browser | the same run: the longest gaps between two turns of the page's own loop |
| Asking Mapbox for the outlines (`querySourceFeatures`) | part of the above | **not measured**: one call that cannot be cut | needs the real map. `HOUSES.last.asked` in the console says it |
| Our own files for the first view | 238 kB in 15 files | 179 kB in 9 files | `measure.js first`, sizes on the disk. The site sends text compressed |
| Fonts | held up the first picture of the page | loaded beside it | the page's source |
| Phone, twenty places of the tours in a row: tiles the map holds | about 600 | about 170 | `measure.js memory phone` and `memory phone before`, window 390 x 844, pixel ratio 3 |
| Phone, the same: memory of the process that draws | 404 MB at the start, 384 to 494 MB on the way, 414 MB at the end | 311 MB at the start, 346 to 396 MB on the way, 369 MB at the end | the same. Empty tiles: read it as "does not grow", not as megabytes on a phone |
| Phone, the same: the page's own process | 225 MB at the first place, 263 MB at the twentieth | 229 MB at the first place, 237 MB at the twentieth | the same |
| Phone, the same: JavaScript of the page | 12 to 15 MB | 12 to 15 MB | the same |

Lines that say "this computer" are about the processor only. They are the same kind of work on the owner's laptop, and slower on a phone.

### What the numbers do not say
- The 0.45 to 0.85 s in which the page stands once after new houses arrive are Mapbox's own work with the finished houses (and its workers' "about 3 seconds" before).
  It is there before and after. Fewer houses (step 2) should shorten it. Not measured.
- With empty tiles, memory says only that our own parts do not pile up: the models of the landmarks, the houses, the lists. The large part on a real phone is
  Mapbox's: tiles, its landmark models, the picture itself. For those the page now does three things without having seen their effect: a phone keeps 8 unseen tiles
  of each kind instead of about 30; edges are not smoothed where a point of the screen has two pixels or more (smoothing takes four times the picture's memory);
  and if the graphics memory runs out, automatic goes to low at once and the line under "Quality" says "The graphics memory ran out once".

## What was built
1. **A counter of real pictures** (`3d/speed.js`, `SPEED`). It runs only while something moves, and counts the time from one picture to the next. Flights and
   zooms are left out, because new tiles make them slow on any computer. `docs/cyprus-3d/SPEC.md`, "Smooth", says how cars and trees use it.
2. **Stepping down.** When the typical picture of two seconds of movement takes more than 40 ms: 1 the shadows of the houses, 2 the farther houses (2,400 of 6,000
   stay), 3 Mapbox's landmark models only while the map stands still, 4 three quarters of the pixels, 5 our own landmark models. One at a time, a second of
   movement between two steps, and never back up by itself. A ride along and a tour go on through every step.
3. **"Quality: Automatic, High, Low"** at the end of the list of layers, kept in the browser, working where storage is blocked. Under it the page says what it
   left out and what it measured.
4. **The houses in pieces.** `houses()` is unchanged in what it makes, and its test passes as it was. The page itself now does the same work in pieces of 4 ms.
5. **The first view.** The seven files of ships and aircraft wait until the map is nearer than zoom 10.5. The fonts no longer hold up the page. The address of
   Mapbox is opened early. If Mapbox's style arrives before the last script of `3d/`, the layers now wait for it, where before a feature could have been missing.
6. **Tests**: 11 new ones. It steps down when pictures are slow, in the right order; stays down when they are fast again; obeys High and Low; remembers; a ride goes on.
   One older test was made to wait: "landmarks: on from the start …" asked which pins were drawn as soon as their list had arrived after a change of look, before the
   map had drawn a picture with it. Run twice side by side, 24 times, it failed 5 times on the commit before M10 and 4 times with M10, always with `'' == 'a,b'`. It now
   waits up to 8 s for two pins and then expects the same two as before: 24 of 24.

## How to read the numbers on your own laptop
1. Open the page, go to Nicosia, and scroll the list of layers to the end. Under **Quality** stands, for example:
   `Left out: the shadows of the houses. Measured while the map moved: 38 ms for a picture, 26 a second.`
2. The number is the typical picture of the last two seconds in which the map moved. Turn the map with the right mouse button for five seconds, then read it.
   A flight to another town is not counted. Below 17 ms the screen is the limit, not the computer. Above 40 ms the page leaves the next thing out.
3. To see what each thing costs, press **High**, turn, read. Then open the console (F12) and type `SPEED.hold(1)`, turn, read; then `SPEED.hold(2)` and so on to 5.
   The difference between two steps is what that thing costs on your graphics chip. `SPEED.hold` keeps nothing: load the page again and it is gone.
4. `HOUSES.last` in the console says how the last building of houses went: `asked` (ms for Mapbox to hand over the outlines, in one go), `pieces`, `longest`
   (ms of the longest piece), `handing`. If `asked` is above 30, tell the next task: that part cannot be cut, only asked for less often.
5. Set `NODE_PATH="$WORK/node/node_modules"` in the environment. Run `node tests/cyprus-3d/measure.js houses real`, replacing `houses real` with
   `first real` or `memory phone real` for the other measurements. Each uses one real map load. Omit `real` for offline fixtures.

## Three things to look at
1. **Laptop: does step 3 do what your measurement promised?** Nicosia, zoom 16.4, Quality on Automatic, turn the map for ten seconds. With 45 to 50 ms before, it
   should go down to step 3 within about ten seconds of turning and then show about 20 ms. Then watch a stop: Mapbox's landmarks come back one second after
   the map rests. Each time Mapbox loads their tiles again, because that is how its setting works. If they come back with a jolt, or flicker, say so: the other way
   is to leave them out entirely from step 3 on.
2. **Laptop: is the turning free of jolts while houses come in?** Fly to Limassol, and start turning the moment you arrive. Before, the map stood for a tenth of a
   second or more each time new houses were built. Now a jolt should come only once, when the finished houses appear. Then type `HOUSES.last` (see 4 above).
3. **Phone: twenty places.** Start the tour "Walls, castles and harbours", then "Ancient cities", and let them run. The page must not load itself again, and the line under
   Quality (open "Layers") must not say that the graphics memory ran out. Look at the edges of the houses too: on the phone they are no longer smoothed. If that
   looks rough, it is one word to change (`SPARE.smooth` in the page), at the price of memory.

## Decisions for the owner
- **Map address.** Keep the address restriction. The benchmark now uses the same published address as `look.js`; no local token file or broader permissions are needed.
- **Low keeps our own landmark models**, automatic may drop them as its fifth and last step. So automatic can end lower than "Low". The other way round is one
  number (`LOW` in `3d/speed.js`).
- **The next visit starts one step better** than the last one ended. Without that, a slow phone would be slow for ten seconds on every visit; with it, a laptop that
  was busy once gets everything back after a few visits. Pressing "Automatic" does it at once.
- **Step 4 changes what the browser answers** when Mapbox asks for the pixel ratio, because Mapbox GL JS has no switch for it. It is undone by "High" or
  "Automatic". If you would rather not have that, step 4 can be removed and the steps end at 3 and our landmarks.
- **Edges are not smoothed on screens with small pixels, and with Low.** This is decided when the map is made, so a change of "Quality" changes it at the next load.
- **Where "Quality" stands.** At the end of the list of layers, so on a laptop it needs a scroll. It could stand with the look and the time of day instead.

## Left out
- No worker of our own for the houses. The pieces were enough for our part, and the part that is left (Mapbox handing over the outlines) could not go to a worker anyway.
- Nothing was done about the three seconds in Mapbox's workers, except that step 2 gives them less to do.
- The models of the vehicles close up (`3d/ride.js`) and of the landmarks were not measured on a graphics chip, and no step touches the vehicles.
