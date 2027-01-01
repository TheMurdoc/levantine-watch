// Task M17: how long the page works on the houses of a real place, with the row "Houses by district" on and off (off is the page as it was before the task).
//   node tests/cyprus-3d/districts-time.js [part of a place's name]
// Like look.js: the page's own address with the files of this folder. In one and the same view, with the same tiles, the work of `housesWork()` is done eight times each way,
// in turns, with everything that the page does for it: the look of each house, the text for Mapbox, the boxes round the houses. Nothing is handed to the map. The number is
// the one in the middle; the time is our own code's on this computer's processor, which a graphics chip does not change.
const {openReal} = require('./page.js'), {PLACES} = require('./districts-measure.js');
(async () => {
  const only = process.argv[2] || '', {browser, page, log} = await openReal({size: {width: 1280, height: 800}, view: '#' + Object.values(PLACES)[0]});
  await page.evaluate(() => { if (LAYERS.cars) LAYERS.cars.still = true; if (LAYERS.life) LAYERS.life.still = true; if (LAYERS.turbines) LAYERS.turbines.still = true; });
  for (const [name, view] of Object.entries(PLACES).filter(([n]) => n.includes(only))) {
    const v = view.split('/').map(Number), jump = () => page.evaluate(v => map.jumpTo({center: [v[2], v[1]], zoom: v[0], bearing: v[3], pitch: v[4]}), v);
    const rest = () => page.waitForFunction(() => map.areTilesLoaded() && !map.isMoving() && !HOUSES.busy && map.isSourceLoaded('houses'), null, {timeout: 180000}).catch(() => log.errors.push(name + ': not everything had loaded'));
    await jump(); await rest(); await page.waitForTimeout(1500); await jump(); await rest(); await page.waitForTimeout(4000); await rest();
    const r = await page.evaluate(() => {
      const source = map.getSource('districts'), set = source.setData; source.setData = () => {};       // the boxes are made and turned into text, and not handed over
      const soon = housesSoon; clearTimeout(HOUSES.due);
      const run = () => { HOUSES.made = ''; let text = 0, count = 0; const a = performance.now(), work = housesWork(f => { text += JSON.stringify(f).length; count++; }); while (!work.next().done); return [performance.now() - a, count, text]; };
      const on = [], off = []; let sizes;
      for (let i = 0; i < 9; i++) { LAYERS.districts.on = true; clearTimeout(HOUSES.due); const a = run(); LAYERS.districts.on = false; clearTimeout(HOUSES.due); const b = run(); if (i) { on.push(a[0]); off.push(b[0]); } sizes = [a[1], a[2], b[1], b[2]]; }
      source.setData = set; LAYERS.districts.on = true;
      const mid = a => [...a].sort((x, y) => x - y)[a.length >> 1];
      return {on: mid(on), off: mid(off), all: [on.map(Math.round), off.map(Math.round)], sizes};
    });
    console.log(`${name.padEnd(10)} before ${Math.round(r.off)} ms (${r.sizes[2]} features, ${Math.round(r.sizes[3] / 1024)} kB of text), after ${Math.round(r.on)} ms (${r.sizes[0]} features, ${Math.round(r.sizes[1] / 1024)} kB): ${((r.on / r.off - 1) * 100).toFixed(0)} %. Eight times each, in ms: before ${r.all[1].join(', ')}; after ${r.all[0].join(', ')}`);
  }
  await browser.close(); if (log.errors.length) console.log('errors: ' + [...new Set(log.errors)].slice(0, 5).join('\n        '));
})();
