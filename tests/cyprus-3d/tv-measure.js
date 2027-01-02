// What the TV view (3d/tv.js) holds in memory after eight hours, on a fast clock.
//   node tests/cyprus-3d/tv-measure.js [hours=8] [speed=30] [start=2027-03-10T02:00:00+02:00]
// The page runs with the stand-in for Mapbox of page.js: the map library and all of our code are the real ones, the tiles are empty, nothing reaches the internet.
// So this measures what our own code and the library keep, not what real tiles cost the graphics chip.
// The clock: Date.now() in the page runs `speed` times as fast from `start` on, and TV.speed is the same. The buses follow that clock by their timetable, so the night
// without buses and the morning with them both pass. The page's own rounds (ships every 2 minutes, the dashboard's file every 5, road reports every 3) are called at that
// pace too, with data whose times fit the fast clock: a ship seen 4 minutes ago, aircraft seen 2 minutes ago.
// Every hour of that clock: the browser clears what nobody holds any more (twice), then says how large the page's memory is, and how many elements and listeners it has.
const {open} = require('./page.js'), sample = require('./sample.js');
const [hours = 8, speed = 30, start = '2027-03-10T02:00:00+02:00'] = process.argv.slice(2);
const BUSES = Object.fromEntries(Object.entries(require('./buses.json')).map(([k, v]) => [`data/buses/${k}.json`, v]));
const shifted = (data, by) => JSON.parse(JSON.stringify(data).replace(/"(\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z)"/g, (_, t) => `"${new Date(Date.parse(t) + by).toISOString()}"`));       // the sample's times, on the page's clock
(async () => {
  const fresh = async (page, make) => { const now = await page.evaluate(() => Date.now()).catch(() => Date.now()); return JSON.stringify(make(now, now - Date.now())); };
  const {browser, page, log} = await open({files: BUSES, before: `const p0 = performance.now(), t0 = ${Date.parse(start)}; Date.now = () => t0 + (performance.now() - p0) * ${+speed};`,
    watch: page => Promise.all([
      page.route(/ais\.openwaters\.io/, async r => r.fulfill({contentType: 'application/json', headers: {'access-control-allow-origin': '*'}, body: await fresh(page, (now, by) => shifted(sample.ships, by))})),
      page.route(/data\/live\.json/, async r => r.fulfill({contentType: 'application/json', headers: {'access-control-allow-origin': '*'}, body: await fresh(page, (now, by) => ({...shifted(sample.live, by), generated: new Date(now - 120000).toISOString()}))}))])});
  const cdp = await page.context().newCDPSession(page); await cdp.send('Performance.enable'); await cdp.send('HeapProfiler.enable');
  const measure = async () => {
    await cdp.send('HeapProfiler.collectGarbage'); await cdp.send('HeapProfiler.collectGarbage');
    const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x => [x.name, x.value]));
    const tv = await page.evaluate(() => ({...TV.now(), last: TV.shots().slice(-200).map(s => s.kind), twice: TV.shots().flatMap((s, i, all) => all.slice(0, i).filter(o => o.key === s.key && s.at - o.at < 15 * 60000)).length}));
    return {heap: m.JSHeapUsedSize / 1048576, nodes: m.Nodes, listeners: m.JSEventListeners, shots: tv.shots, seen: tv.seen, north: tv.tally.north, south: tv.tally.south, twice: tv.twice, lost: tv.lost, kinds: tv.last};
  };
  await page.evaluate(s => { TV.speed = s; setInterval(loadShips, 120000 / s); setInterval(loadLive, 300000 / s); setInterval(loadRoads, 180000 / s); loadLive(); loadShips(); }, +speed);
  await page.waitForTimeout(1500); await page.keyboard.press('t');
  const began = await page.evaluate(() => Date.now()), rows = [], kinds = {};
  const row = (at, r) => { rows.push(r); console.log(`${at.padEnd(8)} ${String(r.shots).padStart(5)} shots  ${r.heap.toFixed(1).padStart(6)} MB  ${String(r.nodes).padStart(5)} elements  ${String(r.listeners).padStart(4)} listeners  remembers ${String(r.seen).padStart(2)}  north ${r.north} south ${r.south}  twice in 15 min: ${r.twice}${r.lost ? '  (holding)' : ''}`); };
  console.log(`TV view on a clock ${speed} times as fast, from ${start}, for ${hours} hours\n`);
  const marks = [10 / 60, ...Array.from({length: +hours}, (_, i) => i + 1)];
  for (const h of marks) {
    for (;;) { const t = await page.evaluate(() => Date.now()); if (t - began >= h * 36e5) break; await page.waitForTimeout(500); const k = await page.evaluate(() => TV.shots().at(-1)); if (k) kinds[k.at] = k.kind; }
    row(h < 1 ? '10 min' : h + ' h', await measure());
  }
  const count = {}; for (const k of Object.values(kinds)) count[k] = (count[k] || 0) + 1;
  const first = rows[1], end = rows.at(-1);
  console.log(`\nshots seen by kind (a sample, two a second): ${Object.entries(count).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', ')}`);
  console.log(`memory after ${hours} h: ${end.heap.toFixed(1)} MB, after 1 h: ${first.heap.toFixed(1)} MB, difference ${(end.heap - first.heap >= 0 ? '+' : '') + (end.heap - first.heap).toFixed(1)} MB; elements ${first.nodes} -> ${end.nodes}; listeners ${first.listeners} -> ${end.listeners}`);
  const errors = log.errors.filter(e => !/ERR_FAILED|401|403/.test(e)); if (errors.length) console.log('page errors: ' + [...new Set(errors)].slice(0, 8).join(' | '));
  await browser.close();
  process.exit(end.heap > first.heap * 1.15 + 2 || end.nodes > first.nodes + 20 || end.listeners > first.listeners + 20 ? 1 : 0);       // grown: more than 15 % and 2 MB, or elements or listeners left behind
})();
