// A picture of the real map, to look at. It needs the owner's public Mapbox token in $WORK/mapbox-token; without that file, use the stand-in.
//   node tests/cyprus-3d/look.js out.png 15.5/35.3385/33.3195/168/72 [satellite] [phone] [script.js]
// The view is zoom/latitude/longitude/bearing/pitch, as in the page's address. `script.js` holds JavaScript to run in the page before the picture.
const fs = require('fs'), path = require('path'), {open} = require('./page.js');
const [out, view, ...more] = process.argv.slice(2), file = path.join(process.env.WORK || '', 'mapbox-token'), script = more.find(x => x.endsWith('.js'));
if (!out || !/^[\d.]+(\/-?[\d.]+){2,4}$/.test(view || '')) { console.error('usage: look.js out.png zoom/lat/lon/bearing/pitch [satellite] [phone] [script.js]'); process.exit(2); }
if (!process.env.WORK || !fs.existsSync(file)) { console.error('No token here: the owner has not left one in $WORK/mapbox-token. Say in your report that you could not look at the real map.'); process.exit(3); }
(async () => {
  const {browser, page, log} = await open({real: fs.readFileSync(file, 'utf8').trim(), size: more.includes('phone') ? {width: 390, height: 844} : {width: 1280, height: 800}, touch: more.includes('phone'), url: 'http://page.test/cyprus-3d.html#' + view});
  if (!await page.evaluate(() => ready)) { console.error('No map: Mapbox could not be reached, or it refused the token.\n' + log.errors.join('\n')); await browser.close(); process.exit(1); }
  if (more.includes('satellite')) { await page.evaluate(() => look('satellite')); await page.waitForFunction(() => ready && map.getLayer('aircraft'), null, {timeout: 60000}); }
  if (script) await page.evaluate(fs.readFileSync(script, 'utf8'));
  await page.waitForFunction(() => map.areTilesLoaded() && !map.isMoving(), null, {timeout: 120000}).catch(() => log.errors.push('not everything had loaded'));
  await page.waitForTimeout(2000); await page.screenshot({path: out}); await browser.close();
  console.log(out + (log.errors.length ? '\nerrors: ' + log.errors.join('\n        ') : ''));
})();
