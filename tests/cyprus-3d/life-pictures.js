// The pictures of docs/cyprus-3d/life-report.md: node tests/cyprus-3d/life-pictures.js [folder] [part of a name]
// They show no map of Mapbox's, because no picture of its map may be in a file of ours. This is the stand-in map of the tests: plain ground, no sea, no road, no house.
// On it stands what 3d/life.js draws from 3d/life.json (OpenStreetMap) at the real places. The street is made up: houses of our own invention, for the heaters to stand on.
// The stand-in cannot draw the page's houses (Mapbox's engine for them is not in the npm package), so the made-up houses are plain boxes here, drawn by this script.
// For the real thing: node tests/cyprus-3d/look.js out.png 16.1/34.9125/33.6365/-35/66
const path = require('path'), {open} = require('./page.js');
const OUT = path.resolve(process.argv[2] || path.join(__dirname, '../../docs/cyprus-3d/pictures')), ONLY = process.argv[3] || '';
const SUMMER = '2027-07-15T09:00:00Z', WINTER = '2027-01-15T09:00:00Z', STREET = [33.30, 34.60];       // the street lies in the open sea, where the file has nothing
const SHOTS = [
  ['finikoudes-day', 'day', SUMMER, '16.1/34.9125/33.6365/-35/66'], ['finikoudes-night', 'night', SUMMER, '16.1/34.9125/33.6365/-35/66'], ['finikoudes-winter', 'day', WINTER, '16.1/34.9125/33.6365/-35/66'],
  ['protaras-day', 'day', SUMMER, '16.3/35.0128/34.0587/-70/62'], ['protaras-night', 'night', SUMMER, '16.3/35.0128/34.0587/-70/62'],
  ['lake-winter', 'day', WINTER, '15.3/34.8960/33.6150/20/58'], ['lake-summer', 'day', SUMMER, '15.3/34.8960/33.6150/20/58'], ['flamingos', 'day', WINTER, 'birds'],
  ['street-day', 'day', SUMMER, 'street'], ['street-night', 'night', SUMMER, 'street'],
];
(async () => {
  const {browser, page, log} = await open({size: {width: 1280, height: 800}, view: '#' + SHOTS[0][3]});
  await page.evaluate(() => { if (LAYERS.cars) { LAYERS.cars.on = false; } LAYERS.life.still = true; show(); rows(); document.querySelector('.layer:last-child')?.scrollIntoView(); });
  for (const [name, when, day, view] of SHOTS.filter(x => x[0].includes(ONLY))) {
    const made = await page.evaluate(([when, day, view, STREET]) => {
      light(when); LAYERS.life.now = () => Date.parse(day);
      const real = map.real ??= {query: map.querySourceFeatures, loaded: map.isSourceLoaded};
      Object.assign(map, {querySourceFeatures: real.query, isSourceLoaded: real.loaded});
      let v = view.split('/').map(Number), said = '';
      if (view === 'birds') { const b = LAYERS.life.file() && (LAYERS.life.look(), LAYERS.life.list().flamingo[0]); v = [18.3, b?.lat ?? 34.896, b?.lon ?? 33.615, 30, 66]; }
      if (view === 'street') {       // a made-up village street: houses on both sides, most with a flat roof, a block of flats, a church and a shed
        const LN = 1 / 111320, LE = LN / Math.cos(STREET[1] * Math.PI / 180), found = [];
        const ring = (east, north, wide, deep) => [[east, north], [east + wide, north], [east + wide, north + deep], [east, north + deep], [east, north]].map(([x, y]) => [STREET[0] + x * LE, STREET[1] + y * LN]);
        const f = (id, height, r, type) => found.push({id, properties: {height, extrude: 'true', underground: 'false', ...(type ? {type} : {})}, geometry: {type: 'Polygon', coordinates: [r]}});
        for (let i = 0; i < 12; i++) for (const side of [0, 1]) {
          const n = 1 + i * 2 + side, flat = n % 3 > 0, wide = 9 + n * 7 % 4, deep = 10 + n * 5 % 5;
          if (i === 5 && side) f(7 * 910, 12, ring(-118 + i * 19, 8, 30, 24), 'apartments');
          else if (i === 6 && side) continue;
          else if (i === 9 && !side) f(7 * 901, 9, ring(-118 + i * 19, -8 - 18, 12, 18), 'church');
          else if (i === 2 && !side) f(7 * 902, 3, ring(-118 + i * 19, -8 - 8, 8, 8), 'shed');
          else f(7 * n + (flat ? 0 : 1), n % 4 ? 3.5 : 6.5, ring(-118 + i * 19, side ? 8 : -8 - deep, wide, deep));
        }
        Object.assign(map, {querySourceFeatures: id => id === 'streets' ? found : real.query.call(map, id), isSourceLoaded: () => true});
        if (!map.getSource('made-up')) { map.addSource('made-up', {type: 'geojson', data: {type: 'FeatureCollection', features: found.map(x => ({type: 'Feature', properties: {high: x.properties.height, flat: x.id % 7 === 0 || x.properties.height >= 9}, geometry: x.geometry}))}});
          map.addLayer({id: 'made-up', slot: 'middle', type: 'fill-extrusion', source: 'made-up', paint: {'fill-extrusion-height': ['get', 'high'], 'fill-extrusion-color': ['case', ['get', 'flat'], '#d8cfc1', '#c4714c'], 'fill-extrusion-emissive-strength': .25}}); }
        map.setPaintProperty('made-up', 'fill-extrusion-color', when === 'night' ? ['case', ['get', 'flat'], '#3b4150', '#4a322c'] : ['case', ['get', 'flat'], '#d8cfc1', '#c4714c']);
        v = [18.2, STREET[1], STREET[0], 24, 58]; said = found.length + ' made-up buildings';
      }
      map.jumpTo({center: [v[2], v[1]], zoom: v[0], bearing: v[3] || 0, pitch: v[4] ?? 60}); return said;
    }, [when, day, view, STREET]);
    await page.waitForTimeout(2500);
    await page.evaluate(() => { HOUSES.made = ''; houses(); });
    await page.waitForFunction(() => LAYERS.life.file() && LAYERS.life.look() && map.areTilesLoaded(), null, {timeout: 60000}).catch(() => log.errors.push(name + ': the layer never drew'));
    await page.waitForTimeout(3500); await page.evaluate(() => { LAYERS.life.look(); map.triggerRepaint(); rows(); }); await page.waitForTimeout(2500);
    const drawn = await page.evaluate(() => { const l = LAYERS.life.last, b = map.getBounds(), seen = kind => LAYERS.life.items.filter(x => x.kind === kind && b.contains([x.lon, x.lat])).length;
      return `${l.heater} heaters, ${l.umbrella} umbrellas on ${new Set(LAYERS.life.list().umbrella.map(u => u.beach)).size} beaches, ${l.palm} palms, ${l.tree + l.conifer} other trees, ${l.flamingo} flamingos, ${seen('boat')} boats, ${seen('pool')} pools`; });
    await page.screenshot({path: path.join(OUT, `life-${name}.jpg`), type: 'jpeg', quality: 82, timeout: 120000});
    console.log(`life-${name}.jpg: ${drawn}${made ? ', ' + made : ''}`);
  }
  await browser.close();
  if (log.errors.length) console.log('errors: ' + [...new Set(log.errors)].slice(0, 6).join('\n        '));
})();
