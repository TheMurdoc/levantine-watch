/* Life on the island (task M14): what tells you that this is Cyprus. ALL OF IT IS DRAWN, NOTHING IS OBSERVED. One layer, from zoom 15:
   - a solar water heater (a tank on legs, two panels that face south) on most flat roofs of houses and small blocks, more of them on a block of flats.
     The roofs are the page's own houses (`housesWork` in cyprus-3d.html hands each one over); which roof gets one is decided by the building's number, so the same roof
     has the same heater every time. Nobody counted heaters;
   - swimming pools, blue at their real places and outlines, glowing at night;
   - rows of umbrellas and sunbeds on the sandy beaches near hotels, from May to October by the date in Cyprus;
   - palms where OpenStreetMap has a tree by the sea in Larnaca, Limassol and Paphos, other trees elsewhere;
   - sailing boats and motor boats at the piers of the marinas, at rest. None is a real boat and none has a name;
   - the salt lake of Larnaca: water from November to May, white salt from June to October, and from November to March a few hundred flamingos in groups, some flying up.
   Real: the places of the pools, trees, beaches, hotels, piers and the lake, from OpenStreetMap through 3d/life.json (tools/life.py says how), and the roofs. Everything else is
   our drawing. The seasons are the calendar's, not the weather's. docs/cyprus-3d/life-report.md has the numbers.
   Nothing is drawn on military land: tools/life.py leaves it out of the file, and the file's `bare` ground (which does not say what is what) keeps the heaters off its roofs.
   Heaters, umbrellas, trees and flamingos are one mesh of seven small shapes in a layer of our own, each shape drawn once for all of its kind: seven orders to the graphics
   chip however many there are. Their places go to the chip when the view has changed, not in every picture. Only the flamingos move, and they move in the chip: while none
   is in sight the layer asks for no picture. The boats are two of Mapbox's model layers' models, drawn by it in one go each; pools and lake are plain areas. */
{
  const NOTE = 'drawn, not observed', CREDIT = 'Pools, trees, beaches, piers, salt lake: © OpenStreetMap contributors, ODbL';
  const FROM = 15, LOAD = 14, EDGE = 25;                  // from which zoom it is drawn; from which the file is asked for; how far round bare ground no heater stands, in metres
  const KINDS = ['heater', 'umbrella', 'palm', 'tree', 'conifer', 'flamingo', 'flier'], few = SMALL ? .4 : 1;
  const MOST = {heater: 1800, umbrella: 1400, palm: 500, tree: 900, conifer: 250, flamingo: 360, flier: 360};
  /* how much larger than life each kind is drawn, at zoom 15 and from zoom 17.5: a miniature, as the cars and the buses are. A heater of true size is one pixel at zoom 16 */
  const BIG = {heater: [1.7, 1.15], umbrella: [1.9, 1.2], palm: [1.5, 1.1], tree: [1.4, 1], conifer: [1.4, 1], flamingo: [9, 2], flier: [9, 2]};
  const TOWER = 45, MOST_ROOFS = .85, STEP = 5.6, CYCLE = 45, ALOFT = .4;      // a building higher than this is a tower; the share of flat roofs with a heater; metres from umbrella to umbrella; a flying group's round in seconds, and the share of it in the air
  const HOMES = new Set(['building', 'yes', 'residential', 'apartments', 'detached', 'house', 'terrace', 'bungalow', 'semidetached_house', 'dormitory', 'hotel', 'retail', 'commercial', 'office', 'farm']);      // no church, mosque, shed, tower, hall, school, ruin
  const FLATS = new Set(['apartments', 'dormitory', 'hotel']);
  const CLOTH = [[36, 122, 198], [240, 240, 234], [232, 176, 48], [206, 62, 52], [44, 150, 122], [238, 134, 44], [204, 172, 112]];      // the umbrellas of one beach share a colour
  const L = LAYERS.life = {name: 'Life on the island', on: true, ids: ['life-lake', 'life-pools', 'life-glow', 'life-boats'], colour: '#37c2d8', note: NOTE, items: [], frames: 0, still: false,
    now: () => shown ?? Date.now()};                       // the clock of the seasons: the hour that the map shows. A test sets another
  const month = () => +new Date(L.now()).toLocaleDateString('en-GB', {timeZone: 'Asia/Nicosia', month: 'numeric'});
  /* By the date in Cyprus, not by the weather: umbrellas from May to October, salt from June to October, flamingos from November to March */
  const season = L.season = () => { const m = month(); return {month: m, beach: m >= 5 && m <= 10, salt: m >= 6 && m <= 10, birds: m >= 11 || m <= 3}; };
  const rnd = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };      // the same numbers for the same seed, always
  const inside = (x, y, ring) => { let is = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [a, b] = ring[i], [c, d] = ring[j]; if (b > y !== d > y && x < (c - a) * (y - b) / (d - b) + a) is = !is; } return is; };
  const here = file => new URL('3d/' + file, location.href.split('#')[0]).href;

  /* ---------- the file ---------- */
  let data = null, asked = null, heaters = [], version = 0;
  // Reject broken deltas before sizing the grid or walking a row. Allow room around the island.
  const point = (x, y) => {
    if (!(x >= 32 && x <= 35 && y >= 34 && y <= 36)) throw Error('outside the life file bounds');
    return [x, y];
  };
  const unpack = (list, lead = 0, [lon0, lat0] = [32, 34.4], unit = 1e-6) => { let fx = 0, fy = 0;       // tools/life.py: each first point is counted from the one before it, each further point from the point before
    return list.map(a => {
      if (!Array.isArray(a) || a.length < (lead ? 5 : 6) || a.length % 2 !== lead || !a.every(Number.isSafeInteger) || (lead && a[0] < 0)) throw Error('broken life geometry');
      let x = fx += a[lead], y = fy += a[lead + 1]; const pts = [point(lon0 + x * unit, lat0 + y * unit)];
      for (let i = lead + 2; i + 1 < a.length; i += 2) pts.push(point(lon0 + (x += a[i]) * unit, lat0 + (y += a[i + 1]) * unit)); return pts; }); };
  const read = d => {
    const o = d.origin, u = d.unit, run = (flat, n) => {
      if (flat.length % n || !flat.every(Number.isSafeInteger)) throw Error('broken life points');
      let x = 0, y = 0; const out = []; for (let i = 0; i < flat.length; i += n) out.push([...point(o[0] + (x += flat[i]) * u, o[1] + (y += flat[i + 1]) * u), ...flat.slice(i + 2, i + n)]); return out; };
    if (!Array.isArray(o) || !(u > 0) || ![d.pools, d.trees, d.rows, d.boats, d.lakes, d.bare].every(Array.isArray) || !d.bare.length) throw Error('not the file of tools/life.py');
    const boxOf = r => { let w = 180, s = 90, e = -180, n = -90; for (const [x, y] of r) { if (x < w) w = x; if (x > e) e = x; if (y < s) s = y; if (y > n) n = y; } return [w, s, e, n]; };
    const bare = unpack(d.bare, 0, o, u).map(r => ({r, box: boxOf(r)})), cells = new Map();                    // found by squares of a hundredth of a degree
    for (const b of bare) for (let i = Math.floor(b.box[0] * 100 - .05); i <= Math.floor(b.box[2] * 100 + .05); i++) for (let j = Math.floor(b.box[1] * 100 - .05); j <= Math.floor(b.box[3] * 100 + .05); j++) { const k = i * 100000 + j; cells.get(k)?.push(b) || cells.set(k, [b]); }
    const rows = unpack(d.rows, 1, o, u).map((pts, i) => ({pts, beach: d.rows[i][0], box: boxOf(pts), z: null}));
    const lakes = unpack(d.lakes, 0, o, u), pools = unpack(d.pools, 0, o, u), boats = run(d.boats, 5).map(([lon, lat, way, sail, dm]) => ({kind: 'boat', lon, lat, way, sail: !!sail, long: dm / 10}));
    const trees = run(d.trees, 3).map(([lon, lat, k], n) => ({lon, lat, k, n, z: NaN}));
    const items = [...pools.map(r => ({kind: 'pool', lon: r[0][0], lat: r[0][1]})), ...lakes.map((r, i) => { const b = boxOf(r); return {kind: 'lake', first: !i, lon: (b[0] + b[2]) / 2, lat: (b[1] + b[3]) / 2}; }), ...boats];
    return {pools, trees, rows, boats, lakes, cells, items, osm: d.osm, birds: flock(lakes[0])};
  };
  let failed = -Infinity;
  const load = () => asked ??= performance.now() - failed < 60000 ? null : get('3d/life.json').then(d => {
    data = read(d); L.items = data.items; L.lost = false; L.note = note();
    if (L.on) { areas(); HOUSES.roofless = true; housesSoon(); soon(0); }
  }).catch(() => { asked = null; data = null; failed = performance.now(); L.lost = true; L.note = undefined; }).then(rows);       // the file did not come: the row says so, and it is asked for again a minute later at the earliest
  const note = () => SPEED.share < 1 ? NOTE + '; fewer, to keep the map smooth' : NOTE;

  /* ---------- the roofs ---------- */
  /* Bare ground: military land, industry, quarries, airfields, cemeteries, and the file does not say which. No heater there, or within EDGE metres of it. */
  /* For a square of a hundredth of a degree: its bare ground, and of each outline only the edges that matter there. One outline of the file has 1,409 corners and lies round
     all of old Nicosia; to go along all of it for every house took fifty times as long as building the houses. `ray`: the edges that a line from a point in the square
     eastwards can cross; `close`: the edges that can be within EDGE of such a point. Made when a house in that square is first looked at. */
  const squares = new Map(), MARGIN = .0004;             // 0.0004 degrees are 36 m from west to east and 44 m from south to north, more than EDGE
  const square = key => {
    let list = squares.get(key); if (list) return list;
    const i = Math.floor(key / 100000), w = i / 100, s = (key - i * 100000) / 100, e = w + .01, n = s + .01;
    list = (data.cells.get(key) || []).map(b => {
      const ray = [], close = [], r = b.r;
      for (let q = 0, p = r.length - 1; q < r.length; p = q++) {
        if (Math.max(r[p][1], r[q][1]) < s - MARGIN || Math.min(r[p][1], r[q][1]) > n + MARGIN || Math.max(r[p][0], r[q][0]) < w - MARGIN) continue;       // north or south of the square, or west of it
        ray.push(p, q); if (Math.min(r[p][0], r[q][0]) <= e + MARGIN) close.push(p, q);
      }
      return {b, ray, close};
    });
    squares.set(key, list); return list;
  };
  const bareAt = (lon, lat) => {
    const kx = Math.cos(lat * Math.PI / 180) / METRE, ky = 1 / METRE, ex = EDGE / kx, ey = EDGE / ky;
    for (const {b, ray, close} of square(Math.floor(lon * 100) * 100000 + Math.floor(lat * 100))) {
      if (lon < b.box[0] - ex || lon > b.box[2] + ex || lat < b.box[1] - ey || lat > b.box[3] + ey) continue;
      const r = b.r; let is = false;
      for (let k = 0; k < ray.length; k += 2) { const [c, d] = r[ray[k]], [x, y] = r[ray[k + 1]]; if (y > lat !== d > lat && lon < (c - x) * (lat - y) / (d - y) + x) is = !is; }
      if (is) return true;                               // on it
      for (let k = 0; k < close.length; k += 2) { const from = r[close[k]], to = r[close[k + 1]], ax = (from[0] - lon) * kx, ay = (from[1] - lat) * ky, dx = (to[0] - from[0]) * kx, dy = (to[1] - from[1]) * ky, l2 = dx * dx + dy * dy,
        t = l2 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / l2)) : 0; if (Math.hypot(ax + dx * t, ay + dy * t) < EDGE) return true; }      // or within EDGE of its edge
    }
    return false;
  };
  /* Does a landmark of ours stand here? One with a model: its outline. One with a pin only: the pin. */
  const boxes = new WeakMap();                          // the box round a model's outline, found once: in old Nicosia forty landmarks stand within 400 m of every house
  const boxed = m => { let b = boxes.get(m); if (!b) { b = [180, 90, -180, -90]; for (const r of m.hide) for (const [x, y] of r) { if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y; } boxes.set(m, b); } return b; };
  const landmark = (w, s, e, n, parts) => {
    const cx = (w + e) / 2, cy = (s + n) / 2;
    for (const m of LAYERS.models?.items || []) {
      if (!m.hide || Math.abs(m.lon - cx) >= .004 || Math.abs(m.lat - cy) >= .004) continue;
      if (m.lon > w && m.lon < e && m.lat > s && m.lat < n && parts.some(r => inside(m.lon, m.lat, r))) return true;      // its pin is on this house
      const b = boxed(m); if (b[0] > e || b[2] < w || b[1] > n || b[3] < s) continue;       // the two do not even come near each other: the rule for nearly every pair
      if (m.hide.some(r => inside(cx, cy, r)) || m.hide.some(r => r.some(([x, y]) => x >= w && x <= e && y >= s && y <= n && parts.some(p => inside(x, y, p))))) return true;
    }
    for (const p of LAYERS.landmarks?.items || []) if (p.lon > w && p.lon < e && p.lat > s && p.lat < n && parts.some(r => inside(p.lon, p.lat, r))) return true;
    return false;
  };
  /* The heaters of one roof. `parts`: the outline of the building, in as many pieces as Mapbox's tiles cut it into. Everything here follows from the building's number and
     from the box round all its pieces, so the same roof has the same heaters every time, whatever else is in sight. */
  const roof = (id, p, parts, top, tiles, holes) => {
    if (tiles || !Number.isFinite(id) || !parts?.length || !HOMES.has(p.type ?? 'building') || p.height > TOWER || p.underground === 'true') return [];
    let w = 180, s = 90, e = -180, n = -90;
    for (const ring of parts) for (const [x, y] of ring) { if (x < w) w = x; if (x > e) e = x; if (y < s) s = y; if (y > n) n = y; }
    const kx = Math.cos((s + n) / 2 * Math.PI / 180) / METRE, ky = 1 / METRE, area = (e - w) * kx * (n - s) * ky * .75;      // a box is larger than what is in it
    if (area < 35 || area > 2500) return [];               // a shed, or a hall
    const r = rnd((id % 4294967296 ^ Math.floor(id / 4294967296)) | 0);
    if (r() >= MOST_ROOFS || bareAt((w + e) / 2, (s + n) / 2) || landmark(w, s, e, n, parts)) return [];
    const floors = Math.max(1, Math.round((p.height || 3) / 3.3)), flats = FLATS.has(p.type) || floors >= 3 || area >= 260, want = flats ? Math.min(12, Math.max(2, Math.round(floors * area / 140))) : 1;
    const turn = (r() - .5) * .3, out = [], within = (x, y) => parts.some(ring => inside(x, y, ring)) && !holes?.some(ring => inside(x, y, ring)), mx = 1.7 / kx, my = 1.7 / ky;      // south, give or take a few degrees
    for (let k = 0; k < want * 14 && out.length < want; k++) {
      const x = w + r() * (e - w), y = s + r() * (n - s);
      if (!within(x, y) || !within(x - mx, y - my) || !within(x + mx, y - my) || !within(x + mx, y + my) || !within(x - mx, y + my)) continue;      // all of it on the roof
      if (bareAt(x, y)) continue;                       // the centre can be clear while a wing crosses the boundary
      if (!out.some(h => Math.hypot((h.lon - x) * kx, (h.lat - y) * ky) < 3.6)) out.push({kind: 'heater', id, n: id % 4 + out.length, lon: x, lat: y, z: top, turn, of: want});
    }
    return out;
  };
  L.roof = roof;
  /* cyprus-3d.html asks this whenever it builds the houses. Nothing while the layer is off or the file is not there: then it does not know where no heater may stand. */
  HOUSES.roofs = () => {
    if (!L.on || !data) return null;
    const list = [];
    // The same houses again give the same heaters: then nothing is built anew and no picture is asked for
    const sum = l => l.length + ' ' + l.reduce((a, h) => a + h.lon + h.lat + h.z / 1e4, 0).toFixed(7);
    return {add(id, p, parts, top, tiles, holes) { for (const h of roof(id, p, parts, top, tiles, holes)) list.push(h); }, done() { if (sum(list) === sum(heaters)) return; heaters = list; version++; soon(0); }};
  };

  /* ---------- the flamingos: a few hundred in groups on the large lake, always the same ---------- */
  const flock = lake => {
    if (!lake) return [];
    const r = rnd(1974), out = []; let w = 180, s = 90, e = -180, n = -90;
    for (const [x, y] of lake) { if (x < w) w = x; if (x > e) e = x; if (y < s) s = y; if (y > n) n = y; }
    const kx = Math.cos((s + n) / 2 * Math.PI / 180) / METRE, ky = 1 / METRE;
    for (let g = 0, tries = 0; g < 14 && tries < 400; tries++) {
      const x = w + r() * (e - w), y = s + r() * (n - s);
      if (!inside(x, y, lake) || !inside(x + 70 / kx, y, lake) || !inside(x - 70 / kx, y, lake) || !inside(x, y + 70 / ky, lake) || !inside(x, y - 70 / ky, lake)) continue;      // in the water, not at its very edge
      const many = 12 + Math.floor(r() * 26), flies = g % 4 === 1, start = r(), way = r() * 2 * Math.PI, group = {lon: x, lat: y, z: NaN};
      for (let i = 0; i < many; i++) { const a = r() * 2 * Math.PI, d = Math.sqrt(r()) * 32;
        out.push({kind: 'flamingo', group, lon: x + Math.sin(a) * d / kx, lat: y + Math.cos(a) * d / ky, turn: flies ? way + (r() - .5) * .2 : r() * 2 * Math.PI, size: .85 + r() * .3, phase: flies ? (start + r() * .035) % 1 : -1}); }
      g++;
    }
    return out;
  };

  /* ---------- seven small shapes in one mesh ---------- */
  /* x to the right, y forwards (north for a heater, the sea for an umbrella), z up, in metres. Each corner: place, the way its face looks, colour, how much of the colour of its
     owner it takes, and how far it swings (the tip of a flamingo's wing). */
  const mesh = [];
  const tri = (a, b, c, col, {tint = 0, from = null} = {}) => {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(...n) || 1, mid = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3];
    const out = from ? n[0] * (mid[0] - from[0]) + n[1] * (mid[1] - from[1]) + n[2] * (mid[2] - from[2]) : n[2];       // away from the middle of its shape, or upwards
    if (out < 0) n = n.map(x => -x);
    for (const p of [a, b, c]) mesh.push(p[0], p[1], p[2], n[0] / l, n[1] / l, n[2] / l, ...col, tint, p[3] || 0);
  };
  const quad = (a, b, c, d, col, how) => { tri(a, b, c, col, how); tri(a, c, d, col, how); };
  const post = (x, y, z0, z1, r0, r1, col, sides = 4) => { for (let k = 0; k < sides; k++) { const a = k / sides * 2 * Math.PI, b = (k + 1) / sides * 2 * Math.PI;      // a trunk, a pole
    quad([x + Math.cos(a) * r0, y + Math.sin(a) * r0, z0], [x + Math.cos(b) * r0, y + Math.sin(b) * r0, z0], [x + Math.cos(b) * r1, y + Math.sin(b) * r1, z1], [x + Math.cos(a) * r1, y + Math.sin(a) * r1, z1], col, {from: [x, y, (z0 + z1) / 2]}); } };
  const cone = (z0, z1, r, sides, col, how = () => ({})) => { for (let k = 0; k < sides; k++) { const a = k / sides * 2 * Math.PI, b = (k + 1) / sides * 2 * Math.PI;
    tri([Math.cos(a) * r, Math.sin(a) * r, z0], [Math.cos(b) * r, Math.sin(b) * r, z0], [0, 0, z1], typeof col === 'function' ? col(k) : col, {from: [0, 0, z0 - (z1 - z0)], ...how(k)}); } };
  const slab = (x0, x1, y0, y1, z0, z1, col, top = col, how = {}) => { const m = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2];
    quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], top, {from: m, ...how}); quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], col, {from: m}); quad([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], col, {from: m});
    quad([x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1], col, {from: m}); quad([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], col, {from: m}); };
  const SHAPES = {}, shape = (name, draw) => { const from = mesh.length / 11; draw(); SHAPES[name] = [from, mesh.length / 11 - from]; };
  shape('heater', () => {                              // two panels that look south and up, the tank behind their upper edge, on a frame
    const glass = [.1, .18, .34], steel = [.93, .94, .96], frame = [.56, .58, .61], c = Math.cos(.61) * 2, s = Math.sin(.61) * 2;
    for (const x of [-1.09, .05]) { quad([x, -1.15, .3], [x + 1.04, -1.15, .3], [x + 1.04, -1.15 + c, .3 + s], [x, -1.15 + c, .3 + s], glass); quad([x, -1.15, .24], [x + 1.04, -1.15, .24], [x + 1.04, -1.15 + c, .24 + s], [x, -1.15 + c, .24 + s], frame, {from: [0, -5, 9]}); }
    for (const x of [-1.1, 1.1]) { tri([x, -1.15, 0], [x, -1.15 + c, 0], [x, -1.15 + c, .3 + s], frame, {from: [0, 0, .5]}); tri([x, -1.15, 0], [x, -1.15, .3], [x, -1.15 + c, .3 + s], frame, {from: [0, 0, .5]}); }
    const y = -1.15 + c + .2, z = .3 + s + .2, r = .34, ring = Array.from({length: 6}, (_, k) => [y + Math.cos(k / 6 * 2 * Math.PI) * r, z + Math.sin(k / 6 * 2 * Math.PI) * r]);
    ring.forEach(([ya, za], k) => { const [yb, zb] = ring[(k + 1) % 6]; quad([-1, ya, za], [1, ya, za], [1, yb, zb], [-1, yb, zb], steel, {from: [0, y, z]}); });
    for (const x of [-1, 1]) for (let k = 1; k < 5; k++) tri([x, ...ring[0]], [x, ...ring[k]], [x, ...ring[k + 1]], steel, {from: [0, y, z]});
    for (const x of [-.8, .8]) quad([x, y - .12, 0], [x, y + .12, 0], [x, y + .12, z - r], [x, y - .12, z - r], frame, {from: [0, y, 1]});
  });
  shape('umbrella', () => {                            // an umbrella between two sunbeds, their feet towards the sea
    const bed = [.95, .94, .9];
    post(0, 0, 0, 2.2, .05, .05, [.86, .86, .84], 3);
    cone(2.05, 2.6, 1.6, 8, k => k % 2 ? [.84, .84, .84] : [1, 1, 1], () => ({tint: 1}));
    for (const x of [-1, 1]) { slab(x - .34, x + .34, -.95, .95, .2, .34, bed, [1, 1, 1], {tint: .55}); quad([x - .34, -.95, .78], [x + .34, -.95, .78], [x + .34, -.4, .34], [x - .34, -.4, .34], [1, 1, 1], {tint: .55, from: [x, -2, -1]}); }
  });
  shape('palm', () => {
    const leaf = [.25, .5, .22], dark = [.18, .4, .18];
    post(0, 0, 0, 7, .3, .2, [.47, .38, .28], 4);
    for (let k = 0; k < 8; k++) { const a = k / 8 * 2 * Math.PI + .2, fx = Math.sin(a), fy = Math.cos(a), rx = fy, ry = -fx, lift = k % 2 ? .9 : .5, far = k % 2 ? 3.3 : 3.8;
      const p = [fx * 1.8 + rx * .6, fy * 1.8 + ry * .6, 7 + lift], q = [fx * 1.8 - rx * .6, fy * 1.8 - ry * .6, 7 + lift], tip = [fx * far, fy * far, 7 - (k % 2 ? .6 : 1.3)];
      tri([0, 0, 7.1], p, q, leaf, {tint: 1}); tri(p, tip, q, dark, {tint: 1}); }
  });
  shape('tree', () => {
    post(0, 0, 0, 2.4, .24, .2, [.42, .33, .25], 4);
    cone(4.1, 6.6, 2.4, 6, k => k % 2 ? [.3, .53, .25] : [.26, .48, .23], () => ({tint: 1})); cone(4.1, 2, 2.4, 6, [.2, .4, .2], () => ({tint: 1, from: [0, 0, 5]}));
  });
  shape('conifer', () => { post(0, 0, 0, 1.2, .18, .18, [.4, .32, .25], 3); cone(1, 9.5, 1.05, 6, k => k % 2 ? [.16, .36, .22] : [.13, .31, .19], () => ({tint: 1})); });
  const PINK = [1, .58, .66], LEG = [.9, .34, .45], INK = [.2, .1, .12];
  const body = (z, lift) => { const back = [0, -.42, z - .06], front = [0, .36, z + lift], ring = [[0, 0, z + .2], [.19, 0, z - .14], [-.19, 0, z - .14]];
    ring.forEach((p, k) => { const q = ring[(k + 1) % 3]; tri(back, p, q, PINK, {from: [0, 0, z]}); tri(front, p, q, PINK, {from: [0, 0, z]}); }); };
  shape('flamingo', () => {                            // standing: sixteen triangles
    quad([0, -.04, 0], [0, .04, 0], [0, .04, .74], [0, -.04, .74], LEG, {from: [5, 0, 0]}); quad([-.04, 0, 0], [.04, 0, 0], [.04, 0, .74], [-.04, 0, .74], LEG, {from: [0, -5, 0]});
    body(.9, .04);
    quad([0, .26, .9], [0, .38, .92], [0, .5, 1.46], [0, .41, 1.48], PINK, {from: [5, 0, 0]}); quad([-.045, .32, .9], [.045, .32, .9], [.045, .46, 1.47], [-.045, .46, 1.47], PINK, {from: [0, -5, 0]});
    tri([0, .41, 1.5], [0, .5, 1.44], [0, .64, 1.28], INK, {from: [5, 0, 0]}); tri([-.04, .45, 1.47], [.04, .45, 1.47], [0, .64, 1.28], INK, {from: [0, 0, 9]});
  });
  shape('flier', () => {                               // in the air: neck and legs stretched out, the wing tips black
    body(0, 0);
    quad([-.035, .3, .02], [.035, .3, .02], [.03, 1.02, .02], [-.03, 1.02, .02], PINK); tri([-.04, 1.02, .02], [.04, 1.02, .02], [0, 1.2, -.03], INK);
    quad([-.03, -.38, 0], [.03, -.38, 0], [.03, -1.2, 0], [-.03, -1.2, 0], LEG);
    for (const s of [-1, 1]) { quad([s * .12, .22, .02], [s * .12, -.22, .02], [s * .68, -.2, .02, .55], [s * .66, .14, .02, .55], PINK); tri([s * .66, .14, .02, .55], [s * .68, -.2, .02, .55], [s * 1.18, -.14, .02, 1.1], INK); }
  });
  const VERT = `#version 300 es
precision highp float;
in vec3 a_pos; in vec3 a_nor; in vec3 a_col; in vec2 a_how;
in vec3 i_at; in vec3 i_how; in vec4 i_col;
uniform mat4 u_m; uniform vec3 u_sun; uniform vec2 u_light; uniform vec4 u_set;
out vec3 v_col;
void main() {
  float turn = i_how.x, phase = i_how.z; vec3 at = i_at, p = a_pos; bool hide = false;
  if (u_set.z > .5) {                                  // a flamingo: below 1 it is in the air. The one that stands is not drawn then, and the one that flies only then
    float w = phase < 0. ? 2. : fract(u_set.x / ${CYCLE.toFixed(1)} + phase) / ${ALOFT.toFixed(2)};
    if (u_set.z < 1.5) hide = w < 1.;
    else { hide = w >= 1.; float a = w * 6.2831853, up = sin(w * 3.14159265);
      vec2 f = vec2(sin(turn), cos(turn)), r = vec2(f.y, -f.x);
      at.xy += (f * sin(a) + r * (1. - cos(a))) * 38. * u_set.w; at.z += (15. * up * up + .6) * u_set.w; turn += a;      // once round, up and down again, back to where it stood
      p.z += sin(u_set.x * 9. + phase * 60. + i_at.x) * a_how.y * .5; }
  }
  float c = cos(turn), s = sin(turn), size = i_how.y * u_set.y;
  vec3 q = vec3(p.x * c + p.y * s, p.y * c - p.x * s, p.z), n = vec3(a_nor.x * c + a_nor.y * s, a_nor.y * c - a_nor.x * s, a_nor.z);
  v_col = mix(a_col, a_col * i_col.rgb, a_how.x) * (u_light.x + u_light.y * max(dot(n, u_sun), 0.));
  gl_Position = hide ? vec4(2., 2., 2., 1.) : u_m * vec4(at + q * size, 1.);
}`, FRAG = `#version 300 es
precision mediump float;
in vec3 v_col; out vec4 o;
void main() { o = vec4(v_col, 1.); }`;
  const LIGHT = {day: [.62, .5], dawn: [.5, .32], dusk: [.34, .2], night: [.13, .04]};      // all round, and from the sun. At night a white tank is as dark as the roof it stands on
  const STRIDE = 28, store = Object.fromEntries(KINDS.map(k => { const b = new ArrayBuffer(Math.ceil(MOST[k] * few) * STRIDE); return [k, {f: new Float32Array(b), b: new Uint8Array(b), n: 0, list: [], sent: -1}]; }));
  const M = new Float32Array(16);
  let gl = null, program = null, vaos = {}, buffers = [], where = {}, cost = 0, began = performance.now(), filled = 0;
  const make = g => {
    gl = g; const shader = (type, text) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s)); return s; };
    program = gl.createProgram(); gl.attachShader(program, shader(gl.VERTEX_SHADER, VERT)); gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    for (const n of ['u_m', 'u_sun', 'u_light', 'u_set']) where[n] = gl.getUniformLocation(program, n);
    const shapes = gl.createBuffer(); buffers = [shapes];
    const at = (name, size, type, norm, stride, offset, per) => { const i = gl.getAttribLocation(program, name); if (i < 0) return; gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, size, type, norm, stride, offset); gl.vertexAttribDivisor(i, per); };
    gl.bindBuffer(gl.ARRAY_BUFFER, shapes); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(mesh), gl.STATIC_DRAW);
    vaos = Object.fromEntries(KINDS.map(k => {       // the same mesh for all, and for each kind its own list of places
      const v = gl.createVertexArray(), each = gl.createBuffer(); buffers.push(each); gl.bindVertexArray(v);
      gl.bindBuffer(gl.ARRAY_BUFFER, shapes); at('a_pos', 3, gl.FLOAT, false, 44, 0, 0); at('a_nor', 3, gl.FLOAT, false, 44, 12, 0); at('a_col', 3, gl.FLOAT, false, 44, 24, 0); at('a_how', 2, gl.FLOAT, false, 44, 36, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, each); gl.bufferData(gl.ARRAY_BUFFER, store[k].f.byteLength, gl.DYNAMIC_DRAW);
      at('i_at', 3, gl.FLOAT, false, STRIDE, 0, 1); at('i_how', 3, gl.FLOAT, false, STRIDE, 12, 1); at('i_col', 4, gl.UNSIGNED_BYTE, true, STRIDE, 24, 1);
      store[k].sent = -1; return [k, [v, each]]; }));
    gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null);
  };
  const drop = () => { if (gl && program) { try { gl.deleteProgram(program); Object.values(vaos).forEach(([v]) => gl.deleteVertexArray(v)); buffers.forEach(b => gl.deleteBuffer(b)); } catch { /* the graphics memory is gone already */ } } program = gl = null; vaos = {}; };

  /* ---------- what is in sight ---------- */
  let origin = null, key = '', due = 0, total = 0, said = -1, wired = false, reach = 0, painted = 0, builtMonth = 0;
  const mx = lon => (lon + 180) / 360, my = lat => .5 - Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)) / (2 * Math.PI);
  const running = () => ready && L.on && map.getZoom() >= FROM && !document.hidden;
  const rest = () => calm || L.still;
  const ground = (lon, lat) => map.queryTerrainElevation([lon, lat]) ?? 0;
  const put = (kind, item, x, y, z, turn, size, phase, c) => {
    const s = store[kind]; if (s.n >= Math.ceil(MOST[kind] * few)) return;
    const o = s.n * 7; s.f[o] = x; s.f[o + 1] = y; s.f[o + 2] = z; s.f[o + 3] = turn; s.f[o + 4] = size; s.f[o + 5] = phase; s.b.set(c, s.n * STRIDE + 24); s.b[s.n * STRIDE + 27] = 255; s.list[s.n++] = item;
  };
  /* Fills the lists for the graphics chip with what is near the middle of the map: the nearest first, as many as there is room for (fewer when the map is slow). */
  const build = () => {
    due = 0; if (!running()) return clear();
    if (!data) { load(); return; }
    if (!map.isSourceLoaded('ground') || map.isZooming()) return soon(400);
    const c = map.getCenter(), z = map.getZoom(), s = season(), share = SPEED.share;
    reach = Math.min(2600, Math.max(700, 78271.5 * Math.cos(c.lat * Math.PI / 180) / 2 ** z * Math.max(innerWidth, innerHeight) * .75));      // not much farther than the eye sees at this zoom
    const kx = Math.cos(c.lat * Math.PI / 180) / METRE, ky = 1 / METRE, away = (lon, lat) => Math.hypot((lon - c.lng) * kx, (lat - c.lat) * ky);
    const now = [Math.round(c.lng * kx / (reach / 6)), Math.round(c.lat * ky / (reach / 6)), Math.round(reach / 100), share, s.month, version].join();
    if (now === key) return;
    key = now; builtMonth = s.month; const t = performance.now();
    if (s.month !== painted) paint();                    // a new month may be a new season: the lake changes its colour
    if (!origin || Math.hypot(mx(c.lng) - origin[0], my(c.lat) - origin[1]) / origin[2] > 6000) origin = [mx(c.lng), my(c.lat), 1 / (40075016.686 * Math.cos(c.lat * Math.PI / 180))];
    const [ox, oy, k] = origin, X = lon => (mx(lon) - ox) / k, Y = lat => (oy - my(lat)) / k, most = kind => Math.max(1, Math.round(Math.ceil(MOST[kind] * few) * share));
    const every = Math.round(1 / share), kept = n => n % every === 0;      // when the map is slow: every second one, or every fourth, and always the same ones
    const nearest = (list, kind) => list.filter(x => kept(x.n)).map(x => [away(x.lon, x.lat), x]).filter(x => x[0] < reach).sort((a, b) => a[0] - b[0]).slice(0, most(kind)).map(x => x[1]);
    for (const q of Object.values(store)) { q.n = 0; q.list.length = 0; }
    for (const h of nearest(heaters, 'heater')) put('heater', h, X(h.lon), Y(h.lat), h.z + .05, h.turn, 1, 0, [255, 255, 255]);
    const trees = data.trees.filter(x => kept(x.n)).map(x => [away(x.lon, x.lat), x]).filter(x => x[0] < reach).sort((a, b) => a[0] - b[0]);
    for (const [, x] of trees) {
      const kind = x.k === 1 || x.k === 3 ? 'palm' : x.k === 2 ? 'conifer' : 'tree'; if (store[kind].n >= most(kind)) continue;
      if (Number.isNaN(x.z)) x.z = ground(x.lon, x.lat);
      const r = rnd(Math.round(x.lon * 1e6) ^ Math.round(x.lat * 1e6)), g = 215 + r() * 40;
      put(kind, x, X(x.lon), Y(x.lat), x.z, r() * 6.283, .78 + r() * .5, 0, [g * (.88 + r() * .12), g, g * (.85 + r() * .15)]);
    }
    if (s.beach) {
      const sets = [];
      for (const row of data.rows) {
        if (row.box[0] > c.lng + reach / kx || row.box[2] < c.lng - reach / kx || row.box[1] > c.lat + reach / ky || row.box[3] < c.lat - reach / ky) continue;
        row.z ||= row.pts.map(p => ground(p[0], p[1]));
        let want = STEP / 2, along = 0, n = 0;          // an umbrella every STEP metres along the row, the sea on its right
        for (let i = 0; i + 1 < row.pts.length; i++) {
          const [ax, ay] = row.pts[i], [bx, by] = row.pts[i + 1], dx = (bx - ax) * kx, dy = (by - ay) * ky, d = Math.hypot(dx, dy);
          for (; d > 0 && want <= along + d; want += STEP) { const f = (want - along) / d, lon = ax + (bx - ax) * f, lat = ay + (by - ay) * f, far = away(lon, lat);
            if (far < reach && kept(n++)) sets.push([far, {kind: 'umbrella', lon, lat, beach: row.beach}, row.z[i] + (row.z[i + 1] - row.z[i]) * f, Math.atan2(dy, -dx)]); }
          along += d;
        }
      }
      for (const [, item, high, turn] of sets.sort((a, b) => a[0] - b[0]).slice(0, most('umbrella'))) put('umbrella', item, X(item.lon), Y(item.lat), high + .05, turn, 1, 0, CLOTH[item.beach % CLOTH.length]);
    }
    const lake = data.items.find(x => x.kind === 'lake' && x.first);
    if (s.birds && lake && away(lake.lon, lake.lat) < reach * 1.5 + 2000) {
      data.birds.forEach((b, i) => {
        if (!kept(i) || store.flamingo.n >= most('flamingo') || away(b.group.lon, b.group.lat) > reach * 1.5) return;       // a group comes and goes as one
        if (Number.isNaN(b.group.z)) b.group.z = ground(b.group.lon, b.group.lat);
        const x = X(b.lon), y = Y(b.lat), tone = [255, 225 + (i * 37 % 30), 235 + (i * 53 % 20)];
        put('flamingo', b, x, y, b.group.z + .05, b.turn, b.size, b.phase, tone);
        if (b.phase >= 0) put('flier', b, x, y, b.group.z + .05, b.turn, b.size, b.phase, tone);
      });
    }
    total = KINDS.reduce((a, kind) => a + (kind === 'flier' ? 0 : store[kind].n), 0); filled++;
    L.last = {...L.last, built: performance.now() - t, reach: Math.round(reach), ...Object.fromEntries(KINDS.map(kind => [kind, store[kind].n]))};
    told(); map.triggerRepaint();
  };
  const soon = (ms = 250) => { if (!due && running()) due = setTimeout(build, ms); };
  const clear = () => { if (total || key) { for (const q of Object.values(store)) { q.n = 0; q.list.length = 0; } total = 0; key = ''; told(); } };
  const told = () => { const n = running() && data ? total : -1; if (n === said || n >= 0 && said >= 0 && Math.abs(n - said) <= Math.max(3, said * .15)) return; said = n; rows(); };      // the number in the row, when it has changed enough to be worth it
  Object.defineProperty(L, 'count', {get: () => running() && data ? total : '', enumerable: true});      // what is drawn now; nothing while nothing is

  const layer = {id: 'life', type: 'custom', slot: 'middle', renderingMode: '3d',
    onAdd(m, g) { try { make(g); } catch (e) { program = null; console.warn('Map: life', e); } },
    onRemove() { drop(); },
    render(g, matrix) {
      L.frames++;
      if (!running() || !total || !origin) return;
      if (!program || g !== gl || g.isContextLost()) { if (g.isContextLost()) return; try { drop(); make(g); } catch { return; } }
      const t = performance.now(), [ox, oy, k] = origin, m = matrix, [amb, sun] = LIGHT[preset()] || LIGHT.day, z = map.getZoom(), f = Math.max(0, Math.min(1, (z - 15) / 2.5)), time = rest() ? 7 : (t - began) / 1000 % 3600;
      for (let i = 0; i < 4; i++) { M[i] = m[i] * k; M[4 + i] = -m[4 + i] * k; M[8 + i] = m[8 + i] * k; M[12 + i] = m[i] * ox + m[4 + i] * oy + m[12 + i]; }      // metres round the origin to the screen, as in 3d/cars.js
      g.useProgram(program); g.uniformMatrix4fv(where.u_m, false, M); g.uniform3f(where.u_sun, .3, -.42, .86); g.uniform2f(where.u_light, amb, sun);
      g.enable(g.DEPTH_TEST); g.depthMask(true); g.disable(g.BLEND); g.disable(g.CULL_FACE);
      for (const kind of KINDS) {                      // seven orders at most: each shape once for all of its kind
        const q = store[kind]; if (!q.n) continue;
        const [vao, each] = vaos[kind], big = BIG[kind][0] + (BIG[kind][1] - BIG[kind][0]) * f;
        if (q.sent !== filled) { q.sent = filled; g.bindBuffer(g.ARRAY_BUFFER, each); g.bufferSubData(g.ARRAY_BUFFER, 0, q.b, 0, q.n * STRIDE); }      // their places: only when the view has changed
        g.uniform4f(where.u_set, time, big, kind === 'flamingo' ? 1 : kind === 'flier' ? 2 : 0, big / BIG.flier[1]);
        g.bindVertexArray(vao); g.drawArraysInstanced(g.TRIANGLES, SHAPES[kind][0], SHAPES[kind][1], q.n);
      }
      g.bindVertexArray(null); g.bindBuffer(g.ARRAY_BUFFER, null);
      cost = cost * .95 + (performance.now() - t) * .05; L.last = {...L.last, ms: cost};
      if (store.flier.n && !rest()) { SPEED.moved(); map.triggerRepaint(); }      // only flamingos move. Without them, or with reduced motion, the map comes to rest
    }};

  /* ---------- pools, lake and boats: plain layers of the map ---------- */
  const POOL = {day: ['#35b9d6', 0, 0], dawn: ['#3cc3dc', .45, .3], dusk: ['#4bd6e8', .8, .55], night: ['#5fe6f2', 1, .8]};      // colour, how much it shines by itself, how strong the glow round it is
  const paint = () => {
    if (!L.on || !ready || !map.getLayer('life-pools')) return;
    const [colour, shine, halo] = POOL[preset()] || POOL.day, s = season(); painted = s.month;
    map.setPaintProperty('life-pools', 'fill-color', colour); map.setPaintProperty('life-pools', 'fill-emissive-strength', shine); map.setPaintProperty('life-glow', 'line-opacity', halo);
    const plain = chosenLook === 'miniature';            // over the satellite's picture the lake shines through: that picture is of some other day
    map.setPaintProperty('life-lake', 'fill-color', s.salt ? '#f4f0e6' : '#62aac4'); map.setPaintProperty('life-lake', 'fill-opacity', plain ? 1 : s.salt ? .6 : .45);
    // The boats keep the light that the map gives them. A shine of their own at night would be one more property to set, and for a `model` layer Mapbox answers that by reading every boat anew
    // Fewer boats when the map is slow. Only when that share has changed: to Mapbox "no filter" set again is a change, for which it reads all boats anew, and this runs with every change of light
    const keep = Math.round(SPEED.share * 4), filter = keep < 4 ? ['<', ['%', ['get', 'i'], 4], keep] : null;
    if (JSON.stringify(map.getFilter('life-boats') ?? null) !== JSON.stringify(filter)) map.setFilter('life-boats', filter);
  };
  /* Hands the pools, the lakes and the boats to the map: once when the file has come, and again after a change of look. */
  let supplied = false;
  const areas = () => {
    if (!L.on || !ready || !data || !map.getSource('life-pools')) return;
    if (supplied) return paint();
    const n = data.pools.length, lakes = data.lakes.length;
    map.getSource('life-pools').setData(collection(data.pools.map((r, i) => feature('Polygon', [[...r, r[0]]], {i}))));
    map.getSource('life-lake').setData(collection(data.lakes.map((r, i) => feature('Polygon', [[...r, r[0]]], {i: n + i}))));
    map.getSource('life-boats').setData(collection(data.boats.map((b, i) => { const s = b.long / (b.sail ? 12 : 20);      // the models are 12 and 20 m long (3d/ride.js)
      return feature('Point', [b.lon, b.lat], {i: n + lakes + i, model: b.sail ? 'ship-sail' : 'ship-small', scale: [s, s, s], turn: [0, 0, b.way]}); })));
    supplied = true; paint();
  };
  const sync = () => { if (ready && map.getLayer('life')) map.setLayoutProperty('life', 'visibility', L.on ? 'visible' : 'none'); };       // the layer of our own is not among `ids`: the map cannot be asked what lies under the mouse in it
  EXTRAS.push(add => {
    const empty = collection([]), three = k => ['array', 'number', 3, ['get', k]];
    for (const id of ['life-pools', 'life-lake', 'life-boats']) map.getSource(id) || map.addSource(id, {type: 'geojson', data: empty, attribution: CREDIT});
    for (const m of ['ship-sail', 'ship-small']) { try { if (!map.hasModel(m)) map.addModel(m, here(`models/${m}.glb`)); } catch { /* 3d/ride.js has added it */ } }
    add({id: 'life-lake', slot: 'bottom', type: 'fill', source: 'life-lake', minzoom: FROM, paint: {'fill-color': '#62aac4', 'fill-opacity': 1, 'fill-emissive-strength': .15}});
    add({id: 'life-glow', slot: 'middle', type: 'line', source: 'life-pools', minzoom: FROM, paint: {'line-color': '#7df0f7', 'line-width': ['interpolate', ['linear'], ['zoom'], 15, 3, 18, 12], 'line-blur': ['interpolate', ['linear'], ['zoom'], 15, 3, 18, 10], 'line-opacity': 0, 'line-emissive-strength': 1}});
    add({id: 'life-pools', slot: 'middle', type: 'fill', source: 'life-pools', minzoom: FROM, paint: {'fill-color': POOL.day[0], 'fill-emissive-strength': 0}});
    add({id: 'life-boats', slot: 'middle', type: 'model', source: 'life-boats', minzoom: FROM, layout: {'model-id': ['get', 'model']}, paint: {'model-scale': three('scale'), 'model-rotation': three('turn'), 'model-cast-shadows': false, 'model-receive-shadows': true}});
    add(layer); map.setLayerZoomRange('life', FROM, 24); sync();
    key = ''; for (const x of data?.trees || []) x.z = NaN; for (const r of data?.rows || []) r.z = null; for (const b of data?.birds || []) b.group.z = NaN;       // a new look: the ground is asked again
    supplied = false; areas(); paint(); soon();
    if (wired) return; wired = true;
    for (const t of ['moveend', 'idle']) map.on(t, () => { if (L.on && !data && ready && map.getZoom() >= LOAD) load(); soon(); });
    map.on('webglcontextrestored', () => { program = null; });
    map.on('click', e => {                               // after the page's own: what is drawn in our own layer is found here, the nearest within 16 pixels of where it stands
      if (!$('#card').hidden && performance.now() - areaAt > 200 || !running() || !total) return;      // a flamingo stands on the lake: the click has just found the lake, and now finds the bird
      let best = null, near = 16;
      for (const kind of KINDS) { if (kind === 'flier') continue; const q = store[kind];
        for (let i = 0; i < q.n; i++) { const x = q.list[i], p = map.project([x.lon, x.lat]), d = Math.hypot(p.x - e.point.x, p.y - e.point.y); if (d < near) { near = d; best = x; } } }
      if (best) CARDS.life(best);
    });
  });
  const glowBefore = glow; glow = () => { glowBefore(); paint(); if (running()) map.triggerRepaint(); };       // the page calls glow() whenever the light changes

  /* ---------- what a click says ---------- */
  const OSM = '© OpenStreetMap contributors, ODbL';
  let areaAt = -Infinity;
  CARDS.life = x => {
    const s = season(), tree = ['Tree', 'Palm', 'Conifer', 'Palm'][x.k];
    if (x.kind === 'pool' || x.kind === 'lake') areaAt = performance.now();
    if (x.kind === 'pool') card('Swimming pool', 'Its place and its outline are real', [['Drawn', 'the blue, and the glow at night'], ['Outline', OSM]], 'Whether there is water in it today, nobody told the map.');
    else if (x.kind === 'lake') card(x.first ? 'Larnaca salt lake' : 'Salt lake', s.salt ? 'Drawn as salt, as from June to October' : 'Drawn as water, as from November to May', [
      ['Flamingos', !x.first ? null : s.birds ? `${data.birds.length} drawn, in groups, from November to March` : 'none drawn: they are drawn from November to March'], ['Outline', OSM]],
      'By the calendar, not by a measurement: nobody told the map how much water stands in the lake today, and nobody counted the birds. The lake fills with the winter rain and dries to a crust of salt in summer; flamingos spend the winter on it.');
    else if (x.kind === 'boat') card(x.sail ? 'Sailing boat' : 'Motor boat', 'Drawn, not a real boat', [['Where', 'at a pier that OpenStreetMap has'], ['Pier', OSM]], 'Nobody tracks this boat, and it has no name: which berths are taken, and by what, is made up. Ships that report their position are in the layer "Ships".');
    else if (x.kind === 'heater') card('Solar water heater', 'Drawn, not observed', [['Where', x.of > 1 ? `${x.of} on this block of flats` : 'one on this flat roof'], ['Faces', 'south']],
      'Nobody counted the heaters on this roof. The building is real; the tank and the two panels are drawn for the eye, on most flat roofs of houses and small blocks. The same roof always has the same ones.');
    else if (x.kind === 'umbrella') card('Umbrella and sunbeds', 'Drawn, not observed', [['Where', 'a sandy beach within 300 m of a hotel'], ['When', 'from May to October'], ['Beach and hotel', OSM]], 'The rows are drawn for the eye: nobody counted the umbrellas of this beach.');
    else if (x.kind === 'flamingo') card('Flamingo', 'Drawn, not observed', [['Where', 'the salt lake of Larnaca'], ['When', 'from November to March']], `One of ${data.birds.length} drawn birds. Nobody counted the flamingos for this map, and none of these is where a real one stands.`);
    else card(tree, 'A tree stands here; its shape is drawn', [['Kind', x.k === 3 ? 'a palm, says OpenStreetMap' : x.k === 2 ? 'a conifer, says OpenStreetMap' : x.k === 1 ? 'drawn as a palm because it stands by the sea in Larnaca, Limassol or Paphos: our guess' : 'not known: drawn as a broad-leaved tree'], ['Place', OSM]],
      'Its height and its shape are drawn for the eye.');
  };

  document.addEventListener('speed-changed', () => { if (!L.lost) L.note = note(); key = ''; paint(); soon(); rows(); });
  document.addEventListener('visibilitychange', () => { if (running()) { map.triggerRepaint(); soon(); } });
  // Midnight in Cyprus is on a whole UTC hour. Neither a moving map nor a night-to-night forecast step guarantees idle or a change of light.
  const checkMonth = () => { if (running() && data && builtMonth !== month()) soon(0); };
  document.addEventListener('forecast-time', checkMonth);
  const nextHour = () => setTimeout(() => { checkMonth(); nextHour(); }, 3600000 - Date.now() % 3600000);
  nextHour();
  L.start = () => { sync(); key = ''; if (ready && map.getZoom() >= LOAD) load(); areas(); HOUSES.roofless = true; housesSoon(); soon(50); };       // switched on: the roofs are looked at again, the houses are not built again
  $('.layers').addEventListener('click', () => setTimeout(() => { sync(); if (!L.on) { clear(); heaters = []; } }));
  /* for the tests, and for the console: what is drawn now, and what the file holds */
  L.list = () => Object.fromEntries(KINDS.map(k => [k, store[k].list.slice(0, store[k].n).map(x => ({...x, group: undefined}))]));
  L.file = () => data && {pools: data.pools.length, trees: data.trees.length, rows: data.rows.length, boats: data.boats.length, lakes: data.lakes.length, birds: data.birds.length, osm: data.osm};
  L.look = () => { key = ''; build(); return key !== ''; };       // true when it could look: the ground under the things must be there
  L.triangles = () => KINDS.reduce((a, k) => a + store[k].n * SHAPES[k][1] / 3, 0);
  L.shapes = Object.fromEntries(KINDS.map(k => [k, SHAPES[k][1] / 3]));
  rows();
}
