/* Water in the dams (task M13): each lake of the Water Development Department's daily list at the level it has, with a card.
   Two things come together here.
   - The readings: `dams` in data/live.json, which the collector takes from the Department's own monitor (collector/dams.py), because that server lets no other web page
     read it. Million cubic metres for each dam with the day of the reading, the last reading of each of the last thirteen months, and the reading a year before.
     The page reads data/live.json every five minutes anyway: this layer asks nothing of its own. The row and the card name the day of the reading, never "now".
   - The lakes: 3d/dams.json, the outline of each full lake from OpenStreetMap (tools/dams.py), loaded with the page because the layer is on from the start (70 kB).
   What is measured: the volume. What is drawn for the eye: where the water stands. Nobody publishes the bed of a lake, and the heights of the map are not ours to
   take, so the page makes a guess from the outline alone (`bed` below): the lake is deepest at the middle of the wall, shallower towards its banks and towards its
   far ends. The water then covers the deepest part that holds the measured share of that volume, and the rest of the full lake is a brown rim. At 100 % it is the
   outline itself. Every card says so.
   For a test or the console: LAYERS.dams.water(name) gives the share of the full lake's area that is drawn as water. */
{
  const BED = '#8c6d46', WATER = '#3f8fc0', CELLS = 5000, SMALLEST = 5, TAPER = .75, AT_WALL = 45;      // CELLS: about how many squares the grid of a lake has; SMALLEST: their least size in metres; TAPER: how much shallower the far end is; AT_WALL: metres from the wall within which a bank is the wall itself
  const SOURCE = 'https://dams.wdd.moa.gov.cy/', FULL = .995;
  const L = LAYERS.dams = {name: 'Dams', on: true, ids: ['dams-bed', 'dams-water', 'dams-rim', 'dams'], colour: WATER, items: [], lost: false,
    start() { load(); }};
  // The credit stands in the map's own credits while the layer is on, as for the other sources of data/live.json. The link to OpenStreetMap's copyright page stands in
  // the same line already (Mapbox's own credit, and the landmarks'): it is not repeated here
  CREDITS['dams-bed'] = `Dams: <a href="${SOURCE}" target="_blank" rel="noopener">Water Development Department</a>. Lakes: © OpenStreetMap contributors, ODbL`;
  let shapes = null, loading = null, queue = [], working = 0;
  const number = x => typeof x === 'number' && Number.isFinite(x);
  const load = () => loading ??= get('3d/dams.json').then(list => {
    if (!Array.isArray(list)) throw Error('not a list');
    shapes = new Map(list.filter(s => s && typeof s.name === 'string' && Array.isArray(s.polys) && s.polys.length).map(s => [s.name, s]));
  }).catch(() => { loading = null; shapes = null; }).then(() => { if (ready) refresh('dams'); else rows(); });

  /* ---------- where the water stands: a guess from the outline ---------- */
  const toSegment = (px, py, s) => { const dx = s[2] - s[0], dy = s[3] - s[1], l2 = dx * dx + dy * dy, t = l2 ? Math.max(0, Math.min(1, ((px - s[0]) * dx + (py - s[1]) * dy) / l2)) : 0; return Math.hypot(px - s[0] - t * dx, py - s[1] - t * dy); };
  const bed = (s, at) => {                        // once for each lake: a grid of points, each with how deep the full lake is taken to be there (no unit: only shares count)
    const lon0 = s.polys[0][0][0][0], lat0 = s.polys[0][0][0][1], kx = Math.cos(lat0 * Math.PI / 180) / METRE, ky = 1 / METRE, m = ([lon, lat]) => [(lon - lon0) * kx, (lat - lat0) * ky];
    const rings = s.polys.flat().map(r => r.map(m)), all = [];
    for (const r of rings) for (let i = 0; i + 1 < r.length; i++) all.push([r[i][0], r[i][1], r[i + 1][0], r[i + 1][1]]);
    // the wall: OpenStreetMap's line of the dam, or where that is missing the point of the bank nearest to the place that the Department gives
    let wall = (s.wall || []).map(m);
    if (wall.length < 2 && at) { const p = m(at), near = rings.flat().reduce((a, b) => Math.hypot(b[0] - p[0], b[1] - p[1]) < Math.hypot(a[0] - p[0], a[1] - p[1]) ? b : a); wall = [near, near]; }
    const dam = []; for (let i = 0; i + 1 < wall.length; i++) dam.push([wall[i][0], wall[i][1], wall[i + 1][0], wall[i + 1][1]]);
    const toWall = (x, y) => dam.length ? Math.min(...dam.map(d => toSegment(x, y, d))) : 0;
    const banks = all.filter(g => !dam.length || toWall(g[0], g[1]) > AT_WALL || toWall(g[2], g[3]) > AT_WALL);
    let w = Infinity, e = -Infinity, so = Infinity, n = -Infinity;
    for (const g of all) { w = Math.min(w, g[0], g[2]); e = Math.max(e, g[0], g[2]); so = Math.min(so, g[1], g[3]); n = Math.max(n, g[1], g[3]); }
    const cell = Math.max(SMALLEST, Math.sqrt((s.km2 || (e - w) * (n - so) / 1e6) * 1e6 / CELLS)), x0 = w - cell, y0 = so - cell, nx = Math.ceil((e - w) / cell) + 3, ny = Math.ceil((n - so) / cell) + 3;
    const deep = new Float32Array(nx * ny), far = new Float32Array(nx * ny); let farthest = 1;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const x = x0 + i * cell, y = y0 + j * cell; let inside = false, shore = Infinity, bank = Infinity;
      for (const g of all) { if ((g[1] > y) !== (g[3] > y) && x < (g[2] - g[0]) * (y - g[1]) / (g[3] - g[1]) + g[0]) inside = !inside; }
      for (const g of inside ? banks.length ? banks : all : all) { const d = toSegment(x, y, g); if (d < shore) shore = d; }
      const k = j * nx + i; deep[k] = inside ? shore : -shore;
      if (inside) { far[k] = toWall(x, y); if (far[k] > farthest) farthest = far[k]; }
    }
    let best = 0;
    for (let k = 0; k < deep.length; k++) if (deep[k] > 0) { deep[k] *= 1 - TAPER * Math.min(1, far[k] / farthest); if (deep[k] > deep[best]) best = k; }
    const back = (x, y) => [+(lon0 + x / kx).toFixed(6), +(lat0 + y / ky).toFixed(6)];
    return {deep, nx, ny, cell, x0, y0, back, most: deep[best], middle: back(x0 + best % nx * cell, y0 + Math.floor(best / nx) * cell)};
  };
  const level = (b, share) => {                   // the water that holds `share` of the full volume: [the pieces of its surface, the share of the full area]
    const {deep, nx, ny, cell, x0, y0, back} = b, held = cut => { let v = 0; for (const d of deep) if (d > cut) v += d - cut; return v; }, full = held(0);
    let lo = 0, hi = b.most;
    for (let k = 0; k < 30; k++) { const mid = (lo + hi) / 2; if (held(mid) > share * full) lo = mid; else hi = mid; }
    const cut = (lo + hi) / 2, f = (i, j) => deep[j * nx + i] - cut, out = []; let wet = 0, all = 0;
    for (let j = 0; j + 1 < ny; j++) {
      let run = -1;
      const close = i => { if (run >= 0) { out.push([[back(x0 + run * cell, y0 + j * cell), back(x0 + i * cell, y0 + j * cell), back(x0 + i * cell, y0 + (j + 1) * cell), back(x0 + run * cell, y0 + (j + 1) * cell), back(x0 + run * cell, y0 + j * cell)]]); run = -1; } };
      for (let i = 0; i + 1 < nx; i++) {
        const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], v = c.map(([a, b]) => f(a, b)), under = v.filter(x => x > 0).length;
        if (c.filter(([a, b]) => deep[b * nx + a] > 0).length > 2) all++;
        if (under === 4) { wet++; if (run < 0) run = i; continue; }
        close(i);
        if (!under) continue;
        const ring = [];                           // the part of this square that is under water: its wet corners, and where the water's edge crosses its sides
        for (let k = 0; k < 4; k++) {
          const n = (k + 1) % 4, p = [x0 + c[k][0] * cell, y0 + c[k][1] * cell], q = [x0 + c[n][0] * cell, y0 + c[n][1] * cell];
          if (v[k] > 0) ring.push(back(...p));
          if ((v[k] > 0) !== (v[n] > 0)) { const t = v[k] / (v[k] - v[n]); ring.push(back(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t)); }
        }
        if (ring.length > 2) { out.push([[...ring, ring[0]]]); wet += under / 4; }
      }
      close(nx - 1);
    }
    return [out, all ? Math.min(1, wet / all) : 0];
  };
  const work = () => {                             // one lake at a time, with room for a picture of the map in between
    working = 0;
    const d = queue.shift(); if (!d) return;
    try {
      d.shape.bed ||= bed(d.shape, number(d.lon0) && number(d.lat0) ? [d.lon0, d.lat0] : null);
      d.shape.drawn = d.share >= FULL ? {key: d.key, water: d.shape.polys, wet: 1} : (([water, wet]) => ({key: d.key, water, wet}))(level(d.shape.bed, Math.max(0, d.share)));
    } catch (e) { d.shape.drawn = {key: d.key, water: [], wet: null}; console.warn('Map: dams', d.name, e); }
    if (queue.length) working = setTimeout(work); else if (ready) refresh('dams');
  };
  L.water = name => shapes?.get(name)?.drawn?.wet ?? null;

  /* ---------- the readings ---------- */
  const reading = r => r && typeof r.name === 'string' && number(r.capacity) && r.capacity > 0 && number(r.mcm) && r.mcm >= 0 && /^\d{4}-\d\d-\d\d$/.test(r.at || '');
  const make = () => {
    const got = live?.dams, list = (Array.isArray(got?.list) ? got.list : []).filter(reading), by = new Map(list.map(r => [r.name, r]));
    const items = shapes ? [...shapes.values()].map(s => {
      const r = by.get(s.name), share = r ? Math.min(1, r.mcm / r.capacity) : null, key = share == null ? '' : share.toFixed(3);
      const item = {name: s.name, en: s.en, el: s.el, tr: s.tr, osm: s.osm, shape: s, reading: r || null, share, key, lon0: r?.lon, lat0: r?.lat};
      if (r && s.drawn?.key !== key && !queue.some(q => q.shape === s && q.key === key)) { queue = queue.filter(q => q.shape !== s); queue.push(item); }
      const [lon, lat] = s.bed?.middle || s.wall?.[Math.floor(s.wall.length / 2)] || s.polys[0][0][0];
      return Object.assign(item, {lon, lat});
    }) : [];
    if (queue.length && !working) working = setTimeout(work);
    const read = items.filter(d => d.reading), newest = read.map(d => d.reading.at).sort().at(-1), stored = read.reduce((a, d) => a + d.reading.mcm, 0), room = read.reduce((a, d) => a + d.reading.capacity, 0);
    Object.assign(L, {items, count: read.length || '', at: null, lost: !read.length && (!!live || LAYERS.aircraft.lost || !shapes),
      note: !shapes ? loading ? 'loading' : undefined : read.length ? `${Math.round(stored / room * 100)} % full on ${dayOf(newest)}` : live ? 'no readings from the Water Development Department' : undefined});
    const water = [], beds = [], points = [];
    items.forEach((d, i) => {
      const drawn = d.shape.drawn?.key === d.key ? d.shape.drawn : null, p = {i, name: d.name, known: !!d.reading};
      for (const poly of d.shape.polys) beds.push(feature('Polygon', poly, p));
      if (d.reading && drawn?.water.length) water.push(feature('MultiPolygon', drawn.water, p));
      points.push(feature('Point', [d.lon, d.lat], {...p, text: d.reading ? `${d.name} ${Math.round(d.share * 100)} %` : d.name}));
    });
    return [collection(points), collection(beds), collection(water)];
  };
  SOURCES.dams = [make, 'dams', 'dams-bed', 'dams-water'];

  /* ---------- the card ---------- */
  const mcm = x => `${x < 10 ? x.toFixed(2) : x.toFixed(1)} million m³`, pct = x => `${x < .1 && x > 0 ? (x * 100).toFixed(1) : Math.round(x * 100)} %`;
  const month = k => new Date(k + '-15T12:00:00Z').toLocaleDateString('en-GB', {month: 'long', year: 'numeric'}), short = k => new Date(k + '-15T12:00:00Z').toLocaleDateString('en-GB', {month: 'short', year: '2-digit'});
  const svg = (tag, attrs, ...kids) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); e.append(...kids); return e; };
  const line = (months, capacity) => {            // a small line of the last months: the share of the full lake at the last reading of each
    const W = 300, H = 64, x = i => 4 + i * (W - 8) / (months.length - 1), y = v => H - 14 - Math.min(1, v / capacity) * (H - 22);
    const text = (at, anchor, words) => { const t = svg('text', {x: at, y: H - 2, 'text-anchor': anchor, 'font-size': 10, fill: 'currentColor'}); t.textContent = words; return t; };
    return svg('svg', {viewBox: `0 0 ${W} ${H}`, role: 'img', class: 'dam-line', 'aria-label': `Share of the full lake at the end of each month, ${month(months[0][0])} to ${month(months.at(-1)[0])}`},
      svg('line', {x1: 4, x2: W - 4, y1: y(capacity), y2: y(capacity), stroke: 'currentColor', 'stroke-opacity': .35, 'stroke-dasharray': '2 3'}), svg('line', {x1: 4, x2: W - 4, y1: y(0), y2: y(0), stroke: 'currentColor', 'stroke-opacity': .35}),
      svg('polyline', {points: months.map(([, v], i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' '), fill: 'none', stroke: WATER, 'stroke-width': 2, 'stroke-linejoin': 'round'}),
      svg('circle', {cx: x(months.length - 1), cy: y(months.at(-1)[1]), r: 3, fill: WATER}), text(4, 'start', short(months[0][0])), text(W - 4, 'end', short(months.at(-1)[0])), text(W / 2, 'middle', 'full at the dotted line'));
  };
  CARDS.dams = d => {
    const r = d.reading, b = r?.before, months = (Array.isArray(r?.months) ? r.months : []).filter(m => Array.isArray(m) && /^\d{4}-\d\d$/.test(m[0]) && number(m[1])).slice(-13);
    card(`${d.name} dam`, r ? `Reservoir, ${pct(d.share)} full on ${dayOf(r.at, true)}` : 'Reservoir: no reading from the Water Development Department', r ? [
      ['Stored', `${mcm(r.mcm)} of ${r.capacity < 10 ? r.capacity.toFixed(2) : r.capacity.toFixed(1)}`],
      ['A year ago', b && number(b.mcm) ? `${pct(b.mcm / r.capacity)}, ${mcm(b.mcm)}, ${/^\d{4}-\d\d$/.test(b.at) ? 'at the last reading of ' + month(b.at) : 'on ' + new Date(b.at + 'T12:00:00Z').toLocaleDateString('en-GB', {day: 'numeric', month: 'long', year: 'numeric'})}` : 'no reading'],
      ['Twelve months', months.length > 2 ? `${pct(months[0][1] / r.capacity)} at the end of ${month(months[0][0])}, ${pct(Math.min(...months.map(m => m[1])) / r.capacity)} at the lowest, ${pct(Math.max(...months.map(m => m[1])) / r.capacity)} at the highest` : null],
      ['Collected', live?.dams?.asked ? ago(Date.parse(live.dams.asked)) : null], ['Source', 'Water Development Department, dams.wdd.moa.gov.cy'], ['Lake', `© OpenStreetMap contributors, ${d.osm}`]] : [['Lake', `© OpenStreetMap contributors, ${d.osm}`]],
      r ? 'The volume is the Department\'s reading of that day. Where the water stands is drawn for the eye: an estimate from the outline of the full lake, not a survey. The brown rim is the rest of the full lake.' : 'The outline is the full lake.');
    if (months.length > 2) $('#card dl').after(line(months, r.capacity));
  };
  FINDS.dams = {kind: d => d.reading ? `Dam, ${pct(d.share)} full on ${dayOf(d.reading.at)}` : 'Dam', zoom: 13.6, names: d => [`${d.name} dam`, d.name, d.en, d.el, d.tr]};
  document.head.append(el('style', {textContent: '#card .dam-line{display:block;width:100%;max-width:300px;height:auto;margin:10px 0 0;color:var(--dim)}'}));

  const drop = g => { g.beginPath(); g.moveTo(0, -15); g.bezierCurveTo(13, 0, 12, 14, 0, 14); g.bezierCurveTo(-12, 14, -13, 0, 0, -15); g.fill(); };
  EXTRAS.push((add, css) => {
    map.hasImage('dam') || map.addImage('dam', sign(WATER, drop, '#f4fbff'), {pixelRatio: 2});
    add({id: 'dams-bed', slot: 'bottom', type: 'fill', source: 'dams-bed', filter: ['==', ['get', 'known'], true], paint: {'fill-color': BED, 'fill-emissive-strength': .3}});
    add({id: 'dams-water', slot: 'bottom', type: 'fill', source: 'dams-water', paint: {'fill-color': WATER, 'fill-emissive-strength': .3}});
    add({id: 'dams-rim', slot: 'bottom', type: 'line', source: 'dams-bed', paint: {'line-color': ['case', ['==', ['get', 'known'], true], '#5f472b', css('--dim')], 'line-width': 1, 'line-emissive-strength': .6}});
    add({id: 'dams', type: 'symbol', source: 'dams', layout: {'icon-image': 'dam', 'icon-size': ['interpolate', ['linear'], ['zoom'], 8, .3, 12, .5], 'icon-allow-overlap': true, 'icon-ignore-placement': true,
      'text-field': ['step', ['zoom'], '', 9.2, ['get', 'text']], 'text-font': ['DIN Pro Medium', 'Arial Unicode MS Regular'], 'text-size': 12, 'text-offset': [0, 1.1], 'text-anchor': 'top', 'text-optional': true},
      paint: {'text-color': css('--ink'), 'text-halo-color': css('--bg'), 'text-halo-width': 1.2, 'text-emissive-strength': 1, 'icon-emissive-strength': 1}});
  });
  load(); rows();
}
