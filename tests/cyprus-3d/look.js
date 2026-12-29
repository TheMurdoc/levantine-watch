// A picture of the real map, to look at.
//   node tests/cyprus-3d/look.js out.png 15.5/35.3385/33.3195/168/72 [satellite] [phone] [script.js]
// The view is zoom/latitude/longitude/bearing/pitch, as in the page's address. `script.js` holds JavaScript to run in the page before the picture.
// Mapbox draws the map only at the page's own address, because the owner's token is limited to it. So the test browser opens that address, takes our files from this
// folder instead of the published ones, and everything else (data, Mapbox) from where the site gets it. Nothing runs on localhost. The token is the one that every visitor
// gets with the published page. It stays in this browser, which is thrown away: do not print it, and do not write it into a file.
const fs = require('fs'), {open, SITE} = require('./page.js');
const [out, view, ...more] = process.argv.slice(2), script = more.find(x => x.endsWith('.js'));
if (!out || !/^[\d.]+(\/-?[\d.]+){2,4}$/.test(view || '')) { console.error('usage: look.js out.png zoom/lat/lon/bearing/pitch [satellite] [phone] [script.js]'); process.exit(2); }
(async () => {
  let token;
  for (const name of ['cyprus3d', 'cyprus-3d.html']) token ??= await fetch(SITE + name, {signal: AbortSignal.timeout(30000)}).then(r => r.ok ? r.text() : '').then(t => t.match(/^const MAPBOX_TOKEN = '(pk\.[\w.-]+)';/m)?.[1]).catch(() => undefined);
  if (!token) { console.error(`No map: ${SITE}cyprus3d did not come, or it holds no token. Say in your report that you could not look at the real map.`); process.exit(3); }
  const {browser, page, log} = await open({real: token, size: more.includes('phone') ? {width: 390, height: 844} : {width: 1280, height: 800}, touch: more.includes('phone'), url: SITE + 'cyprus3d#' + view});
  if (!await page.evaluate(() => ready)) { console.error('No map: Mapbox could not be reached, or it refused the token.\n' + log.errors.join('\n')); await browser.close(); process.exit(1); }
  if (more.includes('satellite')) { await page.evaluate(() => look('satellite')); await page.waitForFunction(() => ready && map.getLayer('aircraft'), null, {timeout: 60000}); }
  if (script) await page.evaluate(fs.readFileSync(script, 'utf8'));
  await page.waitForFunction(() => map.areTilesLoaded() && !map.isMoving(), null, {timeout: 120000}).catch(() => log.errors.push('not everything had loaded'));
  await page.waitForTimeout(2000); await page.screenshot({path: out}); await browser.close();
  console.log(out + (log.errors.length ? '\nerrors: ' + log.errors.join('\n        ') : ''));
})();
