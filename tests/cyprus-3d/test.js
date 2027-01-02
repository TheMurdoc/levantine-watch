// Tests of the 3D page. All: node tests/cyprus-3d/test.js      One: node tests/cyprus-3d/test.js "part of its name"
// Add a test for every feature: T('what should be true', {options for page.js}, async (page, log) => { ... });
const {open} = require('./page.js'), assert = require('assert'), fs = require('fs');
const {crowd, away, MID: OLD_TOWN} = require('./crowd.js');
const only = process.argv[2], results = [];
const quiet = e => e.filter(x => !/ERR_FAILED|401|403/.test(x));
const T = (name, options, body) => results.push([name, options, body]);
const at = (page, lon, lat, high = 0) => page.evaluate(([x, y]) => { const p = map.project([x, y]); return [p.x, p.y]; }, [lon, lat]);
const cardText = page => page.evaluate(() => document.querySelector('#card').hidden ? null : document.querySelector('#card').innerText);
// A busy renderer can still show the previous view after four seconds. Moving buses
// may prevent idle, so accept a rendered frame with the new tiles in that case.
const jump = (page, o) => page.evaluate(o => new Promise((resolve, reject) => {
  const start = performance.now();
  const done = () => { clearTimeout(timer); map.off('idle', done); map.off('render', drawn); resolve(); };
  const drawn = () => { if (performance.now() - start >= 4000 && map.areTilesLoaded()) done(); };
  const timer = setTimeout(() => reject(Error('The new map view did not render in 30 seconds')), 30000);
  map.on('idle', done); map.on('render', drawn); map.jumpTo(o);
}), o);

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
T('the version that is online stands in the list of layers', {edit: t => t.replace("const VERSION = '';", "const VERSION = 'abc1234';")}, async page => assert.match(await page.innerText('#side .note'), /Version abc1234\.$/));
T('without a token, away from its own address, the page says where it is online', {token: null}, async page => {
  assert.match(await page.innerText('#online'), /online at themurdoc\.github\.io\/levantine-watch\/cyprus3d/); assert.equal(await page.getAttribute('#online a', 'href'), 'https://themurdoc.github.io/levantine-watch/cyprus3d');
  await page.goto('https://themurdoc.github.io/levantine-watch/cyprus3d'); await page.waitForSelector('#ask[open]'); assert.equal(await page.isVisible('#online'), false, 'we are there already'); assert.match(await page.innerText('#side .note'), /hours old\.\s*$/, 'no version, no word');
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
T('round the island: the old tour starts from the list, stops at the button, and stops when the map is touched', {}, async page => {
  const b = page.locator('#places button').last(), round = page.locator('#tours button', {hasText: 'Round the island'});
  await b.click(); await round.click(); assert.equal(await b.innerText(), 'Stop'); assert.equal(await page.isVisible('#tours'), false); assert.equal(await page.isVisible('#tour'), false); await page.waitForTimeout(700); await b.click(); assert.equal(await b.innerText(), 'Tour');
  await b.click(); await round.click(); await page.waitForTimeout(500); await page.mouse.move(700, 400); await page.mouse.down(); await page.mouse.up(); assert.equal(await b.innerText(), 'Tour'); await page.waitForTimeout(300); assert(!await page.evaluate(() => map.isMoving()));
});
T('without the dashboard data: ships still come', {noLive: true}, async page => { const t = await page.innerText('.layers'); assert.match(t, /Aircraft\s+not available/); assert.match(t, /Ships\s+now\s+3\b/); });
T('without Open Waters: the dashboard ships, with their own credit', {noShips: true}, async page => { const t = await page.innerText('.layers'); assert.match(t, /Ships\s+3 h ago\s+1\b/); assert.match(await page.innerText('#credit'), /Data Docked/); });
T('on the dashboard address it reads the data next to it', {url: 'https://themurdoc.github.io/levantine-watch/cyprus3d'}, async (page, log) => { assert.equal(await page.evaluate(() => DATA), 'data/live.json'); assert(log.asked.includes('https://themurdoc.github.io/levantine-watch/data/live.json')); assert.match(await page.innerText('.layers'), /Aircraft\s+3 h ago\s+3\b/); });
T('a link with a view keeps that view', {url: 'http://page.test/cyprus3d#14/35.1/33.3/20/50'}, async page => { const [c, z, b, p] = await page.evaluate(() => [map.getCenter().toArray(), map.getZoom(), map.getBearing(), map.getPitch()]); assert(Math.abs(c[0] - 33.3) < .01 && Math.abs(c[1] - 35.1) < .01 && Math.abs(z - 14) < .01 && Math.abs(b - 20) < .1 && Math.abs(p - 50) < .1, [c, z, b, p].join()); });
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
const text = n => Array.from({length: n}, (_, i) => 'word' + i).join(' ') + '.';
const LANDMARKS = [
  {id: 'a', name: 'Alpha Castle', names: {el: 'Κάστρο Άλφα', tr: 'Alfa Kalesi'}, c: [33.3, 35.0], view: [15, 60, 10], text: 'Alpha was built first. ' + text(30), source: 'https://en.wikipedia.org/wiki/Alpha'},
  {id: 'b', name: 'Beta <b>Gate</b>', c: [33.303, 35.001], view: [16, 60, 0], text: 'Beta <img src=x onerror=window.hacked=1> stands beside it. ' + text(30), source: 'https://example.org/beta'},
  {id: 'c', name: 'Gamma Abbey', c: [33.9, 35.3], view: [14, 50, -20], text: 'Gamma lies far away. ' + text(30), source: 'https://en.wikipedia.org/wiki/Gamma'},
  {id: 'bad', name: 'No source', c: [33.5, 35.1], view: [15, 60, 0], text: text(30)}, {id: 'a', name: 'Alpha again', c: [33.5, 35.1], view: [15, 60, 0], text: text(30), source: 'https://example.org/twice'},
  {id: 'far', name: 'Not on the island', c: [10, 50], view: [15, 60, 0], text: text(30), source: 'https://example.org/far'}];
const MADE_UP = [{n: {en: 'Big Cargo', el: 'Μπιγκ Κάργκο'}, k: 'town', c: [33.5, 35.0]}, {n: {en: 'Sea Road'}, k: 'village', c: [33.1, 34.9]}, {n: {en: 'Old Fort', tr: 'Eski Kale'}, k: 'castle', c: [33.2, 35.3]}, {n: {el: 'Κάτι'}, k: 'no such kind', c: [33, 35]}];
T('search: four spellings find Nicosia, the zoom fits the kind, both sides alike', {calm: true}, async page => {
  await loaded(page);
  for (const q of ['Λευκωσία', 'Lefkoşa', 'lefkosa', 'Nicosia', 'ΛΕΥΚΩΣΙΑ', 'LEFKOŞA', '  nicosia ', 'lefkosia']) assert.equal((await ask(page, q))[0], 'Nicosia | City · Λευκωσία · Lefkoşa', q);
  assert.equal((await ask(page, 'a')).length, 8, 'eight at most'); assert.equal(await page.locator('#search a').getAttribute('href'), 'https://www.openstreetmap.org/copyright'); assert.match(await page.innerText('#search'), /Places: © OpenStreetMap contributors, ODbL/); assert.equal((await ask(page, 'girne'))[0], 'Kyrenia | City · Κερύνεια · Girne'); assert.equal((await ask(page, 'Αμμόχωστος'))[0], 'Famagusta | City · Αμμόχωστος · Gazimağusa');
  assert.match((await ask(page, 'lim'))[0], /^Limassol \| City/, 'a city before the villages that start alike');
  await ask(page, 'nicosia'); await page.keyboard.press('Enter'); await page.waitForTimeout(600); assert(close(await view(page), 33.364, 35.175, 12.5), String(await view(page)));
  const t = await cardText(page); assert.match(t, /Nicosia\s+City\s+English\s+Nicosia\s+Greek\s+Λευκωσία\s+Turkish\s+Lefkoşa\s+Source\s+© OpenStreetMap contributors, ODbL/); assert.equal(await page.locator('.mapboxgl-marker').count(), 1);
  assert.deepEqual(await page.evaluate(() => [document.querySelector('#q').value, document.querySelector('#q').ariaExpanded, document.querySelector('#found').hidden]), ['Nicosia', 'false', true]);
  assert.deepEqual(await ask(page, 'girne kalesi'), ['Kyrenia Castle | Landmark']); await page.keyboard.press('Enter'); await page.waitForTimeout(600); assert(close(await view(page), 33.322, 35.342, 15.9), 'the landmark zoom: ' + await view(page));
  assert.match(await cardText(page), /Research suggests/);
  assert.equal(await page.locator('.mapboxgl-marker').count(), 0, 'no second pin over the landmark');
  for (const q of ['Kolossi Castle', 'Castle of Kolossi', 'Κάστρο του Κολοσσιού']) assert.deepEqual(await ask(page, q), ['Kolossi Castle | Landmark']);
  assert.deepEqual(await ask(page, 'Hala Sultan Tekkesi'), ['Hala Sultan Tekke | Landmark']);
});
T('search: a ship, an aircraft, a camera and a station open their cards; a town comes before a ship of the same name', {calm: true, files: {'3d/places.json': MADE_UP, '3d/landmarks.json': LANDMARKS}}, async page => {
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
  assert.deepEqual(await ask(page, 'kyrenia'), ['Kyrenia | Weather, estimate from a model', 'Kyrenia Gate | Landmark in 3D', 'Kyrenia Castle | Landmark in 3D']);       // the gate is a model since task L2: the town still comes first assert.deepEqual(await ask(page, 'mari'), ['Mari - Industrial Station | Air quality station']); assert.deepEqual(await ask(page, 'jam st'), ['Jam Street | Traffic jam', 'Old Jam Street | Traffic jam'].slice(0, 1));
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
  assert.match(await page.innerText(BUS_ROW), /All timetables ended, the last on 31 Mar 2027/);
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
  assert.match(await page.innerText(BUS_ROW), /Buses\s+by GPS, from cyprusbus\.info by Roman Iakimenok\s*$/); assert.deepEqual(log.asked.filter(u => u.includes('/buses/')), [], 'asked before the layer was on');
  assert.equal(await page.evaluate(() => map.getLayoutProperty('buses', 'visibility')), 'none');
  await busesOn(page, '2027-03-01T08:02:30+02:00', 1);                 // a Monday, two and a half minutes after the bus left A: half way to B
  assert.deepEqual(log.asked.filter(u => u.includes('/buses/')).map(u => u.split('/buses/')[1]).sort(), ['index.json', 'intercity.json', 'npt.json', 'pame.json']);
  assert.match(await page.innerText(BUS_ROW), /Buses\s+by timetable: the map shows another hour\. Ended: Pame Express 28 Feb 2027\s+1$/);
  let now = await running(page); assert(now.length === 1 && nearly(now[0], ['NPT', '7', 33.365, 35.17, 90]), JSON.stringify(now));
  await jump(page, {center: [33.365, 35.17], zoom: 12, pitch: 0, bearing: 0}); await until(page, () => map.queryRenderedFeatures({layers: ['buses']}).length === 1);
  assert.deepEqual(await page.evaluate(() => [map.queryRenderedFeatures({layers: ['buses']}).length, map.queryRenderedFeatures({layers: ['buses-box']}).length, map.queryRenderedFeatures({layers: ['buses-stops']}).length]), [1, 0, 0], 'from afar: a dot, no box, no stops');
  await page.mouse.click(...await at(page, 33.365, 35.17));
  let t = await cardText(page); assert.match(t || '', /^×?\s*Line 7\s+Bus of NPT, by timetable\s+To\s+Delta\s+Route\s+Alpha - Delta\s+Next stop\s+Beta <b>Street<\/b>, 08:05\s+Then\s+Gamma Avenue, 08:05\s+Then\s+Delta Station, 08:10\s+Started\s+08:00\s+Source\s+Timetable of NPT, 1 Mar 2027 to 31 Mar 2027, fetched 1 Mar 2027\. National Access Point, CC BY 4\.0/);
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
  await page.evaluate(() => CARDS.buses(LAYERS.buses.items.find(x => x.bus))); assert.match(await cardText(page), /Line 20\s+Bus of Intercity Buses, by timetable\s+To\s+Delta Station, the long way round\s+Route\s+Beta - Delta\s+Next stop\s+Delta Station, 08:20\s+Started\s+08:03/);
});
T('buses: after midnight, on a Sunday, on a holiday, and when the clocks change', {files: BUSES}, async page => {
  await busesOn(page, '2027-03-07T00:15:00+02:00', 1);                 // Sunday, a quarter past midnight: Saturday's night bus, between C (24:10) and D (24:20)
  let now = await running(page); assert(nearly(now[0], ['NPT', 'N1', 33.38, 35.175, 0]), JSON.stringify(now));
  await page.evaluate(() => CARDS.buses(LAYERS.buses.items.find(x => x.bus)));
  assert.match(await cardText(page), /Line N1\s+Bus of NPT, by timetable\s+To\s+Delta Station\s+Route\s+Night line\s+Next stop\s+Delta Station, 00:20\s+Started\s+23:50/, 'a headsign that the publisher cut gives way to the last stop');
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
  let t = await cardText(page); assert.match(t || '', /Beta <b>Street<\/b>\s+Bus stop 102\. Next departures by timetable\s+08:03\s+Line 20 to Delta Station, the long way round · Intercity Buses\s+08:05\s+Line 7 to Delta · NPT\s+08:07\s+Line 20 to Delta Station, the long way round · Intercity Buses\s+09:06\s+Line 7 to Delta · NPT\s+tomorrow 08:03\s+Line 20 to Delta Station, the long way round · Intercity Buses\s+Lines\s+7, 20\s+Source\s+Timetables of NPT, Intercity Buses, Pame Express\. National Access Point, CC BY 4\.0\s+Cyprus time, after 08:02\. A real bus may be early or late\. The timetable of Pame Express has ended\./);
  assert.equal(await page.locator('#card dt').count(), 7, 'five departures, the lines, the source'); assert.equal(await page.locator('#card b').count(), 0);
  const card = async (id, t) => { await clock(page, t); await page.evaluate(id => CARDS.buses(LAYERS.buses.items.find(x => x.id === id)), id); return (await cardText(page)).replace(/\s*\n\s*/g, ' | '); };
  assert.match(await card('A', '2027-03-06T23:45:00+02:00'), /Alpha Square \| Bus stop 101\. [^|]+\| 23:50 \| Line N1 to Delta Station · NPT \| Mon 08:00 \| Line 7 to Delta · NPT \| Mon 09:01 \| Line 7 to Delta · NPT \| Tue 08:00 \| [^|]+\| Tue 09:01 \| [^|]+\| Greek \| Πλατεία Άλφα \| Lines \| 7, N1 \|/);
  assert.match(await card('C', '2027-03-07T00:05:00+02:00'), /Gamma Avenue \| [^|]+\| 00:10 \| Line N1 to Delta Station · NPT \| tomorrow 08:05 \| Line 7 to Delta · NPT \|/, 'ten past midnight belongs to the day before');
  assert.match(await card('D', '2027-03-06T12:00:00+02:00'), /Delta Station \| [^|]+\| tomorrow 10:00 \| Line 7 to Alpha · NPT \| 14 Mar 10:00 .*21 Mar 10:00 .*25 Mar 10:00 .*28 Mar 10:00 \| Line 7 to Alpha · NPT \| Lines \| 7, 20, N1 \|/, 'five departures even for a weekly service; no arrivals');
  assert.match(await card('A', '2027-03-24T09:01:01+02:00'), /\| Fri 08:00 \| Line 7 to Delta · NPT \| Fri 09:01 \| [^|]+\| Sat 23:50 \| Line N1 [^|]+\| Mon 08:00 \| [^|]+\| Mon 09:01 \|/, 'over the holiday and the weekend');
  assert.match(await card('A', '2027-03-28T02:30:00+02:00'), /\| tomorrow 08:00 \| Line 7 to Delta · NPT \|/); assert.match(await card('D', '2027-03-28T08:00:00+03:00'), /\| 10:00 \| Line 7 to Alpha · NPT \|/, 'the day the clocks change');
});
T('buses: a timetable that has run out is named in the row; missing files are too', {files: BUSES}, async page => {
  await busesOn(page, '2027-03-31T23:00:00+03:00', 0); assert.match(await page.innerText(BUS_ROW), /by timetable: the map shows another hour\. Ended: Pame Express 28 Feb 2027\s+0$/);
  await clock(page, '2027-04-01T08:02:00+03:00'); assert.match(await page.innerText(BUS_ROW), /Buses\s+by timetable: the map shows another hour\. All timetables ended, the last on 31 Mar 2027\s+0$/); assert.deepEqual(await running(page), []);
  await page.evaluate(() => CARDS.buses(LAYERS.buses.items.find(x => x.id === 'A'))); assert.match(await cardText(page), /Departures\s+none: the timetable ended on 31 Mar 2027/);
  await clock(page, '2027-02-27T08:02:00+02:00'); assert.match(await page.innerText(BUS_ROW), /by timetable: the map shows another hour\. Not yet: NPT from 1 Mar 2027, Intercity Buses from 1 Mar 2027\s+0$/); assert.deepEqual(await running(page), [], 'that Saturday the old timetable has no bus at 08:02');
  await clock(page, '2027-02-26T08:02:00+02:00'); assert.deepEqual((await running(page)).map(b => b[0]), ['Pame Express']);
});
T('buses: without the files the row says so and nothing breaks; one missing file is named', {files: {'data/buses/index.json': BUSES['data/buses/index.json'], 'data/buses/npt.json': BUSES['data/buses/npt.json'], 'data/buses/pame.json': '{"key":"pame","trips":"nonsense"}'}}, async (page, log) => {
  await busesOn(page, '2027-03-01T08:02:30+02:00', 1);
  assert.match(await page.innerText(BUS_ROW), /by timetable: the map shows another hour\. Ended: Pame Express 28 Feb 2027\. Not loaded: Intercity Buses, Pame Express\s+1$/);
  await page.evaluate(() => CARDS.buses(LAYERS.buses.items.find(x => x.id === 'B'))); assert.match(await cardText(page), /08:05\s+Line 7 to Delta · NPT\s+09:06/);
});
T('buses: while a file is on its way the row names it, and the end is the same whichever file came first', {files: BUSES}, async page => {
  const go = await hold(page, 'npt.json'); await clock(page, '2027-03-01T08:02:30+02:00'); await page.click(BUS_ROW);      // the first operator of the list comes last
  const stops = () => page.evaluate(() => LAYERS.buses.items.filter(x => x.stop).map(s => [s.id, s.uses.map(u => u[0].name).join(', ')]));
  await page.waitForFunction(() => /Loading: NPT\./.test(LAYERS.buses.note || ''), null, {timeout: 10000});       // the two other files are in, in whichever order
  assert.match(await page.innerText(BUS_ROW), /Buses\s+by timetable: the map shows another hour\. Loading: NPT\. Ended: Pame Express 28 Feb 2027\s+0$/); assert.deepEqual(await running(page), [], 'the bus of that minute is in the file that has not come');
  assert.deepEqual(await stops(), [['B', 'Intercity Buses, Pame Express'], ['D', 'Intercity Buses, Pame Express'], ['A', 'Pame Express'], ['C', 'Pame Express']]);
  const b = await page.evaluateHandle(() => LAYERS.buses.items.find(x => x.id === 'B'));
  await page.evaluate(b => CARDS.buses(b), b);
  assert.doesNotMatch(await cardText(page), /08:05/);
  go(); await page.waitForFunction(`LAYERS.buses.count === 1 && (${settled})()`, null, {timeout: 10000});
  assert.match(await page.innerText(BUS_ROW), /Buses\s+by timetable: the map shows another hour\. Ended: Pame Express 28 Feb 2027\s+1$/); assert.deepEqual(await running(page), [['NPT', '7', 33.365, 35.17, 90]]);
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
  await page.waitForFunction(() => !/Bus timetables/.test(document.querySelector('.mapboxgl-ctrl-attrib').textContent), null, {timeout: 10000}); assert.match(await page.innerText(BUS_ROW), /Buses\s+by GPS, from cyprusbus\.info by Roman Iakimenok\. Ended: Pame Express 28 Feb 2027\s*$/);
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
  assert.match(await cardText(page), /Line N1\s+Bus line of NPT, Nicosia\. Its buses are drawn by GPS when they report, else by timetable\s+Route\s+Night line\s+Timetable\s+1 Mar 2027 to 31 Mar 2027\s+Source\s+National Access Point, CC BY 4\.0/);
  await page.waitForFunction(`LAYERS.buses.on && LAYERS.buses.count === 1 && (${settled})() && map.getSource('buses-route').serialize().data.features.length === 1`, null, {timeout: 10000});
  assert.equal(await page.evaluate(() => map.getLayoutProperty('buses', 'visibility')), 'visible'); let v = await view(page); assert(close(v, 33.37, 35.175) && v[2] > 12.5 && v[2] <= 15, 'the whole line in sight: ' + v);
  assert.deepEqual(await page.evaluate(() => map.getSource('buses-route').serialize().data.features[0].properties), {c: '#8899AA'});
  assert.deepEqual(await ask(page, 'gamma'), ['Gamma Avenue | Bus stop']); assert.deepEqual(await ask(page, 'πλατεια αλφα'), ['Alpha Square | Bus stop']); assert.deepEqual(await ask(page, 'plateia'), ['Alpha Square | Bus stop', 'Sarayönü Square and the Venetian Column | Landmark']);   /* the square has a pin with a Greek name since task L3: the stop still comes first */ assert.deepEqual(await ask(page, '104'), ['Delta Station | Bus stop']);
  assert.deepEqual(await ask(page, 'beta'), ['Beta <b>Street</b> | Bus stop', 'Line 20 | Bus line of Intercity Buses: Beta - Delta']); assert.equal(await page.locator('#found b b').count(), 0);
  await page.keyboard.press('Enter'); await until(page, ([lon, lat]) => Math.abs(map.getCenter().lng - lon) < .02 && Math.abs(map.getCenter().lat - lat) < .02 && Math.abs(map.getZoom() - 16.5) < .05 && !document.querySelector('#card').hidden, B); assert(close(await view(page), ...B, 16.5), String(await view(page)));
  assert.match(await cardText(page), /Beta <b>Street<\/b>\s+Bus stop 102\. Next departures by timetable\s+08:03\s+Line 20/); assert.equal(await page.evaluate(() => map.getSource('buses-route').serialize().data.features.length), 0, 'the line went with its card');
});

/* ---------- landmarks (3d/landmarks.js) and tours (3d/tours.js). Made-up landmarks and tours, except in the two tests that read the real files ---------- */
const DELTA = {name: 'Delta Bridge', c: [33.6, 34.95], view: [14, 50, 90], text: 'Delta is no landmark. ' + text(30), source: 'https://example.org/delta'};
const TOURS = [{title: 'First tour', stops: ['a', 'c', DELTA, 'missing', {name: 'Half a stop'}]}, {title: 'Second tour', stops: ['c', 'a']}, {title: 'Nothing left', stops: ['missing']}, {stops: ['a']}];
const MADE = {'3d/landmarks.json': LANDMARKS, '3d/tours.json': TOURS}, LM_ROW = '.layer:has(b:text-is("Landmarks"))', TOUR = '#places button:last-child';
const tourSays = page => page.evaluate(() => document.querySelector('#tour').hidden ? null : [document.querySelector('#tour .where').textContent, document.querySelector('#tour h2').textContent, document.querySelector('#tour button:nth-child(2)').textContent].join(' | '));
const startTour = async (page, name, pace) => { if (pace) await page.evaluate(p => { LAYERS.landmarks.pace = p; }, pace); await page.click(TOUR); await page.locator('#tours button', {hasText: name}).click(); };
const reaches = (page, re) => page.waitForFunction(re => new RegExp(re).test(document.querySelector('#tour .where').textContent), re.source, {timeout: 15000}).catch(async () => assert.fail(`the tour never said ${re}: ` + await tourSays(page)));
T('landmarks: on from the start, fewer from afar, a click shows the text and its source, the credit while the layer is on, both looks', {files: MADE}, async page => {
  await page.waitForFunction(() => LAYERS.landmarks.items.length > 0); assert.match(await page.innerText(LM_ROW), /Landmarks\s+our short texts, facts from Wikipedia\s+3$/);
  assert.deepEqual(await page.evaluate(() => LAYERS.landmarks.items.map(l => [l.id, l.name, l.from > 0])), [['a', 'Alpha Castle', false], ['b', 'Beta <b>Gate</b>', true], ['c', 'Gamma Abbey', true]], 'what is not a landmark is left out, the others stay');
  const pins = () => [...new Set(map.queryRenderedFeatures({layers: ['landmarks']}).map(f => LAYERS.landmarks.items[f.properties.i].id))].sort().join(), seen = () => page.evaluate(pins);
  // no fixed wait: on a busy computer the picture with the pins comes late. Wait for the pins themselves, and say what was there if they never come
  const shows = async (want, why) => { await page.waitForFunction(`(${pins})() === '${want}'`, null, {timeout: 20000}).catch(() => {}); assert.equal(await seen(), want, why); };
  assert.equal(await page.evaluate(() => map.getLayoutProperty('landmarks', 'visibility')), 'visible');
  await jump(page, {center: [33.5, 35.1], zoom: 8.5, pitch: 0, bearing: 0}); await shows('a,c', 'two pins 300 m apart are one pin from afar');
  await jump(page, {center: [33.3015, 35.0005], zoom: 15, pitch: 0, bearing: 0}); await shows('a,b');
  await page.mouse.click(...(await at(page, 33.303, 35.001)).map((v, i) => v - i * 8));       // the pin stands on its place: a little above it
  const t = await cardText(page); assert.match(t || '', /Beta <b>Gate<\/b>\s+Landmark\s+Beta <img src=x onerror=window\.hacked=1> stands beside it\.[\s\S]*Our own words\. Facts: example\.org\. Place: © OpenStreetMap contributors\./);
  assert.deepEqual(await page.evaluate(() => [window.hacked, document.querySelectorAll('#card img, #card b').length, document.querySelector('#card .from a').href]), [undefined, 0, 'https://example.org/beta']);
  await page.evaluate(() => CARDS.landmarks(LAYERS.landmarks.find('a'))); assert.match(await cardText(page), /Alpha Castle\s+Landmark\s+Alpha was built first\.[\s\S]*Facts: Wikipedia\./); assert.doesNotMatch(await cardText(page), /Κάστρο|Kalesi/);
  const credit = () => page.evaluate(() => document.querySelector('.mapboxgl-ctrl-attrib').textContent);
  assert.match(await credit(), /Landmarks: © OpenStreetMap contributors, ODbL, and Wikipedia/); assert.equal(await page.locator('.mapboxgl-ctrl-attrib a[href="https://www.openstreetmap.org/copyright"]').count(), 1);
  await page.locator('#look button', {hasText: 'Satellite'}).click(); await page.waitForFunction(() => ready && map.getLayer('landmarks') && map.querySourceFeatures('landmarks').length > 0, null, {timeout: 20000});
  await shows('a,b');       // the list has come; the picture with its pins comes a moment later, on a busy computer a long moment
  await page.click(LM_ROW); assert.equal(await page.evaluate(() => map.getLayoutProperty('landmarks', 'visibility')), 'none'); await page.waitForFunction(() => !/Landmarks:/.test(document.querySelector('.mapboxgl-ctrl-attrib').textContent), null, {timeout: 10000});
});
T('landmarks and tours: without the files the row and the list say so, and the old tour is still there', {files: {'3d/landmarks.json': 'no list', '3d/tours.json': 'no list'}}, async (page, log) => {
  await page.waitForFunction(() => LAYERS.landmarks.lost); assert.match(await page.innerText(LM_ROW), /Landmarks\s+not available\s*$/);
  await page.click(TOUR); await page.waitForFunction(() => /could not be loaded/.test(document.querySelector('#tours').textContent)); assert.equal(await page.locator('#tours button').count(), 1);
  await page.locator('#tours button').click(); assert.equal(await page.innerText(TOUR), 'Stop'); await page.click(TOUR);
  await page.click(LM_ROW); await page.click(LM_ROW); await page.waitForFunction(() => LAYERS.landmarks.lost); assert.equal(log.asked.filter(u => u.endsWith('3d/landmarks.json')).length >= 3, true, 'switched on again, it asks again');
});
T('the real landmarks and tours: sound, drawn, and found', {calm: true}, async page => {
  await page.click(TOUR); await page.waitForFunction(() => document.querySelectorAll('#tours button').length > 3);
  const [list, tours] = await page.evaluate(async () => [await get('3d/landmarks.json'), await get('3d/tours.json')]), by = Object.fromEntries(list.map(l => [l.id, l]));
  assert(list.length >= 20 && Object.keys(by).length === list.length && tours.length >= 3); assert.equal(await page.evaluate(() => LAYERS.landmarks.items.length), list.length, 'the page left a landmark out');
  for (const l of [...list, ...tours.flatMap(t => t.stops.filter(s => typeof s !== 'string'))]) { const n = l.text.split(/\s+/).length;
    assert(n >= 30 && n <= 80, `${l.name}: ${n} words`); assert(/^https:\/\//.test(l.source) && l.c[0] > 32.2 && l.c[0] < 34.7 && l.c[1] > 34.5 && l.c[1] < 35.75 && l.view.length === 3 && l.view[0] >= 12 && l.view[0] <= 17.5 && l.view[1] <= 80, l.name); assert(!/[<>]|https?:/.test(l.name + l.text), l.name);
    assert(!/\b(TRNC|KKTC|occupied|pseudo|so-called|invasion|intervention|peace operation|liberat|Northern Cyprus|illegal|Green Line|Attila)\b/i.test(l.text), l.name + ': a word that one side would not accept'); }
  const first = new Set(tours.map(t => t.stops[0]));
  for (const t of tours) { assert(t.title && t.stops.length >= 8 && t.stops.length <= 12, t.title); const stops = t.stops.map(s => typeof s === 'string' ? by[s] : s); assert(stops.every(Boolean), t.title + ': a stop that is no landmark'); assert.equal(new Set(stops).size, stops.length);
    const north = stops.filter(s => s.osm && ['kyrenia', 'hilarion', 'buffavento', 'kantara', 'bellapais', 'antiphonitis', 'apostolos', 'barnabas', 'salamis', 'enkomi', 'soli', 'othello', 'kyrenia-gate', 'samanbahce', 'venetian-column', 'buyuk-hamam', 'buyuk-han', 'selimiye', 'venetian-palace', 'saint-george-of-the-greeks', 'saint-george-of-the-latins', 'saints-peter-and-paul', 'franciscan-church-famagusta', 'nestorian-church', 'carmelite-church', 'ganchvor-church', 'saint-anne-famagusta', 'twin-churches', 'sea-gate', 'land-gate'].some(k => s.id.includes(k))).length; assert(north >= 3 && stops.length - north >= 3, `${t.title}: ${north} of ${stops.length} stops north of the buffer zone`); }
  assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#tours button')].map(b => b.firstChild.textContent)), [...tours.map(t => t.title), 'Round the island']);
  const shown = z => page.evaluate(z => LAYERS.landmarks.items.filter(l => l.from <= z).length, z); assert((await shown(9.3)) >= 10 && (await shown(9.3)) <= list.length * .7, 'seen from afar: ' + await shown(9.3)); assert.equal(await shown(17), list.length, 'from zoom 17 on every pin shows');
  // up to zoom 17 a pin gives way to every landmark before it in the list that is nearer than 56 pixels. The order of the list is the order of importance
  const from = await page.evaluate(() => LAYERS.landmarks.items.map(l => l.from)), m = Math.cos(35 * Math.PI / 180), gap = (a, b) => Math.hypot((a.c[0] - b.c[0]) * m, a.c[1] - b.c[1]) * 111319.49;
  list.forEach((l, i) => { const nearest = Math.min(...list.slice(0, i).map(e => gap(e, l))), want = i ? Math.min(17, Math.max(0, Math.log2(78271.5 * m * 56 / Math.max(nearest, 1)))) : 0; assert(Math.abs(from[i] - want) < .06, `${l.id}: its pin shows from zoom ${from[i]}, the rule says ${want.toFixed(2)}`); });
  await page.keyboard.press('Escape'); await loaded(page);
  assert.match((await ask(page, 'kolossi castle')).join(), /Kolossi Castle \| Landmark/); assert.match((await ask(page, 'saint sophia')).join(), /Selimiye Mosque \(Saint Sophia\) \| Landmark/); assert.match((await ask(page, 'selimiye camii')).join(), /Selimiye Mosque \(Saint Sophia\) \| Landmark/);
  assert.match((await ask(page, 'κάστρο της κερύνειας')).join(), /Kyrenia Castle \| Landmark/);
});
T('search: a landmark by its English, Greek and Turkish name; it opens its text and flies to its own zoom', {calm: true, files: {...MADE, '3d/places.json': MADE_UP}}, async page => {
  await loaded(page); await page.waitForFunction(() => LAYERS.landmarks.items.length > 0);
  assert.deepEqual(await ask(page, 'alpha'), ['Alpha Castle | Landmark']); assert.deepEqual(await ask(page, 'καστρο αλφα'), ['Alpha Castle | Landmark']); assert.deepEqual(await ask(page, 'alfa kal'), ['Alpha Castle | Landmark']); assert.deepEqual(await ask(page, 'beta'), ['Beta <b>Gate</b> | Landmark']); assert.equal(await page.locator('#found b b').count(), 0);
  await page.click(LM_ROW); await ask(page, 'gamma ab'); await page.keyboard.press('Enter');
  await page.waitForFunction(() => !document.querySelector('#card').hidden && Math.abs(map.getZoom() - 14) < .05 && !map.isMoving(), null, {timeout: 20000}).catch(() => {});       // the card and the flight, however long they take
  assert.match(await cardText(page) || '', /Gamma Abbey\s+Landmark\s+Gamma lies far away\./); assert(close(await view(page), 33.9, 35.3, 14), String(await view(page))); assert.equal(await page.evaluate(() => LAYERS.landmarks.on && map.getLayoutProperty('landmarks', 'visibility')), 'visible', 'what was found is switched on');
});
T('tour: the button opens a list; a tour flies to each stop, circles, shows its text and moves on; back, next, pause, continue, stop', {files: MADE}, async page => {
  assert.deepEqual(await page.evaluate(() => [document.querySelector('#tours').hidden, document.querySelector('#tour').hidden, document.querySelector('#places button:last-child').ariaExpanded]), [true, true, 'false']);
  await page.focus(TOUR); await page.keyboard.press('Enter'); await page.waitForFunction(() => document.querySelectorAll('#tours button').length === 3);
  assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#tours button')].map(b => b.innerText.replace(/\s*\n\s*/g, ' | '))), ['First tour | 3 stops, with a short text at each', 'Second tour | 2 stops, with a short text at each', 'Round the island | the towns from above, without texts']);
  assert.deepEqual(await page.evaluate(() => [document.querySelector('#places button:last-child').ariaExpanded, document.activeElement.textContent.slice(0, 10)]), ['true', 'First tour']);
  await page.keyboard.press('Escape'); assert.deepEqual(await page.evaluate(() => [document.querySelector('#tours').hidden, document.activeElement.textContent]), [true, 'Tour']);
  await page.evaluate(() => { LAYERS.landmarks.pace = .25; }); await page.keyboard.press('Enter'); await page.keyboard.press('Enter');       // the first tour
  // every step of the camera while the map stands over the first stop: when, and which way it looks. The page keeps the list, so a busy computer that asks late still gets the whole turn.
  // Not "render": on a busy computer a picture is ready seconds after the camera was told where to look, and the clock would be read too late
  await page.evaluate(() => { window.round = []; map.on('move', () => { const c = map.getCenter(); if (Math.abs(c.lng - 33.3) < 1e-3 && Math.abs(c.lat - 35.0) < 1e-3 && map.getBearing() > 9.9999 && document.querySelector('#tour .where').textContent.endsWith('1 of 3')) round.push([performance.now(), map.getBearing()]); }); });
  assert.equal(await tourSays(page), 'First tour · 1 of 3 | Alpha Castle | Pause'); assert.match(await page.innerText('#tour'), /Alpha was built first\.[\s\S]*Our own words\. Facts: Wikipedia\. Place: © OpenStreetMap contributors\./); assert.equal(await page.isVisible('#tours'), false);
  assert.deepEqual(await page.evaluate(() => [document.activeElement.textContent, document.querySelector('#tour button').disabled, map.isMoving(), document.body.classList.contains('touring')]), ['Pause', true, true, true]);
  await page.waitForFunction(() => map.getBearing() > 10.3, null, {timeout: 15000}).catch(() => assert.fail('it does not circle'));
  const v = await page.evaluate(() => [...map.getCenter().toArray(), map.getZoom(), map.getPitch(), map.getBearing()]); assert(close(v, 33.3, 35.0, 15) && Math.abs(v[3] - 60) < 1 && v[4] < 30, 'it circles before it has arrived: ' + v);
  await page.waitForFunction(() => round.length > 1 && round.at(-1)[1] > round[0][1] + 1.5, null, {timeout: 15000}).catch(async () => assert.fail('it does not go on round: ' + await tourSays(page) + ' ' + await page.evaluate(() => JSON.stringify(round.slice(-3)))));
  const rate = await page.evaluate(() => (round.at(-1)[1] - round[0][1]) / (round.at(-1)[0] - round[0][0]) * 1000); assert(rate > 3.2 && rate < 3.8, 'not slowly round: degrees a second ' + rate + ' ' + await page.evaluate(() => JSON.stringify(round.slice(0, 6).map(r => [Math.round(r[0]), +r[1].toFixed(3)]))));
  await reaches(page, /2 of 3$/); assert.equal(await tourSays(page), 'First tour · 2 of 3 | Gamma Abbey | Pause'); assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Pause', 'the focus stays where it was');
  // At 4x a software renderer can finish the last stop while Playwright waits for Back
  // to be clickable. Back from a finished tour correctly stays paused. Test playback
  // controls at normal speed, then accelerate the automatic advances again.
  await page.evaluate(() => { LAYERS.landmarks.pace = 1; });
  await page.click('#tour button:has-text("Next")'); assert.equal(await tourSays(page), 'First tour · 3 of 3 | Delta Bridge | Pause'); assert.match(await page.innerText('#tour'), /Delta is no landmark\.[\s\S]*Facts: example\.org\./); assert.equal(await page.isDisabled('#tour button:has-text("Next")'), true);
  await page.click('#tour button:has-text("Back")'); assert.equal(await tourSays(page), 'First tour · 2 of 3 | Gamma Abbey | Pause');
  await page.click('#tour button:has-text("Pause")'); assert.equal(await tourSays(page), 'First tour · 2 of 3 · paused | Gamma Abbey | Continue'); await page.waitForTimeout(300); assert.equal(await page.evaluate(() => map.isMoving()), false, 'paused, and it still moves');
  await page.evaluate(() => { LAYERS.landmarks.pace = .25; });
  await page.click('#tour button:has-text("Next")'); assert.equal(await tourSays(page), 'First tour · 3 of 3 · paused | Delta Bridge | Continue'); await page.waitForFunction(() => !map.isMoving(), null, {timeout: 15000});
  assert(close(await view(page), 33.6, 34.95, 14), 'Next did not fly while paused'); const still = await page.evaluate(() => map.getBearing()); await page.waitForTimeout(400); assert.equal(await page.evaluate(() => map.getBearing()), still, 'paused, and it circles');
  await page.click('#tour button:has-text("Back")'); await page.click('#tour button:has-text("Continue")'); assert.equal(await tourSays(page), 'First tour · 2 of 3 | Gamma Abbey | Pause');
  await reaches(page, /3 of 3$/); await reaches(page, /the end$/); assert.equal(await tourSays(page), 'First tour · 3 of 3 · the end | Delta Bridge | Start again'); await page.waitForTimeout(300); assert.equal(await page.evaluate(() => map.isMoving()), false);
  await page.click('#tour button:has-text("Start again")'); assert.equal(await tourSays(page), 'First tour · 1 of 3 | Alpha Castle | Pause');
  await page.click(TOUR); await page.locator('#tours button', {hasText: 'Second tour'}).click(); assert.equal(await tourSays(page), 'Second tour · 1 of 2 | Gamma Abbey | Pause', 'another tour takes over');
  await page.click('#tour button:has-text("Stop")'); assert.deepEqual(await page.evaluate(() => [document.querySelector('#tour').hidden, document.activeElement.textContent, document.body.classList.contains('touring')]), [true, 'Tour', false]);
  await page.waitForFunction(() => !map.isMoving(), null, {timeout: 15000}).catch(() => assert.fail('stopped, and it still moves')); const rest = await page.evaluate(() => map.getBearing());       // the map takes a moment to give back the room it kept for the panel
  await page.waitForTimeout(700); assert.deepEqual(await page.evaluate(() => [map.isMoving(), map.getBearing()]), [false, rest], 'stopped, and it moves again'); assert.equal(await tourSays(page), null);
});
T('tour: touching the map pauses it, and so do a place button and a search; Escape ends it', {files: {...MADE, '3d/places.json': MADE_UP}}, async page => {
  await startTour(page, 'First tour', .25); await page.evaluate(() => { LAYERS.landmarks.pace = 20; });      // the first flight is short; after it the tour is slow, so that it cannot move on by itself between two clicks on a busy computer
  await page.waitForFunction(() => map.getBearing() > 10.3, null, {timeout: 15000}); await page.mouse.move(800, 300); await page.mouse.down(); await page.mouse.up();
  assert.equal(await tourSays(page), 'First tour · 1 of 3 · paused | Alpha Castle | Continue'); await page.waitForTimeout(2500); assert.equal(await tourSays(page), 'First tour · 1 of 3 · paused | Alpha Castle | Continue', 'paused, and it moved on');
  await page.click('#tour button:has-text("Continue")'); await page.waitForTimeout(300); assert.equal(await page.evaluate(() => map.isMoving()), true); await page.mouse.move(800, 300); await page.mouse.wheel(0, 100); await reaches(page, /paused$/);
  await page.click('#tour button:has-text("Continue")'); await page.click('.mapboxgl-ctrl-zoom-in'); await reaches(page, /paused$/);
  await page.click('#tour button:has-text("Continue")'); await page.locator('#places button', {hasText: 'Limassol'}).click(); assert.match(await tourSays(page), /1 of 3 · paused/); await page.waitForTimeout(300); assert.equal(await page.evaluate(() => map.isMoving()), true, 'the place button did not fly');
  await page.click('#tour button:has-text("Continue")'); await page.fill('#q', 'old fort'); await page.waitForFunction(() => [...document.querySelectorAll('#found li')].some(l => l.offsetParent && /Old Fort/.test(l.innerText)), null, {timeout: 15000}); await page.keyboard.press('Enter');      // the places come when somebody first searches: Enter before the list is there finds nothing assert.match(await tourSays(page), /1 of 3 · paused/);
  await page.focus('#tour button:has-text("Next")'); await page.keyboard.press('Escape'); assert.deepEqual(await page.evaluate(() => [document.querySelector('#tour').hidden, document.activeElement.textContent]), [true, 'Tour']);
});
T('tour and ride along: a ride pauses the tour, and the tour ends the ride when it goes on', {files: {...MADE, ...BUSES}}, async page => {
  await clock(page, '2027-03-10T08:01:10+02:00'); await page.click(BUS_ROW); await page.waitForFunction(() => LAYERS.buses.count > 0 && !/Loading/.test(LAYERS.buses.note), null, {timeout: 15000}); await moving(page, '2027-03-10T08:01:10+02:00');
  await startTour(page, 'First tour', .25); await page.click('#places button:has-text("Ride along")'); await page.waitForFunction(() => document.body.classList.contains('riding'), null, {timeout: 8000});
  assert.equal(await tourSays(page), 'First tour · 1 of 3 · paused | Alpha Castle | Continue', 'the ride and the tour both hold the camera'); await page.waitForTimeout(800); assert(!close(await view(page), 33.3, 35.0), 'the camera is not with the bus');
  await page.click('#tour button:has-text("Continue")'); assert.deepEqual(await page.evaluate(() => [document.body.classList.contains('riding'), map.getMaxZoom()]), [false, 22], 'the tour goes on, and the ride holds the camera');
  assert.equal(await tourSays(page), 'First tour · 1 of 3 | Alpha Castle | Pause'); await page.waitForFunction(() => Math.abs(map.getZoom() - 15) < .05 && Math.abs(map.getCenter().lng - 33.3) < .02 && Math.abs(map.getCenter().lat - 35.0) < .02, null, {timeout: 15000}).catch(() => assert.fail('the tour did not get back to its stop'));
  assert(close(await view(page), 33.3, 35.0, 15), String(await view(page))); await page.click('#tour button:has-text("Stop")');
});
T('tour with reduced motion: it jumps and does not circle', {calm: true, files: MADE}, async page => {
  await startTour(page, 'First tour', .25); assert.equal(await page.evaluate(() => map.isMoving()), false); await page.waitForTimeout(500);
  const v = await page.evaluate(() => [...map.getCenter().toArray(), map.getZoom(), map.getBearing()]); assert(close(v, 33.3, 35.0, 15) && Math.abs(v[3] - 10) < .01, 'it did not jump there: ' + v);
  await page.waitForTimeout(500); assert.equal(await page.evaluate(() => map.getBearing()), v[3], 'it circles'); await reaches(page, /2 of 3$/); await page.waitForTimeout(300); assert(close(await view(page), 33.9, 35.3, 14)); assert.equal(await page.evaluate(() => map.isMoving()), false);
});
// a browser's voice, made up: it "speaks" each sentence for 60 ms and keeps what it was told. With window.slow a sentence takes that long, so that a test can pause in the middle
const VOICE = voices => h => h.replace('<script>\n/* To publish', `<script>window.told = []; window.hushed = 0; Object.defineProperty(window, 'speechSynthesis', {configurable: true, value: {q: [], getVoices: () => ${voices}, addEventListener() {},
  speak(u) { told.push(u.text + ' [' + u.lang + ']'); this.q.push(u); if (this.q.length === 1) this.run(); }, run() { const u = this.q[0]; if (u) this.t = setTimeout(() => { this.q.shift(); u.onend?.(); this.run(); }, window.slow || 60); }, cancel() { hushed++; clearTimeout(this.t); this.q = []; }}});
  window.SpeechSynthesisUtterance = function (text) { this.text = text; };</script><script>\n/* To publish`);
T('review: a new tour does not speak without consent, even after a narrated tour', {calm: true, files: MADE, edit: VOICE("[{lang:'en'}]")}, async page => {
  await startTour(page, 'First tour'); await page.click('#tour button:has-text("Read aloud")');
  await page.click('#tour button:has-text("Stop")'); await page.evaluate(() => told.length = 0);
  await startTour(page, 'Second tour'); assert.deepEqual(await page.evaluate(() => told), []);
});
T('review: a long landmark name cannot push Stop out of reach at 320px', {size: {width:320,height:568}, touch:true, calm:true, edit:VOICE("[{lang:'en'}]"),
  files:{...MADE, '3d/tours.json':[{title:'Long tour', stops:[{...DELTA, name:'<b>Κάστρο İstanbul</b> '.repeat(200)}]}]}}, async page => {
  await startTour(page, 'Long tour');
  assert.equal(await page.locator('#tour h2 b').count(), 0);
  assert(await page.evaluate(() => {
    const b = document.querySelector('#tour button:last-child'), r = b.getBoundingClientRect();
    return document.elementFromPoint(r.x + 10, r.y + 10) === b;
  }), 'Stop is outside the panel or covered');
});
T('read aloud: off until it is pressed; then each stop is spoken and the tour moves on when the voice has finished', {files: MADE, edit: VOICE("[{lang: 'el-GR', default: true}, {lang: 'en-GB'}]")}, async page => {
  await startTour(page, 'First tour', .25); const read = page.locator('#tour button', {hasText: 'Read aloud'}); assert.equal(await read.isVisible(), true); assert.equal(await read.getAttribute('aria-pressed'), 'false');
  assert.equal(await page.evaluate(() => document.querySelector('#tour .text').getAttribute('aria-live')), 'polite'); await page.waitForTimeout(700); assert.deepEqual(await page.evaluate(() => told), [], 'it spoke before anybody asked');
  await read.click(); assert.equal(await read.getAttribute('aria-pressed'), 'true'); assert.equal(await page.evaluate(() => document.querySelector('#tour .text').getAttribute('aria-live')), 'off');
  assert.deepEqual(await page.evaluate(() => told.slice(0, 3)), ['Alpha Castle. [en-GB]', 'Alpha was built first. [en-GB]', LANDMARKS[0].text.split('. ')[1] + ' [en-GB]'], 'the name, then sentence by sentence, with the English voice');
  await reaches(page, /2 of 3$/); await page.waitForFunction(() => told.includes('Gamma lies far away. [en-GB]')); assert.equal(await page.evaluate(() => told.filter(t => t.startsWith('Alpha Castle')).length), 1);
  await page.evaluate(() => { window.slow = 5000; }); await reaches(page, /3 of 3$/); await page.waitForFunction(() => speechSynthesis.q.length > 0 && told.at(-1).startsWith('word')); const before = await page.evaluate(() => hushed);
  await page.click('#tour button:has-text("Pause")'); assert.deepEqual(await page.evaluate(b => [hushed > b, speechSynthesis.q.length], before), [true, 0], 'paused, and it speaks on'); assert.match(await tourSays(page), /3 of 3 · paused/); await page.evaluate(() => { window.slow = 0; });
  await page.click('#tour button:has-text("Continue")'); await page.waitForFunction(() => told.filter(t => t.startsWith('Delta Bridge')).length === 2); await read.click(); assert.equal(await read.getAttribute('aria-pressed'), 'false');
  const n = await page.evaluate(() => told.length); await page.click('#tour button:has-text("Back")'); await page.waitForTimeout(400); assert.equal(await page.evaluate(() => told.length), n, 'switched off, and it speaks'); await page.click('#tour button:has-text("Stop")');
});
T('read aloud is hidden where the browser has no voice, and the tour runs without it', {files: MADE, edit: VOICE('[]')}, async page => {
  await startTour(page, 'First tour', .25); assert.equal(await page.locator('#tour button', {hasText: 'Read aloud'}).isVisible(), false); await reaches(page, /2 of 3$/); assert.deepEqual(await page.evaluate(() => told), []);
  await page.evaluate(() => { delete window.speechSynthesis; }); await page.click('#tour button:has-text("Next")'); assert.equal(await tourSays(page), 'First tour · 3 of 3 | Delta Bridge | Pause'); assert.equal(await page.locator('#tour button', {hasText: 'Read aloud'}).isVisible(), false);
});
T('tour on a phone, a tablet and a laptop: it fits, the keys are large enough, and nothing overlaps', {size: {width: 320, height: 568}, touch: true, calm: true, files: {...MADE, '3d/landmarks.json': LANDMARKS.map(l => ({...l, text: l.text && text(80)}))}}, async page => {
  await page.tap(TOUR); await page.locator('#tours button', {hasText: 'Second tour'}).tap();
  const boxes = () => page.evaluate(() => { const r = q => { const e = document.querySelector(q); return e && e.getClientRects().length ? e.getBoundingClientRect() : null; }, hit = (a, b) => !!a && !!b && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom, t = r('#tour');
    return {clash: ['#side', '#look', '#light', '#places', '#credit', '#card', '.mapboxgl-ctrl-top-right .mapboxgl-ctrl-group', '.mapboxgl-ctrl-attrib'].filter(q => hit(t, r(q))), inside: t.left >= 0 && t.right <= innerWidth && t.top >= 0 && t.bottom <= innerHeight, wide: document.documentElement.scrollWidth <= innerWidth,
      small: [...document.querySelectorAll('#tour button')].filter(b => b.offsetParent && b.getBoundingClientRect().height < 34).map(b => b.textContent), seen: [...document.querySelectorAll('#tour button')].filter(b => b.offsetParent).map(b => b.textContent).join()}; });
  for (const [w, h] of [[320, 568], [390, 844], [768, 1024], [1024, 768], [1280, 800]]) { await page.setViewportSize({width: w, height: h}); await page.waitForTimeout(300); await page.evaluate(() => CARDS.landmarks(LAYERS.landmarks.find('c'))); await page.waitForFunction(() => parseFloat(getComputedStyle(document.body).getPropertyValue('--card-height')) > 0 && parseFloat(getComputedStyle(document.body).getPropertyValue('--tour-height')) >= 0); await page.waitForTimeout(400);
    if (w > 720) { const b = await boxes(); assert.deepEqual([b.clash, b.inside, b.wide, b.small, b.seen], [[], true, true, [], 'Back,Pause,Next,Stop'], `${w} x ${h} with a card: ${JSON.stringify(b)}`); }
    else { assert.equal(await page.isVisible('#tour'), false, 'on a phone the card and the tour overlap'); assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true); }
    await page.click('#card .close'); await page.waitForFunction(() => parseFloat(getComputedStyle(document.body).getPropertyValue('--card-height')) === 0); await page.waitForTimeout(200); const c = await boxes(); assert.deepEqual([c.clash, c.inside, c.wide, c.small, c.seen], [[], true, true, [], 'Back,Pause,Next,Stop'], `${w} x ${h}: ${JSON.stringify(c)}`); assert.equal(await page.isVisible('#tour .story'), true); }
  await page.setViewportSize({width: 320, height: 568}); await page.waitForTimeout(300); assert.equal(await page.isVisible('#places'), false, 'on a phone the places make room');
  await page.tap('#fold'); assert.equal(await page.isVisible('#tour'), false, 'the open menu and the tour overlap'); await page.tap('#fold'); assert.equal(await page.isVisible('#tour'), true);
  await page.tap('#tour button:has-text("Stop")'); assert.equal(await page.isVisible('#places'), true);
});

T('a landmark with a model: one pin, one name, one card and one line in the search; with one layer off the other is as it was', {files: {'3d/places.json': MADE_UP}}, async page => {
  // rules that hold for any number of landmarks: the same place has the same id in both files, its pin is at its model, and no pin lies inside the outline of another model
  const real = JSON.parse(fs.readFileSync(__dirname + '/../../3d/landmarks.json', 'utf8')), models = JSON.parse(fs.readFileSync(__dirname + '/../../3d/models.json', 'utf8')), both = models.models.filter(m => real.some(l => l.id === m.id));
  assert(both.length >= 16, 'landmarks with a model: ' + both.length); assert.equal(new Set(real.map(l => l.id)).size, real.length, 'two landmarks with one id'); assert.equal(new Set(models.models.map(m => m.id)).size, models.models.length, 'two models with one id');
  const k = 111319.49; for (const m of both) { const l = real.find(l => l.id === m.id); assert(Math.hypot((l.c[0] - m.at[0]) * Math.cos(35 * Math.PI / 180) * k, (l.c[1] - m.at[1]) * k) < 5, m.id + ': the pin is not at the model'); assert.equal(l.source, m.more, m.id + ': the pin and the model name two sources'); }
  const within = ([x, y], r) => { let is = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [a, b] = r[i], [c, e] = r[j]; if (b > y !== e > y && x < (c - a) * (y - b) / (e - b) + a) is = !is; } return is; };
  for (const m of models.models) for (const l of real) if (l.id !== m.id) assert(!(m.hide || []).some(r => within(l.c, r)), `the pin of ${l.id} lies inside the model ${m.id}: one place under two ids`);
  await jump(page, {center: PLACE.kolossi, zoom: 17.5, pitch: 50, bearing: 0}); await until(page, () => map.queryRenderedFeatures({layers: ['models-hit']}).length && map.getFilter('models-names'));
  // the names of the models are text alone, and the test has no letters to draw them with: so ask what their layer would show, not what is on the screen
  const names = () => page.evaluate(() => { const filter = map.getFilter('models-names'), i = LAYERS.models.items.findIndex(m => m.id === 'kolossi'), hidden = filter?.[0] === '!' && filter[1][2][1].includes(i);
    return [[[...new Set(map.queryRenderedFeatures({layers: ['landmarks']}).map(f => f.properties.name + (f.properties.up ? ' up ' + f.properties.up : '')))].join(), hidden ? '' : 'Kolossi Castle'], JSON.stringify(filter || null)]; });
  let [[pins, labels], filter] = await names(); assert.equal(pins, 'Kolossi Castle up 27', 'one pin, above the roof of the model'); assert.equal(labels, '', 'the model shows its name as well');
  // while both layers are on, no model with a landmark has a name of its own: the name comes with the pin, when there is room for it. In a crowd the models' names would fill the gaps that the pins leave
  assert.deepEqual(await page.evaluate(() => map.getFilter('models-names')[1][2][1].map(i => LAYERS.models.items[i].id).sort()), both.map(m => m.id).sort());
  const first = real.find(l => l.id === 'kolossi').text.slice(0, 40), [x, y] = await at(page, ...PLACE.kolossi); await page.mouse.click(x, y);
  const whole = new RegExp('Kolossi Castle\\s+Landmark\\s+' + first.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[\\s\\S]*Our own words\\. Facts: Wikipedia[\\s\\S]*Tower of the Knights Hospitaller[\\s\\S]*Known\\s+Height 21 m[\\s\\S]*Estimated[\\s\\S]*Our own model, simplified');
  assert.match(await cardText(page), whole, 'one card: our text first, then the model'); assert.deepEqual(await page.evaluate(() => [document.querySelectorAll('#card h2').length, document.querySelectorAll('#card .story').length]), [1, 1]);
  await page.evaluate(() => CARDS.landmarks(LAYERS.landmarks.find('kolossi'))); assert.match(await cardText(page), whole, 'the pin opens the same card as the model');
  await loaded(page); assert.deepEqual(await ask(page, 'kolossi kalesi'), ['Kolossi Castle | Landmark'], 'found once, by the name that only the model knows'); assert.deepEqual(await ask(page, 'koloş'), ['Kolossi Castle | Landmark']); await page.fill('#q', '');
  await page.click(LM_ROW); await until(page, () => !map.getFilter('models-names') && !map.queryRenderedFeatures({layers: ['landmarks']}).length); [[pins, labels], filter] = await names(); assert.deepEqual([pins, labels, filter], ['', 'Kolossi Castle', 'null'], 'without the layer of landmarks the model has its own name');
  await page.click('#card .close'); await page.mouse.click(x, y); let t = await cardText(page); assert.match(t, /Kolossi Castle\s+Tower of the Knights Hospitaller[\s\S]*Our own model, simplified/); assert.equal(await page.locator('#card .story').count(), 0, 'without the layer of landmarks the model has its own card');
  await page.click(LM_ROW); await page.click(MODELS); await until(page, () => map.queryRenderedFeatures({layers: ['landmarks']}).some(f => !f.properties.up)); [[pins]] = await names(); assert.equal(pins, 'Kolossi Castle', 'without the models the pin stands on the ground');
  await page.evaluate(() => CARDS.landmarks(LAYERS.landmarks.find('kolossi'))); t = await cardText(page); assert.match(t, /Kolossi Castle\s+Landmark[\s\S]*Our own words/); assert.doesNotMatch(t, /Our own model/, 'without the models the landmark has its own card');
});
T('M3: a model already open when its landmark arrives gains the story', {edit: h => h.replace("const r = await fetch(url,", "if (url === '3d/landmarks.json') await new Promise(r => window.releaseLandmarks = r); const r = await fetch(url,")}, async page => {
  await page.evaluate(() => LAYERS.models.start());
  await page.waitForFunction(() => LAYERS.models.items && window.releaseLandmarks);
  await page.evaluate(() => { CARDS.models(LAYERS.models.items.find(m => m.id === 'selimiye')); releaseLandmarks(); });
  await page.evaluate(() => LAYERS.landmarks.load());
  assert.match(await cardText(page), /Saint Sophia\)\s+Landmark\s+Built as the Cathedral[\s\S]*Our own model/);
});
T('a landmark whose model arrives later: the card that is open gets the model as soon as it is known', {files: {'3d/places.json': MADE_UP}}, async page => {
  await page.waitForFunction(() => LAYERS.landmarks.items.length > 0); assert.equal(await page.evaluate(() => !!LAYERS.models.items), false, 'the models are asked for before anybody needs them');
  await page.evaluate(() => CARDS.landmarks(LAYERS.landmarks.find('selimiye'))); await page.waitForFunction(() => /Our own model/.test(document.querySelector('#card').innerText), null, {timeout: 15000}).catch(() => {});
  const t = await cardText(page); assert.match(t, /Selimiye Mosque \(Saint Sophia\)\s+Landmark\s+Built as the Cathedral of Saint Sophia[\s\S]*Our own words[\s\S]*Estimated[\s\S]*Our own model, simplified/); assert.equal(await page.locator('#card h2').count(), 1);
});

/* ---------- landmarks in 3D (3d/models.js, made by tools/landmarks/build.py) ---------- */
const MODELS = '.layer:has-text("Landmarks in 3D")', spy = page => page.evaluate(() => {         // the map library first gives a stand-in for such a source and swaps it later, so the listener sits at getSource
  window.sent = {}; window.sentAt = {}; const own = map.getSource.bind(map);       // sentAt: when it was sent. A busy computer shows a picture long after, and a clock read then is late
  map.getSource = id => { const s = own(id); if (s && /^(models|buses-3d|ride-3d)$/.test(id) && !s.heard) { const f = s.setModels.bind(s); s.heard = true; s.setModels = m => { sent[id] = m; sentAt[id] = Date.now(); f(m); }; } return s; };
});
const PLACE = {selimiye: [33.364546, 35.176515], kolossi: [32.934115, 34.665241]};
// the models that the rule of 3d/models.js lets stand round a place at a zoom, on a laptop with fewer than 90 in reach: read from 3d/models.json, so that the next landmark does not change a test
const REAL = JSON.parse(fs.readFileSync(__dirname + '/../../3d/models.json', 'utf8')).models, width = m => { const r = m.hide[0], k = Math.cos(m.at[1] * Math.PI / 180); let long = 0, ux = 1, uy = 0;
  r.forEach((p, i) => { const q = r[(i + 1) % r.length], x = (q[0] - p[0]) * k, y = q[1] - p[1], d = Math.hypot(x, y); if (d > long) { long = d; ux = x / d; uy = y / d; } });
  const a = r.map(p => p[0] * k * ux + p[1] * uy), b = r.map(p => p[1] * ux - p[0] * k * uy); return Math.max(Math.max(...a) - Math.min(...a), Math.max(...b) - Math.min(...b)) * 111320; };
const little = m => width(m) < 25 && m.high < 20, around = (at, zoom) => REAL.filter(m => away(m, at) < Math.min(7000, Math.max(2500, 7000 * 2 ** (14 - zoom))) && (zoom >= 15 || !little(m))).map(m => m.id).sort();
T('landmarks: a model is loaded only when the map comes near, stands in its place, and leaves with the switch', {}, async (page, log) => {
  await spy(page); const glbs = () => log.asked.filter(u => /3d\/models\/[a-z-]+\.glb$/.test(u)).map(u => u.split('/').pop()).filter(n => !/^(ship|airliner|light)/.test(n)).sort();
  const near = around(PLACE.kolossi, 16.5), wide = around(PLACE.kolossi, 14), there = ids => page.waitForFunction(ids => JSON.stringify(LAYERS.models.standing().sort()) === ids, JSON.stringify(ids), {timeout: 30000}).catch(() => {});
  assert(near.includes('kolossi') && wide.includes('kourion-theatre') && !near.includes('kourion-theatre'), 'the castle stands in both; the theatre of Kourion, 4 km to the west, only in the wide view');
  assert.deepEqual(glbs(), []);
  await jump(page, {center: PLACE.kolossi, zoom: 16.5}); await there(near);
  assert.deepEqual(await standing(page), near, 'within 2.5 km of the middle'); assert.deepEqual(await page.evaluate(() => [sent.models.kolossi.position, sent.models.kolossi.orientation, sent.models.kolossi.materialOverrides.window['model-emissive-strength']]), [PLACE.kolossi, [0, 0, 0], 0]);
  assert.deepEqual(glbs(), near.map(id => id + '.glb'));
  await page.evaluate(() => light('night')); assert.equal(await page.evaluate(() => sent.models.kolossi.materialOverrides.window['model-emissive-strength']), 1, 'lit windows at night');
  await jump(page, {center: PLACE.kolossi, zoom: 14}); await there(wide); assert.deepEqual(await standing(page), wide, 'from farther away the reach is wider: 7 km at zoom 14'); assert.deepEqual(glbs(), wide.map(id => id + '.glb'));
  await page.click(MODELS); await until(page, () => !Object.keys(window.sent.models).length); assert.deepEqual(await page.evaluate(() => [Object.keys(sent.models).length, map.getLayoutProperty('models-wall', 'visibility')]), [0, 'none']);
  await page.click(MODELS); await there(wide); assert.deepEqual(await standing(page), wide);
  await jump(page, {center: [33.36, 35.1], zoom: 9}); await until(page, () => !Object.keys(window.sent.models).length); assert.equal(await page.evaluate(() => Object.keys(sent.models).length), 0, 'from afar there is none');
});
// Found by task M14: the test above asks for the lit windows at once. When the models had only just come, the page was waiting for the map's next picture before handing over
// anything, the new light too, and in a busy test browser that picture takes seconds. The page now hands the same models over in the new light at once
T('landmarks: a change of light reaches the models at once, also while the map has not yet drawn the ones that have just come', {}, async page => {
  await spy(page); const near = around(PLACE.kolossi, 16.5), there = ids => page.waitForFunction(ids => JSON.stringify(LAYERS.models.standing().sort()) === ids, JSON.stringify(ids), {timeout: 30000}).catch(() => {});
  await jump(page, {center: PLACE.kolossi, zoom: 16.5}); await there(near);
  for (let i = 0; i < 3; i++) {      // off and on again: the models come once more. The page itself watches for the moment when they stand, and changes the light in that moment
    await page.click(MODELS); await until(page, () => !Object.keys(window.sent.models).length && !LAYERS.models.standing().length); await page.evaluate(() => light('day'));
    const watching = page.evaluate(ids => new Promise(done => { const end = setTimeout(() => { clearInterval(watch); done('the models never stood'); }, 30000);
      const watch = setInterval(() => { if (JSON.stringify(LAYERS.models.standing().sort()) !== ids) return; clearInterval(watch); clearTimeout(end);
        document.dispatchEvent(new Event('speed-changed')); light('night'); done(sent.models.kolossi.materialOverrides.window['model-emissive-strength']); }, 1); }), JSON.stringify(near));
    await page.click(MODELS); assert.equal(await watching, 1, 'the windows stayed dark until the map\'s next picture');
  }
});
T('landmarks: a castle on a rock stands in pieces, each at its own place, and its walls lie on the ground', {}, async page => {
  // rules for any landmark in pieces: its own file at `stand`, each piece at its own place and loaded with it, and no piece counted as a landmark
  const many = REAL.filter(m => m.pieces); assert(many.length >= 3, 'landmarks in pieces: ' + many.length);
  for (const m of many) { assert(m.pieces.length >= 2 && m.pieces.length <= 6, m.id + ': few pieces, well placed'); let all = fs.statSync(__dirname + `/../../3d/models/${m.id}.glb`).size;
    for (const p of m.pieces) { assert(/^[a-z-]+-\d$/.test(p.id) && p.id.startsWith(m.id), p.id); all += fs.statSync(__dirname + `/../../3d/models/${p.id}.glb`).size; assert(away({at: p.at}, m.at) < 260, p.id + ' is not at its landmark'); }
    assert(all < 4e5, `${m.id} and its pieces have ${Math.round(all / 1024)} KB: at most 400 together`); }
  await spy(page); const m = REAL.find(m => m.id === 'saint-hilarion-castle'); assert(m.stand && m.walls.length >= 5 && m.walls.every(w => w.high > 2 && w.rings[0].length >= 4), 'walls and towers of the lower ward');
  await jump(page, {center: m.at, zoom: 16.5}); await page.waitForFunction(() => LAYERS.models.standing().includes('saint-hilarion-castle') && window.sent?.models, null, {timeout: 30000}).catch(() => {});
  const got = await page.evaluate(() => Object.fromEntries(Object.entries(sent.models).filter(([k]) => k.startsWith('saint-hilarion')).map(([k, v]) => [k, [v.uri.split('/').pop(), v.position]])));
  assert.deepEqual(got['saint-hilarion-castle'], ['saint-hilarion-castle.glb', m.stand], 'the file that carries the name stands where its rooms are, not at the pin');
  for (const p of m.pieces) assert.deepEqual(got[m.id + '+' + p.id], [p.id + '.glb', p.at], p.id);
  assert.equal(Object.keys(got).length, 1 + m.pieces.length); assert.deepEqual(await standing(page), around(m.at, 16.5), 'a piece is not a landmark of its own');
  assert.equal(await page.evaluate(() => LAYERS.models.items.filter(x => x.id.startsWith('saint-hilarion')).length), 1, 'one card, one name, one line in the search');
  await page.click(MODELS); await until(page, () => !Object.keys(window.sent.models).length); assert.equal(await page.evaluate(() => Object.keys(sent.models).length), 0, 'the pieces leave with the switch');
});
T('landmarks: Mapbox\'s building under a model stays out, its neighbours stay in, and it comes back with the switch', {}, async page => {
  await page.evaluate(([x, y]) => { const box = (id, lon, lat, r = .0001) => ({id, properties: {extrude: 'true', height: 12}, geometry: {type: 'Polygon', coordinates: [[[lon - r, lat - r], [lon + r, lat - r], [lon + r, lat + r], [lon - r, lat + r], [lon - r, lat - r]]]}});
    const all = [box(71, x, y), box(72, x + .0008, y + .0008), box(73, x - .002, y)]; map.querySourceFeatures = (s, o) => all.filter(f => !JSON.stringify(o.filter).includes('"literal",[' + f.id)); }, PLACE.selimiye);
  await jump(page, {center: PLACE.selimiye, zoom: 16.5}); await until(page, () => HOUSES.filter);
  assert.deepEqual(await page.evaluate(() => [map.getFilter('blocks'), HOUSES.filter].map(f => f[2])), [['!', ['in', ['id'], ['literal', [71]]]], ['!', ['in', ['id'], ['literal', [71]]]]]);
  // what the basemap itself draws under a model is cut out, in the model's outline only, and comes back with the plain building
  const cut = () => page.evaluate(() => { const l = map.getLayer('models-clip'); return [l.type, l.source, map.getLayoutProperty('models-clip', 'visibility') || 'visible', map.getLayoutProperty('models-clip', 'clip-layer-scope')]; });
  assert.deepEqual(await cut(), ['clip', 'models-hit', 'visible', ['basemap']]);
  await page.click(MODELS); await until(page, () => map.getFilter('blocks')[0] === '=='); assert.deepEqual(await page.evaluate(() => map.getFilter('blocks')), ['==', ['get', 'extrude'], 'true']); assert.equal((await cut())[2], 'none');
  await page.click(MODELS); await until(page, () => map.getFilter('blocks')[0] === 'all'); assert.equal(await page.evaluate(() => map.getFilter('blocks')[0]), 'all'); assert.equal((await cut())[2], 'visible');
});
T('landmarks: a click opens the card, the search knows all three names, and both survive a change of look', {files: {'3d/places.json': MADE_UP}}, async page => {
  await jump(page, {center: PLACE.kolossi, zoom: 17.5, pitch: 50, bearing: 0}); await until(page, () => map.queryRenderedFeatures({layers: ['models-hit']}).length);
  const [x, y] = await at(page, ...PLACE.kolossi); await page.mouse.click(x, y); const t = await cardText(page); assert.match(t, /Kolossi Castle[\s\S]*Known[\s\S]*Height 21 m[\s\S]*Estimated[\s\S]*Our own model, simplified/);
  await loaded(page); for (const [q, name] of [['λευκωσιας', 'City walls of Nicosia'], ['city walls of fam', 'City walls of Famagusta']]) assert.deepEqual(await ask(page, q), [name + ' | Landmark in 3D']);
  // every model is found by each of its three names: as "Landmark" if it has a pin and a text, as "Landmark in 3D" if it has none, and never as both
  const pins = JSON.parse(fs.readFileSync(__dirname + '/../../3d/landmarks.json', 'utf8'));
  for (const m of REAL) for (const q of [m.name, m.el, m.tr]) { const l = pins.find(l => l.id === m.id), found = await ask(page, q);
    assert(found.includes(l ? l.name + ' | Landmark' : m.name + ' | Landmark in 3D'), `${m.id}: "${q}" finds ${found.join('; ') || 'nothing'}`); if (l) assert(!found.includes(m.name + ' | Landmark in 3D'), m.id + ' is listed twice'); }
  await page.fill('#q', ''); const back = around(PLACE.kolossi, 17.5);
  await page.evaluate(() => look('satellite')); await page.waitForFunction(() => ready && map.getLayer('models-wall') && map.getLayer('ride-3d'), null, {timeout: 15000}); await until(page, n => map.getSource('models').getModels?.().length === n, back.length);
  assert.deepEqual(await standing(page), back, 'the models are back after the change');
});
T('M6: the pillar and church open the same card, not the space between', {size: {width: 320, height: 680}, calm: true}, async page => {
  const pillar = [32.413723, 34.758114], church = [32.414274, 34.757853];
  for (const center of [pillar, church]) {
    await jump(page, {center, zoom: 19, pitch: 0, bearing: 0});
    await page.mouse.click(...await at(page, ...center));
    assert.match(await cardText(page) || '', /Saint Paul's Pillar and Agia Kyriaki/);
    await page.click('#card .close');
  }
  const middle = pillar.map((v, i) => (v + church[i]) / 2);
  await jump(page, {center: middle, zoom: 19});
  assert.equal(await page.evaluate(p => map.queryRenderedFeatures(map.project(p), {layers: ['models-hit']}).length, middle), 0);
});
T('landmarks: the walls are open where streets pass, and every model file is there and small', {}, async page => {
  const d = JSON.parse(fs.readFileSync(__dirname + '/../../3d/models.json', 'utf8')); assert(d.models.length >= 10 && d.walls.length === 2);
  for (const m of d.models) { const f = __dirname + `/../../3d/models/${m.id}.glb`, b = fs.readFileSync(f); assert.equal(b.toString('latin1', 0, 4), 'glTF'); assert(b.length < (m.photos ? 1.5e6 : 4e5), m.id + ' is large'); assert(m.name && m.el && m.tr && m.guessed && /^https:\/\//.test(m.more), m.id); assert.equal(Math.round(b.length / 1024), m.kb, m.id + ': build the index again');
    const head = JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12))), corners = head.meshes.flatMap(x => x.primitives).reduce((n, x) => n + head.accessors[x.indices].count, 0);
    if (!m.photos) assert(corners / 3 < 6000, `${m.id} has ${corners / 3} triangles`);
    assert(m.hide?.[0]?.length >= 3 && m.hide[0].every(([x, y]) => Math.hypot((x - m.at[0]) * Math.cos(35 * Math.PI / 180), y - m.at[1]) * 111319.49 < 260), m.id + ': the ground it stands on is not around it'); }
  // rules for any number of models. From task M6 on (the first ten are older) each says a size and where it is from
  assert(d.models.length >= 26); for (const m of d.models.slice(10)) assert(m.known && / m\b/.test(m.known) && /OpenStreetMap|Wikipedia/.test(m.known), m.id + ': a size and where it is from');
  const wanted = JSON.parse(fs.readFileSync(__dirname + '/../../tools/landmarks/wanted.json', 'utf8')), lean = new Set(Object.values(wanted).filter(Array.isArray).flat().filter(w => w.id && !w.big && !w.built).map(w => w.id));       // as tools/landmarks/owner.py counts
  let town = 0; for (const m of d.models) { const b = fs.readFileSync(__dirname + `/../../3d/models/${m.id}.glb`), head = JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12)));
    const box = head.meshes.flatMap(x => x.primitives).map(x => head.accessors[x.attributes.POSITION]), low = Math.min(...box.map(a => a.min[1])), top = Math.max(...box.map(a => a.max[1]));
    assert(low <= -1, `${m.id} floats: it ends ${low} m above the ground, and the ground is not level`); assert(Math.abs(top - m.high) <= Math.max(1.5, m.high * .1), `${m.id} is ${top.toFixed(1)} m high and says ${m.high}`);
    if (lean.has(m.id)) assert(b.length <= 130e3, `${m.id} has ${m.kb} KB: a landmark that the owner's list does not call big may have 130`);
    if (away(m, OLD_TOWN) < 7800) town += b.length; }       // 7 km is the widest reach of the loader, and the walls are 800 m from their middle
  assert(town <= 8 * 1024 * 1024, `a visitor who looks at old Nicosia only would load ${(town / 1048576).toFixed(1)} MB of models: at most 8`);
  const inside = (x, y, [r]) => { let is = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [a, b] = r[i], [c, e] = r[j]; if (b > y !== e > y && x < (c - a) * (y - b) / (e - b) + a) is = !is; } return is; };
  const [lon, lat] = d.walls[0].at, k = 111319.49, spot = (x, y) => [lon + x / k / Math.cos(lat * Math.PI / 180), lat + y / k], hit = (x, y) => d.walls[0].parts.some(p => inside(...spot(x, y), p.rings));
  assert.equal(hit(-459, -514), false, 'the street at Eleftheria Square is walled up'); assert.equal(hit(700, -12), false); assert.equal(hit(560, 389), true, 'the wall is missing where it should be');
});

/* ---------- buses by GPS, through cyprusbus.info ---------- */
// The page's own clock is moved as well, because the page asks for positions only when it shows the present. `feed` is what the server answers next.
const gpsOn = async (page, t, every = 1000) => {
  const feed = {list: [], n: 0, down: false};
  await page.route('https://api.cyprusbus.info/**', r => { feed.n++; return feed.down ? r.fulfill({status: 403, headers: {'access-control-allow-origin': '*'}, body: ''}) : r.fulfill({contentType: 'application/json', headers: {'access-control-allow-origin': '*'}, body: typeof feed.list === 'string' ? feed.list : JSON.stringify({buses: feed.list})}); });
  await page.evaluate(([t, every]) => { const from = performance.now(), base = Date.parse(t); Date.now = () => base + performance.now() - from; LAYERS.buses.every = every; }, [t, every]);
  return feed;
};
const vehicle = d => ({vehicle_id: 'npt:4613', lat: 35.1701, lon: 33.365, heading: 90, speed: 8.3333, label: 'KZZ 123', last_update: '2027-03-10T08:07:30+02:00', route_id: 'npt:1', route_short_name: '7', route_long_name: 'Alpha - Delta', trip_headsign: 'DELTA', ...d});
const real = page => page.evaluate(() => (LAYERS.buses.items || []).filter(b => b.gps).map(b => ({id: b.id, line: b.line, lon: b.lon, lat: b.lat, way: Math.round(b.way)}))), WED = '2027-03-10T08:08:00+02:00';
T('buses by GPS: a line whose bus reports is drawn from there, the others by the timetable; the card, the credit, and no number plate anywhere', {files: BUSES}, async page => {
  const feed = await gpsOn(page, WED); feed.list = [vehicle({}), vehicle({vehicle_id: 'npt:8', route_short_name: 'RAF', route_long_name: 'RAF - Army Camp', trip_headsign: 'Army Camp', lat: 35.2})]; await page.waitForTimeout(1200); assert.equal(feed.n, 0, 'asked before the layer was on');
  await page.click(BUS_ROW); await page.waitForFunction(() => LAYERS.buses.items?.some(b => b.gps), null, {timeout: 10000}); const [b, other] = await real(page);
  assert(b.line === '7' && b.lon > 33.3632 && b.lon < 33.36502 && Math.abs(b.lat - 35.17) < 2e-6 && b.way === 90, 'eleven metres beside the road is on the road: ' + JSON.stringify(b)); assert.deepEqual([other.line, other.lat], ['Bus', 35.2]);
  const [lon, lat] = await page.evaluate(() => LAYERS.buses.where(LAYERS.buses.items.find(b => b.gps), Date.now() + 60000)); assert(Math.abs(lon - 33.365) < 2e-6 && Math.abs(lat - 35.17) < 2e-6, 'it does not arrive where it reported to be');
  assert.deepEqual(await page.evaluate(() => LAYERS.buses.items.filter(b => b.bus && !b.gps).map(b => b.op.key)), ['intercity', 'intercity'], 'line 7 is there twice, or line 20 is gone');
  assert.match(await page.innerText(BUS_ROW), /Buses\s+by GPS, from cyprusbus\.info by Roman Iakimenok\. Paler: by timetable\. Ended: Pame Express 28 Feb 2027\s+4$/);
  await page.evaluate(() => CARDS.buses(LAYERS.buses.items.filter(b => b.gps)[1])); assert.match(await cardText(page), /Line Bus\s+Bus of NPT, by GPS\s+Speed/);
  await page.evaluate(() => CARDS.buses(LAYERS.buses.items.find(b => b.gps))); const t = await cardText(page);
  assert.match(t, /Line 7\s+Bus of NPT, by GPS\s+To\s+Delta\s+Route\s+Alpha - Delta\s+Timetable\s+about 5 minutes late, on the 08:00 from Alpha Square\s+Next stop\s+Beta <b>Street<\/b>, about 08:10\s+Then\s+Gamma Avenue, about 08:10\s+Last stop\s+Delta Station, about 08:15\s+Speed\s+30 km\/h\s+Reported\s+[34]\d seconds ago\s+Source\s+cyprusbus\.info by Roman Iakimenok/);
  for (const place of ['.mapboxgl-ctrl-attrib', '#card']) assert.equal(await page.locator(place + ' a[href="https://cyprusbus.info"]:has-text("Roman Iakimenok")').count(), 1, 'the credit is missing in ' + place); assert.equal(await page.evaluate(() => map.getSource('buses-route').serialize().data.features.length), 1);
  assert(!/KZZ/.test(await page.evaluate(() => document.documentElement.innerHTML + LAYERS.buses.items.filter(b => b.bus).map(b => Object.entries(b).filter(([k]) => k !== 'op').join()).join())), 'a number plate got in'); assert(!/Army|RAF/.test(await page.evaluate(() => document.body.innerText + JSON.stringify(map.getSource('buses').serialize().data))), 'a military name got in');
  await page.evaluate(() => FINDS.lines.open(FINDS.lines.items().find(l => l.n === '7' && l.op.key === 'npt'))); assert.match(await cardText(page), /1 on the road now, by GPS/);
});
T('buses by GPS: Roman Iakimenok is named in the list at any hour, and with a link at the bottom while the layer is on', {files: BUSES}, async page => {
  const row = () => page.innerText(BUS_ROW), link = '#credit a[href="https://cyprusbus.info"]', GPS = 'by GPS, from cyprusbus\\.info by Roman Iakimenok'; const feed = await gpsOn(page, '2027-03-10T03:00:00+02:00');
  assert.match(await row(), RegExp(`Buses\\s+${GPS}\\s*$`), 'before the layer is on'); assert.equal(await page.locator(link).count(), 0); assert.match(await page.innerText('#credit'), /^Ships: Open Waters AIS · Data: AISHub contributors$/);
  await page.click(BUS_ROW); await page.waitForFunction(() => /None reports now/.test(LAYERS.buses.note), null, {timeout: 10000}); assert(feed.n > 0); assert.match(await row(), RegExp(`Buses\\s+${GPS}\\. None reports now\\. Ended: Pame Express 28 Feb 2027\\s+0$`), 'at three in the morning');
  assert.match(await page.innerText('#credit'), /^Ships: Open Waters AIS · Data: AISHub contributors · Buses: cyprusbus\.info by Roman Iakimenok$/); assert.equal(await page.locator(link).count(), 1);
  await page.click('.layer:has-text("Ships")'); assert.equal(await page.innerText('#credit'), 'Buses: cyprusbus.info by Roman Iakimenok'); await page.click(BUS_ROW); assert.equal(await page.isVisible('#credit'), false); await page.waitForTimeout(1300); assert.match(await row(), RegExp(`Buses\\s+${GPS}`), 'and after it is off');
  await page.click(BUS_ROW); feed.down = true; await page.waitForFunction(() => /by timetable, because no GPS positions come/.test(LAYERS.buses.note), null, {timeout: 15000});
});
T('buses by GPS: between two reports a bus goes along its route, never through houses; a wrong turn is shown where it is', {files: BUSES}, async page => {
  const feed = await gpsOn(page, WED); feed.list = [vehicle({lon: 33.3795, lat: 35.17, speed: 0})]; await page.click(BUS_ROW); await page.waitForFunction(() => LAYERS.buses.items?.some(b => b.gps), null, {timeout: 10000});
  feed.list = [vehicle({lon: 33.38, lat: 35.1705, heading: 0, last_update: '2027-03-10T08:07:36+02:00'})]; const n = feed.n; while (feed.n < n + 2) await page.waitForTimeout(200);           // round the corner at C, six seconds later
  const seen = []; for (let i = 0; i < 30; i++) { const [b] = await real(page); seen.push([b.lon, b.lat]); await page.waitForTimeout(300); if (b.lat > 35.17049) break; }
  assert(seen.length > 5 && seen.every(([x, y]) => Math.abs(y - 35.17) < 2e-6 || Math.abs(x - 33.38) < 2e-6), 'it cut the corner: ' + JSON.stringify(seen)); assert(seen.some(([, y]) => y === 35.17 || Math.abs(y - 35.17) < 2e-6) && Math.abs(seen.at(-1)[1] - 35.1705) < 2e-5, 'it did not arrive: ' + JSON.stringify(seen.at(-1)));
  feed.list = [vehicle({lon: 33.378, lat: 35.176, heading: 270, last_update: '2027-03-10T08:07:50+02:00'})]; await until(page, () => LAYERS.buses.items.find(b => b.gps).p == null); assert.equal((await real(page)).length, 1); await page.evaluate(() => CARDS.buses(LAYERS.buses.items.find(b => b.gps)));
  assert.match(await cardText(page), /not on a route of its line that we know/); assert.doesNotMatch(await cardText(page), /Next stop|undefined|NaN/);
});
T('buses by GPS: the long name of the route tells which way a bus goes; on another route of its line only a moving bus is believed', {files: BUSES}, async page => {
  const feed = await gpsOn(page, WED), at = {lon: 33.38, lat: 35.18, speed: 0, heading: 0}, road = {lon: 33.38, lat: 35.175, heading: 0}, back = {route_long_name: 'DELTA - ALPHA', trip_headsign: 'ALPHA'};
  feed.list = [vehicle({...at, vehicle_id: 'npt:1'}), vehicle({...at, ...back, vehicle_id: 'npt:2'}), vehicle({...road, ...back, vehicle_id: 'npt:3'}), vehicle({...road, ...back, vehicle_id: 'npt:4', speed: 0}), vehicle({...road, ...back, vehicle_id: 'npt:5', heading: 180}), vehicle({...road, vehicle_id: 'npt:6', trip_headsign: 'Delta Station, no'})];
  await page.click(BUS_ROW); await page.waitForFunction(() => LAYERS.buses.items?.filter(b => b.gps).length === 6, null, {timeout: 10000});
  const all = await page.evaluate(() => Object.fromEntries(LAYERS.buses.items.filter(b => b.gps).map(b => [b.id.slice(4), [b.p, b.to, b.name, LAYERS.buses.next(b, Date.now() + 60000).name ?? null]])));
  assert.deepEqual(all, {1: [0, 'Delta', 'Alpha - Delta', null], 2: [2, 'Alpha', 'Delta - Alpha', 'Alpha Square'], 3: [0, 'Alpha', 'Delta - Alpha', 'Delta Station'], 4: [null, 'Alpha', 'Delta - Alpha', null], 5: [null, 'Alpha', 'Delta - Alpha', null], 6: [0, 'Delta', 'Alpha - Delta', 'Delta Station']});
});
T('buses by GPS: old, broken or missing answers leave the timetable, and the server is not pressed', {files: BUSES}, async page => {
  const feed = await gpsOn(page, WED); feed.list = [vehicle({last_update: '2027-03-10T08:01:00+02:00'}), vehicle({vehicle_id: 'npt:2', lat: 0, lon: 0}), vehicle({vehicle_id: 'bus:3'}), vehicle({vehicle_id: 'npt:4', last_update: 'soon'}), null, vehicle({vehicle_id: 'npt:5', lat: 'x'}), 7];
  await page.click(BUS_ROW); const four = n => page.waitForFunction(n => LAYERS.buses.count === n && !/Loading/.test(LAYERS.buses.note), n, {timeout: 10000}); await four(3); while (feed.n < 2) await page.waitForTimeout(200);
  assert.deepEqual(await real(page), []); assert.match(await page.innerText(BUS_ROW), /by GPS, from cyprusbus\.info by Roman Iakimenok\. None reports now: these go by timetable\. Ended/); feed.list = '<html>'; let n = feed.n; while (feed.n < n + 1) await page.waitForTimeout(200); await page.waitForTimeout(1800); assert.equal(feed.n, n + 1, 'asked again at once after a failure');
  feed.list = [vehicle({})]; await until(page, () => LAYERS.buses.items.some(b => b.gps)); assert.equal((await real(page)).length, 1); feed.down = true;
  await page.evaluate(() => { const old = Date.now; Date.now = () => old() + 200000; }); await until(page, () => !LAYERS.buses.items.some(b => b.gps)); assert.deepEqual(await real(page), [], 'a bus that has been silent for three minutes'); await page.waitForFunction(() => /by timetable, because no GPS positions come/.test(document.querySelector('.layers').innerText), null, {timeout: 15000});
  await page.evaluate(() => { const at = Date.now() + 36e5; LAYERS.buses.now = () => at; }); feed.down = false; await page.waitForTimeout(3500); n = feed.n; await page.waitForTimeout(2500); assert.equal(feed.n, n, 'asked for the present while the map shows another hour');
  await page.click(BUS_ROW); await page.evaluate(() => { LAYERS.buses.now = () => Date.now(); }); await page.waitForTimeout(2500); assert.equal(feed.n, n, 'the layer is off and still asks');
});
T('buses by GPS: a ride goes with the real bus and ends when it falls silent', {files: BUSES}, async page => {
  await spy(page); const feed = await gpsOn(page, WED); feed.list = [vehicle({lon: 33.366}), vehicle({vehicle_id: 'npt:9', lon: 33.3662, speed: 0})]; await jump(page, {center: [33.366, 35.17], zoom: 16.5}); await page.click(BUS_ROW); await page.waitForFunction(() => LAYERS.buses.items?.filter(b => b.gps).length === 2, null, {timeout: 10000});
  await page.click('#places button:has-text("Ride along")'); await page.waitForFunction(() => window.sent['ride-3d']?.one, null, {timeout: 8000}); await page.waitForTimeout(700); const r = await ride(page); assert.match(r.text, /Line 7 to Delta[\s\S]*km\/h, next stop Beta <b>Street<\/b>\. By GPS, about a minute behind/); assert.doesNotMatch(r.text, /undefined/);
  assert.equal(await page.evaluate(() => Object.keys(sent['buses-3d']).length), 3, 'the other bus of the same line and the two by timetable'); const grey = await page.evaluate(() => Object.values(sent['buses-3d']).map(m => m.materialOverrides.paint['model-color']).sort()); assert.deepEqual(grey, ['#aab1ba', '#aab1ba', '#ff6b9d']);
  const a = await page.evaluate(() => sent['ride-3d'].one.position); feed.list = [vehicle({lon: 33.3675, last_update: '2027-03-10T08:07:42+02:00'})]; await page.waitForFunction(x => sent['ride-3d'].one.position[0] > x + 3e-4, a[0], {timeout: 15000});
  feed.down = true; await page.evaluate(() => { const old = Date.now; Date.now = () => old() + 200000; }); await page.waitForFunction(() => !document.body.classList.contains('riding'), null, {timeout: 10000}); assert.match((await ride(page)).text, /no longer reports where it is/);
});

/* ---------- how late a bus is (M11). The positions name no trip: the page finds it, and says nothing where it cannot. Made-up answers; line 7 leaves Alpha every 30 minutes here,
   and is at Beta and Gamma after 5 minutes and at Delta after 10. A place is given in metres along the line: 1824 m east to Gamma, then north. ---------- */
const TRIPS = (...npt) => { const f = JSON.parse(JSON.stringify(BUSES)); f['data/buses/npt.json'].trips = npt; return f; }, HALF_HOURLY = TRIPS([0, 0, [450, 480, 510, 540, 570]], [1, 1, [1430]], [2, 2, [600]]);
const on7 = (m, d) => vehicle(m <= 1824 ? {lon: 33.36 + m / 91188, lat: 35.17, ...d} : {lon: 33.38, lat: 35.17 + (m - 1824) / 111320, heading: 0, ...d});
const hears = async (page, feed, time, list) => {      // the clock shows `time`, and the page has asked twice since: so it has heard `list`
  await page.evaluate(t => { const from = performance.now(), base = Date.parse(t); Date.now = () => base + performance.now() - from; }, time); feed.list = list; const n = feed.n; await page.waitForFunction(() => true); for (let i = 0; i < 100 && feed.n < n + 2; i++) await page.waitForTimeout(100); await page.waitForTimeout(300);
};
const late = (page, id = 'npt:4613') => page.evaluate(id => { const L = LAYERS.buses, b = L.items.find(b => b.gps && b.id === id); return b ? L.delay(b) : 'no such bus'; }, id);
const open7 = (page, id = 'npt:4613') => page.evaluate(id => CARDS.buses(LAYERS.buses.items.find(b => b.gps && b.id === id)), id).then(() => cardText(page));
const openStop = (page, name) => page.evaluate(name => CARDS.buses(LAYERS.buses.items.find(s => s.stop && s.name.startsWith(name))), name).then(() => cardText(page));
const about = (x, s, slack = 6) => typeof x === 'number' && Math.abs(x - s) <= slack;
T('M11 review: all three plausible departures stay off the map', {files: TRIPS([0, 0, [480, 484, 488]])}, async page => {
  const feed = await gpsOn(page, WED); feed.list = [on7(456, {})]; await page.click(BUS_ROW);
  await page.waitForFunction(() => LAYERS.buses.items?.some(b => b.gps));
  assert.equal(await late(page), null);
  assert.equal(await page.evaluate(() => LAYERS.buses.items.filter(b => b.op?.key === 'npt' && !b.gps).length), 0);
});
T('M11 review: the open bus card cannot keep an expired estimate', {files: HALF_HOURLY}, async page => {
  const feed = await gpsOn(page, WED); feed.list = [on7(456, {})]; await page.click(BUS_ROW);
  await page.waitForFunction(() => LAYERS.buses.items?.some(b => b.gps));
  assert.match(await open7(page), /5 minutes late/);
  feed.down = true;
  await page.evaluate(() => { const old = Date.now; Date.now = () => old() + 151000; refresh('buses'); });
  assert.doesNotMatch(await cardText(page) || '', /by GPS|5 minutes late/);
});
T('M11 review: stop credit keeps keyboard focus on a small phone', {files: HALF_HOURLY, size: {width:320,height:568}, calm:true, touch:true}, async page => {
  const feed = await gpsOn(page, WED); feed.list = [on7(456, {})];
  await page.evaluate(() => light('night')); await page.focus('#fold'); await page.keyboard.press('Enter');
  await page.focus(BUS_ROW); await page.keyboard.press('Enter'); await page.waitForFunction(() => LAYERS.buses.items?.some(b => b.gps));
  await openStop(page, 'Gamma'); await page.focus('#card .close'); await page.keyboard.press('Tab');
  const focused = () => page.evaluate(() => document.activeElement === $('#card a'));
  assert(await focused()); assert(await page.evaluate(() => $('#card').scrollWidth <= $('#card').clientWidth));
  await hears(page, feed, WED, [on7(500, {last_update:'2027-03-10T08:08:30+02:00'})]);
  assert.match(await cardText(page), /6 minutes late/); assert(await focused(), 'credit lost keyboard focus');
});
T('how late a bus is: late, on time, early, and waiting at its first stop, on the card and as LAYERS.buses.delay', {files: HALF_HOURLY}, async page => {
  const feed = await gpsOn(page, WED); await page.click(BUS_ROW); await page.waitForFunction(settled, null, {timeout: 10000});
  await hears(page, feed, WED, [on7(456, {})]); assert(about(await late(page), 300), 'five minutes late: ' + await late(page));                      // 456 m is due at 08:02:30, the bus was there at 08:07:30
  assert.match(await open7(page), /Timetable\s+about 5 minutes late, on the 08:00 from Alpha Square\s+Next stop\s+Beta <b>Street<\/b>, about 08:10/); assert.match(await cardText(page), /worked out from its position and the timetable/);
  await hears(page, feed, '2027-03-10T08:38:00+02:00', [on7(2244, {vehicle_id: 'npt:2', last_update: '2027-03-10T08:37:30+02:00'})]); assert(about(await late(page, 'npt:2'), 0), 'on time: ' + await late(page, 'npt:2'));
  assert.match(await open7(page, 'npt:2'), /Timetable\s+on time, on the 08:30 from Alpha Square\s+Next stop\s+Delta Station, about 08:40/); assert.equal(await late(page), 'no such bus', 'the bus of half an hour ago');
  await hears(page, feed, '2027-03-10T09:03:20+02:00', [on7(1000, {vehicle_id: 'npt:3', last_update: '2027-03-10T09:03:00+02:00'})]); assert(about(await late(page, 'npt:3'), -126), 'two minutes early: ' + await late(page, 'npt:3'));
  assert.match(await open7(page, 'npt:3'), /Timetable\s+about 2 minutes early, on the 09:00 from Alpha Square\s+Next stop\s+Gamma Avenue, about 09:03/);
  await hears(page, feed, '2027-03-10T09:25:00+02:00', [on7(0, {vehicle_id: 'npt:4', speed: 0, last_update: '2027-03-10T09:24:40+02:00'})]); assert.equal(await late(page, 'npt:4'), 0, 'a bus that waits at its first stop before its time is not early');
  assert.match(await open7(page, 'npt:4'), /Timetable\s+on time: it waits at Alpha Square and leaves at 09:30\s+Next stop\s+Beta <b>Street<\/b>, about 09:35/);
  assert.match(await openStop(page, 'Alpha'), /Bus stop 101\. Next departures\s+09:30\s+Line 7 to Delta · NPT · by GPS, the bus is at its first stop\s+10:00\s+Line N1|Bus stop 101\. Next departures\s+09:30\s+Line 7 to Delta · NPT · by GPS, the bus is at its first stop\s+tomorrow 07:30\s+Line 7 to Delta · NPT · by timetable/);
  assert.equal(await page.evaluate(() => LAYERS.buses.delay({op: LAYERS.buses.items.find(b => b.gps).op, t: 0, start: Date.parse('2027-03-10T09:30:00+02:00') / 1000})), 0, 'asked by the trip, as the planning of journeys will');
  assert.equal(await page.evaluate(() => [LAYERS.buses.delay(null), LAYERS.buses.delay({}), LAYERS.buses.delay(LAYERS.buses.items.find(s => s.stop))].join()), ',,', 'null for anything that is not a bus');
});
T('how late a bus is: the delay is steadied over the last three reports', {files: HALF_HOURLY}, async page => {
  const feed = await gpsOn(page, WED), next = (m, time) => hears(page, feed, WED, [on7(m, {last_update: `2027-03-10T${time}+02:00`})]); await page.click(BUS_ROW); await page.waitForFunction(settled, null, {timeout: 10000});
  await next(456, '08:07:30'); assert(about(await late(page), 300)); await next(480, '08:07:50'); assert(about(await late(page), 312), 'of two reports the later one: ' + await late(page));
  await next(1100, '08:08:10'); assert(about(await late(page), 300), 'one report that leaps ahead (178 s) must not move it: ' + await late(page));
  await next(1200, '08:08:30'); assert(about(await late(page), 191), 'two reports agree, so it follows: ' + await late(page));
});
T('how late a bus is: a bus that stands on the way is not taken for each trip that comes by in the timetable', {files: HALF_HOURLY}, async page => {
  const feed = await gpsOn(page, '2027-03-10T08:20:00+02:00'), stands = async (now, seen) => { await hears(page, feed, `2027-03-10T${now}+02:00`, [on7(800, {speed: 0, last_update: `2027-03-10T${seen}+02:00`})]); return late(page); };
  await page.click(BUS_ROW); await page.waitForFunction(settled, null, {timeout: 10000});
  assert.equal(await stands('08:20:00', '08:19:40'), null, '800 m on: 15 minutes late on the 08:00 or 14 early on the 08:30');
  for (const [now, seen] of [['08:22:30', '08:22:10'], ['08:25:00', '08:24:40'], ['08:27:30', '08:27:10'], ['08:30:00', '08:29:40']]) assert.equal(await stands(now, seen), null, 'at ' + now);
  assert.equal(await stands('08:31:00', '08:30:40'), null, 'only 4 minutes early on the 08:30 now, but it has not moved for 11 minutes'); assert.equal(await page.evaluate(() => LAYERS.buses.items.find(b => b.gps).doubt), 'parked');
  assert.equal(await page.evaluate(() => LAYERS.buses.items.filter(b => b.bus && !b.gps && b.op.key === 'npt').length), 0, 'it may still be the 08:30: that trip is not drawn a second time');
});
T('how late a bus is: the card of a stop gives the expected time by GPS, keeps a late bus, and drops one that has passed', {files: HALF_HOURLY}, async page => {
  const feed = await gpsOn(page, WED); await page.click(BUS_ROW); await page.waitForFunction(settled, null, {timeout: 10000}); await hears(page, feed, WED, [on7(456, {})]);
  let t = await openStop(page, 'Gamma'); assert.match(t, /Gamma Avenue\s+Bus stop 103\. Next departures\s+08:10\s+Line 7 to Delta · NPT · by GPS, about 5 minutes late\s+08:35\s+Line 7 to Delta · NPT · by timetable\s+09:05/, 'due 08:05, it is 08:08, and the bus is still on its way');
  assert.match(t, /Source\s+Timetables of NPT, Pame Express\. National Access Point, CC BY 4\.0\. Positions of the buses: cyprusbus\.info by Roman Iakimenok/); assert.match(t, /By GPS: when the bus should be here/); assert.equal(await page.locator('#card a[href="https://cyprusbus.info"]').count(), 1);
  t = await openStop(page, 'Alpha'); assert.match(t, /Bus stop 101\. Next departures by timetable\s+08:30\s+Line 7 to Delta · NPT\s+09:00/, 'the bus has left this stop: the card is as without GPS'); assert.doesNotMatch(t, /by GPS|Iakimenok/);
  // early: the bus passed Beta before its time. Beta no longer lists it, Gamma expects it now
  await hears(page, feed, '2027-03-10T09:03:20+02:00', [on7(1000, {vehicle_id: 'npt:3', last_update: '2027-03-10T09:03:00+02:00'})]);
  t = await openStop(page, 'Beta'); assert.doesNotMatch(t, /09:05|by GPS/, 'the bus has passed, though 09:05 has not come'); assert.match(t, /Next departures by timetable\s+09:35\s+Line 7 to Delta · NPT/);
  t = await openStop(page, 'Gamma'); assert.match(t, /Next departures\s+09:03\s+Line 7 to Delta · NPT · by GPS, about 2 minutes early\s+09:35\s+Line 7 to Delta · NPT · by timetable/);
  // the open card follows the bus: two more reports, now it is past Gamma too
  const head = await page.evaluate(() => { document.querySelector('#card .close').focus(); return 1; });
  await hears(page, feed, '2027-03-10T09:03:50+02:00', [on7(1900, {vehicle_id: 'npt:3', last_update: '2027-03-10T09:03:40+02:00'})]); await until(page, () => !/by GPS/.test(document.querySelector('#card').innerText));
  t = await cardText(page); assert.match(t, /Gamma Avenue\s+Bus stop 103\. Next departures by timetable\s+09:35/, 'the open card did not follow the bus'); assert.equal(await page.evaluate(() => document.activeElement === document.querySelector('#card .close')), true, 'the focus was lost when the card was written again');
});
T('how late a bus is: two buses close together, a bus that could be on two trips, and a bus nobody planned get no answer', {files: TRIPS([0, 0, [480, 484, 510]], [1, 1, [1430]], [2, 2, [600]])}, async page => {
  const feed = await gpsOn(page, WED); await page.click(BUS_ROW); await page.waitForFunction(settled, null, {timeout: 10000}); const none = /cannot tell for sure which trip of the timetable this is, so it does not say how late the bus is/;
  await hears(page, feed, WED, [on7(456, {})]); assert.equal(await late(page), null, 'one minute late on the 08:04 or five on the 08:00: say nothing'); let t = await open7(page); assert.match(t, none); assert.doesNotMatch(t, /Timetable|about \d|on time|undefined|NaN/); assert.match(t, /Next stop\s+Beta <b>Street<\/b>\s+Then/);
  assert.deepEqual(await page.evaluate(() => LAYERS.buses.items.filter(b => b.bus && !b.gps && b.op.key === 'npt').length), 0, 'either trip may be this bus: neither is drawn a second time by timetable');
  assert.match(await openStop(page, 'Gamma'), /Next departures by timetable\s+08:09\s+Line 7 to Delta · NPT\s+08:35/, 'a stop says nothing by GPS about a bus that is not sure');
  // 08:38: one trip (08:30) and two buses 44 metres apart. One of them was not planned, and nobody can say which
  await hears(page, feed, '2027-03-10T08:38:00+02:00', [on7(2244, {vehicle_id: 'npt:a', last_update: '2027-03-10T08:37:30+02:00'}), on7(2200, {vehicle_id: 'npt:b', last_update: '2027-03-10T08:37:30+02:00'})]);
  assert.deepEqual([await late(page, 'npt:a'), await late(page, 'npt:b')], [null, null]); assert.match(await open7(page, 'npt:a'), none);
  assert.equal(await page.evaluate(() => LAYERS.buses.items.filter(b => b.bus && !b.gps && b.op.key === 'npt').length), 0, 'the 08:30 is on the map twice by GPS already');
  // noon: no trip of line 7 for hours
  await hears(page, feed, '2027-03-10T12:00:00+02:00', [on7(456, {vehicle_id: 'npt:c', last_update: '2027-03-10T11:59:40+02:00'})]); assert.equal(await late(page, 'npt:c'), null); t = await open7(page, 'npt:c'); assert.match(t, none); assert.match(t, /Line 7\s+Bus of NPT, by GPS\s+To\s+Delta/);
});
T('how late a bus is: a trip that no reporting bus explains is drawn paler by timetable on a line with reporting buses, and never the same trip twice', {files: TRIPS([0, 0, [450, 480, 510]], [1, 1, [1430]], [2, 0, [485]])}, async page => {
  const feed = await gpsOn(page, WED), table = () => page.evaluate(() => LAYERS.buses.items.filter(b => b.bus && !b.gps).map(b => [b.op.key, b.op.routes[b.op.patterns[b.op.times[b.t][0]][0]][1], !!b.pale]));
  await clock(page, WED); await page.click(BUS_ROW); await page.waitForFunction(() => LAYERS.buses.count === 4 && !/Loading/.test(LAYERS.buses.note || 'Loading'), null, {timeout: 10000}).catch(() => {});
  await page.evaluate(() => { LAYERS.buses.now = () => Date.now(); }); await hears(page, feed, WED, []);
  assert.deepEqual(await table(), [['npt', 'Alpha - Delta', false], ['npt', 'Delta - Alpha', false], ['intercity', 'Beta - Delta', false], ['intercity', 'Beta - Delta', false]], 'at 08:08 without positions: the 08:00 to Delta, the 08:05 to Alpha, and two of line 20');
  await hears(page, feed, WED, [on7(456, {})]); assert(about(await late(page), 300));
  assert.deepEqual(await table(), [['npt', 'Delta - Alpha', true], ['intercity', 'Beta - Delta', true], ['intercity', 'Beta - Delta', true]], 'the 08:00 to Delta is the bus that reports; the 08:05 to Alpha has no bus that reports, and is paler');
  assert.match(await page.innerText(BUS_ROW), /by GPS, from cyprusbus\.info by Roman Iakimenok\. Paler: by timetable/); assert.deepEqual(await page.evaluate(() => map.getSource('buses').serialize().data.features.map(f => f.properties.o).sort()), [.4, .4, .4, 1]);
  await page.evaluate(() => CARDS.buses(LAYERS.buses.items.find(b => b.bus && !b.gps && b.op.key === 'npt'))); assert.match(await cardText(page), /Line 7\s+Bus of NPT, by timetable\s+To\s+Alpha[\s\S]*none of the buses of this line that report their position by GPS can be told to be this trip/);
  // a bus of the line that is not on any of its roads could be either trip: then nothing of that route is drawn by timetable, as before
  await hears(page, feed, WED, [on7(456, {}), vehicle({vehicle_id: 'npt:lost', lat: 35.19, lon: 33.39, route_long_name: 'DELTA - ALPHA', trip_headsign: 'ALPHA'})]);
  assert.deepEqual((await table()).map(x => x[0]), ['intercity', 'intercity']);
});
T('how late a bus is: after midnight a bus is on a trip of the day before', {files: BUSES}, async page => {
  const feed = await gpsOn(page, '2027-03-07T00:10:00+02:00'); await page.click(BUS_ROW); await page.waitForFunction(settled, null, {timeout: 10000});      // Sunday. Line N1 left Alpha on Saturday at 23:50 and is at Gamma, 1824 m on, at 00:10
  await hears(page, feed, '2027-03-07T00:10:00+02:00', [on7(1500, {last_update: '2027-03-07T00:09:30+02:00', route_short_name: 'N1', route_long_name: 'Night line', trip_headsign: ''})]);
  assert(about(await late(page), 183), 'three minutes late on the 23:50: ' + await late(page)); const t = await open7(page);
  assert.match(t, /Line N1\s+Bus of NPT, by GPS\s+To\s+Delta Station\s+Route\s+Night line\s+Timetable\s+about 3 minutes late, on the 23:50 from Alpha Square\s+Next stop\s+Gamma Avenue, about 00:13\s+Then\s+Delta Station, about 00:23/);
  assert.match(await openStop(page, 'Gamma'), /Next departures\s+00:13\s+Line N1 to Delta Station · NPT · by GPS, about 3 minutes late/); assert.equal(await page.evaluate(() => LAYERS.buses.items.filter(b => b.bus && !b.gps && b.op.key === 'npt').length), 0);
});
T('how late a bus is: when the positions stop coming, everything is by timetable again within three minutes', {files: HALF_HOURLY}, async page => {
  const feed = await gpsOn(page, '2027-03-10T08:04:00+02:00'); await page.click(BUS_ROW); await page.waitForFunction(settled, null, {timeout: 10000});
  await hears(page, feed, '2027-03-10T08:04:00+02:00', [on7(300, {last_update: '2027-03-10T08:03:40+02:00'})]); assert(about(await late(page), 121)); const before = await page.evaluate(() => { window.old = LAYERS.buses.items.find(b => b.gps); return LAYERS.buses.items.filter(b => b.bus && !b.gps && b.op.key === 'npt').length; }); assert.equal(before, 0);
  assert.match(await openStop(page, 'Gamma'), /Next departures\s+08:07\s+Line 7 to Delta · NPT · by GPS, about 2 minutes late\s+08:35/);
  feed.down = true; await page.waitForTimeout(1500); assert(about(await late(page), 121), 'one failed answer is not the end: the bus is still there');
  await page.evaluate(() => { const old = Date.now; Date.now = () => old() + 170000; }); await until(page, () => !LAYERS.buses.items.some(b => b.gps));      // 08:06:50: the bus has been silent for 3 minutes and 10 seconds
  assert.equal(await page.evaluate(() => LAYERS.buses.delay(window.old)), null, 'a bus that is gone still has a delay'); assert.equal(await page.evaluate(() => LAYERS.buses.delay({op: window.old.op, t: 0, start: Date.parse('2027-03-10T08:00:00+02:00') / 1000})), null);
  assert.deepEqual(await page.evaluate(() => LAYERS.buses.items.filter(b => b.bus && !b.gps && b.op.key === 'npt').map(b => [b.t, !!b.pale])), [[0, false]], 'the 08:00 is back where the timetable puts it');
  await until(page, () => /Next departures by timetable/.test(document.querySelector('#card').innerText)); const t = await cardText(page); assert.match(t, /Gamma Avenue\s+Bus stop 103\. Next departures by timetable\s+08:35\s+Line 7 to Delta · NPT\s+09:05/, 'the open card of the stop still says by GPS'); assert.doesNotMatch(t, /by GPS|Iakimenok/);
  await page.waitForFunction(() => /by timetable, because no GPS positions come/.test(LAYERS.buses.note), null, {timeout: 15000});
});

/* ---------- vehicles in 3D and the ride along (3d/ride.js) ---------- */
const moving = (page, t) => page.evaluate(t => { const from = Date.now(); LAYERS.buses.now = () => Date.parse(t) + Date.now() - from; }, t), ride = page => page.evaluate(() => ({on: document.body.classList.contains('riding'), text: document.querySelector('#ride').hidden ? '' : document.querySelector('#ride').innerText, places: getComputedStyle(document.querySelector('#places')).display}));
T('ride along with a bus: the camera goes with it, turns through three views, and a key lets go', {files: BUSES}, async page => {
  await spy(page); await clock(page, '2027-03-10T08:01:10+02:00'); await jump(page, {center: B, zoom: 16.5}); await page.click(BUS_ROW); await page.waitForFunction(() => LAYERS.buses.count > 0 && !/Loading/.test(LAYERS.buses.note), null, {timeout: 15000}); await moving(page, '2027-03-10T08:01:10+02:00');       // line 20 starts at 08:03
  await until(page, () => Object.keys(window.sent['buses-3d'] || {}).length); const free = await page.evaluate(() => Object.values(sent['buses-3d'])); assert(free.length >= 1 && free.every(m => /models\/bus\.glb$/.test(m.uri) && m.materialOverrides.paint['model-color']), 'buses are models close up');
  await page.click('#places button:has-text("Ride along")'); await page.waitForFunction(() => document.body.classList.contains('riding'), null, {timeout: 8000}); await page.waitForTimeout(1500);
  const a = await page.evaluate(() => sent['ride-3d'].one.position), r = await ride(page); assert(r.on && r.places === 'none'); assert.match(r.text, /Line 7 to Delta[\s\S]*km\/h, next stop [\s\S]*By timetable, not GPS/); assert.match(await cardText(page), /Line 7/);
  await until(page, a => sent['ride-3d'].one.position[0] > a[0] + 1e-5, a); await page.waitForTimeout(600);       // it moves with every picture, and a busy computer may take seconds over one
  const b = await page.evaluate(() => [sent['ride-3d'].one.position, map.getCenter().toArray(), map.getPitch(), map.getBearing()]); assert(b[0][0] > a[0] + 1e-5, 'the bus stands still'); assert(Math.hypot(b[0][0] - b[1][0], b[0][1] - b[1][1]) < 4e-4, 'the camera is elsewhere'); assert.equal(Math.round(b[2]), 70); assert.equal(Math.round(b[3]), 90, 'line 7 goes east here');
  const tilt = async n => { await until(page, n => Math.round(map.getPitch()) === n, n); return page.evaluate(() => Math.round(map.getPitch())); };       // the camera turns with the next picture, and a busy computer takes its time over one
  await page.click('#ride button:has-text("View")'); assert.equal(await tilt(80), 80); await page.keyboard.press('v'); assert.equal(await tilt(20), 20);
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
  await spy(page); await page.evaluate(() => CARDS.ships(LAYERS.ships.items.find(v => v.name === 'BIG CARGO'))); await page.click('#card .ride'); await page.waitForFunction(() => window.sent['ride-3d']?.one, null, {timeout: 8000}); await page.waitForTimeout(800); const a = await page.evaluate(() => [sentAt['ride-3d'], sent['ride-3d'].one]);
  await page.waitForTimeout(2000); await until(page, t => sentAt['ride-3d'] > t + 2000, a[0]); const b = await page.evaluate(() => [sentAt['ride-3d'], sent['ride-3d'].one]);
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
  await page.waitForFunction(o => LAYERS.buses.items !== o, old, {timeout: 15000}); await page.click('#card .ride');                                  // the card holds a bus of a second ago, the page has made new ones since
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

/* ---------- smooth on a laptop and on a phone (3d/speed.js) ---------- */
const AUTO = {quality: 'automatic'}, slow = (page, n, ms = 50) => page.evaluate(([n, ms]) => { for (let i = 0; i < n; i++) SPEED.count(ms); return SPEED.level; }, [n, ms]);
const down = page => page.evaluate(() => { const from = SPEED.level; for (let i = 0; i < 400 && SPEED.level === from; i++) SPEED.count(50); return SPEED.level; });      // slow pictures until something goes
const turned = (page, ms) => page.evaluate(ms => new Promise(r => { map.once('moveend', r); map.easeTo({bearing: map.getBearing() + 60, duration: ms, easing: t => t, essential: true}); }), ms);
T('M10 review: two full seconds of slow movement are enough', AUTO, async page => {
  await page.click('#quality button:has-text("Automatic")');
  assert.equal(await slow(page, 39), 0);
  assert.equal(await slow(page, 1), 1);
});
T('M10 review: a fast visit forgets one saved step each time', {...AUTO, before: "localStorage.setItem('quality-step', '5')"}, async page => {
  assert.equal(await page.evaluate(() => SPEED.level), 4);
  await page.reload();
  await page.waitForFunction(() => ready && map.getLayer('houses'));
  assert.equal(await page.evaluate(() => SPEED.level), 3);
});
T('M10 review: finished house blobs are released without an idle map', {}, async page => {
  await jump(page, {zoom: 16, center: [33.36, 35.17]});
  await page.evaluate(async () => {
    const fire = map.fire.bind(map);
    map.fire = (e, ...args) => (e.type || e) === 'idle' ? map : fire(e, ...args);
    const loaded = map.isSourceLoaded.bind(map);
    map.isSourceLoaded = id => ['streets', 'ground'].includes(id) || loaded(id);
    for (let i = 0; i < 4; i++) {
      clearTimeout(HOUSES.due);
      HOUSES.made = '';
      await new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(Error('houses never loaded')), 15000);
        const done = e => { if (e.sourceId === 'houses' && loaded('houses')) { clearTimeout(timer); map.off('sourcedata', done); resolve(); } };
        map.on('sourcedata', done); housesInPieces();
      });
    }
  });
  assert.equal(await page.evaluate(() => HOUSES.urls.length), 1);
});
T('M10 review: late worker failure cannot send a half-packed house collection', {}, async page => {
  await jump(page, {zoom: 16, center: [33.36, 35.17]});
  const first = await page.evaluate(async () => {
    clearTimeout(HOUSES.due);
    const house = {properties: {height: 6}, geometry: {type: 'Polygon', coordinates: [[[33.36,35.17],[33.361,35.17],[33.361,35.171],[33.36,35.17]]]}};
    const found = Array.from({length: 160}, (_, id) => ({...house, id}));
    map.querySourceFeatures = id => id === 'streets' ? found : [];
    map.isSourceLoaded = () => true;
    HOUSES.piece = 0; HOUSES.made = '';
    return new Promise(resolve => {
      map.getSource('houses').setData = d => resolve(d.features?.length);
      housesInPieces();
      setTimeout(() => map.fire('error', {sourceId: 'houses', error: Error('previous blob failed')}));
      setTimeout(() => resolve(-1), 5000);
    });
  });
  assert.equal(first, 320);
});
T('speed: pictures are counted while the map moves, and nothing runs while it stands still', AUTO, async page => {
  await page.evaluate(() => { window.counted = 0; const count = SPEED.count; SPEED.count = ms => { counted++; count(ms); }; });
  await page.waitForFunction(() => !SPEED.watching, null, {timeout: 5000}); const before = await page.evaluate(() => counted);
  await page.evaluate(() => new Promise(r => { let n = 0; const again = () => { map.triggerRepaint(); if (++n < 20) requestAnimationFrame(again); else r(); }; again(); }));      // the map draws, but nothing moves
  assert.deepEqual(await page.evaluate(() => [counted, SPEED.watching]), [before, false], 'counted on a still map');
  for (let i = 0; i < 20 && await page.evaluate(n => counted - n < 14, before); i++) await turned(page, 1500);      // the test browser draws 60 pictures a second, or 2 when another test runs beside it
  const a = await page.evaluate(() => [counted, SPEED.frame]); assert(a[0] - before >= 14, 'only ' + (a[0] - before) + ' pictures counted while turning'); assert(a[1] > 0 && a[1] < 2000, 'a typical picture of ' + a[1] + ' ms');
  assert.match(await page.innerText('#quality small'), /Measured while the map moved: \d+ ms for a picture, \d+ a second/);
  await page.waitForFunction(() => !SPEED.watching, null, {timeout: 15000}); const still = await page.evaluate(() => counted); await page.waitForTimeout(400); assert.equal(await page.evaluate(() => counted), still, 'counted after the map had stopped');
  await page.evaluate(() => new Promise(r => { map.once('moveend', r); map.flyTo({zoom: map.getZoom() + 1.5, duration: 2500, essential: true}); })); await page.waitForFunction(() => !SPEED.watching, null, {timeout: 15000});
  assert(await page.evaluate(() => counted) <= still + 2, 'pictures of a flight were counted: then new tiles come in, and that is slow on any computer');
  await page.evaluate(() => new Promise(r => { let n = 0; const again = () => { SPEED.moved(); if (++n < 20) requestAnimationFrame(again); else r(); }; again(); }));              // a feature that moves things on a still map
  assert(await page.evaluate(() => counted) > still + 10, 'a feature said that something moved, and nothing was counted');
});
T('speed: slow pictures take one thing away at a time, the cheapest first, and nothing comes back', {...AUTO, ratio: 2}, async page => {
  const state = () => page.evaluate(() => ({level: SPEED.level, shadows: map.getPaintProperty('houses', 'building-cast-shadows'), most: HOUSES.most, landmarks: map.getConfigProperty('basemap', 'show3dLandmarks'), wide: map.getCanvas().width / innerWidth, note: LAYERS.models.note, kept: localStorage.getItem('quality-step')}));
  assert.deepEqual(await state(), {level: 0, shadows: true, most: 6000, landmarks: true, wide: 2, note: 'our own models, simplified', kept: null});
  await page.locator('#quality button', {hasText: 'Automatic'}).click();      // forgets the pictures of the test browser itself, which say nothing
  await page.evaluate(() => { for (let i = 0; i < 300; i++) SPEED.count(i % 60 ? 16 : 1500); }); assert.equal((await state()).level, 0, 'a long stop now and then is not a slow map');
  assert.equal(await slow(page, 30, 50), 0, 'one and a half seconds are not two'); assert.equal(await down(page), 1); let s = await state(); assert.deepEqual([s.shadows, s.most, s.kept], [false, 6000, '1']);
  assert.equal(await slow(page, 20 + 39, 50), 1, 'the second after a change is not counted, and then it takes two seconds again'); assert.equal(await slow(page, 6, 50), 2); s = await state(); assert.deepEqual([s.most, s.landmarks, s.wide], [2400, true, 2]);
  assert.equal(await down(page), 3); assert.equal((await state()).landmarks, true, 'the map stands still: Mapbox\u2019s landmarks stay');
  const moving = await page.evaluate(() => new Promise(r => { const shown = () => map.getConfigProperty('basemap', 'show3dLandmarks'); let on; map.once('moveend', () => r([on, shown()])); map.easeTo({bearing: 40, duration: 600, essential: true}); on = shown(); }));
  assert.deepEqual(moving, [false, false], 'Mapbox\u2019s landmarks are drawn while the map moves, or they came back at once, between two strokes');
  await page.waitForFunction(() => map.getConfigProperty('basemap', 'show3dLandmarks') === true, null, {timeout: 60000}).catch(() => assert.fail('Mapbox\u2019s landmarks never came back after the map had stopped'));
  await page.evaluate(() => look('satellite')); await page.waitForFunction(() => ready && map.getLayer('houses'), null, {timeout: 60000}).catch(() => assert.fail('the satellite look never came')); s = await state(); assert.deepEqual([s.shadows, s.most], [false, 2400], 'a new look brought the shadows back');
  assert.equal(await down(page), 4); s = await state(); assert.equal(s.wide, 1.5, 'the picture has as many pixels as before'); assert.equal(await page.evaluate(() => map.getCanvas().clientWidth), 1280);
  assert.equal(await down(page), 5); s = await state(); assert.deepEqual([s.note, s.kept], ['left out, to keep the map smooth', '5']); assert.match(await page.innerText('.layer:has-text("Landmarks in 3D")'), /left out, to keep the map smooth/);
  assert.match(await page.innerText('#quality small'), /Left out: the shadows of the houses, the farther houses, Mapbox\u2019s landmarks while the map moves, some sharpness, our own landmark models\./);
  assert.equal(await slow(page, 200, 50), 5); assert.equal(await slow(page, 600, 8), 5, 'fast pictures put something back'); assert((await page.evaluate(() => SPEED.frame)) < 10); assert.equal(await page.evaluate(() => SPEED.share), .25);
  await page.reload(); await page.waitForFunction(() => ready && map.getLayer('houses') && map.isStyleLoaded(), null, {timeout: 30000}); await page.waitForTimeout(500);
  s = await state(); assert.deepEqual([s.level, s.shadows, s.most, s.wide], [4, false, 2400, 1.5], 'the next visit starts one step better than the last one ended, not with everything');
});
T('speed: our own landmark models go last, and Mapbox\u2019s plain buildings come back in their place', AUTO, async page => {
  await spy(page);
  const found = [{id: 71, properties: {height: 20, extrude: 'true'}, geometry: {type: 'Polygon', coordinates: [[[33.3644, 35.1764], [33.3647, 35.1764], [33.3647, 35.1766], [33.3644, 35.1766], [33.3644, 35.1764]]]}}];
  await page.evaluate(found => { map.querySourceFeatures = (id) => id === 'streets' ? found : []; map.isSourceLoaded = () => true; }, found);
  await jump(page, {center: PLACE.selimiye, zoom: 16.5}); await until(page, () => JSON.stringify(HOUSES.filter || '').includes('71') && Object.keys(window.sent?.models || {}).includes('selimiye'));       // the plain building goes when the model stands, not before
  assert(await page.evaluate(() => Object.keys(sent.models).includes('selimiye') && JSON.stringify(HOUSES.filter).includes('71')), 'the model stands, and the building under it is left out');
  for (let i = 0; i < 4; i++) await down(page); assert.equal(await page.evaluate(() => SPEED.level), 4); assert(await page.evaluate(() => Object.keys(sent.models).includes('selimiye')), 'our own landmark went before the last step');
  assert.equal(await down(page), 5); await until(page, () => !Object.keys(sent.models).length && !JSON.stringify(HOUSES.filter).includes('71'));
  assert.deepEqual(await page.evaluate(() => [Object.keys(sent.models).length, JSON.stringify(HOUSES.filter).includes('71'), JSON.stringify(map.getFilter('blocks')).includes('71')]), [0, false, false]);
  await page.evaluate(() => CARDS.models(LAYERS.models.items.find(m => m.id === 'selimiye'))); assert.match(await cardText(page) || '', /Selimiye/);
  await page.locator('#quality button', {hasText: 'High'}).click(); await until(page, () => Object.keys(sent.models).includes('selimiye') && JSON.stringify(HOUSES.filter || '').includes('71'));
  assert(await page.evaluate(() => Object.keys(sent.models).includes('selimiye') && JSON.stringify(HOUSES.filter).includes('71') && LAYERS.models.note === 'our own models, simplified'), '"High" brings the model back');
});
T('speed: the setting is obeyed, remembered, and works with the keyboard', AUTO, async page => {
  const pressed = () => page.evaluate(() => [...document.querySelectorAll('#quality button')].map(b => b.ariaPressed).join()), kept = () => page.evaluate(() => [localStorage.getItem('quality'), localStorage.getItem('quality-step')]);
  assert.equal(await pressed(), 'true,false,false'); assert.equal(await page.evaluate(() => document.querySelector('#quality [role=group]').getAttribute('aria-label')), 'Quality');
  assert(await page.evaluate(() => [...document.querySelectorAll('#quality button')].every(b => b.getBoundingClientRect().height >= 34 && b.scrollWidth <= b.clientWidth)), 'a button is too low, or its word does not fit');
  await slow(page, 60, 50); assert.equal(await page.evaluate(() => SPEED.level), 1);
  await page.locator('#quality button', {hasText: 'High'}).focus(); await page.keyboard.press('Enter'); assert.equal(await pressed(), 'false,true,false'); assert.equal(await page.evaluate(() => document.activeElement.textContent), 'High');
  assert.equal(await slow(page, 400, 80), 0, '"High" gave something up'); assert.deepEqual(await kept(), ['high', null]); assert.equal(await page.evaluate(() => map.getPaintProperty('houses', 'building-cast-shadows')), true);
  await page.locator('#quality button', {hasText: 'Low'}).click(); assert.equal(await pressed(), 'false,false,true');
  assert.deepEqual(await page.evaluate(() => [SPEED.level, map.getPaintProperty('houses', 'building-cast-shadows'), HOUSES.most, map.getCanvas().width / innerWidth, LAYERS.models.note]), [4, false, 2400, .75, 'our own models, simplified']);
  assert.equal(await slow(page, 400, 80), 4, '"Low" went further than it says'); assert.deepEqual(await kept(), ['low', null]);
  await page.reload(); await page.waitForFunction(() => ready && map.getLayer('houses') && map.isStyleLoaded(), null, {timeout: 30000}); await page.waitForTimeout(500);
  assert.equal(await pressed(), 'false,false,true'); assert.deepEqual(await page.evaluate(() => [SPEED.level, map.getPaintProperty('houses', 'building-cast-shadows'), HOUSES.most, map.getCanvas().width / innerWidth, map.getCanvas().getContext('webgl2').getContextAttributes().antialias]), [4, false, 2400, .75, false]);
  await page.locator('#quality button', {hasText: 'Automatic'}).click(); assert.equal(await pressed(), 'true,false,false'); assert.deepEqual(await kept(), [null, null]);
  assert.deepEqual(await page.evaluate(() => [SPEED.level, map.getPaintProperty('houses', 'building-cast-shadows'), HOUSES.most, map.getCanvas().width / innerWidth]), [0, true, 6000, 1], '"Automatic" starts again with everything');
  assert.match(await page.innerText('#quality small'), /Everything is drawn\./);
});
T('speed: the setting works where the browser keeps nothing', {...AUTO, token: null, edit: h => h.replace("const MAPBOX_TOKEN = '';", "const MAPBOX_TOKEN = 'pk.a.b';"), before: "Object.defineProperty(window, 'localStorage', {get() { throw new Error('blocked'); }});"}, async page => {
  await page.waitForFunction(() => ready && map.getLayer('houses'), null, {timeout: 30000}); await page.locator('#quality button', {hasText: 'Low'}).click();
  assert.deepEqual(await page.evaluate(() => [SPEED.quality, SPEED.level, map.getPaintProperty('houses', 'building-cast-shadows')]), ['low', 4, false]); assert.equal(await slow(page, 60, 50), 4);
});
T('speed: on a phone the setting is under "Layers", fits, and the map is made to spare memory', {...AUTO, size: {width: 320, height: 640}, touch: true, ratio: 3}, async page => {
  assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('#quality')).display), 'none'); await page.tap('#fold');
  const fit = await page.evaluate(() => { const q = document.querySelector('#quality').getBoundingClientRect(), s = document.querySelector('#side'); return [q.left >= 0, q.right <= innerWidth, s.scrollHeight <= s.clientHeight || getComputedStyle(s).overflowY === 'auto', [...document.querySelectorAll('#quality button')].every(b => b.getBoundingClientRect().height >= 34 && b.scrollWidth <= b.clientWidth)]; });
  assert.deepEqual(fit, [true, true, true, true]); await page.tap('#quality button:has-text("Low")'); assert.equal(await page.evaluate(() => SPEED.level), 4);
  assert.deepEqual(await page.evaluate(() => [HOUSES.most, map.getCanvas().width / innerWidth, map.getCanvas().getContext('webgl2').getContextAttributes().antialias, SMALL, map._maxTileCacheSize]), [1000, 1.5, false, true, 8]);
});
T('speed: real slow pictures step down by themselves, and a ride along goes on through every step', {...AUTO, files: BUSES}, async page => {
  await moving(page, '2027-03-10T03:00:00+02:00'); await page.click('#places button:has-text("Ride along")'); await page.waitForFunction(() => document.body.classList.contains('riding'), null, {timeout: 20000});
  await page.evaluate(() => map.on('render', () => { const t = performance.now(); while (performance.now() - t < 55); }));      // every picture takes 55 ms and more
  await page.waitForFunction(() => SPEED.level >= 1, null, {timeout: 20000}); assert((await page.evaluate(() => SPEED.frame)) > 40); assert.equal((await ride(page)).on, true);
  const steps = []; while (await page.evaluate(() => SPEED.level) < 5) { await down(page); steps.push(await page.evaluate(() => [SPEED.level, map.getConfigProperty('basemap', 'show3dLandmarks')])); }
  assert.deepEqual(steps.filter(([level, on]) => level >= 3 && on), [], 'a step during a ride showed Mapbox\u2019s landmarks again until the next picture'); await page.waitForTimeout(1500);
  const r = await ride(page); assert.equal(r.on, true, 'the ride ended when the page gave something up'); assert.match(r.text, /BIG CARGO/);
  assert.equal(await page.evaluate(() => map.getConfigProperty('basemap', 'show3dLandmarks')), false, 'during a ride the map never stands still');
});
T('speed: when the graphics memory runs out, automatic goes to low at once and says so', AUTO, async page => {
  await page.evaluate(() => map.fire('webglcontextlost')); assert.deepEqual(await page.evaluate(() => [SPEED.level, SPEED.lost, SPEED.quality]), [4, 1, 'automatic']); assert.match(await page.innerText('#quality small'), /The graphics memory ran out once\./);
  await page.locator('#quality button', {hasText: 'High'}).click(); await page.evaluate(() => map.fire('webglcontextlost')); assert.deepEqual(await page.evaluate(() => [SPEED.level, SPEED.lost]), [0, 2]);
});
T('houses in pieces: the same houses as all at once, the page is free in between, and Mapbox reads them as text', {}, async (page, log) => {
  await jump(page, {center: [33.36, 35.17], zoom: 16, pitch: 0, bearing: 0});
  const r = await page.evaluate(async () => {
    let seed = 7; const any = () => (seed = seed * 16807 % 2147483647) / 2147483647, found = [];
    for (let i = 0; i < 4000; i++) {            // every tenth twice, in two pieces of different size; every fifth exactly as far away as its neighbour; some with two outlines
      const x = 33.36 + (Math.floor(any() * 60) - 30) * 3e-4, y = 35.17 + (Math.floor(any() * 60) - 30) * 2.5e-4, w = (i % 5 ? 8 + any() * 14 : 12) * 1.1e-5, h = (i % 5 ? 8 + any() * 14 : 12) * 9e-6;
      const ring = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]], f = (rings, multi) => ({id: 1000 + i, properties: {height: 3 + i % 20, extrude: 'true', ...(i % 9 ? {} : {min_height: 3})}, geometry: multi ? {type: 'MultiPolygon', coordinates: rings.map(r => [r])} : {type: 'Polygon', coordinates: rings}});
      found.push(i % 13 ? f([ring(x, y, w, h)]) : f([ring(x, y, w, h), ring(x + 2 * w, y, w / 2, h / 2)], true)); if (!(i % 10)) found.push(f([ring(x, y, w / 2, h)]));
    }
    Object.assign(map, {querySourceFeatures: (id, o) => id === 'streets' ? found : mapboxgl.Map.prototype.querySourceFeatures.call(map, id, o), isSourceLoaded: id => id === 'houses' ? mapboxgl.Map.prototype.isSourceLoaded.call(map, id) : true, queryTerrainElevation: c => Array.isArray(c) ? 100 + (c[0] - 33.36) * 1e4 : 100});
    const source = map.getSource('houses'), real = source.setData.bind(source), out = {}; let sent;
    source.setData = d => { sent = d; };
    const pieces = () => new Promise(done => { let beats = 0; const beat = setInterval(() => beats++, 1); HOUSES.made = ''; sent = null; housesInPieces(); const wait = () => sent ? (clearInterval(beat), done(beats)) : setTimeout(wait, 5); wait(); });
    for (const most of [6000, 1500]) {
      HOUSES.most = most; HOUSES.made = ''; houses(); const whole = JSON.stringify(sent);
      const beats = await pieces(), text = typeof sent === 'string' && await (await fetch(sent)).text();
      const naive = [...new Map(JSON.parse(whole).features.filter(f => f.geometry.type !== 'LineString').map(f => [f.id, f])).keys()];
      out[most] = {same: text === whole, address: String(sent).slice(0, 5), features: JSON.parse(whole).features.length, houses: naive.length, beats, last: HOUSES.last};
    }
    // the nearest 1,500 are the first 1,500 of all, sorted by how far away they are, as before
    HOUSES.most = 6000; HOUSES.made = ''; houses(); const all = sent.features.filter(f => f.geometry.type !== 'LineString'), mid = map.getCenter(), metre = Math.cos(mid.lat * Math.PI / 180);
    const away = f => { const p = (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates).flatMap(o => o[0]), xs = p.map(c => c[0]), ys = p.map(c => c[1]); return Math.hypot(((Math.min(...xs) + Math.max(...xs)) / 2 - mid.lng) * metre, (Math.min(...ys) + Math.max(...ys)) / 2 - mid.lat); };
    const nearest = all.map(f => [f.id, away(f)]).sort((a, b) => a[1] - b[1]).slice(0, 1500).map(x => x[0]);
    HOUSES.most = 1500; HOUSES.made = ''; houses(); out.order = JSON.stringify(sent.features.filter(f => f.geometry.type !== 'LineString').map(f => f.id)) === JSON.stringify(nearest);
    // twice at once: one after the other, and the second finds nothing new
    let times = 0; source.setData = d => { times++; sent = d; }; HOUSES.made = ''; housesInPieces(); housesInPieces(); await new Promise(r => setTimeout(r, 1500)); out.times = times; out.busy = !!HOUSES.busy;
    // and for real: Mapbox's worker reads the text
    source.setData = real; HOUSES.made = ''; housesInPieces();
    return out;
  });
  for (const most of [6000, 1500]) { const x = r[most]; assert.equal(x.same, true, 'not the same houses with at most ' + most); assert.equal(x.address, 'blob:'); assert(x.last.pieces >= 3 && x.beats >= 2, `the page was not free in between: ${x.last.pieces} pieces, ${x.beats} beats`); assert(x.last.longest < 60, 'a piece took ' + x.last.longest + ' ms'); }
  assert.equal(r[6000].houses, 4000); assert.equal(r[1500].houses, 1500); assert.equal(r.order, true, 'not the nearest, or not in their order'); assert.deepEqual([r.times, r.busy], [1, false]);
  await page.waitForFunction(() => map.isSourceLoaded('houses') && map.querySourceFeatures('houses').length > 0, null, {timeout: 20000});
  assert.equal(await page.evaluate(() => HOUSES.plain), undefined); assert(await page.evaluate(() => new Promise(r => map.once('idle', () => r(HOUSES.urls.length))) ) <= 1, 'the texts of earlier houses are kept');
});
T('houses in pieces: a browser whose worker cannot read them as text gets the houses themselves', {}, async page => {
  await jump(page, {center: [33.36, 35.17], zoom: 16, pitch: 0, bearing: 0});
  await page.evaluate(() => { const found = [{id: 8, properties: {height: 6, extrude: 'true'}, geometry: {type: 'Polygon', coordinates: [[[33.36, 35.17], [33.3602, 35.17], [33.3602, 35.1702], [33.36, 35.1702], [33.36, 35.17]]]}}];
    Object.assign(map, {querySourceFeatures: (id, o) => id === 'streets' ? found : mapboxgl.Map.prototype.querySourceFeatures.call(map, id, o), isSourceLoaded: id => id === 'houses' ? mapboxgl.Map.prototype.isSourceLoaded.call(map, id) : true});
    URL.createObjectURL = () => 'blob:http://page.test/nothing-there'; HOUSES.made = ''; housesInPieces(); });
  await page.waitForFunction(() => HOUSES.plain && map.isSourceLoaded('houses') && map.querySourceFeatures('houses').length > 0, null, {timeout: 20000});
});
T('the first view: none of the vehicles\u2019 files, no model, less than 2 MB of our own, and the fonts hold nothing up', {}, async (page, log) => {
  const ours = [...new Set(log.asked.filter(u => u.startsWith('http://page.test/')).map(u => u.slice(17)))], path = require('path'), size = f => fs.statSync(path.join(__dirname, '../..', f)).size;
  assert.deepEqual(ours.filter(f => /\.glb$|models\.json|places\.json|tours\.json|buses\//.test(f)), [], 'asked for before anybody could see it');
  const bytes = ours.reduce((a, f) => a + size(f), 0); assert(bytes < 2e6, `the first view needs ${bytes} bytes of our own files`); assert(ours.includes('3d/speed.js') && ours.includes('3d/landmarks.json'));
  assert.deepEqual(await page.evaluate(() => { const l = document.querySelector('link[href*="fonts.googleapis"]'); return [l.getAttribute('media'), l.getAttribute('onload')]; }), ['print', "this.media='all'"], 'the fonts hold up the first picture');      // the test browser gets no fonts, so they stay as they began
  await jump(page, {center: [33.02, 34.64], zoom: 12}); await until(page, () => false); assert.deepEqual(log.asked.filter(u => u.endsWith('.glb')).map(u => u.split('/').pop()).sort(), ['airliner.glb', 'light-plane.glb', 'ship-cargo.glb', 'ship-passenger.glb', 'ship-sail.glb', 'ship-small.glb', 'ship-tanker.glb']);
});

/* ---------- cars (3d/cars.js) ---------- */
// Made-up traffic lines in place of Mapbox's: [class, congestion, [[metres east, metres north], ...] round the middle, tile]. In Cyprus Mapbox's lines run against the cars.
// 08:00 on a working day is a busy hour. The middle lies where the made-up data of the other layers has nothing.
const MID = [33.2, 35.05], NORTH = 1 / 111320, EAST = NORTH / Math.cos(MID[1] * Math.PI / 180), SIZE = 3 - (16.2 - 14.8) / 1.6 * 1.65;      // how much larger than life a car is drawn at zoom 16.2
const traffic = (page, lines, view = {}) => page.evaluate(([lines, view, MID, EAST, NORTH]) => {
  window.madeTraffic = lines.map(([cls, jam, c, tile]) => ({type: 'Feature', properties: {class: cls, congestion: jam}, geometry: {type: 'LineString', coordinates: c.map(([x, y]) => [MID[0] + x * EAST, MID[1] + y * NORTH])}, ...(tile ? {tile} : {})}));
  if (!window.askedBefore) { const ask = window.askedBefore = map.querySourceFeatures.bind(map), loaded = map.isSourceLoaded.bind(map);
    map.querySourceFeatures = (id, q) => id === 'traffic' ? window.madeTraffic : ask(id, q); map.isSourceLoaded = id => id === 'traffic' || id === 'ground' || loaded(id); }
  LAYERS.cars.now = () => Date.parse('2027-03-10T08:00:00+02:00');
  map.jumpTo({center: MID, zoom: 16.2, pitch: 0, bearing: 0, ...view}); LAYERS.cars.start();
}, [lines, view, MID, EAST, NORTH]);
const carsThere = (page, n = 1) => page.waitForFunction(n => LAYERS.cars.last?.roads > 0 && LAYERS.cars.last.drawn >= n && LAYERS.cars.list().length >= n, n, {timeout: 20000});
// every car: kind, metres east and north of the middle, direction in degrees, speed in m/s, the traffic and the kind of its road
const cars = page => page.evaluate(([MID, EAST, NORTH]) => LAYERS.cars.list().map(c => ({...c, east: (c.lon - MID[0]) / EAST, north: (c.lat - MID[1]) / NORTH})), [MID, EAST, NORTH]);
const renders = (page, ms = 1000) => page.evaluate(ms => new Promise(r => { let n = 0; const on = () => n++; map.on('render', on); setTimeout(() => { map.off('render', on); r(n); }, ms); }), ms);
const both = (cls, jam, a, b) => [[cls, jam, [a, b]], [cls, jam, [b, a]]];
const mean = a => a.reduce((x, y) => x + y, 0) / (a.length || 1);

// the map has drawn nothing for three seconds: the test browser can need more than one for a single picture
const rests = page => page.evaluate(() => new Promise((yes, no) => { let t = setTimeout(done, 3000); const on = () => { clearTimeout(t); t = setTimeout(done, 3000); }, late = setTimeout(() => { map.off('render', on); no(Error('the map never came to rest')); }, 40000);
    function done() { clearTimeout(late); map.off('render', on); yes(); } map.on('render', on); }));
T('cars: review late opposite lane, missing traffic and midnight on a 320px phone', {size: {width: 320, height: 640}, touch: true, calm: true}, async page => {
  await traffic(page, [['primary', 'severe', [[500, 0], [-500, 0]]]]);
  await carsThere(page, 30);
  const result = await page.evaluate(() => {
    const l = LAYERS.cars, f = madeTraffic[0], second = {...f, geometry: {...f.geometry, coordinates: [...f.geometry.coordinates].reverse()}};
    f.properties.name = 'Λευκωσία <b>Lefkoşa</b>';
    const two = l.list().some(c => c.lane === 1);
    madeTraffic.push(second); l.now = () => Date.parse('2026-12-29T22:00:00Z'); l.look(); l.spend();
    const bad = l.list().filter(c => !Number.isFinite(c.lon) || !Number.isFinite(c.lat)).length;
    madeTraffic.length = 0; l.look();
    return {two, bad, midnight: l.last.busy, empty: l.list().length, overflow: document.documentElement.scrollWidth > 320};
  });
  assert.deepEqual(result, {two: true, bad: 0, midnight: .08, empty: 0, overflow: false});
});
T('cars: review distant roads do not keep an empty view repainting', {size: {width: 320, height: 640}, calm: true}, async page => {
  await traffic(page, both('primary', 'heavy', [-200, 1100], [200, 1100]));
  const result = await page.evaluate(() => {
    const l = LAYERS.cars;
    l.look();
    const repaint = map.triggerRepaint;
    let repeats = 0;
    map.triggerRepaint = () => { repeats++; };
    try { l.look(); l.look(); } finally { map.triggerRepaint = repaint; }
    return [l.last.roads, repeats];
  });
  assert.deepEqual(result, [0, 0]);
});
T('cars: review a bus arriving over a stationary car hides it without moving it', {calm: true}, async page => {
  await traffic(page, both('primary', 'heavy', [-500, 0], [500, 0])); await carsThere(page, 10);
  const c = (await cars(page)).sort((a, b) => Math.abs(a.east) - Math.abs(b.east))[0];
  for (const on of [true, false]) {
    const frame = await page.evaluate(([c, on]) => {
      Object.assign(LAYERS.buses, {on, items: [{bus: true, gps: true, id: 'b1', lon: c.lon, lat: c.lat, way: c.way, op: {n: 0, colour: '#3a7'}}], where: () => [c.lon, c.lat, c.way]});
      map.triggerRepaint(); return LAYERS.cars.frames;
    }, [c, on]);
    await page.waitForFunction(f => LAYERS.cars.frames > f, frame);
    const after = (await cars(page)).find(x => x.id === c.id);
    assert.deepEqual([after.lon, after.lat, after.hidden], [c.lon, c.lat, on]);
  }
});
T('cars: review visible in the first reduced motion frame', {calm: true}, async page => {
  await page.evaluate(() => {
    const g = map.painter.context.gl, send = g.bufferSubData.bind(g);
    window.opacity = [];
    // A fast renderer can draw in the same millisecond as the cars are made.
    const now = performance.now();
    performance.now = () => now;
    g.bufferSubData = (...args) => {
      const [, , bytes, start, length] = args;
      if (bytes instanceof Uint8Array && bytes.length === 4 * LAYERS.cars.most * 36 && !opacity.length)
        for (let i = start + 35; i < start + length; i += 36) opacity.push(bytes[i]);
      if (opacity.length) delete performance.now;
      return send(...args);
    };
  });
  await traffic(page, both('primary', 'heavy', [-500, 0], [500, 0])); await carsThere(page, 10);
  assert(await page.evaluate(() => opacity.includes(255)), 'all cars translucent or invisible at rest');
});
T('cars: review returning to the tab restarts a settled map without new tiles', {}, async page => {
  await traffic(page, both('primary', 'heavy', [-500, 0], [500, 0])); await carsThere(page, 10);
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', {value: true, configurable: true}); document.dispatchEvent(new Event('visibilitychange')); });
  await rests(page);
  const frames = await page.evaluate(() => {
    let requested = false;
    const repaint = map.triggerRepaint;
    map.triggerRepaint = function () { requested = true; return repaint.call(this); };
    delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); map.triggerRepaint = repaint;
    return requested ? LAYERS.cars.frames : -1;
  });
  assert.notEqual(frames, -1, 'no frame requested on return; animation depends on unrelated map updates');
  await page.waitForFunction(f => LAYERS.cars.frames > f + 1, frames, {timeout: 10000});
});
T('cars: many on busy roads and few on a quiet one, never more than 400, fewer when the map is slow', {}, async page => {
  const grid = Array.from({length: 12}, (_, i) => both('primary', 'heavy', [-800, (i - 6) * 60], [800, (i - 6) * 60])).flat();
  await traffic(page, grid); await carsThere(page, 250);
  let n = (await cars(page)).length; assert(n > 250 && n <= 400, `${n} cars on a dozen busy roads`);
  await page.waitForTimeout(2500); n = (await cars(page)).length; assert(n > 250 && n <= 400, `${n} cars two seconds later`);
  // both numbers from the same moment. Asked one after the other they differed by up to four cars in every second run or so, with and without the forecast: cars reach the end of a road and new ones start between two questions
  { const [count, there] = await page.evaluate(() => [LAYERS.cars.count, LAYERS.cars.list().length]); assert.equal(count, there, 'the row counts them'); }
  await page.evaluate(() => SPEED.hold(2)); await page.waitForFunction(() => LAYERS.cars.list().length <= 200, null, {timeout: 10000}); await page.waitForTimeout(1500);
  n = (await cars(page)).length; assert(n > 120 && n <= 200, `${n} cars at half`); assert.match(await page.innerText('.layers'), /not real cars; fewer, to keep the map smooth/);
  await page.evaluate(() => SPEED.hold(0));
  await traffic(page, both('street', 'low', [-600, 0], [600, 0])); await page.waitForFunction(() => LAYERS.cars.last.roads === 2, null, {timeout: 10000}); await page.waitForTimeout(1500);
  const quiet = (await cars(page)).length; assert(quiet <= 16, `${quiet} cars on a quiet street`);
  await traffic(page, both('street', 'severe', [-600, 0], [600, 0])); await carsThere(page, 30); const jam = (await cars(page)).length; assert(jam >= 40 && jam > quiet * 3, `${jam} cars in a jam on the same street, ${quiet} without`);
});
T('cars: at most 150 on a phone', {size: {width: 390, height: 844}, touch: true}, async page => {
  await traffic(page, Array.from({length: 12}, (_, i) => both('primary', 'heavy', [-800, (i - 6) * 60], [800, (i - 6) * 60])).flat()); await carsThere(page, 90);
  await page.waitForTimeout(2000); const n = (await cars(page)).length; assert(n > 90 && n <= 150, `${n} cars`);
});
T('cars: they drive on the left, against the way Mapbox draws its lines', {}, async page => {
  // a road with two directions from south to north through the middle, and a one-way street 300 m to the east whose line runs north
  await traffic(page, [...both('secondary', 'moderate', [0, -500], [0, 500]), ['street', 'severe', [[300, -400], [300, 400]]]]); await carsThere(page, 12); await page.waitForTimeout(1000);
  const all = await cars(page), road = all.filter(c => c.road === 'secondary'), street = all.filter(c => c.road === 'street'), lane = 1.6 * SIZE;
  const north = road.filter(c => Math.abs(c.way) < 3 || c.way > 357), south = road.filter(c => Math.abs(c.way - 180) < 3);
  assert(north.length > 2 && south.length > 2 && north.length + south.length === road.length, `${north.length} north, ${south.length} south of ${road.length}`);
  for (const c of north) assert(Math.abs(c.east + lane) < .3, `a car that drives north is ${c.east.toFixed(1)} m east of the middle of the road: left is west`);
  for (const c of south) assert(Math.abs(c.east - lane) < .3, `a car that drives south is ${c.east.toFixed(1)} m east of the middle of the road: left is east`);
  assert(street.length > 5); for (const c of street) { assert(Math.abs(c.way - 180) < 3, `on a line that runs north a car drives ${c.way.toFixed(0)}`); assert(Math.abs(c.east - 300) < .3, 'a one-way street: in its middle'); }
  await page.waitForTimeout(2500); const later = await cars(page), same = all.flatMap(c => { const d = later.find(x => x.id === c.id); return d ? [[c, d]] : []; });       // and they really move that way
  assert(same.length > 8); for (const [was, is] of same) assert(Math.abs(was.way - 180) < 3 ? is.north < was.north : is.north > was.north, `a car that looks ${was.way.toFixed(0)} went from ${was.north.toFixed(1)} to ${is.north.toFixed(1)} m north`);
});
T('cars: slower and closer together in a jam', {}, async page => {
  await traffic(page, [...both('primary', 'low', [-600, 120], [600, 120]), ...both('primary', 'severe', [-600, -120], [600, -120])]); await carsThere(page, 40); await page.waitForTimeout(4000);
  const all = await cars(page), free = all.filter(c => c.jam === 'low'), jam = all.filter(c => c.jam === 'severe');
  assert(free.every(c => c.north > 100) && jam.every(c => c.north < -100), 'each on its own road');
  assert(mean(free.map(c => c.speed)) > 9 && mean(jam.map(c => c.speed)) < 2.5, `${mean(free.map(c => c.speed)).toFixed(1)} m/s on the free road, ${mean(jam.map(c => c.speed)).toFixed(1)} in the jam`);
  assert(jam.length > free.length * 3, `${jam.length} cars in the jam, ${free.length} on the free road of the same length`);
  const gaps = list => { const x = list.filter(c => c.way > 180).map(c => c.east).sort((a, b) => a - b); return mean(x.slice(1).map((v, i) => v - x[i])); };
  assert(gaps(jam) < gaps(free) / 3, `${gaps(jam).toFixed(0)} m apart in the jam, ${gaps(free).toFixed(0)} m on the free road`);
  for (const c of all) assert(['Car', 'Van', 'Lorry', 'Moped'].includes(c.kind));
});
T('cars: off, far away or in a hidden tab nothing runs', {}, async page => {
  await traffic(page, both('primary', 'heavy', [-600, 0], [600, 0])); await carsThere(page, 20);
  const moving = async why => page.waitForFunction(f => LAYERS.cars.frames > f + 3, await page.evaluate(() => LAYERS.cars.frames), {timeout: 20000}).catch(() => assert.fail(why + ': they do not move'));
  await moving('at first');
  const off = async why => { await page.waitForTimeout(300); await rests(page); const frames = await page.evaluate(() => LAYERS.cars.frames); assert.equal(await renders(page), 0, `${why}: the map is still drawn`);
    assert.equal(await page.evaluate(() => LAYERS.cars.frames), frames, `${why}: the cars are still drawn`); assert.equal(await page.evaluate(() => LAYERS.cars.count), undefined, `${why}: the row still counts`); };
  await page.locator('.layer', {hasText: 'Cars'}).click(); await off('switched off'); assert.equal((await cars(page)).length, 0);
  assert.equal(await page.evaluate(() => map.getLayoutProperty('cars-roads', 'visibility')), 'none', 'Mapbox still loads the traffic for them');
  await page.locator('.layer', {hasText: 'Cars'}).click(); await carsThere(page, 20); await moving('switched on again');
  await page.evaluate(() => map.jumpTo({zoom: 13.5})); await off('far away');
  await page.evaluate(() => map.jumpTo({zoom: 16.2})); await carsThere(page, 20); await moving('near again');
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', {get: () => true, configurable: true}); document.dispatchEvent(new Event('visibilitychange')); }); await off('a hidden tab');
});
T('cars: with reduced motion they stand still', {calm: true}, async page => {
  await traffic(page, both('primary', 'heavy', [-600, 0], [600, 0])); await carsThere(page, 20);
  await rests(page);                                  // or the map is drawn again and again for cars that stand
  const a = await cars(page); await page.waitForTimeout(1500); const b = await cars(page);
  assert.deepEqual(b.map(c => [c.lon, c.lat]), a.map(c => [c.lon, c.lat])); assert.equal(await renders(page), 0);
});
T('cars: the row and the card say that they are not real', {}, async page => {
  assert.match(await page.innerText('.layers'), /Cars\s+drawn from how busy the roads are, not real cars/);
  await traffic(page, both('primary', 'heavy', [-600, 0], [600, 0])); await carsThere(page, 20);
  assert.match(await page.locator('.layer', {hasText: 'Cars'}).innerText(), /not real cars\s+\d+/, 'the row counts them');
  await page.evaluate(() => { LAYERS.cars.still = true; }); await page.waitForTimeout(400);
  const c = (await cars(page)).sort((a, b) => Math.abs(a.east) - Math.abs(b.east))[0]; await page.mouse.click(...await at(page, c.lon, c.lat));
  const t = await cardText(page); assert.match(t || '', /^(.|\n){0,3}(Car|Van|Lorry|Moped)\n/); assert.match(t, /Drawn from how busy the roads are, not a real car/); assert.match(t, /main road/); assert.match(t, /heavy, live from Mapbox/); assert.match(t, /about 15 km\/h/);
  assert.match(t, /none of them is real/); assert.match(t, /our guess/);
  await page.mouse.click(...await at(page, MID[0], MID[1] + 120 * NORTH)); assert.equal(await cardText(page), null, 'a click beside the road');
});
T('cars: a car does not drive through a bus', {}, async page => {
  await traffic(page, both('tertiary', 'moderate', [0, -500], [0, 500])); await carsThere(page, 10);
  // a bus drives north in the middle of the road at 2 m/s, slower than the cars, and begins 20 m in front of one of them; later it stands
  const behind = (await cars(page)).filter(c => (c.way < 90 || c.way > 270) && c.north < 150).sort((a, b) => Math.abs(a.north + 100) - Math.abs(b.north + 100))[0]; assert(behind, 'no car drives north');
  await page.evaluate(([MID, NORTH, from]) => { const t0 = performance.now(); window.busAt = () => from + Math.min(10, (performance.now() - t0) / 1000) * 2;
    Object.assign(LAYERS.buses, {on: true, items: [{bus: true, gps: true, id: 'b1', lon: MID[0], lat: MID[1], way: 0, op: {n: 0, colour: '#3a7'}}], where: () => [MID[0], MID[1] + window.busAt() * NORTH, 0]}); }, [MID, NORTH, behind.north + 20]);
  let followed = 0, passed = 0, oncoming = 0; const long = {Car: 2.15, Van: 2.65, Lorry: 3.9, Moped: .95}, wide = {Car: .88, Van: .98, Lorry: 1.25, Moped: .3};
  await page.waitForTimeout(1500);                    // a car that stood where the bus appeared is not shown
  for (let i = 0; i < 60; i++) {
    const {list, bus} = await page.evaluate(() => ({bus: LAYERS.cars.buses()[0], list: LAYERS.cars.list().filter(c => !c.hidden)}));      // as they were in the same picture
    for (const c of bus ? list : []) {
      const ahead = c.y - bus.y, side = Math.abs(c.x - bus.x), goesNorth = c.way < 90 || c.way > 270;
      assert(!(Math.abs(ahead) < (6 + long[c.kind]) * SIZE * .9 && side < (1.275 + wide[c.kind]) * SIZE * .9), `a ${c.kind} that drives ${goesNorth ? 'north' : 'south'} is in the bus: ${ahead.toFixed(1)} m ahead of its middle, ${side.toFixed(1)} m beside it, after ${(i * .3).toFixed(1)} s`);
      if (goesNorth && ahead < 0 && ahead > -25 * SIZE && c.speed < 3.2 && i < 30) followed++;
      if (goesNorth && Math.abs(ahead) < 8 && i > 48) passed++;
      if (!goesNorth && Math.abs(ahead) < 8) oncoming++;
    }
    await page.waitForTimeout(300);
  }
  assert(followed > 0, 'no car ever slowed down behind the bus'); assert(passed + oncoming > 0, 'no car ever went past the bus');
});
T('cars: a road in two tiles is one road, and a change of look keeps them', {}, async page => {
  // a one-way street from west to east over the edge between two tiles: each tile has its part and a little of the other's
  const n = 2 ** 16, x = Math.floor((MID[0] + 180) / 360 * n), edge = ((x + 1) / n * 360 - 180 - MID[0]) / EAST, y = Math.floor((.5 - Math.log(Math.tan(Math.PI / 4 + MID[1] * Math.PI / 360)) / (2 * Math.PI)) * n);
  await traffic(page, [['street', 'heavy', [[edge + 6, 0], [edge - 200, 0]], {z: 16, x, y}], ['street', 'heavy', [[edge + 200, 0], [edge - 6, 0]], {z: 16, x: x + 1, y}]]); await carsThere(page, 5);
  assert.equal(await page.evaluate(() => LAYERS.cars.last.roads), 1, 'the two parts are not one road'); await page.waitForTimeout(1500);
  const all = await cars(page); assert(all.some(c => c.east < edge - 20) && all.some(c => c.east > edge + 20) && all.every(c => Math.abs(c.way - 90) < 3), 'cars on both sides of the edge, all driving east');
  await page.locator('#look button', {hasText: 'Satellite'}).click(); await page.waitForFunction(() => ready && map.getLayer('cars') && map.getLayer('cars-roads'), null, {timeout: 20000}); await carsThere(page, 5);
  const frames = await page.evaluate(() => LAYERS.cars.frames); await page.waitForFunction(f => LAYERS.cars.frames > f + 3, frames, {timeout: 10000});
});

/* ---------- many landmarks (task L0): which models stand and in which order (3d/models.js), which pins show (3d/landmarks.js) ----------
   The crowd is made up (crowd.js): copies in old Nicosia, where some 55 real ones will stand within a square kilometre. None of it is in the repository's data. */
const watch = page => page.evaluate(() => {        // every list of models that the page gives to the map, in order
  window.lists = []; const own = map.getSource.bind(map);
  map.getSource = id => { const s = own(id); if (s && id === 'models' && !s.watched) { const f = s.setModels.bind(s); s.watched = true; s.setModels = m => { lists.push(Object.keys(m)); f(m); }; } return s; };
});
const standing = page => page.evaluate(() => LAYERS.models.standing().sort());
// waits until exactly n models stand and none is on its way
const stand = async (page, n) => { await page.waitForFunction(n => { const L = LAYERS.models, there = L.standing(); return there.length === n && L.wanted().every(m => there.includes(m.id) || m.failed); }, n, {timeout: 90000})
  .catch(async () => assert.fail(`${n} models should stand, but there are ${(await standing(page)).length}`)); };
const nearest = (c, n, at = OLD_TOWN) => [...c.models].sort((a, b) => away(a, at) - away(b, at)).slice(0, n);
const ids = list => list.map(m => m.id).sort();
const steps = lists => { let before = [], most = 0; const came = []; for (const l of lists) { const fresh = l.filter(id => !before.includes(id)); most = Math.max(most, fresh.length); came.push(...fresh.filter(id => !came.includes(id))); before = l; } return {most, came, longest: Math.max(0, ...lists.map(l => l.length))}; };
const HUNDRED = crowd(100), FORTY = crowd(40), PHONE = {size: {width: 390, height: 844}, touch: true};
T('many landmarks: at most 90 stand at once, always the nearest; they come four at a time, the nearest first, a large one before a small one; what is far away goes', {files: HUNDRED.files}, async (page, log) => {
  await watch(page); await jump(page, {center: OLD_TOWN, zoom: 16.5, pitch: 0, bearing: 0}); await stand(page, 90);
  const want = nearest(HUNDRED, 90); assert.deepEqual(await standing(page), ids(want), 'the 90 nearest of the 100');
  const {most, came, longest} = steps(await page.evaluate(() => lists)); assert(most <= 4 && most > 0, `${most} new models in one step`); assert(longest <= 90, `${longest} models at once`);
  const cost = m => away(m, OLD_TOWN) * (m.high < 20 ? 2 : 1);       // a small one waits as if it were twice as far away
  assert.deepEqual(came, [...want].sort((a, b) => cost(a) - cost(b)).map(m => m.id), 'the order in which they came');
  assert.equal(log.asked.filter(u => /copy-\d+\.glb$/.test(u)).length, 90, 'each file is asked for once, and those of the ten farthest not at all');
  // the map moves 300 m: the ten that were left out are now among the nearest, and as many others go
  const east = [OLD_TOWN[0] + .0033, OLD_TOWN[1]]; await jump(page, {center: east, zoom: 16.5}); await page.waitForFunction(want => JSON.stringify(LAYERS.models.standing().sort()) === want, JSON.stringify(ids(nearest(HUNDRED, 90, east))), {timeout: 60000}).catch(() => {});
  assert.deepEqual(await standing(page), ids(nearest(HUNDRED, 90, east)), 'after a move the nearest stand again');
  await jump(page, {center: [OLD_TOWN[0] + .06, OLD_TOWN[1]], zoom: 16.5}); await stand(page, 0); assert.deepEqual(await page.evaluate(() => lists.at(-1)), [], 'five kilometres away none is left');
});
T('many landmarks: a small one stands only from zoom 15, a large one from zoom 13.2', {files: (() => { const c = crowd(30); c.models[2].high = 25;       // 12 m wide but 25 m high: not small
  const m = c.models[5], w = 15 / 111319.49 / Math.cos(35.1757 * Math.PI / 180); m.hide = [m.hide[0].map(([x, y]) => [x < m.at[0] ? m.at[0] - w : m.at[0] + w, y])]; return c.files; })()}, async page => {       // 30 m wide but 9 m high: not small
  const small = page => page.evaluate(() => LAYERS.models.items.filter(m => m.small).map(m => m.id).sort()), SMALL = Array.from({length: 10}, (_, i) => 'copy-' + (i * 3 + 2)).filter(id => !/^copy-[25]$/.test(id)).sort();
  await jump(page, {center: OLD_TOWN, zoom: 14.6, pitch: 0, bearing: 0}); await stand(page, 22); assert.deepEqual(await small(page), SMALL, 'small is under 25 m wide and under 20 m high'); assert.deepEqual((await standing(page)).filter(id => SMALL.includes(id)), []);
  await jump(page, {center: OLD_TOWN, zoom: 15}); await stand(page, 30);
  await jump(page, {center: OLD_TOWN, zoom: 14.9}); await stand(page, 22); assert.deepEqual((await standing(page)).filter(id => SMALL.includes(id)), [], 'from farther away the small ones go again');
  await jump(page, {center: OLD_TOWN, zoom: 13.1}); await stand(page, 0);
  await jump(page, {center: OLD_TOWN, zoom: 13.3}); await stand(page, 22);
});
T('many landmarks on a phone: 30 at once, two at a time', {...PHONE, files: FORTY.files}, async page => {
  await watch(page); await jump(page, {center: OLD_TOWN, zoom: 16.5, pitch: 0, bearing: 0}); await stand(page, 30);
  assert.deepEqual(await standing(page), ids(nearest(FORTY, 30))); const {most, longest} = steps(await page.evaluate(() => lists)); assert(most <= 2 && most > 0, `${most} new models in one step`); assert(longest <= 30);
});
for (const [name, options, c, counts] of [['a laptop', {}, HUNDRED, [90, 75, 60, 45, 30, 0]], ['a phone', PHONE, FORTY, [30, 25, 20, 15, 10, 0]]])
  T(`many landmarks on ${name}: fewer with each step of the speed, always the nearest, none at the slowest, and all again with "High"`, {...AUTO, ...options, files: c.files}, async page => {
    await page.evaluate(found => { map.querySourceFeatures = id => id === 'streets' ? found : []; map.isSourceLoaded = () => true; },       // a plain building of Mapbox under the nearest model
      [{id: 71, properties: {height: 20, extrude: 'true'}, geometry: {type: 'Polygon', coordinates: [[...c.models[0].hide[0], c.models[0].hide[0][0]]]}}]);
    await jump(page, {center: OLD_TOWN, zoom: 16.5, pitch: 0, bearing: 0}); await stand(page, counts[0]);
    for (const n of counts.slice(1)) { await down(page); await stand(page, n); await until(page, n => JSON.stringify(HOUSES.filter || '').includes('71') === n > 0, n); assert.equal(await page.evaluate(() => LAYERS.models.most()), n); assert.deepEqual(await standing(page), ids(nearest(c, n)), `step ${counts.indexOf(n)}: the ${n} nearest`);
      assert.equal(await page.evaluate(() => JSON.stringify(HOUSES.filter || '').includes('71')), n > 0, n ? 'the plain building under a model that stands is out' : 'without the models the plain buildings are back'); }
    assert.equal(await page.evaluate(() => SPEED.level), 5); assert.equal(await page.evaluate(() => LAYERS.models.note), 'left out, to keep the map smooth');
    await page.evaluate(() => { document.querySelector('#fold').ariaExpanded === 'false' && document.querySelector('#fold').click(); }); await page.locator('#quality button', {hasText: 'High'}).click(); await stand(page, counts[0]);
  });
T('many landmarks: Mapbox\'s plain building stays until the model stands; a file that is missing holds up no other, keeps its plain building, and is asked for again with the switch', {files: crowd(7, {missing: [1]}).files}, async (page, log) => {
  const c = crowd(7), box = (id, m) => ({id, properties: {height: 12, extrude: 'true'}, geometry: {type: 'Polygon', coordinates: [[...m.hide[0], m.hide[0][0]]]}});
  await page.evaluate(found => { map.querySourceFeatures = id => id === 'streets' ? found : []; map.isSourceLoaded = () => true; }, c.models.map((m, i) => box(100 + i, m)));
  let go; const gate = new Promise(done => { go = done; }); await page.route('**/3d/models/copy-0.glb', async r => { await gate; await r.fallback(); });       // the nearest one comes late
  const out = () => page.evaluate(() => [((HOUSES.filter || [])[2]?.[1]?.[2]?.[1] || []).join(), map.getFilter('models-clip')[2][1].join()]);       // the plain buildings that are left out; the models under which the basemap is cut
  await jump(page, {center: OLD_TOWN, zoom: 16.5, pitch: 0, bearing: 0}); await page.waitForFunction(() => LAYERS.models.standing().length >= 2, null, {timeout: 30000});
  await page.waitForTimeout(1500); const early = await standing(page); assert(!early.includes('copy-0') && !early.includes('copy-1'), 'what stands: ' + early);       // the nearest is held back, so nothing else comes
  await until(page, n => (HOUSES.filter || [])[2]?.[1]?.[2]?.[1]?.length === n, early.length);       // while more are on their way the houses change every four seconds at most
  assert.deepEqual(await out(), [early.map(id => 100 + +id.slice(5)).sort((a, b) => a - b).join(), early.map(id => +id.slice(5)).sort((a, b) => a - b).join()], 'only under the models that stand');
  go(); await stand(page, 6); assert.deepEqual(await standing(page), ['copy-0', 'copy-2', 'copy-3', 'copy-4', 'copy-5', 'copy-6']); await until(page, () => JSON.stringify(HOUSES.filter || '').includes('100,102,103,104,105,106'));
  assert.deepEqual(await out(), ['100,102,103,104,105,106', '0,2,3,4,5,6'], 'the plain building of the missing model stays');
  assert.equal(await page.evaluate(() => LAYERS.models.items[1].failed), true); const asked = () => log.asked.filter(u => u.endsWith('copy-1.glb')).length; assert.equal(asked(), 1);
  await page.click(MODELS); await stand(page, 0); assert.deepEqual(await out(), ['', ''], 'switched off, the plain buildings are back at once'); await page.click(MODELS); await stand(page, 6); await until(page, () => LAYERS.models.items[1].failed); assert.equal(asked(), 2, 'the switch asks for the missing file once more');
  const other = log.errors.filter(e => !/copy-1|404/.test(e)); log.errors.length = 0; log.errors.push(...other);       // that the file is missing is what this test is about
});
T('many landmarks: a model that stands is looked under without waiting for the map to rest', {files: crowd(9).files}, async page => {
  const c = crowd(9), box = (id, m) => ({id, properties: {height: 12, extrude: 'true'}, geometry: {type: 'Polygon', coordinates: [[...m.hide[0], m.hide[0][0]]]}});
  // Here Mapbox's tiles come only when the first model stands, and they are never there at the moment when the map rests or a move ends: as in a town where the visitor
  // has just arrived and handfuls of models keep coming. So only a look in between can find the plain buildings: a page that looks only when the list of models
  // arrives, when the map rests and when a move ends leaves every model standing inside its plain building
  await page.evaluate(found => { const fire = map.fire.bind(map); let resting = false;
    map.fire = (e, ...more) => { if (!['idle', 'moveend'].includes(e?.type || e)) return fire(e, ...more); resting = true; try { return fire(e, ...more); } finally { resting = false; } };
    map.querySourceFeatures = id => id === 'streets' ? found : []; map.isSourceLoaded = () => !resting && LAYERS.models.standing().length > 0; }, c.models.map((m, i) => box(100 + i, m)));
  const out = () => page.evaluate(() => ((HOUSES.filter || [])[2]?.[1]?.[2]?.[1] || []).join());
  await jump(page, {center: OLD_TOWN, zoom: 16.5, pitch: 0, bearing: 0}); await stand(page, 9);
  await page.waitForFunction(() => ((HOUSES.filter || [])[2]?.[1]?.[2]?.[1] || []).length === 9, null, {timeout: 20000}).catch(() => {});
  assert.equal(await out(), '100,101,102,103,104,105,106,107,108', 'the plain buildings under the nine that stand are out, though the map never rested with the tiles there');
});
T('many landmarks: a stalled download in the previous town cannot block the new town', {files: (() => {
  const c = crowd(2), m = c.models[1]; m.at[0] += .5; for (const p of m.hide[0]) p[0] += .5; return c.files;
})()}, async page => {
  let release;
  const hold = new Promise(resolve => { release = resolve; });
  await page.route('**/3d/models/copy-0.glb', async r => { await hold; await r.fallback(); });
  try {
    await Promise.all([page.waitForRequest('**/3d/models/copy-0.glb'), page.evaluate(center => { map.jumpTo({center, zoom: 16}); }, OLD_TOWN)]);
    await page.evaluate(center => { map.jumpTo({center, zoom: 16}); }, [OLD_TOWN[0] + .5, OLD_TOWN[1]]);
    await until(page, () => LAYERS.models.standing().includes('copy-1'));
    assert.deepEqual(await standing(page), ['copy-1'], 'the previous town is still blocking this view');
  } finally { release(); }
  await page.evaluate(center => { map.jumpTo({center, zoom: 16}); }, OLD_TOWN);
  await until(page, () => LAYERS.models.standing().includes('copy-0'));
  assert.deepEqual(await standing(page), ['copy-0'], 'leaving town should not mark a model failed');
});
const PINS = crowd(60, {reach: 200, pins: true});       // 60 within 400 m: closer together than in old Nicosia
T('many landmarks: pins in a crowd. Up to zoom 17 a pin shows only 56 pixels away from every more important one, from 17 on all show; the names give way in the same order; a pin that is not shown is found by the search and by a click on its model', {files: {...PINS.files, '3d/places.json': MADE_UP}}, async page => {
  await page.waitForFunction(() => LAYERS.landmarks.items.length === 60); await loaded(page); await page.fill('#q', '');
  const seen = () => page.evaluate(() => map.queryRenderedFeatures({layers: ['landmarks']}).map(f => f.properties.i).filter((i, n, a) => a.indexOf(i) === n).sort((a, b) => a - b));
  const metres = (a, b) => Math.hypot((a.c[0] - b.c[0]) * Math.cos(35.1757 * Math.PI / 180), a.c[1] - b.c[1]) * 111319.49, L = PINS.landmarks;
  for (const zoom of [14, 15, 16, 16.4]) {
    await jump(page, {center: OLD_TOWN, zoom, pitch: 0, bearing: 0}); const pixel = 78271.5 * Math.cos(35 * Math.PI / 180) / 2 ** Math.floor(zoom), gap = i => Math.min(...L.slice(0, i).map(e => metres(e, L[i]))) / pixel;       // metres in a pixel; pixels to the nearest more important one
    const rule = L.map((l, i) => i).filter(i => gap(i) >= 56), sure = i => Math.abs(gap(i) - 56) > 3;       // the map library decides at whole zooms, so between two of them the pins are farther apart; the page rounds the zoom of each pin to a tenth
    await page.waitForFunction(n => map.queryRenderedFeatures({layers: ['landmarks']}).length >= n, rule.filter(sure).length, {timeout: 10000}).catch(() => {});
    const shown = await seen(); assert.deepEqual(shown.filter(sure), rule.filter(sure), `zoom ${zoom}: the pins that show`); assert(shown.length < 60 && shown.includes(0), `zoom ${zoom}: ${shown.length} pins`);
    for (const i of shown) for (const j of shown) if (i < j) assert(metres(L[i], L[j]) / pixel > 52, `zoom ${zoom}: pins ${i} and ${j} are ${Math.round(metres(L[i], L[j]) / pixel)} pixels apart`);
  }
  await jump(page, {center: OLD_TOWN, zoom: 17, pitch: 0, bearing: 0});
  const inView = await page.evaluate(() => LAYERS.landmarks.items.map((l, i) => [map.project(l.c), i]).filter(([p]) => p.x > 30 && p.x < innerWidth - 30 && p.y > 40 && p.y < innerHeight - 10).map(([, i]) => i)); assert(inView.length > 50, inView.length + ' in the picture');
  await page.waitForFunction(n => new Set(map.queryRenderedFeatures({layers: ['landmarks']}).map(f => f.properties.i)).size >= n, inView.length, {timeout: 10000}).catch(() => {});
  assert.deepEqual((await seen()).filter(i => inView.includes(i)), inView, 'from zoom 17 on every pin shows'); assert.equal(await page.evaluate(() => LAYERS.landmarks.items.every(l => l.from <= 17)), true);
  // the names are text, and the test browser has no letters to draw: so ask for the rule that the map library follows
  const rule = id => page.evaluate(id => ['symbol-sort-key', 'text-allow-overlap', 'text-ignore-placement', 'text-optional', 'icon-allow-overlap', 'icon-ignore-placement'].map(k => map.getLayoutProperty(id, k) ?? null), id);
  assert.deepEqual(await rule('landmarks'), [['get', 'i'], null, null, null, true, null], 'every pin shows, and takes its room');
  assert.deepEqual(await rule('landmarks-names'), [['get', 'i'], null, null, null, null, null], 'a name gives way to a pin and to the name of a more important landmark');
  assert.deepEqual(await page.evaluate(() => { const ids = map.getStyle().layers.map(l => l.id); return [ids.indexOf('landmarks-names') < ids.indexOf('landmarks'), map.getFilter('landmarks-names'), map.getLayer('landmarks-names').source]; }),
    [true, ['>=', ['zoom'], ['get', 'from']], 'landmarks'], 'the names lie under the pins, so the pins find their room first; a name shows only with its pin');
  await until(page, () => map.getFilter('models-names')); assert.deepEqual(await page.evaluate(() => map.getFilter('models-names')), ['!', ['in', ['get', 'i'], ['literal', Array.from({length: 60}, (_, i) => i)]]], 'a model with a landmark has no name of its own, which would cover the others');
  await jump(page, {center: PINS.landmarks[59].c, zoom: 15.5, pitch: 0, bearing: 0}); assert(!(await seen()).includes(59), 'the least important pin should not show here');
  assert.deepEqual(await ask(page, 'copy 59'), ['Copy 59 | Landmark']); assert.deepEqual(await ask(page, 'αντίγραφο 59'), ['Copy 59 | Landmark']); await page.fill('#q', '');
  await page.mouse.click(...await at(page, ...PINS.landmarks[59].c)); assert.match(await cardText(page) || '', /Copy 59\s+Landmark\s+Copy 59 is made up\.[\s\S]*Our own model, simplified/, 'a click on the model opens the card of the landmark');});

/* ---------- the next 24 hours (3d/forecast.js). The clock stands still at 19:30 on Friday 15 January 2027 in Cyprus, a winter night. Open-Meteo's answers are made up
   (sample.forecast): 12 °C falling by a quarter of a degree an hour, 12 knots from the north-west, no rain, PM10 of 22, waves of 0.8 m from the north, unless a test says otherwise. ---------- */
const sample = require('./sample.js');
const EVENING = Date.parse('2027-01-15T17:30:00Z'), stamp = m => new Date(EVENING - m * 60000).toISOString();
const READINGS = {generated: stamp(10), sources: [], flights: [], vessels: [], notams: [], navtex: [], weather: {stations: [
  {code: 'ATHALASSA', name: 'Athalassa', lat: 35.140957, lon: 33.396579, at: stamp(35), t: 13.7, tmin: 6.2, tmax: 17.9, wind: 7.5, dir: 191, rh: 77, rain: 0, hpa: 998.1},
  {code: 'LCLK', name: 'Larnaca Airport', lat: 34.873476, lon: 33.617338, at: stamp(35), t: 15.2, wind: 4, dir: 90, rh: 70, rain: 0}]}};
// `state` is the test's hand on Open-Meteo: `asked` lists what was asked, `down` names the kinds that fail, `clock` moves the hours of the answers along with the page's clock
const weatherOf = (values = {}, state = {}, more = {}) => ({before: `window.CLOCK = ${EVENING}; Date.now = () => window.CLOCK;`, files: {'data/live.json': READINGS}, ...more,
  forecast: (kind, q) => { (state.asked ||= []).push(kind); (state.places ||= {})[kind] = q.get('latitude').split(',').length; return state.down?.includes(kind) ? null : sample.forecast(q, state.clock ?? EVENING, values); }});
const NICOSIA = {center: [33.361, 35.167], zoom: 13, pitch: 0, bearing: 0}, KYRENIA = {center: [33.3195, 35.3385], zoom: 13, pitch: 0, bearing: 0};
const sliderOpen = async page => { await page.click('#forecast-open'); await page.waitForFunction(() => !document.querySelector('#forecast input').disabled, null, {timeout: 10000}); };
// what the map was given, not only what the page believes: the labels are handed over at most once a second
const drawnLabels = () => map.getSource('weather').serialize().data.features.map(f => f.properties);
const hourOf = async (page, k) => { await page.evaluate(k => LAYERS.weather.forecast.set(k), k);
  await page.waitForFunction(() => { const f = map.getSource('weather').serialize().data.features[0]?.properties; return shown == null ? !!f && !f.fc : f?.fc === 'forecast ' + new Date(shown).toLocaleTimeString('en-GB', {timeZone: 'Asia/Nicosia', hour: '2-digit', minute: '2-digit'}); }, null, {timeout: 6000}); };
const sky = page => page.evaluate(() => { const F = LAYERS.weather.forecast; return {hour: F.hour, text: F.text, rain: F.rain, haze: F.haze, shown, light: preset(), falls: !!map.getRain(), fog: map.getFog(),
  pressed: [...document.querySelectorAll('#light button')].filter(b => b.ariaPressed === 'true').map(b => b.textContent).join(),
  row: [...document.querySelectorAll('.layer')].find(b => b.querySelector('b').textContent === 'Weather').innerText.replace(/\s*\n\s*/g, ' | ')}; });
const later = (page, state, minutes) => { state.clock = (state.clock ?? EVENING) + minutes * 60000; return page.evaluate(m => { window.CLOCK += m * 60000; }, minutes); };
const tab = (page, hidden) => page.evaluate(h => { Object.defineProperty(document, 'hidden', {configurable: true, get: () => h}); document.dispatchEvent(new Event('visibilitychange')); }, hidden);      // the tab goes to the background, or comes back

const QUIET = {};
T('forecast: nothing is asked before the slider is opened, then one round in 30 minutes, and none while the tab is hidden', weatherOf({}, QUIET), async (page, log) => {
  const rounds = () => (QUIET.asked || []).length / 3, hourly = () => log.asked.filter(u => /marine-api|air-quality-api/.test(u)).length;
  assert.deepEqual(QUIET.asked || [], [], 'asked before anybody opened it'); assert.equal(hourly(), 0); assert.equal(await page.isVisible('#forecast'), false); assert.equal(await page.getAttribute('#forecast-open', 'aria-expanded'), 'false');
  await sliderOpen(page); assert.deepEqual([...QUIET.asked].sort(), ['air', 'sea', 'weather']); assert.deepEqual(QUIET.places, {weather: 10, sea: 30, air: 16}, 'two stations and the eight towns of the north; 30 points at sea; 16 towns');
  assert.equal(hourly(), 2); assert.equal(await page.isVisible('#forecast'), true); assert.equal(await page.getAttribute('#forecast-open', 'aria-expanded'), 'true');
  await hourOf(page, 5); await hourOf(page, 20); await page.click('#forecast .shut'); await page.click('#forecast-open'); await hourOf(page, 3); assert.equal(rounds(), 1, 'moving the slider or opening it again asks nothing');
  await later(page, QUIET, 29); await tab(page, false); await page.waitForTimeout(400); assert.equal(rounds(), 1, 'a second round after 29 minutes');
  await later(page, QUIET, 2); await tab(page, true); await page.click('#forecast .shut'); await page.click('#forecast-open'); await page.waitForTimeout(400); assert.equal(rounds(), 1, 'asked while the tab was hidden');
  await tab(page, false); await page.waitForFunction(() => LAYERS.weather.forecast.rounds === 2, null, {timeout: 5000}); await page.waitForTimeout(400); assert.equal(rounds(), 2, 'one round, 31 minutes after the first');
  await page.click('#forecast .shut'); await later(page, QUIET, 40); await tab(page, false); await page.waitForTimeout(400); assert.equal(rounds(), 2, 'asked while the slider was closed');
});
T('forecast: a dry night. The labels, the row, the cards and the line say "forecast" and the hour, the light is the sun\'s, and the waves show near the coast', weatherOf(), async page => {
  await jump(page, NICOSIA); await sliderOpen(page);
  let s = await sky(page); assert.match(s.text, /^Now: the map shows what is measured/); assert.equal(s.shown, null); assert.equal(s.row, 'Weather | 35 min ago | 10'); assert.equal(s.pressed, 'Day');
  await page.focus('#forecast input'); for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight');      // the slider itself, by keyboard
  await hourOf(page, 3); s = await sky(page);
  assert.equal(s.text, 'Forecast Fri 22:00: 11 °C · wind 12 kn (Beaufort 4) from north-west · no rain · cloud 20 % · PM10 22 µg/m³ · near Athalassa'); assert.equal(s.shown, Date.parse('2027-01-15T20:00:00Z'));
  assert.equal(s.row, 'Weather | forecast for Fri 22:00, from Open-Meteo | 40'); assert.equal(s.light, 'night'); assert.equal(s.pressed, '', 'no time of day is pressed while the slider stands on an hour'); assert.deepEqual([s.falls, s.rain, s.haze, s.fog], [false, 0, 0, null]);
  assert.equal(await page.innerText('#forecast output'), 'Fri 22:00 · forecast'); assert.equal(await page.getAttribute('#forecast input', 'aria-valuetext'), 'Forecast for Fri 22:00'); assert.equal(await page.getAttribute('#forecast .line a', 'href'), 'https://open-meteo.com/');
  const labels = await page.evaluate(drawnLabels); assert.equal(labels.length, 10); assert(labels.every(f => f.fc === 'forecast 22:00' && f.own === false && f.text === '11°' && f.windy), JSON.stringify(labels[0]));
  const sea = await page.evaluate(() => map.getSource('forecast-sea').serialize().data.features.map(f => f.properties)); assert.equal(sea.length, 30); assert(sea.every(f => f.fc === 'forecast 22:00' && f.text === 'waves 0.8 m'), JSON.stringify(sea[0]));
  assert.equal(await page.evaluate(() => map.getLayoutProperty('forecast-sea', 'visibility')), 'visible'); assert.equal(await page.evaluate(() => map.getLayoutProperty('weather', 'icon-image')[2]), 'pill-forecast'); assert(await page.evaluate(() => map.hasImage('pill-forecast')));
  await page.evaluate(() => CARDS.weather(LAYERS.weather.items.find(x => x.name === 'Athalassa'))); let t = await cardText(page);
  assert.match(t, /Weather: forecast for Fri 22:00, from a weather model/); assert.match(t, /11\.25 °C/); assert.match(t, /12 knots \(Beaufort 4\) from north-west/); assert.match(t, /Rain\s+none/); assert.match(t, /Open-Meteo, weather model, CC BY 4\.0/); assert.match(t, /A forecast from a model, not a measurement/); assert(!/Weather station|Measured/.test(t), t);
  await hourOf(page, 4); t = await cardText(page); assert.match(t, /forecast for Fri 23:00/, 'an open card goes with the slider'); assert.match(t, /\b11 °C/);
  await page.evaluate(() => CARDS.weather(LAYERS.weather.items.find(x => x.name === 'Sea off Kyrenia'))); t = await cardText(page);
  assert.match(t, /Sea: forecast for Fri 23:00, from a wave model/); assert.match(t, /0\.8 m from north\b/); assert.match(t, /5\.1 s/); assert.match(t, /18\.3 °C/); assert.match(t, /35\.38° N, 33\.32° E/); assert.match(t, /Not for navigation/);
  assert.deepEqual(await page.evaluate(() => LAYERS.weather.items.filter(x => /Athalassa|Sea off Kyrenia/.test(x.name)).map(x => FINDS.weather.kind(x))), ['Weather, forecast from a model, Fri 23:00', 'Sea, forecast from a wave model, Fri 23:00']);
  assert.deepEqual(await page.evaluate(() => [LAYERS.cars.now(), LAYERS.buses.now()]), Array(2).fill(Date.parse('2027-01-15T21:00:00Z')), 'the cars and the buses follow the hour');
  await page.click('#card .close'); await jump(page, KYRENIA); await page.waitForFunction(() => /near Kyrenia$/.test(LAYERS.weather.forecast.text), null, {timeout: 5000});
  assert.equal((await sky(page)).text, 'Forecast Fri 23:00: 11 °C · wind 12 kn (Beaufort 4) from north-west · no rain · cloud 20 % · PM10 22 µg/m³ · waves 0.8 m from north · near Kyrenia');
  await jump(page, {center: [33.0, 33.2], zoom: 9, pitch: 0, bearing: 0}); await page.waitForFunction(() => /no weather place within 30 km/.test(LAYERS.weather.forecast.text), null, {timeout: 5000});
  await jump(page, NICOSIA); await hourOf(page, 12); assert.equal((await sky(page)).light, 'dawn', '07:00'); await hourOf(page, 14); assert.equal((await sky(page)).light, 'day', '09:00');
  assert.equal(await page.evaluate(() => map.getConfigProperty('basemap', 'lightPreset') ?? map.getStyle().imports?.[0]?.config?.lightPreset), 'day'); assert.equal(await page.innerText('#forecast output'), 'Sat 09:00 · forecast');
  await hourOf(page, 24); assert.match((await sky(page)).text, /^Forecast Sat 19:00: 6 °C/); assert.equal((await sky(page)).light, 'night');
});
T('forecast: rain at +6 h falls where it is forecast, and the page does without Mapbox\'s rain', weatherOf({precipitation: (k, lat) => k === 6 && lat < 35.25 ? 2.4 : 0}), async page => {
  await jump(page, NICOSIA); await sliderOpen(page);
  await hourOf(page, 5); let s = await sky(page); assert.deepEqual([s.falls, s.rain], [false, 0]); assert.match(s.text, /^Forecast Sat 00:00: .* · no rain · /);
  await hourOf(page, 6); s = await sky(page); assert.deepEqual([s.falls, s.rain], [true, .75]); assert.match(s.text, /^Forecast Sat 01:00: .* · rain 2\.4 mm · /); assert.equal(await page.evaluate(() => map.getRain().intensity), .75);
  await page.evaluate(() => CARDS.weather(LAYERS.weather.items.find(x => x.name === 'Athalassa'))); assert.match(await cardText(page), /Rain\s+2\.4 mm in the hour before/); await page.click('#card .close');
  await jump(page, KYRENIA); await page.waitForFunction(() => !map.getRain(), null, {timeout: 5000}); assert.match((await sky(page)).text, / · no rain · .* · near Kyrenia$/, 'it is dry in Kyrenia at that hour');
  await jump(page, NICOSIA); await page.waitForFunction(() => !!map.getRain(), null, {timeout: 5000});
  await hourOf(page, 7); assert.equal((await sky(page)).falls, false); await hourOf(page, 6); assert.equal((await sky(page)).falls, true); await hourOf(page, 0); s = await sky(page); assert.deepEqual([s.falls, s.rain], [false, 0], 'now it is dry');
  await page.evaluate(() => { map.setRain = undefined; }); await hourOf(page, 6); s = await sky(page); assert.equal(s.rain, .75); assert.match(s.text, /rain 2\.4 mm/, 'a Mapbox without rain'); await hourOf(page, 0);
  await page.evaluate(() => { map.setRain = () => { throw Error('rain has changed'); }; }); await hourOf(page, 6); s = await sky(page); assert.equal(s.rain, .75); assert.match(s.text, /rain 2\.4 mm/, 'a Mapbox whose rain fails'); await hourOf(page, 0); assert.equal((await sky(page)).rain, 0);
});
T('forecast: a dust day is a warm haze, stronger with more PM10, and "Now" gives the sky back', weatherOf({pm10: k => ({9: 60, 10: 120, 11: 320})[k] ?? 21.6, dust: k => k === 11 ? 290 : 0}), async page => {
  await jump(page, NICOSIA); await page.evaluate(() => map.setFog({color: '#ffffff', range: [2, 12]}));      // the sky that the style brings, here made up
  await sliderOpen(page); await hourOf(page, 8); let s = await sky(page); assert.equal(s.haze, 0); assert.deepEqual(s.fog.range, [2, 12]); assert.match(s.text, /PM10 22 µg\/m³ · near/);
  const hazes = []; for (const k of [9, 10, 11]) { await hourOf(page, k); s = await sky(page); const [r, g, b, a] = s.fog.color.match(/[\d.]+/g).map(Number); assert(r > g && g > b, 'not a warm colour: ' + s.fog.color); hazes.push([s.haze, a, s.fog.range[1]]); }
  assert.deepEqual(hazes.map(h => h[0]), [.15, .45, 1]); assert(hazes[0][1] < hazes[1][1] && hazes[1][1] < hazes[2][1], 'more dust is not thicker: ' + hazes); assert(hazes[0][2] > hazes[1][2] && hazes[1][2] > hazes[2][2], 'more dust is not nearer: ' + hazes);
  assert.match(s.text, /PM10 320 µg\/m³, desert dust 290 · near/); const night = s.fog.color;
  await hourOf(page, 12); s = await sky(page); assert.equal(s.haze, 0); assert.deepEqual([s.fog.color, s.fog.range], ['#ffffff', [2, 12]], 'the hour after the dust');
  await hourOf(page, 11); await page.evaluate(() => { const real = lightNow; lightNow = () => 'day'; window.realLight = real; LAYERS.weather.forecast.set(10); LAYERS.weather.forecast.set(11); }); s = await sky(page); assert.equal(s.haze, 1); assert.notEqual(s.fog.color, night, 'dust by day has the colour of dust by night');
  await page.evaluate(() => { lightNow = window.realLight; }); await page.click('#forecast .now'); s = await sky(page); assert.equal(s.hour, 0); assert.equal(s.haze, 0); assert.deepEqual([s.fog.color, s.fog.range], ['#ffffff', [2, 12]], 'the sky of before is back');
});
const expired = {};
T('forecast review: a failed refresh after the last usable hour restores the present', weatherOf({}, expired), async page => {
  await sliderOpen(page); await hourOf(page, 5);
  expired.down = ['weather', 'air', 'sea']; await later(page, expired, 29 * 60); await tab(page, false);
  await page.waitForFunction(() => /could not be loaded/.test(LAYERS.weather.forecast.text), null, {timeout: 5000});
  const s = await sky(page); assert.deepEqual([s.hour, s.shown], [0, null]);
});
T('forecast review: empty hours are not a working forecast', {...weatherOf(), forecast: (_, q) => sample.forecast(q, EVENING).map(() => ({hourly: {time: []}}))}, async page => {
  await page.click('#forecast-open'); await page.waitForFunction(() => !/Loading/.test(LAYERS.weather.forecast.text));
  assert.match((await sky(page)).text, /could not be loaded/); assert(await page.isDisabled('#forecast input'));
});
T('forecast review: a stale station without a model must not become a model on return', weatherOf({}, {}, {noMeteo: true}), async page => {
  await sliderOpen(page); await hourOf(page, 1); await later(page, {}, 60);
  await page.evaluate(() => LAYERS.weather.forecast.set(0));
  await page.waitForFunction(() => !LAYERS.weather.items.some(s => s.forecast));
  assert.deepEqual(await page.evaluate(() => LAYERS.weather.items.map(s => s.name)), []);
});
T('forecast review: reduced motion also stops rain when returning to Now', weatherOf({}, {}, {calm: true}), async page => {
  await jump(page, NICOSIA); await page.evaluate(() => { live.weather.stations[0].rain = 1; light('now'); });
  await sliderOpen(page); await hourOf(page, 2); await hourOf(page, 0);
  assert.equal((await sky(page)).falls, false);
});
T('forecast review: credit the air and marine providers and distinguish current estimates', weatherOf(), async page => {
  await sliderOpen(page); const now = (await sky(page)).text;
  await hourOf(page, 5); const credit = await page.innerText('.mapboxgl-ctrl-attrib-inner');
  assert.match(credit, /CAMS ENSEMBLE/); assert.match(credit, /Copernicus Marine/);
  assert.match(now, /model/i);
});
T('forecast review: a fading sea label cannot open the wrong card after Now', weatherOf(), async page => {
  await sliderOpen(page); await hourOf(page, 5);
  await page.evaluate(() => { window.oldWave = map.getSource('forecast-sea').serialize().data.features[0].properties; });
  await hourOf(page, 0);
  await page.evaluate(() => {
    const query = map.queryRenderedFeatures;
    map.queryRenderedFeatures = () => [{layer: {id: 'forecast-sea'}, properties: window.oldWave}];
    try { map.fire('click', {point: {x: 600, y: 300}, lngLat: map.getCenter()}); } finally { map.queryRenderedFeatures = query; }
  });
  assert(await page.isHidden('#card'));
});
T('forecast review: missing wind direction is not an arrow from the north', weatherOf({wind_direction_10m: () => null}), async page => {
  await sliderOpen(page); await hourOf(page, 5); assert((await page.evaluate(drawnLabels)).every(x => !x.windy));
});
T('forecast review: a long Greek and Turkish place name is literal and stays inside the line', weatherOf(), async page => {
  await jump(page, NICOSIA);
  await page.evaluate(() => { live.weather.stations[0].name = '<b>Λευκωσία Lefkoşa</b>' + 'ş'.repeat(2000); });
  await sliderOpen(page); await hourOf(page, 5);
  assert.match((await sky(page)).text, /<b>Λευκωσία Lefkoşa<\/b>/);
  assert.equal(await page.locator('#forecast .line b').count(), 0);
  assert(await page.evaluate(() => $('#forecast').scrollWidth <= $('#forecast').clientWidth));
});
const DOWN = {down: ['weather', 'sea', 'air']};
T('forecast: when Open-Meteo does not answer the page says so, keeps what is measured, and asks again only after 30 minutes', weatherOf({}, DOWN), async page => {
  await jump(page, KYRENIA); await page.click('#forecast-open'); await page.waitForFunction(() => /could not be loaded/.test(LAYERS.weather.forecast.text), null, {timeout: 10000});
  let s = await sky(page); assert.equal(s.text, 'The forecast could not be loaded. The page asks again after 20:00. Current weather: readings where available, model estimates in grey.'); assert.equal(await page.isDisabled('#forecast input'), true); assert.equal(await page.isDisabled('#forecast .play'), true);
  await page.evaluate(() => LAYERS.weather.forecast.set(5)); s = await sky(page); assert.deepEqual([s.hour, s.shown], [0, null]); assert.equal(s.row, 'Weather | 35 min ago | 10'); assert((await page.evaluate(drawnLabels)).every(f => !f.fc));
  await page.click('#forecast .shut'); await page.click('#forecast-open'); await later(page, DOWN, 20); await tab(page, false); await page.waitForTimeout(400); assert.equal(DOWN.asked.length, 3, 'asked again before 30 minutes had passed');
  DOWN.down = ['air', 'sea']; await later(page, DOWN, 11); await tab(page, false); await page.waitForFunction(() => !document.querySelector('#forecast input').disabled, null, {timeout: 10000}); assert.equal(DOWN.asked.length, 6);
  await hourOf(page, 3); s = await sky(page); assert.equal(s.text, 'Forecast Fri 23:00: 11 °C · wind 12 kn (Beaufort 4) from north-west · no rain · cloud 20 % · PM10: no forecast · waves: no forecast · near Kyrenia'); assert.equal(s.haze, 0); assert.equal(s.row, 'Weather | forecast for Fri 23:00, from Open-Meteo | 10');
  // the answer of 20:01 has 28 hours. Five hours later, with Open-Meteo down again, its last hours are still good and the first of the slider's are not
  DOWN.down = ['weather', 'sea', 'air']; await later(page, DOWN, 300); await tab(page, false); await page.waitForFunction(() => LAYERS.weather.forecast.rounds === 3, null, {timeout: 5000}); await page.waitForTimeout(400);
  await hourOf(page, 3); assert.match((await sky(page)).text, /^Forecast Sat 04:00: /); await page.evaluate(() => LAYERS.weather.forecast.set(24)); await page.waitForFunction(() => /^No forecast for Sun 01:00: the last answer does not reach that far\. The page asks again after 01:31\.$/.test(LAYERS.weather.forecast.text), null, {timeout: 5000});
  await page.waitForFunction(() => map.getSource('weather').serialize().data.features.length === 0, null, {timeout: 5000}); assert.equal((await sky(page)).row, 'Weather | no forecast for Sun 01:00 | 0', 'no reading may stand in for a forecast');
});
T('forecast: "Now", the left end, a time of day and closing all bring the measured values, the chosen light and the rain of now back', weatherOf({precipitation: k => k === 6 ? 5 : 0}), async page => {
  await jump(page, NICOSIA); await page.locator('#light button', {hasText: 'Dusk'}).click(); await sliderOpen(page);
  const now = async (why, closed) => { const s = await sky(page), l = await page.evaluate(drawnLabels); assert.deepEqual([s.hour, s.shown, s.falls, s.rain], [0, null, false, 0], why); assert.equal(s.row, 'Weather | 35 min ago | 10', why); assert.match(s.text, closed ? /^$/ : /^Now: the map shows what is measured/, why);
    assert.deepEqual(l.filter(f => f.name === 'Athalassa').map(f => [f.text, f.own, f.fc]), [['14°', true, undefined]], why); assert.equal(await page.evaluate(() => map.getSource('forecast-sea').serialize().data.features.length), 0, why); return s; };
  const there = async () => { await hourOf(page, 6); const s = await sky(page); assert.deepEqual([s.hour, s.falls, s.light, s.pressed], [6, true, 'night', '']); assert.equal(s.rain, 1); };
  await there(); await page.click('#forecast .now'); await hourOf(page, 0); let s = await now('the button "Now"'); assert.deepEqual([s.light, s.pressed], ['dusk', 'Dusk']); assert.equal(await page.getAttribute('#forecast .now', 'aria-pressed'), 'true');
  await there(); await page.focus('#forecast input'); await page.keyboard.press('Home'); await hourOf(page, 0); await now('the left end of the slider');
  await there(); await page.locator('#light button', {hasText: 'Day'}).click(); await hourOf(page, 0); s = await now('a time of day'); assert.deepEqual([s.light, s.pressed], ['day', 'Day']);
  await there(); await page.keyboard.press('Escape'); assert.equal(await page.isVisible('#forecast'), true, 'Escape outside the slider closed it'); await page.focus('#forecast .play'); await page.keyboard.press('Escape'); await hourOf(page, 0); await now('Escape', true);
  assert.equal(await page.isVisible('#forecast'), false); assert.equal(await page.evaluate(() => document.activeElement.id), 'forecast-open'); assert.equal(await page.evaluate(() => document.body.classList.contains('forecasting')), false);
  await page.keyboard.press('Enter'); assert.equal(await page.isVisible('#forecast'), true); await there(); await page.click('#forecast .shut'); await hourOf(page, 0); await now('closing it', true); assert.deepEqual(await page.evaluate(() => [LAYERS.cars.now(), LAYERS.buses.now()]), [EVENING, EVENING]);
  // a reading of rain at this hour falls again at "Now", and not while the slider stands on a dry hour
  await page.evaluate(() => { live.weather.stations[0].rain = .6; light('now'); refresh('weather'); wet(); }); assert.equal(await page.evaluate(() => !!map.getRain()), true, 'it rains now');
  await page.click('#forecast-open'); await hourOf(page, 3); assert.equal((await sky(page)).falls, false, 'the rain of now falls at a dry hour'); await page.click('#forecast .now'); await hourOf(page, 0); assert.equal(await page.evaluate(() => !!map.getRain()), true, 'the rain of now did not come back');
});
T('forecast: play runs through the 24 hours in about 20 seconds, and touching the map stops it', weatherOf(), async page => {
  await sliderOpen(page); const state = () => page.evaluate(() => [LAYERS.weather.forecast.hour, document.querySelector('#forecast .play').ariaLabel, +document.querySelector('#forecast input').value]);
  await page.click('#forecast .play'); await page.waitForTimeout(2600); let [hour, label, thumb] = await state(); assert(hour >= 2 && hour <= 4, `after 2.6 s it stands on +${hour} h`); assert.equal(label, 'Pause'); assert(thumb > hour && thumb < hour + 1, 'the thumb does not glide: ' + thumb);
  await page.mouse.move(700, 300); await page.mouse.down(); await page.mouse.up(); [hour, label, thumb] = await state(); assert.equal(label, 'Play the next 24 hours', 'touching the map did not stop it'); assert.equal(thumb, hour); await page.waitForTimeout(1200); assert.equal((await state())[0], hour, 'it went on');
  // the rest four times as fast. The test browser draws without a graphics chip and needs a good part of a second for a picture, so it may leave hours out
  await page.evaluate(() => { LAYERS.weather.forecast.pace = .25; window.hours = []; window.watch = setInterval(() => { const h = LAYERS.weather.forecast.hour; if (window.hours.at(-1) !== h) window.hours.push(h); }, 10); });
  await page.click('#forecast .play'); await page.waitForFunction(() => LAYERS.weather.forecast.hour === 24 && document.querySelector('#forecast .play').ariaLabel !== 'Pause', null, {timeout: 15000});
  await page.waitForFunction(() => window.hours.at(-1) === 24, null, {timeout: 5000}); const hours = await page.evaluate(() => window.hours); assert(hours.every((h, i) => !i || h > hours[i - 1]) && hours.length >= 6, 'the hours it went through: ' + hours); await hourOf(page, 24); assert.match((await sky(page)).text, /^Forecast Sat 19:00: /);
  await page.click('#forecast .play'); await page.waitForFunction(() => LAYERS.weather.forecast.hour > 0 && LAYERS.weather.forecast.hour < 24, null, {timeout: 5000}); await page.focus('#forecast input'); await page.keyboard.press('ArrowLeft');      // from the end it starts again at "Now"; the slider in the hand stops it
  assert.equal((await state())[1], 'Play the next 24 hours'); await page.click('#forecast .play'); await tab(page, true); assert.equal((await state())[1], 'Play the next 24 hours', 'it plays in a hidden tab');
});
T('forecast: with reduced motion it steps by the hour, and no rain falls', weatherOf({precipitation: () => 3}, {}, {calm: true}), async page => {
  await jump(page, NICOSIA); await sliderOpen(page);
  await page.evaluate(() => { LAYERS.weather.forecast.pace = .25; window.thumbs = new Set(); const input = document.querySelector('#forecast input'); window.watch = setInterval(() => window.thumbs.add(+input.value), 10); });
  await page.click('#forecast .play'); await page.waitForFunction(() => LAYERS.weather.forecast.hour === 24 && document.querySelector('#forecast .play').ariaLabel !== 'Pause', null, {timeout: 20000});
  const thumbs = await page.evaluate(() => [...window.thumbs]); assert(thumbs.every(Number.isInteger) && thumbs.length >= 8 && thumbs.includes(24), 'where the thumb stood: ' + thumbs);
  const s = await sky(page); assert.equal(s.rain, .75); assert.match(s.text, /rain 3\.0 mm/); assert.equal(s.falls, false, 'rain falls for somebody who asked for no movement');
});
T('forecast on a phone: one line above the places; on a tablet and a laptop it stays clear of the layers and the card', weatherOf({}, {}, {size: {width: 390, height: 844}, touch: true}), async page => {
  const box = q => page.evaluate(q => { const e = document.querySelector(q); if (!e || e.hidden || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(); return {top: r.top, bottom: r.bottom, left: r.left, right: r.right, height: r.height, width: r.width}; }, q);
  const hit = (a, b) => a && b && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
  await page.locator('#forecast-open').scrollIntoViewIfNeeded(); await sliderOpen(page); await hourOf(page, 6);
  for (const [w, h] of [[390, 844], [320, 568]]) { await page.setViewportSize({width: w, height: h}); await page.waitForTimeout(300);
    const bar = await box('#forecast'), places = await box('#places'), credit = await box('#credit'), top = await box('#light'); assert(bar && places, 'the slider or the places are gone');
    assert(bar.height <= 46, `${w}: the slider is ${bar.height} px high, more than one line`); assert(bar.bottom <= places.top && places.top - bar.bottom < 12, `${w}: not right above the places`); assert(bar.left >= 0 && bar.right <= w, `${w}: wider than the screen`);
    assert(!hit(bar, credit) && !hit(bar, top), `${w}: it covers the credit or the time of day`); assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    const parts = await page.evaluate(() => [...document.querySelectorAll('#forecast button, #forecast input, #forecast .line, #forecast output')].map(e => { const r = e.getBoundingClientRect(); return [e.className || e.tagName, r.width && r.height, r.width, r.top, r.bottom]; }));
    for (const [name, high, wide, y0, y1] of parts) if (wide) { assert(high >= 34, `${w}: ${name} is ${high} px high`); assert(y0 >= bar.top && y1 <= bar.bottom, `${w}: ${name} is on a second line`); }
    assert.deepEqual(parts.filter(p => p[2]).map(p => p[0]), ['play', 'INPUT', 'shut', 'line'].sort((a, b) => parts.findIndex(p => p[0] === a) - parts.findIndex(p => p[0] === b)), 'what a phone shows');
    assert(parts.find(p => p[0] === 'INPUT')[2] >= 84, 'the slider is too short for a thumb');
    assert.match(await page.innerText('#forecast .line'), /^Forecast Sat 01:00: 11 °C · wind 12 kn \(Beaufort 4\)/); assert.equal(await page.evaluate(() => document.querySelector('#forecast .line').tabIndex), 0, 'the keyboard cannot scroll the line'); }
  const opening = await page.evaluate(() => {
    CARDS.weather(LAYERS.weather.items[0]);
    return [$('#forecast').getBoundingClientRect().bottom, $('#card').getBoundingClientRect().top];
  });
  assert(opening[0] <= opening[1], 'the card covers the slider before ResizeObserver runs: ' + opening);
  await page.waitForTimeout(300); assert(!hit(await box('#forecast'), await box('#card')), 'the card covers the slider'); assert((await box('#forecast')).top > 60); await page.click('#card .close');
  await page.click('#fold'); assert.equal(await page.isVisible('#forecast'), false, 'the open list of layers needs the room'); assert.equal((await sky(page)).hour, 6); await page.click('#fold'); assert.equal(await page.isVisible('#forecast'), true);
  for (const [w, h] of [[768, 1024], [1024, 768], [1280, 800], [1920, 1080]]) { await page.setViewportSize({width: w, height: h}); await page.waitForTimeout(300); await page.evaluate(() => CARDS.weather(LAYERS.weather.items[0])); await page.waitForTimeout(200);
    const bar = await box('#forecast'), clash = (await Promise.all(['#side', '#card', '#places', '#credit', '#light', '#look'].map(async q => hit(bar, await box(q)) && q))).filter(Boolean); assert.deepEqual(clash, [], `${w}x${h}: the slider lies on ${clash}`);
    assert(bar.left >= 0 && bar.right <= w && bar.height < 110, `${w}x${h}: ${JSON.stringify(bar)}`); assert.equal(await page.isVisible('#forecast output'), true); assert.equal(await page.isVisible('#forecast .now'), true); await page.click('#card .close'); }
});
T('forecast: a change of look keeps the hour, its labels, its rain and its haze', weatherOf({precipitation: k => k === 6 ? .5 : 0, pm10: () => 175}), async page => {
  await jump(page, NICOSIA); await sliderOpen(page); await hourOf(page, 6); let s = await sky(page); assert.deepEqual([s.falls, s.rain, s.haze], [true, .45, .65]);
  await page.locator('#look button', {hasText: 'Satellite'}).click(); await page.waitForFunction(() => ready && map.getLayer('forecast-sea') && map.getLayer('weather') && !!map.getRain() && !!map.getFog(), null, {timeout: 20000}); await hourOf(page, 6);
  s = await sky(page); assert.deepEqual([s.hour, s.falls, s.rain, s.haze, s.light, s.pressed], [6, true, .45, .65, 'night', '']); assert.match(s.fog.color, /^rgba\(92,72,54/); assert.equal((await page.evaluate(drawnLabels))[0].fc, 'forecast 01:00');
  await page.click('#forecast .now'); await hourOf(page, 0); s = await sky(page); assert.deepEqual([s.falls, s.fog, s.pressed], [false, null, 'Day']);
});

/* ---------- the daily layers (task M13): dams, earthquakes, shared bikes, rain radar, snow. Each test has saved answers in the shape that the source had on 31 December 2026, with made-up content.
   The page's clock stands at noon in Cyprus on Wednesday 20 January 2027 until a test moves it, so that "today" and "7 days ago" are the same at any hour of a run ---------- */
const {rgba, table} = require('./png.js');
const NOON = Date.parse('2027-01-20T10:00:00Z'), CLOCKED = `window.CLOCK = ${NOON}; Date.now = () => window.CLOCK;`, FAMAGUSTA = {center: [33.94, 35.12], zoom: 13, pitch: 0, bearing: 0};
const rowOf = (page, name) => page.evaluate(n => [...document.querySelectorAll('.layer')].find(b => b.querySelector('b').textContent === n).innerText.replace(/\s*\n\s*/g, ' | '), name);
const rowIs = (page, name, what) => page.waitForFunction(([n, w]) => new RegExp(w).test([...document.querySelectorAll('.layer')].find(b => b.querySelector('b').textContent === n).innerText.replace(/\s*\n\s*/g, ' | ')), [name, what.source], {timeout: 15000})
  .catch(async () => assert.fail(`the row "${name}" never said ${what}: ${await rowOf(page, name)}`));
const press = (page, name) => page.locator('.layer', {hasText: name}).click();
const moved = async (page, state, minutes) => { state.clock = await page.evaluate(m => (window.CLOCK += m * 60000), minutes); };      // the page's clock and the test's answers move together
const asks = (log, part) => log.asked.filter(u => u.includes(part)).length;
const propsOf = (page, id) => page.evaluate(id => map.getSource(id).serialize().data.features.map(f => f.properties), id);
const liveWith = dams => ({generated: new Date(NOON - 6e5).toISOString(), sources: [], flights: [], vessels: [], notams: [], navtex: [],
  ...(dams ? {dams: {credit: 'Water Development Department, Cyprus', url: 'https://dams.wdd.moa.gov.cy/', asked: new Date(NOON - 36e5).toISOString(), list: dams}} : {})});

/* dams: the collector's part of data/live.json, as collector/dams.py makes it */
const reading = (name, capacity, mcm, at = '2027-01-20') => ({name, capacity, mcm, at, lat: 34.7278, lon: 32.9181, before: {mcm: +(mcm / 5).toFixed(3), at: '2026-01'},
  months: Array.from({length: 13}, (_, i) => [new Date(Date.UTC(2026, i, 15)).toISOString().slice(0, 7), +(mcm / 5 + mcm * .8 * i / 12).toFixed(3)])});
const DAMS = [reading('Kouris', 115, 57.5), reading('Kalopanayiotis', .363, .363), reading('Achna', 6.8, .136), reading('Lefkara', 13.85, 2.77, '2027-01-19')];
T('dams: each lake at the level of its reading - full, half, a brown rim; the row names the day; the card has percent, volume, a year ago and a line of twelve months', {before: CLOCKED, calm: true, files: {'data/live.json': liveWith(DAMS), '3d/places.json': MADE_UP}}, async page => {
  await page.waitForFunction(() => ['Kouris', 'Kalopanayiotis', 'Achna', 'Lefkara'].every(n => LAYERS.dams.water(n) != null), null, {timeout: 30000});
  const share = n => page.evaluate(n => LAYERS.dams.water(n), n), half = await share('Kouris'), low = await share('Achna'), fifth = await share('Lefkara');
  assert.equal(await share('Kalopanayiotis'), 1, 'a full lake is its outline'); assert(half > .5 && half < .85, 'half the volume covers ' + half + ' of the full lake'); assert(low > 0 && low < .15, 'a lake at 2 % covers ' + low); assert(fifth > low && fifth < half, 'a fifth covers ' + fifth);
  assert.equal(await rowOf(page, 'Dams'), 'Dams | 45 % full on Wed 20 Jan, today | 4');
  const drawn = await page.evaluate(() => { const data = id => map.getSource(id).serialize().data.features, box = f => { const c = f.geometry.coordinates.flat(f.geometry.type === 'MultiPolygon' ? 2 : 1), x = c.map(p => p[0]), y = c.map(p => p[1]); return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]; };
    const water = data('dams-water'), beds = data('dams-bed'), of = (list, n) => list.filter(f => f.properties.name === n);
    return {water: water.map(f => f.properties.name), lakes: new Set(beds.map(f => f.properties.name)).size, known: beds.filter(f => f.properties.known).map(f => f.properties.name), kouris: [box(of(water, 'Kouris')[0]), box(of(beds, 'Kouris')[0])],
      full: JSON.stringify(of(water, 'Kalopanayiotis')[0].geometry.coordinates) === JSON.stringify(LAYERS.dams.items.find(d => d.name === 'Kalopanayiotis').shape.polys), labels: data('dams').map(f => f.properties.text)}; });
  assert.deepEqual(drawn.water.sort(), ['Achna', 'Kalopanayiotis', 'Kouris', 'Lefkara']); assert.equal(drawn.lakes, 21, 'every lake of the list has its outline'); assert.deepEqual([...new Set(drawn.known)].sort(), ['Achna', 'Kalopanayiotis', 'Kouris', 'Lefkara']); assert(drawn.full);
  const [w, b] = drawn.kouris, m = .0004; assert(w[0] >= b[0] - m && w[1] >= b[1] - m && w[2] <= b[2] + m && w[3] <= b[3] + m, 'the water lies outside the full lake: ' + drawn.kouris); assert(w[2] - w[0] < b[2] - b[0] || w[3] - w[1] < b[3] - b[1], 'half a lake is as large as the full one');
  for (const t of ['Kouris 50 %', 'Kalopanayiotis 100 %', 'Achna 2 %', 'Lefkara 20 %', 'Evretou']) assert(drawn.labels.includes(t), t + ' is not among ' + drawn.labels);
  const spot = await page.evaluate(() => { const d = LAYERS.dams.items.find(d => d.name === 'Kouris'); return [d.lon, d.lat]; });
  await jump(page, {center: spot, zoom: 12.5, pitch: 0, bearing: 0}); await page.mouse.click(...await at(page, ...spot)); let t = (await cardText(page) || '').replace(/\s*\n\s*/g, ' | ');
  assert.match(t, /^× \| Kouris dam \| Reservoir, 50 % full on Wed 20 Jan 2027, today \| Stored \| 57\.5 million m³ of 115\.0 \| A year ago \| 10 %, 11\.5 million m³, at the last reading of January 2026 \| Twelve months \| 10 % at the end of January 2026, 10 % at the lowest, 50 % at the highest \| Collected \| 60 min ago \| Source \| Water Development Department, dams\.wdd\.moa\.gov\.cy \| Lake \| © OpenStreetMap contributors, way\/4742267/);
  assert.match(t, /drawn for the eye: an estimate from the outline of the full lake, not a survey/);
  assert.deepEqual(await page.evaluate(() => { const l = document.querySelector('#card svg.dam-line'); return [l.querySelector('polyline').getAttribute('points').split(' ').length, l.getAttribute('aria-label'), document.querySelectorAll('#card img, #card script').length]; }), [13, 'Share of the full lake at the end of each month, January 2026 to January 2027', 0]);
  await page.evaluate(() => CARDS.dams(LAYERS.dams.items.find(d => d.name === 'Lefkara'))); assert.match(await cardText(page), /20 % full on Tue 19 Jan 2027, yesterday/);
  // the credit: in the map's own credits, as for the other sources of data/live.json, while the layer is on
  const credits = () => page.evaluate(() => { const c = document.querySelector('.mapboxgl-ctrl-attrib'); return [c.textContent, [...c.querySelectorAll('a')].map(a => a.href).filter(h => /wdd/.test(h)).join()]; });
  await page.waitForFunction(() => /Dams: Water Development Department\. Lakes: © OpenStreetMap contributors, ODbL/.test(document.querySelector('.mapboxgl-ctrl-attrib').textContent), null, {timeout: 10000}).catch(async () => assert.fail('no credit for the dams: ' + (await credits())[0]));
  assert.equal((await credits())[1], 'https://dams.wdd.moa.gov.cy/'); assert.equal(await page.locator('.mapboxgl-ctrl-attrib').isVisible(), true);
  await loaded(page); assert.deepEqual(await ask(page, 'kouris'), ['Kouris dam | Dam, 50 % full on Wed 20 Jan, today']); assert.deepEqual(await ask(page, 'Τεχνητή Λίμνη Κούρρη'), ['Kouris dam | Dam, 50 % full on Wed 20 Jan, today']); assert.deepEqual(await ask(page, 'evretou dam'), ['Evretou dam | Dam']);
  await page.keyboard.press('Enter'); await page.waitForTimeout(600); assert.match(await cardText(page), /Evretou dam\s+Reservoir: no reading from the Water Development Department[\s\S]*The outline is the full lake\./);
  await page.locator('#look button', {hasText: 'Satellite'}).click(); await page.waitForFunction(() => ready && ['dams-bed', 'dams-water', 'dams-rim', 'dams'].every(id => map.getLayer(id)) && map.getSource('dams-water').serialize().data.features.length === 4, null, {timeout: 20000});
});
T('dams: a reading a week old says so; a lake without a reading is an outline; no readings, no data and a broken reading are said plainly', {before: CLOCKED, files: {'data/live.json': liveWith([reading('Kouris', 115, 57.5, '2027-01-13')])}}, async page => {
  await page.waitForFunction(() => LAYERS.dams.water('Kouris') != null, null, {timeout: 30000});
  assert.equal(await rowOf(page, 'Dams'), 'Dams | 50 % full on Wed 13 Jan, 7 days ago | 1'); await page.evaluate(() => CARDS.dams(LAYERS.dams.items.find(d => d.name === 'Kouris'))); assert.match(await cardText(page), /Reservoir, 50 % full on Wed 13 Jan 2027, 7 days ago/);
  assert.deepEqual((await propsOf(page, 'dams-water')).map(p => p.name), ['Kouris']); assert.deepEqual((await propsOf(page, 'dams-bed')).find(p => p.name === 'Evretou').known, false);
  const said = async change => { await page.evaluate(change); await page.evaluate(() => refresh('dams')); return [await rowOf(page, 'Dams'), (await propsOf(page, 'dams-water')).length, (await propsOf(page, 'dams-bed')).filter(p => p.known).length]; };
  assert.deepEqual(await said(() => { live.dams.list = [{name: 'Kouris', capacity: 115, mcm: 'much', at: '2027-01-20'}, {name: 'Achna', capacity: 0, mcm: 1, at: '2027-01-20'}, {name: 'Lefkara', capacity: 13.85, mcm: 2, at: '20/01/2027'}, {name: 'Evretou', capacity: 24, mcm: -1, at: '2027-01-20'}, null]; }),
    ['Dams | no readings from the Water Development Department', 0, 0], 'a reading without a number, a capacity, a day');
  assert.deepEqual(await said(() => { live.dams.list = []; }), ['Dams | no readings from the Water Development Department', 0, 0]); assert.deepEqual(await said(() => { delete live.dams; }), ['Dams | no readings from the Water Development Department', 0, 0]);
  assert.deepEqual(await said(() => { live = null; LAYERS.aircraft.lost = true; }), ['Dams | not available', 0, 0]); assert.equal((await propsOf(page, 'dams-bed')).length >= 21, true, 'the outlines stay');
});
T('dams: without the list of lakes the row says that it is not available', {before: CLOCKED, files: {'data/live.json': liveWith(DAMS), '3d/dams.json': 'no list'}}, async page => { assert.equal(await rowOf(page, 'Dams'), 'Dams | not available'); assert.deepEqual(await propsOf(page, 'dams-bed'), []); });

/* earthquakes: the answer of seismicportal.eu */
const quake = (id, lon, lat, mag, depth, days, auth = 'GSD', magtype = 'ml') => ({type: 'Feature', id, geometry: {type: 'Point', coordinates: [lon, lat, -depth]}, properties: {source_id: '2110541', source_catalog: 'EMSC-RTS',
  lastupdate: new Date(NOON - days * 864e5 + 9e5).toISOString(), time: new Date(NOON - days * 864e5).toISOString(), flynn_region: 'CYPRUS REGION', lat, lon, depth, evtype: 'ke', auth, mag, magtype, unid: id}});
const QUAKES = {type: 'FeatureCollection', metadata: {count: 6}, features: [quake('today', 32.7, 34.9, 4.1, 30, 0), quake('week', 33.5, 34.6, 1.4, 5, 7, 'KOERI'), quake('month', 34.2, 35.5, 2.6, 57, 29, 'XYZ <b>', 'mw'),
  quake('far', 20, 40, 5, 10, 1), quake('odd', 33, 35, 'big', 10, 1), quake('older', 33, 35, 3, 10, 31)]};
T('earthquakes: off until switched on; a ring as wide as it was strong, paler with age, its depth under the ground from the side; the card says who measured it and that this is no warning service', {before: CLOCKED, files: {'data/live.json': liveWith()}, daily: kind => kind === 'quakes' ? QUAKES : null}, async (page, log) => {
  assert.equal(asks(log, 'seismicportal'), 0, 'asked before the layer was switched on'); assert.equal(await rowOf(page, 'Earthquakes'), 'Earthquakes | the last 30 days · not a warning service');
  const idle = () => page.evaluate(() => [!!map.getLayer('quakes-depth'), document.querySelector('#quake-depths').hidden]); assert.deepEqual(await idle(), [false, true], 'while it is off the layer has a part in every picture of the map');
  await press(page, 'Earthquakes'); assert.deepEqual(await idle(), [true, false]); await rowIs(page, 'Earthquakes', /^Earthquakes \| last 30 days, asked now · not a warning service \| 3$/); assert.equal(asks(log, 'seismicportal'), 1);
  assert.match(log.asked.find(u => u.includes('seismicportal')), /fdsnws\/event\/1\/query$/);
  const rings = Object.fromEntries((await page.evaluate(() => map.getSource('quakes').serialize().data.features.map(f => [LAYERS.quakes.items[f.properties.i].id, f.properties]))));
  assert(rings.today.r > rings.month.r && rings.month.r > rings.week.r && rings.today.r > 3 * rings.week.r, 'how wide: ' + JSON.stringify(rings)); assert.equal(rings.today.pale, 1); assert(Math.abs(rings.week.pale - .825) < .01 && Math.abs(rings.month.pale - .275) < .01, 'how pale: ' + JSON.stringify(rings));
  const card = async id => { await page.evaluate(id => CARDS.quakes(LAYERS.quakes.items.find(q => q.id === id)), id); return (await cardText(page)).replace(/\s*\n\s*/g, ' | '); };
  let t = await card('today'); assert.match(t, /^× \| Magnitude 4\.1 \| Earthquake, Cyprus Region \| When \| 20 Jan, 12:00, now \| Depth \| 30 km under the ground \| Magnitude \| 4\.1 \(ML, local magnitude\) \| Measured by \| Geological Survey Department, Cyprus \(GSD\) \| Place \| 34\.90° N, 32\.70° E \| Last revised \| 20 Jan, 12:15 \| Collected by \| EMSC-CSEM SeismicPortal, CC BY 4\.0 \| Asked \| now \|/);
  assert.match(t, /Place, depth and magnitude are often revised later\. This page is not a warning service and gives no advice\.$/); assert(!/alert|alarm|take cover|evacuat/i.test(t), 'advice on the card');
  t = await card('week'); assert.match(t, /13 Jan, 12:00, 7 days ago \| Depth \| 5\.0 km under the ground .* Kandilli Observatory/); t = await card('month'); assert.match(t, /2\.6 \(Mw, moment magnitude\) \| Measured by \| XYZ <b> \|/, 'an institute that the page does not know stands as the EMSC names it');
  await jump(page, {center: [32.7, 34.9], zoom: 9, pitch: 0, bearing: 0}); await page.mouse.click(...await at(page, 32.7, 34.9)); assert.match(await cardText(page) || '', /Magnitude 4\.1/); await page.click('#card .close');
  // the depth: from above a point under the ring, from the side a line downwards, longer for a deeper one
  const stems = async o => { await jump(page, o); await page.evaluate(() => new Promise(r => { map.once('render', () => requestAnimationFrame(r)); map.triggerRepaint(); })); return page.evaluate(() => { const c = document.querySelector('#quake-depths'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let ink = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) ink++;
    return {ink, lines: Object.fromEntries(LAYERS.quakes.stems().map(s => [s.id, [Math.hypot(s.bottom[0] - s.top[0], s.bottom[1] - s.top[1]), s.bottom[1] - s.top[1]]]))}; }); };
  let s = await stems({center: [32.7, 34.9], zoom: 8, pitch: 0, bearing: 0}); assert.equal(Object.keys(s.lines).length, 3); assert(s.lines.today[0] < 2, 'from straight above, in the middle of the view: ' + JSON.stringify(s.lines));
  s = await stems({center: [33.4, 35.0], zoom: 8, pitch: 70, bearing: 0});
  assert(s.lines.month[0] > s.lines.today[0] && s.lines.today[0] > s.lines.week[0] && s.lines.week[0] > 8 && s.lines.today[0] > 50, 'from the side: ' + JSON.stringify(s.lines)); assert(Object.values(s.lines).every(l => l[1] > 0), 'a depth points upwards'); assert(s.ink > 50, 'no line is drawn');
  const scale = s.lines.today[0] / s.lines.week[0]; assert(scale > 3 && scale < 12, '30 km and 5 km are not to one scale: ' + JSON.stringify(s.lines));
  assert.match(await page.innerText('#credit'), /Earthquakes: EMSC-CSEM SeismicPortal/); assert.equal(await page.locator('#credit a', {hasText: 'EMSC-CSEM SeismicPortal'}).getAttribute('href'), 'https://www.seismicportal.eu/');
  await page.locator('#look button', {hasText: 'Satellite'}).click(); await page.waitForFunction(() => ready && map.getLayer('quakes') && map.getLayer('quakes-depth') && map.getSource('quakes').serialize().data.features.length === 3, null, {timeout: 20000});
  await press(page, 'Earthquakes'); await page.evaluate(() => new Promise(r => { map.once('render', () => requestAnimationFrame(r)); map.triggerRepaint(); })); assert.deepEqual(await page.evaluate(() => [LAYERS.quakes.stems().length, map.getLayoutProperty('quakes', 'visibility')]), [0, 'none'], 'switched off, the lines stay'); assert.deepEqual(await idle(), [false, true]);
  assert(!/EMSC/.test(await page.innerText('#credit').catch(() => '')), 'the credit of a layer that is off');
});
const EQ = {answer: 204, n: 0};
T('earthquakes: none in 30 days is an answer without a body; asked once an hour and not while the tab is hidden; an answer that fails says so and keeps the rings', {before: CLOCKED, files: {'data/live.json': liveWith()}, daily: kind => kind === 'quakes' ? (EQ.n++, EQ.answer) : null}, async (page, log) => {
  await press(page, 'Earthquakes'); await rowIs(page, 'Earthquakes', /^Earthquakes \| last 30 days, asked now · not a warning service \| 0$/); assert.deepEqual(await propsOf(page, 'quakes'), []);
  EQ.answer = QUAKES; await moved(page, EQ, 30); await tab(page, false); await page.waitForTimeout(400); assert.equal(EQ.n, 1, 'asked again after half an hour');
  await moved(page, EQ, 31); await tab(page, false); await rowIs(page, 'Earthquakes', /asked now · not a warning service \| 3$/); assert.equal(EQ.n, 2);
  await tab(page, true); await moved(page, EQ, 61); await tab(page, true); await page.waitForTimeout(400); assert.equal(EQ.n, 2, 'asked while the tab was hidden');
  EQ.answer = 500; await tab(page, false); await rowIs(page, 'Earthquakes', /^Earthquakes \| last 30 days, asked 61 min ago; the EMSC did not answer now · not a warning service \| 3$/); assert.equal(EQ.n, 3); assert.equal((await propsOf(page, 'quakes')).length, 3);
  await moved(page, EQ, 10); await tab(page, false); await page.waitForTimeout(400); assert.equal(EQ.n, 3, 'after an answer that failed it waits an hour as well');
  const other = log.errors.filter(e => !/500/.test(e)); log.errors.length = 0; log.errors.push(...other);       // that the EMSC answers 500 is what this test is about
});

/* shared bikes: nextbike's feed. gbfs.json lists the addresses, station_information the places, station_status the numbers */
const NEXTBIKE = 'https://gbfs.nextbike.net/maps/gbfs/v2/nextbike_cy/', feedsOf = lang => ({feeds: ['system_information', 'station_information', 'station_status', 'free_bike_status'].map(name => ({name, url: `${NEXTBIKE}${lang}/${name}.json`}))});
const STATIONS = [{station_id: '115696', name: 'Old Port', short_name: '6767', lat: 34.671935, lon: 33.043393, region_id: '190', is_virtual_station: false, capacity: 20}, {station_id: '2', name: 'Test <i>Square</i>', short_name: '6001', lat: 34.68, lon: 33.05},
  {station_id: '3', name: 'Empty Stand', lat: 34.69, lon: 33.06}, {station_id: '4', name: 'Taken Away', lat: 34.7, lon: 33.07}, {station_id: '5', name: 'Leipzig', lat: 51.33, lon: 12.37}, {station_id: '6', name: 'No place'}];
const bikesOf = B => (kind, u) => {
  if (kind !== 'bikes') return null;
  const name = /(\w+)\.json/.exec(u)[1], t = Math.floor((B.at ?? B.clock ?? NOON) / 1000); B[name] = (B[name] || 0) + 1;
  if (B.down?.includes(name)) return null;
  if (name === 'gbfs') return {last_updated: t, ttl: 60, version: '2.3', data: {el: feedsOf('el'), en: feedsOf('en')}};
  if (name === 'station_information') return {last_updated: t, ttl: 60, version: '2.3', data: {stations: B.stations ?? STATIONS}};
  return {last_updated: t, ttl: 60, version: '2.3', data: {stations: Object.entries(B.counts ?? {115696: 15, 2: 3, 3: 0, 4: 2, 5: 9}).map(([id, n]) => ({station_id: id, num_bikes_available: n, vehicle_types_available: [{vehicle_type_id: '416', count: n}],
    ...(id === '115696' ? {num_docks_available: 5} : {}), is_installed: id !== '4', is_renting: id !== '2', is_returning: true, last_reported: t - 120}))}};
};
const B1 = {}, B2 = {};
T('shared bikes: off until switched on; a station shows as many small bikes as stand there, up to eight; the card has the number', {before: CLOCKED, calm: true, files: {'data/live.json': liveWith(), '3d/places.json': MADE_UP}, daily: bikesOf(B1)}, async (page, log) => {
  assert.equal(asks(log, 'nextbike'), 0, 'asked before the layer was switched on'); assert.equal(await rowOf(page, 'Shared bikes'), 'Shared bikes | nextbike Cyprus, as many as stand there now');
  await press(page, 'Shared bikes'); await rowIs(page, 'Shared bikes', /^Shared bikes \| now \| 3$/); assert.deepEqual([B1.gbfs, B1.station_information, B1.station_status], [1, 1, 1]);
  assert.deepEqual((await propsOf(page, 'bikes')).map(p => [p.name, p.icon, p.text, p.has]), [['Old Port', 'bikes-8', '15', 1], ['Test <i>Square</i>', 'bikes-3', '', 1], ['Empty Stand', 'bikes-0', '', 0]]);
  // the pictures: the strokes of the small bikes are of one colour, so their pixels can be counted
  const ink = await page.evaluate(() => [0, 1, 3, 4, 5, 8].map(n => { const p = LAYERS.bikes.plate(n), d = p.data; let k = 0; for (let i = 0; i < d.length; i += 4) if (d[i] === 16 && d[i + 1] === 38 && d[i + 2] === 26 && d[i + 3] === 255) k++; return [k, p.width, p.height]; }));
  assert.equal(ink[0][0], 0, 'bikes at an empty station'); assert(ink[1][0] > 20, 'one bike is hardly drawn: ' + ink[1]); for (const [i, n] of [[2, 3], [3, 4], [4, 5], [5, 8]]) assert(Math.abs(ink[i][0] / ink[1][0] - n) < n * .12, `${n} bikes are not ${n} times one bike: ${JSON.stringify(ink)}`);
  assert(ink[2][1] > ink[1][1] && ink[4][2] > ink[3][2] && ink[5][1] === ink[3][1], 'four to a row, then a second row: ' + JSON.stringify(ink)); assert(await page.evaluate(() => [...Array(9).keys(), 'unknown'].every(n => map.hasImage('bikes-' + n))));
  assert.deepEqual(await page.evaluate(() => [map.getLayer('bikes').minzoom, map.getLayer('bikes-dot').maxzoom]), [13, 13]);
  await jump(page, {center: [33.043393, 34.671935], zoom: 16, pitch: 0, bearing: 0}); await page.mouse.click(...await at(page, 33.043393, 34.671935));
  assert.equal((await cardText(page) || '').replace(/\s*\n\s*/g, ' | '), '× | Old Port | Shared bike station, nextbike | Bikes there | 15 | Free places | 5 of 20 | Station | 6767 | Reported | 2 min ago | Source | nextbike Cyprus, open feed (GBFS), CC0 | Bikes that stand at the station. A bike on the road is not on this map.');
  await page.evaluate(() => CARDS.bikes(LAYERS.bikes.items[1])); const t = await cardText(page); assert(t.includes('Test <i>Square</i>')); assert.match(t, /Bikes there\s+3\s+Station\s+6001\s+Renting\s+not renting now/); assert.equal(await page.locator('#card i').count(), 0, 'a name from outside became markup');
  assert.match(await page.innerText('#credit'), /Bikes: nextbike Cyprus/); await loaded(page); assert.deepEqual(await ask(page, 'old port'), ['Old Port | Shared bike station, 15 bikes']); assert.deepEqual(await ask(page, '6001'), ['Test <i>Square</i> | Shared bike station, 3 bikes']);
  await page.locator('#look button', {hasText: 'Satellite'}).click(); await page.waitForFunction(() => ready && map.getLayer('bikes') && map.hasImage('bikes-8') && map.getSource('bikes').serialize().data.features.length === 3, null, {timeout: 20000});
});
T('shared bikes: asked once a minute and not while the tab is hidden; numbers that fail, numbers a week old and an empty list are said plainly', {before: CLOCKED, files: {'data/live.json': liveWith()}, daily: bikesOf(B2)}, async page => {
  await press(page, 'Shared bikes'); await rowIs(page, 'Shared bikes', /^Shared bikes \| now \| 3$/);
  await moved(page, B2, .5); await tab(page, false); await page.waitForTimeout(400); assert.equal(B2.station_status, 1, 'asked again after half a minute');
  B2.counts = {115696: 7, 2: 1, 3: 4}; await moved(page, B2, 1); await tab(page, false); await page.waitForFunction(() => LAYERS.bikes.items[2]?.n === 4, null, {timeout: 10000}); assert.deepEqual([B2.gbfs, B2.station_information, B2.station_status], [1, 1, 2], 'the places are asked once an hour');
  assert.deepEqual((await propsOf(page, 'bikes')).map(p => p.icon), ['bikes-7', 'bikes-1', 'bikes-4', 'bikes-unknown'], 'a station without a number says so');
  await tab(page, true); await moved(page, B2, 5); await tab(page, true); await page.waitForTimeout(400); assert.equal(B2.station_status, 2, 'asked while the tab was hidden');
  B2.down = ['station_status']; await tab(page, false); await rowIs(page, 'Shared bikes', /^Shared bikes \| 12 bikes 5 min ago; nextbike did not answer now \| 4$/); assert.equal(B2.station_status, 3);
  await moved(page, B2, 11); await tab(page, false); await rowIs(page, 'Shared bikes', /^Shared bikes \| the stations only: the last numbers are of Wed 20 Jan, today \| 4$/); assert.deepEqual([...new Set((await propsOf(page, 'bikes')).map(p => p.icon + p.has))], ['bikes-unknown-1']);
  await page.evaluate(() => CARDS.bikes(LAYERS.bikes.items[0])); assert.match(await cardText(page), /Bikes there\s+not known now[\s\S]*The last numbers are too old to show\./);
  B2.down = null; B2.at = NOON - 7 * 864e5; await moved(page, B2, 2); await tab(page, false); await rowIs(page, 'Shared bikes', /^Shared bikes \| the stations only: the last numbers are of Wed 13 Jan, 7 days ago \| 4$/);
  B2.at = undefined; B2.stations = []; await moved(page, B2, 61); await tab(page, false); await rowIs(page, 'Shared bikes', /^Shared bikes \| nextbike lists no station now \| 0$/); assert.equal(B2.station_information, 2); assert.deepEqual(await propsOf(page, 'bikes'), []);
});

/* rain radar: RainViewer's list of the last two hours, and its tiles. West of 33.75° E the made-up radar has rain, east of it an echo too faint to count */
const radarList = (newest, n = 13) => ({version: '2.0', generated: Math.floor(newest / 1000), host: 'https://tilecache.rainviewer.com', radar: {past: Array.from({length: n}, (_, i) => { const t = Math.floor(newest / 1000) - (n - 1 - i) * 600; return {time: t, path: '/v2/radar/' + t.toString(16)}; }), nowcast: []}, satellite: {infrared: []}});
const WET = rgba(256, 256, () => [40, 120, 220, 200]), FAINT = rgba(256, 256, () => [102, 99, 90, 25]), DRY = rgba(256, 256, () => [0, 0, 0, 0]);
const radarOf = R => (kind, u) => kind === 'radar' ? (R.lists = (R.lists || 0) + 1, R.down ? null : R.empty ? radarList(0, 0) : radarList((R.clock ?? NOON) - (R.age ?? 6) * 60000))
  : kind === 'radar-tile' ? ((R.tiles ||= []).push(u), R.dry ? DRY : /\/256\/7\/75\/50\//.test(u) ? WET : /\/256\/7\/76\/50\//.test(u) ? FAINT : DRY) : null;
const R1 = {}, R2 = {};
T('rain radar: off until switched on; the newest picture as a soft layer; the row and the line say how old it is; play goes through the two hours; drops fall only where the radar has rain', {before: CLOCKED, files: {'data/live.json': liveWith()}, daily: radarOf(R1)}, async (page, log) => {
  assert.equal(asks(log, 'rainviewer'), 0, 'asked before the layer was switched on'); assert.equal(await rowOf(page, 'Rain radar'), 'Rain radar | the last two hours'); assert.equal(await page.isVisible('#radar'), false);
  await press(page, 'Rain radar'); await rowIs(page, 'Rain radar', /^Rain radar \| picture of 11:54, 6 min ago( \|)?$/); assert.equal(R1.lists, 1);
  const state = () => page.evaluate(() => { const L = LAYERS.radar, f = L.frames(); return {n: f.length, shown: L.shown(), layers: L.ids.length, seen: f.filter(x => map.getLayer(x.id) && map.getPaintProperty(x.id, 'raster-opacity') > 0).map(x => f.indexOf(x)),
    source: map.getStyle().sources[f.at(-1).id], said: document.querySelector('#radar output').textContent, label: document.querySelector('#radar .play').ariaLabel}; });
  let s = await state(); assert.deepEqual([s.n, s.shown, s.layers, s.seen], [13, 12, 1, [12]], 'only the newest picture is asked for'); assert.equal(s.said, '11:54 · 6 min ago'); assert.equal(s.label, 'Play the last two hours');
  assert.match(s.source.tiles[0], /^https:\/\/tilecache\.rainviewer\.com\/v2\/radar\/[0-9a-f]+\/256\/\{z\}\/\{x\}\/\{y\}\/2\/1_1\.png$/); assert.equal(s.source.maxzoom, 7);
  assert.equal(await page.isVisible('#radar'), true); assert.equal(await page.locator('#radar a').getAttribute('href'), 'https://www.rainviewer.com/'); assert.match(await page.innerText('#credit'), /Radar: RainViewer/); assert.equal(await page.locator('#credit a', {hasText: 'RainViewer'}).getAttribute('href'), 'https://www.rainviewer.com/');
  await jump(page, NICOSIA); await page.waitForFunction(() => !!map.getRain(), null, {timeout: 10000}).catch(() => assert.fail('no drops where the radar has rain')); assert.equal(await page.evaluate(() => LAYERS.radar.rain()), true);
  await jump(page, FAMAGUSTA); await page.waitForFunction(() => !map.getRain(), null, {timeout: 10000}).catch(() => assert.fail('drops where the radar has only a faint echo')); assert.equal(await page.evaluate(() => LAYERS.radar.rain()), false);
  // play: all thirteen pictures, one after the other, and it ends on the newest
  await page.evaluate(() => { LAYERS.radar.pace = .25; window.went = [LAYERS.radar.shown()]; window.watch = setInterval(() => { const k = LAYERS.radar.shown(); if (window.went.at(-1) !== k) window.went.push(k); }, 10); });
  await page.click('#radar .play'); await page.waitForFunction(() => window.went.length > 3 && !LAYERS.radar.playing, null, {timeout: 30000}); s = await state(); const went = await page.evaluate(() => window.went);
  assert.deepEqual(went, [12, ...Array.from({length: 13}, (_, i) => i)], 'the pictures it went through: ' + went); assert.deepEqual([s.shown, s.layers, s.seen, s.label], [12, 13, [12], 'Play the last two hours']);
  await page.evaluate(() => { const i = document.querySelector('#radar input'); i.value = 0; i.dispatchEvent(new Event('input')); }); s = await state(); assert.deepEqual([s.shown, s.seen, s.said], [0, [0], '09:54 · 2 h ago']); assert.match(await rowOf(page, 'Rain radar'), /picture of 11:54, 6 min ago/, 'the row is about the newest picture');
  await page.focus('#radar input'); await page.keyboard.press('Escape'); assert.equal((await state()).shown, 12);
  await page.locator('#look button', {hasText: 'Satellite'}).click(); await page.waitForFunction(() => ready && map.getLayer('aircraft') && LAYERS.radar.ids.length === 1 && map.getLayer(LAYERS.radar.frames().at(-1).id), null, {timeout: 20000}); assert.deepEqual((await state()).seen, [12]);
  await jump(page, NICOSIA); await page.waitForFunction(() => !!map.getRain(), null, {timeout: 10000}); await press(page, 'Rain radar');
  assert.deepEqual(await page.evaluate(() => [document.querySelector('#radar').hidden, !!map.getRain(), LAYERS.radar.rain(), LAYERS.radar.ids.map(id => map.getLayoutProperty(id, 'visibility')).join()]), [true, false, undefined, 'none']);
  assert(!/RainViewer/.test(await page.evaluate(() => document.querySelector('#credit').textContent)), 'the credit of a layer that is off');
});
T('rain radar: asked once in ten minutes and not while the tab is hidden; an old picture has no drops, one a week old is not shown; an empty list and a list that fails are said plainly', {before: CLOCKED, files: {'data/live.json': liveWith()}, daily: radarOf(R2)}, async page => {
  await jump(page, NICOSIA); await press(page, 'Rain radar'); await rowIs(page, 'Rain radar', /picture of 11:54, 6 min ago/); await page.waitForFunction(() => !!map.getRain(), null, {timeout: 10000});
  await moved(page, R2, 5); await tab(page, false); await page.waitForTimeout(400); assert.equal(R2.lists, 1, 'asked again after five minutes');
  await moved(page, R2, 6); await tab(page, false); await rowIs(page, 'Rain radar', /picture of 12:05, 6 min ago/); assert.equal(R2.lists, 2);
  await tab(page, true); await moved(page, R2, 11); await tab(page, true); await page.waitForTimeout(400); assert.equal(R2.lists, 2, 'asked while the tab was hidden');
  R2.down = true; await tab(page, false); await rowIs(page, 'Rain radar', /^Rain radar \| picture of 12:05, 17 min ago; RainViewer did not answer now/); assert.equal(R2.lists, 3); assert.equal(await page.evaluate(() => LAYERS.radar.ids.length), 1, 'the last picture stays');
  R2.down = false; R2.age = 45; await moved(page, R2, 11); await tab(page, false); await rowIs(page, 'Rain radar', /^Rain radar \| picture of 11:48, 45 min ago: too old for rain drops/);
  await page.waitForFunction(() => !map.getRain(), null, {timeout: 10000}).catch(() => assert.fail('drops from a picture that is 45 minutes old')); assert.deepEqual(await page.evaluate(() => [LAYERS.radar.rain(), LAYERS.radar.ids.length, document.querySelector('#radar').hidden]), [undefined, 1, false]);
  R2.age = 7 * 1440; await moved(page, R2, 11); await tab(page, false); await rowIs(page, 'Rain radar', /^Rain radar \| not shown: the newest picture is of Wed 13 Jan, 7 days ago/);
  assert.deepEqual(await page.evaluate(() => [LAYERS.radar.ids.length, document.querySelector('#radar').hidden, Object.keys(map.getStyle().sources).filter(id => id.startsWith('radar-')).length]), [0, true, 0]);
  R2.empty = true; await moved(page, R2, 11); await tab(page, false); await rowIs(page, 'Rain radar', /^Rain radar \| RainViewer has no picture now/); assert.equal(await page.isVisible('#radar'), false);
});

/* snow: one tile of NASA GIBS for each day, a PNG with a colour table. 0 is bare ground that was seen, 1 to 100 the snow index, then cloud, sea, lake and "nothing yet" */
const SNOW_TABLE = [[0, 255, 0, 0], ...Array.from({length: 100}, (_, i) => [240, 240 - Math.floor(i / 10) * 12, 128 + i % 10, 255]), [0, 191, 255, 0], [35, 35, 117, 0], [0, 0, 255, 0], [255, 255, 255, 0]], CLOUD = 101, SEA = 102, NOTHING = 104;
const pixel = (lon, lat) => [Math.floor(((lon + 180) / 360 * 256 - 151) * 256), Math.floor(((1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * 256 - 101) * 256)];
const OLYMPUS = pixel(32.863, 34.936), CHALK = pixel(33.0, 34.9), RANGE = pixel(33.5, 35.3), near = (x, y, p, r) => Math.hypot(x - p[0], y - p[1]) < r, BLOB = Array.from({length: 81}, (_, i) => Math.hypot(i % 9 - 4, Math.floor(i / 9) - 4) < 3.5).filter(Boolean).length;
const SNOW_DAY = {     // Olympus has snow; one pale pixel of chalk has a low index; the Kyrenia range, outside the box, has a patch that must not be drawn
  snowy: table(256, 256, SNOW_TABLE, (x, y) => y > 200 ? SEA : near(x, y, OLYMPUS, 3.5) ? 60 : x === CHALK[0] && y === CHALK[1] ? 12 : near(x, y, RANGE, 3) ? 80 : 0),
  bare: table(256, 256, SNOW_TABLE, (x, y) => y > 200 ? SEA : near(x, y, RANGE, 3) ? 80 : 0), cloud: table(256, 256, SNOW_TABLE, (x, y) => y > 200 ? SEA : CLOUD), nothing: table(256, 256, SNOW_TABLE, (x, y) => y > 200 ? SEA : NOTHING),
  partly: table(256, 256, SNOW_TABLE, (x, y) => y > 200 ? SEA : x < OLYMPUS[0] ? CLOUD : near(x, y, OLYMPUS, 3.5) ? 60 : 0), other: rgba(256, 256, () => [255, 255, 255, 255])};
const snowOf = S => (kind, u) => {
  if (kind !== 'snow') return null;
  const n = Math.round((Date.parse(new Date(S.clock ?? NOON).toISOString().slice(0, 10)) - Date.parse(/default\/(\d{4}-\d\d-\d\d)\/GoogleMapsCompatible_Level8\/8\/101\/151\.png$/.exec(u)[1])) / 864e5), k = S.days[n] ?? 'cloud';
  (S.asked ||= []).push(n); return k === 'down' ? null : k === 'missing' ? 404 : SNOW_DAY[k];
};
const S1 = {days: {0: 'cloud', 1: 'nothing', 2: 'snowy'}}, S2 = {days: {0: 'bare'}}, S3 = {days: {0: 'partly', 1: 'other', 3: 'missing', 5: 'down'}};
T('snow: off until switched on; the last clear day whitens Troodos where its picture has snow, and the row names the day', {before: CLOCKED, files: {'data/live.json': liveWith()}, daily: snowOf(S1)}, async (page, log) => {
  assert.equal(asks(log, 'gibs.earthdata'), 0, 'asked before the layer was switched on'); assert.equal(await rowOf(page, 'Snow on Troodos'), 'Snow on Troodos | where the last clear day had it');
  await press(page, 'Snow on Troodos'); await rowIs(page, 'Snow on Troodos', /^Snow on Troodos \| Mon 18 Jan, 2 days ago: snow on about 9 km²; cloud since( \|)?$/); assert.deepEqual(S1.asked, [0, 1, 2], 'today, yesterday, the day before: then it has a clear day');
  const seen = await page.evaluate(() => LAYERS.snow.seen()); assert.deepEqual([seen.day, seen.snow, seen.drawn, seen.missed], ['2027-01-18', BLOB, true, 0]); assert(Math.abs(seen.km2 - BLOB * .251) < .1, 'square kilometres: ' + seen.km2);
  assert.deepEqual(seen.tried.map(t => [t.day, t.seen]), [['2027-01-20', 0], ['2027-01-19', 0], ['2027-01-18', 1]]);
  // what the map was given: white where Olympus has snow, nothing on the chalk, and a picture that ends at the box round Troodos
  const drawn = await page.evaluate(async ([olympus, chalk]) => { const s = map.getStyle().sources.snow, c = s.coordinates, i = new Image(); i.src = s.url; await i.decode(); const g = Object.assign(document.createElement('canvas'), {width: i.width, height: i.height}).getContext('2d'); g.drawImage(i, 0, 0);
    const y = lat => Math.asinh(Math.tan(lat * Math.PI / 180)), at = ([lon, lat]) => [...g.getImageData(Math.floor((lon - c[0][0]) / (c[1][0] - c[0][0]) * i.width), Math.floor((y(c[0][1]) - y(lat)) / (y(c[0][1]) - y(c[2][1])) * i.height), 1, 1).data];
    const d = g.getImageData(0, 0, i.width, i.height).data; let white = 0; for (let k = 3; k < d.length; k += 4) if (d[k]) white++;
    return {corners: c, olympus: at(olympus), chalk: at(chalk), white, size: [i.width, i.height], layer: [map.getLayer('snow').type, map.getLayoutProperty('snow', 'visibility')]}; }, [[32.863, 34.936], [33.0, 34.9]]);
  assert.deepEqual(drawn.olympus, [255, 255, 255, 255]); assert.equal(drawn.chalk[3], 0, 'a pale pixel with a low index is drawn as snow'); assert.equal(drawn.white, BLOB, 'only the snow on Olympus is drawn');
  assert(Math.abs(drawn.corners[0][0] - 32.70) < .01 && Math.abs(drawn.corners[0][1] - 35.02) < .01 && Math.abs(drawn.corners[2][0] - 33.10) < .01 && Math.abs(drawn.corners[2][1] - 34.85) < .01, 'the picture does not end at the box: ' + drawn.corners); assert.deepEqual(drawn.layer, ['raster', 'visible']);
  assert.match(await page.innerText('#credit'), /Snow: NASA GIBS, VIIRS on NOAA-20/); assert.equal(await page.locator('#credit a', {hasText: 'NASA GIBS'}).getAttribute('href'), 'https://earthdata.nasa.gov/gibs');
  await page.locator('#look button', {hasText: 'Satellite'}).click(); await page.waitForFunction(() => ready && map.getLayer('snow') && map.getStyle().sources.snow.url.length > 200, null, {timeout: 20000});
});
T('snow: a clear day without snow; a clear day a week ago; asked once an hour, a past day only once, and not while the tab is hidden', {before: CLOCKED, files: {'data/live.json': liveWith()}, daily: snowOf(S2)}, async page => {
  await press(page, 'Snow on Troodos'); await rowIs(page, 'Snow on Troodos', /^Snow on Troodos \| Wed 20 Jan, today: no snow( \|)?$/); assert.deepEqual(S2.asked, [0]); assert.equal((await page.evaluate(() => LAYERS.snow.seen())).drawn, false);
  await moved(page, S2, 30); await tab(page, false); await page.waitForTimeout(400); assert.deepEqual(S2.asked, [0], 'asked again after half an hour');
  S2.days = {7: 'snowy'}; S2.asked = []; await moved(page, S2, 31); await tab(page, false); await rowIs(page, 'Snow on Troodos', /^Snow on Troodos \| Wed 13 Jan, 7 days ago: snow on about 9 km²; cloud since/); assert.deepEqual(S2.asked, [0, 1, 2, 3, 4, 5, 6, 7]);
  S2.asked = []; await moved(page, S2, 61); await tab(page, false); await page.waitForFunction(() => LAYERS.snow.seen().asked === window.CLOCK, null, {timeout: 10000}); assert.deepEqual(S2.asked, [0, 1], 'a day before yesterday was asked twice'); assert.match(await rowOf(page, 'Snow on Troodos'), /Wed 13 Jan, 7 days ago/);
  S2.asked = []; await tab(page, true); await moved(page, S2, 61); await tab(page, true); await page.waitForTimeout(400); assert.deepEqual(S2.asked, [], 'asked while the tab was hidden');
});
T('snow: cloud on every day, a day half under cloud, and pictures that do not come or are of another kind: the row says that it is not known', {before: CLOCKED, files: {'data/live.json': liveWith()}, daily: snowOf(S3)}, async (page, log) => {
  await press(page, 'Snow on Troodos'); await rowIs(page, 'Snow on Troodos', /^Snow on Troodos \| cloud on each of the last 8 days; 3 pictures did not come: not known( \|)?$/); assert.deepEqual(S3.asked, [0, 1, 2, 3, 4, 5, 6, 7]);
  const seen = await page.evaluate(() => LAYERS.snow.seen()); assert.deepEqual([seen.day, seen.drawn, seen.missed], [null, false, 3]); assert(seen.tried[0].seen > .3 && seen.tried[0].seen < .8, 'the day half under cloud: ' + seen.tried[0].seen);
  assert.equal(await page.evaluate(() => map.getStyle().sources.snow.url.length < 200), true, 'something is drawn'); const other = log.errors.filter(e => !/404/.test(e)); log.errors.length = 0; log.errors.push(...other);       // that a day's picture is missing is what this test is about
});
T('the daily layers when their sources do not answer at all: each row says so, the page stays whole', {before: CLOCKED, files: {'data/live.json': liveWith()}, daily: () => null}, async page => {
  for (const name of ['Earthquakes', 'Shared bikes', 'Rain radar', 'Snow on Troodos']) await press(page, name);
  await rowIs(page, 'Earthquakes', /^Earthquakes \| the EMSC does not answer · not a warning service( \|)?$/); await rowIs(page, 'Shared bikes', /^Shared bikes \| not available( \|)?$/); await rowIs(page, 'Rain radar', /^Rain radar \| not available( \|)?$/); await rowIs(page, 'Snow on Troodos', /^Snow on Troodos \| not available( \|)?$/);
  assert.equal(await page.isVisible('#radar'), false); assert.equal(await page.evaluate(() => !!map.getRain()), false); assert.match(await rowOf(page, 'Dams'), /no readings from the Water Development Department/);
});
const ALL = (...of) => (kind, u) => { for (const f of of) { const a = f(kind, u); if (a != null) return a; } return null; };
T('the daily layers on a phone: five rows that a finger can hit, the radar line fits above the places, nothing is wider than the screen', {before: CLOCKED, size: {width: 320, height: 568}, touch: true, files: {'data/live.json': liveWith(DAMS)},
  daily: ALL(radarOf({dry: true}), snowOf({days: {0: 'snowy'}}), bikesOf({}), kind => kind === 'quakes' ? QUAKES : null)}, async page => {      // a radar without rain: these are about what stands where, and falling rain makes this browser slow
  await page.tap('#fold'); const names = ['Dams', 'Earthquakes', 'Shared bikes', 'Rain radar', 'Snow on Troodos'];
  for (const name of names) {      // the rows are written anew whenever something changes: measured in one go, and tapped by name
    const box = await page.evaluate(n => { const b = [...document.querySelectorAll('.layer')].find(b => b.querySelector('b').textContent === n); if (!b) return null; b.scrollIntoView({block: 'nearest'}); const r = b.getBoundingClientRect(); return {x: r.x, width: r.width, height: r.height}; }, name);
    assert(box && box.height >= 34 && box.x >= 0 && box.x + box.width <= 320, name + ': ' + JSON.stringify(box)); if (name !== 'Dams') await page.locator('.layer', {hasText: name}).tap(); }
  await rowIs(page, 'Rain radar', /picture of 11:54/); await rowIs(page, 'Snow on Troodos', /today: snow on/); await rowIs(page, 'Shared bikes', /\| 3$/); await rowIs(page, 'Earthquakes', /\| 3$/);
  assert.deepEqual(await page.evaluate(n => [...document.querySelectorAll('.layer')].filter(b => n.includes(b.querySelector('b').textContent)).map(b => b.ariaPressed), names), ['true', 'true', 'true', 'true', 'true']);
  await page.waitForFunction(() => $('#side').getBoundingClientRect().bottom <= $('#credit').getBoundingClientRect().top, null, {timeout: 5000})
    .catch(() => assert.fail('the credits cover the open layer list at 320px'));
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true); await page.tap('#fold'); await page.waitForTimeout(300);
  const box = q => page.evaluate(q => { const e = document.querySelector(q); if (!e || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(); return {top: r.top, bottom: r.bottom, left: r.left, right: r.right, height: r.height}; }, q);
  const bar = await box('#radar'), places = await box('#places'), top = await box('#light'); assert(bar && places, 'the radar line or the places are gone'); assert(bar.left >= 0 && bar.right <= 320 && bar.height <= 46, JSON.stringify(bar)); assert(bar.bottom <= places.top, 'the radar line lies on the places');
  assert(!top || top.bottom <= bar.top, 'the radar line lies on the time of day'); assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#radar button, #radar input')].map(e => e.getBoundingClientRect().height >= 34)), [true, true]);
  await page.focus('#radar .play'); await page.keyboard.press('Enter'); assert.equal(await page.evaluate(() => LAYERS.radar.playing), true, 'Enter does not play'); await page.keyboard.press('Enter'); assert.equal(await page.evaluate(() => LAYERS.radar.playing), false);
});
const rolling = {dry: true};
T('M13 review: two normal radar refreshes do not preload the entire archive; stale radar overrides station rain', {before: CLOCKED, daily: radarOf(rolling)}, async page => {
  await press(page, 'Rain radar'); await rowIs(page, 'Rain radar', /11:54/);
  for (const time of [/12:04/, /12:14/]) {
    await moved(page, rolling, 10); await tab(page, false); await rowIs(page, 'Rain radar', time);
  }
  const layers = await page.evaluate(() => LAYERS.radar.ids.length);
  const falls = await page.evaluate(() => {
    const c = map.getCenter(); chosenLight = 'now'; LAYERS.weather.on = true;
    LAYERS.weather.items = [{lon: c.lng, lat: c.lat, now: {rain: 1}}]; window.CLOCK += 31 * 60000; wet(); return !!map.getRain();
  });
  assert.deepEqual([layers, falls], [1, false]);
});
T('M13 review: midnight in Cyprus, a missing picture is not evidence of cloud', {before: CLOCKED, calm: true,
  daily: (kind, u) => kind === 'snow' && u.includes('2027-01-19') ? SNOW_DAY.snowy : null}, async page => {
  await page.evaluate(() => { window.CLOCK = Date.parse('2027-01-19T22:00:00Z'); });
  await page.locator('#light button', {hasText: 'Night'}).press('Enter');
  await page.locator('.layer', {hasText: 'Snow on Troodos'}).press('Enter');
  await rowIs(page, 'Snow on Troodos', /yesterday/);
  assert.match(await rowOf(page, 'Snow on Troodos'), /1 picture did not come/);
});
const mixedBikes = bikesOf({stations: [{...STATIONS[0], name: 'Λεμεσός <b>'}, {...STATIONS[1], name: 'Girne <b>', lat: 35.34}, STATIONS[2]]});
T('M13 review: old station in a fresh feed, huge and negative counts, multilingual names', {before: CLOCKED, daily: (kind, u) => {
  const a = mixedBikes(kind, u);
  if (u.includes('station_status')) {
    const by = id => a.data.stations.find(s => s.station_id === id);
    by('115696').last_reported -= 7 * 86400;
    by('2').num_bikes_available = 1e99; by('3').num_bikes_available = -2;
  }
  return a;
}}, async page => {
  await press(page, 'Shared bikes'); await rowIs(page, 'Shared bikes', /\| 3$/);
  for (const i of [0, 1]) {
    await page.evaluate(i => CARDS.bikes(LAYERS.bikes.items[i]), i);
    assert.equal(await page.innerText('#card h2'), i ? 'Girne <b>' : 'Λεμεσός <b>'); assert.equal(await page.locator('#card h2 b').count(), 0);
  }
  assert.deepEqual((await propsOf(page, 'bikes')).map(p => p.icon), Array(3).fill('bikes-unknown'));
});
const retryQuakes = {answer: {features: [quake('north', 33, 35.4, 2, 10, 29.99), quake('south', 33, 34.8, 3, 5, 1), quake('future', 33, 35, 4, 1, -1), quake('huge', 33, 35, 1e6, 5, 1)]}};
T('M13 review: failed quake refresh expires old rings; no future or infinite rings', {before: CLOCKED, daily: k => k === 'quakes' ? retryQuakes.answer : null}, async page => {
  await press(page, 'Earthquakes'); await page.waitForFunction(() => LAYERS.quakes.asked);
  const ids = () => page.evaluate(() => LAYERS.quakes.items.map(q => q.id));
  const first = await ids(); retryQuakes.answer = null; await moved(page, retryQuakes, 61); await tab(page, false);
  await page.waitForFunction(() => LAYERS.quakes.failed);
  assert.deepEqual([first, await ids()], [['south', 'north'], ['south']]);
});
for (const [label, host] of [['Shared bikes', 'gbfs.nextbike.net'], ['Snow on Troodos', 'gibs.earthdata']]) {
  T('M13 review: hide during the first response of ' + label, {before: CLOCKED, daily: ALL(bikesOf({}), snowOf({days: {1: 'bare'}}))}, async (page, log) => {
    await page.evaluate(host => {
      const fetch0 = window.fetch;
      window.fetch = async (...args) => {
        const r = await fetch0(...args);
        if (String(args[0]).includes(host) && !window.paused) {
          window.paused = true; Object.defineProperty(document, 'hidden', {configurable: true, value: true}); document.dispatchEvent(new Event('visibilitychange'));
        }
        return r;
      };
    }, host);
    await press(page, label); await page.waitForFunction(() => window.paused); await page.waitForTimeout(400);
    assert.equal(asks(log, host), 1); await tab(page, false); await rowIs(page, label, /no snow|\| 3$/);
  });
}
/* The real answers, saved on 31 December 2026 between 20:03 and 20:07 in Cyprus and trimmed (tests/cyprus-3d/daily/README.md says from where and under which terms) */
const SAVED = name => fs.readFileSync(require('path').join(__dirname, 'daily', name)), SAVED_AT = Date.parse('2026-12-31T18:08:08Z'), SNOW_FILE = {'2026-12-31': '2026-12-31'};
T('the daily layers read the real answers of 31 December 2026: RainViewer\'s list, the EMSC\'s earthquakes, nextbike\'s stations and NASA\'s snow pictures', {before: `window.CLOCK = ${SAVED_AT}; Date.now = () => window.CLOCK;`, files: {'data/live.json': {...liveWith(), generated: new Date(SAVED_AT - 6e5).toISOString()}},
  daily: (kind, u) => kind === 'radar' ? JSON.parse(SAVED('rainviewer-list.json')) : kind === 'radar-tile' ? DRY : kind === 'quakes' ? JSON.parse(SAVED('emsc-events.json')) : kind === 'bikes' ? JSON.parse(SAVED(`nextbike-${/(\w+)\.json/.exec(u)[1]}.json`))
    : SNOW_FILE[/default\/([\d-]+)\//.exec(u)[1]] ? SAVED(`gibs-snow-${SNOW_FILE[/default\/([\d-]+)\//.exec(u)[1]]}.png`) : null}, async page => {
  for (const name of ['Earthquakes', 'Shared bikes', 'Rain radar', 'Snow on Troodos']) await press(page, name);
  await rowIs(page, 'Rain radar', /^Rain radar \| picture of 20:00, 8 min ago( \|)?$/); assert.deepEqual(await page.evaluate(() => { const f = LAYERS.radar.frames(); return [f.length, new Date(f[0].time).toISOString(), f.at(-1).tiles]; }), [13, '2026-12-31T16:00:00.000Z', 'https://tilecache.rainviewer.com/v2/radar/f725d1c1e2c1/256/{z}/{x}/{y}/2/1_1.png'.replace('f725d1c1e2c1', JSON.parse(SAVED('rainviewer-list.json')).radar.past.at(-1).path.split('/').pop())]);
  await rowIs(page, 'Earthquakes', /^Earthquakes \| last 30 days, asked now · not a warning service \| 5$/); const card = async k => { await page.evaluate(k => CARDS.quakes(LAYERS.quakes.items[k]), k); return (await cardText(page)).replace(/\s*\n\s*/g, ' | '); };
  assert.match(await card(0), /^× \| Magnitude 4\.1 \| Earthquake, Cyprus Region \| When \| 13 Dec, 06:35, 19 days ago \| Depth \| 7\.0 km under the ground \| Magnitude \| 4\.1 \(Mw, moment magnitude\) \| Measured by \| European-Mediterranean Seismological Centre \(EMSC\) \| Place \| 34\.35° N, 32\.86° E \| Last revised \| 13 Dec, 19:56 \|/);
  assert.match(await card(2), /Depth \| 61 km under the ground/); const pale = (await propsOf(page, 'quakes')).map(p => p.pale); assert([.536, .28, .281, .865, .875].every((x, k) => Math.abs(pale[k] - x) < .005), 'paler with age: ' + pale);
  await rowIs(page, 'Shared bikes', /^Shared bikes \| 2 min ago \| 5$/); assert.deepEqual((await propsOf(page, 'bikes')).map(p => [p.name, p.icon, p.text]), [['Old Port', 'bikes-8', '15'], ['Pefkos City hotel', 'bikes-0', ''], ['Elias beach Hotel', 'bikes-0', ''], ['Leontiou, CHS Fitness Club', 'bikes-3', ''], ['Old Port /Marina', 'bikes-0', '']]);
  await page.evaluate(() => CARDS.bikes(LAYERS.bikes.items[2])); assert.match(await cardText(page), /Elias beach Hotel[\s\S]*Bikes there\s+0[\s\S]*Renting\s+not renting now/);
  // the pictures: 31 December was clear, with 16 pixels of snow (counted from the file by another program, 4.0 km²); 28 December lay under cloud, 30 December had 20 pixels (5.0 km²)
  await rowIs(page, 'Snow on Troodos', /^Snow on Troodos \| Thu 31 Dec, today: snow on about 4 km²( \|)?$/); let seen = await page.evaluate(() => LAYERS.snow.seen()); assert.deepEqual([seen.snow, seen.tried[0].seen, seen.drawn], [16, 1, true]);
  Object.assign(SNOW_FILE, {'2026-12-31': '2026-12-28', '2026-12-30': '2026-12-30'}); await page.evaluate(() => { window.CLOCK += 61 * 60000; }); await tab(page, false);
  await rowIs(page, 'Snow on Troodos', /^Snow on Troodos \| Wed 30 Dec, yesterday: snow on about 5 km²; cloud since( \|)?$/); seen = await page.evaluate(() => LAYERS.snow.seen()); assert.deepEqual([seen.snow, seen.tried.map(t => +t.seen.toFixed(3))], [20, [.357, .982]]);
});
T('the daily layers on a laptop and a tablet: the credits of all five stand on the map, in reach and clear of the list of layers', {before: CLOCKED, size: {width: 1280, height: 800}, files: {'data/live.json': liveWith(DAMS)},
  daily: ALL(radarOf({dry: true}), snowOf({days: {0: 'snowy'}}), bikesOf({}), kind => kind === 'quakes' ? QUAKES : null)}, async page => {      // a radar without rain: these are about what stands where, and falling rain makes this browser slow
  for (const name of ['Earthquakes', 'Shared bikes', 'Rain radar', 'Snow on Troodos']) await press(page, name);
  await rowIs(page, 'Rain radar', /picture of 11:54/); await rowIs(page, 'Snow on Troodos', /today: snow on/); await rowIs(page, 'Shared bikes', /\| 3$/); await rowIs(page, 'Earthquakes', /\| 3$/);
  for (const [width, height] of [[1280, 800], [1024, 768], [760, 1000]]) {
    await page.setViewportSize({width, height}); await page.waitForTimeout(300);
    // the map's own credits at the very bottom grow with every source: the places stand above them, not on them
    const own = () => page.evaluate(() => { const r = q => document.querySelector(q).getBoundingClientRect(), a = r('.mapboxgl-ctrl-attrib'), p = r('#places'); return {top: a.top, height: a.height, places: p.bottom, hit: a.left < p.right && p.left < a.right && a.top < p.bottom && p.top < a.bottom}; });
    for (let n = 0; n < 20 && (await own()).hit; n++) await page.waitForTimeout(250);      // the page moves the dock in the picture after the one in which the credits changed their height: this browser takes its time for a picture
    assert(!(await own()).hit, `${width}: the places lie on the map's own credits: ${JSON.stringify(await own())}`);
    const b = await page.evaluate(() => { const r = q => { const x = document.querySelector(q).getBoundingClientRect(); return {left: x.left, right: x.right, top: x.top, bottom: x.bottom}; };
      return {credit: r('#credit'), side: r('#side'), radar: r('#radar'), places: r('#places'), text: document.querySelector('#credit').innerText, wide: document.documentElement.scrollWidth <= innerWidth,
        links: [...document.querySelectorAll('#credit a')].map(a => { const x = a.getClientRects()[0], e = document.elementFromPoint(x.left + x.width / 2, x.top + x.height / 2); return e === a ? '' : `${a.textContent} (under ${e?.id || e?.className || e?.tagName})`; }).filter(Boolean)}; });      // a link can break over two lines: its first piece is asked
    for (const name of ['EMSC-CSEM SeismicPortal', 'nextbike Cyprus', 'RainViewer', 'NASA GIBS', 'AISHub contributors']) assert(b.text.includes(name), `${width}: the credit of ${name} is gone`);
    assert.match(await page.evaluate(() => document.querySelector('.mapboxgl-ctrl-attrib').textContent), /Dams: Water Development Department\. Lakes: © OpenStreetMap contributors, ODbL/, `${width}: the credit of the dams is gone`);
    assert.deepEqual(b.links, [], `${width}: a credit that cannot be clicked: ${b.links}`); assert(b.wide, `${width}: wider than the screen`);
    assert(b.credit.left >= b.side.right || b.credit.top >= b.side.bottom, `${width}: the credits lie on the list of layers: ${JSON.stringify(b)}`); assert(b.credit.left >= 0 && b.credit.right <= width && b.credit.bottom <= b.radar.top && b.radar.bottom <= b.places.top, `${width}: ${JSON.stringify(b)}`);
    assert(b.radar.left >= b.side.right || b.radar.top >= b.side.bottom, `${width}: the radar line lies on the list of layers`);
    // a long card on the right ends above the credits and the radar's line
    await page.evaluate(() => { CARDS.dams(LAYERS.dams.items[0]); document.querySelector('#card').append(Object.assign(document.createElement('p'), {className: 'filler', textContent: 'A long text. '.repeat(600)})); }); await page.waitForTimeout(300);
    const c = await page.evaluate(() => { const r = q => document.querySelector(q).getBoundingClientRect(), hit = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom; return ['#credit', '#radar', '#places'].filter(q => hit(r('#card'), r(q))); });
    assert.deepEqual(c, [], `${width}: a long card lies on ${c}`); await page.click('#card .close');
  }
});

/* ---------- life on the island (task M14): water heaters, pools, umbrellas, palms, boats, the salt lake and its flamingos ---------- */
// A made-up shore at Larnaca, in the form of tools/life.py: whole millionths of a degree from 32 E, 34.4 N, each first point counted from the first point of the thing before it
const SHORE = [33.64, 34.91], LN = 1 / 111320, LE = LN / Math.cos(SHORE[1] * Math.PI / 180), there = (east, north) => [SHORE[0] + east * LE, SHORE[1] + north * LN];
const square = (east, north, wide, high) => [there(east, north), there(east + wide, north), there(east + wide, north + high), there(east, north + high)];
const lifeFile = ({pools = [], trees = [], rows = [], boats = [], lakes = [], bare = []}) => {
  const whole = ([lon, lat]) => [Math.round((lon - 32) * 1e6), Math.round((lat - 34.4) * 1e6)];
  const packed = (shapes, lead = () => []) => { let last = [0, 0]; return shapes.map(s => { const pts = (s.pts || s).map(whole), row = [...lead(s), pts[0][0] - last[0], pts[0][1] - last[1]];
    for (let i = 1; i < pts.length; i++) row.push(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); last = pts[0]; return row; }); };
  const run = (list, more) => { let last = [0, 0]; return list.flatMap(x => { const p = whole(x.at), out = [p[0] - last[0], p[1] - last[1], ...more(x)]; last = p; return out; }); };
  return {credit: '© OpenStreetMap contributors, ODbL 1.0', made: 'a test', osm: '2027-01-01T00:00:00Z', origin: [32, 34.4], unit: 1e-6, counts: {},
    pools: packed(pools), trees: run(trees, t => [t.kind]), rows: packed(rows, r => [r.beach]), boats: run(boats, b => [b.way, b.sail, b.dm]), lakes: packed(lakes), bare: packed(bare)};
};
// a pool, four trees, a row of umbrellas 200 m long with the sea in the east, two boats, a lake of 600 m, and bare ground in the north
const LIFE = {'3d/life.json': lifeFile({pools: [square(100, 0, 6, 10)], trees: [{at: there(-50, 40), kind: 0}, {at: there(-60, 40), kind: 1}, {at: there(-70, 40), kind: 2}, {at: there(-80, 40), kind: 3}],
  rows: [{beach: 0, pts: [there(200, -100), there(200, 100)]}], boats: [{at: there(300, 0), way: 90, sail: 1, dm: 110}, {at: there(300, 8), way: 90, sail: 0, dm: 90}],
  lakes: [square(-900, -900, 600, 600), square(-900, 400, 100, 100)], bare: [square(-260, 240, 520, 50)]})};
const lifeAt = async (page, when = '2027-01-15T10:00:00Z', view = {}) => {       // the map over the made-up shore, on a day of our choice
  await page.evaluate(t => { LAYERS.life.now = () => Date.parse(t); }, when);
  await jump(page, {center: SHORE, zoom: 16, pitch: 0, bearing: 0, ...view});
  await page.waitForFunction(() => LAYERS.life.file() && LAYERS.life.count !== '' && LAYERS.life.last?.tree >= 0, null, {timeout: 20000}).catch(() => assert.fail('the layer never drew'));
};
const lifeOn = async (page, when) => { await page.waitForFunction(t => { if (t) LAYERS.life.now = () => Date.parse(t); return LAYERS.life.look(); }, when, {timeout: 20000}).catch(() => assert.fail('the layer could not look'));      // after a change of look the ground is not there at once
  return page.evaluate(() => { const l = LAYERS.life.list(); return {...Object.fromEntries(Object.entries(l).map(([k, v]) => [k, v.length])), list: l, lake: map.getPaintProperty('life-lake', 'fill-color'), count: LAYERS.life.count}; }); };
const LIFE_ROW = '.layer:has-text("Life on the island")';
T('life: review long roofs cannot carry heaters over excluded land', {files: LIFE, calm: true}, async page => {
  await lifeAt(page);
  const over = await page.evaluate(([r, edge]) => Array.from({length: 20}, (_, i) =>
    LAYERS.life.roof(7 * (i + 1), {type: 'apartments', height: 12}, [r], 12, false)).flat().filter(h => h.lat >= edge).length,
    [square(0, 160, 14, 100), there(0, 240)[1]]);
  assert.equal(over, 0, 'the roof centre is clear but its end is not');
});
T('life: boundary review rejects an outsize exclusion mask', {files: {'3d/life.json': {...LIFE['3d/life.json'], bare: [[1000000, 500000, 1000000000, 0, 0, 50]]}}}, async page => {
  await jump(page, {center: SHORE, zoom: 16});
  await page.waitForFunction(() => LAYERS.life.lost || LAYERS.life.file());
  assert.equal(await page.evaluate(() => !!LAYERS.life.lost && !HOUSES.roofs()), true);
});
const OCTOBER = Date.parse('2027-10-31T20:30:00Z');
T('life: boundary review forecast crosses Cyprus midnight without a pan', weatherOf({}, {clock: OCTOBER}, {
  before: 'Date.now = () => ' + OCTOBER, calm: true, files: {...LIFE, 'data/live.json': READINGS}
}), async page => {
  await jump(page, {center: SHORE, zoom: 16, pitch: 0});
  await page.waitForFunction(() => LAYERS.life.list().umbrella.length === 36);
  await sliderOpen(page);
  await page.evaluate(() => LAYERS.weather.forecast.set(1));
  await rests(page);
  // Continuous rendering (cars) means there is no idle event to rescue a missed change of month.
  await page.evaluate(() => { map.repaint = true; LAYERS.weather.forecast.set(2); });
  await page.waitForFunction(() => !LAYERS.life.list().umbrella.length && LAYERS.life.list().flamingo.length > 0, null, {timeout: 6000});
  assert.equal(await page.evaluate(() => map.getPaintProperty('life-lake', 'fill-color')), '#62aac4');
});
T('life: review courtyard holes are not roofs', {files: LIFE, calm: true}, async page => {
  await lifeAt(page);
  const result = await page.evaluate(([outer, hole]) => {
    const found = Array.from({length: 10}, (_, i) => ({id: 7 * (i + 1), properties: {height: 12, type: 'apartments'},
      geometry: {type: 'Polygon', coordinates: [[...outer, outer[0]], [...hole, hole[0]].reverse()]}}));
    Object.assign(map, {querySourceFeatures: id => id === 'streets' ? found : [], isSourceLoaded: () => true, queryTerrainElevation: () => 0});
    HOUSES.made = ''; houses(); LAYERS.life.look();
    const list = LAYERS.life.list().heater;
    return [list.length, list.filter(h => h.lon > hole[0][0] && h.lon < hole[2][0] && h.lat > hole[0][1] && h.lat < hole[2][1]).length];
  }, [square(0, 0, 40, 40), square(8, 8, 24, 24)]);
  assert(result[0] > 0); assert.equal(result[1], 0, 'heaters suspended above a courtyard');
});
T('life: review late reply stays dormant until keyboard re-enable', {files: LIFE, calm: true}, async page => {
  await page.evaluate(() => {
    const original = get;
    get = (url, ...rest) => url !== '3d/life.json' ? original(url, ...rest) : new Promise(resolve => { window.releaseLife = () => resolve(original(url)); });
  });
  await jump(page, {center: SHORE, zoom: 16});
  await page.waitForFunction(() => window.releaseLife);
  await page.locator(LIFE_ROW).focus(); await page.keyboard.press('Enter');
  await page.evaluate(() => {
    window.writes = 0;
    const src = map.getSource('life-pools'), set = src.setData.bind(src);
    src.setData = d => { writes++; return set(d); };
    releaseLife();
  });
  await page.waitForFunction(() => LAYERS.life.file());
  assert.equal(await page.evaluate(() => writes), 0, 'off but the late file went to the map');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => LAYERS.life.on && writes === 1 && LAYERS.life.count > 0);
});
T('life: review empty island cannot authorize heaters', {files: {'3d/life.json': lifeFile({})}}, async page => {
  await jump(page, {center: SHORE, zoom: 16});
  await page.waitForFunction(() => LAYERS.life.lost || LAYERS.life.file());
  assert.equal(await page.evaluate(() => !!LAYERS.life.lost && !HOUSES.roofs()), true);
});
// how often the layer is drawn in two seconds. The map itself may draw once or twice in that time, when a label fades or new data comes: sixty times a second is what must not be
const lifeFrames = page => page.evaluate(() => new Promise(done => { const n = LAYERS.life.frames; setTimeout(() => done(LAYERS.life.frames - n), 2000); }));

T('life: the same roof has the same heaters every time; more on a block of flats; none on a church, a mosque, a shed, a tower, a hall, a tiled roof, a landmark or bare ground', {files: LIFE}, async page => {
  await lifeAt(page);
  const out = await page.evaluate(([SHORE, LE, LN]) => {
    const ring = (east, north, wide, high) => [[east, north], [east + wide, north], [east + wide, north + high], [east, north + high], [east, north]].map(([x, y]) => [SHORE[0] + x * LE, SHORE[1] + y * LN]);
    const f = (id, kind, height, rings, type) => ({id, kind, properties: {height, extrude: 'true', underground: 'false', ...(type ? {type} : {})}, geometry: {type: 'Polygon', coordinates: rings}});
    // twelve buildings of each kind in a row, 40 m apart. A number that 7 divides has a flat roof in the miniature (see `tiles` in the page)
    const ROWS = [['house', 6, 10, 12], ['flats', 12, 30, 30, 'apartments'], ['church', 6, 10, 12, 'church'], ['mosque', 6, 10, 12, 'mosque'], ['shed', 6, 10, 12, 'shed'], ['tower', 60, 20, 20], ['bare', 6, 10, 12], ['edge', 6, 10, 12], ['model', 6, 10, 12], ['pin', 6, 10, 12], ['tiled', 6, 10, 12]];
    const NORTH = {bare: 260, edge: 298}, found = [];       // the bare ground of the made-up file lies from 240 to 290 m north: one row on it, one row 8 m north of it
    ROWS.forEach(([kind, height, wide, deep, type], r) => { for (let i = 0; i < 12; i++) found.push(f(7 * (1 + r * 20 + i) + (kind === 'tiled' ? 1 : 0), kind, height, [ring(-240 + i * 40, NORTH[kind] ?? -330 + r * 50, wide, deep)], type)); });
    for (let i = 0; i < 4; i++) found.push(f(7 * (500 + i), 'hall', 8, [ring(-200 + i * 100, 340, 80, 60)]));
    const whole = found.find(x => x.kind === 'flats'), [a, , c] = whole.geometry.coordinates[0], midway = (a[0] + c[0]) / 2, metre = LE;      // one block of flats comes in two pieces, as from two tiles, each a little over the cut
    const west = f(whole.id, 'flats', 12, [[[a[0], a[1]], [midway + 2 * metre, a[1]], [midway + 2 * metre, c[1]], [a[0], c[1]], [a[0], a[1]]]], 'apartments'), east = f(whole.id, 'flats', 12, [[[midway - 2 * metre, a[1]], [c[0], a[1]], [c[0], c[1]], [midway - 2 * metre, c[1]], [midway - 2 * metre, a[1]]]], 'apartments');
    const middle = x => { const r = x.geometry.coordinates[0]; return [(r[0][0] + r[2][0]) / 2, (r[0][1] + r[2][1]) / 2]; };
    LAYERS.models.items = found.filter(x => x.kind === 'model').map(x => ({id: 'made-up-' + x.id, hide: [x.geometry.coordinates[0]], lon: middle(x)[0], lat: middle(x)[1]}));      // a landmark with a model of ours stands on each of these, and one with a pin only on each of those
    LAYERS.landmarks.items = found.filter(x => x.kind === 'pin').map(x => ({id: 'made-up-' + x.id, lon: middle(x)[0], lat: middle(x)[1]}));
    let sight = found, mid = SHORE;
    Object.assign(map, {querySourceFeatures: id => id === 'streets' ? sight : [], isSourceLoaded: () => true, queryTerrainElevation: () => 100, getZoom: () => 16, isZooming: () => false, getCenter: () => new mapboxgl.LngLat(...mid)});
    map.getSource('houses').setData = () => {};
    const heaters = () => { HOUSES.made = ''; houses(); LAYERS.life.look(); return LAYERS.life.list().heater.map(h => ({id: h.id, lon: h.lon, lat: h.lat, z: h.z, turn: h.turn, of: h.of})).sort((p, q) => p.id - q.id || p.lon - q.lon || p.lat - q.lat); };
    const first = heaters(), second = heaters();
    sight = [...found.filter(x => x !== whole && x.kind !== 'tower'), east, west].reverse(); mid = [SHORE[0] + 60 * LE, SHORE[1] - 40 * LN]; const other = heaters();      // other things in sight, in another order, from another place
    sight = found.filter(x => x !== whole).concat(west, east); mid = SHORE; const pieces = heaters();
    LAYERS.life.on = false; HOUSES.made = ''; houses(); const off = HOUSES.roofs();
    return {first, second, other, pieces, off, kinds: Object.fromEntries(found.map(x => [x.id, x.kind])), rings: Object.fromEntries(found.map(x => [x.id, x.geometry.coordinates[0]])), flatsId: whole.id};
  }, [SHORE, LE, LN]);
  const {first, kinds, rings} = out, by = list => { const o = {}; for (const h of list) (o[kinds[h.id]] ||= {})[h.id] = (o[kinds[h.id]][h.id] || 0) + 1; return o; }, n = by(first);
  assert.deepEqual(out.second, first, 'the second time is not the first time');
  assert.deepEqual(out.other, first, 'with other things in sight, from another place, a roof has other heaters');
  assert.deepEqual(out.pieces, first, 'a building that comes in two pieces has other heaters than in one');
  assert.deepEqual(Object.keys(n).sort(), ['flats', 'house'], `heaters stand on: ${Object.keys(n)}`);
  const houses = Object.values(n.house), flats = Object.values(n.flats);
  assert(houses.length >= 8 && houses.length <= 12 && houses.every(k => k === 1), `most flat roofs of houses have one heater each: ${houses}`);
  assert(flats.length >= 8 && flats.every(k => k >= 4 && k <= 12), `a block of flats has more of them: ${flats}`);
  for (const h of first) {
    const r = rings[h.id], e = (h.lon - r[0][0]) / LE, no = (h.lat - r[0][1]) / LN, wide = (r[2][0] - r[0][0]) / LE, deep = (r[2][1] - r[0][1]) / LN;
    assert(e > 1.6 && e < wide - 1.6 && no > 1.6 && no < deep - 1.6, `a heater hangs over the edge of roof ${h.id}`);
    assert.equal(h.z, 100 + (kinds[h.id] === 'flats' ? 12 : 6), 'it stands on the roof'); assert(Math.abs(h.turn) <= .15, 'its panels face south, give or take a few degrees');
  }
  for (const a of first) for (const b of first) if (a !== b && a.id === b.id) assert(Math.hypot((a.lon - b.lon) / LE, (a.lat - b.lat) / LN) >= 3.6, 'two heaters in one place');
  assert.equal(out.off, null, 'with the layer off the page still looks at the roofs');
});

T('life: umbrellas from May to October by the date in Cyprus and an empty beach in winter; salt from June to October; flamingos from November to March; trees and pools all year', {files: LIFE}, async page => {
  await lifeAt(page);
  const SALT = '#f4f0e6', WATER = '#62aac4';
  for (let month = 1; month <= 12; month++) {
    const s = await lifeOn(page, `2027-${String(month).padStart(2, '0')}-15T10:00:00Z`), beach = month >= 5 && month <= 10, salt = month >= 6 && month <= 10, birds = month >= 11 || month <= 3;
    assert.equal(s.umbrella, beach ? 36 : 0, `month ${month}: ${s.umbrella} umbrellas`); assert.equal(s.lake, salt ? SALT : WATER, `month ${month}: the lake is drawn as ${s.lake}`);
    assert(birds ? s.flamingo > 100 && s.flamingo < 500 && s.flier > 5 && s.flier < s.flamingo / 2 : s.flamingo === 0 && s.flier === 0, `month ${month}: ${s.flamingo} flamingos, ${s.flier} of them fly`);
    assert.deepEqual([s.tree, s.palm, s.conifer], [1, 2, 1], `month ${month}: the trees`); assert.equal(s.count, s.umbrella + s.flamingo + 4, 'the row counts what is drawn');
  }
  // the date is the one in Cyprus: half past midnight on 1 May there is half past nine in the evening of 30 April in Greenwich
  assert.equal((await lifeOn(page, '2027-04-30T20:30:00Z')).umbrella, 0); assert.equal((await lifeOn(page, '2027-04-30T21:30:00Z')).umbrella, 36);
  assert.equal((await lifeOn(page, '2027-10-31T21:30:00Z')).umbrella, 36); assert.equal((await lifeOn(page, '2027-10-31T22:30:00Z')).umbrella, 0);
  // in rows along the beach: one every 5.6 m on the line of the file, their sunbeds' feet towards the sea in the east
  const u = (await lifeOn(page, '2027-07-15T10:00:00Z')).list.umbrella.sort((a, b) => a.lat - b.lat);
  for (const x of u) assert(Math.abs((x.lon - SHORE[0]) / LE - 200) < .3, 'an umbrella beside its row');
  u.slice(1).forEach((x, i) => assert(Math.abs((x.lat - u[i].lat) / LN - 5.6) < .1, 'the umbrellas are not 5.6 m apart'));
  // the flamingos stand in groups on the large lake, and on no other
  const f = (await lifeOn(page, '2027-01-15T10:00:00Z')).list.flamingo, east = x => (x.lon - SHORE[0]) / LE, north = x => (x.lat - SHORE[1]) / LN;
  for (const b of f) assert(east(b) > -900 && east(b) < -300 && north(b) > -900 && north(b) < -300, 'a flamingo stands outside the large lake');
  assert(f.filter(b => b.phase >= 0).length > 5 && f.some(b => b.phase < 0), 'some fly up, the others stand');
  assert.deepEqual((await lifeOn(page, '2027-01-15T10:00:00Z')).list.flamingo, f, 'the same flamingos every time');
  assert.equal(await page.evaluate(() => map.querySourceFeatures('life-pools').length > 0 && map.getLayer('life-pools').minzoom), 15, 'the pools, from zoom 15');
});

T('life: off, far away or in a hidden tab nothing runs, and the file is not asked for before the map comes near', {files: LIFE}, async (page, log) => {
  const asked = () => log.asked.filter(u => u.endsWith('3d/life.json')).length, frames = () => page.evaluate(() => LAYERS.life.frames);
  assert.equal(asked(), 0, 'the whole island is in sight, and the file was asked for');
  await page.click(LIFE_ROW); await page.evaluate(() => { LAYERS.life.now = () => Date.parse('2027-01-15T10:00:00Z'); });
  await jump(page, {center: SHORE, zoom: 16, pitch: 0, bearing: 0}); await page.waitForTimeout(1500);
  assert.equal(asked(), 0, 'switched off, and the file was asked for'); assert.equal(await page.evaluate(() => HOUSES.roofs()), null, 'switched off, and the roofs are looked at');
  assert.deepEqual(await page.evaluate(() => ['life', 'life-pools', 'life-glow', 'life-lake', 'life-boats'].map(id => map.getLayoutProperty(id, 'visibility'))), ['none', 'none', 'none', 'none', 'none']);
  const off = async why => { await page.waitForTimeout(300); await rests(page); const n = await frames(); assert.equal(await renders(page), 0, `${why}: the map is still drawn`); assert.equal(await frames(), n, `${why}: the layer is still drawn`);
    assert.equal(await page.evaluate(() => LAYERS.life.count), '', `${why}: the row still counts`); };
  await off('switched off from the start');
  const moving = async why => page.waitForFunction(f => LAYERS.life.frames > f + 3 && LAYERS.life.last?.flier > 0, await frames(), {timeout: 20000}).catch(() => assert.fail(why + ': no flamingo flies'));
  await page.click(LIFE_ROW); await moving('switched on'); assert.equal(asked(), 1);
  assert.match(await page.locator(LIFE_ROW).innerText(), /drawn, not observed\s+\d+/, 'the row counts what is drawn');
  await page.click(LIFE_ROW); await off('switched off'); assert.equal(await page.evaluate(() => Object.values(LAYERS.life.list()).flat().length), 0);
  await page.click(LIFE_ROW); await moving('switched on again'); assert.equal(asked(), 1, 'the file was asked for twice');
  await page.evaluate(() => map.jumpTo({zoom: 14.5})); await off('far away');
  await page.evaluate(() => map.jumpTo({zoom: 16})); await moving('near again');
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', {get: () => true, configurable: true}); document.dispatchEvent(new Event('visibilitychange')); }); await off('a hidden tab');
});

T('life: with reduced motion nothing moves', {files: LIFE, calm: true}, async page => {
  await lifeAt(page); const s = await lifeOn(page); assert(s.flamingo > 100 && s.flier > 5, 'the flamingos are there');
  await rests(page); assert(await lifeFrames(page) <= 2, 'the map is drawn again and again for flamingos that stand');
});
T('life: in summer, when no flamingo is there, the map comes to rest', {files: LIFE}, async page => {
  await lifeAt(page, '2027-07-15T10:00:00Z'); const s = await lifeOn(page); assert.equal(s.umbrella, 36); await rests(page); assert(await lifeFrames(page) <= 2, 'umbrellas and trees stand still, and the map is drawn again and again');
});

T('life: the row says that it is drawn; a pool, the lake, an umbrella, a tree, a flamingo, a heater and a boat say on their card what is real and what is not', {files: LIFE}, async page => {
  assert.match(await page.locator(LIFE_ROW).innerText(), /^Life on the island\s+drawn, not observed$/);
  await lifeAt(page, '2027-07-15T10:00:00Z'); await rests(page);
  const boats = await page.evaluate(() => map.querySourceFeatures('life-boats').map(f => { const t = f.properties.turn; return [f.properties.model, (typeof t === 'string' ? JSON.parse(t) : t)[2]]; }).sort().filter((x, i, a) => !i || String(a[i - 1]) !== String(x)));
  assert.deepEqual(boats, [['ship-sail', 90], ['ship-small', 90]], 'the two boats of the file, at rest, from zoom 15'); assert.equal(await page.evaluate(() => map.getLayer('life-boats').minzoom), 15);
  const click = async (east, north) => { await page.mouse.click(...await at(page, ...there(east, north))); return await cardText(page) || ''; }, close = () => page.evaluate(() => { document.querySelector('#card').hidden = true; });
  let t = await click(103, 5); assert.match(t, /Swimming pool\s+Its place and its outline are real/); assert.match(t, /the blue, and the glow at night/); assert.match(t, /OpenStreetMap contributors, ODbL/); await close();
  t = await click(200, 2.8); assert.match(t, /Umbrella and sunbeds\s+Drawn, not observed/); assert.match(t, /within 300 m of a hotel/); assert.match(t, /from May to October/); await close();
  t = await click(-60, 40); assert.match(t, /Palm\s+A tree stands here; its shape is drawn/); assert.match(t, /by the sea in Larnaca, Limassol or Paphos: our guess/); await close();
  t = await click(-80, 40); assert.match(t, /a palm, says OpenStreetMap/); await close();
  t = await click(-50, 40); assert.match(t, /Tree\s/); assert.match(t, /not known: drawn as a broad-leaved tree/); await close();
  assert.equal(await click(60, -60) || null, null, 'a click on nothing');
  await jump(page, {center: there(-600, -600), zoom: 16, pitch: 0, bearing: 0});
  t = await click(-890, -890); assert.match(t, /Larnaca salt lake\s+Drawn as salt, as from June to October/); assert.match(t, /none drawn: they are drawn from November to March/); assert.match(t, /By the calendar, not by a measurement/); await close();
  await lifeOn(page, '2027-01-15T10:00:00Z'); await page.evaluate(() => { LAYERS.life.still = true; map.triggerRepaint(); }); await page.waitForTimeout(300);
  const bird = await page.evaluate(() => LAYERS.life.list().flamingo.find(b => b.phase < 0));
  await page.mouse.click(...await at(page, bird.lon, bird.lat)); t = await cardText(page) || ''; assert.match(t, /Flamingo\s+Drawn, not observed/); assert.match(t, /Nobody counted the flamingos/); await close();
  t = await click(-890, -890); assert.match(t, /Drawn as water, as from November to May/); assert.match(t, /\d+ drawn, in groups, from November to March/); await close();
  // a heater and a boat, as the page would show them
  t = await page.evaluate(() => { CARDS.life({kind: 'heater', of: 6}); const a = document.querySelector('#card').innerText; CARDS.life(LAYERS.life.items.find(x => x.kind === 'boat' && x.sail)); return [a, document.querySelector('#card').innerText]; });
  assert.match(t[0], /Solar water heater\s+Drawn, not observed/); assert.match(t[0], /6 on this block of flats/); assert.match(t[0], /Nobody counted the heaters on this roof/);
  assert.match(t[1], /Sailing boat\s+Drawn, not a real boat/); assert.match(t[1], /it has no name/);
});

T('life: both looks, the credit while the layer is on, fewer when the map is slow, pools that glow at night', {files: LIFE}, async page => {
  await lifeAt(page, '2027-07-15T10:00:00Z');
  const credits = () => page.evaluate(() => document.querySelector('.mapboxgl-ctrl-attrib').textContent), CREDIT = /Pools, trees, beaches, piers, salt lake: © OpenStreetMap contributors, ODbL/;
  await page.waitForFunction(() => /Pools, trees/.test(document.querySelector('.mapboxgl-ctrl-attrib').textContent), null, {timeout: 10000}).catch(() => assert.fail('no credit while the layer is on'));
  const pool = () => page.evaluate(() => [map.getPaintProperty('life-pools', 'fill-emissive-strength'), map.getPaintProperty('life-glow', 'line-opacity')]);
  assert.deepEqual(await pool(), [0, 0], 'by day'); await page.locator('#light button', {hasText: 'Night'}).click(); assert.deepEqual(await pool(), [1, .8], 'at night the pools glow');
  await page.locator('#look button', {hasText: 'Satellite'}).click();
  await page.waitForFunction(() => ready && ['life', 'life-pools', 'life-glow', 'life-lake', 'life-boats'].every(id => map.getLayer(id)) && map.querySourceFeatures('life-pools').length > 0 && LAYERS.life.count > 0, null, {timeout: 30000}).catch(() => assert.fail('the other look has no life'));
  assert.equal((await lifeOn(page)).umbrella, 36); assert.deepEqual(await pool(), [1, .8], 'the other look at night');
  await page.evaluate(() => SPEED.hold(2)); let s = await lifeOn(page); assert.equal(s.umbrella, 18, 'half of them when the map is slow'); assert.match(await page.locator(LIFE_ROW).innerText(), /drawn, not observed; fewer, to keep the map smooth/);
  assert.deepEqual(await page.evaluate(() => map.getFilter('life-boats')), ['<', ['%', ['get', 'i'], 4], 2], 'half of the boats');
  await page.evaluate(() => SPEED.hold(0)); s = await lifeOn(page); assert.equal(s.umbrella, 36); assert.equal(await page.evaluate(() => map.getFilter('life-boats') ?? null), null);
  await page.click(LIFE_ROW); await page.waitForFunction(() => !/Pools, trees/.test(document.querySelector('.mapboxgl-ctrl-attrib').textContent), null, {timeout: 10000}).catch(() => assert.fail('the credit stays when the layer is off'));
  assert.doesNotMatch(await credits(), CREDIT);
});

T('life: when its file does not come the row says so, nothing is drawn, and no roof gets a heater', {files: {'3d/life.json': '{"pools": "none"}'}}, async page => {
  await jump(page, {center: SHORE, zoom: 16, pitch: 0, bearing: 0}); await page.waitForFunction(() => LAYERS.life.lost, null, {timeout: 15000}).catch(() => assert.fail('the page never noticed'));
  assert.match(await page.locator(LIFE_ROW).innerText(), /^Life on the island\s+not available$/);
  assert.deepEqual(await page.evaluate(() => [HOUSES.roofs(), LAYERS.life.count, Object.values(LAYERS.life.list()).flat().length, map.querySourceFeatures('life-pools').length]), [null, '', 0, 0]);
});

// What the layer must not do to the rest of the page. Each of these was a fault: the page's other parts waited for work that brought nothing
T('life: a change of light changes the colours and does not make the map read the boats, the pools or the lake anew', {files: LIFE}, async page => {
  await lifeAt(page); await page.waitForFunction(() => map.loaded(), null, {timeout: 20000}).catch(() => {}); await page.waitForTimeout(500);
  const out = await page.evaluate(async () => { const read = [], f = e => { if (/^life-/.test(e.sourceId || '')) read.push(e.sourceId); }, colours = [];
    map.on('sourcedata', f); map.on('sourcedataloading', f);
    for (const w of ['dusk', 'night', 'dawn', 'day']) { light(w); colours.push(map.getPaintProperty('life-pools', 'fill-color')); await new Promise(r => setTimeout(r, 700)); }
    map.off('sourcedata', f); map.off('sourcedataloading', f); return {read, colours}; });
  assert.equal(new Set(out.colours).size, 4, 'the pools have a colour for each light: ' + out.colours);
  assert.deepEqual(out.read, [], 'a change of light made the map load these again');
});
T('life: when the layer is switched on, only the roofs are looked at: the houses are not handed to the map again', {files: LIFE}, async page => {
  await lifeAt(page);
  const heaters = () => page.evaluate(() => { LAYERS.life.look(); return [window.handed, LAYERS.life.list().heater.length]; });
  await page.evaluate(([SHORE, LE, LN]) => {        // twelve houses with a flat roof, and a count of how often the page hands its houses to the map
    const ring = (east, north) => [[east, north], [east + 10, north], [east + 10, north + 12], [east, north + 12], [east, north]].map(([x, y]) => [SHORE[0] + x * LE, SHORE[1] + y * LN]);
    const found = [...Array(12).keys()].map(i => ({id: 7 * (i + 1), properties: {height: 6, extrude: 'true', underground: 'false'}, geometry: {type: 'Polygon', coordinates: [ring(-240 + i * 40, -100)]}}));
    Object.assign(map, {querySourceFeatures: id => id === 'streets' ? found : [], isSourceLoaded: () => true, queryTerrainElevation: () => 100, getZoom: () => 16, isZooming: () => false});
    window.handed = 0; map.getSource('houses').setData = () => { window.handed++; };
    HOUSES.made = ''; houses();
  }, [SHORE, LE, LN]);
  const first = await heaters(); assert.equal(first[0], 1, 'the houses were not built'); assert(first[1] >= 8 && first[1] <= 12, 'heaters on twelve flat roofs: ' + first[1]);
  await page.evaluate(() => houses()); assert.deepEqual(await heaters(), first, 'nothing new in sight, and something changed');
  await page.click(LIFE_ROW); await page.waitForFunction(() => LAYERS.life.list().heater.length === 0, null, {timeout: 8000}).catch(() => {}); assert.equal((await heaters())[1], 0, 'switched off, and the heaters stay');
  await page.click(LIFE_ROW); await page.waitForFunction(n => { LAYERS.life.look(); return LAYERS.life.list().heater.length === n; }, first[1], {timeout: 15000}).catch(() => {});
  assert.deepEqual(await heaters(), first, 'switched on again: the same heaters, and the houses handed over once in all');
});

/* ---------- task M9: woods and orchards, wind turbines, lighthouses (3d/nature.js) ---------- */
const WILD = [32.87, 34.9], NKY = 111320, NKX = NKY * Math.cos(35 * Math.PI / 180);
const WOODS_ROW = '.layer:has-text("Woods and orchards")', TURBINES_ROW = '.layer:has-text("Wind turbines")', LIGHTS_ROW = '.layer:has-text("Lighthouses")';
// Made-up land round WILD, in metres east and north of it: a wood 1,200 m wide (twice in part, as from two tiles) whose west half lies high, an orchard and a vineyard south
// of it, a field and a park that get no tree, a road through the wood and a house in it. The stand-in for Mapbox has no land of its own.
const wildLand = (mid = WILD, wood = [-600, -100, 600, 500]) => { const at = (x, y) => [mid[0] + x / NKX, mid[1] + y / NKY], box = (x0, y0, x1, y1) => [[at(x0, y0), at(x1, y0), at(x1, y1), at(x0, y1), at(x0, y0)]];
  const area = (properties, b, id) => ({...(id ? {id} : {}), properties, geometry: {type: 'Polygon', coordinates: box(...b)}});
  return {landuse: [area({class: 'wood', type: 'wood'}, wood), area({class: 'wood', type: 'wood'}, [wood[0], 200, wood[2], wood[3]]), area({class: 'agriculture', type: 'orchard'}, [-300, -400, -50, -150], 77),
    area({class: 'agriculture', type: 'vineyard'}, [50, -400, 300, -150], 78), area({class: 'agriculture', type: 'farmland'}, [-300, -700, 300, -450]), area({class: 'park', type: 'park'}, [-900, -400, -700, -150])],
    road: [{properties: {class: 'secondary'}, geometry: {type: 'LineString', coordinates: [at(wood[0], 200), at(wood[2], 200)]}}],
    building: [area({height: 6, extrude: 'true', underground: 'false'}, [100, 300, 120, 315], 5)]}; };
const wild = (page, mid = WILD, wood) => page.evaluate(([mid, land]) => { Object.assign(map, {querySourceFeatures: (id, o) => id === 'streets' ? land[o?.sourceLayer] || [] : [], isSourceLoaded: () => true, isZooming: () => false,
  queryTerrainElevation: c => (Array.isArray(c) ? c[0] : c.lng) < mid[0] ? 1100 : 100}); }, [mid, wildLand(mid, wood)]);
const trees = page => page.evaluate(() => { if (!LAYERS.woods.look()) throw Error('the layer could not look'); return LAYERS.woods.list(); });
const fromWild = t => [(t.lon - WILD[0]) * NKX, (t.lat - WILD[1]) * NKY];
const inRows = (list, apart) => [...Array(8).keys()].some(a => { const turn = a * Math.PI / 8; return list.every(t => { const v = ((t.lat - 34.4) * NKY * Math.cos(turn) - (t.lon - 32) * NKX * Math.sin(turn)) / apart; return Math.abs(v - Math.round(v)) < .03; }); });
T('nature: the same trees stand in the same places every time; pines on the mountain, round trees and vines in rows; none on a road, at a house, in a field or in a park', {}, async page => {
  await jump(page, {center: WILD, zoom: 16, pitch: 0, bearing: 0}); await wild(page);
  const first = await trees(page); assert(first.length > 1200 && first.length < 4000, 'trees: ' + first.length);
  assert.deepEqual(await trees(page), first, 'a second look, and other trees');
  await page.evaluate(c => map.jumpTo({center: [c[0] + .05, c[1]]}), WILD); assert.equal((await trees(page)).length, 0, 'no wood there, and trees');
  await page.evaluate(c => map.jumpTo({center: c}), WILD); assert.deepEqual(await trees(page), first, 'away and back, and other trees');
  assert.equal(new Set(first.map(t => t.id)).size, first.length, 'a wood in two tiles, and a tree twice');
  const wood = first.filter(t => fromWild(t)[1] > -125), orchard = first.filter(t => t.kind === 'orchard'), vines = first.filter(t => t.kind === 'vine');
  assert(wood.length > 900 && wood.every(t => t.kind === 'pine' || t.kind === 'tree'), 'the wood'); assert(wood.filter(t => t.lon < WILD[0]).every(t => t.kind === 'pine'), 'on the mountain, and not a pine');
  const low = wood.filter(t => t.lon >= WILD[0]); assert(low.some(t => t.kind === 'pine') && low.some(t => t.kind === 'tree'), 'in the lowland, pines and round trees');
  assert(wood.every(t => { const [x, y] = fromWild(t); return x > -601 && x < 601 && y > -101 && y < 501; }), 'a tree outside its wood');
  assert(wood.every(t => Math.abs(fromWild(t)[1] - 200) >= 5), 'a tree on the road'); assert(wood.every(t => { const [x, y] = fromWild(t); return !(x > 95 && x < 125 && y > 295 && y < 320); }), 'a tree at the house');
  assert(orchard.length > 150 && orchard.every(t => { const [x, y] = fromWild(t); return x > -302 && x < -48 && y > -402 && y < -148; }), 'the orchard: ' + orchard.length); assert(inRows(orchard, 16), 'the orchard is not in rows');
  assert(vines.length > 150 && vines.every(t => { const [x, y] = fromWild(t); return x > 48 && x < 302 && y > -402 && y < -148; }), 'the vineyard: ' + vines.length); assert(inRows(vines, 20), 'the vines are not in rows');
  assert.equal(first.length, wood.length + orchard.length + vines.length, 'a tree in the field or in the park');
  assert.match(await page.locator(WOODS_ROW).innerText(), new RegExp('trees drawn where the map shows woods and fields\\s+' + first.length + '$'));
  await page.mouse.click(...await at(page, wood[0].lon, wood[0].lat)); assert.equal(await cardText(page), null, 'a tree has no card');
  // nearer, more trees, and those that stood still stand. Never more than 4,000, the nearest
  await page.evaluate(() => map.jumpTo({zoom: 17.2})); const close = await trees(page), ids = new Set(close.map(t => t.id)); assert.equal(close.length, 4000);
  assert.equal(await page.evaluate(() => LAYERS.woods.count), 4000); assert(first.filter(t => Math.hypot(...fromWild(t)) < 200).every(t => ids.has(t.id)), 'a tree that stood from afar is gone from near');
  // a slow map: every second tree, and always the same ones
  await page.evaluate(() => { map.jumpTo({zoom: 16}); SPEED.hold(2); }); const few = await trees(page), before = new Set(first.map(t => t.id));
  assert(few.length > first.length * .35 && few.length < first.length * .65, 'half of them: ' + few.length); assert(few.every(t => before.has(t.id))); assert.match(await page.locator(WOODS_ROW).innerText(), /fewer, to keep the map smooth/);
  assert(await page.evaluate(() => Object.values(LAYERS.woods.shapes).slice(0, 3).every(n => n <= 16)), 'a few triangles each');
});
T('nature: on a phone at most 1,000 trees', {size: {width: 390, height: 844}, touch: true}, async page => {
  await jump(page, {center: WILD, zoom: 17.2, pitch: 0, bearing: 0}); await wild(page); assert.equal((await trees(page)).length, 1000);
});
T('nature: switched off, far away or in a hidden tab no tree is drawn, and with the lighthouses off too the layer is not drawn at all', {}, async page => {
  await jump(page, {center: WILD, zoom: 16, pitch: 0, bearing: 0}); await wild(page); const first = await trees(page); assert(first.length > 1200);
  const frames = () => page.evaluate(() => new Promise(r => { const n = LAYERS.woods.frames; map.triggerRepaint(); map.once('render', () => setTimeout(() => r(LAYERS.woods.frames - n), 50)); }));
  assert(await frames() > 0, 'the layer is not drawn');
  await page.click(WOODS_ROW); await page.waitForTimeout(300); assert.deepEqual(await page.evaluate(() => [LAYERS.woods.list().length, LAYERS.woods.count, LAYERS.woods.triangles()]), [0, '', 0], 'switched off');
  assert.match(await page.locator(WOODS_ROW).innerText(), /fields$/, 'the row still counts'); assert.equal(await page.evaluate(() => map.getLayoutProperty('nature', 'visibility')), 'visible', 'the lighthouses are in the same layer');
  await page.click(LIGHTS_ROW); await page.waitForTimeout(300); assert.equal(await page.evaluate(() => map.getLayoutProperty('nature', 'visibility')), 'none'); assert.equal(await frames(), 0, 'both off, and the layer is drawn');
  await page.click(WOODS_ROW); assert.deepEqual(await trees(page), first, 'switched on again'); assert.equal(await page.evaluate(() => map.getLayoutProperty('nature', 'visibility')), 'visible');
  await page.evaluate(() => map.jumpTo({zoom: 14.2})); assert.equal((await trees(page)).length, 0, 'far away'); await page.evaluate(() => map.jumpTo({zoom: 14.6})); assert((await trees(page)).length > 200, 'from zoom 14.5');
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', {get: () => true, configurable: true}); document.dispatchEvent(new Event('visibilitychange')); }); assert.equal((await trees(page)).length, 0, 'a hidden tab');
});

const TURBINES = {'3d/turbines.json': [{c: [33, 34.9], n: 'ONE', farm: 'Made-up wind farm', hub: 85, rotor: 82.3, kw: 2000, make: 'Maker', model: 'M1', since: '2012', osm: 'node/1'}, {c: [33.01, 34.9], n: '', kw: 800, osm: 'node/2'}, {c: [33.005, 34.905], n: '', bare: 1}]};
// the wind at a made-up weather station 1.8 km east of the first turbine; `more` are other weather places
const blow = (page, knots, from, more = []) => page.evaluate(([knots, from, more]) => { SOURCES.weather[0] = () => { LAYERS.weather.items = [{name: 'Near', lon: 33.02, lat: 34.9, own: true, at: new Date().toISOString(), now: {wind: knots, dir: from, t: 12}}, ...more]; return [collection([])]; };
  refresh('weather'); }, [knots, from, more]);
const turbines = page => page.evaluate(() => LAYERS.turbines.list());
const turbinesStand = page => page.waitForFunction(() => LAYERS.turbines.list().length === 3 && map.getSource('turbines-3d').getModels().length === 3, null, {timeout: 20000}).catch(() => assert.fail('the turbines never stood'));
T('nature: a turbine stands still in a calm and in a storm and turns in a wind, facing the wind of the nearest weather place', {files: TURBINES}, async page => {
  await jump(page, {center: [33.005, 34.9], zoom: 14, pitch: 0, bearing: 0}); await blow(page, 3, 90); await turbinesStand(page);
  let l = await turbines(page); assert.deepEqual(l.map(t => [t.turns, t.facing]), [[0, 90], [0, 90], [0, 90]], 'a calm'); assert.equal(await page.evaluate(() => LAYERS.turbines.turning()), false); await rests(page);
  await blow(page, 20, 300); await page.waitForFunction(() => LAYERS.turbines.turning(), null, {timeout: 8000}); l = await turbines(page);
  assert(l.every(t => Math.abs(t.turns - (6 + 9 * 14 / 17)) < .01 && t.facing === 300), 'a wind of 20 knots from 300: ' + JSON.stringify(l));
  await page.waitForFunction(a => LAYERS.turbines.list()[0].angle !== a, l[0].angle, {timeout: 20000}).catch(() => assert.fail('the rotor does not turn'));
  const model = await page.evaluate(() => { const t = LAYERS.turbines.list()[0], m = map.getSource('turbines-3d').getModels().find(m => m.id === 't' + t.n); return [m.uri.split('/').pop(), [...m.orientation], [...m.nodeOverrides.get('rotor').orientation], t.angle, m.featureProperties.scale, m.nodes.length > 0]; });
  assert.equal(model[0], 'turbine.glb'); assert.deepEqual(model[1], [0, 0, 300], 'it faces the wind'); assert.deepEqual(model[2], [0, 0, model[3]], 'only the rotor turns, round its own axis'); assert.deepEqual(model[4], [1, 1, 1]);
  assert.equal(await page.evaluate(() => LAYERS.turbines.turns(5.9)), 0); assert.equal(await page.evaluate(() => LAYERS.turbines.turns(6)), 6); assert.equal(await page.evaluate(() => LAYERS.turbines.turns(40)), 15);
  // the nearest place with a wind decides: not a calm far away, and not a point at sea that has waves only
  await blow(page, 20, 300, [{name: 'Far', lon: 33.5, lat: 34.9, own: false, now: {wind: 2, dir: 10, at: Date.now()}}, {name: 'Sea', sea: true, lon: 33.001, lat: 34.9, now: {high: 1}}]); assert((await turbines(page)).every(t => t.turns > 13 && t.facing === 300));
  await page.mouse.click(...await at(page, 33, 34.9)); let t = await cardText(page);
  for (const want of [/^\W*ONE/, /Wind turbine of Made-up wind farm/, /2 MW/, /Maker M1/, /85 m above the ground/, /82\.3 m across/, /20 knots from north-west at Near, 1\.8 km away, measured now \(Department of Meteorology\)/, /turning about 13 times a minute: our estimate/,
    /© OpenStreetMap contributors, ODbL \(node\/1\)/, /at the size that OpenStreetMap gives/, /Nobody measures this turbine/]) assert.match(t || '', want);
  await page.click('#card .close'); await page.mouse.click(...await at(page, 33.01, 34.9)); t = await cardText(page); assert.match(t || '', /800 kW/); assert.match(t, /OpenStreetMap has no size for this one: it is drawn 85 m to the hub and 82 m across[\s\S]*That is a guess/);
  // on ground about which the page says nothing: the turbine stands, and has no dot and no card
  await page.click('#card .close'); await page.mouse.click(...await at(page, 33.005, 34.905)); assert.equal(await cardText(page), null, 'a card on bare ground');
  assert.equal(await page.evaluate(() => new Set(map.querySourceFeatures('turbines').map(f => f.properties.i)).size), 2); assert.match(await page.locator(TURBINES_ROW).innerText(), /they turn with the wind at the nearest weather place\s+2$/);
  await blow(page, 60, 300); await page.waitForFunction(() => !LAYERS.turbines.turning(), null, {timeout: 8000}); assert((await turbines(page)).every(t => t.turns === 0), 'a storm');
  await page.mouse.click(...await at(page, 33, 34.9)); assert.match(await cardText(page) || '', /standing still: above 49 knots such a turbine is stopped/); await page.click('#card .close');
  await blow(page, 20, 300); await page.waitForFunction(() => LAYERS.turbines.turning(), null, {timeout: 8000});
  await page.click(TURBINES_ROW); await page.waitForFunction(() => !LAYERS.turbines.turning() && map.getSource('turbines-3d').getModels().length === 0, null, {timeout: 8000}).catch(() => assert.fail('switched off, and they stand and turn'));
  assert.deepEqual(await page.evaluate(() => ['turbines', 'turbines-3d'].map(id => map.getLayoutProperty(id, 'visibility'))), ['none', 'none']); await rests(page);
  await page.click(TURBINES_ROW); await turbinesStand(page); await page.evaluate(() => map.jumpTo({center: [33.3, 34.9]})); await page.waitForFunction(() => !LAYERS.turbines.turning(), null, {timeout: 8000}).catch(() => assert.fail('none in sight, and they turn'));
});
T('nature: with reduced motion a turbine faces the wind and stands', {files: TURBINES, calm: true}, async page => {
  await jump(page, {center: [33.005, 34.9], zoom: 14, pitch: 0, bearing: 0}); await blow(page, 20, 300); await turbinesStand(page);
  const l = await turbines(page); assert(l.every(t => t.turns > 13 && t.facing === 300)); await page.waitForTimeout(1200);
  assert.equal(await page.evaluate(() => LAYERS.turbines.turning()), false); assert.deepEqual((await turbines(page)).map(t => t.angle), l.map(t => t.angle)); await rests(page);
  await page.mouse.click(...await at(page, 33, 34.9)); assert.match(await cardText(page) || '', /standing still: this device asked for less motion/);
});

// four made-up lights: one that flashes for a second every five, one without a rhythm, one on ground about which the page says nothing, one on a building of the basemap
const LIGHTS = {'3d/lighthouses.json': [{c: [33, 34.6], n: 'Made-up Point', names: {el: 'Φάρος', tr: 'Fener'}, lh: 30, range: 15, col: 'white', ch: 'Fl 5s', s: [1, 4], osm: 'node/9'}, {c: [33.01, 34.6], n: '', osm: 'node/10'},
  {c: [33.02, 34.6], n: '', lh: 20, col: 'red', ch: 'Fl(2) 10s', s: [1, 2, 1, 6], sg: 1, bare: 1}, {c: [33.03, 34.6], n: 'Harbour', h: 10, col: 'green', ch: 'Fl(2) 10s', s: [1, 2, 1, 6], sg: 1, b: 1, osm: 'way/3'}]};
// the lamps that the layer drew in a picture at that time of the lights' clock, and which lights it says are lit
const lamps = (page, time) => page.evaluate(time => new Promise(r => { if (time != null) LAYERS.lighthouses.clock = () => time; map.once('render', () => r([LAYERS.woods.last.lamps, LAYERS.lighthouses.list().map(x => x.lit)])); map.triggerRepaint(); }), time);
const lightsThere = page => page.waitForFunction(() => LAYERS.lighthouses.all.length === 4 && LAYERS.woods.last?.lamps === 0, null, {timeout: 20000}).catch(() => assert.fail('the lighthouses never came'));
T('nature: a lighthouse is dark by day and at dawn and lit at dusk and at night, in its own rhythm, steady where it has none', {files: LIGHTS}, async page => {
  await jump(page, {center: [33.015, 34.6], zoom: 13, pitch: 0, bearing: 0}); await lightsThere(page);
  assert.deepEqual(await lamps(page, 500), [0, [false, false, false, false]], 'by day');
  await page.evaluate(() => light('night'));
  assert.deepEqual(await lamps(page, 500), [2, [true, true, false, false]], 'night, half a second into the first one\'s flash');       // the lights do not start together: the third is 7.4 and the fourth 11.1 seconds ahead
  assert.deepEqual(await lamps(page, 1500), [1, [false, true, false, false]], 'the first is dark between its flashes, the one without a rhythm is steady');
  assert.deepEqual(await lamps(page, 3000), [2, [false, true, true, false]], 'the third flashes'); assert.deepEqual(await lamps(page, 9200), [2, [false, true, false, true]], 'the fourth flashes');
  assert.deepEqual(await lamps(page, 5500), [2, [true, true, false, false]], 'five seconds later the first flashes again');
  await page.evaluate(() => light('dusk')); assert.equal((await lamps(page, 500))[0], 2, 'dusk'); await page.evaluate(() => light('dawn')); assert.equal((await lamps(page, 500))[0], 0, 'dawn');
  // with the real clock a light that changes asks for a picture by itself
  await page.evaluate(() => { light('night'); LAYERS.lighthouses.clock = () => Date.now(); window.lampsSeen = new Set(); map.on('render', () => window.lampsSeen.add(LAYERS.woods.last.lamps)); map.triggerRepaint(); });
  await page.waitForFunction(() => window.lampsSeen.size > 1, null, {timeout: 20000}).catch(() => assert.fail('no light ever changed'));
  assert.deepEqual(await page.evaluate(() => LAYERS.lighthouses.list().map(x => x.tower)), [true, true, false, false], 'a tower where OpenStreetMap has a point; none on a building of the basemap, none on bare ground');
  assert.match(await page.locator(LIGHTS_ROW).innerText(), /lit when the map shows dusk or night\s+4$/);
  await page.mouse.click(...await at(page, 33, 34.6)); const t = await cardText(page);
  for (const want of [/^\W*Made-up Point\s+Lighthouse/, /Greek\s+Φάρος/, /Turkish\s+Fener/, /one flash every 5 seconds \(Fl 5s\)/, /white/, /30 m/, /15 sea miles/, /lit: the map shows night/, /© OpenStreetMap contributors, ODbL \(node\/9\)/, /the tower is drawn for the eye/]) assert.match(t || '', want);
  await page.click('#card .close'); await page.mouse.click(...await at(page, 33.03, 34.6)); assert.match(await cardText(page) || '', /2 flashes every 10 seconds \(Fl\(2\) 10s\)[\s\S]*How long one flash lasts is our guess/);
  await page.click('#card .close'); await page.mouse.click(...await at(page, 33.01, 34.6)); assert.match(await cardText(page) || '', /no rhythm in OpenStreetMap: shown steady[\s\S]*12 m high: a guess/);
  // on ground about which the page says nothing: the light, and no dot, no card, no name
  await page.click('#card .close'); await page.mouse.click(...await at(page, 33.02, 34.6)); assert.equal(await cardText(page), null, 'a card on bare ground');
  assert.equal(await page.evaluate(() => new Set(map.querySourceFeatures('lighthouses').map(f => f.properties.i)).size), 3); assert.equal(await page.evaluate(() => LAYERS.lighthouses.items.some(x => x.bare)), false);
  await loaded(page); assert.deepEqual(await ask(page, 'made-up point'), ['Made-up Point | Lighthouse']); assert((await ask(page, 'Φάρος')).includes('Made-up Point | Lighthouse'), 'not found by its Greek name');
  await page.fill('#q', ''); await page.click(LIGHTS_ROW); await page.waitForTimeout(300); assert.deepEqual(await page.evaluate(() => [map.getLayoutProperty('lighthouses', 'visibility'), LAYERS.lighthouses.list().some(x => x.lit)]), ['none', false], 'switched off');
});
T('nature: review: no trees outside the field after the row spacing varies', {}, async page => {
  await jump(page, {center: WILD, zoom: 17, pitch: 0});
  await page.evaluate(land => {
    Object.assign(map, {querySourceFeatures: (id, o) => o.sourceLayer === 'landuse' ? [land.landuse[2]] : [],
      isSourceLoaded: () => true, isZooming: () => false, queryTerrainElevation: () => 0});
  }, wildLand());
  const list = await trees(page);
  assert(list.length > 500);
  assert(list.every(t => { const [x, y] = fromWild(t); return x >= -300.06 && x <= -49.94 && y >= -400.06 && y <= -149.94; }), 'an olive outside the orchard');
});
T('nature: review: switching off cancels a tree search between pieces', {}, async page => {
  await jump(page, {center: WILD, zoom: 17, pitch: 0}); await wild(page);
  await page.evaluate(() => {
    const ask = map.querySourceFeatures;
    window.afterOff = 0;
    map.querySourceFeatures = (id, o) => {
      if (o.sourceLayer === 'landuse' && LAYERS.woods.on) {
        setTimeout(() => [...document.querySelectorAll('.layer')].find(b => b.textContent.startsWith('Woods and orchards')).click());
        const end = performance.now() + 6; while (performance.now() < end) {}
      }
      if (!LAYERS.woods.on && o.sourceLayer === 'road') afterOff++;
      return ask(id, o);
    };
    LAYERS.woods.start();
  });
  await page.waitForFunction(() => !LAYERS.woods.on);
  await page.waitForTimeout(700);
  assert.equal(await page.evaluate(() => afterOff), 0, 'roads still queried for trees');
});
T('nature: review: more than 32 towers and lamps at Cyprus midnight', {calm: true, files: {
  '3d/lighthouses.json': Array.from({length: 128}, (_, i) => ({c: [33 + i / 1000, 35], n: ''}))
}}, async page => {
  await page.evaluate(() => { shown = Date.parse('2027-01-02T00:00:00+02:00'); light(); LAYERS.woods.look(); });
  assert.equal(await page.evaluate(() => preset()), 'night');
  assert.equal((await lamps(page, 0))[0], 128);
});
T('nature: review: empty files and invalid flash data are unavailable', {files: {
  '3d/turbines.json': [], '3d/lighthouses.json': [{c: [33, 35], n: '', s: [0, 0]}]
}}, async page => {
  assert.deepEqual(await page.evaluate(() => [LAYERS.turbines.lost, LAYERS.lighthouses.lost]), [true, true]);
});
T('nature: review: a late model wind says when, not now', {files: TURBINES}, async page => {
  await page.evaluate(() => {
    LAYERS.weather.items = [{name: 'Model', lon: 33, lat: 34.9, now: {wind: 15, dir: 90, at: Date.parse('2026-12-31T22:00Z')}}];
    CARDS.turbines(LAYERS.turbines.items[0]);
  });
  assert.match(await cardText(page), /1 Jan, 00:00.*Open-Meteo/);
});
T('nature: review: delayed Turkish and Greek names on a 320px phone by keyboard', {size: {width: 320, height: 568}, touch: true, calm: true,
  before: `const original = window.fetch; window.fetch = (url, ...args) => String(url).endsWith('lighthouses.json') ? new Promise(resolve => window.releaseLights = () => resolve(original(url, ...args))) : original(url, ...args);`,
  files: {'3d/lighthouses.json': [{c: [33.32, 35.34], n: '<b>Φάρος</b>', names: {el: 'Φάρος', tr: 'Deniz Feneri'}}]}}, async page => {
  await page.keyboard.press('/'); await loaded(page);
  for (let i = 0; i < 2; i++) await page.keyboard.press('Escape');
  await page.evaluate(() => window.releaseLights());
  await page.waitForFunction(() => LAYERS.lighthouses.items.length);
  for (const q of ['Φάρος', 'Deniz Feneri']) {
    await page.keyboard.press('/'); await page.keyboard.insertText(q);
    await page.waitForFunction(() => document.querySelector('#search [role=option]')?.textContent.includes('Φάρος'));
    await page.keyboard.press('Enter');
    assert.match(await cardText(page), /<b>Φάρος<\/b>/);
    assert.equal(await page.locator('#card h2 b').count(), 0);
    assert(await page.evaluate(() => document.querySelector('#card').scrollWidth <= 320));
    for (let i = 0; i < 80 && !await page.evaluate(() => document.activeElement.matches('#card .close')); i++) await page.keyboard.press('Tab');
    assert(await page.evaluate(() => document.activeElement.matches('#card .close')));
    await page.keyboard.press('Enter');
    assert.equal(await cardText(page), null);
  }
});
T('nature: with reduced motion every light is steady', {files: LIGHTS, calm: true}, async page => {
  await jump(page, {center: [33.015, 34.6], zoom: 13, pitch: 0, bearing: 0}); await lightsThere(page); await page.evaluate(() => light('night'));
  for (const time of [500, 1500, 3000]) assert.deepEqual(await lamps(page, time), [4, [true, true, true, true]]);
  await page.evaluate(() => { LAYERS.lighthouses.clock = () => Date.now(); }); await rests(page);
  await page.mouse.click(...await at(page, 33, 34.6)); assert.match(await cardText(page) || '', /Shown steady, because this device asked for less motion/);
});
T('nature: the real files: turbines and lighthouses on the island, nothing said about bare ground; the search finds a lighthouse and a wind farm; both looks; the credit', {}, async page => {
  await page.waitForFunction(() => LAYERS.turbines.items.length && LAYERS.lighthouses.all.length, null, {timeout: 20000});
  const [t, l, rows] = await page.evaluate(() => [LAYERS.turbines.all, LAYERS.lighthouses.all, document.querySelector('.layers').innerText]); assert(t.length >= 50 && l.length >= 4, `${t.length} turbines, ${l.length} lighthouses`);
  for (const x of [...t, ...l]) { assert(x.lon > 32.2 && x.lon < 34.7 && x.lat > 34.5 && x.lat < 35.75); if (x.bare) assert(!x.n && !x.osm && !x.wikidata && !x.names && !x.farm, 'something is said about bare ground'); }
  assert(!/militar|army|base|camp|barracks|guard/i.test(JSON.stringify([t, l])), 'a word about a military place');
  assert.match(rows, new RegExp('Wind turbines\\s+they turn with the wind at the nearest weather place\\s+' + t.filter(x => !x.bare).length)); assert.match(rows, new RegExp('Lighthouses\\s+lit when the map shows dusk or night\\s+' + l.length));
  assert.match(rows, /Woods and orchards\s+trees drawn where the map shows woods and fields/);
  await loaded(page); const named = l.find(x => x.n && !x.bare), farm = t.find(x => x.farm);
  assert((await ask(page, named.n)).includes(named.n + ' | Lighthouse'), 'the search does not find ' + named.n); assert((await ask(page, farm.farm)).some(x => x.startsWith(farm.farm + ' | Wind farm, ')), 'the search does not find ' + farm.farm);
  await page.fill('#q', ''); await page.evaluate(() => FINDS.windfarms.open(FINDS.windfarms.items()[0])); assert.match(await cardText(page) || '', /Wind farm[\s\S]*Turbines\s+\d+ in OpenStreetMap[\s\S]*© OpenStreetMap contributors, ODbL/);
  assert.match(await page.innerText('.mapboxgl-ctrl-attrib'), /Wind turbines, lighthouses: © OpenStreetMap contributors, ODbL/);
  await page.locator('#look button', {hasText: 'Satellite'}).click();
  await page.waitForFunction(() => ready && ['nature', 'turbines', 'lighthouses', 'turbines-3d'].every(id => map.getLayer(id)) && map.querySourceFeatures('turbines').length > 0 && map.querySourceFeatures('lighthouses').length > 0, null, {timeout: 20000}).catch(() => assert.fail('the layers did not come back'));
});
T('nature: when its files do not come the rows say so, and nothing is drawn', {files: {'3d/turbines.json': '{"no": "list"}', '3d/lighthouses.json': [{c: [0, 0], n: 'Nowhere'}]}}, async page => {
  await page.waitForFunction(() => LAYERS.turbines.lost && LAYERS.lighthouses.lost, null, {timeout: 20000}); const rows = await page.innerText('.layers');
  assert.match(rows, /Wind turbines\s+not available/); assert.match(rows, /Lighthouses\s+not available/);
  await jump(page, {center: [33.005, 34.9], zoom: 14, pitch: 0, bearing: 0}); await page.evaluate(() => light('night')); await page.waitForTimeout(600);
  assert.deepEqual(await page.evaluate(() => [LAYERS.turbines.list().length, LAYERS.lighthouses.list().length, map.querySourceFeatures('turbines').length, map.querySourceFeatures('lighthouses').length]), [0, 0, 0, 0]);
});

/* ---------- task M17: every district with its own look (3d/districts.js) ---------- */
const AT_INSIDE_SOUTH = [33.3630, 35.1722], AT_INSIDE_NORTH = [33.3640, 35.1790], AT_FAMAGUSTA = [33.9415, 35.1250], AT_ZONE = [33.3640, 35.1748], AT_LIMASSOL = [33.0452, 34.6838], AT_KYRENIA = [33.3185, 35.3395], AT_KAKOPETRIA = [32.9040, 34.9872];
const districtsAt = async (page, centre) => { await jump(page, {center: centre, zoom: 16, pitch: 0, bearing: 0});
  await page.waitForFunction(() => !!HOUSES.district(map.getCenter()), null, {timeout: 20000}).catch(() => assert.fail('the files of the districts never came')); };
// Builds the houses from made-up blocks, [number, lon, lat, metres wide, metres deep, height, kind]: what the map is handed for each, whether it has lines for windows, and the boxes round it
const built = (page, blocks, o = {}) => page.evaluate(([blocks, o]) => {
  const LN = 1 / 111320, square = (lon, lat, wide, deep) => { const LE = LN / Math.cos(lat * Math.PI / 180); return [[[lon, lat], [lon + wide * LE, lat], [lon + wide * LE, lat + deep * LN], [lon, lat + deep * LN], [lon, lat]]]; };
  const found = blocks.map(([id, lon, lat, wide, deep, height, type]) => ({id, properties: {height, extrude: 'true', ...(type ? {type} : {})}, geometry: {type: 'Polygon', coordinates: square(lon, lat, wide, deep)}}));
  const land = (o.industry || []).map(([lon, lat, m]) => ({properties: {class: 'industrial'}, geometry: {type: 'Polygon', coordinates: square(lon - m * LN / Math.cos(lat * Math.PI / 180), lat - m * LN, 2 * m, 2 * m)}}));
  Object.assign(map, {querySourceFeatures: (id, q) => id !== 'streets' ? [] : q?.sourceLayer === 'landuse' ? land : found, isSourceLoaded: () => true, queryTerrainElevation: () => o.ground ?? 120, getZoom: () => 16, isZooming: () => false});
  let sent = {features: []}; HOUSES.plain = true; map.getSource('houses').setData = d => { sent = d; }; map.getSource('districts').setData = d => { window.BOXES = d; };
  if (o.share) SPEED.share = o.share;
  HOUSES.made = ''; houses();
  const out = {};
  for (const f of sent.features) { const h = out[f.id] ||= {lines: 0, boxes: []}; if (f.geometry.type === 'LineString') h.lines++; else h.p = f.properties; }
  for (const f of window.BOXES?.features || []) (out[f.id] ||= {lines: 0, boxes: []}).boxes.push({...f.properties, corners: f.geometry.coordinates[0].length - 1, ring: f.geometry.coordinates[0]});
  return out;
}, [blocks, o]);
T('districts: review zooming out removes detail even after changing rows', {}, async page => {
  await districtsAt(page, AT_LIMASSOL);
  const visibility = () => page.evaluate(() => { show(); return ['houses', 'districts'].map(k => map.getLayoutProperty(k, 'visibility') !== 'none'); });
  await jump(page, {zoom: 14.8}); assert.deepEqual(await visibility(), [false, false]);
  await jump(page, {zoom: 15.1}); assert.deepEqual(await visibility(), [true, true]);
});
T('districts: review late industrial land, changed type and empty streets', {}, async page => {
  await districtsAt(page, AT_LIMASSOL);
  const block = [971, ...AT_LIMASSOL, 18, 12, 6], industry = [[...AT_LIMASSOL, 60]];
  const a = await built(page, [block]), b = await built(page, [block], {industry}), c = await built(page, [[...block, 'apartments']]);
  assert.deepEqual([a[971].p.look, b[971].p.look, c[971].p.look], ['plain', 'shed', 'flats']);
  assert.deepEqual(await built(page, []), {});
});
T('districts: review upper floors on low and tall flats', {}, async page => {
  await districtsAt(page, AT_LIMASSOL);
  const town = await built(page, [6.2, 31].map((h,i) => [980+i, AT_LIMASSOL[0]+i*.0005, AT_LIMASSOL[1], 20, 12, h, 'apartments']));
  assert.deepEqual(Object.values(town).map(h => h.boxes.filter(b => Math.abs(b.to-b.from-.25)<.01).length), [1,9]);
});
T('districts: review a decoration click at midnight on a narrow phone', {size:{width:320,height:568}, touch:true, calm:true}, async page => {
  await districtsAt(page, AT_KYRENIA);
  await page.focus('#fold'); await page.keyboard.press('Enter');
  const row = page.locator('.layer:has-text("Houses by district")');
  for (let i=0; i<60 && !await row.evaluate(b => b === document.activeElement); i++) await page.keyboard.press('Tab');
  assert(await row.evaluate(b => b === document.activeElement && b.scrollWidth <= b.clientWidth));
  await page.keyboard.press('Enter'); assert.equal(await row.getAttribute('aria-pressed'), 'false');
  await page.keyboard.press('Enter'); await page.keyboard.press('Escape');
  const r = await page.evaluate(([x,y]) => {
    shown = Date.parse('2027-01-01T00:00:00+02:00'); glow();
    const point = map.project([x,y]), f = {id: 123, properties:{height:12, name:'Λευκωσία <b>Girne</b> Şehir'.repeat(5000)},geometry:{type:'Polygon',coordinates:[[[x,y],[x+.0002,y],[x+.0002,y+.0001],[x,y]]]}};
    map.queryRenderedFeatures = (_,q) => q.layers.includes('blocks') ? [f] : q.layers.includes('districts') ? [{layer:{id:'districts'},properties:{}}] : [];
    map.fire('click', {point, lngLat:map.unproject(point)});
    return [preset(), $('#card').scrollWidth <= $('#card').clientWidth, !!$('#card b')];
  }, AT_KYRENIA);
  assert.deepEqual(r, ['night',true,false]); assert.match(await cardText(page), /guess from the place/);
  await page.keyboard.press('Escape'); assert.equal(await cardText(page), null);
});
T('districts: review visible houses open even when blocks have no hits', {}, async page => {
  await districtsAt(page, AT_LIMASSOL);
  const cards = await page.evaluate(([x,y]) => {
    const point = map.project([x,y]);
    return ['plain','bare'].map(look => {
      const f = {id: 99, layer:{id:'houses'}, properties:{source_id:99, high:3, tiles:look==='plain', to:25.2, look},geometry:{type:'Polygon',coordinates:[[[x,y],[x+.0002,y],[x+.0002,y+.0002],[x,y]]]}};
      map.queryRenderedFeatures = (_,q) => q.layers.includes('houses') ? [f] : [];
      map.fire('click',{point,lngLat:map.unproject(point)});
      return $('#card').hidden ? null : $('#card').innerText;
    });
  }, AT_LIMASSOL);
  assert.match(cards[0], /House of the plain[\s\S]*2\.2 m more/); assert.equal(cards[1], null);
});
T('districts: review card follows the ground used for the roof and never invents zero', {}, async page => {
  await districtsAt(page, AT_KAKOPETRIA);
  const cards = await page.evaluate(([x,y]) => {
    const point = map.project([x,y]), f = {id:111, properties:{height:6}, geometry:{type:'Polygon',coordinates:[[[x,y],[x+.0002,y],[x+.0002,y+.0002],[x,y+.0002],[x,y]]]}};
    map.queryRenderedFeatures = (_,q) => q.layers.includes('blocks') ? [f] : [];
    return [true,false].map(available => {
      map.queryTerrainElevation = ([u,v]) => !available ? null : u === x || v === y ? 510 : 490;
      map.fire('click',{point,lngLat:map.unproject(point)}); return $('#card').innerText;
    });
  }, AT_KAKOPETRIA);
  assert.deepEqual(cards.map(s => [s.includes('Mountain village house'), /\b0 m above the sea/.test(s)]), [[true,false],[false,false]]);
});
T('districts: review broken exclusion data must not enable styles', {files:{'3d/districts.json':{origin:[32,34.4],unit:1e-5,plain:[[]]}}}, async page => {
  await jump(page,{center: AT_ZONE,zoom:16});
  await page.waitForFunction(() => LAYERS.districts.lost || HOUSES.district(map.getCenter()));
  assert(await page.evaluate(() => LAYERS.districts.lost && !HOUSES.district(map.getCenter())));
});
T('districts: review retry restores the disclaimer after a timeout', {before:`
  const fetch0 = window.fetch, timeout0 = window.setTimeout; let fail = true;
  window.fetch = (url, opts) => {
    if (fail && String(url).endsWith('3d/districts.json')) { fail = false; return new Promise((_, reject) => opts.signal.addEventListener('abort', () => reject(Error('timeout')))); }
    return fetch0(url,opts);
  };
  const signal = AbortSignal.timeout.bind(AbortSignal); AbortSignal.timeout = ms => signal(ms === 20000 && fail ? 150 : ms);
  window.setTimeout = (fn,ms,...args) => timeout0(fn,ms === 60000 ? 100 : ms,...args);
`}, async page => {
  await jump(page,{center: AT_ZONE,zoom:16});
  await page.waitForFunction(() => { LAYERS.districts.start(); return !!HOUSES.district(map.getCenter()); },null,{timeout:10000});
  assert.match(await page.innerText('.layer:has-text("Houses by district")'), /guess from the place/);
});
T('districts: each rule with one made-up block, the order of the rules, and the edge between two looks', {}, async page => {
  await districtsAt(page, AT_INSIDE_SOUTH);
  const r = await page.evaluate(([S, N, F, Z, L, K, M]) => {
    const D = LAYERS.districts, rule = (p, [x, y], ground = 120, industry = false) => D.rule(p, x, y, ground, industry), out = {};
    out.rules = [rule({height: 41}, L), rule({height: 8, type: 'warehouse'}, L), rule({height: 6}, L, 120, true), rule({height: 6}, S), rule({height: 6}, N), rule({height: 6}, F), rule({height: 6}, M, 700),
      rule({height: 13}, L), rule({height: 6, type: 'apartments'}, L), rule({height: 6}, L), rule({height: 6}, K, 20), rule({height: 6}, Z)];
    // which rule comes first
    out.order = [rule({height: 60}, S), rule({height: 60}, Z), rule({height: 60, type: 'warehouse'}, L), rule({height: 6, type: 'warehouse'}, M, 700), rule({height: 6, type: 'warehouse'}, S), rule({height: 13, type: 'apartments'}, M, 700), rule({height: 13, type: 'apartments'}, S),
      rule({height: 6, type: 'house'}, L, 120, true), rule({height: 12, type: 'church'}, L, 120, true), rule({height: 12, type: 'church'}, L), rule({height: 12, type: 'mosque'}, M, 700), rule({height: 12, type: 'school'}, S)];
    // the edge between two looks
    out.edges = [rule({height: 6}, L, 499.9), rule({height: 6}, L, 500), rule({height: 40}, L), rule({height: 40.01}, L), rule({height: 9.49}, L), rule({height: 9.5}, L)];
    // from the middle of old Nicosia to the south in steps of five metres: inside the walls, and then outside for good
    const walk = []; for (let m = 300; m <= 1100; m += 5) walk.push(rule({height: 6}, [33.3630, 35.1754 - m / 111320]));
    out.last = walk.lastIndexOf('walled') * 5 + 300; out.once = walk.indexOf('plain') === walk.lastIndexOf('walled') + 1 && walk.every(x => x === 'walled' || x === 'plain');
    out.walls = LAYERS.models.items.filter(m => m.parts).length;
    return out;
  }, [AT_INSIDE_SOUTH, AT_INSIDE_NORTH, AT_FAMAGUSTA, AT_ZONE, AT_LIMASSOL, AT_KYRENIA, AT_KAKOPETRIA]);
  assert.deepEqual(r.rules, ['tower', 'shed', 'shed', 'walled', 'walled', 'walled', 'mountain', 'flats', 'flats', 'plain', 'plain', ''], 'one block for each rule');
  assert.deepEqual(r.order, ['tower', '', 'tower', 'shed', 'shed', 'mountain', 'walled', 'plain', 'plain', 'plain', 'mountain', 'walled'], 'the first rule that fits');
  assert.deepEqual(r.edges, ['plain', 'mountain', 'flats', 'tower', 'plain', 'flats'], '500 m above the sea, 40 m and 9.5 m high');
  assert(r.once, 'the line of the walls is crossed more than once on the way south'); assert(r.last > 600 && r.last < 900, `the walls of Nicosia end ${r.last} m south of the middle`);
  assert.equal(r.walls, 2, 'the two rings of walls of 3d/models.json');
});
T('districts: the same house twice, a little difference from house to house, and the same on both sides of the buffer zone', {}, async page => {
  await districtsAt(page, AT_INSIDE_SOUTH);
  const r = await page.evaluate(([S, N, L, K, M]) => {
    const D = LAYERS.districts, look = (id, p, [x, y], ground = 120) => JSON.stringify(D.look(id, p, x, y, ground, 120, false)), p = {height: 6.5}, flats = {height: 13, type: 'apartments'}, out = {};
    out.twice = look(77, p, S) === look(77, p, S) && look(12345678901, flats, L) === look(12345678901, flats, L);
    out.sides = [look(77, p, S) === look(77, p, N), look(78, flats, K, 20) === look(78, flats, L, 20), look(79, p, K, 20) === look(79, p, L, 20), look(80, {height: 60}, K, 20) === look(80, {height: 60}, L, 20), look(81, {height: 5, type: 'warehouse'}, K, 20) === look(81, {height: 5, type: 'warehouse'}, L, 20)];
    const many = Array.from({length: 60}, (_, i) => D.look(1000 + i, p, S[0], S[1], 120, 120, false).props);
    out.walls = new Set(many.map(x => x.wall)).size; out.shutters = new Set(many.map(x => x.pane)).size; out.colours = many.every(x => [x.wall, x.top, x.pane].every(c => /^#[0-9a-f]{6}$/.test(c)));
    // a little: no wall is far from the seven sandstones of the look
    const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), near = c => HOUSES.kinds.walled.wall.some(w => rgb(w).every((v, i) => Math.abs(v - rgb(c)[i]) <= 12));
    out.little = many.every(x => near(x.wall));
    out.moved = look(77, p, S).includes('"look":"walled"') && look(77, p, M, 700).includes('"look":"mountain"');
    return out;
  }, [AT_INSIDE_SOUTH, AT_INSIDE_NORTH, AT_LIMASSOL, AT_KYRENIA, AT_KAKOPETRIA]);
  assert.equal(r.twice, true, 'the same house came out differently the second time'); assert.deepEqual(r.sides, [true, true, true, true, true], 'north and south of the buffer zone differ');
  assert(r.walls >= 8 && r.shutters >= 4 && r.colours, `${r.walls} walls and ${r.shutters} shutters among 60 houses`); assert(r.little, 'a wall is far from the colours of its look'); assert(r.moved);
  // through the page itself: the map is moved and the houses are built again, and a house keeps what it had
  const blocks = [[801, AT_INSIDE_SOUTH[0], AT_INSIDE_SOUTH[1], 9, 8, 6.5], [802, AT_INSIDE_SOUTH[0] + 3e-4, AT_INSIDE_SOUTH[1], 9, 8, 6.5], [803, AT_INSIDE_SOUTH[0], AT_INSIDE_SOUTH[1] + 3e-4, 9, 8, 6.5]];
  const first = await built(page, blocks); await jump(page, {center: [AT_INSIDE_SOUTH[0] + 4e-4, AT_INSIDE_SOUTH[1] + 2e-4], zoom: 16, pitch: 0, bearing: 0}); const second = await built(page, blocks);
  assert.deepEqual(second, first); assert.equal(first[801].p.look, 'walled'); assert.equal(first[801].boxes.length, 1);
});
T('districts: what each look is handed to the map as, and the small things round the houses near the middle', {}, async page => {
  await districtsAt(page, AT_LIMASSOL);
  const [x, y] = AT_LIMASSOL, E = 1 / 111320 / Math.cos(y * Math.PI / 180), N = 1 / 111320, at = (east, north) => [x + east * E, y + north * N];
  const town = await built(page, [[901, ...at(0, 0), 10, 8, 6], [903, ...at(40, 0), 10, 8, 6], [910, ...at(0, 40), 20, 12, 13, 'apartments'], [911, ...at(40, 40), 20, 20, 60], [912, ...at(-60, 0), 30, 20, 8, 'warehouse'], [913, ...at(-60, 60), 30, 20, 8],
    [914, ...at(-85, 40), 10, 8, 6, 'house'], [915, ...at(80, 0), 14, 24, 12, 'church'], [916, ...at(0, 420), 20, 12, 13, 'apartments'], [917, ...at(80, 60), 10, 8, 6], [918, ...at(80, 52), 10, 6, 6]], {ground: 30, industry: [[...at(-45, 30), 45]]});
  const looks = Object.fromEntries(Object.entries(town).map(([id, h]) => [id, h.p.look])), kinds = await page.evaluate(() => HOUSES.kinds);
  assert.deepEqual(looks, {901: 'plain', 903: 'plain', 910: 'flats', 911: 'tower', 912: 'shed', 913: 'shed', 914: 'plain', 915: 'plain', 916: 'flats', 917: 'plain', 918: 'plain'});
  // the plain: a tiled roof on six in seven as before (901 = 7 x 128 + 5, 903 = 7 x 129), white or ochre, and a yard wall of six corners no higher than a man
  assert.deepEqual([town[901].p.tiles, town[901].p.roof !== 'flat', town[903].p.tiles, town[903].p.roof, town[901].lines], [true, true, false, 'flat', 1]);
  assert.equal(town[901].boxes.length, 1); assert.equal(town[901].boxes[0].corners, 6); assert(town[901].boxes[0].to - 30 <= 1.6 && town[901].boxes[0].from < 30);
  assert.equal(town[917].boxes.length, 0, 'a yard wall on the neighbour\u2019s house'); assert.equal(town[915].boxes.length, 0, 'a church got something on its walls'); assert.equal(town[915].p.tiles, false);
  // flats: a flat roof, four floors; a balcony and an awning on each floor above the ground, a dark band round the ground floor, four columns, two cars
  const flats = town[910], deep = b => b.to - b.from;
  assert.deepEqual([flats.p.roof, flats.p.tiles, flats.lines, flats.boxes.length, Math.round(13 / kinds.flats.floor)], ['flat', false, 1, 13, 4]);
  assert.equal(flats.boxes.filter(b => Math.abs(deep(b) - 1) < .01 && b.from > 32).length, 3, 'balconies'); assert.equal(flats.boxes.filter(b => Math.abs(deep(b) - .25) < .01).length, 3, 'awnings');
  assert.equal(new Set(flats.boxes.filter(b => Math.abs(deep(b) - .25) < .01).map(b => b.c)).size, 1, 'the awnings of one block have one colour'); assert(flats.boxes.every(b => b.from >= 28.9 && b.to <= 43.01));
  assert.equal(flats.boxes.filter(b => b.c === '#4f5357').length, 1, 'the dark ground floor'); assert.equal(flats.boxes.filter(b => Math.abs(deep(b) - 1.6) < .01).length, 2, 'cars');
  assert.equal(town[916].boxes.length, 0, 'a block 420 m from the middle of the map has balconies'); assert.equal(town[916].p.look, 'flats');
  // a tower: glass from side to side between slabs, nothing hung on it. A shed: a gable, no windows, one wide door
  assert.deepEqual([town[911].p.roof, town[911].boxes.length, town[911].lines, kinds.tower.window[0]], ['flat', 0, 1, 1]); assert.match(town[911].p.pane, /^#/);
  for (const id of [912, 913]) { assert.deepEqual([town[id].p.roof, town[id].lines, town[id].boxes.length, town[id].p.tiles], ['gabled', 0, 1, false], 'shed ' + id); assert.equal(town[id].boxes[0].c, kinds.shed.door); }
  assert.equal(town[914].p.look, 'plain', 'a house on industrial land is a house');
  // with half of everything (3d/speed.js), half as many houses have something round them: here all eight fit either way, so the boxes are the same
  // inside the walls: sandstone, a low tiled roof, shutters, a bay window on a house of two floors and none on one of one floor
  await districtsAt(page, AT_INSIDE_SOUTH); const [a, b] = AT_INSIDE_SOUTH;
  const old = await built(page, [[921, a, b, 9, 8, 6.5], [922, a + 3e-4, b, 9, 8, 4], [923, a, b + 3e-4, 30, 30, 12]]);
  assert.deepEqual([old[921].p.look, old[921].p.roof, old[921].p.tiles, old[921].boxes.length, old[922].boxes.length, old[923].p.roof], ['walled', 'hipped', true, 1, 0, 'flat']);
  assert(old[921].boxes[0].from >= 120 + 3 && old[921].boxes[0].to <= 120 + 6.5, 'the bay window is not on the upper floor'); assert(kinds.walled.window[1] > kinds.walled.window[0] * 2, 'the shutters are not tall');
  // in the mountains: stone, a steep roof on every house, a balcony of wood
  await districtsAt(page, AT_KAKOPETRIA); const [c, d] = AT_KAKOPETRIA;
  const high = await built(page, [[931, c, d, 9, 8, 6.5], [938, c + 3e-4, d, 9, 8, 6.5], [933, c, d + 3e-4, 40, 40, 6]], {ground: 700});
  assert.deepEqual([high[931].p.look, high[931].p.roof, high[931].p.tiles, high[938].p.tiles, high[931].boxes.length, high[933].p.roof], ['mountain', 'gabled', true, true, 1, 'flat']);
  assert(Math.abs(high[931].boxes[0].to - high[931].boxes[0].from - 1) < .01);
  // The map has most village houses 3 m high: the tiled roof of such a house is drawn on top of its walls, up to a ridge at 5.2 m. Nothing is added to a house of two floors or to a flat roof
  const low = await built(page, [[951, c, d, 9, 8, 3], [952, c + 3e-4, d, 9, 8, 4.5], [953, c, d + 3e-4, 9, 8, 6], [954, c + 3e-4, d + 3e-4, 40, 40, 3]], {ground: 700});
  assert.deepEqual([951, 952, 953, 954].map(id => +(low[id].p.to - 700).toFixed(2)), [5.2, 5.2, 6, 3]); assert.deepEqual([951, 952, 953, 954].map(id => low[id].p.high), [3, 4.5, 6, 3], 'the height that the map has is kept');
  assert.equal(low[951].boxes.length, 1, 'a porch on a house of one floor'); assert(low[951].boxes[0].to <= 703);
  await page.evaluate(() => CARDS.districts({p: {height: 3}, style: 'mountain', height: 700, rise: 2.2})); assert.match(await cardText(page), /Height\s+3 m, as the map has it\. The tiled roof is drawn on top of these low walls, 2\.2 m more/);
});
T('districts: the buffer zone stays plain and empty, and the file names nothing', {}, async page => {
  await districtsAt(page, AT_ZONE);
  const [x, y] = AT_ZONE, zone = await built(page, [[941, x, y, 10, 8, 6.5], [942, x + 1e-4, y + 1e-4, 20, 12, 13, 'apartments'], [943, x - 5e-5, y - 4e-5, 10, 9, 60]]);
  for (const id of [941, 942, 943]) { assert.deepEqual([zone[id].p.look, zone[id].p.roof, zone[id].p.tiles, zone[id].lines, zone[id].boxes.length], ['bare', 'flat', false, 0, 0], 'block ' + id); assert.equal(zone[id].p.pane, undefined); }
  assert.equal(new Set([941, 942, 943].map(id => zone[id].p.wall)).size, 1, 'one colour for all of them');
  await page.evaluate(() => { document.querySelector('#card').hidden = true; CARDS.districts({p: {height: 6}, style: '', height: 150}); }); assert.equal(await cardText(page), null, 'a card opened on that ground');
  // the file: outlines and nothing else. No name, no kind, no number of anything
  const file = JSON.parse(fs.readFileSync(require('path').join(__dirname, '../../3d/districts.json'), 'utf8'));
  assert.deepEqual(Object.keys(file), ['credit', 'made', 'osm', 'origin', 'unit', 'plain']); assert(file.plain.length > 100 && file.plain.every(a => a.every(r => r.length >= 6 && r.every(Number.isSafeInteger))));
  assert.doesNotMatch(fs.readFileSync(require('path').join(__dirname, '../../3d/districts.js'), 'utf8').replace(/military land/g, ''), /military|barracks|camp\b|army|guard/i, 'the script names more than "military land"');
});
T('districts: the row and the card say that the look is a guess; switched off, the houses are as before; both looks; lit windows at night as before', {}, async page => {
  await districtsAt(page, AT_INSIDE_SOUTH); const [a, b] = AT_INSIDE_SOUTH, blocks = [[951, a, b, 9, 8, 6.5], [952, a + 3e-4, b, 20, 12, 13]];
  assert.match(await page.innerText('.layer:has-text("Houses by district")'), /Houses by district\s+the look is a guess from the place, not a picture of the house/);
  await page.evaluate(() => CARDS.districts({p: {height: 6.5}, style: 'walled', height: 152.4}));
  const text = await cardText(page); assert.match(text, /House inside the old walls\s+The look is a guess from the place, not a picture of this house/); assert.match(text, /Why this look\s+it stands inside a ring of old city walls/);
  assert.match(text, /Real: where the house stands, its outline and its height\. Guessed: its colours, roof, windows and everything on its walls\./); assert.match(text, /the same on both sides of the UN buffer zone/);
  for (const style of ['walled', 'mountain', 'plain', 'flats', 'tower', 'shed']) { await page.evaluate(s => CARDS.districts({p: {height: 6.5}, style: s, height: 10}), style); assert.match(await cardText(page), /not a picture of this house[\s\S]*Guessed:/, style); }
  const on = await built(page, blocks); assert.equal(on[951].p.look, 'walled'); assert(on[951].boxes.length + on[952].boxes.length > 0);
  assert.match(await page.innerText('.mapboxgl-ctrl-attrib'), /Ground where houses stay plain: © OpenStreetMap contributors, ODbL/);
  // by day the shutters have their colour, at night every window is lit or dark as before this task
  const windows = () => page.evaluate(() => { const c = map.getPaintProperty('houses', 'building-color'); return c[c.indexOf('window') + 1]; });
  assert.equal(JSON.stringify(await windows()).includes('pane'), true); await page.evaluate(() => light('night')); assert.equal(await windows(), '#ffd38a');
  assert.deepEqual(await page.evaluate(() => [map.getPaintProperty('houses', 'building-facade-emissive-chance'), map.getPaintProperty('houses', 'building-emissive-strength')[3]]), [.4, 1]); await page.evaluate(() => light('day'));
  // off: what the map is handed is what it was handed before this task, and the boxes are gone
  await page.locator('.layer:has-text("Houses by district")').click(); const off = await built(page, blocks);
  assert.deepEqual(off[951].p, {source_id: 951, high: 6.5, tiles: true, from: 119, to: 126.5}); assert.deepEqual(off[952].p, {source_id: 952, high: 13, tiles: false, from: 119, to: 133}); assert.deepEqual([off[951].lines, off[952].lines], [1, 1]);
  assert.deepEqual(await page.evaluate(() => window.BOXES.features.length), 0); assert.equal(await page.evaluate(() => map.getLayoutProperty('districts', 'visibility')), 'none');
  await page.locator('.layer:has-text("Houses by district")').click(); assert.deepEqual(await built(page, blocks), on);
  // the other look of the map: the layer is there again, and the boxes come again
  await page.evaluate(() => { for (const k of ['querySourceFeatures', 'isSourceLoaded', 'queryTerrainElevation', 'getZoom', 'isZooming']) delete map[k]; });
  await page.locator('#look button', {hasText: 'Satellite'}).click(); await page.waitForFunction(() => ready && map.getLayer('districts') && map.getLayer('houses'), null, {timeout: 20000}).catch(() => assert.fail('the layer did not come back'));
  assert.deepEqual(await built(page, blocks), on);
});
T('districts: when its file does not come the row says so, and the houses look as before', {files: {'3d/districts.json': '{"plain": "none"}'}}, async page => {
  await jump(page, {center: AT_INSIDE_SOUTH, zoom: 16, pitch: 0, bearing: 0}); await page.waitForFunction(() => LAYERS.districts.lost, null, {timeout: 20000});
  assert.match(await page.innerText('.layer:has-text("Houses by district")'), /Houses by district\s+not available: the houses look as before/);
  const [a, b] = AT_INSIDE_SOUTH, h = await built(page, [[961, a, b, 9, 8, 6.5]]); assert.deepEqual(h[961].p, {source_id: 961, high: 6.5, tiles: true, from: 119, to: 126.5}); assert.equal(h[961].boxes.length, 0);
});

/* ---------- journeys (3d/journey.js, task M12), on the small made-up net of journey-net.js: what runs when is said at its top. The search itself is asked without a
   browser in journey-test.js; here it is the panel, the map and the address. The clock of "Leave now" is LAYERS.buses.journey.now. ---------- */
const NET = require('./journey-net.js'), JOURNEY = {...NET.site, '3d/places.json': [{n: {en: 'Alphaville', el: 'Αλφαβίλ'}, k: 'village', c: NET.at('A')}, {n: {en: 'Epsilon Port'}, k: 'harbour', c: NET.at('E')}]};
const journeyClock = (page, t, road = t) => page.evaluate(([t, road]) => { LAYERS.buses.journey.now = () => Date.parse(t); LAYERS.buses.now = () => Date.parse(road); }, [t, road]);
const ways = async (page, n = 1) => { await page.waitForFunction(n => !document.querySelector('#journey').hidden && LAYERS.buses.journey.ways()?.ways.length >= n && document.querySelectorAll('#journey .way').length >= n, n, {timeout: 15000}).catch(() => {}); return page.evaluate(() => [...document.querySelectorAll('#journey .way')].map(b => b.innerText.replace(/\s+/g, ' '))); };
const journeyDrawn = page => page.evaluate(() => map.getSource('journey').serialize().data.features.map(f => [f.properties.kind, f.properties.c || '', f.geometry.coordinates.length]));
const AT_A = '35.10000%2C33.30000%2CAlpha', AT_E = '35.05000%2C33.50000%2CEpsilon';
T('journey review: the shared map view must not disclose Where I am through the midpoint', {calm:true, files:JOURNEY,
  url:'http://page.test/cyprus-3d.html?to=35.10112,33.30434,Place&at=2027-03-01T07:40#11/35.1/33.32'}, async page => {
  const shared = async lon => {
    await page.evaluate(longitude => { navigator.geolocation.getCurrentPosition = ok => ok({coords:{latitude:35.10112, longitude}}); }, lon);
    await page.click('#journey .from .me'); await ways(page, 1);
    await page.click('#journey .way >> nth=0');
    // Mapbox updates the hash asynchronously, even when reduced motion makes fitBounds instant.
    await page.waitForFunction(() => {
      const [, lat, lon] = location.hash.split('/').map(Number), c = map.getCenter();
      return !map.isMoving() && location.search.includes('way=1') && Math.abs(lat - c.lat) < .00001 && Math.abs(lon - c.lng) < .00001;
    }, null, {timeout:8000});
    assert.deepEqual(await page.evaluate(() => location.hash.split('/').slice(1, 3).map(Number)), [35.10112, 33.30434]);
    return page.evaluate(() => location.href);
  };
  const first = await shared(33.30134);
  assert.match(first, /from=me/);
  assert.equal(await shared(33.30734), first, 'two private starts within walking distance must give the same link');
  await page.click('#journey .shut'); await page.click('#journey-open');
  assert.equal(await page.inputValue('#journey-from'), '');
  assert.equal(await page.evaluate(() => LAYERS.buses.journey.ways()), null);
});
T('journey review: the last walk ends at the arrival minute in the summary', {calm:true, files:JOURNEY,
  url:'http://page.test/cyprus-3d.html?from=' + AT_A + '&to=35.1,33.303,Destination&at=2027-03-01T07:40&way=1'}, async page => {
  assert.match((await ways(page, 1))[0], /07:40 → 07:45/);
  assert.equal(await page.innerText('#journey .legs li:last-child time'), '07:45');
});
T('journey review: a stalled search after swapping must not show the old route', {calm:true, files:JOURNEY,
  url:'http://page.test/cyprus-3d.html?from=' + AT_A + '&to=' + AT_E + '&at=2027-03-01T07:40&way=1'}, async page => {
  await ways(page, 3);
  await page.evaluate(() => { Worker.prototype.postMessage = () => {}; document.querySelector('#journey .swap').click(); });
  assert.equal(await page.locator('#journey .way').count(), 0);
  assert.deepEqual(await journeyDrawn(page), []);
  assert.equal(await page.evaluate(() => new URLSearchParams(location.search).has('way')), false);
});
T('journey review: a late location reply must not overwrite a newer keyboard choice', {calm:true, files:JOURNEY}, async page => {
  await page.evaluate(() => { navigator.geolocation.getCurrentPosition = ok => { window.reply = ok; }; });
  await page.click('#journey-open'); await page.click('#journey .from .me');
  await page.fill('#journey-from', '35.1, 33.3'); await page.keyboard.press('Enter');
  await page.evaluate(() => window.reply({coords:{latitude:35.2, longitude:33.4}}));
  assert.equal(await page.inputValue('#journey-from'), 'Point 35.1000, 33.3000');
});
T('journey review: keyboard search drops outdated suggestions on the next keystroke', {calm:true, files:JOURNEY}, async page => {
  await page.click('#journey-open'); await page.fill('#journey-from', 'Αλφαβίλ'); await page.waitForSelector('#journey-from-found li');
  await page.evaluate(() => { SEARCH.find = () => new Promise(() => {}); });
  await page.fill('#journey-from', 'Lefkoşa'); await page.keyboard.press('Enter');
  assert.equal(await page.inputValue('#journey-from'), 'Lefkoşa');
});
T('journey review: a long name stays text and fits at night on a 320 pixel phone', {calm:true, touch:true, size:{width:320,height:568}, files:JOURNEY,
  url:'http://page.test/cyprus-3d.html?from=' + AT_A + '&to=35.05,33.5,' + encodeURIComponent('<b>ΛευκωσίαLefkoşa' + 'W'.repeat(5000)) + '&at=2027-03-01T07:40&way=1'}, async page => {
  await ways(page, 3); await page.evaluate(() => light('night'));
  assert.match(await page.innerText('#journey .legs'), /At <b>ΛευκωσίαLefkoşa/);
  assert.equal(await page.locator('#journey .legs b').count(), 0);
  assert.equal(await page.locator('#journey').evaluate(b => b.scrollWidth <= b.clientWidth), true);
});
T('journey: nothing is asked before it is opened; From by name, To by a click on the map; the best three say when they leave and arrive, the changes and the minutes on foot', {calm: true, files: JOURNEY}, async (page, log) => {
  assert.deepEqual(log.asked.filter(u => u.includes('/buses/')), []); assert.equal(log.asked.filter(u => u.endsWith('3d/journey.js')).length, 1, 'the worker is not started with the page');
  await journeyClock(page, '2027-03-01T07:40:00+02:00'); assert.equal(await page.isVisible('#journey'), false);
  assert.deepEqual(await page.evaluate(() => [map.getStyle().layers.filter(l => l.id.startsWith('journey')).length, Object.keys(map.getStyle().sources).filter(k => k.startsWith('journey')).length]), [0, 0], 'before it is opened the map has no layer and no source of the journey: a closed panel costs no picture anything');
  await page.click('#journey-open'); assert.equal(await page.isVisible('#journey'), true); assert.equal(await page.evaluate(() => document.activeElement.id), 'journey-from');
  assert.match(await page.innerText('#journey .said'), /Choose where the journey starts and where it ends/);
  await page.keyboard.type('alphav'); await page.waitForSelector('#journey-from-found li'); assert.match(await page.innerText('#journey-from-found'), /Alphaville\s+Village · Αλφαβίλ/);
  assert.equal(await page.getAttribute('#journey-from', 'aria-expanded'), 'true'); await page.keyboard.press('Enter'); assert.equal(await page.inputValue('#journey-from'), 'Alphaville'); assert.equal(await cardText(page), null, 'the place is taken, and no card opens');
  assert.match(await page.innerText('#journey .said'), /Choose where the journey ends/); assert.deepEqual(log.asked.filter(u => u.includes('/buses/')), [], 'one end alone asks for nothing');
  // the other end with a click on the map: it opens no card, though a ship lies there
  await jump(page, {center: [33.02, 34.64], zoom: 10, pitch: 0, bearing: 0}); await page.click('#journey .to .pick'); assert.match(await page.innerText('#journey .said'), /Click the map where the journey ends/);
  assert.equal(await page.evaluate(() => document.querySelector('#map').classList.contains('picking')), true); await page.keyboard.press('Escape'); assert.equal(await page.evaluate(() => document.querySelector('#map').classList.contains('picking')), false, 'Escape lets go');
  await page.click('#journey .to .pick'); await page.mouse.click(...await at(page, 33.02, 34.64)); assert.equal(await cardText(page), null); assert.match(await page.inputValue('#journey-to'), /^Point 34\.6\d+, 33\.0\d+$/);
  await until(page, () => /No bus stop/.test(document.querySelector('#journey .said').textContent)); assert.match(await page.innerText('#journey .said'), /No bus stop within 1 km on foot of the end\. The published timetables have no stop north of the UN buffer zone\./);
  await jump(page, {center: NET.at('E'), zoom: 13, pitch: 0, bearing: 0}); await page.click('#journey .to .pick'); await page.mouse.click(...await at(page, ...NET.at('E')));
  assert.deepEqual(await ways(page, 3), ['08:00 → 08:50 50 min 1 change · 2 min on foot · Line 1, 20', '08:01 → 09:30 1 h 29 min no change · 0 min on foot · Line 3', '09:00 → 09:50 50 min 1 change · 2 min on foot · Line 1, 20']);
  assert.match(await page.innerText('#journey .said'), /^Ways after 07:40\. The timetable of Pame Express \(28 Feb 2027\) has ended\.$/);
  assert.match(await page.innerText('#journey .rules'), /A walk is the straight line times 1\.3 at 4\.5 km\/h: up to 1 km to the first stop and from the last, 400 m between two stops\. Up to 3 changes/);
  assert.deepEqual([...new Set(log.asked.filter(u => u.includes('/buses/')).map(u => u.split('/buses/')[1]))].sort(), ['index.json', 'intercity.json', 'npt.json', 'osea.json', 'pame.json'], 'leaving now switches the layer Buses on, for the delays');
  assert.equal(log.asked.filter(u => u.endsWith('3d/journey.js')).length, 2, 'the search runs in a worker of its own');
  // swap, and the way back; closing takes it off the map and out of the address
  await page.click('#journey .swap'); assert.equal(await page.inputValue('#journey-to'), 'Alphaville'); await until(page, () => /No way/.test(document.querySelector('#journey .said').textContent));
  assert.match(await page.innerText('#journey .said'), /No way by bus was found for the next seven days/, 'the made-up lines go one way only');
  await page.click('#journey .shut'); assert.equal(await page.isVisible('#journey'), false); assert.equal(await page.evaluate(() => location.search), ''); assert.equal(await page.evaluate(() => document.activeElement.id), 'journey-open');
});
T('journey: "Where I am" asks the browser only when it is pressed, and the place is kept nowhere', {calm: true, files: JOURNEY, watch: page => page.addInitScript(() => { window.ASKED = 0; navigator.geolocation.getCurrentPosition = ok => { window.ASKED++; ok({coords: {latitude: 35.10112, longitude: 33.30134, accuracy: 20}}); }; })}, async page => {
  await journeyClock(page, '2027-03-01T07:40:00+02:00'); await page.click('#journey-open'); await page.fill('#journey-to', '35.1, 33.34'); await page.press('#journey-to', 'Enter');
  assert.equal(await page.evaluate(() => window.ASKED), 0, 'opening the panel and choosing the other end ask nothing');
  await page.click('#journey .from .me'); assert.equal(await page.evaluate(() => window.ASKED), 1); assert.equal(await page.inputValue('#journey-from'), 'Where I am');
  assert.equal((await ways(page, 1))[0], '07:56 → 08:10 13 min no change · 3 min on foot · Line 1', '175 m from the stop: three minutes on foot');
  const kept = await page.evaluate(() => [location.href, JSON.stringify(localStorage), JSON.stringify(sessionStorage), document.cookie].join(' '));
  assert.match(kept, /[?&]from=me[&#]/); assert(!/35\.101|33\.301/.test(kept), 'the place is in the address or in the browser: ' + kept);
  // who opens that address is not asked either, and is told what to press
  const sent = await page.evaluate(() => location.href.replace(/#.*/, '')); await page.goto('about:blank'); await page.goto(sent + '#11/35.1/33.32'); await page.waitForFunction(() => window.map && ready && !document.querySelector('#journey').hidden, null, {timeout: 30000});
  assert.equal(await page.evaluate(() => window.ASKED), 0); assert.equal(await page.inputValue('#journey-from'), ''); assert.match(await page.innerText('#journey .said'), /Press "Where I am" to use your own place/);
});
T('journey: a click draws it, each line in its colour and the walk dotted; "Ride along" goes with its first bus while that is on the road; the address keeps it; both looks', {files: JOURNEY, url: `http://page.test/cyprus-3d.html?from=${AT_A}&to=${AT_E}&at=2027-03-01T07:40`}, async page => {
  await journeyClock(page, '2027-03-01T07:30:00+02:00', '2027-03-01T08:02:00+02:00');
  assert.deepEqual(await ways(page, 3), ['08:00 → 08:50 50 min 1 change · 2 min on foot · Line 1, 20', '08:01 → 09:30 1 h 29 min no change · 0 min on foot · Line 3', '09:00 → 09:50 50 min 1 change · 2 min on foot · Line 1, 20'], 'the address brought the journey');
  assert.deepEqual(await page.evaluate(() => [document.querySelector('#journey-from').value, document.querySelector('#journey input[type=date]').value, document.querySelector('#journey input[type=time]').value, document.querySelector('#journey .time button').ariaPressed]), ['Alpha', '2027-03-01', '07:40', 'false']);
  assert.match(await page.innerText('#journey .said'), /^Ways after 07:40 on Mon 1 Mar 2027\./); assert.deepEqual(await journeyDrawn(page), [], 'nothing is drawn before a way is chosen'); assert.equal(await page.evaluate(() => LAYERS.buses.on), false, 'a day and a time do not switch the buses on');
  await page.click('#journey .way >> nth=0'); await until(page, () => map.getSource('journey').serialize().data.features.length === 3);
  assert.deepEqual(await journeyDrawn(page), [['bus', '#0000FF', 3], ['walk', '', 2], ['bus', '#00AA00', 3]]);
  assert.deepEqual(await page.evaluate(() => [map.getPaintProperty('journey-walk', 'line-dasharray'), map.getLayoutProperty('journey-walk', 'line-cap'), map.getPaintProperty('journey-bus', 'line-color'), map.getPaintProperty('journey-bus', 'line-emissive-strength')]), [[0, 1.8], 'round', ['get', 'c'], 1]);
  assert.deepEqual(await page.evaluate(() => map.getSource('journey-ends').serialize().data.features.map(f => f.properties.name)), ['From', 'To', '08:00 Alpha Square', '08:10 Gamma Avenue', '08:12 Gamma Interchange', '08:50 Epsilon Harbour']);
  const legs = (await page.innerText('#journey .legs')).replace(/\s+/g, ' ');
  assert.equal(legs, '08:00 Line 1 to Gamma Avenue · NPT from Alpha Square, 2 stops, at Gamma Avenue 08:10 08:10 Walk 2 min, 120 m, to Gamma Interchange 08:12 Line 20 to Epsilon · Intercity Buses from Gamma Interchange, 2 stops, at Epsilon Harbour 08:50 08:50 At Epsilon');
  await until(page, () => !map.isMoving()); const seen = await page.evaluate(() => { const r = document.querySelector('#journey').getBoundingClientRect(); return [map.project([33.3, 35.1]).x > r.right, map.project([33.5, 35.05]).x < innerWidth - 40, map.getPitch()]; });
  assert.deepEqual(seen, [true, true, 0], 'the whole journey is in sight beside the panel');
  assert.match(await page.evaluate(() => location.search), /^\?from=35\.10000%2C33\.30000%2CAlpha&to=35\.05000%2C33\.50000%2CEpsilon&at=2027-03-01T07%3A40&way=1$/); assert.match(await page.evaluate(() => location.hash), /^#\d/, 'the view stays behind the #');
  assert.match(await page.innerText('.mapboxgl-ctrl-attrib'), /Bus timetables: Ministry of Transport, Communications and Works, through CyNAP, CC BY 4\.0/);
  // the other look: the journey is still drawn
  await page.locator('#look button', {hasText: 'Satellite'}).click(); await page.waitForFunction(() => ready && map.getLayer('journey-bus') && map.getSource('journey').serialize().data.features.length === 3, null, {timeout: 20000}).catch(() => {});
  assert.deepEqual(await journeyDrawn(page), [['bus', '#0000FF', 3], ['walk', '', 2], ['bus', '#00AA00', 3]]); assert.equal(await page.evaluate(() => map.getLayoutProperty('journey-walk', 'visibility')), 'visible');
  // the 08:00 of line 1 is on the road at 08:02, the 08:01 of line 3 too; the 09:00 is not
  assert.equal(await page.locator('#journey .go').count(), 1); await page.click('#journey .way >> nth=2'); assert.equal(await page.locator('#journey .go').count(), 0); assert.match(await page.evaluate(() => location.search), /way=3$/);
  await page.click('#journey .way >> nth=0'); await page.click('#journey .go'); await page.waitForFunction(() => document.body.classList.contains('riding'), null, {timeout: 15000}).catch(() => {});
  assert.equal(await page.evaluate(() => LAYERS.buses.on), true); assert.match(await page.innerText('#ride'), /Line 1 to Gamma Avenue[\s\S]*next stop Beta Street at 08:05\. By timetable, not GPS/);
  await page.keyboard.press('Escape'); assert.equal(await page.evaluate(() => document.body.classList.contains('riding')), false);
  await page.click('#journey .shut'); assert.deepEqual(await page.evaluate(() => [map.getStyle().layers.filter(l => l.id.startsWith('journey')).length, Object.keys(map.getStyle().sources).filter(k => k.startsWith('journey')).length]), [0, 0], 'closed, the journey leaves the map: no layer and no source of it is left');
});
T('journey: at a day and time, after midnight, on a Sunday, on a holiday and when the clocks change; when nothing runs any more it says when the first one goes; a timetable that has run out is named', {calm: true, files: JOURNEY, url: `http://page.test/cyprus-3d.html?from=${AT_A}&to=35.10000%2C33.34000%2CGamma`}, async page => {
  const told = async (day, time, wait) => { await page.fill('#journey input[type=date]', day); await page.fill('#journey input[type=time]', time); await page.waitForFunction(w => !LAYERS.buses.journey.ways()?.busy && new RegExp(w).test(document.querySelector('#journey .said').textContent), wait, {timeout: 15000}).catch(() => {});
    return [await page.innerText('#journey .said'), ...(await ways(page, 0)).map(w => w.replace(/ · .*/, ''))]; };
  assert.deepEqual(await told('2027-03-07', '00:05', 'after 00:05'), ['Ways after 00:05 on Sun 7 Mar 2027. The timetable of Pame Express (28 Feb 2027) has ended.', '00:20 → 00:30 10 min no change', '10:00 → 10:12 12 min no change', '16:00 → 16:12 12 min no change'], 'ten past midnight: the 24:20 of Saturday, then the Sunday line');
  assert.deepEqual(await told('2027-03-07', '17:00', 'Nothing goes'), ['Nothing goes any more on Sun 7 Mar. The first way leaves Mon 8 Mar 06:00. The timetable of Pame Express (28 Feb 2027) has ended.', 'Mon 8 Mar 06:00 → 06:10 10 min no change', 'Mon 8 Mar 06:30 → 06:40 10 min no change', 'Mon 8 Mar 07:00 → 07:10 10 min no change']);
  assert.deepEqual((await told('2027-03-25', '08:00', 'after 08:00')).slice(0, 2), ['Ways after 08:00 on Thu 25 Mar 2027. The timetable of Pame Express (28 Feb 2027) has ended.', '10:00 → 10:12 12 min no change'], 'a holiday: the Sunday line');
  assert.deepEqual((await told('2027-03-27', '23:55', 'after 23:55')).slice(1), ['Sun 28 Mar 00:20 → 00:30 10 min no change', 'Sun 28 Mar 10:00 → 10:12 12 min no change', 'Sun 28 Mar 16:00 → 16:12 12 min no change'], 'the night when the clocks go forward');
  assert.equal(await page.evaluate(() => { const w = LAYERS.buses.journey.ways().ways; return [w[0].dep, w[1].dep].map(s => new Date(s * 1000).toISOString().slice(11, 16)).join(); }), '22:20,07:00', '00:20 winter time and 10:00 summer time');
  assert.equal((await told('2027-03-31', '23:58', 'No way'))[0], 'No way by bus was found for the next seven days. The timetable of Pame Express (28 Feb 2027) has ended. The timetables of NPT (31 Mar 2027) and Intercity Buses (31 Mar 2027) end within these seven days.', 'after the last bus of the last day');
  assert.match((await told('2027-04-05', '08:00', 'No way'))[0], /^No way by bus was found for the next seven days\. The timetables of NPT \(31 Mar 2027\), Intercity Buses \(31 Mar 2027\) and Pame Express \(28 Feb 2027\) have ended\.$/);
  // "Leave now" goes by the clock: a Sunday evening
  await journeyClock(page, '2027-03-07T17:00:00+02:00'); await page.click('#journey .time button'); await until(page, () => /today/.test(document.querySelector('#journey .said').textContent));
  assert.match(await page.innerText('#journey .said'), /^Nothing goes any more today\. The first way leaves tomorrow 06:00\./); assert.match((await ways(page, 1))[0], /^tomorrow 06:00 → 06:10 10 min/); assert.equal(await page.evaluate(() => new URLSearchParams(location.search).get('at')), null);
});
T('journey: a bus that reports to be late counts, and the way says so with "about"', {calm: true, files: JOURNEY, url: `http://page.test/cyprus-3d.html?from=${AT_A}&to=${AT_E}`}, async page => {
  await journeyClock(page, '2027-03-01T07:40:00+02:00'); await page.evaluate(() => LAYERS.buses.journey.ways() || new Promise(r => setTimeout(r, 1500)));
  // what 3d/buses.js would say of a bus of line 1 that drives the 08:00 three minutes late: the tests of "how late a bus is" show that it does
  await page.evaluate(() => { const start = Date.parse('2027-03-01T08:00:00+02:00') / 1000, late = {gps: true, bus: true, op: {key: 'npt'}, trip: {t: 0, start, s: 0}};
    Object.defineProperty(LAYERS.buses, 'items', {get: () => [late], set() {}}); LAYERS.buses.delay = b => b === late ? 180 : null; LAYERS.buses.on = true; document.querySelector('#journey .swap').click(); document.querySelector('#journey .swap').click(); });
  await page.waitForFunction(() => /GPS/.test(document.querySelector('#journey .said').textContent), null, {timeout: 15000}).catch(() => {});
  assert.match(await page.innerText('#journey .said'), /^Ways after 07:40\. How late the buses are that report by GPS is counted\./);
  const list = await ways(page, 3); assert(list.includes('08:03 → 09:19 1 h 16 min 1 change · 2 min on foot · Line 1, 20'), 'three minutes late at Gamma, the 08:12 is missed: ' + list.join(' | '));
  await page.click(`#journey .way >> nth=${list.findIndex(w => w.startsWith('08:03'))}`); assert.match((await page.innerText('#journey .legs')).replace(/\s+/g, ' '), /08:03 Line 1 to Gamma Avenue · NPT from Alpha Square, 2 stops, at Gamma Avenue 08:13 · by GPS, about 3 minutes late/);
});
T('journey on a phone of 320 pixels: one sheet at the bottom that can be pulled away, by a finger and by the keyboard; nothing runs over', {calm: true, touch: true, size: {width: 320, height: 568}, files: JOURNEY, url: `http://page.test/cyprus-3d.html?from=${AT_A}&to=${AT_E}&at=2027-03-01T07:40&way=1`}, async page => {
  await ways(page, 3); const box = () => page.evaluate(() => { const b = document.querySelector('#journey'), r = b.getBoundingClientRect(); return {left: r.left, right: r.right, bottom: Math.round(r.bottom), top: Math.round(r.top), wide: b.scrollWidth <= b.clientWidth, down: b.classList.contains('down')}; });
  let b = await box(); assert.deepEqual([b.left, b.right, b.bottom, b.wide, b.down], [0, 320, 568, true, false]); assert(b.top >= 568 * .34, 'the sheet leaves the upper third of the map free: ' + b.top);
  assert.equal(await page.isVisible('#places'), false, 'the places make room'); assert.equal(await page.isVisible('#journey-open'), false);
  const small = await page.evaluate(() => [...document.querySelectorAll('#journey button, #journey input')].filter(e => e.offsetParent && (e.offsetHeight < 34 || e.getBoundingClientRect().right > 320)).map(e => e.className || e.id || e.textContent));
  assert.deepEqual(small, [], 'too small for a finger, or over the edge');
  assert.deepEqual(await journeyDrawn(page), [['bus', '#0000FF', 3], ['walk', '', 2], ['bus', '#00AA00', 3]], 'way=1 in the address opens the first way');
  // by the keyboard
  await page.focus('#journey .grip'); assert.equal(await page.getAttribute('#journey .grip', 'aria-expanded'), 'true'); await page.keyboard.press('Enter'); b = await box(); assert.equal(b.down, true); assert(b.bottom === 568 && b.top > 568 - 110, 'pulled down it is one line: ' + b.top);
  assert.match(await page.innerText('#journey'), /^Alpha → Epsilon · 3 ways/); assert.equal(await page.getAttribute('#journey .grip', 'aria-label'), 'Pull the journey up');
  await page.keyboard.press('Enter'); assert.equal((await box()).down, false);
  // by a finger: down, and up again
  const drag = (from, to) => page.evaluate(([from, to]) => { const g = document.querySelector('#journey .grip'), e = (type, y) => g.dispatchEvent(new PointerEvent(type, {clientY: y, pointerId: 7, bubbles: true})); e('pointerdown', from); e('pointermove', (from + to) / 2); e('pointermove', to); e('pointerup', to); }, [from, to]);
  await drag(300, 420); assert.equal((await box()).down, true); await drag(540, 430); assert.equal((await box()).down, false); await drag(300, 320); assert.equal((await box()).down, false, 'a small move is no pull');
  // a card lies over the sheet and leaves it as it was; the close button takes the sheet away and gives the places back
  await page.evaluate(() => CARDS.ships(LAYERS.ships.items[0])); assert.equal(await page.evaluate(() => { const c = document.querySelector('#card').getBoundingClientRect(); return document.elementFromPoint(160, c.top + 20)?.closest('#card') != null; }), true);
  await page.click('#card .close'); await page.click('#journey .shut'); assert.equal(await page.isVisible('#journey'), false); assert.equal(await page.isVisible('#places'), true);
  await page.click('#places button:has-text("Journey")'); assert.equal(await page.isVisible('#journey'), true); assert.equal((await ways(page, 3)).length, 3, 'the journey is still there when the sheet comes back');
});
T('journey: without the timetables, and in a browser that starts no worker, the panel says so and nothing breaks', {calm: true, files: {'3d/places.json': []}, url: `http://page.test/cyprus-3d.html?from=${AT_A}&to=${AT_E}&at=2027-03-01T07:40`}, async page => {
  await until(page, () => /could not be loaded/.test(document.querySelector('#journey .said').textContent)); assert.equal(await page.innerText('#journey .said'), 'The timetables could not be loaded. Try again in a moment.'); assert.equal(await page.locator('#journey .way').count(), 0);
  await page.evaluate(() => { window.Worker = function () { throw Error('no workers here'); }; });
  await page.goto('http://page.test/cyprus-3d.html'); await page.waitForFunction(() => window.map && ready, null, {timeout: 30000}); await page.evaluate(() => { window.Worker = function () { throw Error('no workers here'); }; });
  await page.click('#journey-open'); await page.fill('#journey-from', '35.1, 33.3'); await page.press('#journey-from', 'Enter'); await page.fill('#journey-to', '35.05, 33.5'); await page.press('#journey-to', 'Enter');
  assert.equal(await page.innerText('#journey .said'), 'The search cannot run in this browser: it could not start its worker.');
});

/* ---------- TV view (task M15, 3d/tv.js) ---------- */
// TV.speed makes its clock run faster: at 30 a shot of 20 seconds lasts two thirds of a second, and 15 minutes half a minute
const tvOn = async (page, speed = 20) => { await page.evaluate(s => { TV.speed = s; }, speed); await page.keyboard.press('t'); await page.waitForFunction(() => TV.on, null, {timeout: 5000}); };
const tvShot = (page, n = 1) => page.waitForFunction(n => TV.shots().length >= n && TV.now()?.kind && !TV.now().dark, n, {timeout: 60000}).catch(async () => assert.fail(`the TV view never showed shot ${n}: ` + JSON.stringify(await page.evaluate(() => [TV.now(), TV.shots().length]))));
const tvShots = async (page, n, ms = 120000) => { await page.waitForFunction(n => TV.shots().length >= n, n, {timeout: ms}).catch(() => {}); return page.evaluate(() => TV.shots()); };
const tvThere = (page, q) => page.evaluate(q => { const e = document.querySelector(q); return !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden'; }, q);
const tvKm = (a, b) => Math.hypot((a[0] - b[0]) * Math.cos(35 * Math.PI / 180), a[1] - b[1]) * 111.32;
const tvTwice = shots => shots.flatMap((s, i) => shots.slice(0, i).filter(o => o.key === s.key && s.at - o.at < 15 * 60000).map(o => `${s.key} after ${Math.round((s.at - o.at) / 1000)} s`));      // what was on twice within 15 minutes
const TV_LINE = {line: [[32.7, 35.1], [34.0, 35.1]]};       // a made-up UN buffer zone: north of 35.1 is north
const TV_SMALL = {'3d/landmarks.json': LANDMARKS, '3d/tv.json': {...TV_LINE, harbours: [{n: {en: 'North Quay', tr: 'Kuzey İskelesi'}, c: [33.4, 35.34]}, {n: {el: 'Νότιο Λιμάνι'}, c: [33.0, 34.67]}, {n: {}, c: [33.1, 34.7]}, {n: {en: 'Nowhere'}, c: [10, 50]}],
  villages: [{n: {tr: 'Tepeköy'}, c: [33.5, 35.3], high: 420}, {n: {en: 'Hill Village', el: 'Ορεινό'}, c: [32.9, 34.9], high: 900}], coast: []}};
const PANELS = ['#side', '#top', '#places', '#map .mapboxgl-ctrl-top-right'];

T('tv: review: a new dashboard with previous aircraft and old rain is not live', {calm: true, noShips: true}, async page => {
  await page.evaluate(() => {
    live.generated = new Date().toISOString();
    live.sources = [{ok: false, note: "failed; showing previous run's 3 aircraft"}];
    LAYERS.weather.items = [{name: 'Βροχή', lon: 33, lat: 35, own: false, now: {rain: 1, at: Date.now() - 86400000}}];
  });
  await tvOn(page, 25); const shots = await tvShots(page, 5);
  assert(shots.length >= 5);
  assert.deepEqual(shots.filter(s => ['rain', 'plane'].includes(s.kind)).map(s => s.kind), []);
});
T('tv: review: a stalled places request does not block the wall screen', {noLive: true, noShips: true, url: 'http://page.test/cyprus-3d.html?tv',
  watch: page => page.route('**/3d/tv.json', () => {})}, async page => {
  await tvShot(page); assert.equal(await page.evaluate(() => TV.shots()[0].kind), 'landmark');
});
T('tv: review: yesterday’s dashboard and a stalled AIS feed cannot supply fresh ships', {calm: true}, async page => {
  await page.evaluate(() => {
    const v = ships[0];
    LAYERS.ships.at = Date.now() - 16 * 60000;
    LAYERS.ships.items = [{...v, age: 1}, {...v, age: NaN}];
    live.generated = new Date(Date.now() - 86400000).toISOString();
    LAYERS.aircraft.on = false;
  });
  await tvOn(page, 4); await tvShot(page);
  assert.notEqual(await page.evaluate(() => TV.shots()[0].kind), 'ship');
  await page.evaluate(() => {
    ships = null; live.vessels[0].age_min = 1; live.vessels[0].sog = 8; refresh('ships');
  });
  for (let i = 2; i <= 3; i++) { await page.keyboard.press('ArrowRight'); await tvShot(page, i); }
  assert(!await page.evaluate(() => TV.shots().some(s => s.kind === 'ship')));
});
T('tv: review: a held shot stops moving offline, without waiting for Space again', {noShips: true, noLive: true}, async page => {
  await tvOn(page, 2); await tvShot(page); await page.keyboard.press('Space');
  await page.evaluate(() => Object.defineProperty(navigator, 'onLine', {value: false}));
  await page.waitForFunction(() => TV.now().lost, null, {timeout: 4000});
  assert.equal(await page.evaluate(() => map.isMoving()), false);
  assert.equal(await page.evaluate(() => TV.now().held), true);
});
T('tv: review: the first village keeps its height credit on a 320px satellite screen, even with a huge name', {
  size: {width: 320, height: 568}, touch: true, calm: true, noShips: true, noLive: true,
  files: {'3d/landmarks.json': [], '3d/tv.json': {...TV_LINE, villages: [{c: [33.5, 35.3], n: {tr: 'Tepeköy <b>Κύπρος</b> ' + 'İ'.repeat(5000)}, high: 420}]}}
}, async page => {
  await page.evaluate(() => look('satellite')); await page.waitForFunction(() => ready && map.getLayer('ride-3d'));
  await tvOn(page, 3); await tvShot(page);
  assert.match(await page.textContent('#tv-line span'), /Tepeköy <b>Κύπρος<\/b>/);
  assert.equal(await page.locator('#tv-line b').count(), 0);
  assert(await page.evaluate(() => document.querySelector('#credit').getBoundingClientRect().top > 0 && document.querySelector('#tv-line').offsetHeight < innerHeight / 2));
  assert.match(await page.innerText('#tv-line small'), /Copernicus.*Open-Meteo/);
  await page.touchscreen.tap(100, 140); assert.equal(await page.evaluate(() => TV.on), false);
});
T('tv: review: holding T down is one press, not a succession of starts and stops', {}, async page => {
  await page.keyboard.down('t'); await page.keyboard.down('t'); await page.keyboard.up('t');
  assert.equal(await page.evaluate(() => TV.on), true);
});
T('tv: review: starting during the first second of forecast play keeps TV at Now', weatherOf(), async page => {
  await sliderOpen(page);
  await page.evaluate(() => { document.querySelector('#forecast .play').click(); TV.start(); });
  assert.equal(await page.getAttribute('#forecast .play', 'aria-label'), 'Play the next 24 hours');
});

T('tv: T starts it: the panels go, one line says what is on, Mapbox\'s mark and every credit stay; T again ends it and gives back the light, the layers and the panels; and twice more', {files: BUSES}, async page => {
  await page.locator('#light button', {hasText: 'Dusk'}).click(); await page.evaluate(() => CARDS.ships(LAYERS.ships.items[0]));
  for (const q of PANELS) assert.equal(await tvThere(page, q), true, q + ' is there before');
  assert.equal(await tvThere(page, '#tv-line'), false); assert.equal(await page.innerText('#places button:has-text("TV")'), 'TV');
  await page.fill('#q', 't'); assert.equal(await page.evaluate(() => TV.on), false, 'a t typed into the search box is a letter'); await page.fill('#q', ''); await page.evaluate(() => document.activeElement.blur());
  for (let round = 0; round < 3; round++) {
    await tvOn(page); await tvShot(page);
    for (const q of [...PANELS, '#card', '#tour', '#ride']) assert.equal(await tvThere(page, q), false, q + ' is still in sight');
    assert.equal(await tvThere(page, '#tv-line'), true); assert((await page.innerText('#tv-line span')).length > 3, 'the line is empty');
    assert.match(await page.innerText('#credit'), /Open Waters AIS · Data: AISHub contributors/); assert.match(await page.innerText('#credit'), /cyprusbus\.info/); assert.equal(await tvThere(page, '#credit'), true);
    assert.equal(await tvThere(page, '#map .mapboxgl-ctrl-logo'), true, 'Mapbox\'s mark'); assert.equal(await tvThere(page, '#map .mapboxgl-ctrl-attrib'), true, 'the map\'s credits'); assert.match(await page.innerText('#map .mapboxgl-ctrl-attrib'), /adsb\.lol/);
    // the dark of a fade lies under Mapbox's mark and credits, never over them
    assert.deepEqual(await page.evaluate(() => { const d = document.querySelector('#tv-dark'), z = q => +getComputedStyle(document.querySelector(q)).zIndex; return [d.parentElement.id, z('#tv-dark') < z('#map .mapboxgl-ctrl-bottom-left'), z('#tv-dark') < z('#map .mapboxgl-ctrl-bottom-right'), getComputedStyle(d).pointerEvents]; }), ['map', true, true, 'none']);
    assert.deepEqual(await page.evaluate(() => [chosenLight, LAYERS.buses.on, document.body.classList.contains('tv')]), ['now', true, true], 'the light of now, the buses on');
    await page.keyboard.press(round === 1 ? 'Escape' : 'T');
    assert.deepEqual(await page.evaluate(() => [TV.on, TV.now(), chosenLight, LAYERS.buses.on, document.body.className, !!RIDE.who(), +document.querySelector('#tv-dark').style.opacity, document.activeElement.textContent]), [false, null, 'dusk', false, '', false, 0, 'TV'], 'round ' + round);
    for (const q of PANELS) assert.equal(await tvThere(page, q), true, q + ' did not come back'); assert.equal(await tvThere(page, '#tv-line'), false);
  }
  // twice in one go: on and off again before the first shot is there, and nothing is left behind
  await page.evaluate(() => { TV.speed = 1; }); await page.keyboard.press('t'); await page.keyboard.press('t'); await page.waitForTimeout(1500);
  assert.deepEqual(await page.evaluate(() => [TV.on, document.body.className, +document.querySelector('#tv-dark').style.opacity, !!RIDE.who(), TV.shots().length > 0]), [false, '', 0, false, true]);
});
T('tv: there is no button that records a film, and no code that could: Mapbox\'s terms do not allow it (docs/cyprus-3d/tv-report.md)', {}, async page => {
  assert.equal(await page.evaluate(() => [...document.querySelectorAll('button')].filter(b => /record|film|video/i.test(b.textContent + b.title)).length), 0);
  for (const f of fs.readdirSync(__dirname + '/../../3d').filter(f => f.endsWith('.js'))) assert(!/captureStream|MediaRecorder|getDisplayMedia/.test(fs.readFileSync(__dirname + '/../../3d/' + f, 'utf8')), f + ' can record the map');
  assert(!/captureStream|MediaRecorder/.test(fs.readFileSync(__dirname + '/../../cyprus-3d.html', 'utf8')));
});
T('tv: at night without buses: ships and places take turns, no bus, nothing twice within 15 minutes, north and south alike, a flight only to a place that is near', {files: BUSES}, async page => {
  await moving(page, '2027-03-10T03:00:00+02:00'); await tvOn(page, 30); const shots = await tvShots(page, 28); assert(shots.length >= 28, 'only ' + shots.length + ' shots in two minutes');
  const kinds = new Set(shots.map(s => s.kind)); assert(!kinds.has('bus'), 'a bus at three in the morning'); assert.equal(await page.evaluate(() => LAYERS.buses.on), true);
  for (const k of ['ship', 'landmark', 'harbour', 'village']) assert(kinds.has(k), 'no ' + k + ' among ' + [...kinds]);
  assert.deepEqual(tvTwice(shots), [], 'BIG CARGO is the one ship under way: it comes once in 15 minutes');
  const land = shots.filter(s => s.north != null), n = land.filter(s => s.north).length; assert(Math.abs(2 * n - land.length) <= 2, `${n} of ${land.length} shots on land were in the north`);
  shots.forEach((s, i) => { const b = shots[i - 1]; if (!b || b.north == null) return;       // from one place to the next
    if (s.how === 'flight') assert(tvKm(b.c, s.c) < 12.5, `a flight of ${tvKm(b.c, s.c).toFixed(1)} km to ${s.key}`); else if (s.north != null) assert(tvKm(b.c, s.c) > 11, `a fade to ${s.key}, ${tvKm(b.c, s.c).toFixed(1)} km away`); });
  assert.match(await page.innerText('#tv-line span'), /\S/); await page.keyboard.press('t');
});
T('tv: nothing live at all: the places take turns; when every place has been on, the last one stays until the first is 15 minutes old', {noLive: true, noShips: true, files: TV_SMALL}, async page => {
  await tvOn(page, 10); const all = await tvShots(page, 18, 240000); assert(all.length >= 18, 'only ' + all.length + ' shots: ' + all.map(s => s.key).join(', '));
  assert.deepEqual(tvTwice(all), []); assert.deepEqual([...new Set(all.map(s => s.kind))].sort(), ['harbour', 'landmark', 'town', 'village']);
  const pool = 3 + 2 + 2 + 9, once = all.slice(0, pool); assert.equal(new Set(once.map(s => s.key)).size, pool, 'three landmarks, two harbours, two villages and the nine towns, each once: ' + once.map(s => `${s.key} ${Math.round((s.at - all[0].at) / 1000)}`).join(', '));
  assert(!all.some(s => /Nowhere|@33\.100/.test(s.key)), 'a place outside the island, or one without a name'); assert(all.some(s => s.key.startsWith('harbour:Νότιο Λιμάνι')) && all.some(s => s.key.startsWith('village:Tepeköy')), 'a Greek and a Turkish name, each as it is');
  assert(all[pool].at - all[pool - 1].at > 60000, 'it did not wait: ' + (all[pool].at - all[pool - 1].at)); assert(all[pool].at - all.find(s => s.key === all[pool].key).at >= 15 * 60000);
  const eight = all.slice(0, 8).filter(s => s.north).length; assert(eight >= 3 && eight <= 5, eight + ' of the first eight in the north');
});
T('tv: a flight to the next place only if it is near, otherwise the picture fades', {noLive: true, noShips: true, files: {'3d/landmarks.json': LANDMARKS, '3d/tv.json': {...TV_LINE, harbours: [], villages: [], coast: []}}}, async page => {
  await page.evaluate(() => { window.dimmed = []; setInterval(() => { const n = TV.now(); if (n) dimmed.push([TV.shots().length, n.dark]); }, 30); });
  await tvOn(page, 12); const shots = await tvShots(page, 3);
  assert.deepEqual(shots.slice(0, 3).map(s => [s.kind, s.how, s.north]), [['landmark', 'fade', true], ['landmark', 'fade', false], ['landmark', 'flight', false]], 'Gamma in the north, far away; then Alpha and Beta, which stand 300 m apart');
  const dark = await page.evaluate(() => [0, 1, 2].map(n => dimmed.some(([shots, dark]) => shots === n && dark))); assert.deepEqual(dark, [true, true, false], 'dark before the first and the second, never on the way to the third');
  assert(tvKm(await page.evaluate(() => map.getCenter().toArray()), shots[2].c) < .4, 'it did not fly there');
});
T('tv: without its file and without landmarks it shows the towns, and a broken file breaks nothing', {noLive: true, noShips: true, files: {'3d/landmarks.json': 'no list', '3d/tv.json': {line: 'nowhere', harbours: 7, villages: [null, {n: 'x'}], coast: [{n: {en: 'Cape'}, c: [33, 35]}]}}}, async page => {
  await tvOn(page, 40); const shots = await tvShots(page, 5); assert(shots.length >= 5); assert.deepEqual([...new Set(shots.map(s => s.kind))], ['town']); assert(shots.every(s => s.north === null), 'no line, no sides'); assert.deepEqual(tvTwice(shots), []);
});
T('tv: the arrow keys take the next and the last shot, Space holds, a touch of the map ends it', {noLive: true, noShips: true, files: TV_SMALL}, async page => {
  await tvOn(page, 2); await tvShot(page); const a = await page.evaluate(() => TV.now().key);
  await page.keyboard.press('ArrowRight'); await page.waitForFunction(a => TV.now().key && TV.now().key !== a && !TV.now().dark, a, {timeout: 20000}); const b = await page.evaluate(() => TV.now().key);
  await page.evaluate(() => map.getCanvas().focus());       // on the map itself an arrow key would push it along, and a push ends the TV view
  await page.keyboard.press('ArrowLeft'); await page.waitForFunction(a => TV.now().key === a && !TV.now().dark, a, {timeout: 20000});
  await page.keyboard.press('ArrowRight'); await page.waitForFunction(b => TV.now().key === b && !TV.now().dark, b, {timeout: 20000});       // forward again: the same one as before, not a new choice
  assert.equal(await page.evaluate(() => TV.on), true, 'the arrow keys moved the map by hand');
  await page.keyboard.press(' '); assert.match(await page.innerText('#tv-line span'), / · held$/); await page.waitForTimeout(16000);       // a shot is 12 seconds at most at this speed
  assert.deepEqual(await page.evaluate(() => [TV.now().key, TV.now().held]), [b, true], 'it went on while it was held');
  await page.keyboard.press(' '); assert.doesNotMatch(await page.innerText('#tv-line span'), /held/); await page.waitForFunction(b => TV.now().key && TV.now().key !== b, b, {timeout: 20000});
  await tvShot(page); const before = await page.evaluate(() => map.getCenter().toArray());
  await page.mouse.move(640, 300); await page.mouse.down(); assert.equal(await page.evaluate(() => TV.on), false, 'a hand on the map'); await page.mouse.up();
  const after = await page.evaluate(() => [document.body.className, map.getPadding().left, map.getCenter().toArray(), document.querySelector('#tv-dark').style.opacity]); assert.deepEqual([after[0], after[1], after[3]], ['', 280, '0']);
  assert(tvKm(before, after[2]) > .05, 'the middle of the map is between the panels again'); for (const q of PANELS) assert.equal(await tvThere(page, q), true);
  await tvOn(page, 2); await page.mouse.wheel(0, 200); assert.equal(await page.evaluate(() => TV.on), false, 'the wheel');
});
T('tv: with reduced motion: still pictures that fade; nothing flies, turns or rides, and a bus is shown where it is', {calm: true, files: BUSES}, async page => {
  await moving(page, '2027-03-10T08:03:20+02:00'); await page.evaluate(() => { window.rode = 0; window.turned = 0; let way = null; setInterval(() => { if (RIDE.who() || document.body.classList.contains('riding')) rode++; if (map.isEasing?.() || map.isRotating()) turned++; way = map.getBearing(); }, 40); });
  await tvOn(page, 8); let bus = null;
  for (let i = 0; i < 40 && !bus; i++) { await page.waitForTimeout(500); bus = await page.evaluate(() => TV.now()?.kind === 'bus' && !TV.now().dark ? [TV.now().line, map.getZoom(), map.getBearing()] : null); }
  assert(bus, 'no bus was shown: ' + JSON.stringify(await page.evaluate(() => TV.shots().map(s => s.kind)))); assert.match(bus[0], /^Line (7|20) to \S.* · where the timetable puts it now, not GPS$/); assert(bus[1] > 16, 'close to the bus');
  await page.waitForTimeout(600); const shots = await tvShots(page, 5); assert(shots.length >= 5); assert(shots.every(s => s.how === 'fade'), 'a flight: ' + shots.map(s => s.how));
  assert.deepEqual(await page.evaluate(() => [rode, turned]), [0, 0], 'a ride or a turn');
});
T('tv: ?tv in the address starts it at once', {files: BUSES, url: 'http://page.test/cyprus-3d.html?tv'}, async page => {
  assert.deepEqual(await page.evaluate(() => [TV.on, document.body.classList.contains('tv'), chosenLight, LAYERS.buses.on]), [true, true, 'now', true]); assert.equal(await tvThere(page, '#tv-line'), true); for (const q of PANELS) assert.equal(await tvThere(page, q), false);
  await tvShot(page); assert((await page.innerText('#tv-line span')).length > 3); await page.keyboard.press('t'); assert.equal(await page.evaluate(() => TV.on), false);
});
T('tv: a lost connection: it stands still on the last good picture and says so in the line; it goes on when the connection is back', {files: BUSES}, async (page, log) => {
  const noise = () => { for (let i = log.errors.length; i--;) if (/Map: |ERR_|Failed to (fetch|load)/.test(log.errors[i])) log.errors.splice(i, 1); };       // what fails without a connection, and is meant to
  await tvOn(page, 10); await tvShot(page, 2); const good = await page.evaluate(() => TV.shots().at(-1).key);
  await page.context().setOffline(true); await page.waitForFunction(() => TV.now().lost && !TV.now().dark, null, {timeout: 30000});
  const a = await page.evaluate(() => [TV.now().line, TV.shots().length, map.getCenter().toArray().join(), map.getBearing(), !!RIDE.who()]); assert.match(a[0], / · no connection: this picture stays$/); assert.equal(a[4], false);
  await page.waitForTimeout(4000); const b = await page.evaluate(() => [TV.now().line, TV.shots().length, map.getCenter().toArray().join(), map.getBearing(), !!RIDE.who()]); assert.deepEqual(b, a, 'it did not stay calm');
  assert.equal(await page.evaluate(() => TV.shots().at(-1).key), good); assert.equal(await tvThere(page, '#tv-line'), true);
  await page.context().setOffline(false); await page.waitForFunction(n => TV.shots().length > n && !TV.now().lost && !TV.now().dark, a[1], {timeout: 60000}); assert.doesNotMatch(await page.innerText('#tv-line span'), /connection/);
  // the tiles alone do not come, while the browser says that it is online: two tries in the dark, then the last good picture again
  await tvShot(page, a[1] + 2); const n = await page.evaluate(() => TV.shots().length), last = await page.evaluate(() => TV.shots().at(-1));
  await page.route(/api\.mapbox\.com\/v4\/.*\.(pbf|webp|png)/, r => r.abort()); await page.waitForFunction(() => TV.now().lost && !TV.now().dark, null, {timeout: 60000});
  assert.match(await page.innerText('#tv-line span'), / · the next picture did not load: this one stays$/); assert.equal(await page.evaluate(() => TV.shots().length), n, 'a shot without its tiles counted');
  if (last.north != null) assert(tvKm(await page.evaluate(() => map.getCenter().toArray()), last.c) < 1, 'it is not back at ' + last.key);
  await page.unroute(/api\.mapbox\.com\/v4\/.*\.(pbf|webp|png)/); await page.waitForFunction(n => TV.shots().length > n && !TV.now().lost, n, {timeout: 90000}); await page.keyboard.press('t'); noise();
});
T('tv: hours on a fast clock leave nothing behind: what it remembers stays small, and the page has no more elements or listeners than after the first minutes', {files: BUSES}, async page => {
  const count = () => page.evaluate(() => ({elements: document.querySelectorAll('*').length, listeners: Object.values(map._listeners || {}).reduce((n, l) => n + l.length, 0), once: Object.values(map._oneTimeListeners || {}).reduce((n, l) => n + l.length, 0), seen: TV.now().seen, shots: TV.shots().length}));
  await tvOn(page, 240); await tvShots(page, 12); const a = await count(); const shots = await tvShots(page, 90, 200000); const b = await count(); assert(shots.length >= 90, 'only ' + shots.length + ' shots');
  assert(shots.at(-1).at - shots[0].at > 2 * 36e5, 'less than two hours on its clock'); assert.deepEqual(tvTwice(shots), []);
  assert(b.elements <= a.elements + 2, `elements: ${a.elements} -> ${b.elements}`); assert(b.listeners <= a.listeners, `listeners: ${a.listeners} -> ${b.listeners}`); assert(b.once <= a.once + 3, `one-time listeners: ${a.once} -> ${b.once}`);
  assert(b.seen <= 60 && b.shots <= 200, JSON.stringify(b)); assert(Object.keys(await page.evaluate(() => map.getStyle().sources)).length < 80);
});
T('tv: the real file of places: a line from west to east, harbours, hill villages and coasts on both sides, all named, none outside the island', {calm: true}, async page => {
  const d = JSON.parse(fs.readFileSync(__dirname + '/../../3d/tv.json', 'utf8')); await page.evaluate(() => TV.start()); await page.waitForFunction(() => TV.north([33.32, 35.34]) != null, null, {timeout: 15000});
  assert(d.line.length > 100 && d.line.every((p, i) => !i || p[0] > d.line[i - 1][0]), 'the line goes from west to east'); assert(d.line.every(([x, y]) => x > 32.5 && x < 34.1 && y > 34.95 && y < 35.25));
  const side = list => page.evaluate(l => l.map(c => TV.north(c)), list);
  assert.deepEqual(await side([[33.32, 35.34], [33.36455, 35.17652], [33.94, 35.125], [34.4, 35.6], [33.3606, 35.1735], [33.04, 34.68], [32.42, 34.77], [32.55, 35.16], [34.05, 35.01], [33.96, 35.06]]), [true, true, true, true, false, false, false, false, false, false],
    'Kyrenia, Selimiye, Famagusta and Karpas are north of it; Faneromeni, Limassol, Paphos, Pomos, Protaras and Deryneia south');
  for (const [k, least] of [['harbours', 3], ['villages', 8], ['coast', 15]]) { const n = (await side(d[k].map(p => p.c))).filter(Boolean).length; assert(n >= least && d[k].length - n >= least, `${k}: ${n} north, ${d[k].length - n} south`);
    assert(d[k].every(p => Object.values(p.n).some(v => v.trim()) && p.c[0] > 32.2 && p.c[0] < 34.7 && p.c[1] > 34.5 && p.c[1] < 35.75), k + ': a place without a name or off the island'); }
  assert(d.villages.every(v => v.high >= 300), 'a village in the plain'); assert(d.coast.every(p => p.sea[0] >= 230 && p.sea[1] <= 310 && p.sea[1] - p.sea[0] >= 15));
  const sun = await page.evaluate(() => ['2026-12-26T14:43:00Z', '2026-06-21T17:03:00Z', '2026-03-20T15:55:00Z'].map(t => TV.sun(Date.parse(t))));       // sunset in Nicosia in winter, in summer and at the equinox
  assert(sun.every(s => Math.abs(s.high) < 1.5) && Math.abs(sun[0].way - 242) < 2 && Math.abs(sun[1].way - 299) < 2 && Math.abs(sun[2].way - 270) < 2, JSON.stringify(sun));
  const lm = JSON.parse(fs.readFileSync(__dirname + '/../../3d/landmarks.json', 'utf8')), n = (await side(lm.map(l => l.c))).filter(Boolean).length; assert(n >= 40 && lm.length - n >= 40, `landmarks: ${n} north, ${lm.length - n} south`);
});

/* ---------- the words of the page in English, Greek, Turkish and Russian (task M5): 3d/i18n/. What needs no browser is in words-test.js ---------- */
const {latin} = require('./words-test.js'), IN = l => 'http://page.test/cyprus-3d.html' + (l === 'en' ? '' : '?lang=' + l), EL = JSON.parse(fs.readFileSync(__dirname + '/../../3d/i18n/el.json', 'utf8'));
const worded = page => page.waitForFunction(() => typeof WORDS !== 'undefined' && WORDS.ready && (document.querySelector('.layer b') || document.querySelector('#ask').open), null, {timeout: 30000});
const said = page => page.evaluate(() => [document.documentElement.lang, document.querySelector('#lang').value, document.title, document.querySelector('.layer b')?.textContent]);
T('words: M5 review: the language is reachable with the keyboard in the token dialog', {token:null, size:{width:320,height:568}}, async page => {
  await worded(page);
  await page.focus('#lang');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'lang');
  await Promise.all([page.waitForNavigation(), page.keyboard.press('ArrowDown')]); await worded(page);
  assert.equal(await page.innerText('#ask h2'), EL['ask.title']);
});
T('words: M5 review: English needs an English voice too', {files:MADE, calm:true, edit:VOICE("[{lang:'tr-TR'}]")}, async page => {
  await startTour(page, 'First tour');
  assert.equal(await page.locator('#tour button', {hasText:'Read aloud'}).isVisible(), false);
});
T('words: M5 review: English model notes are labelled even beside a translated story', {url:IN('el')}, async page => {
  await page.evaluate(async () => { await LAYERS.models.start(); await LAYERS.landmarks.load(); });
  await page.waitForFunction(() => LAYERS.models.items?.length);
  await page.evaluate(() => CARDS.models(LAYERS.models.items.find(m => LAYERS.landmarks.find(m.id)?.machine)));
  assert.match(await cardText(page), /Μηχανική μετάφραση/);
  assert.match(await page.locator('#card .kind').last().innerText(), /στα αγγλικά/);
});
T('words: M5 review: an empty dictionary falls back consistently, not just the buttons', {url:IN('tr'), files:{'3d/i18n/tr.json':{}}}, async page => {
  assert.deepEqual(await page.evaluate(() => [document.documentElement.lang, LANG, LOCALE, $('#lang').value, named({en:'Kyrenia',tr:'Girne'})]), ['en','en','en-GB','en','Kyrenia']);
});
T('words: M5 review: coordinates use the page decimal separator without changing the address format', {url:IN('el')}, async page => {
  await page.click('#journey-open'); await page.fill('#journey-from','35.1, 33.3'); await page.keyboard.press('Enter');
  assert.equal(await page.inputValue('#journey-from'), 'Σημείο 35,1000, 33,3000');
  assert.match(await page.evaluate(() => new URLSearchParams(location.search).get('from')), /^35\.10000,33\.30000,/);
});
T('words: English is the default; ?lang=el makes the page Greek, with numbers and dates in the Greek form, and no English word is left', {url: IN('el')}, async page => {
  assert.deepEqual(await said(page), ['el', 'el', 'Κύπρος 3D', 'Αεροσκάφη']); assert.deepEqual(await page.evaluate(() => [LANG, LOCALE, document.querySelector('meta[name=description]').content.slice(0, 9)]), ['el', 'el-GR', 'Η Κύπρος ']);
  assert.match(await page.innerText('.layer:has(b:text-is("Αεροσκάφη"))'), /πριν από 3 ώρες\s+3$/); assert.match(await page.innerText('#side .note'), /Όχι για πλοήγηση/);
  await jump(page, {center: [32.6, 34.95], zoom: 9, pitch: 0, bearing: 0}); await page.mouse.click(...await at(page, 32.6, 34.95));
  const t = await cardText(page); assert.match(t || '', /TEST101/); assert.match(t, /36\.975 πόδια \(11\.270 m\)/, 'a number in the Greek form'); assert.match(t, /477 κόμβοι/); assert.match(t, /BGY προς SHJ/);
  assert.match(await page.evaluate(() => utc(Date.UTC(2027, 0, 5, 14, 30))), /^5 Ιαν,? 0?4:30 μ\.μ\.$/, 'a date in the Greek form of the browser (its clock has twelve hours there), in the time of Cyprus');
  // What the page itself says, not what a source says (a call sign, a ship's name, the text of a warning): every word of it is Greek, but for the names in words-test.js
  const ours = () => page.evaluate(() => [...document.querySelectorAll('#side h1, #side .home, #side .layer b, #side .layer small, #side h2, #side .note, #side button, #search label, #journey-open, #top button, #places button, #card dt, #card .kind, #credit')]
    .map(e => e.textContent).concat([...document.querySelectorAll('body > :not(#map) [aria-label], body > [aria-label], [placeholder]')].flatMap(e => [e.getAttribute('aria-label'), e.getAttribute('placeholder')])).filter(Boolean));
  const first = await ours(); assert(first.length > 60, 'only ' + first.length + ' words were looked at'); assert.deepEqual(first.flatMap(latin), []);
  await page.evaluate(() => { CARDS.weather(LAYERS.weather.items[0]); }); assert.deepEqual((await ours()).flatMap(latin), []); await page.evaluate(() => { CARDS.ships(LAYERS.ships.items[0]); }); assert.deepEqual((await ours()).flatMap(latin), []);
  await page.evaluate(() => document.querySelector('#journey-open').click()); await page.waitForSelector('#journey:not([hidden])');
  assert.deepEqual((await page.evaluate(() => [...document.querySelectorAll('#journey h2, #journey label, #journey button, #journey .said, #journey .rules')].map(e => e.textContent).concat([...document.querySelectorAll('#journey [aria-label], #journey [placeholder]')].flatMap(e => [e.getAttribute('aria-label'), e.getAttribute('placeholder')])).filter(Boolean))).flatMap(latin), []);
});
T('words: the switch is remembered and stands in the address; English needs no word there; a camera has both its names', {}, async page => {
  assert.deepEqual([...await said(page), await page.evaluate(() => location.search)], ['en', 'en', 'Cyprus in 3D', 'Aircraft', '']); assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#lang option')].map(o => [o.value, o.textContent, o.lang])), [['en', 'English', 'en'], ['el', 'Ελληνικά', 'el'], ['tr', 'Türkçe', 'tr'], ['ru', 'Русский', 'ru']]);
  await page.evaluate(() => CARDS.cameras(LAYERS.cameras.items[0])); assert.match(await cardText(page), /^×\s*Test Ave NB @ First St[\s\S]*Greek\s+Λεωφόρος NB/, 'English first, the Greek name beside it');
  await Promise.all([page.waitForNavigation(), page.selectOption('#lang', 'tr')]); await worded(page);
  assert.deepEqual([...await said(page), await page.evaluate(() => [new URLSearchParams(location.search).get('lang'), localStorage.getItem('lang')].join())], ['tr', 'tr', 'Kıbrıs 3D', 'Uçaklar', 'tr,tr']);
  await page.goto(IN('en')); await worded(page); assert.deepEqual((await said(page)).slice(0, 2), ['tr', 'tr'], 'remembered without a word in the address');
  await page.goto(IN('ru')); await worded(page); assert.deepEqual(await said(page), ['ru', 'ru', 'Кипр в 3D', 'Самолёты'], 'the address comes before what is remembered');
  await page.evaluate(() => CARDS.cameras(LAYERS.cameras.items[0])); assert.match(await cardText(page), /^×\s*Test Ave NB @ First St[\s\S]*Греческий\s+Λεωφόρος NB/);
  await page.goto(IN('xx')); await worded(page); assert.deepEqual((await said(page)).slice(0, 2), ['tr', 'tr'], 'a language that the page has not is no language');
  await Promise.all([page.waitForNavigation(), page.selectOption('#lang', 'el')]); await worded(page); await page.evaluate(() => CARDS.cameras(LAYERS.cameras.items[0]));
  assert.match(await cardText(page), /^×\s*Λεωφόρος NB[\s\S]*Αγγλικά\s+Test Ave NB @ First St/, 'in Greek the Greek name first');
  await Promise.all([page.waitForNavigation(), page.selectOption('#lang', 'en')]); await worded(page); assert.deepEqual([...await said(page), await page.evaluate(() => location.search + '|' + localStorage.getItem('lang'))], ['en', 'en', 'Cyprus in 3D', 'Aircraft', '|en']);
});
T('words: where the browser keeps nothing, the address still chooses the language, and the question for the token is in it', {token: null, url: IN('el'), before: `Object.defineProperty(window, 'localStorage', {get() { throw new DOMException('no storage here', 'SecurityError'); }});`}, async page => {
  await worded(page); assert.equal(await page.evaluate(() => { try { return localStorage.length; } catch (e) { return e.name; } }), 'SecurityError');
  assert.deepEqual(await page.evaluate(() => [document.documentElement.lang, document.querySelector('#ask').open, document.querySelector('#ask h2').textContent, document.querySelector('#ask button').textContent]), ['el', true, 'Διακριτικό του Mapbox', 'Εμφάνιση του χάρτη']);
  assert.deepEqual((await page.evaluate(() => [...document.querySelectorAll('#ask h2, #ask p, #ask label, #ask button')].map(e => e.textContent))).flatMap(latin), []);
  await page.fill('#token', 'sk.eyJ1Ijoi.abc'); await page.click('#ask button'); assert.match(await page.innerText('#ask .problem'), /μυστικό διακριτικό/);
  await Promise.all([page.waitForNavigation(), page.evaluate(() => { const s = document.querySelector('#lang'); s.value = 'tr'; s.dispatchEvent(new Event('change', {bubbles: true})); })]); await worded(page);
  assert.deepEqual(await page.evaluate(() => [document.documentElement.lang, location.search, document.querySelector('#ask h2').textContent]), ['tr', '?lang=tr', 'Mapbox belirteci']);
});
T('words: a word that Greek lacks is said in English, and without the Greek file the whole page is English', {url: IN('el'), files: {'3d/i18n/el.json': Object.fromEntries(Object.entries(EL).filter(([k]) => k !== 'layer.ships' && k !== 'ago.h'))}}, async (page, log) => {
  assert.deepEqual(await said(page), ['el', 'el', 'Κύπρος 3D', 'Αεροσκάφη']); assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('.layer b')].slice(0, 3).map(b => b.textContent)), ['Αεροσκάφη', 'Ships', 'Κίνηση τώρα']);
  assert.deepEqual(await page.evaluate(() => [txt('ago.h', {n: 3}), txt('ago.min', {n: 1}), txt('ago.min', {n: 5}), txt('no.such.word'), txt('no.such.word', {n: 2})]), ['3 h ago', EL['ago.min'].split('|')[0].replace('{n}', 1), EL['ago.min'].split('|').at(-1).replace('{n}', 5), 'no.such.word', 'no.such.word'],
    'the English form for an English word, the Greek forms for a Greek one, and the key where there is no word at all');
  await page.route('**/3d/i18n/el.json*', r => r.fulfill({status: 404, body: 'not found'})); await page.goto(IN('el')); await worded(page);
  assert.deepEqual(await page.evaluate(() => [document.documentElement.lang, document.title, ...[...document.querySelectorAll('.layer b')].slice(0, 2).map(b => b.textContent)]), ['en', 'Cyprus in 3D', 'Aircraft', 'Ships'], 'English, and the page says that it is English');
  assert(log.errors.some(e => /^Map: words/.test(e)), 'the page said nothing about its missing words: ' + log.errors); log.errors.splice(0);      // that warning is what this test asked for
});
const GREEK_TEXT = {...MADE, '3d/i18n/landmarks.el.json': {machine: true, tours: {'First tour': 'Πρώτη περιήγηση'}, texts: {a: {text: 'Το Άλφα κτίστηκε πρώτο. Είναι παλιό.'}}}};
T('words: M5 extra: a translated tour title has a machine notice and an untranslated stop names its language', {url:IN('el'), files:GREEK_TEXT, calm:true}, async page => {
  await page.click(TOUR); await page.waitForSelector('#tours button:has-text("Πρώτη περιήγηση")');
  const menu = await page.innerText('#tours');
  await page.click('#tours button:has-text("Πρώτη περιήγηση")'); await page.click('#tour button:has-text("Επόμενο")');
  assert.deepEqual([menu.includes(EL['text.machine']), (await page.innerText('#tour')).includes(EL['text.english'])], [true,true]);
});
T('words: M5 extra: Greek camera names survive a failed direct feed', {url:IN('el'), noRoads:true,
  files:{'data/live.json':{...require('./sample.js').live, cameras:[{kind:'speed', name:'Test Ave', el:'Λεωφόρος <b>İ</b>', lat:35.134,lon:33.32992}]}}}, async page => {
  await page.evaluate(() => CARDS.cameras(LAYERS.cameras.items[0]));
  assert.deepEqual(await page.evaluate(() => [$('#card h2').textContent, !!$('#card h2 b'), $('#card dd').textContent]), ['Λεωφόρος <b>İ</b>',false,'Test Ave']);
});
T('words: M5 extra: distant departures use the local month at Cyprus midnight', {url:IN('el'), files:solo({services:BUSES['data/buses/npt.json'].services.map(s => '0000000' + s.slice(7))})}, async page => {
  await clock(page,'2027-03-01T00:00:00+02:00'); await page.click('.layer:has-text("' + EL['layer.buses'] + '")');
  await page.waitForFunction(() => LAYERS.buses.items?.some(x => x.id === 'A'));
  await page.evaluate(() => CARDS.buses(LAYERS.buses.items.find(x => x.id === 'A')));
  assert.match(await page.innerText('#card dt:first-child'), /8 Μαρ/);
});
T('words: read aloud takes a voice of the language of the text, and a translated text says that a machine made it', {url: IN('el'), files: GREEK_TEXT, edit: VOICE("[{lang: 'en-GB', default: true}, {lang: 'el-GR'}]")}, async page => {
  await startTour(page, 'Πρώτη περιήγηση', .25); const read = page.locator('#tour button', {hasText: 'Εκφώνηση'}); assert.equal(await read.isVisible(), true);
  assert.deepEqual(await page.evaluate(() => [document.querySelector('#tour h2').textContent, document.querySelector('#tour .story').lang, document.querySelector('#tour .story').textContent]), ['Κάστρο Άλφα', 'el', 'Το Άλφα κτίστηκε πρώτο. Είναι παλιό.']);
  assert.match(await page.innerText('#tour .from'), /Μηχανική μετάφραση/); await read.click();
  assert.deepEqual(await page.evaluate(() => told.slice(0, 3)), ['Κάστρο Άλφα. [el-GR]', 'Το Άλφα κτίστηκε πρώτο. [el-GR]', 'Είναι παλιό. [el-GR]'], 'the Greek text with the Greek voice');
  await reaches(page, /2 από 3$/); await page.waitForFunction(() => told.includes('Gamma lies far away. [en-GB]'), null, {timeout: 15000});      // this one has no Greek text: it is read in English, by the English voice
  assert.deepEqual(await page.evaluate(() => [document.querySelector('#tour .story').lang, /Μηχανική/.test(document.querySelector('#tour .from').textContent)]), ['en', false]); await page.click('#tour button:has-text("Διακοπή")');
  await page.evaluate(() => CARDS.landmarks(LAYERS.landmarks.items.find(l => l.id === 'c'))); assert.match(await cardText(page), /Gamma Abbey\s+Αξιοθέατο · στα αγγλικά/, 'a text that is not translated says so in one word');
  await page.evaluate(() => CARDS.landmarks(LAYERS.landmarks.items.find(l => l.id === 'a'))); assert.match(await cardText(page), /Κάστρο Άλφα\s+Αξιοθέατο\s/);
});
T('words: without a voice of its language a text is not read aloud; an English one still is', {url: IN('el'), files: GREEK_TEXT, edit: VOICE("[{lang: 'en-GB'}]")}, async page => {
  await startTour(page, 'Πρώτη περιήγηση', 5); const read = page.locator('#tour button', {hasText: 'Εκφώνηση'}); await page.waitForSelector('#tour h2'); assert.equal(await read.isVisible(), false, 'no Greek voice here');
  await page.click('#tour button:has-text("Επόμενο")'); await reaches(page, /2 από 3/); assert.equal(await read.isVisible(), true); assert.deepEqual(await page.evaluate(() => told), []); await page.click('#tour button:has-text("Διακοπή")');
});
T('words: on a laptop the Greek places fit one row at 1280 pixels, and at 1024 the card starts under the two rows of switches', {size: {width: 1280, height: 720}, url: IN('el')}, async page => {
  assert.deepEqual(await page.evaluate(() => { const p = document.querySelector('#places'); return [p.scrollWidth <= p.clientWidth, document.querySelector('#top').offsetHeight, getComputedStyle(document.body).getPropertyValue('--top-extra')]; }), [true, 44, '0px']);
  await page.setViewportSize({width: 1024, height: 720}); await page.waitForFunction(() => document.querySelector('#top').offsetHeight > 44 && getComputedStyle(document.body).getPropertyValue('--top-extra') !== '0px');
  await page.evaluate(() => CARDS.aircraft(LAYERS.aircraft.items[0])); const [top, card] = await page.evaluate(() => ['#top', '#card'].map(q => { const r = document.querySelector(q).getBoundingClientRect(); return [Math.round(r.top), Math.round(r.bottom)]; }));
  assert(card[0] >= top[1] + 4, `the card starts at ${card[0]}, the switches end at ${top[1]}`); assert(card[1] <= 720 - 100, 'the card ends above the places: ' + card[1]);
});
// Greek, Turkish and Russian words are longer than the English ones: on a small phone nothing may leave the screen or be cut off
const fits = () => { const W = innerWidth, bad = [], inScroller = n => { for (let p = n.parentElement; p; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowX) && p.scrollWidth > p.clientWidth) return true; return false; };
  if (document.documentElement.scrollWidth > W + 1) bad.push('the page scrolls sideways');
  for (const e of document.querySelectorAll('.panel, .panel *, dialog[open], dialog[open] *, #dock *')) { if (!e.checkVisibility({checkOpacity: true, checkVisibilityCSS: true})) continue; const r = e.getBoundingClientRect(), o = getComputedStyle(e); if (!r.width || !r.height) continue;
    const name = `${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''} "${(e.textContent || '').trim().slice(0, 30)}"`;
    if ((r.right > W + 1 || r.left < -1) && !inScroller(e)) bad.push(`${name} is at ${Math.round(r.left)}..${Math.round(r.right)}`);
    if (!e.children.length && o.display !== 'inline' && !/auto|scroll/.test(o.overflowX) && e.tagName !== 'INPUT' && e.scrollWidth > e.clientWidth + 1) bad.push(`${name} is cut off: ${e.scrollWidth} in ${e.clientWidth}`); }
  return [...new Set(bad)]; };
for (const lang of ['el', 'tr', 'ru']) for (const width of [320, 390]) T(`words: at ${width} pixels every panel fits the screen in ${lang}`, {size: {width, height: width === 320 ? 568 : 844}, touch: true, calm: true, url: IN(lang)}, async page => {
  const look = async what => { await page.waitForTimeout(400); assert.deepEqual(await page.evaluate(fits), [], what); };
  await look('the page as it opens');
  const head = await page.evaluate(() => { const r = e => document.querySelector(e).getBoundingClientRect(), h = document.querySelector('#side h1'); return [h.scrollWidth <= h.clientWidth, r('#side h1').right <= r('#tools').left + 1]; }); assert.deepEqual(head, [true, true], 'the title is whole and ends before "Search" and "Layers"');
  assert.equal(await page.evaluate(() => new Set([...document.querySelectorAll('#light button')].map(b => Math.round(b.getBoundingClientRect().top))).size), 1, 'the times of day stand in one row');
  await page.click('#fold'); await look('the layers'); await page.evaluate(() => { document.querySelector('#side').scrollTop = 1e5; }); await look('the end of the layers, with the quality'); await page.click('#fold');
  await page.evaluate(() => CARDS.aircraft(LAYERS.aircraft.items[0])); await look('the card of an aircraft'); await page.evaluate(() => CARDS.weather(LAYERS.weather.items[0])); await look('the card of a weather station');
  await page.evaluate(() => CARDS.landmarks(LAYERS.landmarks.items.find(l => l.id === 'agios-nikolaos-tis-stegis'))); await look('the card of a landmark with a long name'); await page.evaluate(() => document.querySelector('#card .close').click());
  await page.evaluate(() => document.querySelector('#forecast-open').click()); await look('the forecast'); await page.evaluate(() => document.querySelector('#forecast-open').click());
  await page.evaluate(() => document.querySelector('#journey-open').click()); await look('the journey'); await page.evaluate(() => document.querySelector('#journey .shut').click());
  await page.evaluate(() => document.querySelector('#places').lastChild.click()); await look('the list of tours'); await page.evaluate(() => document.querySelector('#tours button').click()); await page.waitForSelector('#tour:not([hidden])'); await look('a tour');
  assert.deepEqual(await page.evaluate(() => { const t = document.querySelector('#tour'), r = t.getBoundingClientRect(), keys = [...t.querySelectorAll('.keys button')].filter(b => !b.hidden).map(b => b.getBoundingClientRect()); return [r.top >= 0, keys.every(k => k.bottom <= r.bottom + 1 && k.bottom <= innerHeight)]; }), [true, true], 'the keys of the tour are in reach');
  await page.evaluate(() => stopTour());
});

(async () => {
  let bad = 0; const list = results.filter(r => !only || r[0].includes(only));
  // A second software renderer can starve the accelerated forecast's frame sampler.
  // Run that wall-clock measurement alone, with the same assertions and timeouts.
  const queue = [...list], timed = queue.findIndex(([name]) => name.startsWith('forecast: play runs'));
  const run = async r => { const [name, options, body] = r; let b; try { b = await open(options); await body(b.page, b.log); const e = quiet(b.log.errors); if (e.length) throw Error('page errors: ' + e.join(' | ')); console.log('ok   ' + name); } catch (e) { bad++; console.log('FAIL ' + name + '\n     ' + String(e.message).split('\n').slice(0, 60).join('\n     ')); } finally { await b?.browser.close(); } };
  if (timed >= 0) await run(queue.splice(timed, 1)[0]);
  await Promise.all([0, 1].map(async () => { while (queue.length) await run(queue.shift()); }));
  console.log(`${list.length - bad} of ${list.length} passed`); process.exit(bad ? 1 : 0);
})();
