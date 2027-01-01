/* Every district with its own look (task M17). The small houses of the page (`housesWork` in cyprus-3d.html) take on the look of their place.
   The look is A GUESS FROM THE PLACE, never a picture of the house: the row and every card say so.

   What is known about a house: its outline, height and kind (`type` of Mapbox Streets, in memory only), the height of the ground under it, whether Mapbox draws
   industrial land round it, whether it stands inside one of the two rings of walls of 3d/models.json, and whether it stands on the ground of 3d/districts.json.
   The rules, the first that fits (`rule()` below; there is no list of single buildings anywhere):

     0  on the ground of 3d/districts.json             no look at all: a plain block, no windows, nothing of ours on or round it. That ground is the UN buffer zone
                                                       and military land on both sides of it (OpenStreetMap); the file does not say which is which, and no card opens there
     1  higher than 40 m                               tower: glass in bands between slabs, a flat roof
     2  an industrial kind, or on industrial land      shed: sheet metal, a low gable, a wide door, no windows
        (and no home, church or school)
     3  inside the walls of Nicosia or Famagusta       walled: warm sandstone, low tiled roofs, tall shutters in green and blue, a wooden bay window over the street
     4  the ground is 500 m or more above the sea      mountain: grey and brown stone, steep tiled roofs, a wooden balcony
     5  flats, a hotel, or 9.5 m (three floors) and up flats: a balcony with an awning on every floor, the ground floor open on columns with cars under it
     6  everything else                                plain: white and ochre, a low tiled or a flat roof as before, a yard wall

   The same rules on both sides of the buffer zone. A church, a mosque, a school and the like wear the colours of their district and nothing more.
   Colours come from the house's number: they differ a little from house to house and are the same for the same house every time.

   What costs what. Mapbox's engine paints windows on the walls (no triangles) and builds the roofs: a flat roof is about 17 triangles for a house, any other roof about 50.
   So every roof that was a rim (`parapet`) before is flat now, and that pays for what is built here: balconies, awnings, bay windows, yard walls, columns, cars, doors.
   All of these are small boxes in one source of their own, `districts`, drawn by a second `building` layer in one go, about 13 triangles a box. They stand only near the
   middle of the map (NEAR metres, at most MOST houses, times SPEED.share). docs/cyprus-3d/districts-report.md has the numbers. */
{
  const HIGH = 500, TOWER = 40, FLOORS3 = 9.5, NEAR = 400, MOST = SMALL ? 500 : 1500, MOVED = 70, LOAD = 14, RIDGE = 5.2, RISE = 2.2;
  const NOTE = 'the look is a guess from the place, not a picture of the house', CREDIT = 'Ground where houses stay plain: © OpenStreetMap contributors, ODbL';
  const HOMES = new Set(['building', 'yes', 'residential', 'apartments', 'detached', 'house', 'terrace', 'bungalow', 'semidetached_house', 'dormitory', 'hotel', 'retail', 'commercial', 'office', 'farm']);
  const FLATS = new Set(['apartments', 'dormitory', 'hotel']);
  const SHEDS = new Set(['industrial', 'warehouse', 'factory', 'manufacture', 'hangar', 'depot', 'storage', 'barn', 'farm_auxiliary', 'cowshed', 'stable', 'sty', 'shed']);
  /* walls, roofs and shutters of each look; a house takes one of each by its number. `window`: the share of a bay and of a floor that is window; `unit`: metres from window to window */
  const KINDS = HOUSES.kinds = {
    walled: {name: 'House inside the old walls', rule: 'it stands inside a ring of old city walls', drawn: 'warm sandstone, a low tiled roof, tall shutters in green or blue, a wooden bay window over the street',
      wall: ['#e2c48f', '#d9b981', '#e8cfa0', '#d6b27c', '#ecd9b0', '#dcc08c', '#efe2c4', '#f3ecdc', '#f6f1e6'], tile: ['#c4714c', '#cf8158', '#b9643f', '#c97a55'], flat: ['#d9ccb2', '#d2c4a8'],
      pane: ['#2f6b4f', '#3b6e8f', '#1f5a66', '#4a7a3f', '#2b5d8a', '#356a5c'], door: '#6b4a2e', window: [.3, .72], unit: 2.7, floor: 3.5, wood: ['#7a5232', '#8b5e3c', '#6e4a2c', '#2f6b4f', '#3b6e8f']},
    mountain: {name: 'Mountain village house', rule: 'the ground under it is 500 m or more above the sea', drawn: 'grey or brown stone, a steep tiled roof, a wooden balcony',
      wall: ['#9a9186', '#8c7d6a', '#a59682', '#857564', '#b09a7c', '#93826d', '#a89a8c', '#b8a07a'], tile: ['#9c4f35', '#a9583a', '#8f4630', '#b06042'], flat: ['#b3aa9b', '#a89f90'],
      pane: ['#4a3424', '#3d2c20', '#574030'], door: '#4a3424', window: [.38, .5], unit: 3, floor: 3.1, wood: ['#6e4a2c', '#7a5232', '#5f3f26', '#8b5e3c']},
    plain: {name: 'House of the plain and the coast', rule: 'it is low, below 500 m and outside the old walls', drawn: 'white or ochre walls, a low tiled or a flat roof, a yard wall',
      wall: ['#f4efe4', '#efe6d2', '#f7f3ea', '#e8c98a', '#e2bb76', '#f1e2bd', '#ecd9a6', '#f2ead9'], tile: ['#c4714c', '#cf8158', '#b9643f', '#a9583a', '#c97a55'], flat: ['#d8cfc1', '#cfc6b8', '#e2dacc', '#c9c3ba'],
      door: '#7a5a41', window: [.45, .5], unit: 3.2, floor: 3.3},
    flats: {name: 'Block of flats', rule: 'it is a block of flats or a hotel, or has three floors or more', drawn: 'pale walls, a flat roof, a balcony with an awning on every floor above a dark ground floor on columns, with cars',
      wall: ['#efece6', '#e9e4da', '#f3f0ea', '#dfd9cf', '#e6dfd2', '#f0e9dc', '#e3dccb'], flat: ['#cfc9be', '#c6c0b5', '#d6d0c6'], door: '#6a6e72', window: [.55, .52], unit: 3.4, floor: 3.1,
      awning: ['#b5694f', '#5f8aa0', '#d2b26a', '#6f9378', '#c9c2b2', '#9a6f78', '#e6dcc3', '#8a8f86'], car: ['#c0392b', '#2c3e50', '#e8eaeb', '#7f8c8d', '#2a73a8', '#d8d2c2', '#3a3f44']},
    tower: {name: 'Tower', rule: 'it is higher than 40 m', drawn: 'bands of glass between slabs, a flat roof',
      wall: ['#e8e6e1', '#dcdad4', '#f0eeea', '#d3d6d8'], flat: ['#8f959a', '#9aa0a5'], pane: ['#6f9bb5', '#5d8aa6', '#7fa8bd', '#4f7f9c', '#86a9b3'], door: '#5a6066', window: [1, .7], unit: 3.2, floor: 3.6},
    shed: {name: 'Shed', rule: 'it is of an industrial kind, or stands on industrial land', drawn: 'sheet metal, a low gable, a wide door, no windows',
      wall: ['#b9c0c4', '#a9b3b8', '#c9c6bb', '#9fb0a6', '#b4a999', '#8fa3b3', '#c2c7c9'], door: '#4d5358'},
  };
  const BARE = {wall: '#d9d2c4', top: '#d2cbbd'};          // rule 0: a plain block
  const L = LAYERS.districts = {name: 'Houses by district', ids: ['districts'], colour: '#d9b07c', note: NOTE, items: [], count: undefined, lost: false};
  let on = true, ground = null, walls = null, asked = null, stale = true, at = null, key = '', urls = [], counts = {}, sentPlain = false; const kept = new Map();
  Object.defineProperty(L, 'on', {get: () => on, set(v) { on = !!v; stale = true; HOUSES.made = ''; if (!on) { L.count = undefined; empty(); } if (ready) { load(); housesSoon(); } }, enumerable: true});
  const empty = () => { key = ''; at = null; map?.getSource?.('districts')?.setData(collection([])); };

  /* ---------- the same number for the same house, always ---------- */
  const hash = (id, salt = 0) => { let x = Math.imul((id % 4294967296 ^ Math.floor(id / 4294967296) ^ Math.imul(salt + 1, 0x9E3779B9)) | 0, 0x85EBCA6B); x ^= x >>> 13; x = Math.imul(x, 0xC2B2AE35); x ^= x >>> 16; return (x >>> 0) / 4294967296; };
  const shades = new Map();                                // a colour a little lighter or darker, one of five steps: at most 4 in 100 either way
  const shade = (hex, h) => { const step = Math.floor(h * 5), k = hex + step; let c = shades.get(k);
    if (!c) { const f = 1 + (step - 2) * .02; c = '#' + [1, 3, 5].map(i => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * f))).toString(16).padStart(2, '0')).join(''); shades.set(k, c); }
    return c; };
  const pick = (list, id, salt) => shade(list[Math.floor(hash(id, salt) * list.length)], hash(id, salt + 40));

  /* ---------- where the old walls are, and the ground without a look ---------- */
  const inside = (x, y, ring) => { let is = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const p = ring[i], q = ring[j]; if (p[1] > y !== q[1] > y && x < (q[0] - p[0]) * (y - p[1]) / (q[1] - p[1]) + p[0]) is = !is; } return is; };
  /* The same for 6,000 houses at once: the edges as plain numbers, four to an edge. A point is inside if a line from it to the east crosses an odd number of them. */
  const crossed = (x, y, e) => { let is = false; for (let k = 0; k < e.length; k += 4) { const b = e[k + 1], d = e[k + 3]; if (b > y !== d > y && x < (e[k + 2] - e[k]) * (y - b) / (d - b) + e[k]) is = !is; } return is; };
  const edges = (rings, keep = () => true) => { const e = []; for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (keep(r[j], r[i])) e.push(r[j][0], r[j][1], r[i][0], r[i][1]); return Float64Array.from(e); };
  /* A ring of walls in 3d/models.json is many pieces of wall, bank and slope. Seen from their middle, the outermost corner in every three degrees gives the line round the town. */
  const ringOf = w => {
    const pts = (w.parts || []).flatMap(p => p.rings.flat()); if (pts.length < 12) return null;
    const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length, k = Math.cos(cy * Math.PI / 180), far = [];
    for (const p of pts) { const dx = (p[0] - cx) * k, dy = p[1] - cy, i = Math.floor((Math.atan2(dy, dx) + Math.PI) / (2 * Math.PI) * 120) % 120, d = dx * dx + dy * dy; if (!(far[i]?.d >= d)) far[i] = {d, p}; }
    const ring = far.filter(Boolean).map(x => x.p), xs = ring.map(p => p[0]), ys = ring.map(p => p[1]);
    return ring.length > 8 ? {ring, edges: edges([ring]), box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]} : null;
  };
  const walled = (x, y) => walls.some(w => x >= w.box[0] && x <= w.box[2] && y >= w.box[1] && y <= w.box[3] && crossed(x, y, w.edges));
  /* tools/districts.py: areas of rings of whole numbers. They are found by squares of a hundredth of a degree */
  const read = d => {
    const [lon0, lat0] = d.origin, u = d.unit, cells = new Map();
    if (![lon0, lat0, u].every(Number.isFinite) || !(u > 0) || !Array.isArray(d.plain) || !d.plain.length) throw Error('not the file of tools/districts.py');
    let entries = 0;
    for (const area of d.plain) {
      const rings = area.map(r => { if (!Array.isArray(r) || r.length < 6 || r.length % 2 || !r.every(Number.isSafeInteger)) throw Error('a broken outline in 3d/districts.json');
        let x = r[0], y = r[1]; const pts = [[lon0 + x * u, lat0 + y * u]]; for (let i = 2; i < r.length; i += 2) pts.push([lon0 + (x += r[i]) * u, lat0 + (y += r[i + 1]) * u]); return pts; });
      let w = 180, s = 90, e = -180, n = -90; for (const r of rings) for (const [x, y] of r) { if (x < w) w = x; if (x > e) e = x; if (y < s) s = y; if (y > n) n = y; }
      // A damaged delta must not turn a small local index into billions of cells.
      entries += (Math.floor(e*100)-Math.floor(w*100)+1) * (Math.floor(n*100)-Math.floor(s*100)+1);
      if (!rings.length || !(w < e && s < n) || w < 31 || e > 36 || s < 33 || n > 37 || entries > 250000) throw Error('invalid district extent');
      const a = {rings, w, s, e, n};
      for (let i = Math.floor(w * 100); i <= Math.floor(e * 100); i++) for (let j = Math.floor(s * 100); j <= Math.floor(n * 100); j++) { const k = i * 100000 + j; cells.get(k)?.push(a) || cells.set(k, [a]); }
    }
    return cells;
  };
  /* One outline of the file has 1,537 corners and runs across the whole island. So for each square, once: of each area only the edges that a line to the east from a point in
     that square can cross (those in its band from south to north that do not end west of it). In a town that leaves a few dozen of them. */
  const squares = new Map();
  const square = key => { let q = squares.get(key); if (q) return q;
    const west = Math.floor(key / 100000) / 100, south = key % 100000 / 100, north = south + .01; q = [];
    for (const a of ground.get(key) || []) { const e = edges(a.rings, (p, r) => !(p[1] < south && r[1] < south || p[1] > north && r[1] > north || p[0] < west && r[0] < west)); if (e.length) q.push({a, e}); }
    squares.set(key, q); return q; };
  const bare = (x, y) => { for (const {a, e} of square(Math.floor(x * 100) * 100000 + Math.floor(y * 100))) if (x >= a.w && x <= a.e && y >= a.s && y <= a.n && crossed(x, y, e)) return true; return false; };
  /* Both files are asked for when the map first comes near with the row on. Until both are there, and if one fails, the houses keep the look they had before this task. */
  const load = () => { if (!on || asked || !ready || map.getZoom() < LOAD) return;
    asked = Promise.all([get('3d/districts.json'), get('3d/models.json')]).then(([d, m]) => {
      const rings = (m.walls || []).map(ringOf).filter(Boolean); if (!rings.length) throw Error('no walls in 3d/models.json');
      ground = read(d); squares.clear(); kept.clear(); walls = rings; L.lost = false; L.note = NOTE; stale = true; HOUSES.made = ''; housesSoon(); rows();
    }).catch(() => { ground = walls = null; L.lost = true; L.note = 'not available: the houses look as before'; rows(); setTimeout(() => { asked = null; }, 60000); });
  };
  L.start = load;

  /* ---------- the rules ---------- */
  /* What a house is, from plain facts: its number, Mapbox's properties, where its middle is, the height of the ground, the area of the box round it, and whether it stands on industrial land */
  const rule = (p, x, y, height, industry) => {
    const type = p.type ?? 'building', home = HOMES.has(type);
    if (bare(x, y)) return '';
    if (p.height > TOWER) return 'tower';
    if (SHEDS.has(type) || industry && type === 'building') return 'shed';
    if (walled(x, y)) return 'walled';
    if (height >= HIGH) return 'mountain';
    if (home && (FLATS.has(type) || p.height >= FLOORS3)) return 'flats';
    return 'plain';
  };
  const roofRise = (tiles, high) => tiles ? Math.max(0, Math.min(RISE, RIDGE - high)) : 0;
  const look = (id, p, x, y, height, box, industry) => {
    const style = rule(p, x, y, height, industry), high = p.height, part = p.min_height > 0, home = HOMES.has(p.type ?? 'building'), K = KINDS[style];
    if (!style) return {style, tiles: false, windows: false, open: false, home: false, rise: 0, props: {look: 'bare', roof: 'flat', wall: BARE.wall, top: BARE.top}};
    const small = high < 9 && box < 700;
    // a tiled roof: inside the walls and in the plain as before this task (six in seven of the small low houses); in the mountains every house that is not a hall or a tall block
    const tiles = style === 'mountain' ? high < 12.5 && box < 900 : style === 'walled' || style === 'plain' ? small && id % 7 > 0 : false;
    const open = style === 'flats' && home && !part && high >= FLOORS3 && box >= 80;      // a block on columns
    const roof = style === 'shed' ? 'gabled' : !tiles ? 'flat' : style === 'walled' ? 'hipped' : (style === 'mountain') === !!(id % 3) ? 'gabled' : 'hipped';      // in the mountains two in three are gables, in the plain one in three, as before this task
    const wall = pick(K.wall, id, 1), top = style === 'shed' ? shade(wall, .1) : pick(tiles ? K.tile : K.flat, id, 2);
    /* The map has most village houses 3 m high, and a tiled roof that must fit into 3 m leaves no wall to see. So the roof of a low house is drawn on top of its walls:
       its ridge comes to RIDGE metres, at most RISE metres above what the map says. The card says so. Nothing is added to a flat roof or to a house of two floors. */
    const rise = roofRise(tiles, high);
    const props = {look: style, roof, wall, top};
    if (K.pane) props.pane = pick(K.pane, id, 3);
    return {style, tiles, windows: style !== 'shed', open, home: home || style === 'shed', rise, props};      // `home`: something may stand on its walls. Not on a church or a school
  };
  L.rule = rule; L.look = look;

  /* ---------- the small things round a house: boxes ---------- */
  /* Everything is measured in metres from the house's first corner: x to the east, y to the north. `ring` is the outline, closed. */
  const build = (h, out, taken) => {
    const {id, look: l, ring, low, middle, high} = h, K = KINDS[l.style], x0 = ring[0][0], y0 = ring[0][1], kx = Math.cos(y0 * Math.PI / 180) / METRE, ky = 1 / METRE;
    const pts = ring.slice(0, -1).map(([x, y]) => [(x - x0) * kx, (y - y0) * ky]), n = pts.length; if (n < 3) return;
    let area = 0, long = 0, at = 0, cx = 0, cy = 0;
    for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n], d = Math.hypot(b[0] - a[0], b[1] - a[1]); area += a[0] * b[1] - b[0] * a[1]; cx += a[0]; cy += a[1]; if (d > long) { long = d; at = i; } }
    if (long < 3.5) return; cx /= n; cy /= n;
    const a = pts[at], b = pts[(at + 1) % n], ux = (b[0] - a[0]) / long, uy = (b[1] - a[1]) / long, turn = area > 0 ? 1 : -1, nx = uy * turn, ny = -ux * turn;       // along the longest wall, and out of the house
    const lonlat = ([x, y]) => [Math.round((x0 + x / kx) * 1e7) / 1e7, Math.round((y0 + y / ky) * 1e7) / 1e7];
    const add = (corners, from, to, c) => { const r = corners.map(lonlat); r.push(r[0]); out.push({type: 'Feature', id, geometry: {type: 'Polygon', coordinates: [r]}, properties: {from: Math.round(Math.max(0, from) * 100) / 100, to: Math.round(Math.max(.5, to) * 100) / 100, c}}); };
    /* a box on the longest wall: from `s` to `e` metres along it, `deep` metres out of the wall (and a hand's width into it, so that no gap shows) */
    const onWall = (s, e, deep, from, to, c) => add([[a[0] + ux * s - nx * .12, a[1] + uy * s - ny * .12], [a[0] + ux * e - nx * .12, a[1] + uy * e - ny * .12], [a[0] + ux * e + nx * deep, a[1] + uy * e + ny * deep], [a[0] + ux * s + nx * deep, a[1] + uy * s + ny * deep]], from, to, c);
    const r = k => hash(id, 10 + k), top = middle + high;
    if (l.style === 'walled' && high >= 5.5) {              // a bay window of wood over the street, on the upper floor
      const wide = Math.min(3.2, long * .45), s = (long - wide) * (.25 + r(0) * .5), floor = Math.min(3.4, high * .5);
      onWall(s, s + wide, 1, middle + floor, Math.min(top - .4, middle + floor + 2.5), pick(K.wood, id, 4));
    } else if (l.style === 'mountain' && high >= 3 && high < 12.5) {      // a wooden balcony along the upper floor; on a house of one floor, a porch at half its height
      const wide = Math.min(7, long * .7), s = (long - wide) / 2, floor = high >= 8.5 ? high * 2 / 3 : high >= 5 ? high * .5 : 1.5;
      onWall(s, s + wide, 1.2, middle + floor, middle + floor + 1, pick(K.wood, id, 4));
    } else if (l.style === 'shed') {                        // a wide door
      const wide = Math.min(6, long * .4), s = (long - wide) * (.2 + r(0) * .6);
      onWall(s, s + wide, .25, low, middle + Math.min(4.2, high * .75), K.door);
    } else if (l.style === 'plain' && high < 9 && h.box < 700) {       // a yard wall: out from a corner of the longest wall, and back along it. Not where the yard would lie on a neighbour
      const D = 3.6 + r(1) * 1.6, far = Math.min(12, long), t = .3, flip = r(2) < .5, s0 = flip ? long : 0, dir = flip ? -1 : 1, P = (s, d) => [a[0] + ux * (s0 + dir * s) + nx * d, a[1] + uy * (s0 + dir * s) + ny * d];
      if (![P(0, D), P(far / 2, D), P(far, D), P(far / 2, D / 2)].some(p => taken(lonlat(p), id)))
        add([P(0, 0), P(0, D), P(far, D), P(far, D - t), P(t, D - t), P(t, 0)], low, middle + 1.5, shade(l.props.wall, 0));
    } else if (l.style === 'flats' && !l.part) {
      const floors = Math.max(1, Math.round(high / K.floor)), fh = high / floors, wide = long * .72, s = (long - wide) / 2, awning = pick(K.awning, id, 5), rail = shade(l.props.wall, 0), under = Math.min(3.2, fh);
      for (let f = 1; f < floors; f++) {
        const z = middle + f * fh;
        onWall(s, s + wide, 1.3, z, z + 1, rail); onWall(s, s + wide, 1.5, z + fh - .75, z + fh - .5, awning);
      }
      if (!l.open) return;
      /* The open ground floor. The block itself stays whole, because the plain layer `blocks` stands inside every house and would fill the gap. So the ground floor is
         wrapped in a dark band, a hand's width outside the walls, with four columns in front of it at the corners that lie farthest out, and one or two cars that stand half under the block */
      add(pts.map(([x, y]) => [cx + (x - cx) * 1.012 + Math.sign(x - cx) * .04, cy + (y - cy) * 1.012 + Math.sign(y - cy) * .04]), low, middle + under, '#4f5357');
      const ends = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([sx, sy]) => pts.reduce((best, p) => (p[0] - cx) * (ux * sx + nx * sy) + (p[1] - cy) * (uy * sx + ny * sy) > (best[0] - cx) * (ux * sx + nx * sy) + (best[1] - cy) * (uy * sx + ny * sy) ? p : best));
      for (const p of new Set(ends)) { const d = Math.hypot(cx - p[0], cy - p[1]) || 1, qx = p[0] - (cx - p[0]) / d * .25, qy = p[1] - (cy - p[1]) / d * .25;
        add([[qx - .4, qy - .4], [qx + .4, qy - .4], [qx + .4, qy + .4], [qx - .4, qy + .4]], low, middle + under + .05, rail); }
      for (let c = 0; c < (long > 14 ? 2 : 1); c++) { const s = long * (c ? .64 : .16) + r(3 + c) * 1.5, m = [a[0] + ux * (s + .9) + nx * .9, a[1] + uy * (s + .9) + ny * .9];       // nose in
        add([[-.9, -2.1], [.9, -2.1], [.9, 2.1], [-.9, 2.1]].map(([p, q]) => [m[0] + ux * p + nx * q, m[1] + uy * p + ny * q]), middle - .2, middle + 1.4, pick(K.car, id, 6 + c)); }
    }
  };

  /* ---------- cyprus-3d.html asks this whenever it builds the houses ---------- */
  HOUSES.district = mid => {
    if (!on || !ground || !walls) return null;
    const k = Math.cos(mid.lat * Math.PI / 180), moved = !at || Math.hypot((mid.lng - at[0]) * k, mid.lat - at[1]) / METRE > MOVED;
    /* Mapbox's industrial land in sight, in memory only. It is asked for when the first house needs it: most of the times that the page looks at the houses nothing is new,
       and then nothing is asked */
    let land = null;
    const lands = () => { land = []; let found = []; try { found = map.querySourceFeatures('streets', {sourceLayer: 'landuse', filter: ['==', ['get', 'class'], 'industrial']}); } catch { /* no such tiles yet */ }
      for (const f of found) { if (f.properties?.class !== 'industrial' || !f.geometry) continue;
        for (const polygon of f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates : []) {
          let w = 180, s = 90, e = -180, n = -90; for (const [x, y] of polygon[0]) { if (x < w) w = x; if (x > e) e = x; if (y < s) s = y; if (y > n) n = y; } land.push({polygon, w, s, e, n}); } } };
    const industry = (x, y) => { if (!land) lands(); for (const a of land) if (x >= a.w && x <= a.e && y >= a.s && y <= a.n && inside(x, y, a.polygon[0]) && !a.polygon.slice(1).some(r => inside(x, y, r))) return true; return false; };
    const all = [], n = {}; let seen = 0;
    return {
      due: stale || moved,                                 // the houses are the same, but the middle of the map has moved: the small things are found again, Mapbox is not handed the houses again
      look(id, p, x, y, height, box) {
        // The page looks at the same houses again and again while the map moves: what a house looks like is worked out once and kept, as long as nothing about it has changed
        const industrial = (p.type ?? 'building') === 'building' && industry(x, y), part = p.min_height > 0;
        let l = kept.get(id);
        if (!l || l.at[0] !== x || l.at[1] !== y || l.at[2] !== p.height || l.at[3] !== (height >= HIGH) ||
            l.at[4] !== p.type || l.at[5] !== industrial || l.at[6] !== box || l.part !== part) {
          l = look(id, p, x, y, height, box, industrial); l.part = part; l.at = [x, y, p.height, height >= HIGH, p.type, industrial, box];
          if (kept.size > 40000) kept.clear(); kept.set(id, l);
        }
        n[l.style || 'none'] = (n[l.style || 'none'] || 0) + 1; return l; },
      add(id, l, ring, away, low, middle, high, box, w, s, e, nn) { seen++; if (away / METRE <= NEAR + 40) all.push({id, look: l, ring, away: away / METRE, low, middle, high, box, w, s, e, n: nn}); },      // only what is near can have something round it, or be the neighbour of such a house
      *done() {
        const share = SPEED?.share ?? 1, most = Math.round(MOST * share), cells = new Map(), out = [];
        for (const h of all) for (let i = Math.floor(h.w * 4000); i <= Math.floor(h.e * 4000); i++) for (let j = Math.floor(h.s * 4000); j <= Math.floor(h.n * 4000); j++) { const c = i * 1000000 + j; cells.get(c)?.push(h) || cells.set(c, [h]); }
        const taken = ([x, y], but) => (cells.get(Math.floor(x * 4000) * 1000000 + Math.floor(y * 4000)) || []).some(h => h.id !== but && x >= h.w && x <= h.e && y >= h.s && y <= h.n);
        yield;
        let near = all.filter(h => h.away <= NEAR && h.look.home && h.look.style); if (near.length > most) near = near.sort((p, q) => p.away - q.away).slice(0, most);
        let i = 0;
        for (const h of near) { build(h, out, taken); if (!(++i & 63)) yield; }
        counts = n; L.count = seen - (n.none || 0); stale = false; at = [mid.lng, mid.lat];
        const sum = out.length + ' ' + out.reduce((s, f) => s + f.geometry.coordinates[0][0][0] + f.geometry.coordinates[0][0][1] + f.properties.to / 1e4, 0).toFixed(7);
        if (sum === key && sentPlain === !!HOUSES.plain) return; key = sum; sentPlain = !!HOUSES.plain; yield;
        const source = map.getSource('districts'); if (!source) { key = ''; return; }
        if (HOUSES.plain) source.setData(collection(out));   // this browser's worker cannot read an address of the browser's own: see HOUSES.plain in the page
        else { const text = []; for (let j = 0; j < out.length; j += 200) { text.push((j ? ',' : '') + out.slice(j, j + 200).map(f => JSON.stringify(f)).join(',')); yield; }
          const url = URL.createObjectURL(new Blob(['{"type":"FeatureCollection","features":[', ...text, ']}'], {type: 'application/json'})); urls.push(url); source.setData(url);
          while (urls.length > 2) URL.revokeObjectURL(urls.shift()); }
        L.boxes = out.length;
      }};
  };
  L.counts = () => counts;                                  // how many houses of each look the last time, for tests/cyprus-3d/districts-measure.js

  /* ---------- the layer, the row, the card ---------- */
  let districtClose;
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && districtClose?.isConnected && !$('#card').hidden) districtClose.click();
  });
  EXTRAS.push(add => {
    map.getSource('districts') || map.addSource('districts', {type: 'geojson', data: collection([]), maxzoom: 14, buffer: 64, tolerance: .05, attribution: CREDIT});      // as the source `houses`
    add({id: 'districts', slot: 'middle', type: 'building', source: 'districts', minzoom: 14, layout: {'building-base': ['get', 'from'], 'building-height': ['get', 'to'], 'building-roof-shape': 'flat', 'building-facade': false},
      paint: {'building-color': ['to-color', ['get', 'c'], '#b8a994'], 'building-ambient-occlusion-intensity': .5, 'building-cast-shadows': false}});
    key = ''; at = null; stale = true;                      // a new look of the map: it has forgotten the boxes
    if (L.wired) return; L.wired = true;
    for (const t of ['moveend', 'idle']) map.on(t, load);
    document.addEventListener('speed-changed', () => { stale = true; housesSoon(); });
    map.on('click', e => {                                  // after the page's own and everybody else's: a click that found nothing else finds the house
      if (!on || !ground || !$('#card').hidden || !map.getLayer('blocks') || map.getZoom() < HOUSES.from) return;
      // The rendered house can completely cover its block. Use the style actually drawn,
      // not a second classification of a possibly clipped outline on the tile edge.
      const house = map.queryRenderedFeatures(e.point, {layers: ['houses']}).find(f => f.properties.look);
      if (house) {
        const {look, high, tiles, to} = house.properties;
        if (look === 'bare') return;
        const rise = roofRise(tiles, high), height = to > 1 && map.queryTerrainElevation(e.lngLat) != null ? to - high - rise : null;
        return CARDS.districts({p: {height: high}, style: look, height, rise});
      }
      const f = map.queryRenderedFeatures(e.point, {layers: ['blocks']})[0]; if (!f) return;
      let w = 180, s = 90, ee = -180, n = -90; for (const [ring] of f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates) for (const [x, y] of ring) { if (x < w) w = x; if (x > ee) ee = x; if (y < s) s = y; if (y > n) n = y; }
      const x = (w + ee) / 2, y = (s + n) / 2, mid = map.getCenter(), land = HOUSES.district(mid);
      const ring = f.geometry.type === 'Polygon' ? f.geometry.coordinates[0] : f.geometry.coordinates[0][0];
      const samples = ring.map(c => map.queryTerrainElevation(c)), height = samples.reduce((a,b) => a + (b ?? 0), 0) / samples.length;
      const l = land?.look(f.id ?? 0, f.properties, x, y, height, (ee - w) * Math.cos(mid.lat * Math.PI / 180) * (n - s) / METRE ** 2);
      CARDS.districts({p: f.properties, style: l?.style ?? '', height: samples.every(Number.isFinite) ? height : null, rise: l?.rise});
    });
  });
  CARDS.districts = h => { const K = KINDS[h.style]; if (!K) return;       // on the ground of rule 0 nothing opens
    card(K.name, 'The look is a guess from the place, not a picture of this house', [['Why this look', K.rule], ['Drawn by that rule', K.drawn], ['Height', h.p.height != null ? `${h.p.height} m, as the map has it` + (h.rise ? `. The tiled roof is drawn on top of these low walls, ${h.rise.toFixed(1)} m more` : '') : null],
      ['Ground', h.height == null ? 'not available' : `${Math.round(h.height)} m above the sea`], ['Outline and height', '© Mapbox © OpenStreetMap']],
    'Real: where the house stands, its outline and its height. Guessed: its colours, roof, windows and everything on its walls. They follow from a few rules about the place, the same on both sides of the UN buffer zone, and nobody looked at this house. The colour comes from the building\'s number, so it is the same every time.');
    districtClose = $('#card .close'); };
  rows();
}
