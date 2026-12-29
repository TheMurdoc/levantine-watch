/* Buses of all seven operators: by GPS where a line's buses report their position, by the timetable everywhere else, and the next departures at a stop.
   The collector (collector/buses.py) turns the operators' timetables into data/buses/index.json and one file for each operator. The comment
   at the top of that module says what is in a file. The positions come from cyprusbus.info, see "real positions" below. Nothing is loaded before the layer is
   switched on, except the small index when somebody searches, so that lines are found.
   A later feature can move the clock: LAYERS.buses.now = () => some time in milliseconds; refresh('buses'). The tests do that. With another time than now
   everything is by the timetable. */
{
  const BY = 'by timetable', GPS = 'by GPS, from cyprusbus.info by Roman Iakimenok', CYPRUS = 'Asia/Nicosia', MX = 91188, MY = 111320;      // metres in a degree of longitude and latitude at 35° N, as in the collector
  const CREDIT = 'Bus timetables: <a href="https://www.traffic4cyprus.org.cy/en/dataset/publictransportstatic" target="_blank" rel="noopener">Ministry of Transport, Communications and Works, through CyNAP</a>, CC BY 4.0';
  const LIVE_CREDIT = 'Live bus positions: <a href="https://cyprusbus.info" target="_blank" rel="noopener">cyprusbus.info by Roman Iakimenok</a>';
  // Our own colours, chosen to be told apart on the map. They are not the colours of the operators' buses.
  const COLOURS = {npt: '#ff6b9d', emel: '#ffb347', lpt: '#35d0ba', osypa: '#c792ea', osea: '#7fd1ff', intercity: '#b5e853', pame: '#ffffff'}, SPARE = ['#ff9e80', '#80cbc4', '#e6ee9c', '#b39ddb'];
  const L = LAYERS.buses = {name: 'Buses', on: false, ids: ['buses-stops', 'buses-names', 'buses', 'buses-box', 'buses-line'], colour: '#ff8fb1', note: GPS, thanks: a => ['Buses: ', a('https://cyprusbus.info', 'cyprusbus.info by Roman Iakimenok')], from: DATA.replace('live.json', 'buses/'), now: () => Date.now(),
    start() { timer ??= setInterval(tick, 1000); load(); draw(); }};
  const ops = [], stops = [], seen = new Map(), failed = [];      // operators whose file has come; every stop once, whoever uses it; where a stop is in `stops`
  const known = new Map(), waiting = new Set();   // a stop by its id, for good; operators whose file is still on its way: the row names them, so that a half-loaded layer does not look whole
  let index = null, asking = null, loading = null, lines = [], timer = null, route = null, today = null, boxed = false, stopsDrawn = false, routeDrawn = null;

  /* ---------- time. A timetable counts from "noon minus 12 hours" of its day, in its own zone: that is midnight, except on the two days when the clocks change ---------- */
  const clocks = {};
  const wall = (zone, ms) => {                    // what the clocks of the zone show, written as if it were UTC
    const f = clocks[zone] ??= new Intl.DateTimeFormat('en-GB', {timeZone: zone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit'}), p = {};
    for (const x of f.formatToParts(ms)) p[x.type] = +x.value;
    return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  };
  const dayOf = (zone, ms) => Math.floor(wall(zone, ms) / 864e5);                                                                   // the date there, as days since 1970
  const base = (zone, day) => { const noon = day * 864e5 + 432e5; return (2 * noon - wall(zone, noon)) / 1000 - 43200; };          // when that day's timetable starts, in seconds since 1970
  const hm = s => new Date(s * 1000).toLocaleTimeString('en-GB', {timeZone: CYPRUS, hour: '2-digit', minute: '2-digit', hourCycle: 'h23'});
  const date = iso => new Date(iso + 'T12:00Z').toLocaleDateString('en-GB', {timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric'});
  const when = (s, now) => {                      // "08:05", "tomorrow 08:05", "Mon 08:05": Cyprus time
    const days = dayOf(CYPRUS, s * 1000) - dayOf(CYPRUS, now * 1000);
    if (days >= 7) return new Date(s * 1000).toLocaleDateString('en-GB', {timeZone: CYPRUS, day: 'numeric', month: 'short'}) + ' ' + hm(s);
    return (days < 1 ? '' : days === 1 ? 'tomorrow ' : new Date(s * 1000).toLocaleDateString('en-GB', {timeZone: CYPRUS, weekday: 'short'}) + ' ') + hm(s);
  };

  /* ---------- the files ---------- */
  const list = () => asking ??= get(L.from + 'index.json').then(x => {                   // operators, lines, dates: small
    if (!Array.isArray(x?.operators) || !x.operators.length) throw Error('no operators');
    index = x;
    lines = x.operators.flatMap(e => (e.lines || []).map(l => ({...l, op: e, lon: (l.box[0] + l.box[2]) / 2, lat: (l.box[1] + l.box[3]) / 2})));
  }).catch(e => { asking = null; throw e; });
  const load = () => loading ??= (async () => {                                         // an operator's file comes when the layer is first switched on
    L.note = undefined; L.lost = false; failed.length = 0; rows();                       // the row says "loading"
    try { await list(); } catch { loading = null; L.lost = true; rows(); return; }
    const missing = index.operators.filter(e => !ops.some(op => op.key === e.key));
    for (const e of missing) waiting.add(e.name);
    tell();
    await Promise.all(missing.map(async e => {
      try { take(e, index.operators.indexOf(e), await get(L.from + e.file)); } catch { failed.push(e.name); }
      waiting.delete(e.name); tell(); draw(); document.dispatchEvent(new Event('layers-refreshed'));           // the search looks again: the stops of this operator can be found now
      if (openStop && !$('#card').hidden && openStop.heading.isConnected && openStop.count !== openStop.stop.uses.length) {
        const focused = $('#card .close') === document.activeElement;
        stopCard(openStop.stop);
        if (focused) $('#card .close').focus();
      }
    }));
    if (failed.length) loading = null;                         // the next switch retries only the operators that failed
  })();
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
  const take = (e, n, d) => {
    if (d?.key !== e.key || !['stops', 'routes', 'trips', 'services', 'times', 'patterns', 'shapes'].every(k => Array.isArray(d[k]) && d[k].length)
        || d.stops.some(s => !Array.isArray(s) || !Number.isFinite(s[3]) || !Number.isFinite(s[4]))
        || d.patterns.some(([r, shape, , calls, far]) => !d.routes[r] || !d.shapes[shape] || calls.length !== far.length || calls.some(i => !d.stops[i]))
        || d.times.some(([p, gaps]) => d.patterns[p]?.[3].length !== gaps.length + 1)
        || d.trips.some(([t, s, starts]) => !d.times[t] || !d.services[s] || !Array.isArray(starts))) throw Error('not a timetable');
    let zone = d.zone; try { wall(zone, 0); } catch { zone = CYPRUS; }
    const op = {...d, n, zone, name: e.name, area: e.area, entry: e, colour: COLOURS[e.key] || SPARE[n % SPARE.length], day0: Math.round(Date.parse(d.from + 'T00:00Z') / 864e5), days: d.services[0].length,
      plans: new Map(), paths: [], knots: [], at: [], places: []};
    for (const [p, gaps] of d.times) { const at = [0]; for (const g of gaps) at.push(at.at(-1) + g * d.unit); op.at.push(at); }      // seconds from the start of a trip to each of its stops
    ops.push(op); ops.sort((a, b) => a.n - b.n); settle();
  };
  /* Every stop once, whoever uses it. Operators and stops are always in the order of the list, whichever file came first: what a card or the search says
     must not depend on the network. A stop that several operators use is named by the first of them. */
  const settle = () => {
    stops.length = 0; seen.clear();
    for (const op of ops) op.stops.forEach(([id, code, name, lon, lat, el], i) => {
      if (!seen.has(id)) {
        const s = known.get(id) || known.set(id, {stop: true, id}).get(id);            // the same thing as before, so that an open card or a search result stays true
        seen.set(id, stops.length); stops.push(Object.assign(s, {code, name, el, lon, lat, uses: []}));
      }
      op.places[i] = seen.get(id); stops[op.places[i]].uses.push([op, i]);
    });
    stopsDrawn = false;
  };
  /* What the row says. A timetable that has run out is named: the layer never just shows nothing. */
  let nextEnd = Infinity;
  const ended = (e, day, now) => {
    if (e.to >= day) return false;
    const op = ops.find(o => o.key === e.key);
    if (!op) return true;
    // A service date can end with a trip past midnight, even on the last day.
    if (op.lastEnd == null) {
      op.lastEnd = -Infinity;
      for (const n of [op.days - 2, op.days - 1]) for (const [, end] of plan(op, op.day0 + n)) op.lastEnd = Math.max(op.lastEnd, end);
    }
    return now > op.lastEnd;
  };
  const tell = () => {
    const day = new Date(wall(CYPRUS, L.now())).toISOString().slice(0, 10), all = index.operators, over = all.filter(e => ended(e, day, L.now() / 1000)), early = all.filter(e => e.from > day);
    nextEnd = Math.min(Infinity, ...ops.filter(o => o.to < day && o.lastEnd >= L.now() / 1000).map(o => o.lastEnd));
    today = dayOf(CYPRUS, L.now());
    const said = L.note, lost = L.lost, named = set => all.filter(e => set.includes(e.name)).map(e => e.name).join(', ');
    L.lost = !ops.length && !waiting.size && failed.length >= all.length;
    L.note = L.lost ? undefined : [how, waiting.size ? 'Loading: ' + named([...waiting]) : '', over.length === all.length ? 'All timetables ended, the last on ' + date(all.map(e => e.to).sort().at(-1)) : over.length ? 'Ended: ' + over.map(e => `${e.name} ${date(e.to)}`).join(', ') : '',
      early.length ? 'Not yet: ' + early.map(e => `${e.name} from ${date(e.from)}`).join(', ') : '', failed.length ? 'Not loaded: ' + named(failed) : ''].filter(Boolean).join('. ');
    if (said !== L.note || lost !== L.lost) rows();
  };

  /* ---------- where a bus is ---------- */
  const plan = (op, day) => {                        // every trip of one day: start and end in seconds since 1970, and its row in `times`; sorted by start
    let p = op.plans.get(day);
    if (!p) {
      p = []; const n = day - op.day0, t0 = base(op.zone, day);
      if (n >= 0 && n < op.days) for (const [t, s, starts] of op.trips) if (op.services[s][n] === '1') for (const a of starts) p.push([t0 + a * op.unit, t0 + a * op.unit + op.at[t].at(-1), t]);
      p.sort((a, b) => a[0] - b[0]);
      op.plans.set(day, p); if (op.plans.size > 12) op.plans.delete(op.plans.keys().next().value);
    }
    return p;
  };
  const path = (op, i) => op.paths[i] ??= (() => { const pts = decode(op.shapes[i]), cum = [0]; for (let k = 1; k < pts.length; k++) cum.push(cum[k - 1] + Math.hypot((pts[k][0] - pts[k - 1][0]) * MX, (pts[k][1] - pts[k - 1][1]) * MY)); return {pts, cum}; })();
  const spot = ({pts, cum}, d) => {                 // `d` metres along a path: longitude, latitude, heading
    let a = 0, b = cum.length - 1;
    while (b - a > 1) { const m = (a + b) >> 1; if (cum[m] <= d) a = m; else b = m; }
    const f = cum[b] > cum[a] ? Math.min(1, Math.max(0, (d - cum[a]) / (cum[b] - cum[a]))) : 0, [x0, y0] = pts[a], [x1, y1] = pts[b];
    return [x0 + (x1 - x0) * f, y0 + (y1 - y0) * f, Math.atan2((x1 - x0) * MX, (y1 - y0) * MY) * 180 / Math.PI];
  };
  /* The timetable gives whole minutes, and several stops often share one. The bus is at the first of them when the minute begins and passes the others
     during that minute, at an even pace along its shape. So it never jumps, and it is at every stop within the minute that the timetable names. */
  const knot = (op, t) => op.knots[t] ??= (() => {
    const at = op.at[t], far = op.patterns[op.times[t][0]][4], k = at.map((s, i) => [s, far[i]]);
    for (let i = 0; i < at.length;) {
      let j = i + 1;
      while (j < at.length && at[j] === at[i]) j++;
      if (j === at.length) { k[i][1] = far.at(-1); break; } // arrive at the terminal on time
      // Keep an even speed if possible; otherwise reach the last tied stop by :59.
      const span = far[j - 1] - far[i];
      if (span > 0) {
        const duration = Math.min(59, (at[j] - at[i]) * span / (far[j] - far[i]));
        for (let n = i + 1; n < j; n++) k[n][0] += duration * (far[n] - far[i]) / span;
      }
      i = j;
    }
    return k;
  })();
  const place = (op, t, s) => {                      // a bus `s` seconds after its start: longitude, latitude, heading
    const k = knot(op, t), line = path(op, op.patterns[op.times[t][0]][1]);
    let i = 1; while (i < k.length - 1 && k[i][0] < s) i++;
    const [t0, d0] = k[i - 1], [t1, d1] = k[i] || k[0];
    return spot(line, t1 > t0 ? d0 + (d1 - d0) * Math.min(1, Math.max(0, (s - t0) / (t1 - t0))) : d1);
  };
  const running = (now) => {
    const out = reporting(now * 1000); if (dirty) match(now);
    for (const op of [...ops]) try { const d = dayOf(op.zone, now * 1000);
      for (const day of [d - 2, d - 1, d, d + 1]) for (const [a, b, t] of plan(op, day)) { // 47:xx and noon minus 12 hours across clock changes
        if (a > now) break;
        if (now <= b && !taken.has(`${op.n} ${t} ${a}`) && !(hidden.size && (hidden.has(op.key + ' ' + op.routes[op.patterns[op.times[t][0]][0]][0]) || hidden.has(op.key + ' ' + group(op, op.times[t][0]))))) { const [lon, lat, way] = place(op, t, now - a); out.push({bus: true, op, t, start: a, lon, lat, way}); }
      }
    } catch { ops.splice(ops.indexOf(op), 1); failed.push(op.name); settle(); tell(); }      // a file that does not hold what it should: its operator is named in the row
    return out;
  };

  /* ---------- real positions. The operators report where their buses are, and https://cyprusbus.info passes that on as JSON that a web page may read. It is the
     work of Roman Iakimenok: his name stands in the map's credits and on the card of every such bus. Please keep it there.
     One question in 20 seconds, only while the layer is on and in sight, and a minute's rest after a failure. A bus reports about every 30 seconds. Between two reports it is
     drawn on its way from one to the other along its route, so it is about a minute behind, but on the road. A trip that such a bus explains is drawn from
     there; the other trips of its line, and the other lines, by the timetable ("which trip a bus is on", below). After three minutes without news everything is by the timetable again.
     The feed's `label` is a number plate at four of the operators. It is not read, kept or shown. ---------- */
  const LIVE = {npt: 'npt', emel_limassol: 'emel', lpt: 'lpt', osypa_pafos: 'osypa', osia_famagusta: 'osea', intercity: 'intercity', pame_express: 'pame'};
  const OLD = 180e3, gps = new Map(), plain = s => String(s ?? '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
  const far = (q, w) => Math.hypot((q[0] - w[0]) * MX, (q[1] - w[1]) * MY);
  let how = GPS, pause = 0, asked = false, answered = null;         // answered: did the last question bring positions? null = not asked yet
  L.live = 'https://api.cyprusbus.info/cy/bus-positions'; L.every = 20e3;                  // '' switches the real positions off
  const upon = (op, p, x, was) => {                 // where on the route `p` a report lies: [how badly it fits, metres along the route], or null
    const {pts, cum} = path(op, op.patterns[p][1]), east = Math.sin(x.heading * Math.PI / 180), north = Math.cos(x.heading * Math.PI / 180), wide = was?.p === p ? 100 : 60; let best = null;
    for (let i = 1; i < pts.length; i++) {
      const ax = (pts[i - 1][0] - x.lon) * MX, ay = (pts[i - 1][1] - x.lat) * MY, dx = (pts[i][0] - pts[i - 1][0]) * MX, dy = (pts[i][1] - pts[i - 1][1]) * MY, long = Math.hypot(dx, dy);
      const f = long ? Math.min(1, Math.max(0, -(ax * dx + ay * dy) / long ** 2)) : 0, off = Math.hypot(ax + dx * f, ay + dy * f), s = cum[i - 1] + long * f;
      if (off > wide || best && off >= best[0]) continue;
      const cost = off + (x.speed > 1.5 && dx * east + dy * north < 0 ? 80 : 0) + (was?.p === p && (s < was.s1 - 60 || s > was.s1 + 2500) ? 40 : 0);      // against the road; back again on a route that uses a road twice
      if (!best || cost < best[0]) best = [cost, s];
    }
    return best;
  };
  const along = (b, ms) => {                        // where it is drawn at a moment: longitude, latitude, heading, metres along its route
    const f = b.t1 > b.t0 ? Math.min(1, Math.max(0, (ms - b.t0) / (b.t1 - b.t0))) : 1;
    if (b.p != null) { const d = b.s0 + (b.s1 - b.s0) * f; return [...spot(path(b.op, b.op.patterns[b.p][1]), d), d]; }
    return [b.a[0] + (b.z[0] - b.a[0]) * f, b.a[1] + (b.z[1] - b.a[1]) * f, b.turn];
  };
  const hear = (x, now) => {
    const id = String(x?.vehicle_id), op = ops.find(o => o.key === LIVE[id.split(':')[0]]), seen = Date.parse(x?.last_update), r = {lon: num(x?.lon), lat: num(x?.lat), speed: Math.max(0, num(x?.speed) ?? 0), heading: num(x?.heading) ?? 0};
    if (!op || !(Math.abs(now - seen) < OLD) || !(r.lat > 34.4 && r.lat < 35.8 && r.lon > 32.1 && r.lon < 34.7)) return;
    const was = gps.get(id), line = String(x.route_short_name ?? '').slice(0, 12), name = plain(x.route_long_name), to = plain(x.trip_headsign), cut = String(x.trip_headsign).length > 16; if (was?.seen >= seen) return;
    // The long name of a route tells the direction nearly always: all 261 buses on the road on 28 December 2026 had one of ours. A bus that is not on that route can be on another
    // one of its line, but only its movement can say so. The feed cuts a headsign at 17 characters.
    const all = op.patterns.flatMap(([route], p) => op.routes[route][0] === line ? [p] : []), same = all.filter(p => plain(op.routes[op.patterns[p][0]][1]) === name), mine = same.length ? same : all;
    const says = p => { const g = plain(goal(op, p)); return g === to || cut && g.startsWith(to); }, told = mine.find(says); let best = null;
    for (const p of all) {
      const at = upon(op, p, r, was), other = !mine.includes(p); if (!at || other && was?.p !== p && !(r.speed > 1.5 && at[0] < 60)) continue;
      const cost = at[0] + (other ? 100 : told != null && !says(p) ? 50 : 0) - (was?.p === p ? 15 : 0);
      if (!best || cost < best.cost) best = {cost, p, s: at[1]};
    }
    dirty = true;
    const as = same[0] ?? best?.p ?? told, ends = new Set(mine.map(p => goal(op, p)));           // names come from our own file: the collector has cleaned them
    const b = was || {bus: true, gps: true, id}, from = was && along(b, now), here = [r.lon, r.lat], gone = from ? far(from, here) : 0; let go = 0;
    if (best && !was) { b.s1 = best.s; b.s0 = Math.max(0, best.s - r.speed * 18); }      // heard for the first time: it comes the last stretch, so that it moves at once
    else if (best) {                                 // from where it is drawn now, along the route, to where it reports to be
      const at = was.p === best.p ? from[3] : upon(op, best.p, {lon: from[0], lat: from[1], speed: 0, heading: 0})?.[1], ahead = best.s - at;
      const near = ahead > -60 && ahead < Math.min(1700, 300 + 3 * gone);                // else it jumps: back, or over a gap that no bus drives in that time
      b.s1 = near && ahead < 0 ? at : best.s; b.s0 = near ? at : b.s1; if (near) go = ahead;                     // a report slightly behind is noise: the bus stands
    } else {
      if (from && gone < 1500) go = gone;
      b.a = go ? from.slice(0, 2) : here; b.z = here; b.turn = go > 8 ? Math.atan2((here[0] - b.a[0]) * MX, (here[1] - b.a[1]) * MY) * 180 / Math.PI : r.speed > 1.5 ? r.heading : from ? from[2] : r.heading;
    }
    b.t0 = now; b.t1 = now + 1000 * Math.max(was ? Math.min(50, Math.max(5, (seen - was.seen) / 833)) : 30, go / 28);       // a little slower than the reports come, so that it does not stop and go, and at most 100 km/h
    if (best && (b.p !== best.p || !b.rest || Math.abs(b.s1 - b.rest[0]) > 50)) b.rest = [b.s1, seen];      // where and since when it has been standing
    gps.set(id, Object.assign(b, {r, spots: {}, g: same.length ? group(op, same[0]) : null, op, line: mine.length || /\d/.test(line) ? line : 'Bus', seen, speed: r.speed, p: best ? best.p : null, to: told != null ? goal(op, told) : ends.size === 1 ? [...ends][0] : '', name: as == null ? '' : op.routes[op.patterns[as][0]][1]}));
  };
  const reporting = ms => {                         // the buses that have reported lately, each always as the same object
    const out = [];
    for (const [id, b] of gps) if (Math.abs(ms - b.seen) < OLD && ops.includes(b.op)) { [b.lon, b.lat, b.way] = along(b, ms); out.push(b); } else { gps.delete(id); dirty = true; }
    return out;
  };
  const ask = async () => {
    if (!L.live || !L.on || asked || !index || waiting.size || performance.now() < pause || document.hidden || Math.abs(L.now() - Date.now()) > 6e4) return;
    asked = true; pause = performance.now() + L.every;
    try { const {buses} = await get(L.live), now = L.now(); if (!Array.isArray(buses)) throw Error('no list'); for (const x of buses.slice(0, 2000)) hear(x, now); answered = true; }
    catch { pause = performance.now() + 3 * L.every; answered = false; }
    asked = false; if (L.on) draw();
  };

  /* ---------- which trip a bus is on, and how late it is. The positions name a line and a route, but no trip and no delay, so the page works both out,
     and says "about". All buses of a route are compared at once with all trips that should be on it: a bus on a trip is as late as the time of its report minus the time
     at which that trip should be at its place. Each bus gets one trip, no trip gets two buses, and the answer is the one in which the buses are least early or late
     together. Because being late costs more the later a bus is, buses keep the order of their trips: they seldom overtake each other. A bus may be 5 minutes early to
     30 minutes late. At its first stop before its time it waits, and is not early. Then every bus is asked: how much worse is the best answer in which it is on another
     trip, or on none, and how much worse would another trip be for this bus alone? If either is nearly as good, nothing is said about this bus, rather than a guess.
     Measured against the operators' own feed on the evening of 29 December 2026: two buses in three get an answer, and 99.6% of the answers name the operators' trip.
     docs/cyprus-3d/live-buses-report.md has the numbers and the reason for every limit here. tools/buses/measure.js makes them again. ---------- */
  const EARLY = 300, LATE = 1800, AHEAD = 600, DOUBT = [1200, 2700, 2400], NEAR = 60, START = 150, PARKED = 300e3, NONE = 10, IDLE = 5, UNSURE = 3, KEEP = 3, FAR = 1e6;      // seconds; the same three limits for a doubt; metres beyond the ends of a route, and round a first or last stop (a station is large); milliseconds; then prices
  const taken = new Set(), hidden = new Set(), riding = new Map();     // trips that a bus explains; lines and routes with a bus that is not on its road; the bus of a trip, where that is sure
  let dirty = false, matched = false;
  const group = (op, p) => (op.groups ??= [])[p] ??= op.routes[op.patterns[p][0]][0] + '\n' + plain(op.routes[op.patterns[p][0]][1]);       // a route: the line and the long name, which tells the direction
  const due = (op, t, s) => {                       // how many seconds after its start a trip should be `s` metres along its route
    const k = knot(op, t); let i = 1; while (i < k.length - 1 && k[i][1] < s) i++;
    const [t0, d0] = k[i - 1], [t1, d1] = k[i]; return d1 > d0 ? t0 + (t1 - t0) * Math.min(1, Math.max(0, (s - d0) / (d1 - d0))) : s > d0 ? t1 : t0;
  };
  const price = (late, wait) => { const m = late / 60; return (m < 0 ? -m / 3.5 : m / 5) + m * m / 400 + wait / 300; };       // measured: of the buses under way, about one in ten was 5 minutes late and one in ten 4 minutes early
  const fit = (b, a, t) => {                        // bus `b` on the trip that starts at `a`: [price, seconds late, waiting at the first stop, at the last stop, seconds to wait, at the first stop, within the limits, metres along that trip's route], or null
    const op = b.op, p = op.times[t][0], k = knot(op, t), first = k[0][1], last = k.at(-1)[1];
    const s = p === b.p || op.patterns[p][1] === op.patterns[b.p][1] ? b.s1 : b.spots[p] ??= upon(op, p, b.r)?.[1] ?? -1e9;      // the same road, or another route of the same name
    if (s < first - NEAR || s > last + NEAR) return null;
    let late = b.seen / 1000 - a - due(op, t, s), wait = 0;
    if (late < 0 && s <= first + START) { wait = -late; late = 0; }
    if (late < -DOUBT[0] || late > DOUBT[1] || wait > DOUBT[2]) return null;
    const kept = b.sure && s > first + START && b.trip.t === t && b.trip.start === a;      // a bus that was sure stays with its trip once it has left. At the terminal it may just be parked
    return [price(late, wait) - (kept ? KEEP : 0), late, wait > 0, s >= last - START, wait, s <= first + START, late >= -EARLY && late <= LATE && wait <= AHEAD, s];
  };
  const assign = c => {                             // each row gets a column of its own at the lowest total price (the Hungarian method). At least as many columns as rows
    const n = c.length, m = c[0].length, u = Array(n + 1).fill(0), v = Array(m + 1).fill(0), p = Array(m + 1).fill(0), way = Array(m + 1).fill(0);
    for (let i = 1; i <= n; i++) {
      p[0] = i; let j0 = 0; const least = Array(m + 1).fill(Infinity), used = Array(m + 1).fill(false);
      do { used[j0] = true; const i0 = p[j0]; let step = Infinity, j1 = 0;
        for (let j = 1; j <= m; j++) if (!used[j]) { const x = c[i0 - 1][j - 1] - u[i0] - v[j]; if (x < least[j]) { least[j] = x; way[j] = j0; } if (least[j] < step) { step = least[j]; j1 = j; } }
        for (let j = 0; j <= m; j++) if (used[j]) { u[p[j]] += step; v[j] -= step; } else least[j] -= step;
        j0 = j1; } while (p[j0]);
      do { const j1 = way[j0]; p[j0] = p[j1]; j0 = j1; } while (j0);
    }
    const to = Array(n).fill(-1); let total = 0; for (let j = 1; j <= m; j++) if (p[j]) { to[p[j] - 1] = j - 1; total += c[p[j] - 1][j - 1]; }
    return [to, total];
  };
  const match = now => {
    dirty = false; matched = true; taken.clear(); hidden.clear(); riding.clear();
    const sets = new Map();
    for (const b of gps.values()) {
      if (b.p == null) { hidden.add(b.op.key + ' ' + (b.g ?? b.line)); b.trip = null; b.sure = false; b.late = null; continue; }     // not on a road of its line: it could be any trip of its route
      const key = b.op.key + ' ' + group(b.op, b.p); (sets.get(key) || sets.set(key, {op: b.op, buses: [], trips: []}).get(key)).buses.push(b);
    }
    for (const op of new Set([...sets.values()].map(x => x.op))) { const d = dayOf(op.zone, now * 1000);
      for (const day of [d - 2, d - 1, d, d + 1]) for (const [a, z, t] of plan(op, day)) { if (a > now + DOUBT[2] + OLD / 1000) break; if (z > now - DOUBT[1] - OLD / 1000) sets.get(op.key + ' ' + group(op, op.times[t][0]))?.trips.push([a, t]); } }
    for (const {op, buses, trips} of sets.values()) {
      // One private "no trip" column per bus. Interchangeable copies make the solver revisit every other idle bus on a crowded route.
      const m = trips.length, fits = buses.map(b => trips.map(([a, t]) => fit(b, a, t))), c = fits.map((row, i) => [...row.map(x => x ? x[0] : FAR), ...buses.map((_, k) => k !== i ? FAR : row.some(x => x?.[5]) ? IDLE : NONE)]), [to, total] = assign(c);
      buses.forEach((b, i) => {
        const j = to[i], was = b.sure ? b.trip : null, f = j < m ? fits[i][j] : null, same = f && was?.t === trips[j][1] && was.start === trips[j][0]; let sure = !!f;
        if (f) {                                    // the best answer without this pair: if it is nearly as good, this bus is not sure, and the other trip may be its own as well
          c[i][j] = FAR; const [other, next] = assign(c); c[i][j] = f[0]; sure = next - total >= UNSURE;
          taken.add(`${op.n} ${trips[j][1]} ${trips[j][0]}`); if (!sure && other[i] < m) taken.add(`${op.n} ${trips[other[i]][1]} ${trips[other[i]][0]}`);
          fits[i].forEach((x, k) => { if (x && x[0] - f[0] < UNSURE) taken.add(`${op.n} ${trips[k][1]} ${trips[k][0]}`); });
        }
        // No answer after all: outside the limits; first seen at its last stop; standing for five minutes somewhere on the way before any trip was sure (a parked bus
        // fits every later trip in turn); on the road of another route than the one it names (often the end of its trip before); or another trip would do nearly as well
        // for this bus alone, as when a whole line runs early
        b.doubt = !f ? 'no trip' : !f[6] ? 'limits' : f[3] && !same ? 'last stop' : !same && !f[5] && b.seen - b.rest[1] > PARKED ? 'parked' : b.g && b.g !== group(op, b.p) ? 'other route' : !sure || fits[i].some((x, k) => x && k !== j && x[0] - f[0] < UNSURE) ? 'other trip' : ''; if (b.doubt) sure = false;
        b.trip = f ? {t: trips[j][1], start: trips[j][0], waits: f[2], over: f[3], wait: f[4], first: f[5], s: f[7]} : null; b.sure = sure;
        if (!sure) { b.lates = null; b.late = null; return; }
        if (!same || !b.lates) { b.lates = []; b.judged = null; }
        if (b.judged !== b.seen && !(f[3] && b.lates.length)) { b.judged = b.seen; b.lates.push(f[1]); if (b.lates.length > 3) b.lates.shift(); }      // at its last stop it is as late as it arrived
        b.late = [...b.lates].sort((x, y) => x - y)[b.lates.length >> 1] ?? null;                               // steadied: the middle one of the last three reports
        riding.set(`${op.n} ${b.trip.t} ${b.trip.start}`, b);
      });
    }
  };
  /* For the planning of journeys and for anybody else: how late a bus is, in seconds; less than zero is early. Null when the page cannot tell. Give it a bus of
     LAYERS.buses.items, by GPS or by timetable ({op, t, start}: then it is the bus that drives this trip). */
  L.delay = bus => { if (dirty) match(L.now() / 1000); const b = bus?.gps ? gps.get(bus.id) === bus && bus : bus?.op && riding.get(`${bus.op.n} ${bus.t} ${bus.start}`); return b && b.sure && Math.abs(L.now() - b.seen) < OLD ? b.late ?? null : null; };
  const lateness = s => { const m = Math.round(Math.abs(s) / 60); return Math.abs(s) <= 60 ? 'on time' : `about ${m} minute${m === 1 ? '' : 's'} ${s < 0 ? 'early' : 'late'}`; };

  const box = (b, long) => {                      // a small box along the road
    const a = b.way * Math.PI / 180, l = long / 2, w = long * .13, at = (x, y) => offset(b.lon, b.lat, x * Math.cos(a) + y * Math.sin(a), y * Math.cos(a) - x * Math.sin(a));
    const ring = [[-w, -l], [w, -l], [w, l], [-w, l]].map(([x, y]) => at(x, y));
    return [[...ring, ring[0]]];
  };

  /* ---------- drawing: once a second while the layer is on, and nothing while it is off ---------- */
  const draw = () => {
    if (!map || !ready || !map.getSource('buses')) return;
    const now = L.now() / 1000, buses = L.on && ops.length ? running(now) : [], zoom = map.getZoom();
    if (ops.length) { L.items = stops.concat(buses); L.count = L.on ? buses.length : ''; }
    if (matched) { matched = false; renew(); }
    const real = buses.some(b => b.gps), table = buses.some(b => !b.gps), present = Math.abs(L.now() - Date.now()) < 6e4;
    const by = !L.on ? GPS : real ? GPS + (table ? '. Paler: by timetable' : '') : !present ? BY + ': the map shows another hour' : !L.live || answered === false ? BY + ', because no GPS positions come'
      : GPS + (!answered ? '' : table ? '. None reports now: these go by timetable' : '. None reports now');
    for (const b of buses) b.pale = real && !b.gps;                                      // grey in 3D as well (3d/ride.js)
    if (by !== how) { how = by; if (index) tell(); }
    map.getSource('buses').setData(collection(buses.map((b, n) => feature('Point', [b.lon, b.lat], {i: stops.length + n, c: b.op.colour, o: b.pale ? .4 : 1, line: b.gps ? b.line : b.op.routes[b.op.patterns[b.op.times[b.t][0]][0]][0]}))));
    if (zoom >= 14.9 && buses.length || boxed) {  // from afar a dot is enough
      const long = Math.max(12, 10 * 78271.5 * Math.cos(35 * Math.PI / 180) / 2 ** zoom);       // a bus is 12 metres long. Below zoom 15.7 the box is longer, to be seen at all
      boxed = zoom >= 14.9 && buses.length > 0;
      map.getSource('buses-box').setData(collection(boxed ? buses.map((b, n) => feature('Polygon', box(b, long), {i: stops.length + n, c: b.op.colour, high: long * .27})) : []));
    }
    if (!stopsDrawn) { stopsDrawn = true; map.getSource('buses-stops').setData(collection(stops.map((s, i) => feature('Point', [s.lon, s.lat], {i, name: s.name})))); }
    const wanted = L.on && route ? route.key : '';
    if (wanted !== routeDrawn) { routeDrawn = wanted; map.getSource('buses-route').setData(collection(wanted ? route.shapes() : [])); }
    const out = document.querySelectorAll('.layer')[Object.keys(LAYERS).indexOf('buses')]?.querySelector('output');       // the number in the row, without building all rows anew every second
    if (out && ops.length && L.note) out.textContent = L.count;
  };
  const tick = () => {
    if (!L.on) { clearInterval(timer); timer = null; route = null; draw(); return; }       // switched off: the map is emptied once, then nothing more happens
    if (document.hidden) return;
    if (index && (dayOf(CYPRUS, L.now()) !== today || L.now() / 1000 > nextEnd)) tell();
    draw(); ask();
  };
  SOURCES.buses = [() => { if (index) tell(); draw(); return []; }];                       // refresh('buses') draws at once
  EXTRAS.push((add, css) => {
    for (const id of ['buses', 'buses-box', 'buses-stops', 'buses-route']) map.getSource(id) || map.addSource(id, {type: 'geojson', data: collection([]), ...(id === 'buses-route' ? {} : {attribution: id === 'buses' ? CREDIT + '. ' + LIVE_CREDIT : CREDIT})});     // the credit shows while the layer does
    const dark = css('--bg');
    add({id: 'buses-route', type: 'line', source: 'buses-route', layout: {'line-cap': 'round', 'line-join': 'round'}, paint: {'line-color': ['get', 'c'], 'line-width': ['interpolate', ['linear'], ['zoom'], 9, 2.5, 15, 5], 'line-opacity': .85, 'line-emissive-strength': 1}});
    add({id: 'buses-stops', type: 'circle', source: 'buses-stops', minzoom: 14, paint: {'circle-radius': ['interpolate', ['linear'], ['zoom'], 14, 3, 17, 6.5], 'circle-color': css('--ink'), 'circle-stroke-color': L.colour, 'circle-stroke-width': ['interpolate', ['linear'], ['zoom'], 14, 1.5, 17, 3], 'circle-emissive-strength': 1}});
    add({id: 'buses-names', type: 'symbol', source: 'buses-stops', minzoom: 16.3, layout: {'text-field': ['get', 'name'], 'text-font': ['DIN Pro Medium', 'Arial Unicode MS Regular'], 'text-size': 11.5, 'text-offset': [0, 1.1], 'text-anchor': 'top', 'text-optional': true, 'text-max-width': 9},
      paint: {'text-color': css('--ink'), 'text-halo-color': dark, 'text-halo-width': 1.2, 'text-emissive-strength': 1}});
    add({id: 'buses', type: 'circle', source: 'buses', maxzoom: 15, paint: {'circle-radius': ['interpolate', ['linear'], ['zoom'], 8, 2.2, 12, 4, 15, 6], 'circle-color': ['get', 'c'], 'circle-opacity': ['get', 'o'], 'circle-stroke-opacity': ['get', 'o'], 'circle-stroke-color': dark, 'circle-stroke-width': 1, 'circle-emissive-strength': 1}});
    add({id: 'buses-box', type: 'fill-extrusion', source: 'buses-box', minzoom: 15, paint: {'fill-extrusion-color': ['get', 'c'], 'fill-extrusion-height': ['get', 'high'], 'fill-extrusion-emissive-strength': 1}});
    add({id: 'buses-line', type: 'symbol', source: 'buses', minzoom: 15, layout: {'text-field': ['get', 'line'], 'text-font': ['DIN Pro Medium', 'Arial Unicode MS Regular'], 'text-size': 12, 'text-allow-overlap': true, 'text-ignore-placement': true},
      paint: {'symbol-z-offset': 9, 'text-color': css('--ink'), 'text-halo-color': dark, 'text-halo-width': 1.6, 'text-emissive-strength': 1}});
    stopsDrawn = boxed = false; routeDrawn = null; draw();                               // after a change of look the map has forgotten everything
  });
  // the line of a bus or of a search stays on the map while its card is open
  const showRoute = (title, op, colour, patterns) => { route = {title, key: title + op.key + patterns, shapes: () => [...new Set(patterns.map(p => op.patterns[p][1]))].map(i => feature('LineString', path(op, i).pts, {c: '#' + colour}))}; draw(); };
  new MutationObserver(() => { if (route && ($('#card').hidden || $('#card h2')?.textContent !== route.title)) { route = null; draw(); } }).observe($('#card'), {attributes: true, attributeFilter: ['hidden'], childList: true});

  /* ---------- cards ---------- */
  const goal = (op, p) => op.patterns[p][2] || op.stops[op.patterns[p][3].at(-1)][2];     // the headsign, or the last stop where the feed's headsign was cut
  const source = op => `Timetable of ${op.name}, ${date(op.from)} to ${date(op.to)}, fetched ${date(String(op.entry.got).slice(0, 10))}. National Access Point, CC BY 4.0`;
  const ahead = (b, ms) => { if (b.p == null) return []; const s = along(b, ms)[3], [, , , calls, far] = b.op.patterns[b.p]; return calls.map((c, i) => [b.op.stops[c][2], far[i], i]).filter(([, f]) => f > s + 12); };       // the stops before a bus that reports
  const CYPRUSBUS = () => el('a', {href: 'https://cyprusbus.info', target: '_blank', rel: 'noopener', textContent: 'cyprusbus.info by Roman Iakimenok'});
  let openBus;
  const gpsCard = (b) => {
    const now = L.now(), next = ahead(b, now).filter(([, far]) => far > b.s1 + 12), title = 'Line ' + b.line, late = L.delay(b), trip = late == null ? null : b.trip, op = b.op, from = trip && op.stops[op.patterns[op.times[trip.t][0]][3][0]][2];
    const due = i => trip && op.times[trip.t][0] === b.p ? `, about ${hm(Math.max(now / 1000, trip.start + op.at[trip.t][i] + late))}` : '';       // when it should be there, as late as it is now
    // The stops before the place where it last reported to be: the drawing is a little behind that
    card(title, `Bus of ${op.name}, by GPS`, [['To', b.to], ['Route', b.name], ['Timetable', trip && (trip.waits ? `on time: it waits at ${from} and leaves at ${hm(trip.start)}` : `${lateness(late)}, on the ${hm(trip.start)} from ${from}`)],
      ...next.slice(0, 2).map(([name, , i], n) => [n ? 'Then' : 'Next stop', name + due(i)]), ['Last stop', next.length > 2 ? next.at(-1)[0] + due(next.at(-1)[2]) : null],
      ['Speed', b.speed > .5 ? `${Math.round(b.speed * 3.6)} km/h` : 'standing'], ['Reported', `${Math.max(0, Math.round((now - b.seen) / 1000))} seconds ago`], ['Source', '-']],
      `Drawn on its way to where it last reported to be, so it is about a minute behind.${b.p == null ? ' It is not on a route of its line that we know.' : trip ? ' How late it is and when it will be at its stops is worked out from its position and the timetable. Nobody measured it, so it says "about".' : ' The page cannot tell for sure which trip of the timetable this is, so it does not say how late the bus is.'} Seen from afar the box is longer than a bus.`);
    $('#card dl').lastChild.replaceChildren(CYPRUSBUS(), ', from the GPS of the operators. National Access Point');
    openBus = {b, heading: $('#card h2'), seen: b.seen, late, start: trip?.start, t: trip?.t};
    if (b.p != null) showRoute(title, op, op.routes[op.patterns[b.p][0]][2], [b.p]);
  };
  const busCard = (b) => {
    if (b.gps) return gpsCard(b);
    const op = b.op, p = op.times[b.t][0], [r, , , calls] = op.patterns[p], [short, long, colour] = op.routes[r], now = L.now() / 1000;
    const next = calls.map((s, i) => [op.stops[s][2], b.start + op.at[b.t][i]]).filter((_, i) => b.start + knot(op, b.t)[i][0] >= now), last = next.at(-1);
    card('Line ' + short, `Bus of ${op.name}, ${BY}`, [['To', goal(op, p)], ['Route', long], ...next.slice(0, 3).map(([name, t], i) => [i ? 'Then' : 'Next stop', `${name}, ${hm(t)}`]),
      ['Last stop', last && next.length > 3 ? `${last[0]}, ${hm(last[1])}` : null], ['Started', hm(b.start)], ['Source', source(op)]],
      `Drawn where the timetable puts it at this moment, because ${[...gps.values()].some(g => g.op === op && g.line === short) ? 'none of the buses of this line that report their position by GPS can be told to be this trip' : 'no bus of this line reports its position by GPS now'}. The real bus may be early, late or not running. Times are Cyprus time. Seen from afar the box is longer than a bus.`);
    showRoute('Line ' + short, op, colour, [p]);
  };
  const departures = (s, now, most) => {             // sparse services may need several weeks
    const out = []; if (dirty) match(now);
    const rides = [...riding.values()].filter(b => b.sure && b.late != null && Math.abs(now * 1000 - b.seen) < OLD);      // buses whose trip is known: they say themselves when they come
    const known = new Set(rides.map(b => `${b.op.n} ${b.trip.t} ${b.trip.start}`));
    for (const [op, i] of s.uses) {
      op.calls ??= (() => { const m = new Map();  // for each stop: the rows of `times` that call there, and at which place. The last stop of a trip is an arrival, not a departure
        op.times.forEach(([p], t) => op.patterns[p][3].slice(0, -1).forEach((stop, n) => { let x = m.get(stop); if (!x) m.set(stop, x = new Map()); (x.get(t) || x.set(t, []).get(t)).push(n); })); return m; })();
      const here = op.calls.get(i);
      if (!here) continue;
      const trips = op.trips.filter(([t]) => here.has(t)), before = out.length;
      for (let day = Math.max(op.day0, dayOf(op.zone, now * 1000) - 2); day < op.day0 + op.days; day++) {
        const t0 = base(op.zone, day), enough = out.length - before >= most;
        for (const [t, service, starts] of trips) if (op.services[service][day - op.day0] === '1') {
          for (const n of here.get(t)) for (const start of starts) {
            const at = t0 + start * op.unit + op.at[t][n];
            if (at >= now && !known.has(`${op.n} ${t} ${t0 + start * op.unit}`)) out.push({at, op, line: op.routes[op.patterns[op.times[t][0]][0]][0], to: goal(op, op.times[t][0])});
          }
        }
        if (enough) break; // include one more service day: its early buses can precede yesterday's 24:xx
      }
      // A bus that has passed the stop is not in the list, even when its time has not come. One that is late stays in it after its time.
      for (const b of rides) if (b.op === op && !b.trip.over) for (const n of here.get(b.trip.t) || []) { const t = b.trip.t, p = op.times[t][0];
        if (b.trip.s <= op.patterns[p][4][n] + 12) out.push({at: Math.max(now, b.trip.start + op.at[t][n] + b.late), op, line: op.routes[op.patterns[p][0]][0], to: goal(op, p), late: b.late, waits: b.trip.waits}); }
    }
    return out.sort((a, b) => a.at - b.at || a.line.localeCompare(b.line) || a.op.n - b.op.n).slice(0, most);
  };
  let openStop;
  const board = (s, now) => { const next = departures(s, now, 5), gps = next.some(d => d.late != null);      // the rows of a stop's card. Where one row is by GPS, every row says what it is
    return {next, gps, rows: next.map(d => [when(d.at, now), `Line ${d.line} to ${d.to} · ${d.op.name}` + (d.late != null ? ` · by GPS, ${d.waits ? 'the bus is at its first stop' : lateness(d.late)}` : gps ? ' · ' + BY : '')])}; };
  const stopCard = (s) => {
    const now = L.now() / 1000, {next, gps, rows} = board(s, now), names = [...new Set(s.uses.map(([op]) => op.name))], gone = s.uses.filter(([op]) => ended(op, new Date(wall(CYPRUS, now * 1000)).toISOString().slice(0, 10), now)).map(([op]) => op);
    const served = [...new Set(s.uses.flatMap(([op, i]) => op.patterns.filter(p => p[3].includes(i)).map(p => op.routes[p[0]][0])))].sort((a, b) => a.localeCompare(b, 'en', {numeric: true}));
    card(s.name, `Bus stop${s.code ? ' ' + s.code : ''}. Next departures${gps ? '' : ' ' + BY}`, [...rows,
      ...(next.length ? [] : [['Departures', gone.length === s.uses.length ? `none: the timetable ended on ${date(gone.map(op => op.to).sort().at(-1))}` : 'none left in this timetable']]),
      ['Greek', s.el], ['Lines', served.join(', ')], ['Source', `Timetables of ${names.join(', ')}. National Access Point, CC BY 4.0`]],
      `Cyprus time, after ${hm(now)}. ` + (gps ? 'By GPS: when the bus should be here, as late or early as it is now. That is worked out from its position, which is about a minute old, and the timetable. The others may be early or late.' : 'A real bus may be early or late.') + (next.length && gone.length ? ` The timetable of ${[...new Set(gone.map(op => op.name))].join(', ')} has ended.` : ''));
    if (gps) $('#card dl').lastChild.append('. Positions of the buses: ', CYPRUSBUS());
    openStop = {stop: s, count: s.uses.length, heading: $('#card h2'), said: JSON.stringify(rows)};
  };
  const renew = () => {                              // follow the selected bus or stop, without moving keyboard focus to the page
    if ($('#card').hidden) return;
    const b = openBus?.heading.isConnected && openBus.b;
    if (b) {
      if (gps.get(b.id) !== b) { $('#card').hidden = true; openBus = null; return; }
      if (openBus.seen === b.seen && openBus.late === b.late && openBus.start === b.trip?.start && openBus.t === b.trip?.t) return;
    } else if (!openStop?.heading.isConnected || JSON.stringify(board(openStop.stop, L.now() / 1000).rows) === openStop.said) return;
    const focused = ['.close', 'a', '.ride'].find(s => $('#card ' + s) === document.activeElement), down = $('#card').scrollTop;
    if (b) CARDS.buses(b); else stopCard(openStop.stop);
    $('#card').scrollTop = down; if (focused) ($('#card ' + focused) || $('#card .close')).focus({preventScroll: true});
  };
  const lineCard = (l) => {                          // a line that the search found: the layer comes on, and the line is drawn once its operator's file is here
    if (!L.on) { L.on = true; L.start(); show(); rows(); }
    card('Line ' + l.n, `Bus line of ${l.op.name}, ${l.op.area}. ` + (road => road ? `${road} on the road now, by GPS` : 'Its buses are drawn by GPS when they report, else by timetable')((L.items || []).filter(b => b.gps && b.line === l.n && b.op.key === l.op.key).length), [...l.names.map((n, i) => [i ? '' : 'Route', n]), ['Timetable', `${date(l.op.from)} to ${date(l.op.to)}`], ['Source', 'National Access Point, CC BY 4.0']]);
    const title = 'Line ' + l.n, heading = $('#card h2'), wait = () => {
      if (!L.on || $('#card').hidden || !heading.isConnected) return;
      const op = ops.find(o => o.key === l.op.key);
      if (op) showRoute(title, op, l.c, op.patterns.flatMap((p, i) => op.routes[p[0]][0] === l.n ? [i] : []));
      else if (!failed.includes(l.op.name)) setTimeout(wait, 300);
    };
    wait();
  };
  CARDS.buses = x => x && (x.bus ? busCard(x) : stopCard(x));
  /* for 3d/ride.js: where a bus is at some moment (longitude, latitude, heading), and its next stop. Null when its trip is over, or when it no longer reports. */
  L.where = (b, ms) => { if (b.gps) return gps.get(b.id) === b ? along(b, ms) : null; const s = ms / 1000 - b.start; return s < 0 || s > b.op.at[b.t].at(-1) ? null : place(b.op, b.t, s); };
  L.next = (b, ms) => {
    if (b.gps) { const [stop] = ahead(b, ms); return {name: stop?.[0], line: b.line, to: b.to}; }          // the feed has no times
    const row = b.op.times[b.t], p = b.op.patterns[row[0]], i = knot(b.op, b.t).findIndex(([s]) => b.start + s >= ms / 1000);
    return i < 0 ? null : {name: b.op.stops[p[3][i]][2], at: hm(b.start + b.op.at[b.t][i]), line: b.op.routes[p[0]][0], to: goal(b.op, row[0])};
  };

  /* ---------- search: stops while the layer is on, lines as soon as somebody searches ---------- */
  FINDS.buses = {kind: 'Bus stop', zoom: 16.5, names: x => x.stop ? [x.name, x.el, x.code] : []};
  // a line's route is searched as "Line 42 Larnaca - Nicosia": so a town finds the lines through it, but never before a stop or a place whose name starts with what was typed
  FINDS.lines = {kind: l => `Bus line of ${l.op.name}` + (l.names[0] ? ': ' + l.names[0] : ''), items: () => lines, names: l => ['Line ' + l.n, l.n, ...l.names.map(n => `Line ${l.n} ${n}`)], open: lineCard,
    zoom: l => Math.min(15, Math.max(8.8, Math.log2(32000 / Math.max(1, (l.box[2] - l.box[0]) * MX / 1000, (l.box[3] - l.box[1]) * MY / 1000 * 1.3)) - .3))};      // the whole line in sight
  $('#q')?.addEventListener('focus', () => list().then(() => document.dispatchEvent(new Event('layers-refreshed'))).catch(() => {}));
  rows();
}
