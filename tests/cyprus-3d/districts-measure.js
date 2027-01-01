// Task M17: what the small houses cost on the real map, and a picture of each place to look at.
//   node tests/cyprus-3d/districts-measure.js [folder for the pictures] [part of a place's name] [night]
// Like look.js: the page's own address with the files of this folder. For each place it waits until the houses stand, then counts the triangles that go to the graphics
// chip for them: Mapbox's layer `houses` (walls, roofs, doors; windows are painted on the walls and cost none), the plain layer `blocks` under it, the heaters of
// 3d/life.js, and the small boxes of 3d/districts.js (balconies, bay windows, yard walls: the layer `districts`). It also says how long the page worked on the houses (HOUSES.last) and how long a picture took while the map
// turned. The test browser draws WITHOUT a graphics chip: its time for a picture says how much more work there is, not how fast a laptop is.
// The pictures are for the eye only: no picture of Mapbox's map may be kept in the repository (AGENTS.md), so give a folder outside it.
const {openReal} = require('./page.js');
const PLACES = {nicosia: '16.6/35.1742/33.3628/-8/62', limassol: '16.3/34.6838/33.0452/24/64', kakopetria: '16.6/34.9872/32.9040/0/62', kyrenia: '16.3/35.3395/33.3185/168/66'};
exports.PLACES = PLACES;
if (require.main === module) (async () => {
  const [folder, only = '', when = 'day'] = process.argv.slice(2), sums = {};
  const {browser, page, log} = await openReal({size: {width: 1280, height: 800}, view: '#' + Object.values(PLACES)[0]});
  await page.evaluate(w => { light(w); if (LAYERS.cars) LAYERS.cars.still = true; if (LAYERS.life) LAYERS.life.still = true; if (LAYERS.turbines) LAYERS.turbines.still = true; }, when);
  for (const [name, view] of Object.entries(PLACES).filter(([n]) => n.includes(only))) {
    const v = view.split('/').map(Number), jump = () => page.evaluate(v => map.jumpTo({center: [v[2], v[1]], zoom: v[0], bearing: v[3], pitch: v[4]}), v);
    const rest = () => page.waitForFunction(() => map.areTilesLoaded() && !map.isMoving() && !HOUSES.busy && map.isSourceLoaded('houses'), null, {timeout: 180000}).catch(() => log.errors.push(name + ': not everything had loaded'));
    await jump(); await rest(); await page.waitForTimeout(1500); await jump(); await rest(); await page.waitForTimeout(4000); await rest();       // twice: see looks.js
    const counted = () => page.evaluate(() => {
      const count = (source, layer, parts) => { let n = 0, tiles = 0;
        for (const cache of map.style.getOwnSourceCaches(source)) for (const tile of cache._tiles.values?.() || Object.values(cache._tiles)) { const b = tile.buckets?.[layer]; if (!b) continue; tiles++;
          for (const p of parts(b)) for (const s of p?.segmentsBucket?.get?.() || p?.segments?.get?.() || []) n += s.primitiveLength; }
        return n; };
      const style = {...LAYERS.districts?.counts?.()};
      return {houses: count('houses', 'houses', b => [b.buildingWithFacade, b.buildingWithoutFacade]), blocks: count('streets', 'blocks', b => [b]), extras: count('districts', 'districts', b => [b.buildingWithFacade, b.buildingWithoutFacade]), boxes: LAYERS.districts?.boxes ?? 0,
        heaters: Math.round(LAYERS.life?.triangles?.() ?? 0), last: HOUSES.last, style};
    });
    // The same view twice, with the same tiles of Mapbox's: first as it is, then with the row "Houses by district" off, which is the page as it was before task M17
    // (a test holds it to that), then on again for the picture
    const toggle = async on => { await page.evaluate(on => { LAYERS.districts.on = on; show(); }, on); await page.waitForTimeout(1200); await rest(); await page.waitForTimeout(3500); await rest(); };
    const n = await counted(); await toggle(false); const old = await counted(); await toggle(true); const again = await counted(); await toggle(false); const oldAgain = await counted(); await toggle(true);
    const turn = await page.evaluate(async () => { const times = []; for (let i = 0; i < 10; i++) { const t = performance.now(); map.setBearing(map.getBearing() + 2); await new Promise(r => map.once('render', r)); await new Promise(r => requestAnimationFrame(r)); times.push(performance.now() - t); }
      times.splice(0, 2); times.sort((a, b) => a - b); map.setBearing(map.getBearing() - 20); return Math.round(times[times.length >> 1]); });
    const sum = x => x.houses + x.blocks + x.extras + x.heaters, time = x => x.last ? `${Math.round(x.last.all)} ms in ${x.last.pieces} pieces, longest ${Math.round(x.last.longest)} ms, ${x.last.features} features` : 'not said';
    sums.all = (sums.all || 0) + sum(n); sums.old = (sums.old || 0) + sum(old); sums.n = (sums.n || 0) + 1;
    console.log(`${name.padEnd(10)} ${view}, ${Object.values(n.style).reduce((a, b) => a + b, 0)} houses`);
    console.log(`  before: houses ${old.houses}, blocks ${old.blocks}, heaters ${old.heaters}: ${sum(old)} triangles. Building: ${time(old)}; once more ${time(oldAgain)}`);
    console.log(`  after:  houses ${n.houses}, blocks ${n.blocks}, boxes ${n.extras} (${n.boxes} of them), heaters ${n.heaters}: ${sum(n)} triangles, ${((sum(n) / sum(old) - 1) * 100).toFixed(1)} %. Building: ${time(n)}; once more ${time(again)}. A picture while turning: ${turn} ms (no graphics chip)`);
    console.log('  looks: ' + Object.entries(n.style).map(([k, x]) => `${k} ${x}`).join(', '));
    if (folder) { await rest(); await page.waitForTimeout(2500); await page.screenshot({path: `${folder}/${name}-${when}.png`, timeout: 240000}); }
  }
  if (sums.n > 1) console.log(`on average: before ${Math.round(sums.old / sums.n)} triangles, after ${Math.round(sums.all / sums.n)}`);
  await browser.close(); if (log.errors.length) console.log('errors: ' + [...new Set(log.errors)].slice(0, 8).join('\n        '));
})();
