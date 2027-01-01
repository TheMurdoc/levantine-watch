// What the trees of 3d/nature.js cost in a picture of the real map: node tests/cyprus-3d/nature-measure.js [zoom/lat/lon/bearing/pitch ...]
// It opens the page's own address with the files of this folder (see look.js), turns the map by two degrees a picture, and takes the time from picture to picture:
// first with the row "Woods and orchards" on, then off, then on again. The test browser draws WITHOUT a graphics chip, so the numbers say how much more work there is,
// not how fast a laptop is. It also prints the time that our own layer needs in each picture to give its orders (`ours`), which is the same on any computer.
const {openReal} = require('./page.js');
const views = process.argv.slice(2).length ? process.argv.slice(2) : ['16.4/34.8895/32.8655/0/64', '15.2/34.905/32.872/0/64'];
(async () => {
  for (const view of views) {
    const {browser, page, log} = await openReal({view: '#' + view});
    await page.evaluate(() => { if (LAYERS.cars) LAYERS.cars.still = true; LAYERS.turbines.still = true; });
    await page.waitForFunction(() => map.areTilesLoaded() && !map.isMoving() && LAYERS.woods.count > 0, null, {timeout: 180000}).catch(() => log.errors.push('no trees came'));
    await page.waitForTimeout(3000);
    const turn = () => page.evaluate(async () => { const times = []; for (let i = 0; i < 14; i++) { const t = performance.now(); map.setBearing(map.getBearing() + 2); await new Promise(r => map.once('render', r)); await new Promise(r => requestAnimationFrame(r)); times.push(performance.now() - t); }
      times.splice(0, 2); times.sort((a, b) => a - b); return Math.round(times[times.length >> 1]); });
    const row = on => page.evaluate(on => { if (LAYERS.woods.on !== on) [...document.querySelectorAll('.layer')].find(b => b.textContent.startsWith('Woods and orchards')).click(); }, on);
    const drawn = () => page.evaluate(() => ({trees: LAYERS.woods.list().length, triangles: LAYERS.woods.triangles(), ours: +(LAYERS.woods.last?.ms ?? 0).toFixed(3), built: Math.round(LAYERS.woods.last?.built ?? 0), last: LAYERS.woods.last}));
    const on = await turn(), with_ = await drawn(); await row(false); await page.waitForTimeout(1500); const off = await turn(); await row(true);
    await page.waitForFunction(() => LAYERS.woods.count > 0, null, {timeout: 60000}).catch(() => {}); await page.waitForTimeout(1500); const again = await turn();
    console.log(`${view}: ${with_.trees} trees, ${with_.triangles} triangles. A picture with them ${on} ms, without ${off} ms, with them again ${again} ms (no graphics chip). Our layer's own work in a picture: ${with_.ours} ms. Finding the trees: ${with_.built} ms in pieces of 4 ms.`);
    console.log('  ' + JSON.stringify(with_.last) + (log.errors.length ? '\n  errors: ' + log.errors.join(' | ') : ''));
    await browser.close();
  }
})();
