/* Snow on Troodos (task M13): the ground is whitened where NASA's daily snow picture of the last clear day has snow.
   The picture is the layer VIIRS_NOAA20_NDSI_Snow_Cover of NASA GIBS (the VIIRS instrument on the satellite NOAA-20, one picture a day at about 375 m a pixel, served
   up to zoom 8, no key). One tile of zoom 8 holds the whole of Troodos, about 500 m a pixel here. It is a small PNG whose colours are a table: entry 1 to 100 is the
   snow index of a pixel in percent, entry 0 is land that was seen without snow, and other entries are cloud, sea, lakes, night or nothing. All but snow are fully
   transparent, and a browser's canvas forgets the colour of a transparent pixel: so the page reads the file itself (`picture` below) and tells cloud from bare ground.
   - The last clear day: the newest of the last eight days on which at least four fifths of the land in the box round the high Troodos (BOX) were seen. The page
     asks for today's tile, then yesterday's, and so on until a day is clear: one to eight small requests when the layer is switched on, then at most once an hour
     (a day before yesterday is not asked twice), never while the tab is hidden. The satellite passes about midday, so today's picture is empty in the morning.
   - Snow: a pixel inside the box with an index of 20 or more. Lower values are mostly edges of cloud and pale ground. That limit is ours, not NASA's.
     Outside the box nothing is whitened, whatever the picture has there: on a clear day it has a few such pixels on chalk and salt.
   - The row names the day and says roughly how much ground is white. Under cloud the snow of today is unknown: the row then names an older day, and says so.
   For a test or the console: LAYERS.snow.seen() gives the day that is shown and what was found. */
worded(() => {
  const AT = d => `https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_NOAA20_NDSI_Snow_Cover/default/${d}/GoogleMapsCompatible_Level8/8/101/151.png`, Z = 8, TX = 151, TY = 101;
  const BOX = [32.70, 34.85, 33.10, 35.02], DAYS = 8, CLEAR = .8, SNOW = 20, HOUR = 36e5;      // west, south, east, north; SNOW: the least snow index that is drawn
  const L = LAYERS.snow = {name: txt('layer.snow'), on: false, ids: ['snow'], colour: '#f4f8ff', items: [], count: '',
    thanks: a => [txt('fact.snow') + ': ', a('https://earthdata.nasa.gov/gibs', 'NASA GIBS'), ', ' + txt('snow.viirs')], start() { turn(); },
    get note() {
      const about = found && (found.km2 < 1 ? txt('snow.under') : txt('word.about', {x: Math.round(found.km2)}));
      return state.cannot ? txt('snow.cannot') : !state.asked ? this.on ? txt('row.loading') : txt('snow.idle')
        : found ? `${dayOf(found.day)}: ${found.snow ? txt('snow.on', {about}) : txt('snow.none')}${state.missed ? '; ' + txt('snow.missed', {n: state.missed}) : state.since ? '; ' + txt('snow.since') : ''}`
        : state.missed === DAYS ? undefined : `${txt('snow.cloud', {n: DAYS})}${state.missed ? '; ' + txt('snow.missed.all', {n: state.missed}) : ''}: ${txt('snow.unknown')}`;
    }};
  const lonOf = x => (TX + x / 256) / 2 ** Z * 360 - 180, latOf = y => Math.atan(Math.sinh(Math.PI * (1 - 2 * (TY + y / 256) / 2 ** Z))) * 180 / Math.PI;
  const xOf = lon => ((lon + 180) / 360 * 2 ** Z - TX) * 256, yOf = lat => ((1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * 2 ** Z - TY) * 256;
  const X0 = Math.floor(xOf(BOX[0])), X1 = Math.ceil(xOf(BOX[2])), Y0 = Math.floor(yOf(BOX[3])), Y1 = Math.ceil(yOf(BOX[1]));      // the box in pixels of the tile
  const CORNERS = [[lonOf(X0), latOf(Y0)], [lonOf(X1), latOf(Y0)], [lonOf(X1), latOf(Y1)], [lonOf(X0), latOf(Y1)]];
  const PIXEL = (40075016.686 / 2 ** Z / 256 * Math.cos(34.93 * Math.PI / 180) / 1000) ** 2;      // square kilometres of ground in one pixel
  const BLANK = el('canvas', {width: 1, height: 1}).toDataURL();
  const kept = new Map();                          // a day before yesterday -> what its picture had. It does not change any more
  let found = null, state = {};

  /* A PNG with a colour table, read by hand: the size, the table with its transparency, and the number of the table entry of every pixel. */
  const picture = async buffer => {
    const b = new Uint8Array(buffer), view = new DataView(buffer), parts = []; let head, table, clear;
    for (let p = 8; p + 12 <= b.length;) { const n = view.getUint32(p), type = String.fromCharCode(...b.subarray(p + 4, p + 8)), body = b.subarray(p + 8, p + 8 + n);
      if (type === 'IHDR') head = body; else if (type === 'PLTE') table = body; else if (type === 'tRNS') clear = body; else if (type === 'IDAT') parts.push(body); p += 12 + n; }
    if (!head || !table || head[8] !== 8 || head[9] !== 3 || head[12]) throw Error('not a picture with a colour table');
    const w = new DataView(head.buffer, head.byteOffset).getUint32(0), h = new DataView(head.buffer, head.byteOffset).getUint32(4);
    const raw = new Uint8Array(await new Response(new Blob(parts).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()), out = new Uint8Array(w * h);
    if (raw.length < h * (w + 1)) throw Error('a picture that ends too early');
    for (let y = 0; y < h; y++) { const f = raw[y * (w + 1)];             // each row says how it was written: as it is, or as the difference to its neighbours
      for (let x = 0; x < w; x++) { const v = raw[y * (w + 1) + 1 + x], a = x ? out[y * w + x - 1] : 0, u = y ? out[(y - 1) * w + x] : 0, c = x && y ? out[(y - 1) * w + x - 1] : 0;
        let p = 0; if (f === 1) p = a; else if (f === 2) p = u; else if (f === 3) p = (a + u) >> 1; else if (f === 4) { const q = a + u - c, pa = Math.abs(q - a), pb = Math.abs(q - u), pc = Math.abs(q - c); p = pa <= pb && pa <= pc ? a : pb <= pc ? u : c; }
        out[y * w + x] = v + p; } }
    return {w, h, out, colour: i => [table[i * 3], table[i * 3 + 1], table[i * 3 + 2], clear && i < clear.length ? clear[i] : 255]};
  };
  const see = async day => {                       // what the picture of a day has inside the box
    const r = await fetch(AT(day), {signal: AbortSignal.timeout(20000)});
    if (!r.ok) throw Error(r.status);
    const p = await picture(await r.arrayBuffer());
    if (p.w !== 256 || p.h !== 256 || String(p.colour(0)) !== '0,255,0,0' || p.colour(1)[3] !== 255 || p.colour(100)[3] !== 255) throw Error('a picture of another kind');
    const kind = Array.from({length: 256}, (_, i) => { const c = p.colour(i), rgb = c.slice(0, 3).join(); return i === 0 ? 'bare' : i <= 100 ? 'snow' : c[3] ? 'other' : rgb === '35,35,117' || rgb === '0,0,255' ? 'water' : 'unseen'; });
    const w = X1 - X0, h = Y1 - Y0, canvas = el('canvas', {width: w, height: h}), g = canvas.getContext('2d', {willReadFrequently: true}), image = g.createImageData(w, h);      // kept in memory, not with the graphics chip: reading it back there waits for the map's picture, seconds on a slow computer
    let land = 0, seen = 0, snow = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = p.out[(Y0 + y) * 256 + X0 + x], k = kind[i];
      if (k === 'water') continue;
      land++; if (k === 'bare' || k === 'snow') seen++;
      if (k === 'snow' && i >= SNOW) { snow++; image.data.set([255, 255, 255, Math.round(150 + 105 * Math.min(1, (i - SNOW) / 40))], (y * w + x) * 4); }
    }
    g.putImageData(image, 0, 0);
    return {day, land, seen, snow, km2: snow * PIXEL, image: snow ? canvas.toDataURL() : BLANK};
  };
  const ask = async resume => {
    if (typeof DecompressionStream !== 'function') { state = {cannot: true}; return draw(); }
    const today = Date.parse(new Date(Date.now()).toLocaleDateString('en-CA', {timeZone: 'Asia/Nicosia'}));
    const iso = n => new Date(today - n * 864e5).toISOString().slice(0, 10), tried = []; let missed = 0, clear = null;
    for (let n = 0; n < DAYS && !clear; n++) {
      const day = iso(n); let p = kept.get(day);
      if (!p) try { if (!await resume()) return; p = await see(day); if (n > 1) kept.set(day, p); } catch { p = null; missed++; }
      tried.push(p ? {day, seen: p.land ? p.seen / p.land : 0} : {day, seen: null});
      if (p && p.land && p.seen / p.land >= CLEAR) clear = p;
    }
    for (const day of kept.keys()) if (day < iso(DAYS)) kept.delete(day);
    state = {asked: Date.now(), tried, missed, since: tried.length - 1}; found = clear;
    draw();
  };
  const turn = again(L, HOUR, ask);
  const draw = () => {
    L.lost = !found && state.missed === DAYS;
    if (ready) map.getSource('snow')?.updateImage({url: found?.image || BLANK, coordinates: CORNERS});
    rows();
  };
  L.seen = () => ({...state, day: found?.day ?? null, snow: found?.snow ?? null, km2: found?.km2 ?? null, drawn: !!found && found.image !== BLANK});
  EXTRAS.push(add => {
    map.getSource('snow') || map.addSource('snow', {type: 'image', url: found?.image || BLANK, coordinates: CORNERS});
    add({id: 'snow', slot: 'bottom', type: 'raster', source: 'snow', paint: {'raster-opacity': .95, 'raster-fade-duration': 0, 'raster-resampling': 'linear', 'raster-emissive-strength': .15}});
  });
  rows();
});
