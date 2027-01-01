// The pictures of docs/cyprus-3d/districts-report.md: node tests/cyprus-3d/districts-pictures.js <folder for OpenStreetMap's answers> [folder for the pictures] [part of a name]
// NONE OF THESE IS A PICTURE OF MAPBOX'S MAP: no picture of it may be in a file of ours (AGENTS.md). This is the stand-in map of the tests: plain ground, no street, no tile of
// Mapbox's. On it stand the buildings of four real places as OpenStreetMap draws them (© OpenStreetMap contributors, ODbL: one request to Overpass for each place, kept in the
// folder you name, which must lie outside the repository or be ignored by it), built by the page's own code, once with the row "Houses by district" off (before) and once with it on.
// A height is OpenStreetMap's `height`, or three metres for each of its `building:levels`, or 3 m where it says neither, which is what the real map has for most houses.
// The height of the ground is set by hand for each place (the stand-in has no mountains): it decides the rule "500 m or more", nothing else.
// The engine that builds the houses is a part of Mapbox's map library that the npm package leaves out: for these pictures it is fetched from Mapbox, as the library is on the real page.
// For the real thing: node tests/cyprus-3d/districts-measure.js <folder outside the repository>
const fs = require('fs'), path = require('path'), {open} = require('./page.js');
const [osm, out = path.join(__dirname, '../../docs/cyprus-3d/pictures'), only = ''] = process.argv.slice(2);
if (!osm) { console.error('usage: districts-pictures.js <folder for OpenStreetMap answers> [folder for pictures] [part of a name]'); process.exit(2); }
// name: [lon, lat, ground in metres, bearing, zoom]
const PLACES = {nicosia: [33.3628, 35.1730, 150, -20, 17.5], limassol: [33.0452, 34.6838, 20, 24, 17.3], kakopetria: [32.9035, 34.9880, 700, 0, 17.6], kyrenia: [33.3185, 35.3395, 15, 168, 17.3]};
const ask = async (name, [lon, lat]) => {
  const file = path.join(osm, `districts-${name}.json`); if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, 'utf8'));
  const body = 'data=' + encodeURIComponent(`[out:json][timeout:60];(way[building](around:330,${lat},${lon});way[landuse=industrial](around:330,${lat},${lon}););out geom tags;`);
  const r = await fetch('https://overpass-api.de/api/interpreter', {method: 'POST', body, headers: {'content-type': 'application/x-www-form-urlencoded', 'user-agent': 'levantine-watch tests/cyprus-3d/districts-pictures.js'}, signal: AbortSignal.timeout(120000)});
  const d = await r.json(); if (d.remark || !d.elements?.length) throw Error('OpenStreetMap did not answer for ' + name);
  fs.mkdirSync(osm, {recursive: true}); fs.writeFileSync(file, JSON.stringify(d)); return d;
};
(async () => {
  const {browser, page, log} = await open({size: {width: 1000, height: 620}, engine: true});
  await page.evaluate(() => { if (LAYERS.cars) LAYERS.cars.on = false; for (const k of ['life', 'woods', 'landmarks', 'models', 'turbines', 'lighthouses', 'dams']) if (LAYERS[k]) LAYERS[k].on = false; show(); rows();
    for (const q of ['#side', '#dock', '#fold', '#look', '#light']) { const e = document.querySelector(q); if (e) e.style.display = 'none'; } });
  for (const [name, place] of Object.entries(PLACES).filter(([n]) => n.includes(only))) {
    const d = await ask(name, place), ways = d.elements.filter(e => e.type === 'way' && e.geometry?.length > 3 && e.geometry[0].lat === e.geometry.at(-1).lat && e.geometry[0].lon === e.geometry.at(-1).lon);
    const blocks = ways.filter(e => e.tags?.building).map(e => ({id: e.id, properties: {height: +parseFloat(e.tags.height) || (+e.tags['building:levels'] || 1) * 3, extrude: 'true', type: e.tags.building === 'yes' ? 'building' : e.tags.building},
      geometry: {type: 'Polygon', coordinates: [e.geometry.map(p => [p.lon, p.lat])]}}));
    const land = ways.filter(e => e.tags?.landuse === 'industrial').map(e => ({properties: {class: 'industrial'}, geometry: {type: 'Polygon', coordinates: [e.geometry.map(p => [p.lon, p.lat])]}}));
    for (const on of [false, true]) {
      await page.evaluate(([blocks, land, [lon, lat, ground, bearing, zoom], on]) => {
        map.jumpTo({center: [lon, lat], zoom, bearing, pitch: 62}); light('day');
        Object.assign(map, {querySourceFeatures: (id, q) => id !== 'streets' ? mapboxgl.Map.prototype.querySourceFeatures.call(map, id, q) : q?.sourceLayer === 'landuse' ? land : blocks, isSourceLoaded: id => id === 'streets' || id === 'ground' || mapboxgl.Map.prototype.isSourceLoaded.call(map, id), queryTerrainElevation: () => 0});
        // the stand-in's ground is flat and at the height of the sea: the houses stand on it, and the rules are told the height of the real place
        window.GROUND = ground; if (!window.RULED) { window.RULED = true; const real = HOUSES.district; HOUSES.district = mid => { const d = real(mid); if (d) { const look = d.look; d.look = (id, p, x, y, h, box) => look(id, p, x, y, window.GROUND, box); } return d; }; }
        if (map.getLayer('blocks')) map.setLayoutProperty('blocks', 'visibility', 'none');      // the stand-in has no tiles for it
        // the stand-in has no sun: without one every house is black
        if (!window.LIT) { window.LIT = true; map.setLights([{id: 'sky', type: 'ambient', properties: {color: '#ffffff', intensity: .55}}, {id: 'sun', type: 'directional', properties: {color: '#fff4e0', intensity: .6, direction: [215, 50], 'cast-shadows': false}}]); }
        if (LAYERS.districts.on !== on) LAYERS.districts.on = on; show(); HOUSES.made = '';
      }, [blocks, land, place, on]);
      await page.waitForFunction(on => !on || !!HOUSES.district(map.getCenter()), on, {timeout: 30000}).catch(() => log.errors.push(name + ': the files of the districts never came'));
      await page.evaluate(() => { HOUSES.made = ''; housesInPieces(); });
      await page.waitForFunction(() => !HOUSES.busy && map.isSourceLoaded('houses') && map.querySourceFeatures('houses').length > 0, null, {timeout: 90000}).catch(() => log.errors.push(name + ': no houses came'));
      await page.waitForTimeout(6000);
      const said = await page.evaluate(() => JSON.stringify(LAYERS.districts.on ? LAYERS.districts.counts() : {}) + ' ' + (LAYERS.districts.on ? LAYERS.districts.boxes ?? 0 : 0) + ' boxes');
      await page.screenshot({path: path.join(out, `districts-${name}-${on ? 'after' : 'before'}.jpg`), type: 'jpeg', quality: 80, timeout: 240000});
      console.log(`districts-${name}-${on ? 'after' : 'before'}.jpg: ${blocks.length} buildings of OpenStreetMap, ${said}`);
    }
  }
  if (!log.asked.some(u => u.endsWith('.wasm'))) log.errors.push('the engine that builds the houses was never asked for');
  await browser.close();
  if (log.errors.length) console.log('errors: ' + [...new Set(log.errors)].slice(0, 6).join('\n        '));
})();
