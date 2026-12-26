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
  await page.locator('.layer').nth(1).click(); assert.equal(await seen('ships'), 'none,none'); assert(await page.evaluate(() => document.querySelector('#credit').hidden));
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

(async () => {
  let bad = 0; const list = results.filter(r => !only || r[0].includes(only)); const queue = [...list];
  await Promise.all([0, 1].map(async () => { for (let r; (r = queue.shift());) { const [name, options, body] = r; let b; try { b = await open(options); await body(b.page, b.log); const e = quiet(b.log.errors); if (e.length) throw Error('page errors: ' + e.join(' | ')); console.log('ok   ' + name); } catch (e) { bad++; console.log('FAIL ' + name + '\n     ' + String(e.message).split('\n').slice(0, 60).join('\n     ')); } finally { await b?.browser.close(); } } }));
  console.log(`${list.length - bad} of ${list.length} passed`); process.exit(bad ? 1 : 0);
})();
