/* Cars on the roads near the middle of the map: many where a road is busy, slow where it is jammed. NOT ONE OF THEM IS A REAL CAR. Mapbox's live traffic says for each
   stretch of road how much it is slowed down (low, moderate, heavy, severe) and what kind of road it is. Everything else here is our guess: how fast cars drive on such a
   road, how many pass in an hour, how that changes over the day, how many are vans, lorries and mopeds, and their colours. The row and the card say so.
   The lines are read in memory only, as the houses are: nothing of Mapbox's goes into a file.
   In countries that drive on the left Mapbox turns its traffic lines round, so that one `line-offset` fits the whole world. A line here runs against the cars on it
   (seen on the real tiles on 30 December 2026: next to each line of a divided road, the other half lies on the line's left). So each line is turned round first.
   All cars are drawn in eight orders to the graphics chip, however many there are: a layer of our own with one small mesh of four shapes, each drawn once for every car of its kind. docs/cyprus-3d/cars-report.md has the numbers. */
{
  const NOTE = 'drawn from how busy the roads are, not real cars';
  const FROM = 15, MOST = SMALL ? 150 : 400, REACH = 1300, LEAST = 150;
  const L = LAYERS.cars = {name: 'Cars', on: true, ids: ['cars-roads', 'cars'], colour: '#f2c14e', note: NOTE, now: () => Date.now(), frames: 0, most: MOST};
  /* GUESSED. A kind of road: km/h when it is free, cars an hour in one lane at a busy hour, share of lorries, what the card calls it */
  const ROADS = {motorway: [100, 1100, .12, 'motorway'], motorway_link: [60, 450, .1, 'motorway slip road'], trunk: [65, 800, .08, 'trunk road'], trunk_link: [45, 350, .06, 'slip road'], primary: [50, 650, .05, 'main road'],
    primary_link: [40, 300, .04, 'slip road'], secondary: [45, 450, .04, 'secondary road'], tertiary: [40, 300, .03, 'local main road'], link: [35, 200, .03, 'link road'], street: [30, 90, .01, 'street']};
  /* GUESSED. Mapbox's word for the traffic: share of the free speed, and of the cars an hour. A jam moves fewer cars than a full road, but they stand closer */
  const JAM = {low: [1, 1], moderate: [.6, 1.25], heavy: [.33, 1.3], severe: [.12, 1.1]};
  /* GUESSED. How busy a road without a jam is at each hour of the day in Cyprus, as a share of the busiest hour. "Low" is all that Mapbox says at four in the morning and at noon */
  const HOURS = [.08, .05, .04, .04, .06, .15, .45, .85, 1, .85, .8, .85, .9, .9, .85, .85, .9, 1, .95, .8, .6, .45, .3, .15];
  const KINDS = ['Car', 'Van', 'Lorry', 'Moped'], HALF = [2.15, 2.65, 3.9, .95];                 // half the length, in metres
  const PAINT = [[[236, 236, 232], 5], [[196, 200, 205], 4], [[122, 127, 134], 3], [[38, 40, 44], 3], [[36, 62, 110], 1.5], [[150, 34, 30], 1.5], [[88, 108, 96], .6], [[190, 160, 110], .6], [[230, 190, 60], .3]];
  const paint = () => { let r = Math.random() * 19.5; for (const [c, w] of PAINT) if ((r -= w) < 0) return c; return PAINT[0][0]; };
  const bigger = z => z <= 14.8 ? 3 : z < 16.4 ? 3 - (z - 14.8) / 1.6 * 1.65 : z < 17.5 ? 1.35 - (z - 16.4) / 1.1 * .25 : 1.1;      // as the buses in 3d/ride.js: a miniature, larger from afar
  const hour = () => { const [h, m] = new Date(L.now()).toLocaleTimeString('en-GB', {timeZone: 'Asia/Nicosia', hour: '2-digit', minute: '2-digit', hour12: false}).split(':').map(Number), a = h % 24;
    return HOURS[a] + (HOURS[(a + 1) % 24] - HOURS[a]) * m / 60; };

  /* ---------- the lines of the traffic, turned into roads ---------- */
  let origin = null, stale = false, chains = [], signed = '', roads = [], total = 0, reach = 0, middle = [0, 0], chosenAt = 0, due = 0, scale = 1.35, busy = 1;
  const mx = lon => (lon + 180) / 360, my = lat => .5 - Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)) / (2 * Math.PI);
  const lonOf = X => (origin[0] + X * origin[2]) * 360 - 180, latOf = Y => Math.atan(Math.sinh(Math.PI * (1 - 2 * (origin[1] - Y * origin[2])))) * 180 / Math.PI;
  /* the parts of a line inside a tile: a line that crosses the edge of a tile is in both tiles, and would be a road twice */
  const clip = (pts, [x0, y0, x1, y1]) => {
    if (pts.every(([x, y]) => x >= x0 && x <= x1 && y >= y0 && y <= y1)) return [pts];
    const out = []; let cur = null;
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1], [bx, by] = pts[i], dx = bx - ax, dy = by - ay; let t0 = 0, t1 = 1;
      for (const [p, q] of [[-dx, ax - x0], [dx, x1 - ax], [-dy, ay - y0], [dy, y1 - ay]]) {
        if (p === 0) { if (q < 0) t1 = -1; } else if (p < 0) t0 = Math.max(t0, q / p); else t1 = Math.min(t1, q / p);
      }
      if (t0 >= t1) { cur = null; continue; }
      if (!cur || t0 > 0) out.push(cur = [t0 > 0 ? [ax + dx * t0, ay + dy * t0] : pts[i - 1]]);
      cur.push(t1 < 1 ? [ax + dx * t1, ay + dy * t1] : pts[i]); if (t1 < 1) cur = null;
    }
    return out;
  };
  /* Reads the lines in sight. True if there is something new. A road in pieces, one from each tile, becomes one road again where a piece ends and exactly one of the same
     kind goes on, nearly straight. */
  const read = () => {
    const c = map.getCenter();
    if (!origin || Math.hypot(mx(c.lng) - origin[0], my(c.lat) - origin[1]) / origin[2] > 4000) origin = [mx(c.lng), my(c.lat), 1 / (40075016.686 * Math.cos(c.lat * Math.PI / 180))];
    const [ox, oy, k] = origin, cx = (mx(c.lng) - ox) / k, cy = (oy - my(c.lat)) / k, tiles = new Map(), near = [];
    for (const f of map.querySourceFeatures('traffic', {sourceLayer: 'traffic', filter: ['all', ['!=', ['get', 'closed'], 'yes'], ['in', ['get', 'class'], ['literal', Object.keys(ROADS)]]]})) {
      const t = f.tile, id = t ? `${t.z}/${t.x}/${t.y}` : '';
      if (t && !tiles.has(id)) { const n = 2 ** t.z; tiles.set(id, [(t.x / n - ox) / k, (oy - (t.y + 1) / n) / k, ((t.x + 1) / n - ox) / k, (oy - t.y / n) / k]); }
      const box = tiles.get(id); if (box && (box[0] > cx + REACH || box[2] < cx - REACH || box[1] > cy + REACH || box[3] < cy - REACH)) continue;      // a tile too far away: its lines are not even looked at
      if (ROADS[f.properties?.class] && JAM[f.properties.congestion]) near.push([f, box, id]);          // "unknown": no line on the map, and no cars
    }
    const sign = [near.length, ox, oy, ...new Set(near.map(x => x[2]))].join();
    if (sign === signed && !stale) return false;                                 // nothing new in sight
    signed = sign; stale = false;
    const cell = (X, Y) => Math.round((ox + X * k) * 4e7) + ',' + Math.round((oy - Y * k) * 4e7), pieces = [];
    // while new tiles come in, an old larger one may still lie over them: the larger one is used, the smaller ones wait
    const over = id => { let [z, x, y] = id.split('/').map(Number); while (z-- > 6) { x >>= 1; y >>= 1; if (tiles.has(`${z}/${x}/${y}`)) return true; } return false; };
    for (const [f, box, id] of near) {
      const g = f.geometry, kind = g?.type, cls = f.properties.class; if (kind !== 'LineString' && kind !== 'MultiLineString' || id && over(id)) continue;
      for (const line of kind === 'LineString' ? [g.coordinates] : g.coordinates) {
        const pts = line.map(([lon, lat]) => [(mx(lon) - ox) / k, (oy - my(lat)) / k]);
        if (pts.every(([x, y]) => x > cx + REACH || x < cx - REACH || y > cy + REACH || y < cy - REACH)) continue;
        for (const part of box ? clip(pts, box) : [pts]) {
          if (part.length < 2) continue;
          part.reverse();                                                        // against the line: see the top of this file
          const a = part[0], b = part.at(-1); let len = 0; for (let i = 1; i < part.length; i++) len += Math.hypot(part[i][0] - part[i - 1][0], part[i][1] - part[i - 1][1]);
          if (len > .5) pieces.push({pts: part, len, cls, jam: f.properties.congestion, key: cell(...a) + '>' + cell(...b) + ':' + part.length, two: false, next: null, prev: null});
        }
      }
    }
    // which pieces begin where: within a metre, because two tiles round the same point a little differently
    const starts = new Map(), slot = (x, y) => (Math.round(x) + 50000) * 100000 + Math.round(y) + 50000, close = (p, q) => Math.abs(p[0] - q[0]) < .8 && Math.abs(p[1] - q[1]) < .8;
    for (const p of pieces) { const s = slot(...p.pts[0]); starts.get(s)?.push(p) || starts.set(s, [p]); }
    const from = pt => { const out = []; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const p of starts.get(slot(pt[0] + i, pt[1] + j)) || []) if (close(p.pts[0], pt)) out.push(p); return out; };
    const way = (p, end) => { const a = end ? p.pts.at(-2) : p.pts[0], b = end ? p.pts.at(-1) : p.pts[1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
    for (const p of pieces) { p.after = from(p.pts.at(-1)); p.two = p.after.some(q => close(q.pts.at(-1), p.pts[0])); }      // the same road the other way: it has two directions
    const fits = new Map();
    for (const p of pieces) {
      const d = way(p, true); let best = null, score = .5;
      for (const q of p.after) { if (q === p || q.cls !== p.cls || q.two !== p.two || close(q.pts.at(-1), p.pts[0])) continue; const e = way(q, false), s = d[0] * e[0] + d[1] * e[1]; if (s > score) { score = s; best = q; } }
      if (best) { p.out = best; if (!(fits.get(best)?.[1] >= score)) fits.set(best, [p, score]); }
    }
    for (const [q, [p]] of fits) if (p.out === q) { p.next = q; q.prev = p; }
    const done = new Set(); chains = [];
    for (const first of [...pieces.filter(p => !p.prev), ...pieces]) {             // those with a beginning first; what is left then are rings
      if (done.has(first)) continue;
      const X = [], Y = [], S = [], spans = []; let s = 0, flow = 0, lorries = 0;
      for (let p = first; p && !done.has(p); p = p.next) {
        done.add(p); const [free, cars, share] = ROADS[p.cls], [slow, more] = JAM[p.jam], begin = s;
        p.pts.forEach(([x, y], i) => {
          if (!i && X.length) return;
          if (X.length) { const px = X.at(-1), py = Y.at(-1), d = Math.hypot(x - px, y - py), n = Math.ceil(d / 18);      // a point every 18 m at least: the ground is asked for at each
            for (let j = 1; j <= n; j++) { X.push(px + (x - px) * j / n); Y.push(py + (y - py) * j / n); S.push(s + d * j / n); } s += d; } else { X.push(x); Y.push(y); S.push(0); }
        });
        spans.push({key: p.key, cls: p.cls, jam: p.jam, v: free * slow / 3.6, from: begin, to: s}); flow += (s - begin) * cars * more / 3600; lorries = share;
      }
      if (s < 12) continue;
      const one = !first.two, lanes = one && /^(motorway|trunk|primary)$/.test(first.cls) ? 2 : 1;                            // GUESSED: two lanes on one-way main roads, one everywhere else
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (let i = 0; i < X.length; i++) { x0 = Math.min(x0, X[i]); x1 = Math.max(x1, X[i]); y0 = Math.min(y0, Y[i]); y1 = Math.max(y1, Y[i]); }
      // to the left of the way they drive: a lane's half width on a road with two directions, the middle of a one-way street, both lanes of a one-way main road
      chains.push({X, Y, S, Z: new Float32Array(X.length).fill(NaN), spans, len: s, flow: flow / s * (lanes > 1 ? 1.6 : 1), lanes, side: lanes > 1 ? [1.75, -1.75] : [one ? 0 : 1.6], lorries, cls: first.cls, box: [x0, y0, x1, y1],
        calm: spans.every(p => p.jam === 'low')});
    }
    return true;
  };

  /* Chooses the roads round the middle of the map, as far out as the cars last, and puts the cars that are there on them again. */
  const spacing = (road, v) => Math.max(v / road.flow, 5.8 * scale / road.lanes);        // metres from one car to the next
  const choose = () => {
    const c = map.getCenter(), [ox, oy, k] = origin, cx = (mx(c.lng) - ox) / k, cy = (oy - my(c.lat)) / k, room = Math.max(1, Math.round(L.most * SPEED.share)), bins = new Float64Array(Math.ceil(REACH / 25));
    scale = bigger(map.getZoom()); busy = hour(); middle = [cx, cy]; chosenAt = performance.now();
    const flowOf = ch => ch.flow * (ch.calm ? busy : Math.max(busy, .7));           // a jam is known to be full of cars, whatever the hour
    const within = chains.filter(ch => ch.box[0] < cx + REACH && ch.box[2] > cx - REACH && ch.box[1] < cy + REACH && ch.box[3] > cy - REACH);
    for (const ch of within) { const f = flowOf(ch); let span = 0;
      for (let i = 1; i < ch.X.length; i++) { while (ch.spans[span].to < ch.S[i] - .01 && span < ch.spans.length - 1) span++;
        const d = Math.hypot((ch.X[i] + ch.X[i - 1]) / 2 - cx, (ch.Y[i] + ch.Y[i - 1]) / 2 - cy); if (d < REACH) bins[Math.floor(d / 25)] += (ch.S[i] - ch.S[i - 1]) / Math.max(ch.spans[span].v / f, 5.8 * scale / ch.lanes); } }
    // as far out as the cars last, and not much farther than the eye sees at this zoom
    const seen = Math.ceil(78271.5 * Math.cos(c.lat * Math.PI / 180) / 2 ** map.getZoom() * Math.max(innerWidth, innerHeight) * 1.2 / 25);
    let sum = 0, r = 0; while (r < bins.length && r < seen && (sum += bins[r]) <= room * .92) r++;
    reach = Math.max(LEAST, r * 25);
    // where each car is: the piece of line it drives on, and how far along it
    const old = new Map(); for (const road of roads) for (const car of road.cars) { const p = road.spans[car.span]; car.d = p.off + car.s - p.from; old.get(p.key)?.push(car) || old.set(p.key, [car]); }
    roads = []; total = 0;
    for (const ch of within) {
      const inside = i => Math.hypot(ch.X[i] - cx, ch.Y[i] - cy) <= reach;
      for (let a = 0; a < ch.X.length; a++) {
        if (!inside(a)) continue;
        let b = a; while (b + 1 < ch.X.length && inside(b + 1)) b++;
        if (ch.S[b] - ch.S[a] >= 20) {
          for (let i = a; i <= b; i++) if (Number.isNaN(ch.Z[i])) ch.Z[i] = map.queryTerrainElevation([lonOf(ch.X[i]), latOf(ch.Y[i])]) ?? 0;
          const s0 = ch.S[a], road = {X: ch.X.slice(a, b + 1), Y: ch.Y.slice(a, b + 1), Z: ch.Z.slice(a, b + 1), S: ch.S.slice(a, b + 1).map(s => s - s0), len: ch.S[b] - s0, lanes: ch.lanes, side: ch.side, lorries: ch.lorries, flow: flowOf(ch), cars: [], due: Math.random(),
            away: Math.min(Math.hypot(ch.X[a] - cx, ch.Y[a] - cy), Math.hypot(ch.X[b] - cx, ch.Y[b] - cy), Math.hypot(ch.X[(a + b) >> 1] - cx, ch.Y[(a + b) >> 1] - cy)),
            spans: ch.spans.filter(p => p.to > s0 && p.from < ch.S[b]).map(p => ({...p, from: Math.max(p.from, s0) - s0, to: Math.min(p.to, ch.S[b]) - s0, off: Math.max(p.from, s0) - p.from}))};
          // A late opposite direction can turn a two-lane one-way road into one lane each way.
          for (const p of road.spans) for (const car of old.get(p.key) || []) if (car.lane < road.lanes && car.d >= p.off - .5 && car.d <= p.off + p.to - p.from + .5 && !car.road) { car.road = road; car.s = Math.min(road.len, Math.max(0, p.from + car.d - p.off)); car.span = road.spans.indexOf(p); car.seg = 0; road.cars.push(car); }
          roads.push(road);
        }
        a = b;
      }
    }
    roads.sort((p, q) => p.away - q.away);                                         // the nearest roads get their cars first
    for (const road of roads) {
      road.cars.sort((p, q) => q.s - p.s); for (const car of road.cars) car.road = null;
      if (total + road.cars.length > room) road.cars.length = Math.max(0, room - total);
      // a car wherever one is missing: the whole road when it is new, nothing when its cars are still there
      const there = road.cars.map(car => car.s).reverse(), added = []; let span = 0, at = 0, s = Math.random() * spacing(road, road.spans[0].v);
      while (s < road.len && total + road.cars.length + added.length < room) {
        while (road.spans[span].to < s && span < road.spans.length - 1) span++;
        const gap = spacing(road, road.spans[span].v); while (at < there.length && there[at] < s) at++;
        if (!(s - there[at - 1] < gap * .9) && !(there[at] - s < gap * .9)) added.push(car(road, s, span));
        s += gap * (.75 + Math.random() * .5);
      }
      if (added.length) { road.cars.push(...added); road.cars.sort((p, q) => q.s - p.s); }
      total += road.cars.length;
    }
    L.last = {...L.last, roads: roads.length, cars: total, reach, busy, chose: performance.now() - chosenAt};
  };
  let made = 0;
  const car = (road, s, span) => {
    const r = Math.random(), kind = r < road.lorries ? 2 : r < road.lorries + .1 ? 1 : r < road.lorries + (road.lanes > 1 || road.spans[span].v > 25 ? .11 : .19) ? 3 : 0, v = road.spans[span].v;
    const colour = kind === 0 ? paint() : kind === 1 ? (Math.random() < .7 ? [238, 238, 234] : paint()) : kind === 2 ? [[200, 60, 40], [40, 80, 150], [235, 235, 230], [60, 120, 80]][Math.floor(Math.random() * 4)] : [[30, 30, 34], [170, 30, 30], [230, 200, 40]][Math.floor(Math.random() * 3)];
    return {id: ++made, kind, colour, s, span, seg: 0, v: v * .9, pace: (.88 + Math.random() * .2) * (kind > 1 ? .92 : 1), lane: road.lanes > 1 && Math.random() < .4 ? 1 : 0, born: performance.now(), dodge: 0, show: 1, x: 0, y: 0, z: 0, hx: 0, hy: 1};
  };
  /* Looks at the lines again when something new may be in sight. Not more often than three times a second, and never while the layer is off or the map is far away. */
  const running = () => ready && L.on && map.getZoom() >= FROM && !document.hidden;
  const look = () => {
    due = 0; if (!running() || !map.getSource('traffic')) return clear();
    if (!map.isSourceLoaded('traffic') || !map.isSourceLoaded('ground') || map.isZooming()) return soon(400);
    const t = performance.now(), fresh = read(); L.last = {...L.last, read: performance.now() - t};
    if (fresh || moved()) { choose(); map.triggerRepaint(); told(); }
  };
  const soon = (ms = 300) => { if (!due && running()) due = setTimeout(look, ms); };
  const moved = () => { const c = map.getCenter(); return !origin || Math.abs(bigger(map.getZoom()) - scale) > .08 || Math.hypot((mx(c.lng) - origin[0]) / origin[2] - middle[0], (origin[1] - my(c.lat)) / origin[2] - middle[1]) > Math.max(40, reach / 5); };
  const clear = () => { if (roads.length || total) { roads = []; total = 0; signed = ''; told(); } };
  let said = -1;
  const told = () => { const n = running() && chains.length ? total : -1; if (n === said || n >= 0 && said >= 0 && Math.abs(n - said) <= Math.max(3, said * .15)) return; said = n; rows(); };      // the number in the row, when it has changed enough to be worth it
  Object.defineProperty(L, 'count', {get: () => running() && chains.length ? total : undefined, enumerable: true});

  /* ---------- driving ---------- */
  /* Where the buses are, ten times a second: a car follows a bus that drives, waits for one that crosses, and goes round one that stands or comes the other way. */
  let blocks = [], blocksAt = 0; const before = new Map();
  const buses = now => {
    blocksAt = now; blocks = []; const b = LAYERS.buses; if (!b?.on || !b.items || !b.where || !origin) return before.clear();
    const [ox, oy, k] = origin, t = b.now(), seen = new Map();
    for (const x of b.items) {
      if (!x.bus || Math.abs(x.lat - latOf(middle[1])) > .03 || Math.abs(x.lon - lonOf(middle[0])) > .03) continue;
      const w = b.where(x, t) || [x.lon, x.lat, x.way || 0], X = (mx(w[0]) - ox) / k, Y = (oy - my(w[1])) / k; if (Math.hypot(X - middle[0], Y - middle[1]) > reach + 60) continue;
      const id = x.gps ? 'g' + x.id : `${x.op?.n} ${x.t} ${x.start}`, was = before.get(id), a = (w[2] || 0) * Math.PI / 180;
      const speed = was && now > was.at ? Math.hypot(X - was.X, Y - was.Y) / (now - was.at) * 1000 : 1, moving = was ? (speed > .4 ? now : was.moving) : now;
      seen.set(id, {X, Y, at: now, moving}); blocks.push({x: X, y: Y, hx: Math.sin(a), hy: Math.cos(a), drives: now - moving < 1500});
    }
    before.clear(); for (const [id, v] of seen) before.set(id, v);
  };
  let px = 0, py = 0, pz = 0;
  const place = (road, c, s) => {                    // the point `s` metres along a road, into px, py, pz
    const S = road.S, last = S.length - 2; let i = Math.min(c.seg, last);
    while (i < last && S[i + 1] < s) i++; while (i > 0 && S[i] > s) i--;
    c.seg = i; const f = Math.min(1, Math.max(0, (s - S[i]) / (S[i + 1] - S[i] || 1)));
    px = road.X[i] + (road.X[i + 1] - road.X[i]) * f; py = road.Y[i] + (road.Y[i + 1] - road.Y[i]) * f; pz = road.Z[i] + (road.Z[i + 1] - road.Z[i]) * f;
  };
  const step = dt => {
    const room = Math.max(1, Math.round(L.most * SPEED.share)), sc = scale;
    for (const road of roads) {
      const cars = road.cars, lead = [Infinity, Infinity];
      for (let i = 1; i < cars.length; i++) if (cars[i].s > cars[i - 1].s) { const c = cars[i]; cars[i] = cars[i - 1]; cars[i - 1] = c; }      // on two lanes one may pass another
      for (let i = 0; i < cars.length; i++) {        // the first car first: each one looks at the one in front of it
        const c = cars[i], spans = road.spans; while (c.span < spans.length - 1 && spans[c.span].to < c.s) c.span++;
        let gap = lead[c.lane] - c.s - HALF[c.kind] * sc, aside = 0, inside = false;
        for (const b of blocks) {
          const dx = b.x - c.x, dy = b.y - c.y; if (dx * dx + dy * dy > 3600 * sc * sc) continue;
          const ahead = dx * c.hx + dy * c.hy, side = dy * c.hx - dx * c.hy, lane = side + c.dodge, dot = Math.abs(b.hx * c.hx + b.hy * c.hy), across = Math.sqrt(1 - Math.min(1, dot * dot)), long = (6 * dot + 1.3 * across) * sc, wide = (1.3 * dot + 6 * across) * sc;
          if (Math.abs(ahead) < long + HALF[c.kind] * sc && Math.abs(side) < wide + .9 * sc) inside = true;      // a bus has come to where the car was put: it is not shown until they are apart
          if (ahead > 0 && Math.abs(lane) < wide + sc && (b.drives ? b.hx * c.hx + b.hy * c.hy > -.5 : dot < .5)) gap = Math.min(gap, ahead - long - HALF[c.kind] * sc);
          else if (Math.abs(ahead) < long + HALF[c.kind] * sc + 10 + c.v * 1.5 && Math.abs(lane) < wide + 2.4 * sc) aside = (lane < 0 ? 1 : -1) * Math.min(1.4 * sc, Math.max(0, wide + 1.35 * sc - Math.abs(lane)));      // `lane`: where the bus is from the car's lane, not from where the car has moved to already
        }
        c.dodge += (aside - c.dodge) * Math.min(1, dt * 4); c.show = Math.min(1, Math.max(0, c.show + (inside ? -6 : 3) * dt));
        const safe = Math.max(0, (gap - 1.2 * sc) / 1.1), want = Math.min(spans[c.span].v * c.pace, safe);
        c.v = Math.min(safe, c.v + Math.max(-7 * dt, Math.min(2.2 * dt, want - c.v)));
        c.s += c.v * dt; lead[c.lane] = c.s - HALF[c.kind] * sc;
        if (blocks.length) { const off = road.side[c.lane] * sc + c.dodge; place(road, c, Math.min(road.len, c.s)); c.x = px - c.hy * off; c.y = py + c.hx * off; }      // where it is now, for the next look at the buses
      }
      while (cars.length && cars[0].s >= road.len) { cars.shift(); total--; }      // at the end of the line
      road.due -= dt;
      if (road.due <= 0) {                           // a new car at its beginning, as often as cars pass on such a road
        const lane = road.lanes > 1 && Math.random() < .4 ? 1 : 0, v = road.spans[0].v, free = Math.min(lead[0], lead[1]) > 7 * sc;
        if (free && total < room) { const c = car(road, 0, 0); c.lane = lane; cars.push(c); total++; }
        road.due = free ? (.75 + Math.random() * .5) / road.flow : .5;
      }
    }
  };

  /* ---------- the drawing ---------- */
  /* Four shapes of a few boxes each, in one mesh. x is to the right, y forwards, z up, in metres. Each corner: place, the way its face looks, the shape, and what it is made of:
     0 paint, 1 glass, 2 tyres and rubber, 3 headlight, 4 tail light, 5 a lorry's load, and flat on the road: 6 the shade under it, 7 the light its headlights throw, 8 the glow of its tail lights, 9 of its headlights.
     The lamps themselves are smaller than a pixel from where the map looks at them: what shows a car at night is the light on the road. */
  const mesh = [], flat = [];
  const face = (kind, part, a, b, c, d) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1;
    for (const p of [a, b, c, a, c, d]) mesh.push(...p, n[0] / l, n[1] / l, n[2] / l, kind, part); };
  const box = (kind, x, y0, y1, z0, z1, sides, top = sides, [front, back, in_] = [0, 0, 0]) => {      // narrower at the top by `front`, `back` and `in_`
    const X = x - in_, Y0 = y0 + back, Y1 = y1 - front, A = [-x, y0, z0], B = [x, y0, z0], C = [x, y1, z0], D = [-x, y1, z0], E = [-X, Y0, z1], F = [X, Y0, z1], G = [X, Y1, z1], H = [-X, Y1, z1];
    face(kind, sides, A, B, F, E); face(kind, sides, C, D, H, G); face(kind, sides, B, C, G, F); face(kind, sides, D, A, E, H); face(kind, top, E, F, G, H);
  };
  const lamps = (kind, y, x0, x1, z0, z1, part) => { for (const s of [-1, 1]) face(kind, part, ...(y > 0 !== s > 0 ? [[s * x0, y, z0], [s * x1, y, z0], [s * x1, y, z1], [s * x0, y, z1]] : [[s * x1, y, z0], [s * x0, y, z0], [s * x0, y, z1], [s * x1, y, z1]])); };
  const pool = (kind, part, x, y0, y1) => { const q = [[-x, y0, -1, -1], [x, y0, 1, -1], [x, y1, 1, 1], [-x, y1, -1, 1]]; for (const i of [0, 1, 2, 0, 2, 3]) flat.push(q[i][0], q[i][1], .3, q[i][2], q[i][3], 0, kind, part); };      // a hand above the road: the ground that Mapbox draws is not as even as the one it tells us
  const ground = (kind, wide, long, beam) => { pool(kind, 6, wide * 1.45, -long * 1.25, long * 1.25); pool(kind, 7, beam, long + .2, long + 10); pool(kind, 8, wide * 1.3, -long - 1.7, -long + .9); pool(kind, 9, wide * 1.3, long - 1, long + 1.6); };
  box(0, .84, -2.05, 2.05, .1, .4, 2); box(0, .88, -2.15, 2.15, .36, .86, 0); box(0, .8, -1.6, .7, .86, 1.44, 1, 0, [.6, .4, .13]); lamps(0, 2.18, .4, .8, .56, .74, 3); lamps(0, -2.18, .42, .82, .58, .76, 4); ground(0, .88, 2.15, 2.4);
  box(1, .92, -2.55, 2.55, .12, .45, 2); box(1, .98, -2.65, 1.9, .42, 2.2, 0); box(1, .96, 1.9, 2.65, .42, 1.2, 0); box(1, .94, 1.9, 2.6, 1.2, 2.12, 1, 0, [.5, 0, .05]); lamps(1, 2.68, .5, .9, .7, .9, 3); lamps(1, -2.68, .6, .95, .7, 1.1, 4); ground(1, .98, 2.65, 2.6);
  box(2, 1.15, -3.8, 3.8, .2, .95, 2); box(2, 1.25, -3.9, 2.05, .95, 3.3, 5); box(2, 1.2, 2.25, 3.9, .7, 2.9, 0); box(2, 1.22, 3.3, 3.95, 1.75, 2.6, 1); lamps(2, 3.94, .65, 1.1, .85, 1.1, 3); lamps(2, -3.93, .8, 1.2, 1, 1.3, 4); ground(2, 1.25, 3.9, 3);
  box(3, .12, -.92, .92, 0, .55, 2); box(3, .25, -.7, .45, .38, .82, 0); box(3, .24, -.4, .05, .82, 1.45, 2); box(3, .14, -.28, .02, 1.45, 1.7, 5); lamps(3, .95, 0, .12, .7, .9, 3); lamps(3, -.95, 0, .1, .55, .7, 4); ground(3, .3, .95, 1.1);
  // where each shape begins in the mesh and how many corners it has: [the car itself, what lies flat on the road]
  const BODY = mesh.length / 8, part = (list, kind, from) => { let a = -1, n = 0; for (let i = 0; i < list.length; i += 8) if (list[i + 6] === kind) { if (a < 0) a = i / 8; n++; } return [from + a, n]; };
  const SHAPES = KINDS.map((_, k) => [part(mesh, k, 0), part(flat, k, BODY)]);
  const VERT = `#version 300 es
precision highp float;
in vec3 a_pos; in vec3 a_nor; in vec2 a_what;
in vec3 i_at; in vec3 i_dir; in vec2 i_how; in vec4 i_col;
uniform mat4 u_m; uniform vec3 u_sun; uniform vec4 u_light;
out vec4 v_col; out vec2 v_uv;
void main() {
  v_uv = vec2(0.); v_col = vec4(0.); gl_Position = vec4(2., 2., 2., 1.);
  vec3 f = normalize(i_dir), r = normalize(vec3(f.y, -f.x, 0.)), u = cross(r, f);
  vec4 p = u_m * vec4(i_at + (r * a_pos.x + f * a_pos.y + u * a_pos.z) * i_how.y, 1.);
  float part = a_what.y, a = i_col.a;
  if (part > 5.5) {
    v_uv = a_nor.xy;
    v_col = part < 6.5 ? vec4(0., 0., 0., .36 * u_light.w * a) : vec4((part < 7.5 ? vec3(1., .9, .66) * .8 : part < 8.5 ? vec3(1., .08, .05) * 1.2 : vec3(1., .97, .85) * 1.4) * u_light.z * a, 0.);
    if (v_col.a + v_col.r > 0.) gl_Position = p;
    return;
  }
  vec3 n = r * a_nor.x + f * a_nor.y + u * a_nor.z;
  vec3 c = part < .5 ? i_col.rgb : part < 1.5 ? vec3(.13, .17, .21) : part < 2.5 ? vec3(.1, .1, .11) : part < 3.5 ? vec3(.95, .93, .82) : part < 4.5 ? vec3(.7, .1, .08) : vec3(.88, .88, .85);
  c *= u_light.x + u_light.y * max(dot(n, u_sun), 0.);
  if (part > 2.5 && part < 4.5) c = mix(c, part < 3.5 ? vec3(1., .96, .78) : vec3(1., .14, .1), u_light.z);
  v_col = vec4(c * a, a); gl_Position = p;
}`, FRAG = `#version 300 es
precision mediump float;
in vec4 v_col; in vec2 v_uv; out vec4 o;
void main() { float m = max(0., 1. - dot(v_uv, v_uv)); o = v_col * m * m; }`;
  /* the light on the cars by the hour: all round, from the sun, their own lamps, the shade under them */
  const LIGHT = {day: [.6, .5, 0, 1], dawn: [.5, .34, .45, .5], dusk: [.42, .26, .85, .3], night: [.26, .06, 1, 0]};
  const STRIDE = 36, data = new ArrayBuffer(4 * MOST * STRIDE), F = new Float32Array(data), B = new Uint8Array(data), M = new Float32Array(16), many = [0, 0, 0, 0];      // a part of the list for each shape
  let gl = null, program = null, vaos = [], buffers = [], where = {}, last = 0, cost = 0;
  const make = g => {
    gl = g; const shader = (type, text) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s)); return s; };
    program = gl.createProgram(); gl.attachShader(program, shader(gl.VERTEX_SHADER, VERT)); gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    for (const n of ['u_m', 'u_sun', 'u_light']) where[n] = gl.getUniformLocation(program, n);
    const shape = gl.createBuffer(), each = gl.createBuffer(); buffers = [shape, each];
    const at = (name, size, type, norm, stride, offset, per) => { const i = gl.getAttribLocation(program, name); if (i < 0) return; gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, size, type, norm, stride, offset); gl.vertexAttribDivisor(i, per); };
    gl.bindBuffer(gl.ARRAY_BUFFER, shape); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([...mesh, ...flat]), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, each); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
    vaos = KINDS.map((_, k) => {                     // the same mesh for all, and for each shape its own part of the list of cars
      const v = gl.createVertexArray(), from = k * MOST * STRIDE; gl.bindVertexArray(v);
      gl.bindBuffer(gl.ARRAY_BUFFER, shape); at('a_pos', 3, gl.FLOAT, false, 32, 0, 0); at('a_nor', 3, gl.FLOAT, false, 32, 12, 0); at('a_what', 2, gl.FLOAT, false, 32, 24, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, each); at('i_at', 3, gl.FLOAT, false, STRIDE, from, 1); at('i_dir', 3, gl.FLOAT, false, STRIDE, from + 12, 1); at('i_how', 2, gl.FLOAT, false, STRIDE, from + 24, 1); at('i_col', 4, gl.UNSIGNED_BYTE, true, STRIDE, from + 32, 1);
      return v; });
    gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null);
  };
  const drop = () => { if (gl && program) { try { gl.deleteProgram(program); vaos.forEach(v => gl.deleteVertexArray(v)); buffers.forEach(b => gl.deleteBuffer(b)); } catch { /* the graphics memory is gone already */ } } program = gl = null; vaos = []; };
  /* every car into the list for the graphics chip: where it is, which way it looks, its shape, size and colour. A car stands on the line with both axles, so it turns as a car does */
  const fill = now => {
    const sc = scale; let all = 0; many.fill(0);
    for (const road of roads) for (const c of road.cars) {
      if (all >= MOST) break;
      const n = c.kind * MOST + many[c.kind]++; all++;
      const half = Math.min(HALF[c.kind] * .62 * sc, road.len / 2);
      place(road, c, Math.min(road.len, c.s + half)); const fx = px, fy = py, fz = pz;
      place(road, c, Math.max(0, c.s - half)); const dx = fx - px, dy = fy - py, l = Math.hypot(dx, dy) || 1, hx = dx / l, hy = dy / l, off = (road.side[c.lane] + c.dodge / sc) * sc;
      c.x = (fx + px) / 2 - hy * off; c.y = (fy + py) / 2 + hx * off; c.z = (fz + pz) / 2; c.hx = hx; c.hy = hy;
      // With no driving step, check the bus at the final position without advancing the car.
      if (calm || L.still) c.show = blocks.some(b => {
        const dx = b.x - c.x, dy = b.y - c.y, dot = Math.abs(b.hx * hx + b.hy * hy), across = Math.sqrt(Math.max(0, 1 - dot * dot));
        return Math.abs(dx * hx + dy * hy) < (6 * dot + 1.3 * across + HALF[c.kind]) * sc &&
          Math.abs(dy * hx - dx * hy) < (1.3 * dot + 6 * across + [.88, .98, 1.25, .3][c.kind]) * sc;
      }) ? 0 : 1;
      const o = n * 9, a = Math.min(1, calm || L.still ? 1 : (now - c.born) / 700, (road.len - c.s) / (9 * sc) + .05, c.s / (6 * sc) + .15);        // a still picture has no next frame for a fade-in
      F[o] = c.x; F[o + 1] = c.y; F[o + 2] = c.z + .12; F[o + 3] = dx; F[o + 4] = dy; F[o + 5] = fz - pz; F[o + 6] = c.kind; F[o + 7] = sc;
      B.set(c.colour, n * STRIDE + 32); B[n * STRIDE + 35] = Math.max(0, a) * c.show * 255;
    }
    return all;
  };
  const layer = {id: 'cars', type: 'custom', slot: 'middle', renderingMode: '3d',
    onAdd(m, g) { try { make(g); } catch (e) { program = null; console.warn('Map: cars', e); } },
    onRemove() { drop(); },
    render(g, matrix) {
      L.frames++;
      if (!running() || !roads.length || !origin) return;
      if (!program || g !== gl || g.isContextLost()) { if (g.isContextLost()) return; try { drop(); make(g); } catch { return; } }
      const now = performance.now(), real = Math.min(1, Math.max(0, (now - last) / 1000)), steps = Math.ceil(real / .1) || 1; last = now;      // after a pause they go on from where they were
      const rest = calm || L.still;
      if (rest || now - blocksAt > 100) buses(now);
      if (!rest) for (let i = 0; i < steps; i++) step(real / steps);      // a slow picture is several short steps: nobody jumps into the car in front
      const drove = performance.now() - now;
      if (now - chosenAt > 1000 && moved()) soon(0);                                // the map moves on and on, as on a ride: new roads come in on the way
      const n = fill(now);
      if (n) {
        const [ox, oy, k] = origin, m = matrix, [amb, sun, lamp, shade] = LIGHT[preset()] || LIGHT.day;
        for (let i = 0; i < 4; i++) { M[i] = m[i] * k; M[4 + i] = -m[4 + i] * k; M[8 + i] = m[8 + i] * k; M[12 + i] = m[i] * ox + m[4 + i] * oy + m[12 + i]; }      // metres round the origin to the screen, worked out with all the digits there are
        g.useProgram(program); g.uniformMatrix4fv(where.u_m, false, M); g.uniform3f(where.u_sun, .3, -.42, .86); g.uniform4f(where.u_light, amb, sun, lamp, shade);
        g.bindBuffer(g.ARRAY_BUFFER, buffers[1]); many.forEach((k, i) => k && g.bufferSubData(g.ARRAY_BUFFER, i * MOST * STRIDE, B, i * MOST * STRIDE, k * STRIDE));
        g.enable(g.DEPTH_TEST); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
        // eight orders for all the cars there are: each shape once for every car of its kind, then what lies on the road under them, which hides nothing
        for (const flat of [0, 1]) { g.depthMask(!flat); many.forEach((k, i) => { if (k) { g.bindVertexArray(vaos[i]); g.drawArraysInstanced(g.TRIANGLES, SHAPES[i][flat][0], SHAPES[i][flat][1], k); } }); }
        g.depthMask(true); g.bindVertexArray(null); g.bindBuffer(g.ARRAY_BUFFER, null);
      }
      const all = performance.now() - now; cost = cost * .95 + all * .05;         // for the console and for measure.js: our own code in this picture, and its two halves, driving (one step) and drawing
      L.last = {...L.last, ms: cost, drawn: n, drive: rest ? 0 : drove / steps, draw: all - drove};
      if (rest) return;                                                            // reduced motion: they stand. `LAYERS.cars.still = true` does the same, for a picture (tests/cyprus-3d/look.js)
      if (n) { SPEED.moved(); map.triggerRepaint(); }
      else if (!wake) wake = setTimeout(() => { wake = 0; if (running()) map.triggerRepaint(); }, 1000);      // an empty road at night: look again when a car is due, not sixty times a second
    }};
  let wake = 0, wired = false;

  EXTRAS.push(add => {
    // unseen, so that Mapbox loads the traffic for the cars also while "Traffic now" is switched off
    add({id: 'cars-roads', slot: 'middle', type: 'line', source: 'traffic', 'source-layer': 'traffic', minzoom: FROM - .5, paint: {'line-opacity': 0}});
    add(layer); map.setLayerZoomRange('cars', FROM, 24);
    signed = ''; soon();
    if (wired) return; wired = true;
    for (const t of ['moveend', 'idle']) map.on(t, () => soon());
    map.on('sourcedata', e => { if (e.sourceId === 'traffic' && e.tile) { stale = true; soon(); } });      // Mapbox brings the traffic anew every few minutes
    map.on('webglcontextrestored', () => { program = null; });
    map.on('click', e => {                                                         // after the page's own: a car is the last thing a click finds
      if (!$('#card').hidden || !running() || !total) return;
      let best = null, near = 16;
      for (const road of roads) for (const c of road.cars) { const p = map.project([lonOf(c.x), latOf(c.y)]), d = Math.hypot(p.x - e.point.x, p.y - e.point.y); if (d < near) { near = d; best = [road, c]; } }
      if (best) show1(...best);
    });
  });
  const show1 = (road, c) => { const p = road.spans[c.span], [, , , name] = ROADS[p.cls];
    card(KINDS[c.kind], 'Drawn from how busy the roads are, not a real car', [['Road', name], ['Traffic there', `${p.jam}, live from Mapbox`], ['Drawn at', `about ${Math.round(p.v * 3.6 / 5) * 5} km/h`], ['How many', `${total} near the middle of the map`]],
      'Nobody tracks these cars, and none of them is real. Mapbox says how much each road is slowed down right now. How fast cars drive on such a road, how many there are at this hour, and what they look like, is our guess.'); };
  document.addEventListener('speed-changed', () => { L.note = SPEED.share < 1 ? NOTE + '; fewer, to keep the map smooth' : NOTE; signed = ''; soon(); rows(); });
  document.addEventListener('visibilitychange', () => {
    last = performance.now();
    if (document.hidden) { clearTimeout(due); clearTimeout(wake); due = wake = 0; return; }
    if (running()) { map.triggerRepaint(); soon(); }
  });
  L.start = () => { signed = ''; last = performance.now(); soon(50); };          // switched on
  $('.layers').addEventListener('click', () => setTimeout(() => { if (!L.on) clear(); }));
  /* for the tests, and for the console: every car with its place, its direction in degrees, its speed in m/s and its road */
  L.list = () => roads.flatMap(road => road.cars.map(c => ({id: c.id, kind: KINDS[c.kind], lon: lonOf(c.x), lat: latOf(c.y), way: (Math.atan2(c.hx, c.hy) * 180 / Math.PI + 360) % 360, speed: c.v, jam: road.spans[c.span].jam, road: road.spans[c.span].cls, lane: c.lane, hidden: c.show < .5, x: c.x, y: c.y})));
  L.buses = () => blocks.map(b => ({x: b.x, y: b.y, drives: b.drives}));          // the buses they keep clear of, in the same metres as `x` and `y` of the cars
  /* for measure.js: what a picture costs in our own code, without the graphics chip: a sixtieth of a second of driving and the list of all cars. In milliseconds */
  L.spend = () => { const t = performance.now(); if (!calm) step(1 / 60); fill(t); return performance.now() - t; };
  L.look = look;
  rows();
}
