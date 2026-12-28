// Tests of the 3D page. All: node tests/cyprus-3d/test.js      One: node tests/cyprus-3d/test.js "part of its name"
// Add a test for every feature: T('what should be true', {options for page.js}, async (page, log) => { ... });
const {open} = require('./page.js'), assert = require('assert'), fs = require('fs');
const only = process.argv[2], results = [];
const quiet = e => e.filter(x => !/ERR_FAILED|401|403/.test(x));
const T = (name, options, body) => results.push([name, options, body]);
const at = (page, lon, lat, high = 0) => page.evaluate(([x, y]) => { const p = map.project([x, y]); return [p.x, p.y]; }, [lon, lat]);
const cardText = page => page.evaluate(() => document.querySelector('#card').hidden ? null : document.querySelector('#card').innerText);
const jump = (page, o) => page.evaluate(o => new Promise(r => { map.once('idle', r); map.jumpTo(o); setTimeout(r, 4000); }), o);

T('asks for a token, refuses a secret one, accepts a public one', {token: null}, async (page, log) => {
  assert(await page.evaluate(() => document.querySelector('#ask').open && !map));
  await page.fill('#token', 'sk.eyJ1Ijoi.abc'); await page.click('#ask button');
  assert.match(await page.innerText('#ask .problem'), /secret token/); assert.equal(await page.evaluate(() => localStorage.length), 0);
  await page.fill('#token', 'hello'); await page.click('#ask button'); assert.match(await page.innerText('#ask .problem'), /does not look like/);
  await page.fill('#token', '  pk.eyJ1Ijoi.abc-_9 '); await Promise.all([page.waitForNavigation(), page.click('#ask button')]);
  await page.waitForFunction(() => map && map.getLayer('aircraft'), null, {timeout: 30000});
  assert.equal(await page.evaluate(() => mapboxgl.accessToken), 'pk.eyJ1Ijoi.abc-_9'); assert(!await page.evaluate(() => document.querySelector('#ask').open));
});
T('a token that Mapbox refuses is asked for again and forgotten', {badToken: true}, async page => {
  await page.waitForFunction(() => document.querySelector('#ask').open, null, {timeout: 15000});
  assert.match(await page.innerText('#ask .problem'), /did not accept/); assert.equal(await page.evaluate(() => localStorage.getItem('mapbox-token')), null);
});
T('a refused token inside the page shows a message, not the question', {badToken: true, token: null, edit: h => h.replace("const MAPBOX_TOKEN = '';", "const MAPBOX_TOKEN = 'pk.a.b';")}, async page => {
  await page.waitForFunction(() => !document.querySelector('#trouble').hidden, null, {timeout: 15000}); assert(!await page.evaluate(() => document.querySelector('#ask').open));
});
T('a token inside the page: no question', {token: null, edit: h => h.replace("const MAPBOX_TOKEN = '';", "const MAPBOX_TOKEN = 'pk.a.b';"), wait: 4000}, async page => { assert(await page.evaluate(() => map && !!map.getLayer('ships') && !document.querySelector('#ask').open)); });
T('rows: counts, ages, credit', {}, async page => {
  const t = await page.innerText('.layers'); assert.match(t, /Aircraft\s+3 h ago\s+3\b/); assert.match(t, /Ships\s+now\s+3\b/); assert.match(t, /Airspace notices\s+3 h ago\s+2\b/); assert.match(t, /Sea warnings\s+3 h ago\s+3\b/); assert.match(t, /GNSS interference\s+5 h ago\s+1\b/);
  assert.match(await page.innerText('#credit'), /Open Waters AIS · Data: AISHub contributors/);
  assert.equal(await page.evaluate(() => document.querySelector('#places button').ariaPressed), 'true');
});
T('a click on an aircraft in the air shows its card', {}, async page => {
  await jump(page, {center: [32.6, 34.95], zoom: 9, pitch: 0, bearing: 0}); await page.mouse.click(...await at(page, 32.6, 34.95));
  const t = await cardText(page); assert.match(t || '', /TEST101/); assert.match(t, /BGY to SHJ/); assert.match(t, /36,975 ft \(11,270 m\)/); assert.match(t, /477 knots/);
  await page.click('#card .close'); assert.equal(await cardText(page), null);
});
T('a click on a ship shows its card, as a point and as a hull', {}, async page => {
  await jump(page, {center: [33.02, 34.64], zoom: 10, pitch: 0, bearing: 0}); await page.mouse.click(...await at(page, 33.02, 34.64));
  let t = await cardText(page); assert.match(t || '', /BIG CARGO/); assert.match(t, /Cargo ship/); assert.match(t, /11\.4 knots/); assert.match(t, /180 m/); assert.match(t, /4 min ago/);
  await page.click('#card .close'); await jump(page, {center: [33.95, 35.12], zoom: 16, pitch: 0, bearing: 0});
  assert.equal(await page.evaluate(() => map.queryRenderedFeatures({layers: ['ships-hull']}).length > 0), true); await page.mouse.click(...await at(page, 33.95, 35.12)); assert.match(await cardText(page) || '', /MOORED TANKER[\s\S]*not moving/);
});
T('text from outside is shown as text and never runs', {}, async page => {
  await page.locator('.layer', {hasText: 'Airspace'}).click(); await jump(page, {center: [32.6, 34.0], zoom: 9, pitch: 0, bearing: 0}); await page.mouse.click(...await at(page, 32.65, 34.05));
  const t = await cardText(page); assert.match(t || '', /A0001\/26/); assert(t.includes('<img src=x onerror=window.hacked=1>')); assert.equal(await page.evaluate(() => window.hacked), undefined); assert.equal(await page.evaluate(() => document.querySelectorAll('#card img').length), 0);
});
T('layer buttons switch layers and keep the focus', {}, async page => {
  const seen = k => page.evaluate(k => LAYERS[k].ids.map(id => map.getLayoutProperty(id, 'visibility')).join(), k);
  assert.equal(await seen('gnss'), 'none,none'); const b = page.locator('.layer').nth(9); await b.focus(); await page.keyboard.press('Enter');
  assert.equal(await seen('gnss'), 'visible,visible'); assert.equal(await page.evaluate(() => [...document.querySelectorAll('.layer')].indexOf(document.activeElement)), 9); assert.equal(await b.getAttribute('aria-pressed'), 'true');
  await page.locator('.layer').nth(1).click(); assert.equal(await seen('ships'), 'none,none,none'); assert(await page.evaluate(() => document.querySelector('#credit').hidden));
  await page.evaluate(() => rows()); assert.equal(await page.evaluate(() => [...document.querySelectorAll('.layer')].indexOf(document.activeElement)), 1);
});
T('time of day', {}, async page => {
  for (const k of ['Dawn', 'Dusk', 'Night', 'Day']) { await page.locator('#light button', {hasText: k}).click(); assert.equal(await page.evaluate(() => map.getConfigProperty('basemap', 'lightPreset') ?? map.getStyle().imports?.[0]?.config?.lightPreset ?? preset()), k.toLowerCase()); assert.equal(await page.evaluate(() => document.activeElement.textContent), k); }
  await page.locator('#light button', {hasText: 'Now'}).click(); assert(['dawn', 'day', 'dusk', 'night'].includes(await page.evaluate(() => preset())));
  const h = await page.evaluate(() => ['2026-06-21T09:46:00Z', '2026-12-21T09:45:00Z', '2026-12-26T14:43:00Z', '2026-12-26T04:52:00Z'].map(t => sunHeight(new Date(t))));   // noon in summer and winter; sunset and sunrise in Nicosia
  assert(Math.abs(h[0] - 78.4) < 1 && Math.abs(h[1] - 31.6) < 1 && Math.abs(h[2]) < 1.5 && Math.abs(h[3]) < 1.5, h.join());
});
T('miniature and satellite, with everything still there afterwards', {}, async page => {
  const all = () => ready && ['blocks', 'houses', 'traffic', 'aircraft', 'cameras', 'weather', 'air', 'roads'].every(id => map.getLayer(id));
  assert(await page.evaluate(all)); assert.equal(await page.evaluate(() => chosenLook), 'miniature');
  await page.locator('#look button', {hasText: 'Satellite'}).click(); await page.waitForFunction(all, null, {timeout: 20000}); await page.waitForFunction(() => map.querySourceFeatures('cameras').length > 0, null, {timeout: 20000});
  assert.equal(await page.evaluate(() => map.getTerrain()?.source), 'ground');
  await page.locator('#light button', {hasText: 'Dusk'}).click(); await page.locator('#look button', {hasText: 'Miniature'}).click(); await page.waitForFunction(all, null, {timeout: 20000}); assert.equal(await page.evaluate(() => preset()), 'dusk');
});
T('houses: roofs and windows from the outlines, on the ground under them, the nearest first', {}, async page => {
  const made = await page.evaluate(() => {
    const at = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]].map(([a, b]) => [33.36 + a * 1.1e-5, 35.17 + b * 9e-6]);
    const f = (id, height, rings, more) => ({id, properties: {height, extrude: 'true', ...more}, geometry: {type: 'Polygon', coordinates: rings}});
    const found = [f(8, 6, [at(0, 0, 10, 12)]), f(8, 6, [at(0, 0, 10, 5)]), f(9, 30, [at(40, 0, 30, 30)]), f(10, 6, [at(80, 0, 60, 60)]), f(11, 12, [at(0, 60, 20, 20)], {min_height: 6}), f(13, 6, [at(9000, 0, 10, 10)])];
    let sent, times = 0; Object.assign(map, {querySourceFeatures: () => found, isSourceLoaded: () => true, queryTerrainElevation: c => Array.isArray(c) ? 100 + (c[0] - 33.36) * 1e4 : 100, getZoom: () => 16, isZooming: () => false, getCenter: () => new mapboxgl.LngLat(33.36, 35.17)});
    map.getSource('houses').setData = d => { sent = d; times++; }; HOUSES.made = ''; houses(); const all = sent; houses(); const again = times; HOUSES.most = 3; HOUSES.made = ''; houses();
    return {all, again, few: sent.features.filter(f => f.geometry.type === 'Polygon').map(f => f.id)};
  });
  const house = id => made.all.features.find(f => f.id === id && f.geometry.type === 'Polygon'), wall = id => made.all.features.find(f => f.id === id && f.geometry.type === 'LineString');
  assert.equal(made.all.features.length, 10); assert.equal(made.again, 1, 'built again though nothing changed');
  const h = house(8); assert.equal(h.geometry.coordinates[0].length, 5); assert(Math.abs(h.geometry.coordinates[0][2][1] - 35.17 - 12 * 9e-6) < 1e-9, 'the larger piece is kept');
  assert.deepEqual([h.properties.tiles, h.properties.high, h.properties.from], [true, 6, 99]); assert(h.properties.to > 106 && h.properties.to < 107.2); assert.deepEqual(wall(8).geometry.coordinates, h.geometry.coordinates[0]); assert.equal(wall(8).properties.source_id, 8);
  assert.equal(house(9).properties.tiles, false); assert.equal(house(10).properties.tiles, false, 'a large hall has a flat roof'); assert(house(11).properties.from > 106, 'a part that starts above the ground'); assert.deepEqual(made.few.sort((a, b) => a - b), [8, 9, 11], 'the nearest three');
});
T('windows are dark by day and lit at night', {}, async page => {
  const lit = () => page.evaluate(() => [map.getPaintProperty('houses', 'building-facade-emissive-chance'), map.getPaintProperty('houses', 'building-emissive-strength')[3]]);
  assert.deepEqual(await lit(), [0, 0]); await page.locator('#light button', {hasText: 'Night'}).click(); assert.deepEqual(await lit(), [.4, 1]); await page.locator('#light button', {hasText: 'Day'}).click(); assert.deepEqual(await lit(), [0, 0]);
});
T('traffic cameras: both lists, English names, a card', {}, async page => {
  assert.match(await page.innerText('.layers'), /Traffic cameras\s+now\s+3\b/);
  assert.deepEqual(await page.evaluate(() => LAYERS.cameras.items.map(c => [c.kind, c.name, c.town || '', c.number || ''])), [['speed', 'Test Ave NB @ First St', 'Lefkosia', '11201'], ['speed', 'Sea Road EB <b>bold</b>', 'Lemesos', '21323'], ['cctv', 'A1 - Test Exit', '', '']]);
  await jump(page, {center: [33.1202, 34.7101], zoom: 13, pitch: 0, bearing: 0}); await page.mouse.click(...await at(page, 33.1202, 34.7101)); const t = await cardText(page); assert.match(t || '', /Sea Road EB <b>bold<\/b>/); assert.match(t, /Speed and red-light camera/); assert.match(t, /pictures are not/);
});
T('road reports: recent ones only, no pot holes, Cyprus time', {}, async page => {
  assert.deepEqual(await page.evaluate(() => LAYERS.roads.items.map(r => [r.type, r.name, Math.floor((Date.now() - r.at) / 6e4 / 5) * 5])), [['ROAD_CLOSED', 'Closed Road', 600], ['ACCIDENT', 'Crash Avenue', 45], ['JAM', 'Jam Street', 20], ['HAZARD', '', 5]]);
  await jump(page, {center: [33.5, 34.95], zoom: 13, pitch: 0, bearing: 0}); await page.mouse.click(...await at(page, 33.5, 34.95)); assert.match(await cardText(page) || '', /Hazard on the road[\s\S]*Car stopped on the shoulder[\s\S]*[5-9] min ago/);
});
T('weather: the station where its reading is fresh, the model elsewhere', {}, async page => {
  const s = await page.evaluate(() => Object.fromEntries(LAYERS.weather.items.map(s => [s.name, [s.own, s.now.t]])));
  assert.deepEqual(s.Athalassa, [true, 13.7]); assert.equal(s.Troodos[0], false); assert(s.Troodos[1] >= 10, 'an old reading gives way to the model'); assert.equal(s['Larnaca Airport'][0], false); assert.equal(s.Kyrenia[0], false); assert.equal(s.Limassol, undefined, 'the south has its stations');
  assert.match(await page.innerText('.layers'), /Weather\s+3[5-9] min ago\s+11\b/);
  await page.evaluate(() => CARDS.weather(LAYERS.weather.items.find(s => s.name === 'Athalassa'))); let t = await cardText(page); assert.match(t, /Weather station/); assert.match(t, /13\.7 °C/); assert.match(t, /6\.2 to 17\.9 °C/); assert.match(t, /8 knots from south\b/); assert.match(t, /0\.4 mm/);
  await page.evaluate(() => CARDS.weather(LAYERS.weather.items.find(s => s.name === 'Troodos'))); t = await cardText(page); assert.match(t, /Estimate from a weather model/); assert.match(t, /2\.1 °C, 5 h ago/); assert(!/Snow/.test(t));
});
T('air quality: dust with its colour, stations without dust in grey', {}, async page => {
  assert.match(await page.innerText('.layers'), /Air quality\s+6[5-9] min ago\s+2\b/); assert.deepEqual(await page.evaluate(() => airData()[0].features.map(f => [f.properties.pm, f.properties.text])), [[128.2, '128'], [-1, '–']]);
  await page.evaluate(() => CARDS.air(LAYERS.air.items[0])); assert.match(await cardText(page), /128 µg\/m³[\s\S]*14 µg\/m³[\s\S]*50 µg\/m³ on average/);
});
T('without the National Access Point: the lists that the dashboard collected', {noRoads: true, wait: 2500}, async page => { const t = await page.innerText('.layers'); assert.match(t, /Traffic cameras\s+3 h ago\s+1\b/); assert.match(t, /Jams and closures\s+3 h ago\s+1\b/); });
T('without any weather source but the model, and without anything at all', {noLive: true}, async page => {
  assert.match(await page.innerText('.layers'), /Weather\s+model values for now\s+16\b/); assert.match(await page.innerText('.layers'), /Air quality\s+not available/);
  await page.evaluate(async () => { model = {}; const real = fetch; window.fetch = u => String(u).includes('meteo') ? Promise.reject(Error('no')) : real(u); await loadWeather(); }); assert.match(await page.innerText('.layers'), /Weather\s+not available/);
});
T('every place goes where it says', {calm: true}, async page => {
  const n = await page.evaluate(() => PLACES.length); assert.equal(n, 10);
  for (let i = 1; i < n; i++) { await page.locator('#places button').nth(i).click(); const [p, c, z] = await page.evaluate(i => [PLACES[i], map.getCenter().toArray(), map.getZoom()], i); assert(Math.abs(p[1] - c[0]) < .02 && Math.abs(p[2] - c[1]) < .02 && Math.abs(p[3] - z) < .05, [p, c, z].join(' ')); assert.equal(await page.locator('#places button').nth(i).getAttribute('aria-pressed'), 'true'); }
});
T('the tour starts, stops at the button, and stops when the map is touched', {}, async page => {
  const b = page.locator('#places button').last(); await b.click(); assert.equal(await b.innerText(), 'Stop'); await page.waitForTimeout(700); await b.click(); assert.equal(await b.innerText(), 'Tour');
  await b.click(); await page.waitForTimeout(500); await page.mouse.move(700, 400); await page.mouse.down(); await page.mouse.up(); assert.equal(await b.innerText(), 'Tour'); await page.waitForTimeout(300); assert(!await page.evaluate(() => map.isMoving()));
});
T('without the dashboard data: ships still come', {noLive: true}, async page => { const t = await page.innerText('.layers'); assert.match(t, /Aircraft\s+not available/); assert.match(t, /Ships\s+now\s+3\b/); });
T('without Open Waters: the dashboard ships, with their own credit', {noShips: true}, async page => { const t = await page.innerText('.layers'); assert.match(t, /Ships\s+3 h ago\s+1\b/); assert.match(await page.innerText('#credit'), /Data Docked/); });
T('on the dashboard address it reads the data next to it', {url: 'https://themurdoc.github.io/levantine-watch/cyprus-3d.html'}, async (page, log) => { assert.equal(await page.evaluate(() => DATA), 'data/live.json'); assert(log.asked.includes('https://themurdoc.github.io/levantine-watch/data/live.json')); assert.match(await page.innerText('.layers'), /Aircraft\s+3 h ago\s+3\b/); });
T('a link with a view keeps that view', {url: 'http://page.test/cyprus-3d.html#14/35.1/33.3/20/50'}, async page => { const [c, z, b, p] = await page.evaluate(() => [map.getCenter().toArray(), map.getZoom(), map.getBearing(), map.getPitch()]); assert(Math.abs(c[0] - 33.3) < .01 && Math.abs(c[1] - 35.1) < .01 && Math.abs(z - 14) < .01 && Math.abs(b - 20) < .1 && Math.abs(p - 50) < .1, [c, z, b, p].join()); });
T('phone: fits, menu opens, card slides over the bottom', {size: {width: 390, height: 844}, touch: true}, async page => {
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true); assert.equal(await page.isVisible('.layers'), false);
  await page.click('#fold'); assert(await page.isVisible('.layers')); assert(!await page.isVisible('#top')); assert.equal(await page.getAttribute('#fold', 'aria-expanded'), 'true'); await page.click('#fold'); assert(await page.isVisible('#top'));
  const before = await page.evaluate(() => map.getZoom()); await page.locator('.mapboxgl-ctrl-zoom-out').tap(); await page.waitForTimeout(1500); assert(await page.evaluate(() => map.getZoom()) < before - .3, 'the zoom button is covered');
  await jump(page, {center: [33.02, 34.64], zoom: 10, pitch: 0, bearing: 0}); await page.touchscreen.tap(...await at(page, 33.02, 34.64)); await page.waitForTimeout(500); assert.match(await cardText(page) || '', /BIG CARGO/);
  const box = await page.locator('#card').boundingBox(); assert(box.x === 0 && Math.abs(box.width - 390) < 2 && Math.abs(box.y + box.height - 844) < 2, JSON.stringify(box)); 
  const small = await page.evaluate(() => [...document.querySelectorAll('button')].filter(b => b.offsetParent && b.getBoundingClientRect().height < 34).map(b => b.className || b.textContent)); assert.deepEqual(small.filter(x => !/mapboxgl/.test(x)), []);
});
T('narrow old phone and tablet: nothing overlaps', {size: {width: 320, height: 568}, touch: true}, async page => {
  await page.click('#fold'); const menu = await page.locator('#side').boundingBox(); assert(menu.y + menu.height <= 568, 'the menu is taller than the screen'); await page.locator('.layer').last().scrollIntoViewIfNeeded(); assert(await page.locator('.layer').last().isVisible()); await page.click('#fold');
  for (const [w, h] of [[320, 568], [768, 1024], [1024, 768], [1920, 1080]]) { await page.setViewportSize({width: w, height: h}); await page.waitForTimeout(300);
    const clash = await page.evaluate(() => { const r = q => { const e = document.querySelector(q); return e && e.offsetParent !== null || getComputedStyle(e).position === 'fixed' ? e.getBoundingClientRect() : null; }, hit = (a, b) => a && b && a.width && b.width && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom; const s = r('#side'), t = r('#light'), k = r('#look'), d = r('#places'), n = r('.mapboxgl-ctrl-top-right .mapboxgl-ctrl-group'); return [hit(s, t) && 'side/top', hit(s, d) && 'side/places', hit(t, n) && 'light/zoom', hit(k, n) && 'look/zoom', hit(s, k) && 'side/look', hit(k, t) && 'look/light', hit(s, n) && 'side/zoom', hit(t, d) && 'top/places', document.documentElement.scrollWidth > innerWidth && 'wide'].filter(Boolean); }); assert.deepEqual(clash, [], `${w}x${h}: ${clash}`); }
});
T('a feature from 3d/ gets a layer, a row, a card, and is still there after a change of look', {edit: h => h.replace('<!-- features:', '<script src="3d/test-feature.js"></script>\n<!-- features:'), files: {'3d/test-feature.js': `
  LAYERS.demo = {name: 'Demo layer', on: false, ids: ['demo'], colour: 'red', note: 'by timetable', items: [{name: 'Stop <b>one</b>'}], start() { window.started = (window.started || 0) + 1; }};
  SOURCES.demo = [() => [collection([feature('Point', [33.2, 34.8], {i: 0})])], 'demo'];
  CARDS.demo = x => card(x.name, 'Demo', [['Line', 7]]);
  EXTRAS.push((add, css) => add({id: 'demo', type: 'circle', source: 'demo', paint: {'circle-radius': 9, 'circle-color': css('--accent')}}));
  rows();`}}, async page => {
  const row = page.locator('.layer', {hasText: 'Demo layer'}); assert.match(await row.innerText(), /by timetable\s+1/); assert.equal(await page.evaluate(() => window.started), undefined);
  await row.click(); assert.equal(await page.evaluate(() => window.started), 1); assert.equal(await page.evaluate(() => map.getLayoutProperty('demo', 'visibility')), 'visible');
  await jump(page, {center: [33.2, 34.8], zoom: 10, pitch: 0, bearing: 0}); await page.waitForTimeout(800); await page.mouse.click(...await at(page, 33.2, 34.8)); assert.match(await cardText(page) || '', /Stop <b>one<\/b>[\s\S]*Line[\s\S]*7/);
  await page.locator('#look button', {hasText: 'Satellite'}).click(); await page.waitForFunction(() => ready && map.getLayer('demo') && map.querySourceFeatures('demo').length > 0, null, {timeout: 20000}); assert.equal(await page.evaluate(() => map.getLayoutProperty('demo', 'visibility')), 'visible');
});
T('no storage (private window): works, asks each time', {token: null, edit: h => h.replace('<script>\n/* To publish', "<script>Object.defineProperty(window, 'localStorage', {get() { throw Error('blocked'); }});</script><script>\n/* To publish")}, async page => { assert(await page.evaluate(() => document.querySelector('#ask').open)); });

/* ---------- the search box (3d/search.js). The first and the fourth test read the real 3d/places.json, the others made-up places ---------- */
const NOTE = '#search [role=status]', listed = page => page.evaluate(() => [...document.querySelectorAll('#found li')].filter(l => l.offsetParent).map(l => l.innerText.replace(/\s*\n\s*/g, ' | ')));
const loaded = async page => { await page.fill('#q', 'qqqq'); await page.waitForFunction(() => /^Nothing found/.test(document.querySelector('#search [role=status]').textContent), null, {timeout: 15000}); };      // before the places are there it says "Loading"
const ask = async (page, q) => { await page.fill('#q', q); return listed(page); };
const view = page => page.evaluate(() => [...map.getCenter().toArray(), map.getZoom()]);
const close = (v, lon, lat, zoom) => Math.abs(v[0] - lon) < .02 && Math.abs(v[1] - lat) < .02 && (zoom == null || Math.abs(v[2] - zoom) < .05);
const MADE_UP = [{n: {en: 'Big Cargo', el: 'Μπιγκ Κάργκο'}, k: 'town', c: [33.5, 35.0]}, {n: {en: 'Sea Road'}, k: 'village', c: [33.1, 34.9]}, {n: {en: 'Old Fort', tr: 'Eski Kale'}, k: 'castle', c: [33.2, 35.3]}, {n: {el: 'Κάτι'}, k: 'no such kind', c: [33, 35]}];
T('search: four spellings find Nicosia, the zoom fits the kind, both sides alike', {calm: true}, async page => {
  await loaded(page);
  for (const q of ['Λευκωσία', 'Lefkoşa', 'lefkosa', 'Nicosia', 'ΛΕΥΚΩΣΙΑ', 'LEFKOŞA', '  nicosia ', 'lefkosia']) assert.equal((await ask(page, q))[0], 'Nicosia | City · Λευκωσία · Lefkoşa', q);
  assert.equal((await ask(page, 'a')).length, 8, 'eight at most'); assert.equal(await page.locator('#search a').getAttribute('href'), 'https://www.openstreetmap.org/copyright'); assert.match(await page.innerText('#search'), /Places: © OpenStreetMap contributors, ODbL/); assert.equal((await ask(page, 'girne'))[0], 'Kyrenia | City · Κερύνεια · Girne'); assert.equal((await ask(page, 'Αμμόχωστος'))[0], 'Famagusta | City · Αμμόχωστος · Gazimağusa');
  assert.match((await ask(page, 'lim'))[0], /^Limassol \| City/, 'a city before the villages that start alike');
  await ask(page, 'nicosia'); await page.keyboard.press('Enter'); await page.waitForTimeout(600); assert(close(await view(page), 33.364, 35.175, 12.5), String(await view(page)));
  const t = await cardText(page); assert.match(t, /Nicosia\s+City\s+English\s+Nicosia\s+Greek\s+Λευκωσία\s+Turkish\s+Lefkoşa\s+Source\s+© OpenStreetMap contributors, ODbL/); assert.equal(await page.locator('.mapboxgl-marker').count(), 1);
  assert.deepEqual(await page.evaluate(() => [document.querySelector('#q').value, document.querySelector('#q').ariaExpanded, document.querySelector('#found').hidden]), ['Nicosia', 'false', true]);
  assert.match((await ask(page, 'girne kalesi'))[0], /^Kyrenia Castle \| Castle/); await page.keyboard.press('Enter'); await page.waitForTimeout(600); assert(close(await view(page), 33.322, 35.342, 16.6), 'a castle from nearer than a town: ' + await view(page));
  assert.equal(await page.locator('.mapboxgl-marker').count(), 1, 'one pin, at the last place');
});
T('search: a ship, an aircraft, a camera and a station open their cards; a town comes before a ship of the same name', {calm: true, files: {'3d/places.json': MADE_UP}}, async page => {
  await loaded(page);
  assert.deepEqual(await ask(page, 'big cargo'), ['Big Cargo | Town · Μπιγκ Κάργκο', 'BIG CARGO | Cargo ship']); assert.deepEqual(await ask(page, 'sea road'), ['Sea Road | Village', 'Sea Road EB <b>bold</b> | Speed and red-light camera']);
  await page.keyboard.press('Enter'); assert.match(await cardText(page), /Sea Road\s+Village\s+Source\s+© OpenStreetMap/, 'one name of unknown language: no language is claimed'); await ask(page, 'sea road');
  assert.equal(await page.locator('#found b b').count(), 0, 'a name from outside became markup'); assert.deepEqual(await ask(page, 'κατι'), [], 'a kind that the page does not know');
  await ask(page, 'big cargo'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter'); await page.waitForTimeout(600);
  assert.match(await cardText(page) || '', /BIG CARGO[\s\S]*Cargo ship[\s\S]*11\.4 knots/); assert(close(await view(page), 33.02, 34.64, 13.5), String(await view(page))); assert.equal(await page.locator('.mapboxgl-marker').count(), 0, 'a ship moves: no pin');
  await page.locator('.layer', {hasText: 'Ships'}).click(); assert.equal(await page.evaluate(() => LAYERS.ships.on), false);
  assert.deepEqual(await ask(page, '212000003'), ['MOORED TANKER | Tanker']); assert.equal(await page.isVisible('#search a'), false, 'no place in the list: no credit for places'); await page.keyboard.press('Enter'); assert.match(await cardText(page), /MOORED TANKER/); assert.equal(await page.evaluate(() => LAYERS.ships.on && map.getLayoutProperty('ships', 'visibility')), 'visible', 'what was found is switched on');
  assert.deepEqual(await ask(page, 'test101'), ['TEST101 | Aircraft']); await page.keyboard.press('Enter'); await page.waitForTimeout(600); assert.match(await cardText(page), /TEST101[\s\S]*BGY to SHJ/); assert(close(await view(page), 32.6, 34.95, 9.5));
  assert.deepEqual(await ask(page, 't7-aaa'), ['TEST101 | Aircraft'], 'by its registration'); assert.deepEqual(await ask(page, 'rcht'), ['RCHTEST | Military aircraft']);
  assert.deepEqual(await ask(page, 'athal'), ['Athalassa | Weather station']); await page.keyboard.press('Enter'); assert.match(await cardText(page), /Athalassa[\s\S]*13\.7 °C/);
  assert.deepEqual(await ask(page, 'kyrenia'), ['Kyrenia | Weather, estimate from a model', 'Kyrenia Castle | Landmark in 3D']); assert.deepEqual(await ask(page, 'mari'), ['Mari - Industrial Station | Air quality station']); assert.deepEqual(await ask(page, 'jam st'), ['Jam Street | Traffic jam', 'Old Jam Street | Traffic jam'].slice(0, 1));
  await page.evaluate(() => { FINDS.demo = {kind: 'Bus stop', zoom: 17, items: () => [{name: 'Solomou Square', code: 'S1', lon: 33.36, lat: 35.17}, {name: 'Nowhere'}], names: s => [s.name, s.code], open: s => card(s.name, 'Bus stop', [['Code', s.code]])}; });
  assert.deepEqual(await ask(page, 's1'), ['Solomou Square | Bus stop'], 'what another feature added'); assert.deepEqual(await ask(page, 'nowhere'), []); await ask(page, 'solomou sq'); await page.keyboard.press('Enter'); await page.waitForTimeout(600);
  assert.match(await cardText(page), /Solomou Square\s+Bus stop\s+Code\s+S1/); assert(close(await view(page), 33.36, 35.17, 17));
});
T('search: nothing found says so, and so does a list of places that did not come', {calm: true, files: {'3d/places.json': 'this is not a list'}}, async page => {
  await page.keyboard.press('/'); await page.fill('#q', 'zzzz'); await page.waitForFunction(() => /could not be loaded/.test(document.querySelector('#search [role=status]').textContent));
  assert.equal(await page.innerText(NOTE), 'Nothing found. The names of places could not be loaded.'); assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('#search [role=status]')).position), 'static', 'the message is hidden');
  assert.deepEqual(await page.evaluate(() => [document.querySelector('#q').ariaExpanded, document.querySelector('#found').hidden, document.querySelector('#q').getAttribute('aria-activedescendant')]), ['false', true, null]);
  const before = await view(page); await page.keyboard.press('Enter'); await page.keyboard.press('ArrowDown'); await page.waitForTimeout(300); assert.deepEqual(await view(page), before, 'Enter went somewhere'); assert.equal(await cardText(page), null);
  assert.deepEqual(await ask(page, 'big'), ['BIG CARGO | Cargo ship'], 'ships are found without the places'); assert.match(await page.innerText(NOTE), /^1 found\. The names of places could not be loaded\.$/);
  await page.fill('#q', ''); assert.equal(await page.evaluate(() => document.querySelector('#search [role=status]').textContent), '');
});
T('search: the keyboard, and what a screen reader is told', {}, async page => {
  assert.equal(await page.getAttribute('#q', 'aria-expanded'), 'false', 'combobox starts collapsed');
  const state = () => page.evaluate(() => { const q = document.querySelector('#q'); return [q.ariaExpanded, q.getAttribute('aria-activedescendant'), [...document.querySelectorAll('#found [aria-selected=true]')].map(o => o.id).join()]; });
  assert.notEqual(await page.evaluate(() => document.activeElement.id), 'q'); await page.keyboard.press('/'); assert.equal(await page.evaluate(() => document.activeElement.id), 'q'); await loaded(page);
  assert.deepEqual(await page.evaluate(() => { const q = document.querySelector('#q'), l = document.getElementById(q.getAttribute('aria-controls')); return [q.getAttribute('role'), q.getAttribute('aria-autocomplete'), l.getAttribute('role'), !!l.ariaLabel, document.querySelector('label[for=q]').textContent, document.querySelector('#search').getAttribute('role'), document.querySelector('#search [role=status]').getAttribute('role')]; }),
    ['combobox', 'list', 'listbox', true, 'Search for a place, a ship or an aircraft', 'search', 'status']);
  await page.fill('#q', ''); await page.keyboard.type('lar/'); assert.equal(await page.inputValue('#q'), 'lar/', 'a stroke inside the box is a letter'); await page.keyboard.press('Backspace');
  const n = (await listed(page)).length; assert(n > 2 && n <= 8); assert.deepEqual(await state(), ['true', 'found-0', 'found-0']); assert.equal(await page.evaluate(() => [...document.querySelectorAll('#found li')].every(l => l.getAttribute('role') === 'option' && l.id)), true);
  assert.equal(await page.evaluate(() => document.querySelector('#search [role=status]').textContent), n + ' found');
  await page.keyboard.press('ArrowDown'); assert.deepEqual(await state(), ['true', 'found-1', 'found-1']); await page.keyboard.press('ArrowUp'); await page.keyboard.press('ArrowUp'); assert.deepEqual(await state(), ['true', `found-${n - 1}`, `found-${n - 1}`], 'up from the first is the last');
  await page.keyboard.press('ArrowDown'); assert.deepEqual(await state(), ['true', 'found-0', 'found-0']);
  await page.keyboard.press('Escape'); assert.deepEqual(await state(), ['false', null, 'found-0']); assert.equal(await page.isVisible('#found'), false); assert.equal(await page.inputValue('#q'), 'lar');
  await page.keyboard.press('ArrowDown'); assert.deepEqual(await state(), ['true', 'found-0', 'found-0'], 'the arrow opens the list again'); await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); assert.equal(await page.inputValue('#q'), '', 'the second Escape empties the box');
  await page.keyboard.type('paphos'); assert.match((await listed(page))[0], /^Paphos \| City/); await page.keyboard.press('Enter'); await page.waitForTimeout(300);
  assert.equal(await page.evaluate(() => map.isMoving()), true, 'it flies'); assert.equal(await page.evaluate(() => document.activeElement.id), 'q'); assert.deepEqual((await state()).slice(0, 2), ['false', null]);
  await page.waitForFunction(() => !map.isMoving(), null, {timeout: 15000}); assert(close(await view(page), 32.423, 34.774, 12.5), String(await view(page)));
  await page.fill('#q', 'lar'); await page.locator('#found li').nth(0).hover(); await page.mouse.down(); assert.equal(await page.evaluate(() => document.activeElement.id), 'q', 'a click on the list took the focus'); await page.mouse.up();
});
T('search on a phone: behind a button, fits the screen, and the credits stay in reach', {size: {width: 390, height: 844}, touch: true, calm: true, files: {'3d/places.json': MADE_UP}}, async page => {
  const over = (a, b) => page.evaluate(([a, b]) => { const box = q => { if (q === 'h1') { const r = document.createRange(); r.selectNodeContents(document.querySelector('#side h1')); return r.getBoundingClientRect(); } return document.querySelector(q).getBoundingClientRect(); }, x = box(a), y = box(b); return x.left < y.right && y.left < x.right && x.top < y.bottom && y.top < x.bottom; }, [a, b]);
  await page.evaluate(() => new Promise(done => { map.once('idle', done); map.addSource('osm', {type: 'geojson', data: collection([]), attribution: '© OpenStreetMap'}); map.addLayer({id: 'osm', type: 'circle', source: 'osm', slot: 'top'}); }));   // the stand-in for Mapbox carries no credit; Mapbox's own sources carry this one
  for (const width of [320, 390]) {
    await page.setViewportSize({width, height: width === 320 ? 568 : 844}); await page.waitForTimeout(300);
    assert.equal(await page.isVisible('#q'), false); assert.equal(await page.getAttribute('#find', 'aria-expanded'), 'false'); assert.equal(await over('h1', '#find'), false, width + ': the button covers the title'); assert.equal(await over('#find', '#fold'), false);
    await page.tap('#find'); assert.equal(await page.isVisible('#q'), true); assert.equal(await page.evaluate(() => document.activeElement.id), 'q'); assert.equal(await page.getAttribute('#find', 'aria-expanded'), 'true'); assert.equal(await page.isVisible('#top'), false);
    await loaded(page); assert.equal(await page.isVisible(NOTE), true, 'nobody sees that nothing was found'); assert.deepEqual(await ask(page, 'old fort'), ['Old Fort | Castle · Eski Kale']); assert.equal(await page.isVisible('#search a'), true, 'the credit for the places'); await ask(page, 'o');
    assert.deepEqual(await page.evaluate(() => [document.documentElement.scrollWidth <= innerWidth, document.querySelector('#side').getBoundingClientRect().bottom <= innerHeight, [...document.querySelectorAll('#found li, #find, #q')].every(e => e.getBoundingClientRect().height >= 34), parseFloat(getComputedStyle(document.querySelector('#q')).fontSize) >= 16]), [true, true, true, true]);
    const credit = page.locator('.mapboxgl-ctrl-attrib'); assert.equal(await credit.isVisible(), true); assert.equal(await over('.mapboxgl-ctrl-attrib', '#side'), false); assert.equal(await over('.mapboxgl-ctrl-attrib', '#places'), false);
    if (!await credit.evaluate(c => c.classList.contains('mapboxgl-compact-show'))) await page.tap('.mapboxgl-ctrl-attrib-button');
    await page.waitForFunction(() => document.querySelector('#dock').style.bottom, null, {timeout: 5000}).catch(() => {});             // the places move up a moment after the credits open
    assert.match(await credit.innerText(), /© OpenStreetMap/); assert.match(await credit.innerText(), /CyNAP/); assert.equal(await page.evaluate(() => { const c = document.querySelector('.mapboxgl-ctrl-attrib'), r = c.getBoundingClientRect(); return r.top >= 0 && [.1, .5, .9].every(x => [.1, .5, .9].every(y => document.querySelector('#map').contains(document.elementFromPoint(r.left + r.width * x, r.top + r.height * y)))); }), true, width + ': something of ours covers the opened credits');
    await page.tap('.mapboxgl-ctrl-attrib-button'); assert.equal(await page.locator('.mapboxgl-ctrl-attrib-inner').isVisible(), false);
    await ask(page, 'old fort'); await page.tap('#found li'); await page.waitForTimeout(600); assert(close(await view(page), 33.2, 35.3, 16.6), String(await view(page)));
    assert.equal(await page.isVisible('#q'), false, 'the box goes back behind its button'); assert.equal(await page.isVisible('#top'), true); assert.match(await cardText(page), /Old Fort\s+Castle\s+English\s+Old Fort\s+Turkish\s+Eski Kale/);
    for (const selector of ['.mapboxgl-ctrl-attrib-button', '.mapboxgl-ctrl-logo', '#credit'])
      assert.equal(await over('#card', selector), false, selector + ' hidden by search card');
    await page.click('#card .close');
  }
  await page.tap('#find'); await page.tap('#fold'); assert.equal(await page.isVisible('#q'), false, 'the layers and the search are not open together'); assert.equal(await page.isVisible('.layers'), true);
  await page.tap('#find'); assert.equal(await page.isVisible('.layers'), false); assert.equal(await page.isVisible('#q'), true); await page.keyboard.press('Escape'); assert.equal(await page.inputValue('#q'), ''); await page.keyboard.press('Escape'); assert.equal(await page.isVisible('#q'), false, 'Escape empties the box, then puts it away');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'find');
});

T('search: eight results leave the ship credit clear on a narrow phone', {size: {width: 320, height: 568}, touch: true}, async page => {
  await page.tap('#find'); await loaded(page);
  assert.equal((await ask(page, 'a')).length, 8);
  const clear = () => page.evaluate(() => $('#side').getBoundingClientRect().bottom <= $('#credit').getBoundingClientRect().top);
  assert(await clear(), 'results overlap the ship credit');
  await page.tap('.mapboxgl-ctrl-attrib-button'); await page.waitForTimeout(300);
  assert(await clear(), 'expanded map credits push the ship credit onto search');
});
T('review: empty index finishes', {files: {'3d/places.json': []}}, async page => {
  await Promise.all([page.waitForResponse('**/3d/places.json'), page.fill('#q', 'late ship')]);
  await page.waitForTimeout(200);
  assert.equal(await page.innerText(NOTE), 'Nothing found');
});
T('review: late layers update without typing again', {}, async page => {
  await loaded(page); await page.fill('#q', 'late ship');
  await page.evaluate(() => { ships = [{...ships[0], name: 'Late Ship'}]; refresh('ships'); });
  assert.deepEqual(await listed(page), ['Late Ship | Cargo ship']);
  await page.keyboard.press('Escape');
  await page.evaluate(() => refresh('ships'));
  assert.deepEqual(await listed(page), []);
});
for (const key of ['Enter', 'Escape', 'Tab']) T('review: slow places respect ' + key, {calm: true}, async page => {
  let release;
  const gate = new Promise(resolve => release = resolve);
  await page.route('**/3d/places.json', async route => { await gate; await route.fulfill({json: MADE_UP}); });
  await page.keyboard.press('/'); await page.fill('#q', 'big cargo');
  await page.keyboard.press(key);
  if (key === 'Tab') await page.waitForTimeout(350);
  const response = page.waitForResponse('**/3d/places.json');
  release(); await response;
  await page.waitForTimeout(400);
  assert.deepEqual(await listed(page), [], 'closed results reopened');
  if (key === 'Enter') assert.match(await cardText(page) || '', /Big Cargo\s+Town/);
  else assert.equal(await cardText(page), null);
});

/* ---------- buses (3d/buses.js), on the made-up timetables of collector/tests/test_buses.py: what the collector makes of them is tests/cyprus-3d/buses.json.
   March 2027: line 7 of "NPT" runs A, B, C, D on weekdays at 08:00 (B and C in the same minute) and D to A on Sundays at 10:00; line N1 on Saturdays 23:50 to 24:20;
   line 20 of "Intercity Buses" from B at 08:03 and 08:07:30 every day; the timetable of "Pame Express" ended in February. The clock is fixed in every test. ---------- */
const BUSES = Object.fromEntries(Object.entries(require('./buses.json')).map(([k, v]) => [`data/buses/${k}.json`, v])), BUS_ROW = '.layer:has-text("Buses")';
const A = [33.36, 35.17], B = [33.37, 35.17], C = [33.38, 35.17], D = [33.38, 35.18];
const clock = (page, t) => page.evaluate(t => { LAYERS.buses.now = () => Date.parse(t); if (LAYERS.buses.on) refresh('buses'); }, t);
// The layer is on when every operator's file has been answered, not when the first one is in: until then the row says "Loading: ..."
const settled = () => LAYERS.buses.note && !/Loading/.test(LAYERS.buses.note);
const busesOn = async (page, t, n) => { await clock(page, t); await page.click(BUS_ROW); await page.waitForFunction(`LAYERS.buses.count === ${n} && (${settled})()`, null, {timeout: 10000}); };
// Waits for what the assertion after it expects, however slow the machine is. If it never comes, that assertion says what is wrong.
const until = (page, f, arg) => page.waitForFunction(f, arg, {timeout: 8000}).catch(() => {});
const hold = async (page, file) => { let go; const gate = new Promise(done => { go = done; }); await page.route('**/data/buses/' + file, async r => { await gate; await r.fallback(); }); return go; };      // this file waits until go() is called
const running = page => page.evaluate(() => LAYERS.buses.items.filter(x => x.bus).map(b => [b.op.name, b.op.routes[b.op.patterns[b.op.times[b.t][0]][0]][0], +b.lon.toFixed(5), +b.lat.toFixed(5), Math.round(b.way)]));
const nearly = (a, b) => a.length === b.length && a.every((x, i) => typeof x === 'number' ? Math.abs(x - b[i]) < 2e-5 + (Math.abs(b[i]) > 1 && Number.isInteger(b[i]) ? 1 : 0) : x === b[i]);
const solo = d => ({'data/buses/index.json': {operators: [BUSES['data/buses/index.json'].operators[0]]}, 'data/buses/npt.json': {...BUSES['data/buses/npt.json'], ...d}});
T('M2 review: last service day still has a 24:10 departure', {files: solo({trips: [[1, 0, [1430]]]})}, async page => {
  await busesOn(page, '2027-04-01T00:05:00+03:00', 1);
  assert.doesNotMatch(await page.innerText(BUS_ROW), /ended/i);
  await page.evaluate(() => CARDS.buses(LAYERS.buses.items.find(x => x.id === 'C')));
  assert.match(await cardText(page), /00:10/);
  assert.doesNotMatch(await cardText(page), /has ended/);
  await clock(page, '2027-04-01T00:20:01+03:00');
  assert.match(await page.innerText(BUS_ROW), /timetables ended 31 Mar 2027/);
});
T('M2 review: Sunday service starts before wall midnight at spring clock change', {files: solo({trips: [[2, 2, [30]]]})}, async page => {
  await clock(page, '2027-03-27T23:35:00+02:00'); await page.click(BUS_ROW);
  await page.waitForFunction(settled);
  assert.equal((await running(page)).length, 1);
});
T('M2 review: late file cannot put a route behind a closed card', {files: BUSES}, async page => {
  const release = await hold(page, 'npt.json');
  await clock(page, '2027-03-01T08:02:30+02:00'); await page.click(BUS_ROW);
  await page.waitForFunction(() => /Loading: NPT\./.test(LAYERS.buses.note));
  await page.evaluate(() => { FINDS.lines.open(FINDS.lines.items()[0]); $('#card .close').click(); });
  release(); await page.waitForFunction(settled);
  await page.waitForTimeout(450); // let the pending 300ms route lookup run
  assert.equal(await page.evaluate(() => map.getSource('buses-route').serialize().data.features.length), 0);
});
T('M2 review: a bad route reference must not disable shared stop cards', {files: {...BUSES, 'data/buses/intercity.json': {...BUSES['data/buses/intercity.json'], patterns: [[99, 0, '', [0, 1], [0, 1439]]]}}}, async page => {
  await busesOn(page, '2027-03-01T08:02:30+02:00', 1);
  await page.evaluate(() => CARDS.buses(LAYERS.buses.items.find(x => x.id === 'B')));
  assert.match(await cardText(page), /08:05/);
  assert.match(await page.innerText(BUS_ROW), /Not loaded: Intercity Buses/);
});
T('buses: nothing is asked for until the layer is switched on; then a bus stands where the timetable says, and its card says line, destination and next stops', {files: BUSES}, async (page, log) => {
  assert.match(await page.innerText(BUS_ROW), /Buses\s+by timetable, not GPS\s*$/); assert.deepEqual(log.asked.filter(u => u.includes('/buses/')), [], 'asked before the layer was on');
  assert.equal(await page.evaluate(() => map.getLayoutProperty('buses', 'visibility')), 'none');
  await busesOn(page, '2027-03-01T08:02:30+02:00', 1);                 // a Monday, two and a half minutes after the bus left A: half way to B
  assert.deepEqual(log.asked.filter(u => u.includes('/buses/')).map(u => u.split('/buses/')[1]).sort(), ['index.json', 'intercity.json', 'npt.json', 'pame.json']);
  assert.match(await page.innerText(BUS_ROW), /Buses\s+by timetable, not GPS\. Ended: Pame Express 28 Feb 2027\s+1$/);
  let now = await running(page); assert(now.length === 1 && nearly(now[0], ['NPT', '7', 33.365, 35.17, 90]), JSON.stringify(now));
  await jump(page, {center: [33.365, 35.17], zoom: 12, pitch: 0, bearing: 0}); await until(page, () => map.queryRenderedFeatures({layers: ['buses']}).length === 1);
  assert.deepEqual(await page.evaluate(() => [map.queryRenderedFeatures({layers: ['buses']}).length, map.queryRenderedFeatures({layers: ['buses-box']}).length, map.queryRenderedFeatures({layers: ['buses-stops']}).length]), [1, 0, 0], 'from afar: a dot, no box, no stops');
  await page.mouse.click(...await at(page, 33.365, 35.17));
  let t = await cardText(page); assert.match(t || '', /^×?\s*Line 7\s+Bus of NPT, by timetable, not GPS\s+To\s+Delta\s+Route\s+Alpha - Delta\s+Next stop\s+Beta <b>Street<\/b>, 08:05\s+Then\s+Gamma Avenue, 08:05\s+Then\s+Delta Station, 08:10\s+Started\s+08:00\s+Source\s+Timetable of NPT, 1 Mar 2027 to 31 Mar 2027, fetched 1 Mar 2027\. National Access Point, CC BY 4\.0/);
  assert.match(t, /The real bus may be early, late or not running/); assert.equal(await page.locator('#card b').count(), 0, 'a name from a timetable became markup');
  assert.deepEqual(await page.evaluate(() => map.getSource('buses-route').serialize().data.features.map(f => [f.properties.c, f.geometry.coordinates.length])), [['#0000FF', 3]], 'the line of the chosen bus is drawn, in its own colour');
  await page.click('#card .close'); await until(page, () => map.getSource('buses-route').serialize().data.features.length === 0); assert.equal(await page.evaluate(() => map.getSource('buses-route').serialize().data.features.length), 0, 'and goes with its card');
  await jump(page, {center: [33.365, 35.17], zoom: 16.5, pitch: 0, bearing: 0}); await until(page, () => map.queryRenderedFeatures({layers: ['buses-box']}).length === 1 && map.queryRenderedFeatures({layers: ['buses']}).length === 0);
  assert.deepEqual(await page.evaluate(() => [map.queryRenderedFeatures({layers: ['buses']}).length, map.queryRenderedFeatures({layers: ['buses-box']}).length, map.getPaintProperty('buses-box', 'fill-extrusion-color'), map.getSource('buses-box').serialize().data.features[0].properties.c]), [0, 1, ['get', 'c'], '#ff6b9d'], 'near: a box in the colour of its operator');
  await page.mouse.click(...await at(page, 33.365, 35.17)); assert.match(await cardText(page) || '', /Line 7/);
  // B and C share a minute: the bus is at B when it begins and passes C during it, on the way to D
  await clock(page, '2027-03-01T08:05:30+02:00');
  await page.evaluate(() => CARDS.buses(LAYERS.buses.items.find(x => x.bus && x.op.key === 'npt')));
  assert.match(await cardText(page), /Next stop\s+Gamma Avenue, 08:05/, 'still approaching the second stop in the same minute');
  await clock(page, '2027-03-01T08:06:00+02:00');
  assert((await running(page))[0][2] >= 33.38, 'must have passed C within its published minute');
  await clock(page, '2027-03-01T08:07:30+02:00'); now = await running(page);
  assert(now.length === 3 && nearly(now[0], ['NPT', '7', 33.38, 35.17 + .01 * 91 / 241, 0]) && nearly(now[1], ['Intercity Buses', '20', 33.37 + .01 * 4.5 / 17, 35.17 + .01 * 4.5 / 17, 39]) && nearly(now[2], ['Intercity Buses', '20', 33.37, 35.17, 39]), JSON.stringify(now));
  assert.match(await page.innerText(BUS_ROW), /\s3$/);
  await clock(page, '2027-03-01T08:10:01+02:00'); assert.deepEqual((await running(page)).map(b => b[1]), ['20', '20'], 'the bus of line 7 has arrived');
  await page.evaluate(() => CARDS.buses(LAYERS.buses.items.find(x => x.bus))); assert.match(await cardText(page), /Line 20\s+Bus of Intercity Buses, by timetable, not GPS\s+To\s+Delta Station, the long way round\s+Route\s+Beta - Delta\s+Next stop\s+Delta Station, 08:20\s+Started\s+08:03/);
});
T('buses: after midnight, on a Sunday, on a holiday, and when the clocks change', {files: BUSES}, async page => {
  await busesOn(page, '2027-03-07T00:15:00+02:00', 1);                 // Sunday, a quarter past midnight: Saturday's night bus, between C (24:10) and D (24:20)
  let now = await running(page); assert(nearly(now[0], ['NPT', 'N1', 33.38, 35.175, 0]), JSON.stringify(now));
  await page.evaluate(() => CARDS.buses(LAYERS.buses.items.find(x => x.bus)));
  assert.match(await cardText(page), /Line N1\s+Bus of NPT, by timetable, not GPS\s+To\s+Delta Station\s+Route\s+Night line\s+Next stop\s+Delta Station, 00:20\s+Started\s+23:50/, 'a headsign that the publisher cut gives way to the last stop');
  const at = async t => { await clock(page, t); return (await running(page)).map(b => b[0] + ' ' + b[1]); };
  assert.deepEqual(await at('2027-03-06T00:15:00+02:00'), [], 'no night bus on Friday');
  assert.deepEqual(await at('2027-03-06T23:55:00+02:00'), ['NPT N1', 'Intercity Buses 20'].slice(0, 1));
  assert.deepEqual(await at('2027-03-07T10:05:00+02:00'), ['NPT 7'], 'the Sunday bus'); assert(nearly((await running(page))[0], ['NPT', '7', 33.37, 35.175, -121]));
  assert.deepEqual(await at('2027-03-08T10:05:00+02:00'), [], 'not on a Monday'); assert.deepEqual(await at('2027-03-06T08:02:00+02:00'), [], 'no weekday bus on a Saturday');
  assert.deepEqual(await at('2027-03-25T08:04:00+02:00'), ['Intercity Buses 20'], 'the holiday: no weekday bus'); assert.deepEqual(await at('2027-03-25T10:05:00+02:00'), ['NPT 7'], 'the holiday runs as a Sunday');
  assert.deepEqual(await at('2027-03-26T06:02:00Z'), ['NPT 7'], '08:02 in winter'); assert.deepEqual(await at('2027-03-29T05:02:00Z'), ['NPT 7'], '08:02 in summer'); assert.deepEqual(await at('2027-03-26T05:02:00Z'), []);
  assert.deepEqual(await at('2027-03-27T22:15:00Z'), ['NPT N1'], 'the night bus before the clocks change'); assert.deepEqual(await at('2027-03-28T07:05:00Z'), ['NPT 7'], '10:05 summer time'); assert.deepEqual(await at('2027-03-28T08:05:00Z'), []);
});
T('buses: stops from zoom 14, and a click shows the next five departures of every operator there, in Cyprus time', {files: BUSES}, async page => {
  await busesOn(page, '2027-03-01T08:02:30+02:00', 1);
  const stopsSeen = () => page.evaluate(() => map.queryRenderedFeatures({layers: ['buses-stops']}).length);
  await jump(page, {center: B, zoom: 13.6, pitch: 0, bearing: 0}); await page.waitForTimeout(500); assert.equal(await stopsSeen(), 0);
  await jump(page, {center: B, zoom: 14.2, pitch: 0, bearing: 0}); await until(page, () => map.queryRenderedFeatures({layers: ['buses-stops']}).length === 4); assert.equal(await stopsSeen(), 4, 'a stop that three operators use is one stop');
  await page.mouse.click(...await at(page, ...B));
  let t = await cardText(page); assert.match(t || '', /Beta <b>Street<\/b>\s+Bus stop 102\. Next departures by timetable, not GPS\s+08:03\s+Line 20 to Delta Station, the long way round · Intercity Buses\s+08:05\s+Line 7 to Delta · NPT\s+08:07\s+Line 20 to Delta Station, the long way round · Intercity Buses\s+09:06\s+Line 7 to Delta · NPT\s+tomorrow 08:03\s+Line 20 to Delta Station, the long way round · Intercity Buses\s+Lines\s+7, 20\s+Source\s+Timetables of NPT, Intercity Buses, Pame Express\. National Access Point, CC BY 4\.0\s+Cyprus time, after 08:02\. A real bus may be early or late\. The timetable of Pame Express has ended\./);
  assert.equal(await page.locator('#card dt').count(), 7, 'five departures, the lines, the source'); assert.equal(await page.locator('#card b').count(), 0);
  const card = async (id, t) => { await clock(page, t); await page.evaluate(id => CARDS.buses(LAYERS.buses.items.find(x => x.id === id)), id); return (await cardText(page)).replace(/\s*\n\s*/g, ' | '); };
  assert.match(await card('A', '2027-03-06T23:45:00+02:00'), /Alpha Square \| Bus stop 101\. [^|]+\| 23:50 \| Line N1 to Delta Station · NPT \| Mon 08:00 \| Line 7 to Delta · NPT \| Mon 09:01 \| Line 7 to Delta · NPT \| Tue 08:00 \| [^|]+\| Tue 09:01 \| [^|]+\| Greek \| Πλατεία Άλφα \| Lines \| 7, N1 \|/);
  assert.match(await card('C', '2027-03-07T00:05:00+02:00'), /Gamma Avenue \| [^|]+\| 00:10 \| Line N1 to Delta Station · NPT \| tomorrow 08:05 \| Line 7 to Delta · NPT \|/, 'ten past midnight belongs to the day before');
  assert.match(await card('D', '2027-03-06T12:00:00+02:00'), /Delta Station \| [^|]+\| tomorrow 10:00 \| Line 7 to Alpha · NPT \| 14 Mar 10:00 .*21 Mar 10:00 .*25 Mar 10:00 .*28 Mar 10:00 \| Line 7 to Alpha · NPT \| Lines \| 7, 20, N1 \|/, 'five departures even for a weekly service; no arrivals');
  assert.match(await card('A', '2027-03-24T09:01:01+02:00'), /\| Fri 08:00 \| Line 7 to Delta · NPT \| Fri 09:01 \| [^|]+\| Sat 23:50 \| Line N1 [^|]+\| Mon 08:00 \| [^|]+\| Mon 09:01 \|/, 'over the holiday and the weekend');
  assert.match(await card('A', '2027-03-28T02:30:00+02:00'), /\| tomorrow 08:00 \| Line 7 to Delta · NPT \|/); assert.match(await card('D', '2027-03-28T08:00:00+03:00'), /\| 10:00 \| Line 7 to Alpha · NPT \|/, 'the day the clocks change');
});
T('buses: a timetable that has run out is named in the row; missing files are too', {files: BUSES}, async page => {
  await busesOn(page, '2027-03-31T23:00:00+03:00', 0); assert.match(await page.innerText(BUS_ROW), /by timetable, not GPS\. Ended: Pame Express 28 Feb 2027\s+0$/);
  await clock(page, '2027-04-01T08:02:00+03:00'); assert.match(await page.innerText(BUS_ROW), /Buses\s+timetables ended 31 Mar 2027\s+0$/); assert.deepEqual(await running(page), []);
  await page.evaluate(() => CARDS.buses(LAYERS.buses.items.find(x => x.id === 'A'))); assert.match(await cardText(page), /Departures\s+none: the timetable ended on 31 Mar 2027/);
  await clock(page, '2027-02-27T08:02:00+02:00'); assert.match(await page.innerText(BUS_ROW), /by timetable, not GPS\. Not yet: NPT from 1 Mar 2027, Intercity Buses from 1 Mar 2027\s+0$/); assert.deepEqual(await running(page), [], 'that Saturday the old timetable has no bus at 08:02');
  await clock(page, '2027-02-26T08:02:00+02:00'); assert.deepEqual((await running(page)).map(b => b[0]), ['Pame Express']);
});
T('buses: without the files the row says so and nothing breaks; one missing file is named', {files: {'data/buses/index.json': BUSES['data/buses/index.json'], 'data/buses/npt.json': BUSES['data/buses/npt.json'], 'data/buses/pame.json': '{"key":"pame","trips":"nonsense"}'}}, async (page, log) => {
  await busesOn(page, '2027-03-01T08:02:30+02:00', 1);
  assert.match(await page.innerText(BUS_ROW), /by timetable, not GPS\. Ended: Pame Express 28 Feb 2027\. Not loaded: Intercity Buses, Pame Express\s+1$/);
  await page.evaluate(() => CARDS.buses(LAYERS.buses.items.find(x => x.id === 'B'))); assert.match(await cardText(page), /08:05\s+Line 7 to Delta · NPT\s+09:06/);
});
T('buses: while a file is on its way the row names it, and the end is the same whichever file came first', {files: BUSES}, async page => {
  const go = await hold(page, 'npt.json'); await clock(page, '2027-03-01T08:02:30+02:00'); await page.click(BUS_ROW);      // the first operator of the list comes last
  const stops = () => page.evaluate(() => LAYERS.buses.items.filter(x => x.stop).map(s => [s.id, s.uses.map(u => u[0].name).join(', ')]));
  await page.waitForFunction(() => /Loading: NPT\./.test(LAYERS.buses.note || ''), null, {timeout: 10000});       // the two other files are in, in whichever order
  assert.match(await page.innerText(BUS_ROW), /Buses\s+by timetable, not GPS\. Loading: NPT\. Ended: Pame Express 28 Feb 2027\s+0$/); assert.deepEqual(await running(page), [], 'the bus of that minute is in the file that has not come');
  assert.deepEqual(await stops(), [['B', 'Intercity Buses, Pame Express'], ['D', 'Intercity Buses, Pame Express'], ['A', 'Pame Express'], ['C', 'Pame Express']]);
  const b = await page.evaluateHandle(() => LAYERS.buses.items.find(x => x.id === 'B'));
  await page.evaluate(b => CARDS.buses(b), b);
  assert.doesNotMatch(await cardText(page), /08:05/);
  go(); await page.waitForFunction(`LAYERS.buses.count === 1 && (${settled})()`, null, {timeout: 10000});
  assert.match(await page.innerText(BUS_ROW), /Buses\s+by timetable, not GPS\. Ended: Pame Express 28 Feb 2027\s+1$/); assert.deepEqual(await running(page), [['NPT', '7', 33.365, 35.17, 90]]);
  assert.deepEqual(await stops(), [['A', 'NPT, Pame Express'], ['B', 'NPT, Intercity Buses, Pame Express'], ['C', 'NPT, Pame Express'], ['D', 'NPT, Intercity Buses, Pame Express']], 'operators and stops in the order of the list');
  assert(await page.evaluate(b => LAYERS.buses.items.find(x => x.id === 'B') === b, b), 'a stop stays the same thing when another file comes');
  assert.match(await cardText(page), /08:05/, 'the open card must include the late operator');
  assert.match(await cardText(page), /08:03\s+Line 20 to Delta Station, the long way round · Intercity Buses\s+08:05\s+Line 7 to Delta · NPT\s+08:07[^]*Timetables of NPT, Intercity Buses, Pame Express\. National Access Point, CC BY 4\.0/);
});
T('buses: retry one missing operator without duplicating the rest', {files: BUSES}, async page => {
  await page.route('**/data/buses/npt.json', r => r.abort(), {times: 1});
  await busesOn(page, '2027-03-01T08:02:30+02:00', 0);
  assert.match(await page.innerText(BUS_ROW), /Not loaded: NPT/);
  await page.click(BUS_ROW); await page.click(BUS_ROW);
  await until(page, () => LAYERS.buses.count === 1);
  assert.deepEqual(await page.evaluate(() => LAYERS.buses.items.find(x => x.id === 'B').uses.map(([o]) => o.key)), ['npt', 'intercity', 'pame']);
});
T('buses: malformed stops must not break other operators', {files: {...BUSES, 'data/buses/intercity.json': {...BUSES['data/buses/intercity.json'], stops: null}}}, async page => {
  await busesOn(page, '2027-03-01T08:02:30+02:00', 1);
  assert.match(await page.innerText(BUS_ROW), /Not loaded: Intercity Buses\s+1$/);
  assert.equal(await page.evaluate(() => LAYERS.buses.items.find(s => s.id === 'B').uses.length), 2);
});
const north = JSON.parse(JSON.stringify(BUSES['data/buses/npt.json']));
north.stops[0] = ['A', '101', 'Çınar <b>Meydanı</b>', 33.32, 35.338, 'Πλατεία Άλφα'];
T('buses: keyboard search at night on a 320px phone, Turkish and Greek', {size: {width: 320, height: 568}, touch: true, calm: true,
  files: {...BUSES, 'data/buses/npt.json': north, '3d/places.json': MADE_UP}}, async page => {
  await clock(page, '2027-03-07T00:00:00+02:00');
  await page.evaluate(() => light('night'));
  await page.focus('#fold'); await page.keyboard.press('Enter');
  await page.focus(BUS_ROW); await page.keyboard.press('Enter');
  await page.waitForFunction(() => LAYERS.buses.count === 1 && !LAYERS.buses.note.includes('Loading'));
  await page.keyboard.press('/');
  await page.keyboard.insertText('cinar');
  await page.waitForSelector('#found li');
  assert.match(await page.innerText('#found'), /Çınar <b>Meydanı<\/b>/);
  await page.keyboard.press('Escape'); await page.keyboard.press('Escape');
  await page.keyboard.insertText('πλατεια αλφα'); await page.waitForSelector('#found li');
  await page.keyboard.press('Enter'); await page.waitForSelector('#card');
  assert.match(await cardText(page), /Çınar <b>Meydanı<\/b>/);
  assert.deepEqual(await page.evaluate(() => [preset(), map.isMoving(), $('#card').scrollWidth <= $('#card').clientWidth, document.documentElement.scrollWidth, $('#card b')]), ['night', false, true, 320, null]);
});
T('buses: no timetables on the site at all', {}, async (page, log) => {
  await page.evaluate(() => { LAYERS.buses.now = () => Date.parse('2027-03-01T08:02:30+02:00'); }); await page.click(BUS_ROW);
  await page.waitForFunction(() => LAYERS.buses.lost, null, {timeout: 10000}); assert.match(await page.innerText(BUS_ROW), /Buses\s+not available\s*$/);
  await page.click(BUS_ROW); await page.click(BUS_ROW); await until(page, () => LAYERS.buses.lost);       // switched off and on again: it asks again, and the answer may be slow assert.match(await page.innerText(BUS_ROW), /Buses\s+not available\s*$/);
  assert.equal(log.asked.filter(u => u.endsWith('/buses/index.json')).length, 2, 'asked once when switched on, and once more when switched on again');
});
T('buses: both looks, the credit while the layer is on, and nothing drawn once it is off', {files: BUSES}, async page => {
  const credit = () => page.evaluate(() => document.querySelector('.mapboxgl-ctrl-attrib').textContent);
  assert.doesNotMatch(await credit(), /Bus timetables/); await busesOn(page, '2027-03-01T08:02:30+02:00', 1); await jump(page, {center: B, zoom: 15, pitch: 0, bearing: 0});
  await page.waitForFunction(() => /Bus timetables: Ministry of Transport, Communications and Works, through CyNAP, CC BY 4\.0/.test(document.querySelector('.mapboxgl-ctrl-attrib').textContent), null, {timeout: 10000});
  assert.equal(await page.locator('.mapboxgl-ctrl-attrib a[href="https://www.traffic4cyprus.org.cy/en/dataset/publictransportstatic"]').count(), 1);
  await page.locator('#look button', {hasText: 'Satellite'}).click();
  await page.waitForFunction(() => ready && ['buses-stops', 'buses-names', 'buses', 'buses-box', 'buses-line', 'buses-route'].every(id => map.getLayer(id)) && map.querySourceFeatures('buses-stops').length > 0 && map.querySourceFeatures('buses').length > 0, null, {timeout: 20000});
  assert.equal(await page.evaluate(() => map.getLayoutProperty('buses-box', 'visibility')), 'visible'); await page.mouse.click(...await at(page, ...C)); assert.match(await cardText(page) || '', /Gamma Avenue\s+Bus stop 103/);
  await page.click(BUS_ROW); await until(page, () => map.getLayoutProperty('buses', 'visibility') === 'none' && !map.getSource('buses').serialize().data.features.length && !map.getSource('buses-box').serialize().data.features.length);
  assert.deepEqual(await page.evaluate(() => [map.getLayoutProperty('buses', 'visibility'), map.getLayoutProperty('buses-stops', 'visibility'), map.getSource('buses').serialize().data.features.length, map.getSource('buses-box').serialize().data.features.length]), ['none', 'none', 0, 0]);
  await page.waitForFunction(() => !/Bus timetables/.test(document.querySelector('.mapboxgl-ctrl-attrib').textContent), null, {timeout: 10000}); assert.match(await page.innerText(BUS_ROW), /Buses\s+by timetable, not GPS\. Ended: Pame Express 28 Feb 2027\s*$/);
  const calls = await page.evaluate(() => new Promise(done => { let n = 0; const s = map.getSource('buses'), real = s.setData.bind(s); s.setData = d => { n++; return real(d); }; setTimeout(() => done(n), 2500); })); assert.equal(calls, 0, 'the layer is off and still draws');
});
// 300 buses at once: 30 lines with 10 buses each, a minute apart, round a square
const MANY = (() => {
  const d = JSON.parse(JSON.stringify(BUSES['data/buses/npt.json'])), index = JSON.parse(JSON.stringify(BUSES['data/buses/index.json'])); index.operators = index.operators.filter(e => e.key === 'npt');
  d.patterns = Array.from({length: 30}, (_, i) => [0, 0, 'Line ' + i, [0, 1, 2, 3], [0, 912, 1824, 2937]]); d.times = d.patterns.map((_, i) => [i, [5, 5, 5]]); d.trips = d.times.map((_, i) => [i, 0, Array.from({length: 10}, (_, k) => 470 + k)]);
  return {'data/buses/index.json': index, 'data/buses/npt.json': d};
})();
T('buses: 300 at once are drawn in a few milliseconds, and the map gets new data once a second at most', {files: MANY}, async page => {
  await busesOn(page, '2027-03-01T08:02:30+02:00', 300); await jump(page, {center: B, zoom: 15.5, pitch: 50, bearing: 0});
  const took = await page.evaluate(() => { const t = performance.now(); for (let i = 0; i < 20; i++) SOURCES.buses[0](); return (performance.now() - t) / 20; }); assert(took < 25, `one drawing of 300 buses took ${took.toFixed(1)} ms`);
  assert.equal(await page.evaluate(() => map.getSource('buses-box').serialize().data.features.length), 300);
  const calls = await page.evaluate(() => new Promise(done => { const n = {}; for (const id of ['buses', 'buses-box', 'buses-stops', 'buses-route']) { const s = map.getSource(id), real = s.setData.bind(s); n[id] = 0; s.setData = d => { n[id]++; return real(d); }; } setTimeout(() => done(n), 3600); }));
  assert(calls.buses >= 2 && calls.buses <= 4 && calls['buses-box'] <= 4 && calls['buses-stops'] === 0 && calls['buses-route'] === 0, JSON.stringify(calls));
});
T('search: a line is found before the layer is on, a stop once it is, in Greek and by its number too', {calm: true, files: {...BUSES, '3d/places.json': MADE_UP}}, async (page, log) => {
  await page.evaluate(() => { LAYERS.buses.now = () => Date.parse('2027-03-01T08:02:30+02:00'); }); await loaded(page);
  await page.waitForFunction(() => FINDS.lines.items().length > 0, null, {timeout: 10000}); assert.deepEqual(log.asked.filter(u => u.includes('/buses/')).map(u => u.split('/buses/')[1]), ['index.json'], 'only the small list of lines');
  assert.deepEqual(await ask(page, 'line 7'), ['Line 7 | Bus line of NPT: Alpha - Delta', 'Line 7 | Bus line of Pame Express: Alpha - Delta']); assert.deepEqual(await ask(page, 'beta - delta'), ['Line 20 | Bus line of Intercity Buses: Beta - Delta']); assert.deepEqual(await ask(page, 'delta'), ['Line 7 | Bus line of NPT: Alpha - Delta', 'Line 7 | Bus line of Pame Express: Alpha - Delta', 'Line 20 | Bus line of Intercity Buses: Beta - Delta'], 'a place on the way finds its lines');
  assert.deepEqual(await ask(page, 'gamma'), [], 'stops come with the layer'); await ask(page, 'n1'); await page.keyboard.press('Enter');
  assert.match(await cardText(page), /Line N1\s+Bus line of NPT, Nicosia\. Buses run by timetable, not GPS\s+Route\s+Night line\s+Timetable\s+1 Mar 2027 to 31 Mar 2027\s+Source\s+National Access Point, CC BY 4\.0/);
  await page.waitForFunction(`LAYERS.buses.on && LAYERS.buses.count === 1 && (${settled})() && map.getSource('buses-route').serialize().data.features.length === 1`, null, {timeout: 10000});
  assert.equal(await page.evaluate(() => map.getLayoutProperty('buses', 'visibility')), 'visible'); let v = await view(page); assert(close(v, 33.37, 35.175) && v[2] > 12.5 && v[2] <= 15, 'the whole line in sight: ' + v);
  assert.deepEqual(await page.evaluate(() => map.getSource('buses-route').serialize().data.features[0].properties), {c: '#8899AA'});
  assert.deepEqual(await ask(page, 'gamma'), ['Gamma Avenue | Bus stop']); assert.deepEqual(await ask(page, 'πλατεια αλφα'), ['Alpha Square | Bus stop']); assert.deepEqual(await ask(page, 'plateia'), ['Alpha Square | Bus stop']); assert.deepEqual(await ask(page, '104'), ['Delta Station | Bus stop']);
  assert.deepEqual(await ask(page, 'beta'), ['Beta <b>Street</b> | Bus stop', 'Line 20 | Bus line of Intercity Buses: Beta - Delta']); assert.equal(await page.locator('#found b b').count(), 0);
  await page.keyboard.press('Enter'); await until(page, ([lon, lat]) => Math.abs(map.getCenter().lng - lon) < .02 && Math.abs(map.getCenter().lat - lat) < .02 && Math.abs(map.getZoom() - 16.5) < .05 && !document.querySelector('#card').hidden, B); assert(close(await view(page), ...B, 16.5), String(await view(page)));
  assert.match(await cardText(page), /Beta <b>Street<\/b>\s+Bus stop 102\. Next departures by timetable, not GPS\s+08:03\s+Line 20/); assert.equal(await page.evaluate(() => map.getSource('buses-route').serialize().data.features.length), 0, 'the line went with its card');
});

/* ---------- landmarks in 3D (3d/models.js, made by tools/landmarks/build.py) ---------- */
const MODELS = '.layer:has-text("Landmarks in 3D")', spy = page => page.evaluate(() => {         // the map library first gives a stand-in for such a source and swaps it later, so the listener sits at getSource
  window.sent = {}; const own = map.getSource.bind(map);
  map.getSource = id => { const s = own(id); if (s && /^(models|buses-3d|ride-3d)$/.test(id) && !s.heard) { const f = s.setModels.bind(s); s.heard = true; s.setModels = m => { sent[id] = m; f(m); }; } return s; };
});
const PLACE = {selimiye: [33.364546, 35.176515], kolossi: [32.934115, 34.665241]};
T('landmarks: a model is loaded only when the map comes near, stands in its place, and leaves with the switch', {}, async (page, log) => {
  await spy(page); const glbs = () => log.asked.filter(u => /3d\/models\/[a-z-]+\.glb$/.test(u)).map(u => u.split('/').pop()).filter(n => !/^(ship|airliner|light)/.test(n)).sort();
  assert.deepEqual(glbs(), []);
  await jump(page, {center: PLACE.kolossi, zoom: 16.5}); await until(page, () => window.sent.models?.kolossi);
  assert.deepEqual(await page.evaluate(() => Object.keys(sent.models)), ['kolossi']); assert.deepEqual(await page.evaluate(() => [sent.models.kolossi.position, sent.models.kolossi.orientation, sent.models.kolossi.materialOverrides.window['model-emissive-strength']]), [PLACE.kolossi, [0, 0, 0], 0]);
  await page.waitForTimeout(500); assert.deepEqual(glbs(), ['kolossi.glb']); assert.equal(await page.evaluate(() => map.getSource('models').getModels().length), 1);
  await page.evaluate(() => light('night')); assert.equal(await page.evaluate(() => sent.models.kolossi.materialOverrides.window['model-emissive-strength']), 1, 'lit windows at night');
  await page.click(MODELS); await until(page, () => !Object.keys(window.sent.models).length); assert.deepEqual(await page.evaluate(() => [Object.keys(sent.models).length, map.getLayoutProperty('models-wall', 'visibility')]), [0, 'none']);
  await page.click(MODELS); await until(page, () => window.sent.models.kolossi); assert.equal(await page.evaluate(() => Object.keys(sent.models).join()), 'kolossi');
  await jump(page, {center: [33.36, 35.1], zoom: 9}); await until(page, () => !Object.keys(window.sent.models).length); assert.equal(await page.evaluate(() => Object.keys(sent.models).length), 0, 'from afar there is none');
});
T('landmarks: Mapbox\'s building under a model stays out, its neighbours stay in, and it comes back with the switch', {}, async page => {
  await page.evaluate(([x, y]) => { const box = (id, lon, lat, r = .0001) => ({id, properties: {extrude: 'true', height: 12}, geometry: {type: 'Polygon', coordinates: [[[lon - r, lat - r], [lon + r, lat - r], [lon + r, lat + r], [lon - r, lat + r], [lon - r, lat - r]]]}});
    const all = [box(71, x, y), box(72, x + .0008, y + .0008), box(73, x - .002, y)]; map.querySourceFeatures = (s, o) => all.filter(f => !JSON.stringify(o.filter).includes('"literal",[' + f.id)); }, PLACE.selimiye);
  await jump(page, {center: PLACE.selimiye, zoom: 16.5}); await until(page, () => HOUSES.filter);
  assert.deepEqual(await page.evaluate(() => [map.getFilter('blocks'), HOUSES.filter].map(f => f[2])), [['!', ['in', ['id'], ['literal', [71]]]], ['!', ['in', ['id'], ['literal', [71]]]]]);
  await page.click(MODELS); await until(page, () => map.getFilter('blocks')[0] === '=='); assert.deepEqual(await page.evaluate(() => map.getFilter('blocks')), ['==', ['get', 'extrude'], 'true']);
  await page.click(MODELS); await until(page, () => map.getFilter('blocks')[0] === 'all'); assert.equal(await page.evaluate(() => map.getFilter('blocks')[0]), 'all');
});
T('landmarks: a click opens the card, the search knows all three names, and both survive a change of look', {files: {'3d/places.json': MADE_UP}}, async page => {
  await jump(page, {center: PLACE.kolossi, zoom: 17.5, pitch: 50, bearing: 0}); await until(page, () => map.queryRenderedFeatures({layers: ['models-hit']}).length);
  const [x, y] = await at(page, ...PLACE.kolossi); await page.mouse.click(x, y); const t = await cardText(page); assert.match(t, /Kolossi Castle[\s\S]*Known[\s\S]*Height 21 m[\s\S]*Estimated[\s\S]*Our own model, simplified/);
  await loaded(page); for (const [q, name] of [['girne kal', 'Kyrenia Castle'], ['μεγαλο χανι', 'Great Inn'], ['city walls of fam', 'City walls of Famagusta']]) assert.deepEqual(await ask(page, q), [name + ' | Landmark in 3D']);
  await page.evaluate(() => look('satellite')); await page.waitForFunction(() => ready && map.getLayer('models-wall') && map.getLayer('ride-3d'), null, {timeout: 15000}); await until(page, () => map.getSource('models').getModels?.().length === 1);
  assert.equal(await page.evaluate(() => map.getSource('models').getModels().length), 1, 'the model is back after the change');
});
T('landmarks: the walls are open where streets pass, and every model file is there and small', {}, async page => {
  const d = JSON.parse(fs.readFileSync(__dirname + '/../../3d/models.json', 'utf8')); assert(d.models.length >= 10 && d.walls.length === 2);
  for (const m of d.models) { const f = __dirname + `/../../3d/models/${m.id}.glb`, b = fs.readFileSync(f); assert.equal(b.toString('latin1', 0, 4), 'glTF'); assert(b.length < (m.photos ? 1.5e6 : 4e5), m.id + ' is large'); assert(m.name && m.el && m.tr && m.guessed && /^https:\/\//.test(m.more), m.id); assert.equal(Math.round(b.length / 1024), m.kb, m.id + ': build the index again'); }
  const inside = (x, y, [r]) => { let is = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [a, b] = r[i], [c, e] = r[j]; if (b > y !== e > y && x < (c - a) * (y - b) / (e - b) + a) is = !is; } return is; };
  const [lon, lat] = d.walls[0].at, k = 111319.49, spot = (x, y) => [lon + x / k / Math.cos(lat * Math.PI / 180), lat + y / k], hit = (x, y) => d.walls[0].parts.some(p => inside(...spot(x, y), p.rings));
  assert.equal(hit(-459, -514), false, 'the street at Eleftheria Square is walled up'); assert.equal(hit(700, -12), false); assert.equal(hit(560, 389), true, 'the wall is missing where it should be');
});

/* ---------- vehicles in 3D and the ride along (3d/ride.js) ---------- */
const moving = (page, t) => page.evaluate(t => { const from = Date.now(); LAYERS.buses.now = () => Date.parse(t) + Date.now() - from; }, t), ride = page => page.evaluate(() => ({on: document.body.classList.contains('riding'), text: document.querySelector('#ride').hidden ? '' : document.querySelector('#ride').innerText, places: getComputedStyle(document.querySelector('#places')).display}));
T('ride along with a bus: the camera goes with it, turns through three views, and a key lets go', {files: BUSES}, async page => {
  await spy(page); await clock(page, '2027-03-10T08:01:10+02:00'); await jump(page, {center: B, zoom: 16.5}); await page.click(BUS_ROW); await page.waitForFunction(() => LAYERS.buses.count > 0 && !/Loading/.test(LAYERS.buses.note), null, {timeout: 15000}); await moving(page, '2027-03-10T08:01:10+02:00');       // line 20 starts at 08:03
  await until(page, () => Object.keys(window.sent['buses-3d'] || {}).length); const free = await page.evaluate(() => Object.values(sent['buses-3d'])); assert(free.length >= 1 && free.every(m => /models\/bus\.glb$/.test(m.uri) && m.materialOverrides.paint['model-color']), 'buses are models close up');
  await page.click('#places button:has-text("Ride along")'); await page.waitForFunction(() => document.body.classList.contains('riding'), null, {timeout: 8000}); await page.waitForTimeout(1500);
  const a = await page.evaluate(() => sent['ride-3d'].one.position), r = await ride(page); assert(r.on && r.places === 'none'); assert.match(r.text, /Line 7 to Delta[\s\S]*km\/h, next stop [\s\S]*By timetable, not GPS/); assert.match(await cardText(page), /Line 7/);
  await page.waitForTimeout(2500); const b = await page.evaluate(() => [sent['ride-3d'].one.position, map.getCenter().toArray(), map.getPitch(), map.getBearing()]); assert(b[0][0] > a[0] + 1e-5, 'the bus stands still'); assert(Math.hypot(b[0][0] - b[1][0], b[0][1] - b[1][1]) < 4e-4, 'the camera is elsewhere'); assert.equal(Math.round(b[2]), 70); assert.equal(Math.round(b[3]), 90, 'line 7 goes east here');
  await page.click('#ride button:has-text("View")'); await page.waitForTimeout(600); assert.equal(await page.evaluate(() => Math.round(map.getPitch())), 80); await page.keyboard.press('v'); await page.waitForTimeout(600); assert.equal(await page.evaluate(() => Math.round(map.getPitch())), 20);
  await page.keyboard.press('Escape'); const s = await ride(page); assert(!s.on && s.places !== 'none'); assert.deepEqual(await page.evaluate(() => [Object.keys(sent['ride-3d']).length, map.getMaxZoom()]), [0, 22]);
});
T('ride along: it ends at the last stop and says so; a hand on the map lets go', {files: BUSES}, async page => {
  await clock(page, '2027-03-10T08:09:30+02:00'); await jump(page, {center: D, zoom: 16.5}); await page.click(BUS_ROW); await page.waitForFunction(() => LAYERS.buses.items?.some(b => b.bus && LAYERS.buses.next(b, LAYERS.buses.now())?.line === '7'), null, {timeout: 15000}); await moving(page, '2027-03-10T08:09:42+02:00');
  await page.evaluate(() => CARDS.buses(LAYERS.buses.items.find(b => b.bus && LAYERS.buses.next(b, LAYERS.buses.now()).line === '7'))); await page.click('#card .ride'); assert((await ride(page)).on);
  await page.waitForFunction(() => !document.body.classList.contains('riding'), null, {timeout: 30000}); assert.match((await ride(page)).text, /reached its last stop/);
  await moving(page, '2027-03-10T08:01:00+02:00'); await page.evaluate(() => refresh('buses')); await page.evaluate(() => CARDS.buses(LAYERS.buses.items.find(b => b.bus && LAYERS.buses.next(b, LAYERS.buses.now()).line === '7'))); await page.click('#card .ride'); await page.waitForTimeout(500); assert((await ride(page)).on);
  await page.mouse.move(640, 300); await page.mouse.down(); await page.mouse.move(700, 320); await page.mouse.up(); assert.equal((await ride(page)).on, false);
});
T('ride along: a ship keeps its course and speed; a moored one and an aircraft seen hours ago cannot be followed', {}, async page => {
  await spy(page); await page.evaluate(() => CARDS.ships(LAYERS.ships.items.find(v => v.name === 'BIG CARGO'))); await page.click('#card .ride'); await page.waitForTimeout(800); const a = await page.evaluate(() => [Date.now(), sent['ride-3d'].one]); await page.waitForTimeout(3000); const b = await page.evaluate(() => [Date.now(), sent['ride-3d'].one]);
  assert.match(a[1].uri, /ship-cargo\.glb$/); const k = 111319.49, east = (b[1].position[0] - a[1].position[0]) * k * Math.cos(34.64 * Math.PI / 180), north = (b[1].position[1] - a[1].position[1]) * k, knots = Math.hypot(east, north) / ((b[0] - a[0]) / 1000) / .5144;
  assert(Math.abs(knots - 11.4) < 1.6, 'speed ' + knots); assert(Math.abs((Math.atan2(east, north) * 180 / Math.PI + 360) % 360 - 200) < 2); assert.match((await ride(page)).text, /BIG CARGO[\s\S]*11\.4 knots[\s\S]*last reported course/); await page.click('#ride button:has-text("Stop")');
  await page.evaluate(() => CARDS.ships(LAYERS.ships.items.find(v => v.name === 'MOORED TANKER'))); assert.equal(await page.locator('#card .ride').count(), 0);
  await page.evaluate(() => CARDS.aircraft(LAYERS.aircraft.items[0])); assert.equal(await page.locator('#card .ride').count(), 0, 'three hours old');
  await page.evaluate(() => { live.generated = new Date(Date.now() - 60000).toISOString(); CARDS.aircraft(LAYERS.aircraft.items[0]); }); assert.equal(await page.innerText('#card .ride'), 'Fly along'); await page.click('#card .ride'); await page.waitForTimeout(900);
  const c = await page.evaluate(() => map.getFreeCameraOptions().position.toAltitude()); assert(c > 11000 && c < 11700, 'the camera flies as high as the aircraft: ' + c); await page.keyboard.press('Escape');
});
T('ride along: what we ride with is not drawn a second time, and the other buses go on', {files: BUSES}, async page => {
  await spy(page); await moving(page, '2027-03-10T08:03:20+02:00'); await jump(page, {center: B, zoom: 16.2}); await page.evaluate(() => { LAYERS.buses.on = true; LAYERS.buses.start(); show(); });
  await page.waitForFunction(() => LAYERS.buses.items?.filter(b => b.bus).length === 2 && Object.keys(window.sent['buses-3d'] || {}).length === 2, null, {timeout: 20000});
  await page.evaluate(() => CARDS.buses(LAYERS.buses.items.find(b => b.bus && LAYERS.buses.next(b, LAYERS.buses.now()).line === '7'))); const old = await page.evaluateHandle(() => LAYERS.buses.items);
  await page.waitForFunction(o => LAYERS.buses.items !== o, old, {timeout: 5000}); await page.click('#card .ride');                                  // the card holds a bus of a second ago, the page has made new ones since
  const both = () => page.evaluate(() => ({one: sent['ride-3d']?.one?.position, others: Object.values(sent['buses-3d']).map(m => m.position)}));
  await page.waitForFunction(() => window.sent['ride-3d']?.one, null, {timeout: 8000}); await page.waitForTimeout(700); const a = await both(); assert.equal(a.others.length, 1, 'the bus we ride with stands there a second time'); await page.waitForTimeout(2500);
  const b = await both(); assert.equal(b.others.length, 1); assert.notDeepEqual(b.others, a.others, 'the other bus stands still'); await page.keyboard.press('Escape'); await until(page, () => Object.keys(window.sent['buses-3d']).length === 2);
  const hulls = () => page.evaluate(() => map.getSource('ships-3d').serialize().data.features.length), n = await hulls(); await page.evaluate(() => CARDS.ships(LAYERS.ships.items.find(v => v.name === 'BIG CARGO'))); await page.click('#card .ride');
  await page.evaluate(() => { LAYERS.ships.items = LAYERS.ships.items.map(v => ({...v})); document.dispatchEvent(new Event('layers-refreshed')); }); assert.equal(await hulls(), n - 1, 'the ship is there twice after new data'); await page.keyboard.press('Escape'); assert.equal(await hulls(), n);
});
T('ride along at night: a ship when no bus runs, and a plain word when nothing moves', {files: BUSES}, async page => {
  await moving(page, '2027-03-10T03:00:00+02:00'); await page.click('#places button:has-text("Ride along")'); await page.waitForFunction(() => document.body.classList.contains('riding'), null, {timeout: 20000}); assert.match((await ride(page)).text, /BIG CARGO/); await page.keyboard.press('Escape');
  await page.evaluate(() => { LAYERS.ships.items = []; }); await page.click('#places button:has-text("Ride along")'); await page.waitForFunction(() => /No bus is on the road/.test(document.querySelector('#ride').innerText), null, {timeout: 20000}); assert.equal((await ride(page)).on, false);
});
T('ride along on a phone: the bar fits the screen, the card goes', {files: BUSES, size: {width: 390, height: 844}, touch: true}, async page => {
  await moving(page, '2027-03-10T08:04:00+02:00'); await page.evaluate(() => { LAYERS.buses.on = true; LAYERS.buses.start(); show(); }); await page.waitForFunction(() => LAYERS.buses.count > 0 && !/Loading/.test(LAYERS.buses.note), null, {timeout: 15000});
  await page.evaluate(() => CARDS.buses(LAYERS.buses.items.find(b => b.bus))); await page.tap('#card .ride'); await page.waitForTimeout(900); const r = await page.evaluate(() => { const b = document.querySelector('#ride').getBoundingClientRect(); return [b.left >= 0, b.right <= innerWidth, b.bottom <= innerHeight, document.querySelector('#card').hidden, [...document.querySelectorAll('#ride button')].every(x => x.getBoundingClientRect().height >= 40)]; }); assert.deepEqual(r, [true, true, true, true, true]);
});

(async () => {
  let bad = 0; const list = results.filter(r => !only || r[0].includes(only)); const queue = [...list];
  await Promise.all([0, 1].map(async () => { for (let r; (r = queue.shift());) { const [name, options, body] = r; let b; try { b = await open(options); await body(b.page, b.log); const e = quiet(b.log.errors); if (e.length) throw Error('page errors: ' + e.join(' | ')); console.log('ok   ' + name); } catch (e) { bad++; console.log('FAIL ' + name + '\n     ' + String(e.message).split('\n').slice(0, 60).join('\n     ')); } finally { await b?.browser.close(); } } }));
  console.log(`${list.length - bad} of ${list.length} passed`); process.exit(bad ? 1 : 0);
})();
