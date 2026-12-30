// Measures what the page works out (which trip a bus is on, how late it is) against what the operators say, on a recording made by record.js.
//   node tools/buses/measure.js recording-folder folder-with-data/buses [--why] [EARLY=900 ...]
// The page's own 3d/buses.js runs here (replay.js) and hears the recorded positions at the recorded moments. The operators' feed is only the yardstick.
const {open, record} = require('./replay.js');
const [folder, data, ...more] = process.argv.slice(2), why = more.includes('--why') ? '--why' : '', sets = more.filter(x => /^[A-Z]+=/.test(x)).map(x => x.split('='));
if (!folder || !data) { console.error('usage: node tools/buses/measure.js recording-folder folder-with-data/buses [--why] [EARLY=900 ...]'); process.exit(2); }
// NAME=value tries another value for a limit of 3d/buses.js (EARLY, LATE, AHEAD, UNSURE, KEEP, START ...) in this run only
// from=21:30 to=22:00 judges only the moments between these Cyprus times; the page still hears the whole recording
const span = k => { const x = more.find(m => m.startsWith(k + '=')); return x ? x.slice(k.length + 1) : null; }, from = span('from'), to = span('to');
const edit = text => sets.reduce((t, [k, v]) => { const re = new RegExp(`\\b${k} = [^,;]+`); if (!re.test(t)) throw Error('no limit named ' + k); return t.replace(re, `${k} = ${v}`); }, text);
const plain = s => String(s ?? '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
const clock = new Intl.DateTimeFormat('en-GB', {timeZone: 'Asia/Nicosia', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit'});
const wall = ms => { const p = {}; for (const x of clock.formatToParts(ms)) p[x.type] = +x.value; return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second); };
const start = (date, time) => { const noon = Date.UTC(+date.slice(0, 4), date.slice(4, 6) - 1, +date.slice(6, 8), 12), [h, m, s] = time.split(':').map(Number); return (2 * noon - wall(noon)) / 1000 - 43200 + h * 3600 + m * 60 + s; };      // as the page counts: from noon minus 12 hours
const hm = s => new Date(s * 1000).toLocaleTimeString('en-GB', {timeZone: 'Asia/Nicosia', hourCycle: 'h23'});
const middle = (list, share = .5) => list.length ? [...list].sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(list.length * share))] : NaN;
const pct = (a, b) => b ? `${a} of ${b} (${(100 * a / b).toFixed(1)}%)` : `${a} of 0`;
(async () => {
  const lines = record(folder), positions = lines.filter(r => r.kind === 'positions'), operators = lines.filter(r => r.kind === 'operators'), page = open(data, edit), L = page.L;
  if (!positions.length || !operators.length) throw Error('the recording holds no positions or nothing from the operators');
  await page.start(positions[0].at);
  const n = {open: 0, soon: 0, samples: 0, buses: 0, road: 0, truth: 0, planned: 0, said: 0, right: 0, guess: 0, guessRight: 0, waits: 0, waitsRight: 0, moving: 0, movingRight: 0}, off = [], offMoving = [], offSigned = [], lates = [], kinds = {}, wrong = [];
  const perBus = new Map(); let o = 0;
  // When the bus really was at a stop: its own later reports, on the road between two of them. Against that, the time the page gave for the stop, and the timetable's.
  const tracks = new Map(), promises = [];
  // The operators give a bus its next trip at some moment while it stands at the terminal, sometimes only as it leaves. So an answer for a bus at its first stop is also
  // right if the operators name that trip at some moment until five minutes after its time. If the recording ends before, the answer cannot be judged.
  const calls = new Map(), end = operators.at(-1).at / 1000;
  for (const says of operators) for (const v of says.vehicles) if (v.start && v.date) { const list = calls.get(v.id) || calls.set(v.id, []).get(v.id), a = start(v.date, v.start); if (list.at(-1)?.[1] !== a) list.push([says.at / 1000, a]); }
  const later = (id, from, a) => { const list = calls.get(id) || []; return list.some(([at, x], i) => x === a && at <= a + 300 && (list[i + 1]?.[0] ?? Infinity) >= from) ? true : end < a + 300 ? null : false; };
  for (const p of positions) {
    await page.hear(p.buses, p.at);
    while (o + 1 < operators.length && operators[o + 1].at <= p.at) o++;
    const says = operators[o], clockNow = hm(p.at / 1000).slice(0, 5); if (Math.abs(says.at - p.at) > 60e3 || p.at - positions[0].at < 120e3 || from && clockNow < from || to && clockNow >= to) continue;       // the first two minutes only let the page settle its three reports
    const theirs = new Map(says.vehicles.map(v => [v.id, v])), update = new Map(says.updates.map(u => [u.id + ' ' + u.trip, u])), named = new Map(p.buses.map(b => [b.vehicle_id, b]));
    n.samples++;
    for (const b of L.items.filter(b => b.gps && b.trip)) {
      const op = b.op, t = b.trip.t, pattern = op.times[t][0], key = b.id + ' ' + pattern, track = tracks.get(key) || tracks.set(key, []).get(key);
      if (track.at(-1)?.[0] !== b.seen / 1000) track.push([b.seen / 1000, b.trip.s]);
      const late = L.delay(b); if (late == null || b.trip.over) continue;
      op.patterns[pattern][4].forEach((far, i) => { const plan = b.trip.start + op.at[t][i], said = Math.max(p.at / 1000, plan + late); if (far > b.trip.s + 12 && said - p.at / 1000 <= 1200) promises.push({key, far, at: p.at / 1000, said, plan, waits: b.trip.waits}); });
    }
    for (const b of L.items.filter(b => b.gps)) {
      n.buses++; if (b.p == null) continue; n.road++;
      const v = theirs.get(b.id.split(':')[1]), feed = named.get(b.id); if (!v?.start || !v.date || !feed || v.route !== feed.route_id.split(':')[1]) continue; n.truth++;
      const true0 = start(v.date, v.start), op = b.op, route = t => op.routes[op.patterns[op.times[t][0]][0]], itsRoute = b.trip && plain(route(b.trip.t)[1]) === plain(feed.route_long_name) && route(b.trip.t)[0] === feed.route_short_name, now = itsRoute && b.trip.start === true0;
      const soon = !now && itsRoute && b.sure && b.trip.first ? later(v.id, p.at / 1000, b.trip.start) : false, same = now || soon === true;
      if (b.sure && !now) { if (soon === null) { n.open++; continue; } if (soon) n.soon++; }
      const kind = !b.sure ? 'no answer: ' + ({'no trip': 'no trip of its route fits', limits: 'more than 5 minutes early, 30 late or 10 before its time', 'last stop': 'first seen at its last stop', parked: 'standing on the way for five minutes before any trip was sure', 'other route': 'on the road of another route than it names', 'other trip': 'another trip is nearly as likely'})[b.doubt] : b.trip.waits ? `waits at its first stop, ${Math.floor(b.trip.wait / 300) * 5} to ${Math.floor(b.trip.wait / 300) * 5 + 5} minutes before its time` : b.trip.first ? `at its first stop, ${Math.floor(b.late / 300) * 5} to ${Math.floor(b.late / 300) * 5 + 5} minutes after its time` : b.trip.over ? 'at its last stop' : 'on its way';
      (kinds[kind] ??= [0, 0])[0]++; if (same) kinds[kind][1]++;
      if (b.trip) { n.guess++; if (same) n.guessRight++; }
      const seen = perBus.get(b.id) || perBus.set(b.id, {said: 0, right: 0}).get(b.id);
      if (!b.sure) { if (why === '--why' && b.trip) wrong.push(`unsure ${same ? 'but right' : 'and wrong'} ${hm(p.at / 1000)} ${b.id} line ${b.line}: page ${hm(b.trip.start)}${b.trip.waits ? ' waits' : ''}, operators ${hm(true0)}`); continue; }
      n.said++; seen.said++; if (same) { n.right++; seen.right++; } else wrong.push(`WRONG ${hm(p.at / 1000)} ${b.id} line ${b.line} to ${b.to}: page ${hm(b.trip.start)}${b.trip.waits ? ' waits' : ''}${b.trip.over ? ' over' : ''} ${Math.round(b.late)} s late, operators ${hm(true0)}, at ${Math.round(b.s1)} m, ${b.speed.toFixed(1)} m/s`);
      const u = update.get(v.id + ' ' + v.trip), theirLate = u?.stops?.[0]?.[2], mine = L.delay(b);
      if (same && mine != null && theirLate != null) { const d = Math.abs(mine - theirLate); off.push(d); if (!b.trip.waits && !b.trip.over) { offMoving.push(d); offSigned.push(mine - theirLate); lates.push(mine); } }
    }
  }
  const a = positions[0].at / 1000, z = positions.at(-1).at / 1000, min = s => (s / 60).toFixed(1);
  if (from || to) console.log(`Judged only ${from ? 'from ' + from : ''} ${to ? 'to ' + to : ''}`);
  if (sets.length) console.log('Tried with ' + sets.map(x => x.join(' = ')).join(', '));
  console.log(`Recording: ${new Date(a * 1000).toLocaleDateString('en-GB', {timeZone: 'Asia/Nicosia', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'})}, ${hm(a)} to ${hm(z)} Cyprus time (${min(z - a)} minutes), ${positions.length} answers with positions, ${operators.length} from the operators, ${lines.filter(r => r.kind === 'failed').length} failed`);
  console.log(`Moments compared: ${n.samples}. Buses reporting, on average: ${(n.buses / n.samples).toFixed(0)}; on a route we know: ${pct(n.road, n.buses)}; of these the operators name a trip for: ${pct(n.truth, n.road)}`);
  console.log(`The page gives an answer for: ${pct(n.said, n.truth)}`);
  console.log(`Of these answers the trip is the operators' trip: ${pct(n.right, n.said)}. At that very moment: ${pct(n.right - n.soon, n.said)}; ${n.soon} more are buses at their first stop that the operators gave this trip later`);
  if (n.open) console.log(`Left out: ${n.open} answers for buses at their first stop whose time came after the end of the recording`);
  console.log(`If the page guessed where it is not sure: ${pct(n.guessRight, n.guess)} right`);
  for (const [k, [all, right]] of Object.entries(kinds).sort()) console.log(`  ${k}: ${pct(right, all)} right`);
  const buses = [...perBus.values()].filter(b => b.said); console.log(`Buses that got an answer at some moment: ${buses.length}; always the right trip: ${buses.filter(b => b.right === b.said).length}; never: ${buses.filter(b => !b.right).length}`);
  console.log(`How far the page's delay is from the operators' delay at the next stop, right trips only: median ${min(middle(off))} min, at 90% ${min(middle(off, .9))} min (${off.length} comparisons)`);
  console.log(`  only buses on their way: median ${min(middle(offMoving))} min, at 90% ${min(middle(offMoving, .9))} min (${offMoving.length}); the page minus the operators, median ${min(middle(offSigned))} min`);
  console.log(`  how late these buses are by the page: median ${min(middle(lates))} min, at 10% ${min(middle(lates, .1))}, at 90% ${min(middle(lates, .9))}`);
  const kept = {};
  for (const x of promises) { const track = tracks.get(x.key), i = track.findIndex(([at, s]) => at > x.at && s >= x.far); if (i < 1 || track[i][0] - track[i - 1][0] > 90 || track[i - 1][1] > x.far) continue;       // the two reports round the stop, at most 90 seconds apart
    const [t0, s0] = track[i - 1], [t1, s1] = track[i], real = s1 > s0 ? t0 + (t1 - t0) * (x.far - s0) / (s1 - s0) : t1, ahead = x.said - x.at;
    const k = x.waits ? 'the bus was still at its first stop' : ahead <= 300 ? 'up to 5 minutes ahead' : ahead <= 600 ? '5 to 10 minutes ahead' : '10 to 20 minutes ahead'; (kept[k] ??= {gps: [], plan: [], signed: []}); kept[k].gps.push(Math.abs(x.said - real)); kept[k].plan.push(Math.abs(x.plan - real)); kept[k].signed.push(x.said - real); }
  console.log('When the bus really was at the stop, against the time on the card of the stop (by GPS) and against the timetable alone:');
  for (const [k, v] of Object.entries(kept).sort()) console.log(`  ${k}: by GPS off by ${min(middle(v.gps))} min in the median, ${min(middle(v.gps, .9))} at 90%; the timetable by ${min(middle(v.plan))} and ${min(middle(v.plan, .9))}; the card minus the real time, median ${min(middle(v.signed))} (${v.gps.length} times)`);
  if (why === '--why') console.log(wrong.join('\n'));
})().catch(e => { console.error(e); process.exit(1); });
