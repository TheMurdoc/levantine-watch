// Opens the 3D page in a test browser with made-up data (sample.js) and a stand-in for Mapbox: right behaviour, but an empty map.
// Nothing reaches the internet, unless `real` holds a Mapbox token: then it is the real map with the real data, and only our own files come from this folder (look.js).
const fs = require('fs'), path = require('path'), {chromium} = require('playwright'), sample = require('./sample.js');
const ROOT = path.resolve(__dirname, '../..'), LIBRARY = path.dirname(require.resolve('mapbox-gl'));
const HERE = 'http://page.test/', SITE = 'https://themurdoc.github.io/levantine-watch/';
exports.SITE = SITE;                  // the page is SITE + 'cyprus3d'
// Use the published address with this checkout's files. Never print a credential or save it to disk.
exports.openReal = async ({view = '', ...options}) => {
  let token;
  for (const name of ['cyprus3d', 'cyprus-3d.html']) token ??= await fetch(SITE + name, {signal: AbortSignal.timeout(30000)}).then(r => r.ok ? r.text() : '').then(t => t.match(/^const MAPBOX_TOKEN = '(pk\.[\w.-]+)';/m)?.[1]).catch(() => undefined);
  if (!token) throw Error('No map: the published page or its public map configuration was unavailable.');
  const result = await exports.open({...options, real: token, url: SITE + 'cyprus3d' + view});
  if (!await result.page.evaluate(() => ready)) { await result.browser.close(); throw Error('No map: Mapbox could not be reached or refused the request.'); }
  return result;
};
const KIND = {'.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary'};
const open = {'access-control-allow-origin': '*'};
const tiles = u => ({tilejson: '2.2.0', name: 'stand-in', minzoom: 0, maxzoom: 14, bounds: [-180, -85, 180, 85], vector_layers: ['building', 'traffic'].map(id => ({id, fields: {}})),
  tiles: ['https://api.mapbox.com/v4/' + u.match(/v4\/([\w.-]+)\.json/)[1] + '/{z}/{x}/{y}.' + (u.includes('terrain') ? 'webp' : 'vector.pbf')]});

const DAILY = {radar: /^https:\/\/api\.rainviewer\.com\/public\/weather-maps\.json/, 'radar-tile': /^https:\/\/tilecache\.rainviewer\.com\//, snow: /^https:\/\/gibs\.earthdata\.nasa\.gov\/wmts\//, quakes: /^https:\/\/www\.seismicportal\.eu\/fdsnws\//,
  bikes: /^https:\/\/gbfs\.nextbike\.net\//};
/* o: size, ratio (device pixels for one CSS pixel), touch, calm (reduced motion), url, edit (changes the page's text), token (null = none saved), badToken, noLive, noShips, noRoads, noMeteo, wait, real, quality ('automatic': the page may leave things out when it is slow),
   before (JavaScript that runs before the page's own, once), watch (gets the page before it loads),
   engine (true: the part of the map library that builds the houses is fetched from Mapbox, as the library itself is on the real page. It is no map data. The tests never ask for it),
   files: {'data/x.json': object or text, '3d/models/x.glb': Buffer} served as if they were on the site,
   daily: (kind, address) => answer for the daily layers of 3d/radar.js, snow.js, quakes.js and bikes.js; kind is 'radar' (the list of pictures), 'radar-tile', 'snow' (the tile of a day), 'quakes' or 'bikes'. An object is
     sent as JSON, a Buffer as a PNG, a number as that status without a body (204, 500); nothing means that the request fails,
   forecast: (kind, question) => answer for Open-Meteo's hourly values, kind is 'weather', 'sea' or 'air'; nothing means that the request fails */
exports.open = async (o = {}) => {
  const browser = await chromium.launch({args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
  const context = await browser.newContext({viewport: o.size || {width: 1280, height: 800}, deviceScaleFactor: o.ratio || 1, hasTouch: !!o.touch, reducedMotion: o.calm ? 'reduce' : 'no-preference'});
  const page = await context.newPage(), log = {errors: [], asked: []};
  const plain = t => String(t).replace(/(access_token=|\bpk\.)[\w.-]+/g, '$1…');       // an address that failed carries the map's token: it is never printed or kept
  page.on('pageerror', e => log.errors.push(plain(process.env.STACK ? e.stack : e.message)));      // STACK=1 in the environment: where in the page the error came from
  page.on('console', m => (m.type() === 'error' || m.text().startsWith('Map:')) && log.errors.push(plain(m.text())));
  await context.route('**/*', r => {
    const u = r.request().url(), json = (x, status = 200) => r.fulfill({status, contentType: 'application/json', headers: open, body: typeof x === 'string' ? x : JSON.stringify(x)});
    log.asked.push(u.split('?')[0]);
    const base = [HERE, SITE].find(b => u.startsWith(b));
    if (base) {
      const name = decodeURIComponent(u.slice(base.length).split(/[?#]/)[0]).replace(/^cyprus3d$/, 'cyprus-3d.html'), file = path.join(ROOT, name);      // as on the site
      if (o.real && name.startsWith('data/')) return r.continue();
      if (o.files?.[name]) { const f = typeof o.files[name] === 'function' ? o.files[name]() : o.files[name];      // a function makes the file anew for every request, with times that are right then           // a made-up file: an object or a text for a .json, anything else (a model, a script) as it is
        return Buffer.isBuffer(f) || typeof f === 'string' && !name.endsWith('.json') ? r.fulfill({contentType: KIND[path.extname(name)] || 'application/octet-stream', headers: open, body: f}) : json(f); }
      if (name === 'data/live.json') return o.noLive ? r.abort() : json(sample.live);
      if (name.startsWith('data/')) return r.abort();      // what the collector makes is not in the repository: a test brings its own in `files`, whatever lies in data/ here
      if (!file.startsWith(ROOT + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return r.fulfill({status: 404, headers: open, body: 'not found'});
      const body = fs.readFileSync(file);
      return r.fulfill({contentType: KIND[path.extname(file)] || 'application/octet-stream', headers: open, body: name === 'cyprus-3d.html' && o.edit ? o.edit(body.toString()) : body});
    }
    if (o.real) return r.continue();
    // the daily layers of task M13, each from its own address. A test answers them with `daily`; without it they fail, as when the source is down.
    // They stand before the map's own tiles: the snow picture has an address like a tile's
    const kind = Object.entries(DAILY).find(([, address]) => address.test(u))?.[0];
    if (kind) { const a = o.daily?.(kind, u);
      return a == null ? r.abort() : typeof a === 'number' ? r.fulfill({status: a, headers: open, body: ''}) : Buffer.isBuffer(a) ? r.fulfill({contentType: 'image/png', headers: open, body: a}) : json(a); }
    if (o.engine && /\/mapbox-gl-js\/building-gen\/[\w.]+\.wasm$/.test(u.split('?')[0])) return r.continue();      // the engine that builds the houses, a part of the map library: only for a picture (districts-pictures.js)
    if (u.includes('/mapbox-gl-js/')) {           // the parts that are not in the npm package, such as the engine that builds the houses, are missing here
      const file = path.join(LIBRARY, path.basename(new URL(u).pathname));
      return fs.existsSync(file) ? r.fulfill({contentType: u.endsWith('.css') ? 'text/css' : 'text/javascript', headers: open, body: fs.readFileSync(file)}) : r.fulfill({status: 404, headers: open, body: ''});
    }
    if (u.includes('/styles/v1/')) return o.badToken ? json({message: 'Not Authorized - Invalid Token'}, 401) : json(sample.style);
    if (/\/v4\/mapbox\.mapbox-[\w-]+\.json/.test(u)) return json(tiles(u));
    if (/\/\d+\/\d+\/\d+(@2x)?\.(webp|png|pngraw)/.test(u)) return r.fulfill({contentType: 'image/png', headers: open, body: fs.readFileSync(path.join(__dirname, 'ground.png'))});
    if (/\.pbf/.test(u)) return r.fulfill({status: 204, headers: open});
    if (u.includes('mapbox.com')) return json({});
    if (u.startsWith('https://api.cyprusbus.info/')) return json({buses: []});      // no bus reports: a test that needs some answers this address itself
    if (u.includes('ais.openwaters.io')) return o.noShips ? r.abort() : json(sample.ships);
    const nap = Object.keys(sample.nap).find(k => u.includes('fixcyprus.cy/gnosis/open/api/nap/datasets/' + k));
    if (nap) return o.noRoads ? r.abort() : r.fulfill({contentType: 'application/xml', headers: open, body: sample.nap[nap]});
    // the forecast of 3d/forecast.js: hourly values from three addresses of Open-Meteo. A test answers them with `forecast`; without it they fail, as when Open-Meteo is down
    const hourly = /^https:\/\/(api|marine-api|air-quality-api)\.open-meteo\.com\//.exec(u), asked = new URL(u).searchParams;
    if (hourly && asked.get('hourly')) { const answer = o.forecast?.({api: 'weather', 'marine-api': 'sea', 'air-quality-api': 'air'}[hourly[1]], asked); return answer ? json(answer) : r.abort(); }
    if (u.includes('api.open-meteo.com')) return o.noMeteo ? r.abort() : json(sample.meteo(new URL(u).searchParams));
    return r.abort();
  });
  const token = o.real || (o.token === undefined ? 'pk.test.test' : o.token);
  if (o.before) await context.addInitScript(`try { if (!sessionStorage.getItem('before')) { sessionStorage.setItem('before', '1'); ${o.before} } } catch {}`);
  o.watch?.(page);
  if (token) await context.addInitScript(t => { try { if (!sessionStorage.getItem('once')) { localStorage.setItem('mapbox-token', t); sessionStorage.setItem('once', '1'); } } catch {} }, token);
  await page.goto(o.url || HERE + 'cyprus-3d.html', {waitUntil: 'load'});
  if (token && !o.badToken) await page.waitForFunction(() => !window.mapboxgl || document.querySelector('#ask').open || (map && ready && map.getLayer('aircraft') && map.isStyleLoaded()), null, {timeout: o.real ? 120000 : 30000})
    .catch(e => log.errors.push('the map was never ready: ' + e.message.split('\n')[0]));
  await page.waitForTimeout(o.wait || 1500);
  // The test browser draws without a graphics chip, so how long a picture takes says nothing here. Unless a test asks for `quality: 'automatic'`, everything stays drawn.
  if (o.quality !== 'automatic') await page.evaluate(() => { SPEED.hold(0); }).catch(() => {});
  return {browser, page, log};
};
