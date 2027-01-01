// Measures the page, for docs/cyprus-3d/speed-report.md. Without `real` it is the test page: our own files and the real map library, but made-up outlines and no tiles of Mapbox.
// With `real`, use look.js's published address and local files. Each run is one map load.
//   node tests/cyprus-3d/measure.js first [real]            what the first view asks for
//   node tests/cyprus-3d/measure.js houses [real]           how long the page is held up while the houses are built: all at once (as before) and in pieces
//   node tests/cyprus-3d/measure.js memory [phone] [before] [real]   memory after each of twenty places of the tours, one after the other. `before`: the map made as it was before M10
//   node tests/cyprus-3d/measure.js frames [low|high] [real]  pictures while turning over Nicosia
//   node tests/cyprus-3d/measure.js cars [phone|small] [real]  what the cars of 3d/cars.js cost in a picture, beside the same number of cars in a `model` layer of Mapbox's
//   node tests/cyprus-3d/measure.js life [phone|small] [real]  what the layer "Life on the island" of 3d/life.js costs in a picture over Larnaca, in winter and in summer
//   node tests/cyprus-3d/measure.js models [phone] [before] [real]  60 landmarks in old Nicosia: how they come, how long the page is held up, pictures, bytes, memory. `before`: 3d/models.js as it was before task L0
// The test browser draws without a graphics chip. So the time of a picture here says nothing about a laptop or a phone: for that, open the page there, move the map and
// read the line under "Quality".
const fs = require('fs'), harness = require('./page.js');
const [what, ...more] = process.argv.slice(2), real = more.includes('real'), phone = more.includes('phone'), quality = 'automatic';
const base = real ? harness.SITE : 'http://page.test/', oursFile = u => u.startsWith(base) && !u.startsWith(base + 'data/');
const open = ({view = '', ...options}) => real ? harness.openReal({...options, view}) : harness.open({...options, url: base + 'cyprus-3d.html' + view});
const small = more.includes('small');               // a window of 400 x 300 points: the test browser draws without a graphics chip, and in a small window our own code and Mapbox's workers show better
const size = phone ? {width: 390, height: 844} : small ? {width: 400, height: 300} : {width: 1022, height: 904}, ratio = phone ? 3 : small ? 1 : 1.25;      // the owner's laptop window, and a usual phone
/* 9,000 made-up outlines round the middle of the map, of which the page keeps the nearest 6,000: about what Nicosia has in sight at zoom 16.4 */
const madeUp = page => page.evaluate(() => {
  const found = [], mid = map.getCenter(); let seed = 7; const any = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 9000; i++) { const x = mid.lng + (any() - .5) * .03, y = mid.lat + (any() - .5) * .025, w = (8 + any() * 14) * 1.1e-5, h = (8 + any() * 14) * 9e-6, n = 4 + Math.floor(any() * 6), ring = [];
    for (let k = 0; k < n; k++) { const a = k / n * 2 * Math.PI; ring.push([x + Math.cos(a) * w / 2, y + Math.sin(a) * h / 2]); } ring.push(ring[0]);
    found.push({id: 1000 + i, properties: {height: 3 + Math.floor(any() * 20), extrude: 'true'}, geometry: {type: 'Polygon', coordinates: [ring]}}); }
  const ask = map.querySourceFeatures.bind(map), loaded = map.isSourceLoaded.bind(map);
  map.querySourceFeatures = (id, o) => id === 'streets' ? found : ask(id, o); map.isSourceLoaded = id => id === 'streets' || id === 'ground' || loaded(id);
});
const settled = page => page.waitForFunction(() => map.areTilesLoaded() && map.loaded(), null, {timeout: 180000}).catch(() => console.log('  (not everything had loaded after three minutes)'));
const mb = n => (n / 1048576).toFixed(0), median = a => [...a].sort((x, y) => x - y)[a.length >> 1] ?? 0, round = x => Math.round(x * 10) / 10;

/* memory of the browser's parts, in MB: the page's own (JavaScript, after a clean-up), and the whole of the page's process and of the one that draws */
async function memory(browser, page) {
  const cdp = await page.context().newCDPSession(page), all = await browser.newBrowserCDPSession();
  await cdp.send('Performance.enable'); await cdp.send('HeapProfiler.collectGarbage');
  const heap = (await cdp.send('Performance.getMetrics')).metrics.find(m => m.name === 'JSHeapUsedSize').value;
  const rss = id => { try { return +/VmRSS:\s+(\d+)/.exec(fs.readFileSync(`/proc/${id}/status`, 'utf8'))[1] * 1024; } catch { return 0; } };
  const {processInfo} = await all.send('SystemInfo.getProcessInfo'), sum = type => processInfo.filter(p => p.type === type).reduce((a, p) => a + rss(p.id), 0);
  await cdp.detach(); await all.detach();
  return {heap: mb(heap), page: mb(sum('renderer')), drawing: mb(sum('GPU'))};
}

const RUN = {
  async first() {
    const got = [], {browser, page, log} = await open({size, ratio, quality, wait: 1,
      edit: h => h.replace('function wire() {', "function wire() { map.once('load', () => window.firstMapLoad = performance.now());"),
      watch: p => p.on('response', async r => {
      const u = r.url().split('?')[0]; let n = 0; try { n = (await r.request().sizes()).responseBodySize; if (oursFile(u)) n = (await r.body()).length; } catch { /* nothing came */ }
      got.push({u, n}); })});
    await page.waitForFunction(() => window.firstMapLoad, null, {timeout: 60000});
    const shown = await page.evaluate(() => window.firstMapLoad);
    await settled(page); const done = await page.evaluate(() => Math.round(performance.now())); await page.waitForTimeout(1500);
    const kind = u => oursFile(u) ? 'ours: ' + (u.includes('/3d/models/') ? '3d/models/*.glb' : u.slice(base.length).split(/[?#]/)[0]) : u.includes('fonts.g') ? 'fonts (Google)' : u.includes('/mapbox-gl-js/') ? 'Mapbox: library' : u.includes('mapbox.com') ? 'Mapbox: map data' : 'data: ' + new URL(u).host;
    const groups = {}; for (const g of got) { const k = kind(g.u), x = groups[k] ||= {files: 0, bytes: 0}; x.files++; x.bytes += g.n; }
    console.log(`first view, window ${size.width} x ${size.height}: the map was ready ${Math.round(shown)} ms after the page began, everything had loaded after ${done} ms`);
    for (const [k, x] of Object.entries(groups).sort()) console.log(`  ${k.padEnd(34)} ${String(x.files).padStart(3)} files ${String(Math.round(x.bytes / 1024)).padStart(6)} kB`);
    const ours = Object.entries(groups).filter(([k]) => k.startsWith('ours')).reduce((a, [, x]) => a + x.bytes, 0);
    console.log(`  our own files together: ${Math.round(ours / 1024)} kB (as they lie on the disk; the site sends text compressed)`);
    if (log.errors.length) console.log('browser errors: ' + log.errors.length);
    await browser.close();
  },
  async houses() {
    const {browser, page} = await open({size, ratio, quality, view: '#16.4/35.1722/33.3617/-8/66'});
    await settled(page); await page.waitForTimeout(real ? 6000 : 1500); if (!real) await madeUp(page);
    const still = await page.evaluate(async () => {
      const s = map.getSource('houses'), set = s.setData.bind(s), whole = [], text = []; let sent;
      s.setData = d => { sent = d; };
      for (let i = 0; i < 5; i++) { HOUSES.made = ''; const a = performance.now(); houses(); const b = performance.now(); JSON.stringify(sent); whole.push(b - a); text.push(performance.now() - b); }       // Mapbox makes this text as soon as it is given the houses
      const features = sent.features.length, pieces = [];
      for (let i = 0; i < 5; i++) { HOUSES.made = ''; sent = null; housesInPieces(); await new Promise(r => { const wait = () => sent ? r() : setTimeout(wait, 20); wait(); }); pieces.push(HOUSES.last); }
      s.setData = set; return {whole, text, features, pieces};
    });
    const list = a => a.map(round).join(', ');
    console.log(`${still.features} features (a house and a line along each wall). Five times each, in ms:`);
    console.log(`  all at once, as before:  building ${list(still.whole)}; then Mapbox makes text of them: ${list(still.text)}. Both in one go: ${list(still.whole.map((x, i) => x + still.text[i]))}`);
    console.log(`  in pieces:               the longest piece ${list(still.pieces.map(p => p.longest))}; pieces ${still.pieces.map(p => p.pieces).join(', ')}; all pieces together ${list(still.pieces.map(p => p.all))}; asking Mapbox for the outlines ${list(still.pieces.map(p => p.asked))}; handing over ${list(still.pieces.map(p => p.handing))}`);
    // turning, while the houses are built anew every 1.5 seconds: how long the page could do nothing else, at the worst
    for (const [name, build] of [['all at once, as before', 'houses'], ['in pieces', 'housesInPieces']]) {
      const t = await page.evaluate(build => new Promise(done => {
        const gaps = [], frames = []; let last = performance.now(), lastFrame = 0, on = true, built = 0;
        const ch = new MessageChannel(); ch.port1.onmessage = () => { const t = performance.now(); gaps.push(t - last); last = t; if (on) ch.port2.postMessage(0); }; ch.port2.postMessage(0);
        const tick = t => { if (lastFrame) frames.push(t - lastFrame); lastFrame = t; if (on) requestAnimationFrame(tick); }; requestAnimationFrame(tick);
        const again = setInterval(() => { HOUSES.made = ''; built++; window[build] ? window[build]() : eval(build)(); }, 1500);
        map.easeTo({bearing: map.getBearing() + 120, duration: 9000, easing: t => t, essential: true});
        setTimeout(() => { on = false; clearInterval(again); done({gaps, frames, built}); }, 9000);
      }), build);
      const g = [...t.gaps].sort((a, b) => b - a), f = t.frames;
      console.log(`  turning for 9 s, houses built ${t.built} times ${name}: the page was held up for ${list(g.slice(0, 6))} ms at the worst six times; ${f.length} pictures, typical ${round(median(f))} ms, ${f.filter(x => x > 50).length} of them longer than 50 ms, the longest ${round(Math.max(...f))} ms`);
      await page.waitForTimeout(4000);
    }
    await browser.close();
  },
  async frames() {
    const {browser, page} = await open({size, ratio, quality, view: '#16.4/35.1722/33.3617/-8/66', before: more.includes('low') ? "localStorage.setItem('quality', 'low')" : more.includes('high') ? "localStorage.setItem('quality', 'high')" : ''});
    await settled(page); await page.waitForTimeout(8000);
    const f = await page.evaluate(() => new Promise(done => { const frames = []; let last = 0, on = true; const tick = t => { if (last) frames.push(t - last); last = t; if (on) requestAnimationFrame(tick); }; requestAnimationFrame(tick);
      map.easeTo({bearing: map.getBearing() + 90, duration: 12000, easing: t => t, essential: true}); setTimeout(() => { on = false; done({frames, speed: {level: SPEED.level, frame: SPEED.frame, quality: SPEED.quality}}); }, 12000); }));
    console.log(`turning for 12 s over Nicosia${more.includes('low') ? ', quality low' : more.includes('high') ? ', quality high' : ''}: ${f.frames.length} frames, typical ${round(median(f.frames))} ms, longest ${round(Math.max(...f.frames))} ms` + (f.speed ? `; the page's own count says ${JSON.stringify(f.speed)}` : ''));
    console.log('  ' + JSON.stringify(await memory(browser, page)));
    await browser.close();
  },
  /* The cars: the same view drawn again and again (`map.repaint`), as it is while cars move. First without cars, then with our layer (the time of our own code in a picture, and
     the time the drawing itself takes where the browser can say), then with what Mapbox offers for it: a `model` layer on GeoJSON with 3d/models/car.glb, standing, and moved in
     every picture with setData. Without `real` the roads are made up: a grid of busy main roads round the middle. */
  async cars() {
    const {browser, page, log} = await open({size, ratio, quality, touch: phone, view: '#16.2/35.169/33.3608/-8/66'}), secs = real ? 25 : 12;
    await settled(page); await page.waitForTimeout(real ? 6000 : 1500);
    await page.evaluate(real => {
      SPEED.hold(0); LAYERS.cars.now = () => Date.parse('2027-03-10T08:00:00+02:00');                       // a busy hour, so that there are as many cars as there may be
      if (!real) { const c = map.getCenter(), m = 1 / 111320, e = m / Math.cos(c.lat * Math.PI / 180), made = [];
        for (let i = -8; i <= 8; i++) for (const [a, b] of [[[-900, i * 70], [900, i * 70]], [[900, i * 70], [-900, i * 70]], [[i * 70, -900], [i * 70, 900]], [[i * 70, 900], [i * 70, -900]]])
          made.push({type: 'Feature', properties: {class: 'primary', congestion: i % 3 ? 'moderate' : 'heavy'}, geometry: {type: 'LineString', coordinates: [a, b].map(([x, y]) => [c.lng + x * e, c.lat + y * m])}});
        const ask = map.querySourceFeatures.bind(map), loaded = map.isSourceLoaded.bind(map); map.querySourceFeatures = (id, q) => id === 'traffic' ? made : ask(id, q); map.isSourceLoaded = id => id === 'traffic' || id === 'ground' || loaded(id); }
      LAYERS.cars.start();
    }, real);
    await page.waitForFunction(() => LAYERS.cars.last?.drawn > 20, null, {timeout: 60000}).catch(() => console.log('  (no cars came)')); await page.waitForTimeout(3000);
    const sample = (ms, more = '') => page.evaluate(([ms, more]) => new Promise(done => { const frames = []; let last = 0, on = true; const extra = more ? new Function(more) : null;
      const tick = t => { if (last) frames.push(t - last); last = t; extra?.(); if (on) requestAnimationFrame(tick); }; requestAnimationFrame(tick); setTimeout(() => { on = false; done(frames); }, ms); }), [ms, more]);
    const say = (name, f, more = '') => console.log(`  ${name.padEnd(46)} ${String(f.length).padStart(4)} pictures in ${secs} s, typical ${round(median(f))} ms${more}`);
    const where = await page.evaluate(() => LAYERS.cars.list().map(c => [c.lon, c.lat, c.way]));
    console.log(`cars over Nicosia at zoom 16.2, window ${size.width} x ${size.height}, pixel ratio ${ratio}, ${real ? 'the real map' : 'the stand-in map with made-up roads'}, drawn by ${await page.evaluate(() => { const g = map.painter.context.gl, e = g.getExtension('WEBGL_debug_renderer_info'); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'an unnamed chip'; })}`);
    await page.evaluate(() => { LAYERS.cars.on = false; show(); map.repaint = true; }); await page.waitForTimeout(2000);
    say('no cars', await sample(secs * 1000));
    // our layer, with a clock round our own code in each picture. A picture that took longer than a tenth of a second drives several steps, so the same code is also
    // timed by itself, 300 times: a sixtieth of a second of driving and the list of all cars for the graphics chip (`LAYERS.cars.spend`)
    await page.evaluate(() => { LAYERS.cars.on = true; LAYERS.cars.start(); show(); const layer = map.getLayer('cars'), render = layer.render; window.timed = [];
      layer.render = function (g, m) { const t = performance.now(); render.call(this, g, m); timed.push(performance.now() - t); }; });
    await page.waitForFunction(() => LAYERS.cars.last.drawn > 20 && timed.length > 2, null, {timeout: 120000}).catch(() => {}); await page.evaluate(() => { timed.length = 0; });
    const ours = await sample(secs * 1000), t = await page.evaluate(() => { const alone = []; for (let i = 0; i < 300; i++) alone.push(LAYERS.cars.spend()); return {js: timed, alone, n: LAYERS.cars.list().length, last: LAYERS.cars.last}; });
    const two = x => Math.round(x * 100) / 100;
    say(`our layer, ${t.n} cars, moving`, ours, `; our own code in those pictures ${two(median(t.js))} ms (longest ${two(Math.max(0, ...t.js))})`);
    console.log(`    our own code by itself, 300 times: ${two(median(t.alone))} ms for a picture (longest ${two(Math.max(...t.alone))}). That is driving and the list of cars; the drawing itself is the graphics chip's and cannot be timed here`);
    console.log(`    when new roads come into sight: reading Mapbox's lines ${round(t.last.read)} ms, choosing the roads ${round(t.last.chose)} ms, ${t.last.roads} roads within ${t.last.reach} m`);
    // Mapbox's own way: a model for every point of a GeoJSON source
    await page.evaluate(where => { LAYERS.cars.on = false; show();
      window.modelCars = () => collection(where.map(([lon, lat, way], i) => feature('Point', [lon, lat], {i, turn: [0, 0, way]})));
      map.addModel('car-measured', new URL('3d/models/car.glb', location.href.split('#')[0]).href); map.addSource('cars-measured', {type: 'geojson', data: modelCars()});
      map.addLayer({id: 'cars-measured', slot: 'middle', type: 'model', source: 'cars-measured', layout: {'model-id': 'car-measured'}, paint: {'model-rotation': ['array', 'number', 3, ['get', 'turn']], 'model-scale': [1.5, 1.5, 1.5]}});
      window.arrived = 0; map.on('sourcedata', e => { if (e.sourceId === 'cars-measured' && e.sourceDataType === 'content') arrived++; }); window.sent = []; }, where);
    await page.waitForTimeout(real ? 8000 : 4000);
    say(`Mapbox's model layer, ${where.length} cars, standing`, await sample(secs * 1000));
    await page.evaluate(() => { window.arrived = 0; });
    const moved = await sample(secs * 1000, `const d = modelCars(), k = performance.now() / 1e7 % 1e-4; for (const f of d.features) f.geometry.coordinates[0] += k; const t = performance.now(); map.getSource('cars-measured').setData(d); sent.push(performance.now() - t);`);
    const m = await page.evaluate(() => ({arrived, sent}));
    say(`Mapbox's model layer, moved in every picture`, moved, `; setData ${round(median(m.sent))} ms a picture; new places reached the map ${m.arrived} times, ${round(m.arrived / secs)} a second`);
    if (log.errors.length) console.log('browser errors: ' + log.errors.slice(0, 3).join(' | '));
    await browser.close();
  },
  /* 60 landmarks in old Nicosia (task L0), where some 55 will stand within a square kilometre. They are copies of the models that exist, spread over the walled city by crowd.js for this
     run only: nothing of it is in the repository's data. The map waits over old Nicosia with the layer switched off until its tiles are there; then the layer is switched on, and from that moment on this counts
     every list of models the page gives to the map, the time until all stand, how long the page could not answer until five seconds after that (the first picture of a model is the expensive one) (a "long task" of the browser: more than 50 ms in one piece), the pictures
     meanwhile and in a full turn afterwards, the bytes of the files and the memory. `before`: with 3d/models.js as it was in the commit before task L0. */
  async models() {
    const {crowd} = require('./crowd.js'), c = crowd(60, {real: true}), files = {...c.files}, old = more.includes('before');
    if (old) files['3d/models.js'] = require('child_process').execSync('git show a45b308:3d/models.js', {cwd: __dirname + '/../..', encoding: 'utf8'});
    const flip = () => page.evaluate(() => [...document.querySelectorAll('.layer')].find(r => r.textContent.includes('Landmarks in 3D')).click());       // the switch "Landmarks in 3D"
    const {browser, page, log} = await open({size, ratio, touch: phone, files,
      before: `window.held = []; try { new PerformanceObserver(l => { for (const e of l.getEntries()) held.push([e.startTime, e.duration]); }).observe({entryTypes: ['longtask']}); } catch {}`});
    await flip(); await page.evaluate(() => map.jumpTo({center: [33.3639, 35.1757], zoom: 15.6, pitch: 60, bearing: 0}));       // off, until the map itself is there
    await settled(page); await page.waitForTimeout(real ? 8000 : 3000); const before = await memory(browser, page);
    await page.evaluate(() => { window.lists = []; window.frames = []; window.t0 = performance.now(); const s = map.getSource('models'), f = s.setModels.bind(s); s.setModels = m => { lists.push([performance.now() - t0, Object.keys(m)]); f(m); };
      let last = 0; const tick = t => { if (last) frames.push([t, t - last]); last = t; requestAnimationFrame(tick); }; requestAnimationFrame(tick); map.repaint = true; });      // drawn again and again, as while cars move
    await flip(); const count = () => page.evaluate(() => map.getSource('models').getModels().length); let n = 0, since = Date.now(), took = 0; const start = Date.now();
    while (Date.now() - start < 300000 && n < (phone && !old ? 30 : 60)) { const now = await count(); if (now !== n) { n = now; since = Date.now(); took = Date.now() - start; } else if (n && Date.now() - since > (real ? 30000 : 8000)) break; await page.waitForTimeout(250); }
    await page.waitForTimeout(6000);                 // the first picture with the last of them
    const coming = await page.evaluate(took => { const until = t0 + took + 5000, f = frames.filter(([t]) => t <= until).map(x => x[1]), h = held.filter(([t]) => t >= t0 && t <= until).map(x => x[1]); let seen = new Set(), most = 0;
      for (const [, l] of lists) { const fresh = l.filter(id => !seen.has(id)).length; most = Math.max(most, fresh); for (const id of l) seen.add(id); }
      return {steps: lists.length, most, f, h, first: lists[0]?.[1].slice(0, 4)}; }, took);
    await page.evaluate(() => {
      window.swept = 0; let last = map.getBearing();
      map.on('rotate', () => { const next = map.getBearing(); swept += (next - last + 540) % 360 - 180; last = next; });
    });
    // rotateTo takes the shorter arc. Three 120 degree legs make a full turn.
    await page.evaluate(async () => {
      frames.length = 0; held.length = 0;
      for (let i = 0; i < 3; i++) await new Promise(done => {
        map.once('rotateend', done); map.rotateTo(map.getBearing() + 120, {duration: 20000 / 3, easing: t => t});
      });
    });
    const degrees = await page.evaluate(() => swept);
    if (Math.abs(degrees - 360) > 1) { await browser.close(); throw Error('Expected a full turn, measured ' + degrees + ' degrees'); }
    const turn = await page.evaluate(() => ({f: frames.map(x => x[1]), h: held.map(x => x[1])})), after = await memory(browser, page);
    const asked = log.asked.filter(u => /copy-\d+\.glb$/.test(u)).map(u => 'copy-' + /copy-(\d+)\.glb$/.exec(u)[1]), bytes = [...new Set(asked)].reduce((a, id) => a + files[`3d/models/${id}.glb`].length, 0);
    const sum = a => a.reduce((x, y) => x + y, 0);
    console.log(`60 landmarks in old Nicosia at zoom 15.6, ${old ? '3d/models.js as before L0' : '3d/models.js of this checkout'}, window ${size.width} x ${size.height}, pixel ratio ${ratio}, ${real ? 'the real map' : 'the stand-in map'}, drawn by ${await page.evaluate(() => { const g = map.painter.context.gl, e = g.getExtension('WEBGL_debug_renderer_info'); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'an unnamed chip'; })}`);
    console.log(`  models standing in the end              ${n} of 60, after ${round(took / 1000)} s`);
    console.log(`  lists given to the map                  ${coming.steps}, at most ${coming.most} new models in one; the first: ${(coming.first || []).join(', ')}`);
    console.log(`  files asked for                         ${new Set(asked).size}, ${round(bytes / 1048576)} MB`);
    console.log(`  while they came: page held up           ${coming.h.length} times for more than 50 ms, longest ${Math.round(Math.max(0, ...coming.h))} ms, ${Math.round(sum(coming.h))} ms in all`);
    console.log(`  while they came: pictures               ${coming.f.length}, typical ${round(median(coming.f))} ms, longest ${Math.round(Math.max(0, ...coming.f))} ms, ${coming.f.filter(x => x > 250).length} longer than 250 ms`);
    console.log(`  a full turn with them standing          ${turn.f.length} pictures in 20 s, typical ${round(median(turn.f))} ms, longest ${Math.round(Math.max(0, ...turn.f))} ms; held up ${turn.h.length} times, longest ${Math.round(Math.max(0, ...turn.h))} ms`);
    console.log(`  memory in MB (JavaScript / page / drawing)  without models ${before.heap} / ${before.page} / ${before.drawing}, with them ${after.heap} / ${after.page} / ${after.drawing}`);
    if (log.errors.length) console.log('browser errors: ' + log.errors.slice(0, 3).join(' | '));
    await browser.close();
  },
  async memory() {
    const {browser, page, log} = await open({size, ratio, quality, touch: phone, edit: more.includes('before') ? h => h.replace('antialias: SPARE.smooth, ...(SMALL ? {maxTileCacheSize: SPARE.tiles} : {}),', 'antialias: true,') : undefined});
    await settled(page);
    console.log(`memory in MB, window ${size.width} x ${size.height}, pixel ratio ${ratio}${more.includes('before') ? ', the map made as before M10 (edges smoothed, all unseen tiles kept)' : ''}: JavaScript of the page / the page's whole process / the process that draws`);
    const say = async name => { const m = await memory(browser, page), s = await page.evaluate(() => ({tiles: Object.values(map.style?._mergedSourceCaches || {}).reduce((a, c) => a + Object.keys(c._tiles || {}).length + (c._cache?.order?.length || 0), 0), level: SPEED.level}));
      console.log(`  ${name.padEnd(44)} ${m.heap.padStart(5)} ${m.page.padStart(6)} ${m.drawing.padStart(6)}   tiles held ${s.tiles}${s.level == null ? '' : ', step ' + s.level}`); return m; };
    await say('0 the whole island');
    let n = 0;
    for (const tour of [0, 1]) {
      await page.click('#places button:last-child'); await page.waitForSelector('#tours button'); await page.waitForFunction(() => document.querySelectorAll('#tours button').length > 1, null, {timeout: 20000});
      await page.locator('#tours button').nth(tour).click();
      for (let i = 0; i < 11 && n < 20; i++) {
        await page.waitForFunction(i => new RegExp(` ${i + 1} of `).test(document.querySelector('#tour .where').textContent), i, {timeout: 60000});
        await page.waitForTimeout(phone ? 9000 : 8000);
        // Real tiles can take longer than the narration. Next still flies while paused.
        if (real && !i) await page.evaluate(() => [...document.querySelectorAll('#tour .keys button')].find(b => b.textContent === 'Pause')?.click());
        await settled(page); await page.waitForTimeout(4000);
        if (!await page.evaluate(i => document.querySelector('#tour .where').textContent.includes(' ' + (i + 1) + ' of '), i)) throw Error('Tour advanced before memory could be sampled');
        n++; await say(`${n} ${await page.innerText('#tour h2')}`);
        if (n < 20 && i < 10) await page.evaluate(() => [...document.querySelectorAll('#tour .keys button')].find(b => b.textContent === 'Next').click());
      }
      await page.evaluate(() => [...document.querySelectorAll('#tour .keys button')].find(b => b.textContent === 'Stop').click());
    }
    if (log.errors.length) console.log('browser errors: ' + log.errors.length);
    await browser.close();
  },
  /* Life on the island (3d/life.js, task M14) over Larnaca at zoom 16, the view of the place button: the same view drawn again and again (`map.repaint`), as it is while
     something moves. First with the layer off, then with it on, in winter (flamingos, no umbrellas) and in summer (umbrellas, no flamingos): the time from one picture to
     the next, and a clock round our own code in each picture. Without `real` there are no houses, so no heaters: 1,800 made-up ones stand in for them. */
  async life() {
    const {browser, page, log} = await open({size, ratio, quality, touch: phone, view: '#16.1/34.9125/33.6365/-35/66'}), secs = real ? 30 : 12, two = x => Math.round(x * 100) / 100;
    await settled(page); await page.waitForTimeout(real ? 8000 : 1500);
    const sample = ms => page.evaluate(ms => new Promise(done => { const frames = []; let last = 0, on = true; window.timed = [];
      const tick = t => { if (last) frames.push(t - last); last = t; if (on) requestAnimationFrame(tick); }; requestAnimationFrame(tick); setTimeout(() => { on = false; done({frames, js: timed}); }, ms); }), ms);
    const say = (name, f, more = '') => console.log(`  ${name.padEnd(58)} ${String(f.frames.length).padStart(4)} pictures in ${secs} s, typical ${round(median(f.frames))} ms${more}`);
    console.log(`life over Larnaca at zoom 16.1, window ${size.width} x ${size.height}, pixel ratio ${ratio}, ${real ? 'the real map' : 'the stand-in map'}, drawn by ${await page.evaluate(() => { const g = map.painter.context.gl, e = g.getExtension('WEBGL_debug_renderer_info'); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'an unnamed chip'; })}`);
    await page.evaluate(() => { SPEED.hold(0); if (LAYERS.cars) { LAYERS.cars.on = false; } LAYERS.life.on = false; show(); rows(); window.timed = []; const layer = map.getLayer('life'), render = layer.render;
      // `finished`: the drawing itself is held against the clock too. The browser is made to finish everything before our layer and again after it, so the time between is
      // our code and the drawing of our triangles. Without a graphics chip that drawing is done by the processor, which is slower than any chip
      const one = new Uint8Array(4), wait = g => g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, one);      // reading one dot back makes the browser wait until all is drawn; `finish()` does not in Chrome
      layer.render = function (g, m) { if (window.finished) wait(g); const t = performance.now(); render.call(this, g, m); if (window.finished) wait(g); timed.push(performance.now() - t); }; map.repaint = true; });
    await page.waitForTimeout(3000);
    const off = await sample(secs * 1000); say('the layer off (and the cars, which would move)', off);
    for (const [name, day] of [['winter', '2027-01-15T10:00:00Z'], ['summer', '2027-07-15T10:00:00Z']]) {
      await page.evaluate(([day, real]) => { LAYERS.life.now = () => Date.parse(day); LAYERS.life.on = true; show(); rows(); LAYERS.life.start();
        if (!real) { const c = map.getCenter(), roofs = HOUSES.roofs; let n = 0;       // made-up roofs: the heaters of a town, without its houses
          HOUSES.roofs = () => { const r = roofs(); if (!r) return r; const add = r.add; for (let i = 0; i < 1800; i++) { const x = c.lng + (Math.sin(i * 12.9898) * 43758.5453 % 1) * .006, y = c.lat + (Math.sin(i * 78.233) * 12543.21 % 1) * .005, d = 6e-5;
            add(7 * (i + 1), {height: 6, extrude: 'true'}, [[[x - d, y - d], [x + d, y - d], [x + d, y + d], [x - d, y + d], [x - d, y - d]]], 6, false); } r.done(); return null; }; HOUSES.roofs(); } }, [day, real]);
      await page.waitForFunction(() => LAYERS.life.file() && LAYERS.life.look() && (LAYERS.life.last?.heater > 0 || performance.now() > 60000), null, {timeout: 90000}).catch(() => console.log('  (the layer did not draw)'));
      await page.waitForTimeout(real ? 12000 : 3000); await page.evaluate(() => LAYERS.life.look()); await page.waitForTimeout(2000);
      const on = await sample(secs * 1000), l = await page.evaluate(() => { const b = map.getBounds(), seen = kind => LAYERS.life.items.filter(x => x.kind === kind && b.contains([x.lon, x.lat])).length;
        return {last: LAYERS.life.last, triangles: LAYERS.life.triangles(), boats: seen('boat'), pools: seen('pool')}; });
      await page.evaluate(() => { window.finished = true; }); const done = await sample(secs * 500); await page.evaluate(() => { window.finished = false; });
      say(`the layer on, ${name}`, on, `; our own code in those pictures ${two(median(on.js))} ms (longest ${two(Math.max(0, ...on.js))}); ${two(median(on.frames) - median(off.frames))} ms more than with the layer off`);
      console.log(`    drawn: ${l.last.heater} heaters, ${l.last.umbrella} umbrellas, ${l.last.palm} palms, ${l.last.tree + l.last.conifer} other trees, ${l.last.flamingo} flamingos (${l.last.flier} of them fly), ${l.boats} boats and ${l.pools} pools in the picture; ` +
        `${Math.round(l.triangles)} triangles of our own in 7 orders at most, about ${l.boats * 91} of the boats in 2; putting the list together took ${two(l.last.built)} ms, once for this view`);
      console.log(`    our code and the drawing of our own triangles, finished before the clock stops: ${two(median(done.js))} ms, typically, of ${done.js.length} pictures (longest ${two(Math.max(0, ...done.js))})`);
    }
    const again = await page.evaluate(() => { LAYERS.life.on = false; show(); rows(); return 1; }) && await sample(secs * 1000); say('the layer off again', again);
    if (log.errors.length) console.log('browser errors: ' + [...new Set(log.errors)].slice(0, 4).join(' | ').slice(0, 600));
    await browser.close();
  },
};
if (!RUN[what]) { console.error('usage: measure.js first | houses | memory [phone] | frames [low|high] | cars [phone] | models [phone] [before] | life [phone|small], each with `real` for the real map'); process.exit(2); }
RUN[what]().catch(e => { console.error(e.message.split('\n')[0]); process.exit(1); });
