// Measures the page, for docs/cyprus-3d/speed-report.md. Without `real` it is the test page: our own files and the real map library, but made-up outlines and no tiles of Mapbox.
// With `real`, use look.js's published address and local files. Each run is one map load.
//   node tests/cyprus-3d/measure.js first [real]            what the first view asks for
//   node tests/cyprus-3d/measure.js houses [real]           how long the page is held up while the houses are built: all at once (as before) and in pieces
//   node tests/cyprus-3d/measure.js memory [phone] [before] [real]   memory after each of twenty places of the tours, one after the other. `before`: the map made as it was before M10
//   node tests/cyprus-3d/measure.js frames [low|high] [real]  pictures while turning over Nicosia
// The test browser draws without a graphics chip. So the time of a picture here says nothing about a laptop or a phone: for that, open the page there, move the map and
// read the line under "Quality".
const fs = require('fs'), harness = require('./page.js');
const [what, ...more] = process.argv.slice(2), real = more.includes('real'), phone = more.includes('phone'), quality = 'automatic';
const base = real ? harness.SITE : 'http://page.test/', oursFile = u => u.startsWith(base) && !u.startsWith(base + 'data/');
const open = ({view = '', ...options}) => real ? harness.openReal({...options, view}) : harness.open({...options, url: base + 'cyprus-3d.html' + view});
const size = phone ? {width: 390, height: 844} : {width: 1022, height: 904}, ratio = phone ? 3 : 1.25;      // the owner's laptop window, and a usual phone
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
};
if (!RUN[what]) { console.error('usage: measure.js first | houses | memory [phone] | frames [low|high], each with `real` for the real map'); process.exit(2); }
RUN[what]().catch(e => { console.error(e.message.split('\n')[0]); process.exit(1); });
