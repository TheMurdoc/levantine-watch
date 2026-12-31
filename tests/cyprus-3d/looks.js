// Many pictures of the real map in one go, to look at landmarks from two sides, by day and at night.
//   node tests/cyprus-3d/looks.js folder [day|night] id=zoom/lat/lon/bearing/pitch [id=...]
// Like look.js: the page's own address, our files from this folder. It waits until the model with that id stands, if there is one.
const {openReal} = require('./page.js');
const [folder, ...rest] = process.argv.slice(2), when = rest.find(x => /^(day|night|dawn|dusk)$/.test(x)) || 'day', views = rest.filter(x => x.includes('=')).map(x => x.split('='));
(async () => {
  const {browser, page, log} = await openReal({size: {width: 1000, height: 700}, view: '#' + views[0][1]});
  await page.evaluate(w => { light(w); if (LAYERS.cars) LAYERS.cars.still = true; }, when);
  for (const [name, view] of views) {
    const [zoom, lat, lon, bearing = 0, pitch = 60] = view.split('/').map(Number), id = name.replace(/_\w+$/, '');
    await page.evaluate(v => map.jumpTo({center: [v[2], v[1]], zoom: v[0], bearing: v[3], pitch: v[4]}), [zoom, lat, lon, bearing, pitch]);
    await page.waitForFunction(i => map.areTilesLoaded() && !map.isMoving() && (!LAYERS.models?.items?.some(m => m.id === i) || LAYERS.models.standing().includes(i)), id, {timeout: 90000}).catch(() => log.errors.push(name + ': the model did not stand, or not everything had loaded'));
    // On a mountain the first jump lands off the mark: the map holds the height of the ground of the last place until the new ground has come, and then keeps the camera
    // where it was. So jump once more, now that the ground is there
    await page.evaluate(v => map.jumpTo({center: [v[2], v[1]], zoom: v[0], bearing: v[3], pitch: v[4]}), [zoom, lat, lon, bearing, pitch]);
    await page.waitForFunction(() => map.areTilesLoaded() && !map.isMoving(), null, {timeout: 60000}).catch(() => {});
    await page.waitForTimeout(3500); await page.screenshot({path: `${folder}/${name}-${when}.png`, timeout: 240000}); console.log(name);
  }
  await browser.close(); if (log.errors.length) console.log('errors: ' + [...new Set(log.errors)].slice(0, 8).join('\n        '));
})();
