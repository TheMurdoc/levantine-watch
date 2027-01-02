/* Earthquakes of the last 30 days round Cyprus (task M13), from the EMSC's open catalogue at seismicportal.eu (FDSN event service, no key).
   An earthquake is a ring on the ground: as wide as it was strong, paler with every day, gone after 30 days. Seen from the side, a thin line hangs from the middle of
   the ring down to a dot at the depth that was measured, to the scale of the map (the mountains are drawn higher than they are from afar; the depths are not stretched).
   Mapbox draws nothing under the ground, so the lines are drawn by the page on a sheet of its own above the map, at the places that the map's own camera gives.
   The card says who measured it: `auth` is the institute whose solution the EMSC lists.
   This is a record of what was measured, often revised later. It is no warning service and gives no advice: the row and every card say so.
   Asked when the layer is switched on, then at most once an hour, never while the tab is hidden. An empty answer has no body at all (HTTP 204).
   For a test or the console: LAYERS.quakes.stems() gives each line as it is drawn: {id, top: [x, y], bottom: [x, y]} in pixels. */
worded(() => {
  const DAYS = 30, HOUR = 36e5, COLOUR = '#ff9d5c';
  const ASK = 'https://www.seismicportal.eu/fdsnws/event/1/query?format=json&minlat=33.8&maxlat=36.2&minlon=31&maxlon=35.5&limit=500&start=';
  const WHO = {EMSC: 'European-Mediterranean Seismological Centre (EMSC)', GSD: 'Geological Survey Department, Cyprus (GSD)', KOERI: 'Kandilli Observatory and Earthquake Research Institute, Istanbul (KOERI)',
    AFAD: 'Disaster and Emergency Management Authority, Türkiye (AFAD)', NOA: 'National Observatory of Athens (NOA)', GII: 'Geophysical Institute of Israel (GII)', GFZ: 'GFZ Helmholtz Centre for Geosciences, Potsdam (GFZ)'};
  const KIND = Object.fromEntries(['ml', 'mw', 'mb', 'md', 'ms'].map(k => [k, txt('quake.kind.' + k)]));      // WHO above are the institutes' own names, and stay as they are
  const NOT = txt('quake.not');
  let on = false;
  const L = LAYERS.quakes = {name: txt('layer.quakes'), get on() { return on; }, set on(v) { on = !!v; sync(); }, ids: ['quakes', 'quakes-dot'], colour: COLOUR, items: [], asked: 0, failed: 0,
    thanks: a => [txt('layer.quakes') + ': ', a('https://www.seismicportal.eu/', 'EMSC-CSEM SeismicPortal')],
    get note() { return (this.asked ? txt('quake.note', {n: DAYS, ago: ago(this.asked)}) + (this.failed ? '; ' + txt('quake.note.failed', {ago: ago(this.failed)}) : '') : this.failed ? txt('quake.note.down') : txt('quake.note.idle', {n: DAYS})) + ' · ' + NOT; },
    start() { turn(); }};
  const number = x => typeof x === 'number' && Number.isFinite(x);
  const ask = async () => {
    try {
      const r = await fetch(ASK + new Date(Date.now() - DAYS * 864e5).toISOString().slice(0, 10), {cache: 'no-store', signal: AbortSignal.timeout(20000)});
      if (!r.ok) throw Error(r.status);
      const list = r.status === 204 ? [] : (await r.json()).features;       // nothing found: no body
      if (!Array.isArray(list)) throw Error('not a list');
      L.items = list.map(f => f?.properties).filter(p => p && number(p.lat) && number(p.lon) && number(p.mag) && Number.isFinite(wide(p.mag)) && near(p.lon, p.lat) && Date.parse(p.time) <= Date.now() && Date.parse(p.time) > Date.now() - DAYS * 864e5)
        .map(p => ({id: p.unid, lon: p.lon, lat: p.lat, at: Date.parse(p.time), mag: p.mag, kind: p.magtype, depth: number(p.depth) ? Math.abs(p.depth) : null, auth: p.auth, region: p.flynn_region, revised: Date.parse(p.lastupdate)}))
        .sort((a, b) => b.mag - a.mag);            // the strong ones first, so that a small ring lies on a large one and can be clicked
      Object.assign(L, {asked: Date.now(), failed: 0, lost: false});
    } catch { L.failed = Date.now(); L.lost = !L.asked; L.items = L.items.filter(q => q.at > L.failed - DAYS * 864e5); }
    if (ready) refresh('quakes'); else rows();
  };
  const turn = again(L, HOUR, ask);
  const wide = m => Math.max(3, 2.4 * 1.72 ** m);       // the ring's radius in pixels at zoom 11: 5 for magnitude 1.4, 22 for 4.1, 62 for 6
  const pale = t => Math.max(.25, 1 - .75 * (Date.now() - t) / (DAYS * 864e5));
  SOURCES.quakes = [() => { L.count = L.asked ? L.items.length : ''; return [collection(L.items.map((q, i) => feature('Point', [q.lon, q.lat], {i, r: wide(q.mag), pale: pale(q.at)})))]; }, 'quakes'];

  const days = t => { const d = (Date.now() - t) / 864e5; return d < 1 ? ago(t) : txt('day.ago', {n: Math.round(d)}); };
  CARDS.quakes = q => card(txt('quake.title', {mag: nf(q.mag, 1)}), `${txt('kind.quake')}${q.region ? ', ' + String(q.region).toLowerCase().replace(/(^|[\s-])\S/g, c => c.toUpperCase()) : ''}`, [
    [txt('fact.when'), `${utc(q.at)}, ${days(q.at)}`], [txt('fact.depth'), q.depth == null ? txt('quake.notgiven') : txt('quake.depth', {km: q.depth < 10 ? nf(q.depth, 1) : Math.round(q.depth)})], [txt('fact.magnitude'), `${nf(q.mag, 1)}${q.kind ? ` (${KIND[q.kind] || q.kind})` : ''}`],
    [txt('fact.measuredby'), WHO[q.auth] || q.auth || txt('quake.notnamed')], [txt('fact.place'), txt('coords', {lat: nf(q.lat, 2), lon: nf(q.lon, 2)})], [txt('fact.revised'), Number.isFinite(q.revised) ? utc(q.revised) : null], [txt('fact.collectedby'), 'EMSC-CSEM SeismicPortal, CC BY 4.0'], [txt('fact.asked'), L.asked ? ago(L.asked) : null]],
    txt('quake.text'));

  /* ---------- the depth, seen from the side ---------- */
  const sheet = el('canvas', {id: 'quake-depths', ariaHidden: 'true'}), pen = sheet.getContext('2d');
  sheet.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:1;pointer-events:none'; sheet.hidden = true; $('#map').after(sheet);
  let matrix = null, lines = [], wiped = true;
  const wipe = () => { if (!wiped) { pen.clearRect(0, 0, sheet.width, sheet.height); wiped = true; } lines = []; };
  const place = (lon, lat, high, w, h) => {
    const c = mapboxgl.MercatorCoordinate.fromLngLat([lon, lat], high), m = matrix, v = [c.x, c.y, c.z, 1], o = [0, 1, 3].map(r => m[r] * v[0] + m[r + 4] * v[1] + m[r + 8] * v[2] + m[r + 12]);
    return o[2] > 0 ? [(o[0] / o[2] + 1) / 2 * w, (1 - o[1] / o[2]) / 2 * h] : null;
  };
  const draw = () => {
    wipe();
    if (!L.on || !matrix || !L.items.length) return;
    const box = map.getCanvas(), w = box.clientWidth, h = box.clientHeight, ratio = Math.min(2, devicePixelRatio || 1);
    if (sheet.width !== Math.round(w * ratio) || sheet.height !== Math.round(h * ratio)) { sheet.width = Math.round(w * ratio); sheet.height = Math.round(h * ratio); }
    pen.setTransform(ratio, 0, 0, ratio, 0, 0); pen.lineWidth = 1.5; pen.setLineDash([4, 3]);
    for (const q of L.items) {
      if (q.depth == null) continue;
      const ground = map.queryTerrainElevation([q.lon, q.lat]) ?? 0, top = place(q.lon, q.lat, ground, w, h), bottom = place(q.lon, q.lat, ground - q.depth * 1000, w, h);
      if (!top || !bottom || top[0] < -50 || top[0] > w + 50 || top[1] < -50 || top[1] > h + 50) continue;
      lines.push({id: q.id, top, bottom});
      if (Math.hypot(bottom[0] - top[0], bottom[1] - top[1]) < 4) continue;      // from above the line is a point under its ring
      pen.globalAlpha = pale(q.at); pen.strokeStyle = pen.fillStyle = COLOUR;
      pen.beginPath(); pen.moveTo(...top); pen.lineTo(...bottom); pen.stroke();
      pen.beginPath(); pen.arc(bottom[0], bottom[1], 3, 0, 2 * Math.PI); pen.fill();
    }
    wiped = !lines.length;
  };
  L.stems = () => lines.map(l => ({...l}));
  // a layer that draws nothing itself: the map hands it the camera with every picture, and the lines follow
  const camera = {id: 'quakes-depth', type: 'custom', renderingMode: '3d', render(gl, m) { matrix = m; draw(); }};
  /* While the layer is off it costs nothing: no sheet over the map and no part in the map's pictures. */
  function sync() {
    sheet.hidden = !on;
    if (!on) wipe();
    if (!ready) return;
    if (on) { map.getLayer('quakes-depth') || map.addLayer(camera); map.triggerRepaint(); } else if (map.getLayer('quakes-depth')) map.removeLayer('quakes-depth');
  }
  document.addEventListener('layers-refreshed', () => { if (on && ready) map.triggerRepaint(); });

  EXTRAS.push(add => {
    const size = k => ['interpolate', ['linear'], ['zoom'], 7, ['*', .55 * k, ['get', 'r']], 11, ['*', k, ['get', 'r']], 15, ['*', 1.6 * k, ['get', 'r']]];
    add({id: 'quakes', type: 'circle', source: 'quakes', paint: {'circle-radius': size(1), 'circle-color': COLOUR, 'circle-opacity': ['*', .14, ['get', 'pale']], 'circle-stroke-color': COLOUR, 'circle-stroke-width': 2,
      'circle-stroke-opacity': ['get', 'pale'], 'circle-pitch-alignment': 'map', 'circle-emissive-strength': 1}});
    add({id: 'quakes-dot', type: 'circle', source: 'quakes', paint: {'circle-radius': 2.2, 'circle-color': COLOUR, 'circle-opacity': ['get', 'pale'], 'circle-pitch-alignment': 'map', 'circle-emissive-strength': 1}});
    sync();      // 'quakes-depth' is not among `ids`: the map cannot be asked what lies under the mouse there. It is on the map only while the layer is on
  });
  rows();
});
