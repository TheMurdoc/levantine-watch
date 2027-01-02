---
name: add-a-map-layer
description: Add a feature to the 3D map (cyprus-3d.html), such as a layer of points or areas, a search box, a tour or a panel. Use it for every change to that page.
---

# Add a feature to the 3D map

1. **One plain script per feature,** `3d/name.js`, loaded by a `<script src="3d/name.js"></script>` at the marked place at the end of
   `cyprus-3d.html`. No modules, no library, no build step. Data goes into `3d/*.json`, or into `data/` if the collector makes it. The
   workflow already copies `3d/` to the site.
2. **It shares the page's names.** Read the page's script first: `LAYERS`, `SOURCES`, `CARDS`, `EXTRAS`, `collection`, `feature`, `card`, `el`,
   `get`, `ago`, `go`, `rows`, `refresh`. Wrap your own names in `{ ... }` so that they do not clash.
   Inside the braces use `const` and `let`, not `function name() {}`: such a function still becomes a name of the whole page.
   ```js
   {
     LAYERS.stops = {name: 'Bus stops', on: false, ids: ['stops'], colour: '#7fd1ff', note: 'by timetable', items: [],
       async start() { if (!this.items.length) { this.items = await get('3d/stops.json'); refresh('stops'); } }};     // when it is switched on
     SOURCES.stops = [() => [collection(LAYERS.stops.items.map((s, i) => feature('Point', [s.lon, s.lat], {i})))], 'stops'];
     CARDS.stops = s => card(s.name, 'Bus stop', [['Lines', s.lines.join(', ')]]);                                   // what a click shows
     EXTRAS.push((add, css) => add({id: 'stops', type: 'circle', source: 'stops', minzoom: 14, paint: {'circle-radius': 5, 'circle-color': css('--accent'), 'circle-emissive-strength': 1}}));
     rows();
   }
   ```
   Each GeoJSON feature carries `i`, its place in `items`. A click looks the item up there. `at` (a time) or `note` (words) fills the
   second line of the layer's row. Set `lost: true` when the data could not be loaded.
3. **Both looks.** A change between miniature and satellite removes all layers, then runs every function in `EXTRAS` again. So add layers
   only there, and nothing else.
4. **Emissive strength 1** for anything that must stay readable at dusk and at night.
5. **Text from outside** goes through `card()` or `textContent`. Never `innerHTML`.
6. **Phone and keyboard.** Nothing overlaps from 320 pixels up, targets are at least 34 pixels high, everything works with Tab, Enter
   and Escape. With reduced motion, nothing flies or falls.
7. **Speed.** Load data when its layer is switched on. Call `setData` at most once a second. The owner's laptop has an integrated graphics chip: draw many small
   things in one go, and nothing while the layer is off.
8. **Test it** in `tests/cyprus-3d/test.js`: the layer, the click, missing data, and the change of look. `files` in the options puts
   made-up data on the page. Then run everything: `bash tests/cyprus-3d/run.sh`.
9. **Look at it** with `look.js`, then open the picture. The stand-in for Mapbox in the tests has no streets, houses or ground.
10. **Search.** One line lets the search box find your items by name: `FINDS.stops = {kind: 'Bus stop', zoom: 16.5, names: s => [s.name, s.code]};`
    Each item needs `lon` and `lat`. The comment at `FINDS` in the page says the rest. Add a test that types a name.
    `SEARCH.find(text, most)` gives the same finds to another feature as `[{name, words, lon, lat}]`; the journeys (`3d/journey.js`) use it for "From" and "To".
11. **Credits.** Add the source to `docs/cyprus-3d/sources.yaml`, and to the page while its layer is on.
    A source that asks to be in sight: `thanks: a => ['Radar: ', a(address, name)]` on the layer puts it in the line above the places. Any other:
    `CREDITS['its-source'] = '...'` puts it in the map's own credits at the bottom. A line of credits can be several lines high: what ends above it
    uses `--raised` (see the page's style).
12. **A source that the page asks itself.** `const turn = again(layer, ms, ask)` asks while the layer is on and the tab is visible, at most once in `ms`, also after
    an answer that failed. Call `turn()` when the layer is switched on (`start() { turn(); }`). `dayOf(day)` names a day for a row. In a test, `daily` in the options
    of `tests/cyprus-3d/page.js` answers such an address; add yours to `DAILY` there. The scripts of task M13 (`3d/quakes.js` is the shortest) show the pattern.
