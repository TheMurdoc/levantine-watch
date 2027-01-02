// The TV view (3d/tv.js) on the real map, to look at.
//   node tests/cyprus-3d/tv-look.js folder [seconds=120] [calm] [phone]
// It opens the page's own address with ?tv and the files of this folder, as look.js does, lets it run, and takes a picture every 12 seconds. It prints every shot, how
// it came (a flight or a fade) and how long the picture was dark before it.
// The pictures go to `folder`. Keep them out of the repository: no picture of Mapbox's map may be in a file of ours.
const fs = require('fs'), path = require('path'), {openReal} = require('./page.js');
const [folder, seconds = 120, ...more] = process.argv.slice(2);
if (!folder) { console.error('usage: tv-look.js folder [seconds] [calm] [phone]'); process.exit(2); }
(async () => {
  fs.mkdirSync(folder, {recursive: true});
  const phone = more.includes('phone'), {browser, page, log} = await openReal({size: phone ? {width: 390, height: 844} : {width: 1280, height: 720}, touch: phone, calm: more.includes('calm'), view: '?tv'});
  await page.evaluate(() => { if (LAYERS.cars) LAYERS.cars.still = true;       // the cars keep the map drawing, and this browser needs a second for each picture
    window.dim = []; let was = false, from = 0; setInterval(() => { const n = TV.now(); if (!n) return; if (n.dark && !was) from = performance.now(); if (!n.dark && was) dim.push(Math.round(performance.now() - from)); was = n.dark; }, 50); });
  const until = Date.now() + seconds * 1000; let n = 0;
  while (Date.now() < until) {
    await page.waitForTimeout(12000);
    const now = await page.evaluate(() => TV.now()); if (!now) break;
    const file = path.join(folder, `tv-${String(++n).padStart(2, '0')}-${now.kind || 'dark'}.png`); await page.screenshot({path: file, timeout: 240000}).catch(e => console.log('no picture: ' + e.message.split('\n')[0]));
    console.log(`${file}  ${now.line}${now.lost ? '  (holding)' : ''}`);
  }
  const end = await page.evaluate(() => ({shots: TV.shots().map(s => `${s.kind} by ${s.how}${s.north == null ? '' : s.north ? ', north' : ', south'}: ${s.key}`), dim, credit: document.querySelector('#credit').innerText, map: document.querySelector('#map .mapboxgl-ctrl-attrib').innerText.replace(/\s+/g, ' ').slice(0, 160),
    mark: document.querySelector('#map .mapboxgl-ctrl-logo')?.getClientRects().length > 0}));
  console.log('\nshots:\n  ' + end.shots.join('\n  ') + `\ndark before a shot, in ms: ${end.dim.join(', ')}\nour credits: ${end.credit}\nthe map's credits: ${end.map}\nMapbox's mark in sight: ${end.mark}`);
  if (log.errors.length) console.log('errors: ' + [...new Set(log.errors)].slice(0, 10).join('\n        '));
  await browser.close();
})();
