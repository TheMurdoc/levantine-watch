/* From here to there by bus and on foot (task M12). One file with two halves. On the page it is the panel "Journey": "From" and "To", the best three ways, and the
   one that is clicked drawn on the map. Started as a worker (the page starts this same file a second time) it is the search, so that the map does not stutter.
   There is no server and no routing service: the worker reads the operators' timetables (data/buses/, made by collector/buses.py) and looks through them itself.
   Everything is by timetable; where the layer "Buses" knows how late a bus is (LAYERS.buses.delay), that counts.
   docs/cyprus-3d/journeys-report.md lists ten journeys and the limits of the manual checks, the numbers and what is simplified. The tests are named "journey:", and
   tests/cyprus-3d/journey-test.js asks the search itself on a small made-up net. */
{
  /* The rules, said on the page in these words. A walk is the straight line times `spread`, at `kmh`. `ends`: metres on foot to the first stop and from the last.
     `between`: metres on foot from one stop to another at a change. `change`: seconds that a change needs at least. `rides`: buses in one journey, so three changes.
     `alone`: up to here a journey may be a walk and nothing else. `worth`: seconds that one change counts for when two ways are compared. */
  const RULES = {spread: 1.3, kmh: 4.5, ends: 1000, between: 400, change: 120, rides: 4, alone: 2000, worth: 300};
  const MX = 91188, MY = 111320, CYPRUS = 'Asia/Nicosia';      // metres in a degree of longitude and of latitude at 35° N, as in 3d/buses.js and the collector
  const clocks = {};
  const wall = (zone, ms) => {                    // what the clocks of the zone show, written as if it were UTC
    const f = clocks[zone] ??= new Intl.DateTimeFormat('en-GB', {timeZone: zone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit'}), p = {};
    for (const x of f.formatToParts(ms)) p[x.type] = +x.value;
    return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  };
  const dayOf = (zone, ms) => Math.floor(wall(zone, ms) / 864e5);                                                                   // the date there, as days since 1970
  const base = (zone, day) => { const noon = day * 864e5 + 432e5; return (2 * noon - wall(zone, noon)) / 1000 - 43200; };          // when that day's timetable starts, in seconds since 1970: as in 3d/buses.js

  if (typeof document === 'undefined') {
    /* ==================== the search, in a worker ====================
       The page sends {id, data, from: [lon, lat], to: [lon, lat], at, delays}; `at` is in seconds since 1970. The answer is {id, ways, ...}, see `answer` below.
       The method is the one known as RAPTOR (Delling, Pajor, Werneck 2012): round k finds for every stop the earliest arrival with k buses, by going along every
       line that passes a stop which got better in the round before. One run gives the earliest arrival for one moment of leaving; `search` runs it again and
       again, each time just after the earliest leaving that it has seen, until it has three ways that nothing later can beat. */
    const SLACK = 150, FAR = Infinity, walk = metres => metres * RULES.spread / (RULES.kmh / 3.6);      // SLACK: metres that a line's box in the index may be too small (it is made from the shape, not from the stops)
    const ops = new Map(), failed = new Map(), stops = [], byId = new Map(), routes = [], starts = new Map();
    let index = null, asking = null, from = '', S = null;
    const get = async file => { const r = await fetch(from + file, {signal: AbortSignal.timeout(20000)}); if (!r.ok) throw Error(r.status); return r.json(); };
    const list = () => asking ??= get('index.json').then(x => { if (!Array.isArray(x?.operators) || !x.operators.length) throw Error('no operators'); index = x; }).catch(e => { asking = null; throw e; });

    /* ---------- an operator's file. What it holds is said at the top of collector/buses.py ---------- */
    const take = (e, d) => {
      if (d?.key !== e.key || !['stops', 'routes', 'trips', 'services', 'times', 'patterns', 'shapes'].every(k => Array.isArray(d[k]) && d[k].length)
          || d.stops.some(s => !Array.isArray(s) || !Number.isFinite(s[3]) || !Number.isFinite(s[4]))
          || d.patterns.some(([r, shape, , calls, far]) => !d.routes[r] || !d.shapes[shape] || calls.length !== far.length || calls.some(i => !d.stops[i]))
          || d.times.some(([p, gaps]) => d.patterns[p]?.[3].length !== gaps.length + 1)
          || d.trips.some(([t, s, list]) => !d.times[t] || !d.services[s] || !Array.isArray(list))) throw Error('not a timetable');
      let zone = d.zone; try { wall(zone, 0); } catch { zone = CYPRUS; }
      const op = {key: e.key, name: e.name, entry: e, zone, unit: d.unit, d, day0: Math.round(Date.parse(d.from + 'T00:00Z') / 864e5), days: d.services[0].length, paths: [], lines: Array.isArray(e.lines), end: null};
      const place = d.stops.map(([id, code, name, lon, lat]) => {                     // a stop that several operators use is one stop, as on the map
        let i = byId.get(id); if (i == null) { i = stops.length; byId.set(id, i); stops.push({name: String(name || code || 'Bus stop'), lon, lat}); } return i; });
      const groups = d.times.map(() => []), rows = d.patterns.map(() => []); for (const [t, s, list] of d.trips) groups[t].push([s, list]);
      d.times.forEach(([p, gaps], t) => { const at = [0]; for (const g of gaps) at.push(at.at(-1) + g * d.unit); rows[p].push({t, at, trips: groups[t], lead: new Map()}); });
      /* What the search calls a line is a pattern of the file: the same stops in the same order. Its buses are put into groups that never overtake each other (`timed`). */
      d.patterns.forEach(([r, , , calls, far], p) => { if (rows[p].length) routes.push({op, p, line: d.routes[r][0], calls: calls.map(i => place[i]), far, n: calls.length, rows: rows[p], day: null, all: null, told: null, groups: []}); });
      ops.set(e.key, op); S = null;
    };
    const decode = text => {                        // an encoded polyline, 5 decimals, latitude first
      const out = []; let i = 0, lat = 0, lon = 0;
      while (i < text.length) for (let which = 0; which < 2; which++) {
        let shift = 0, value = 0, b;
        do { b = text.charCodeAt(i++) - 63; value |= (b & 31) << shift; shift += 5; } while (b >= 32);
        const d = value & 1 ? ~(value >> 1) : value >> 1;
        if (which) { lon += d; out.push([lon / 1e5, lat / 1e5]); } else lat += d;
      }
      return out;
    };
    const path = (op, i) => op.paths[i] ??= (() => { const pts = decode(op.d.shapes[i]), cum = [0]; for (let k = 1; k < pts.length; k++) cum.push(cum[k - 1] + Math.hypot((pts[k][0] - pts[k - 1][0]) * MX, (pts[k][1] - pts[k - 1][1]) * MY)); return {pts, cum}; })();
    const piece = ({pts, cum}, a, b) => {           // the road from `a` to `b` metres along a shape
      const at = d => { let i = 1; while (i < cum.length - 1 && cum[i] < d) i++; const f = cum[i] > cum[i - 1] ? Math.min(1, Math.max(0, (d - cum[i - 1]) / (cum[i] - cum[i - 1]))) : 0; return [+(pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f).toFixed(5), +(pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f).toFixed(5)]; };
      return [at(a), ...pts.filter((_, i) => cum[i] > a && cum[i] < b), at(b)].filter((p, i, all) => !i || p[0] !== all[i - 1][0] || p[1] !== all[i - 1][1]);
    };
    const far = (a, b) => Math.hypot((a.lon - b.lon) * MX, (a.lat - b.lat) * MY);
    /* What must be worked out again when a file has come: which lines call at a stop, and which stops are a walk apart. */
    const settle = () => {
      const n = stops.length, calls = stops.map(() => []), near = stops.map(() => []), reach = RULES.between / RULES.spread, cells = new Map();
      routes.forEach((R, r) => R.calls.forEach((s, i) => calls[s].push(r, i)));
      const cell = (x, y) => x * 100003 + y;
      stops.forEach((s, i) => { s.x = s.lon * MX; s.y = s.lat * MY; const k = cell(Math.floor(s.x / reach), Math.floor(s.y / reach)); (cells.get(k) || cells.set(k, []).get(k)).push(i); });
      stops.forEach((s, i) => { const cx = Math.floor(s.x / reach), cy = Math.floor(s.y / reach);
        for (let x = cx - 1; x <= cx + 1; x++) for (let y = cy - 1; y <= cy + 1; y++) for (const j of cells.get(cell(x, y)) || []) { const d = Math.hypot(s.x - stops[j].x, s.y - stops[j].y); if (j !== i && d <= reach) near[i].push(j, walk(d)); } });
      const rounds = () => Array.from({length: RULES.rides + 1}, () => new Float64Array(n)), marks = () => Array.from({length: RULES.rides + 1}, () => new Int32Array(n));
      S = {n, calls, near, arr: rounds(), can: rounds(), best: new Float64Array(n), soonest: new Float64Array(n), by: marks(), grp: marks(), trip: marks(), on: marks(), off: marks(), foot: marks(),
        board: rounds(), due: rounds(), latest: new Float64Array(n), last: new Float64Array(n)};
    };

    /* ---------- the buses of a line on the days round the journey, in seconds since 1970, the earliest first. A bus that is late goes later ---------- */
    const start = (op, day) => { const k = op.key + day; let v = starts.get(k); if (v === undefined) { if (starts.size > 400) starts.clear(); starts.set(k, v = base(op.zone, day)); } return v; };
    const lead = (a, b) => { let v = a.lead.get(b); if (v === undefined) { v = -FAR; for (let i = 0; i < a.at.length; i++) v = Math.max(v, a.at[i] - b.at[i]); a.lead.set(b, v); } return v; };      // how much later a bus with the minutes of `b` must start than one with those of `a`, so as never to be before it
    const timed = (R, day, delays) => {
      const op = R.op;
      if (R.day !== day) { const all = [];
        for (const d of [day - 1, day, day + 1]) { const n = d - op.day0; if (n < 0 || n >= op.days) continue; const t0 = start(op, d);      // 24:10 is ten past midnight of the next day, and belongs to the day before
          for (const row of R.rows) for (const [s, list] of row.trips) if (op.d.services[s][n] === '1') for (const a of list) all.push([t0 + a * op.unit, row]); }
        R.day = day; R.all = all; R.told = null; }
      const mine = R.rows.map(row => delays.get(op.key + ' ' + row.t)), told = mine.some(Boolean) ? JSON.stringify(mine.map(m => m && [...m])) : '';
      if (told === R.told) return;
      R.told = told;
      const buses = R.all.map(([planned, row]) => { const d = mine[R.rows.indexOf(row)]?.get(planned) || null; return {go: planned + (d?.late || 0), planned, row, late: d}; }).sort((a, b) => a.go - b.go || a.planned - b.planned), groups = [];
      for (const b of buses) { const g = groups.find(g => { const last = g.at(-1); return last.row === b.row || b.go - last.go >= lead(last.row, b.row); }); if (g) g.push(b); else groups.push([b]); }
      R.groups = groups.map(g => ({go: Float64Array.from(g, b => b.go), at: g.map(b => b.row.at), t: g.map(b => b.row.t), planned: g.map(b => b.planned), late: g.some(b => b.late) ? g.map(b => b.late) : null}));
    };

    /* ---------- which operators can matter. The index has a box round every line. First the operators with a line within reach of the start or of the end are
       loaded and searched: in a town that is its own operator and the buses between the towns. Only when they have no way at all, every operator with a line in a
       chain of at most four lines from the start to the end is loaded too, each line a short walk from the next. The boxes are wide, so that is nearly all of them.
       A way that is faster through the land of a third operator can be missed by this; none was seen (journeys-report.md). ---------- */
    const grow = (q, m) => [q[0] - m / MX, q[1] - m / MY, q[2] + m / MX, q[3] + m / MY], boxed = l => Array.isArray(l.box) && l.box.length === 4 && l.box.every(Number.isFinite);
    const close = (a, b) => {                       // the operators with a line within reach of the start or of the end
      const reach = RULES.ends / RULES.spread + SLACK, at = (q, [lon, lat]) => lon >= q[0] && lon <= q[2] && lat >= q[1] && lat <= q[3];
      return new Set(index.operators.filter(e => !Array.isArray(e.lines) || e.lines.some(l => !boxed(l) || at(grow(l.box, reach), a) || at(grow(l.box, reach), b))).map(e => e.key));
    };
    const chain = (a, b) => {                       // the operators with a line in a chain of at most four from the start to the end
      const lines = index.operators.flatMap(e => Array.isArray(e.lines) ? e.lines.filter(boxed).map(l => ({e, l})) : []), meet = (p, q) => p[0] <= q[2] && q[0] <= p[2] && p[1] <= q[3] && q[1] <= p[3];
      const wide = lines.map(x => grow(x.l.box, RULES.between / RULES.spread / 2 + SLACK)), ends = lines.map(x => grow(x.l.box, RULES.ends / RULES.spread + SLACK));
      const steps = ([lon, lat]) => { const d = ends.map(q => lon >= q[0] && lon <= q[2] && lat >= q[1] && lat <= q[3] ? 1 : FAR);
        for (let n = 1; n < RULES.rides; n++) d.forEach((v, i) => { if (v === n) d.forEach((w, j) => { if (w > n + 1 && meet(wide[i], wide[j])) d[j] = n + 1; }); });
        return d; };
      const da = steps(a), db = steps(b), keys = close(a, b);
      lines.forEach((x, i) => { if (da[i] + db[i] - 1 <= RULES.rides) keys.add(x.e.key); });
      return keys;
    };

    /* ---------- one run: the earliest arrivals for leaving at `t`, with one bus, with two, ... ---------- */
    const run = (Q, t, bound = FAR, most = RULES.rides) => {
      const {arr, can, best, soonest, by, grp, trip, on, off, foot, calls, near} = S, ways = [];
      for (let k = 0; k <= RULES.rides; k++) { arr[k].fill(FAR); can[k].fill(FAR); }
      best.fill(FAR); soonest.fill(FAR);
      let marked = [], goal = bound, end = -1;
      for (const [s, w] of Q.first) { can[0][s] = soonest[s] = best[s] = t + w; marked.push(s); }      // at the stops round the start nobody is sooner by bus than on foot
      for (let k = 1; k <= most && marked.length; k++) {
        const here = arr[k], before = can[k - 1], queue = new Map(), reached = [];
        for (const s of marked) { const c = calls[s]; for (let j = 0; j < c.length; j += 2) { const r = c[j], i = c[j + 1]; if (!Q.use[r] || i === routes[r].n - 1) continue; const e = queue.get(r); if (e === undefined || i < e) queue.set(r, i); } }
        for (const [r, i0] of queue) {
          const R = routes[r], stop = R.calls, n = R.n;
          for (let g = 0; g < R.groups.length; g++) {
            const G = R.groups[g], go = G.go, ats = G.at, late = G.late; let bus = -1, boarded = -1, at = null;
            for (let i = i0; i < n; i++) {
              const s = stop[i];
              if (bus >= 0) { const a = go[bus] + at[i]; if (a < best[s] && a < goal) { if (here[s] === FAR) reached.push(s); here[s] = best[s] = a; by[k][s] = r; grp[k][s] = g; trip[k][s] = bus; on[k][s] = boarded; off[k][s] = i; } }
              const ready = before[s];
              if (ready < FAR && i < n - 1 && (bus < 0 || bus > 0 && go[bus - 1] + ats[bus - 1][i] >= ready)) {      // can an earlier bus of this line be caught here?
                let e = 0, hi = bus < 0 ? go.length : bus;
                while (e < hi) { const m = (e + hi) >> 1; if (go[m] + ats[m][i] < ready) e = m + 1; else hi = m; }
                if (late) while (e < go.length && late[e] && (late[e].over || R.far[i] + 12 < late[e].s)) e++;      // a bus that reports to have passed this stop is gone, whatever its time
                if (e < go.length && (bus < 0 || e < bus)) { bus = e; boarded = i; at = ats[e]; }
              }
            }
          }
        }
        let won = false;
        for (const s of reached) { const w = Q.last.get(s); if (w !== undefined && here[s] + w < goal) { goal = here[s] + w; end = s; won = true; } }
        marked = []; const next = can[k];
        const set = (q, v, f) => { if (v < soonest[q]) { if (next[q] === FAR) marked.push(q); next[q] = soonest[q] = v; foot[k][q] = f; } };
        for (const s of reached) { const a = here[s], c = near[s]; set(s, a + RULES.change, -1); for (let j = 0; j < c.length; j += 2) set(c[j], a + Math.max(c[j + 1], RULES.change), s); }
        if (won) {                                   // with this many buses one is there sooner than with fewer: read the way back from the end
          const legs = [{walk: true, a: end, b: -1, secs: Q.last.get(end)}]; let s = end;
          for (let n = k; n > 0; n--) {
            const r = by[n][s], R = routes[r], G = R.groups[grp[n][s]], e = trip[n][s], i = on[n][s], j = off[n][s], b = R.calls[i];
            legs.push({R, r, i, j, t: G.t[e], planned: G.planned[e], late: G.late?.[e]?.late ?? null, dep: G.go[e] + G.at[e][i], arr: G.go[e] + G.at[e][j], whole: G.at[e].at(-1)});
            const f = n > 1 ? foot[n - 1][b] : -1;
            if (f >= 0) { legs.push({walk: true, a: f, b, secs: walk(far(stops[f], stops[b]))}); s = f; } else s = b;
          }
          legs.push({walk: true, a: -1, b: s, secs: Q.firstSecs.get(s)}); legs.reverse();
          const rides = legs.filter(l => !l.walk);
          ways.push({dep: rides[0].dep - legs[0].secs, arr: goal, changes: rides.length - 1, foot: legs.reduce((sum, l) => sum + (l.walk ? l.secs : 0), 0), legs, buses: rides.map(l => l.r + ':' + l.t + ':' + l.planned)});
        }
      }
      return ways;
    };

    /* ---------- the same backwards: the latest moment to leave and still be there by `by`, with at most `most` buses. It goes along every line from its end to
       its start. Nothing earlier than `t` is looked at. Only the moment is given back; `run` from that moment then finds the way itself. ---------- */
    const back = (Q, by, most, t) => {
      const {board, due, latest, last, calls, near} = S;
      for (let k = 0; k <= most; k++) { board[k].fill(-FAR); due[k].fill(-FAR); }
      latest.fill(-FAR); last.fill(-FAR);
      let marked = [], goal = t - 1;
      for (const [s, w] of Q.last) { due[0][s] = last[s] = latest[s] = by - w; marked.push(s); }
      for (let k = 1; k <= most && marked.length; k++) {
        const here = board[k], before = due[k - 1], queue = new Map(), reached = [];
        for (const s of marked) { const c = calls[s]; for (let j = 0; j < c.length; j += 2) { const r = c[j], i = c[j + 1]; if (!Q.use[r] || !i) continue; const e = queue.get(r); if (e === undefined || i > e) queue.set(r, i); } }
        for (const [r, i0] of queue) {
          const R = routes[r], stop = R.calls;
          for (const G of R.groups) {
            const go = G.go, ats = G.at, n = go.length; let bus = -1, at = null;
            for (let i = i0; i >= 0; i--) {
              const s = stop[i];
              if (bus >= 0) { const b = go[bus] + at[i]; if (b > latest[s] && b > goal) { if (here[s] === -FAR) reached.push(s); here[s] = latest[s] = b; } }
              const need = before[s];
              if (need > -FAR && i > 0 && (bus < 0 || bus < n - 1 && go[bus + 1] + ats[bus + 1][i] <= need)) {      // does a later bus of this line still arrive here in time?
                let e = bus + 1, hi = n;
                while (e < hi) { const m = (e + hi) >> 1; if (go[m] + ats[m][i] <= need) e = m + 1; else hi = m; }
                if (e - 1 > bus) { bus = e - 1; at = ats[bus]; }
              }
            }
          }
        }
        for (const s of reached) { const w = Q.firstSecs.get(s); if (w !== undefined && here[s] - w > goal) goal = here[s] - w; }
        marked = []; const next = due[k];
        const set = (q, v) => { if (v > last[q]) { if (next[q] === -FAR) marked.push(q); next[q] = last[q] = v; } };
        for (const s of reached) { const b = here[s], c = near[s]; set(s, b - RULES.change); for (let j = 0; j < c.length; j += 2) set(c[j], b - Math.max(c[j + 1], RULES.change)); }
      }
      return goal;
    };

    /* ---------- the best three. A change counts as five minutes more on the way (`RULES.worth`). One way beats another when, counted so, it leaves no earlier
       and arrives no later; or when it leaves no earlier, arrives no later and is half an hour faster, whatever its changes. Of what is left the earliest
       arrival comes first, counted the same way, and no bus is in two of the three. ---------- */
    const cost = w => w.changes * RULES.worth;
    const beats = (a, b) => a !== b && (a.dep - cost(a) >= b.dep - cost(b) && a.arr + cost(a) <= b.arr + cost(b) || a.dep >= b.dep && a.arr <= b.arr && (b.arr - b.dep) - (a.arr - a.dep) >= 1800)
      && (a.dep - cost(a) > b.dep - cost(b) || a.arr + cost(a) < b.arr + cost(b) || a.changes < b.changes || a.foot < b.foot || a.n < b.n);
    const pick = (all, most = 3) => {
      const good = all.filter(w => !all.some(v => beats(v, w))).sort((a, b) => a.arr + cost(a) - b.arr - cost(b) || b.dep - a.dep || a.changes - b.changes || a.foot - b.foot), out = [], used = new Set();
      for (const w of good) { if (out.length === most) break; if (w.buses.some(b => used.has(b))) continue; for (const b of w.buses) used.add(b); out.push(w); }
      return out;
    };
    const search = (Q, at) => {
      const all = [], seen = new Set(), straight = Math.hypot((Q.from[0] - Q.to[0]) * MX, (Q.from[1] - Q.to[1]) * MY) * RULES.spread; let runs = 0, t = at, picked = [], any = false;
      const add = w => { const k = w.buses.join(); if (seen.has(k)) return; seen.add(k); w.n = all.length; if (!(Q.onFoot && w.arr - w.dep >= Q.onFoot)) all.push(w); };      // a way by bus that takes as long as the walk is no way
      Q.onFoot = straight <= RULES.alone ? walk(straight / RULES.spread) : 0;
      for (let jump = 0; Q.first.length && Q.last.size && jump < 4 && !any; jump++) {              // nothing on these days: look at the days after, up to a week
        const day = dayOf(CYPRUS, t * 1000);
        for (const r of Q.lines) timed(routes[r], day, Q.delays);
        const until = t + 36 * 3600;
        while (runs < 120 && t < until) {
          const ways = run(Q, t); runs++;
          if (!ways.length) break;
          any = true; let next = FAR;
          /* `run` leaves as early as it may and then waits at a change. For each of its ways: the latest moment to leave and arrive no later, and the way from then.
             Start just after this departure: walks and delays can put the next one less than a minute away. */
          for (const w of ways) {
            const late = back(Q, w.arr + .5, w.changes + 1, t), tight = late > w.dep + 1 ? run(Q, late - .001, w.arr + .5, w.changes + 1) : []; runs += late > w.dep + 1 ? 2 : 1;
            if (tight.length) { for (const x of tight) add(x); next = Math.min(next, late); } else { add(w); next = Math.min(next, w.dep); }
          }
          const soon = Math.min(...ways.map(w => w.arr)); t = Math.max(t, next) + .001;
          picked = pick(all);
          if (picked.length === 3 && picked.every(w => w.dep < t) && soon >= picked[2].arr + cost(picked[2])) break;      // nothing that leaves later can be better than these three
        }
        if (!any) t = base(CYPRUS, day + 2);
      }
      picked = pick(all);
      if (Q.onFoot) picked = [{dep: at, arr: at + Q.onFoot, changes: 0, foot: Q.onFoot, alone: true, legs: [{walk: true, a: -1, b: -1, secs: Q.onFoot}], buses: []}, ...picked].slice(0, 3);
      return {picked, runs};
    };

    /* ---------- what the page gets: every way with its legs, each leg with names, times and, for a bus, the road between the two stops ---------- */
    const answer = (Q, w) => {
      const end = (i, which) => i < 0 ? {name: '', lon: Q[which][0], lat: Q[which][1]} : {name: stops[i].name, lon: stops[i].lon, lat: stops[i].lat};
      let now = w.dep;
      return {dep: w.dep, arr: w.arr, changes: w.changes, foot: w.foot, alone: !!w.alone, legs: w.legs.map((l, n) => {
        if (l.walk) { const a = end(l.a, 'from'), b = end(l.b, 'to'), leg = {walk: true, a, b, dep: now, arr: now + l.secs, metres: Math.round(l.secs * RULES.kmh / 3.6)}; now = n < w.legs.length - 1 && !w.legs[n + 1].walk ? w.legs[n + 1].dep : now + l.secs; return leg; }
        const R = l.R, op = R.op, [r, shape, sign] = op.d.patterns[R.p], [line, long, colour] = op.d.routes[r]; let road;
        try { road = R.far[l.j] > R.far[l.i] ? piece(path(op, shape), R.far[l.i], R.far[l.j]) : null; } catch { road = null; }
        now = l.arr;
        return {op: op.key, by: op.name, line: String(line), long: String(long || ''), to: String(sign || stops[R.calls.at(-1)].name), colour: /^[0-9a-f]{6}$/i.test(colour) ? '#' + colour : '',
          a: end(R.calls[l.i]), b: end(R.calls[l.j]), dep: l.dep, arr: l.arr, late: l.late, stops: l.j - l.i, road: road || R.calls.slice(l.i, l.j + 1).map(s => [stops[s].lon, stops[s].lat]),
          t: l.t, start: l.planned, ends: l.planned + (l.late || 0) + l.whole};                       // t and start name the bus as 3d/buses.js does, for "Ride along"
      })};
    };
    const lastBus = op => { let end = -FAR;
      for (const R of routes) if (R.op === op) for (const row of R.rows) for (const [s, l] of row.trips) for (const n of [op.days - 2, op.days - 1]) if (n >= 0 && op.d.services[s][n] === '1') for (const a of l) end = Math.max(end, start(op, op.day0 + n) + a * op.unit + row.at.at(-1));
      return end; };
    const ask = async m => {
      const began = performance.now(), out = {id: m.id, ways: [], at: m.at}; let loading = 0;
      if (m.data !== from) { from = m.data; index = asking = null; ops.clear(); failed.clear(); stops.length = routes.length = 0; byId.clear(); S = null; }
      try { await list(); } catch { return {...out, lost: true}; }
      const day = new Date(wall(CYPRUS, m.at * 1000)).toISOString().slice(0, 10), delays = new Map();
      for (const d of m.delays || []) { const k = d.op + ' ' + d.t; (delays.get(k) || delays.set(k, new Map()).get(k)).set(d.start, {late: d.late, s: d.s ?? -FAR, over: !!d.over}); }
      const round = (p, reach) => { const x = p[0] * MX, y = p[1] * MY, m = new Map(); stops.forEach((s, i) => { const d = Math.hypot(s.x - x, s.y - y); if (d <= reach) m.set(i, walk(d)); }); return m; };
      const look = async keys => {
        const t0 = performance.now(), want = index.operators.filter(e => keys.has(e.key));
        await Promise.all(want.filter(e => !ops.has(e.key) && !(failed.get(e.key) > Date.now() - 60000)).map(async e => { try { take(e, await get(e.file)); failed.delete(e.key); } catch { failed.set(e.key, Date.now()); } }));      // a file that did not come is asked for again after a minute
        loading += performance.now() - t0;
        if (!S) settle();
        const Q = {from: m.from, to: m.to, firstSecs: round(m.from, RULES.ends / RULES.spread), last: round(m.to, RULES.ends / RULES.spread), delays, use: new Uint8Array(routes.length), lines: []};
        Q.first = [...Q.firstSecs];
        routes.forEach((R, r) => { if (keys.has(R.op.key)) { Q.use[r] = 1; Q.lines.push(r); } });      // only the operators that were asked for: what an earlier question loaded does not change the answer
        for (const [s] of Q.first) if (!calls(s, Q)) Q.firstSecs.delete(s);
        for (const [s] of [...Q.last]) if (!calls(s, Q)) Q.last.delete(s);
        Q.first = [...Q.firstSecs];
        out.ended = []; out.early = [];
        for (const e of want) { const op = ops.get(e.key);
          if (e.from > day) out.early.push([e.name, e.from]);
          else if (e.to < day && op) { op.end ??= lastBus(op);      // the last day's last bus can arrive after midnight
            if (m.at > op.end) out.ended.push([e.name, e.to]); }
          else if (e.to < day) out.ended.push([e.name, e.to]); }
        out.failed = want.filter(e => !ops.has(e.key)).map(e => e.name); out.asked = want.map(e => e.key);
        out.noStop = !Q.first.length ? 'from' : !Q.last.size ? 'to' : '';
        const {picked, runs} = search(Q, m.at);
        out.ways = picked.map(w => answer(Q, w)); out.runs = (out.runs || 0) + runs;
        // No way in the week ahead, and a timetable stops within it: that is why, and the page says so.
        const week = new Date(Date.parse(day + 'T00:00Z') + 7 * 864e5).toISOString().slice(0, 10);
        out.ending = out.ways.some(w => !w.alone) || out.noStop ? [] : want.filter(e => e.to >= day && e.to < week && !out.ended.some(x => x[0] === e.name)).map(e => [e.name, e.to]);
      };
      const calls = (s, Q) => { const c = S.calls[s]; for (let j = 0; j < c.length; j += 2) if (Q.use[c[j]]) return true; return false; };      // a stop of an operator that was not asked for is no stop here
      const near = close(m.from, m.to);
      await look(near);
      if (!out.ways.some(w => !w.alone) && !out.noStop) { const all = chain(m.from, m.to); if (all.size > near.size) await look(all); }
      out.loaded = [...ops.keys()]; out.loading = Math.round(loading); out.ms = Math.round(performance.now() - began - loading);
      return out;
    };
    let line = Promise.resolve();                   // one question at a time, in the order in which they came
    self.onmessage = e => { line = line.then(() => ask(e.data)).catch(x => ({id: e.data.id, ways: [], broken: String(x?.message || x)})).then(a => self.postMessage(a)); };
  } else {
    /* ==================== the page ==================== */
    const bus = LAYERS.buses, HERE = document.currentScript?.src || new URL('3d/journey.js', location.href.split('#')[0]).href, phone = () => matchMedia('(max-width:720px)').matches;
    const CREDIT = 'Bus timetables: <a href="https://www.traffic4cyprus.org.cy/en/dataset/publictransportstatic" target="_blank" rel="noopener">Ministry of Transport, Communications and Works, through CyNAP</a>, CC BY 4.0';
    const WHERE = {from: 'start', to: 'end'}, ISLAND = [32.1, 34.4, 34.7, 35.8];      // where the operators have stops: the box of the collector
    /* For the tests and for a later feature: `now` is the clock of "Leave now". `ways()` is the last answer, `rules` what the search allows. */
    const J = bus.journey = {now: () => Date.now(), ways: () => state.answer, rules: RULES};
    const state = {from: null, to: null, when: null, answer: null, open: -1, asked: 0, busy: false};      // when: a moment in milliseconds, or null for "now"

    /* ---------- time, in the clocks of Cyprus ---------- */
    const hm = s => new Date(s * 1000).toLocaleTimeString('en-GB', {timeZone: CYPRUS, hour: '2-digit', minute: '2-digit', hourCycle: 'h23'});
    const day = (s, long) => new Date(s * 1000).toLocaleDateString('en-GB', {timeZone: CYPRUS, weekday: 'short', day: 'numeric', month: 'short', ...(long ? {year: 'numeric'} : {})}).replace(',', '');
    const date = iso => new Date(iso + 'T12:00Z').toLocaleDateString('en-GB', {timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric'});
    const moment = (s, ref) => { const days = dayOf(CYPRUS, s * 1000) - dayOf(CYPRUS, ref * 1000); return (!days ? '' : days === 1 && state.when == null ? 'tomorrow ' : day(s) + ' ') + hm(s); };      // "08:05", "tomorrow 08:05", "Tue 5 Jan 08:05"
    const stamp = ms => new Date(wall(CYPRUS, ms)).toISOString().slice(0, 16);                    // 2027-01-04T08:30, as the clocks of Cyprus show it
    const unstamp = text => { const guess = Date.parse(text + ':00Z'); if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(text) || isNaN(guess)) return null;      // and back. An hour that the clocks skip in spring is the hour after
      let ms = guess - (wall(CYPRUS, guess) - guess); return guess - (wall(CYPRUS, ms) - ms); };
    const mins = s => { const m = Math.max(0, Math.round(s / 60)); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`; };
    const metres = m => m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1)} km`;

    /* ---------- the panel ---------- */
    const key = (text, onclick, more = {}) => el('button', {type: 'button', textContent: text, onclick, ...more});
    const said = el('p', {className: 'said', role: 'status'}), list = el('ol', {className: 'ways'}), brief = el('span', {className: 'brief'});
    const grip = key('', () => pull(!box.classList.contains('down')), {className: 'grip'}), shut = key('×', () => close(), {className: 'shut', ariaLabel: 'Close the journey'});
    const ends = Object.fromEntries(['from', 'to'].map(k => {
      const input = el('input', {id: 'journey-' + k, type: 'text', role: 'combobox', autocomplete: 'off', spellcheck: false, enterKeyHint: 'search', placeholder: k === 'from' ? 'Where from: a place or a stop' : 'Where to: a place or a stop'});
      const found = el('ul', {id: `journey-${k}-found`, role: 'listbox', ariaLabel: `Places for the ${WHERE[k]}`, hidden: true});
      const onMap = key('On the map', () => pick(picking === k ? null : k), {className: 'pick'}), me = key('Where I am', () => whereIAm(k), {className: 'me'});
      input.setAttribute('aria-controls', found.id); input.setAttribute('aria-autocomplete', 'list'); input.setAttribute('autocapitalize', 'off'); input.ariaExpanded = 'false'; onMap.ariaPressed = 'false';
      onMap.ariaLabel = `Choose the ${WHERE[k]} with a click on the map`; me.ariaLabel = `Where I am, as the ${WHERE[k]}. The browser is asked now`;
      return [k, {input, found, onMap, me, hits: [], active: 0, row: el('div', {className: 'end ' + k}, el('label', {htmlFor: input.id, textContent: k === 'from' ? 'From' : 'To'}), input, found, el('div', {className: 'how'}, onMap, me))}];
    }));
    const now = key('Leave now', () => { state.when = null; times(); find(); }), dayIn = el('input', {type: 'date', ariaLabel: 'Day of the journey'}), timeIn = el('input', {type: 'time', ariaLabel: 'Time to leave, Cyprus time'});
    const swap = key('⇅', () => { [state.from, state.to] = [state.to, state.from]; for (const k of ['from', 'to']) ends[k].input.value = state[k]?.name || ''; find(); }, {className: 'swap', ariaLabel: 'Swap start and end'});
    const rules = el('p', {className: 'rules'}, `By timetable, Cyprus time. A walk is the straight line times ${RULES.spread} at ${RULES.kmh} km/h: up to ${RULES.ends / 1000} km to the first stop and from the last, ${RULES.between} m between two stops. ` +
      `Up to ${RULES.rides - 1} changes, each with ${RULES.change / 60} minutes at least. The earliest arrival comes first, a change counted as ${RULES.worth / 60} minutes. Where a bus reports by GPS and the layer Buses is on, how late it is counts. Timetables: `,
      el('a', {href: 'https://www.traffic4cyprus.org.cy/en/dataset/publictransportstatic', target: '_blank', rel: 'noopener', textContent: 'Ministry of Transport, Communications and Works, through CyNAP'}), ', CC BY 4.0.');
    const box = el('section', {id: 'journey', className: 'panel', hidden: true}, grip, el('h2', {textContent: 'From here to there'}), brief, shut,
      el('div', {className: 'form'}, ends.from.row, swap, ends.to.row, el('div', {className: 'time', role: 'group', ariaLabel: 'When to leave'}, now, dayIn, timeIn)), said, list, rules);
    box.setAttribute('aria-label', 'Journey by bus and on foot'); grip.setAttribute('aria-controls', 'journey');
    const opener = key('Journey', () => box.hidden ? open(true) : close()), second = key('From here to there by bus', () => box.hidden ? open(true) : close(), {id: 'journey-open'});
    for (const b of [opener, second]) { b.setAttribute('aria-controls', 'journey'); b.ariaExpanded = 'false'; }
    $('#places').insertBefore(opener, $('#places').lastChild); ($('#search') || $('.layers')).after(second); document.body.append(box);
    document.head.append(el('style', {textContent: `
      #journey{top:12px;left:calc(var(--gap) + 276px);width:330px;max-height:calc(100vh - 150px - var(--raised,0px));overflow:auto;padding:12px 14px 10px}
      #journey h2{margin:0 40px 8px 0;font:700 16px/1.3 var(--mono)}
      #journey .shut{position:absolute;top:6px;right:6px;width:36px;height:36px;border:0;border-radius:8px;background:none;font-size:20px;line-height:1}
      #journey .shut:hover,#journey .way:hover,#journey .how button:hover,#journey .swap:hover{background:var(--panel-2)}
      #journey .grip,#journey .brief{display:none}
      #journey .form{display:grid;grid-template-columns:1fr 40px;gap:6px 6px;align-items:start}
      #journey .end{grid-column:1;display:grid;grid-template-columns:auto 1fr;gap:2px 8px;align-items:center}
      #journey .end label{color:var(--dim);min-width:2.6em}
      #journey input{min-width:0;min-height:38px;padding:0 9px;border:1px solid var(--line);border-radius:8px;background:var(--bg)}
      #journey input::placeholder{color:var(--dim)}
      #journey .end ul{grid-column:1/-1;list-style:none;margin:0;padding:0}
      #journey .end li{min-height:38px;padding:4px 8px;border-radius:8px;cursor:pointer}
      #journey .end li[aria-selected=true]{background:var(--panel-2);box-shadow:inset 3px 0 var(--accent)}
      #journey .end li b{display:block;font-weight:500;overflow-wrap:anywhere} #journey small{display:block;color:var(--dim);font-size:12px;overflow-wrap:anywhere}
      #journey .how{grid-column:2;display:flex;flex-wrap:wrap;gap:4px}
      #journey .how button,#journey .time button{min-height:34px;padding:0 10px;border:1px solid var(--line);border-radius:8px;background:none;font-size:13px;white-space:nowrap}
      #journey button[aria-pressed=true]{background:var(--accent);border-color:var(--accent);color:#14100a}
      #journey .swap{grid-column:2;grid-row:1/3;align-self:center;width:38px;height:38px;border:1px solid var(--line);border-radius:8px;background:none;font-size:17px}
      #journey .time{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:6px;align-items:center}
      #journey .time input{flex:1 1 122px;min-height:34px;color-scheme:dark} #journey .time input[type=date]{flex-basis:136px}
      #journey .said{margin:10px 0 4px;font-size:13px;overflow-wrap:anywhere}
      #journey .ways{list-style:none;margin:0;padding:0}
      #journey .ways>li{border-top:1px solid var(--line)}
      #journey .way{display:block;width:100%;min-height:44px;margin:2px 0;padding:6px 8px;border:0;border-radius:8px;background:none;text-align:left}
      #journey .way[aria-expanded=true]{background:var(--panel-2);box-shadow:inset 3px 0 var(--accent)}
      #journey .ways b{font:700 15px var(--mono)} #journey .ways i{font-style:normal;color:var(--dim);margin-left:4px}
      #journey .legs{list-style:none;margin:0 0 8px;padding:2px 8px 0}
      #journey .legs li{display:grid;grid-template-columns:3.4em 12px 1fr;column-gap:8px;padding:4px 0;font-size:13px;overflow-wrap:anywhere}
      #journey .legs time{font:500 13px var(--mono)} #journey .legs u{width:12px;height:12px;margin-top:3px;border-radius:3px;border:2px dotted var(--dim);text-decoration:none}
      #journey .legs u.line{border:1px solid var(--ink)}
      #journey .go{min-height:40px;margin:0 8px 10px;padding:0 14px;border:0;border-radius:9px;background:var(--accent);color:#14100a;font-weight:600}
      #journey .rules{margin:10px 0 0;padding-top:8px;border-top:1px solid var(--line);color:var(--dim);font-size:12px}
      #journey-open{display:block;width:100%;min-height:36px;margin:0 0 8px;padding:0 10px;border:1px solid var(--line);border-radius:8px;background:none;text-align:left}
      #journey-open:hover{background:var(--panel-2)} #journey-open[aria-expanded=true]{border-color:var(--accent)}
      #map.picking canvas{cursor:crosshair!important}
      @media (min-width:1101px){ body.journeying #top{max-width:calc(100vw - 690px)} }
      @media (min-width:721px) and (max-width:1100px){ #journey{left:var(--gap);width:300px;z-index:3} }      /* no room beside the layers: over them, until it is closed */
      @media (max-width:720px){
        /* one sheet at the bottom. The grip pulls it down to one line and up again; a finger can drag it */
        #journey{top:auto;bottom:0;left:0;right:0;width:auto;max-height:64vh;padding:0 12px max(10px,env(safe-area-inset-bottom));border-radius:14px 14px 0 0;z-index:3;touch-action:pan-y}
        #journey:not(.dragged){transition:transform .18s}
        #journey .grip{display:block;position:sticky;top:0;z-index:1;width:100%;height:34px;margin:0;border:0;background:none;touch-action:none}
        #journey .grip::before{content:'';display:block;width:44px;height:5px;margin:0 auto;border-radius:3px;background:var(--dim)}
        #journey .shut{top:28px} #journey h2{margin-bottom:6px}
        #journey.down>:not(.grip):not(.brief):not(.shut){display:none}
        #journey.down .brief{display:block;margin:0 40px 6px 0;font-weight:500;overflow-wrap:anywhere}
        #journey input{min-height:44px;font-size:16px}
        #journey-open{display:none}
        body.journeying #places{display:none} body.journeying #dock{transform:translateY(calc(-1 * var(--journey-height,0px)))}
        body.journeying #map .mapboxgl-ctrl-bottom-left,body.journeying #map .mapboxgl-ctrl-bottom-right{bottom:var(--journey-height,0px)}
        body.journeying #card{z-index:4}
      }
      @media (prefers-reduced-motion:reduce){ #journey{transition:none!important} }`}));
    new ResizeObserver(() => document.body.style.setProperty('--journey-height', (box.hidden ? 0 : box.offsetHeight) + 'px')).observe(box);

    const say = text => { if (said.textContent !== text) said.textContent = text; };
    const pull = down => { box.classList.toggle('down', down); grip.ariaExpanded = String(!down); grip.ariaLabel = down ? 'Pull the journey up' : 'Pull the journey down'; };
    { let from = null;                               // a finger on the grip drags the sheet: more than 40 pixels down puts it away, up brings it back
      grip.onpointerdown = e => { if (!phone()) return; from = e.clientY; box.classList.add('dragged'); try { grip.setPointerCapture(e.pointerId); } catch { /* a pointer that is gone already */ } };
      grip.onpointermove = e => { if (from != null) box.style.transform = `translateY(${Math.max(box.classList.contains('down') ? -40 : 0, e.clientY - from)}px)`; };
      const end = e => { if (from == null) return; const moved = e.clientY - from; from = null; box.classList.remove('dragged'); box.style.transform = '';
        if (Math.abs(moved) > 40) { pull(moved > 0); grip.skip = true; setTimeout(() => { grip.skip = false; }, 0); } };
      grip.onpointerup = end; grip.onpointercancel = end; grip.addEventListener('click', e => { if (grip.skip) e.stopImmediatePropagation(); }, true); }
    const open = focus => {
      box.hidden = false; document.body.classList.add('journeying'); pull(false); for (const b of [opener, second]) b.ariaExpanded = 'true';
      if (phone()) { $('#card').hidden = true; if (!$('#side').classList.contains('closed')) $('#fold').click(); }
      times(); put(); draw(); if (focus) (state.from ? state.to ? shut : ends.to.input : ends.from.input).focus({preventScroll: true});
      if (state.from && state.to) find(); else { say('Choose where the journey starts and where it ends: by name, with a click on the map, or where you are.'); address(); }
    };
    const close = () => {
      for (const k of ['from', 'to']) {
        ends[k].pending = null;
        if (!state[k]?.me) continue;
        state[k] = state.sentFrom = state.sentTo = state.answer = null;
        ends[k].input.value = ''; state.open = wanted = -1; state.busy = false; state.asked++;
        render();
      }
      const held = box.contains(document.activeElement); pick(null); box.hidden = true; document.body.classList.remove('journeying'); for (const b of [opener, second]) b.ariaExpanded = 'false'; take(); address(); if (held) (phone() ? opener : second).focus();
    };
    const times = () => { const ms = state.when ?? J.now(), [d, t] = stamp(ms).split('T'); now.ariaPressed = String(state.when == null); if (document.activeElement !== dayIn) dayIn.value = d; if (document.activeElement !== timeIn) timeIn.value = t; };
    for (const input of [dayIn, timeIn]) input.onchange = () => { const ms = unstamp(`${dayIn.value}T${timeIn.value}`); if (ms == null) return; state.when = ms; now.ariaPressed = 'false'; find(); };

    /* ---------- From and To: by name (what the search box finds, and nothing is asked from a search service), with a click on the map, or where the browser says we are ---------- */
    const choose = (k, place) => { ends[k].pending = null; state[k] = place; ends[k].input.value = place?.name || ''; lists(k, []); find(); };
    const lists = (k, hits) => { const e = ends[k]; e.hits = hits; e.active = 0;
      e.found.replaceChildren(...hits.map((x, i) => { const li = el('li', {id: `journey-${k}-${i}`, role: 'option', onclick: () => choose(k, {name: x.name, lon: x.lon, lat: x.lat})}, el('b', {textContent: x.name}), el('small', {textContent: x.words})); li.ariaSelected = String(!i); li.onmousedown = v => v.preventDefault(); return li; }));
      e.found.hidden = !hits.length; e.input.ariaExpanded = String(hits.length > 0); if (hits.length) e.input.setAttribute('aria-activedescendant', `journey-${k}-0`); else e.input.removeAttribute('aria-activedescendant'); };
    const typed = text => { const m = /^\s*(-?\d{1,2}(?:\.\d+)?)\s*[,; ]\s*(-?\d{1,2}(?:\.\d+)?)\s*$/.exec(text); return m && inside(+m[2], +m[1]) ? {name: `Point ${(+m[1]).toFixed(4)}, ${(+m[2]).toFixed(4)}`, lon: +m[2], lat: +m[1]} : null; };      // "35.17, 33.36": latitude first, as on a map
    const inside = (lon, lat) => lon >= ISLAND[0] && lon <= ISLAND[2] && lat >= ISLAND[1] && lat <= ISLAND[3];
    for (const k of ['from', 'to']) { const e = ends[k]; let turn = 0;
      const look = async () => { const mine = ++turn, text = e.input.value; if (!text.trim() || typeof SEARCH === 'undefined' || !SEARCH.find) return lists(k, []);
        const hits = await SEARCH.find(text, 6, ['ships', 'aircraft', 'roads', 'lines']).catch(() => []); if (mine === turn && document.activeElement === e.input && e.input.value === text) lists(k, hits); };      // not what moves, and not a line: a journey needs a place
      e.input.oninput = () => { e.pending = null; lists(k, []); look(); }; e.input.onfocus = () => { e.input.select(); pick(null); };
      e.input.onblur = () => setTimeout(() => { if (document.activeElement !== e.input) { turn++; lists(k, []); e.input.value = state[k]?.name || ''; } }, 200);
      e.input.onkeydown = v => { const n = e.hits.length;
        if ((v.key === 'ArrowDown' || v.key === 'ArrowUp') && n) { v.preventDefault(); e.active = (e.active + (v.key === 'ArrowDown' ? 1 : n - 1)) % n; [...e.found.children].forEach((li, i) => { li.ariaSelected = String(i === e.active); }); e.input.setAttribute('aria-activedescendant', `journey-${k}-${e.active}`); e.found.children[e.active].scrollIntoView({block: 'nearest'}); }
        else if (v.key === 'Enter') { v.preventDefault(); const x = e.hits[e.active], p = typed(e.input.value); if (p) choose(k, p); else if (x) choose(k, {name: x.name, lon: x.lon, lat: x.lat}); else look(); }
        else if (v.key === 'Escape' && n) { v.stopPropagation(); lists(k, []); } };
    }
    let picking = null;
    const pick = k => { picking = k; $('#map').classList.toggle('picking', !!k); for (const x of ['from', 'to']) ends[x].onMap.ariaPressed = String(x === k);
      if (k) { say(`Click the map where the journey ${k === 'from' ? 'starts' : 'ends'}. Escape lets go.`); if (phone()) pull(true); } };
    $('#map').addEventListener('click', e => {       // before the map's own click: while a place is chosen, a click opens no card
      if (!picking || !map || e.target !== map.getCanvas()) return;
      e.stopPropagation(); const r = e.target.getBoundingClientRect(), p = map.unproject([e.clientX - r.left, e.clientY - r.top]), k = picking;
      pick(null); if (phone()) pull(false);
      if (!inside(p.lng, p.lat)) return say('That place is outside the island. Click the map again after "On the map".');
      choose(k, {name: `Point ${p.lat.toFixed(4)}, ${p.lng.toFixed(4)}`, lon: +p.lng.toFixed(5), lat: +p.lat.toFixed(5)});
    }, true);
    addEventListener('keydown', e => { if (e.key === 'Escape' && picking) { pick(null); say(''); } });
    /* The browser is asked where we are only when the button is pressed. The answer stays in this panel: it is not kept in the browser and not written into the address. */
    const whereIAm = k => {
      if (!navigator.geolocation) return say('This browser cannot say where you are.');
      pick(null); say('Asking the browser where you are.');
      const request = ends[k].pending = {};
      navigator.geolocation.getCurrentPosition(p => { if (ends[k].pending !== request || box.hidden) return;
        const lon = p.coords.longitude, lat = p.coords.latitude;
        if (!inside(lon, lat)) return say('The browser says that you are not on the island. Choose the place by name or on the map.');
        choose(k, {name: 'Where I am', lon, lat, me: true}); }, () => { if (ends[k].pending === request && !box.hidden) say('The browser did not say where you are. Choose the place by name or on the map.'); }, {enableHighAccuracy: true, timeout: 15000, maximumAge: 60000});
    };

    /* ---------- the address keeps the journey: ?from=latitude,longitude,name&to=...&at=2027-01-04T08:30&way=1. Mapbox keeps the view behind the # and leaves this alone.
       "Where I am" is written as `me`, never as a place: who opens the address presses the button for his own. ---------- */
    const address = () => { const u = new URL(location.href), q = u.searchParams;
      for (const k of ['from', 'to']) { const p = !box.hidden && state[k]; if (p) q.set(k, p.me ? 'me' : `${p.lat.toFixed(5)},${p.lon.toFixed(5)},${p.name.slice(0, 60)}`); else q.delete(k); }
      if (!box.hidden && state.when != null) q.set('at', stamp(state.when)); else q.delete('at');
      if (!box.hidden && state.open >= 0) q.set('way', state.open + 1); else q.delete('way');
      if (u.href !== location.href) history.replaceState(history.state, '', u); };
    const fromAddress = () => { const q = new URLSearchParams(location.search); let any = false, me = false;
      for (const k of ['from', 'to']) { const v = q.get(k); if (v == null) continue; any = true; if (v === 'me') { me = true; continue; }
        const [lat, lon, ...name] = v.split(','), p = inside(+lon, +lat) && {lon: +lon, lat: +lat, name: name.join(',').slice(0, 60) || `Point ${(+lat).toFixed(4)}, ${(+lon).toFixed(4)}`}; if (p) { state[k] = p; ends[k].input.value = p.name; } }      // a name from an address is text from outside: it only ever becomes text
      if (!any) return;
      state.when = unstamp(q.get('at') || ''); wanted = Math.max(0, parseInt(q.get('way')) || 0) - 1;
      open(false); if (me) say('This journey starts or ends where its reader is. Press "Where I am" to use your own place.'); };
    let wanted = -1;

    /* ---------- asking the worker ---------- */
    let worker = null, broken = false;
    const delays = () => !bus.on || !bus.delay ? [] : (bus.items || []).flatMap(b => { if (!b.gps || !b.trip) return []; const late = bus.delay(b); return late == null ? [] : [{op: b.op.key, t: b.trip.t, start: b.trip.start, late, s: b.trip.s, over: !!b.trip.over}]; });
    const find = quiet => {
      // Never leave an old route selectable under new endpoints or a different departure time.
      if (state.answer && (state.sentFrom !== state.from || state.sentTo !== state.to || state.sentWhen !== state.when)) {
        state.answer = null; state.open = -1; render();
      }
      address(); draw();
      if (box.hidden || !state.from || !state.to) { if (!state.from || !state.to) { state.answer = null; state.open = -1; render(); } return; }
      if (broken) return say('The search cannot run in this browser: it could not start its worker.');
      if (state.when == null && !bus.on && bus.start) { bus.on = true; bus.start(); show(); rows(); }      // leaving now: the layer "Buses" says how late the buses are
      try { worker ??= Object.assign(new Worker(HERE), {onmessage: e => heard(e.data), onerror: () => { broken = true; state.busy = false; say('The search cannot run in this browser: it could not start its worker.'); }}); } catch { broken = true; return find(); }
      if (!quiet) say('Looking for ways.');
      state.sentFrom = state.from; state.sentTo = state.to; state.sentWhen = state.when;
      state.busy = true; state.at = Math.floor((state.when ?? J.now()) / 1000);
      worker.postMessage({id: ++state.asked, data: new URL(bus.from, location.href).href, from: [state.from.lon, state.from.lat], to: [state.to.lon, state.to.lat], at: state.at, delays: delays()});
    };
    const same = (a, b) => a && b && a.legs.length === b.legs.length && a.legs.every((l, i) => !l.walk === !b.legs[i].walk && l.op === b.legs[i].op && l.t === b.legs[i].t && l.start === b.legs[i].start);
    const heard = a => {
      if (a.id !== state.asked) return;              // an answer to an older question
      const before = state.answer?.ways[state.open]; state.busy = false; state.answer = a;
      state.open = wanted >= 0 ? Math.min(wanted, a.ways.length - 1) : a.ways.findIndex(w => same(w, before)); wanted = -1;
      render(); draw(state.open >= 0 && !before); address();
    };
    setInterval(() => { if (!box.hidden && !document.hidden && state.when == null && state.from && state.to && !state.busy && !picking) { times(); find(true); } }, 30000);      // "now" moves on, and so do the buses

    /* ---------- what was found ---------- */
    const head = a => {
      const out = [], at = a.at, first = a.ways.find(w => !w.alone), names = l => l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l.at(-1) : l[0];
      if (a.lost) return 'The timetables could not be loaded. Try again in a moment.';
      if (a.broken) return 'The search stopped with an error, and found nothing.';
      if (a.noStop) out.push(`No bus stop within ${RULES.ends / 1000} km on foot of the ${WHERE[a.noStop]}. The published timetables have no stop north of the UN buffer zone.`);
      else if (!first) out.push('No way by bus was found for the next seven days.');
      else if (dayOf(CYPRUS, first.dep * 1000) > dayOf(CYPRUS, at * 1000) && first.dep - at > 3600) out.push(`Nothing goes any more ${state.when == null ? 'today' : 'on ' + day(at)}. The first way leaves ${moment(first.dep, at)}.`);
      else out.push(`Ways after ${hm(at)}${state.when == null ? '' : ' on ' + day(at, true)}.`);
      if (a.ways.some(w => w.legs.some(l => l.late != null))) out.push('How late the buses are that report by GPS is counted.');
      if (a.ended?.length) out.push(`The timetable${a.ended.length > 1 ? 's' : ''} of ${names(a.ended.map(([n, d]) => `${n} (${date(d)})`))} ${a.ended.length > 1 ? 'have' : 'has'} ended.`);
      if (a.ending?.length) out.push(`The timetable${a.ending.length > 1 ? 's' : ''} of ${names(a.ending.map(([n, d]) => `${n} (${date(d)})`))} end${a.ending.length > 1 ? '' : 's'} within these seven days.`);
      if (a.early?.length) out.push(`Not yet: ${a.early.map(([n, d]) => `${n} from ${date(d)}`).join(', ')}.`);
      if (a.failed?.length) out.push(`Not loaded: ${a.failed.join(', ')}. Ways with ${a.failed.length > 1 ? 'their' : 'its'} buses are missing.`);
      return out.join(' ');
    };
    const late = s => { const m = Math.round(Math.abs(s) / 60); return Math.abs(s) <= 60 ? 'on time' : `about ${m} minute${m === 1 ? '' : 's'} ${s < 0 ? 'early' : 'late'}`; };
    const onRoad = w => { const l = w.legs.find(l => !l.walk), t = bus.now() / 1000; return l && t >= l.start + (l.late || 0) && t <= l.ends ? l : null; };
    const render = () => {
      const a = state.answer;
      brief.textContent = [state.from?.name || 'From', state.to?.name || 'To'].join(' → ') + (a?.ways.length ? ` · ${a.ways.length} way${a.ways.length > 1 ? 's' : ''}` : '');
      if (!a) { list.replaceChildren(); if (!state.busy && !picking) say(state.from || state.to ? `Choose where the journey ${state.from ? 'ends' : 'starts'}.` : 'Choose where the journey starts and where it ends: by name, with a click on the map, or where you are.'); return; }
      const held = [...list.querySelectorAll('.way')].indexOf(document.activeElement);
      say(head(a));
      list.replaceChildren(...a.ways.map((w, n) => {
        const rides = w.legs.filter(l => !l.walk), shown = n === state.open;      // a way leaves in the minute that has begun and is there in the minute that ends: never a minute too good
        const b = el('button', {type: 'button', className: 'way', onclick: () => { state.open = shown ? -1 : n; render(); draw(!shown); address(); }},
          el('b', {textContent: `${moment(Math.floor(w.dep / 60) * 60, a.at)} → ${moment(Math.ceil(w.arr / 60) * 60, w.dep)}`}), ' ', el('i', {textContent: mins(w.arr - w.dep)}),
          el('small', {textContent: w.alone ? `On foot all the way, ${metres(w.legs[0].metres)}` : [w.changes ? `${w.changes} change${w.changes > 1 ? 's' : ''}` : 'no change', `${mins(w.foot)} on foot`, `Line ${rides.map(l => l.line).join(', ')}`].join(' · ')}));
        b.ariaExpanded = String(shown);
        if (!shown) return el('li', {}, b);
        const where = (p, last) => p.name || (last ? state.to.name : state.from.name), road = onRoad(w);
        const steps = w.legs.flatMap((l, i) => {
          if (l.walk) return l.metres < 15 ? [] : [el('li', {}, el('time', {textContent: hm(l.dep)}), el('u'), el('span', {textContent: `Walk ${mins(l.arr - l.dep)}, ${metres(l.metres)}, to ${where(l.b, true)}`}))];
          const swatch = el('u', {className: 'line'}); if (l.colour) swatch.style.background = l.colour;
          return [el('li', {}, el('time', {textContent: hm(l.dep)}), swatch, el('span', {}, `Line ${l.line} to ${l.to} · ${l.by}`,
            el('small', {textContent: `from ${l.a.name}, ${l.stops} stop${l.stops > 1 ? 's' : ''}, at ${l.b.name} ${hm(l.arr)}` + (l.late != null ? ` · by GPS, ${late(l.late)}` : '')})))];
        });
        steps.push(el('li', {}, el('time', {textContent: hm(Math.ceil(w.arr / 60) * 60)}), el('u'), el('span', {textContent: `At ${state.to.name}`})));
        return el('li', {}, b, el('ol', {className: 'legs'}, ...steps), ...(road ? [key('Ride along', () => rideWith(road), {className: 'go'})] : []));
      }));
      if (held >= 0) list.querySelectorAll('.way')[held]?.focus({preventScroll: true});
    };

    /* ---------- the journey on the map: each line in its colour, walks dotted ---------- */
    /* The map gets the journey's layers and sources when the panel opens and loses them when it closes: a closed panel costs the map nothing, not even an empty layer
       in each picture. `kit` is what the page hands to every feature at each new style (see EXTRAS). */
    let kit = null;
    const LINES = ['journey-case', 'journey-bus', 'journey-walk', 'journey-stops', 'journey-names'], SOURCES = ['journey', 'journey-ends'];
    const put = () => {
      if (!kit || !map || !ready || box.hidden) return; const [add, css] = kit;
      for (const id of SOURCES) map.getSource(id) || map.addSource(id, {type: 'geojson', data: collection([]), ...(id === 'journey' ? {attribution: CREDIT} : {})});      // the credit shows while the panel is open
      const ride = ['==', ['get', 'kind'], 'bus'], wide = n => ['interpolate', ['linear'], ['zoom'], 8, n * .6, 15, n];
      add({id: 'journey-case', type: 'line', source: 'journey', filter: ride, layout: {'line-cap': 'round', 'line-join': 'round'}, paint: {'line-color': css('--ink'), 'line-width': wide(9), 'line-emissive-strength': 1}});
      add({id: 'journey-bus', type: 'line', source: 'journey', filter: ride, layout: {'line-cap': 'round', 'line-join': 'round'}, paint: {'line-color': ['get', 'c'], 'line-width': wide(5.5), 'line-emissive-strength': 1}});
      add({id: 'journey-walk', type: 'line', source: 'journey', filter: ['==', ['get', 'kind'], 'walk'], layout: {'line-cap': 'round'}, paint: {'line-color': css('--ink'), 'line-width': wide(5), 'line-dasharray': [0, 1.8], 'line-emissive-strength': 1}});
      add({id: 'journey-stops', type: 'circle', source: 'journey-ends', paint: {'circle-radius': ['case', ['has', 'end'], 8, 5.5], 'circle-color': ['case', ['has', 'end'], css('--accent'), css('--ink')], 'circle-stroke-color': css('--bg'), 'circle-stroke-width': 2, 'circle-emissive-strength': 1}});
      add({id: 'journey-names', slot: null, type: 'symbol', source: 'journey-ends', layout: {'text-field': ['get', 'name'], 'text-font': ['DIN Pro Medium', 'Arial Unicode MS Regular'], 'text-size': 12.5, 'text-offset': [0, 1], 'text-anchor': 'top', 'text-optional': true, 'text-max-width': 10},
        paint: {'text-color': css('--ink'), 'text-halo-color': css('--bg'), 'text-halo-width': 1.4, 'text-emissive-strength': 1}});
      for (const id of LINES) map.setLayoutProperty(id, 'visibility', 'visible');      // said, not only meant: a test and the console can ask
    };
    const take = () => { if (!map || !ready) return; try { for (const id of LINES) map.getLayer(id) && map.removeLayer(id); for (const id of SOURCES) map.getSource(id) && map.removeSource(id); } catch { /* a style on its way out has them no more */ } };
    const draw = fit => {
      if (!map || !ready || !map.getSource('journey')) return;
      const w = !box.hidden && state.answer?.ways[state.open], lines = [], spots = [];
      if (!box.hidden) for (const k of ['from', 'to']) if (state[k]) spots.push(feature('Point', [state[k].lon, state[k].lat], {name: k === 'from' ? 'From' : 'To', end: true}));
      for (const l of w ? w.legs : []) {
        if (l.walk) { if (l.metres >= 15) lines.push(feature('LineString', [[l.a.lon, l.a.lat], [l.b.lon, l.b.lat]], {kind: 'walk'})); continue; }
        lines.push(feature('LineString', l.road, {kind: 'bus', c: l.colour || '#d9c9a8'}));
        spots.push(feature('Point', [l.a.lon, l.a.lat], {name: `${hm(l.dep)} ${l.a.name}`}), feature('Point', [l.b.lon, l.b.lat], {name: `${hm(l.arr)} ${l.b.name}`}));
      }
      map.getSource('journey').setData(collection(lines)); map.getSource('journey-ends').setData(collection(spots));
      if (!fit || !w) return;
      // The map writes its centre into the shared hash. Never centre on the midpoint of a private
      // walk: fit the full walking allowance around its public stop (or the other endpoint) instead.
      if (w.alone && state.from.me && state.to.me) return;
      const all = w.legs.flatMap((l, i) => {
        if (!l.walk) return l.road;
        const anchor = !i && state.from.me ? l.b : i === w.legs.length - 1 && state.to.me ? l.a : null;
        if (!anchor) return [[l.a.lon, l.a.lat], [l.b.lon, l.b.lat]];
        const d = (w.alone ? RULES.alone : RULES.ends) / RULES.spread;
        return [[anchor.lon - d / MX, anchor.lat - d / MY], [anchor.lon + d / MX, anchor.lat + d / MY]];
      }), xs = all.map(p => p[0]), ys = all.map(p => p[1]);
      // room for the journey beside the panel, or above the sheet of a phone; never so little that nothing is left of the map
      const side = phone() ? 0 : box.getBoundingClientRect().right, top = phone() ? 120 : 70, left = Math.min(side + 30, innerWidth - 260), right = phone() ? 30 : 70, bottom = Math.max(40, Math.min(phone() ? box.offsetHeight + 60 : 120, innerHeight - top - 140));
      stopTour(); go(-1); map.setPadding({left: 0, right: 0, top: 0, bottom: 0});
      map.fitBounds([[Math.min(...xs), Math.min(...ys)], [Math.max(...xs), Math.max(...ys)]], {padding: {left, right, top, bottom}, maxZoom: 16, pitch: 0, bearing: 0, duration: calm ? 0 : 2500, essential: true});
    };
    EXTRAS.push((add, css) => { kit = [add, css]; put(); draw(); });

    /* ---------- "Ride along" with the first bus, while it is on the road: the bus that reports by GPS if the page knows which trip it drives, else the one of the timetable ---------- */
    const rideWith = async leg => {
      if (!bus.on) { bus.on = true; bus.start(); show(); rows(); }
      for (let i = 0; i < 60; i++) {
        const items = bus.items || []; let op = null; for (const x of items) { op = x.stop ? x.uses.find(u => u[0].key === leg.op)?.[0] : x.op?.key === leg.op ? x.op : null; if (op) break; }
        const b = op && (items.find(b => b.gps && b.op === op && b.trip?.t === leg.t && b.trip.start === leg.start && bus.delay(b) != null) || items.find(b => b.bus && !b.gps && b.op === op && b.t === leg.t && b.start === leg.start)
          || (bus.where({op, t: leg.t, start: leg.start}, bus.now()) ? {bus: true, op, t: leg.t, start: leg.start} : null));
        if (b) { if (phone()) pull(true); return bus.ride(b); }
        if (bus.lost || op) break;
        await new Promise(r => setTimeout(r, 250));
      }
      say('The bus of this way is not on the road any more.');
    };
    fromAddress();
  }
}
