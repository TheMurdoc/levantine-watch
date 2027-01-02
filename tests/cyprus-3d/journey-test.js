// The search of 3d/journey.js on a small made-up net (journey-net.js), without a browser: the same file runs here as it does in the page's worker.
//   node tests/cyprus-3d/journey-test.js
const assert = require('node:assert/strict'), fs = require('node:fs'), net = require('./journey-net.js');
const engine = files => {                                               // the worker half of the file, with our own fetch and our own letter box
  const waiting = new Map(), asked = []; let n = 0;
  const self = {postMessage: a => { waiting.get(a.id)?.(a); waiting.delete(a.id); }};
  const fetch = async url => { const name = url.split('/').pop().replace('.json', ''); asked.push(name); return files[name] === undefined ? {ok: false, status: 404} : {ok: true, json: async () => JSON.parse(JSON.stringify(files[name]))}; };
  new Function('self', 'fetch', fs.readFileSync(__dirname + '/../../3d/journey.js', 'utf8'))(self, fetch);
  return {asked, ask: (from, to, at, more = {}) => new Promise(done => { const id = ++n; waiting.set(id, done); self.onmessage({data: {id, data: 'https://made.up/data/buses/', from: typeof from === 'string' ? net.at(from) : from, to: typeof to === 'string' ? net.at(to) : to, at: Date.parse(at) / 1000, delays: [], ...more}}); })};
};
const hm = s => new Date(s * 1000).toLocaleString('en-GB', {timeZone: 'Asia/Nicosia', weekday: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'});
const told = w => [hm(w.dep), hm(w.arr), w.changes, w.legs.filter(l => !l.walk).map(l => `${l.by} ${l.line} ${hm(l.dep).slice(4, 9)}`).join(' + ')];
const buses = w => w.legs.filter(l => !l.walk).map(l => `${l.op} ${l.t} ${l.start}`);
const tests = [], T = (name, body) => tests.push([name, body]);

T('a change that is just caught: two minutes at the other stop, 91 m away, and two operators', async e => {
  const a = await e.ask('A', 'E', '2027-03-01T07:40:00+02:00'), w = a.ways[0];
  assert.deepEqual(told(w), ['Mon 08:00:00', 'Mon 08:50:00', 1, 'NPT 1 08:00 + Intercity Buses 20 08:12']);                      // line 1 is at Gamma at 08:10; line 20 leaves the interchange at 08:12
  assert.deepEqual(w.legs.map(l => l.walk ? 'walk' : l.by), ['walk', 'NPT', 'walk', 'Intercity Buses', 'walk']);
  const [, ride, change, second] = w.legs; assert.deepEqual([ride.a.name, ride.b.name, ride.stops, change.a.name, change.b.name, change.metres, second.to], ['Alpha Square', 'Gamma Avenue', 2, 'Gamma Avenue', 'Gamma Interchange', 119, 'Epsilon']);
  assert.equal(Math.round(change.arr - change.dep), 95, 'the walk is the straight line times 1.3 at 4.5 km/h: 91 m give 119 m and 95 seconds');
  assert.equal(second.dep - ride.arr, 120); assert.equal(Math.round(w.foot), 95); assert.deepEqual(ride.road, [[33.3, 35.1], [33.32, 35.1], [33.34, 35.1]], 'the road of the first bus, from its stop to its stop');
  assert.deepEqual(a.ways.map(w => told(w)[3]), ['NPT 1 08:00 + Intercity Buses 20 08:12', 'NPT 3 08:01', 'NPT 1 09:00 + Intercity Buses 20 09:12'], 'the best three: the fast one, the one without a change, the next');
});
T('a change that is just missed: one minute is not enough, so the next bus counts, and the way leaves as late as it can', async e => {
  const a = await e.ask('A', 'E', '2027-03-01T08:20:00+02:00');
  assert.deepEqual(told(a.ways[0]), ['Mon 09:00:00', 'Mon 09:50:00', 1, 'NPT 1 09:00 + Intercity Buses 20 09:12']);      // the 08:30 is at Gamma at 08:40: the 08:41 is gone before two minutes have passed
  assert(!a.ways.some(w => w.legs.some(l => !l.walk && l.line === '20' && hm(l.dep).includes('08:41'))), 'nobody catches the 08:41');
  const foot = await e.ask('C', 'E', '2027-03-01T08:40:00+02:00');      // on foot from Gamma at 08:40: 95 seconds to the interchange, and the 08:41 has left
  assert.deepEqual(told(foot.ways[0]), ['Mon 09:10:25', 'Mon 09:50:00', 0, 'Intercity Buses 20 09:12']);
  const soon = await e.ask('C', 'E', '2027-03-01T08:39:00+02:00'); assert.deepEqual(told(soon.ways[0]).slice(0, 2), ['Mon 08:39:25', 'Mon 09:19:00'], 'a minute earlier it is caught');
});
T('not three times the same bus: the walk from Epsilon and the short bus from there are one way, not two', async e => {
  const a = await e.ask('A', 'Z', '2027-03-01T07:40:00+02:00'), all = a.ways.flatMap(buses);
  assert.equal(a.ways.length, 3); assert.equal(new Set(all).size, all.length, 'a bus is in two of the three: ' + all);
  assert.deepEqual(a.ways.map(w => told(w)[3]), ['NPT 1 08:00 + Intercity Buses 20 08:12 + Intercity Buses 5 08:52', 'NPT 3 08:01', 'NPT 1 09:00 + Intercity Buses 20 09:12 + Intercity Buses 5 09:52']);
  assert.deepEqual([hm(a.ways[0].arr), a.ways[0].changes, Math.round(a.ways[0].foot)], ['Mon 08:55:00', 2, 95], 'the bus to Zeta is six minutes faster than the walk from Epsilon: worth its change, and the walk with the same two buses is not shown as well');
  assert.deepEqual([hm(a.ways[1].arr), a.ways[1].changes, Math.round(a.ways[1].foot / 60)], ['Mon 09:41:03', 0, 11], '638 m from Epsilon on foot: 830 m, 11 minutes');
});
T('after midnight: a bus of 24:20 belongs to the day before and is found at ten past midnight', async e => {
  const a = await e.ask('A', 'C', '2027-03-07T00:05:00+02:00');
  assert.deepEqual(told(a.ways[0]), ['Sun 00:20:00', 'Sun 00:30:00', 0, 'NPT N1 00:20']); assert.equal(a.ways[0].legs[1].start, Date.parse('2027-03-07T00:20:00+02:00') / 1000);
  assert.deepEqual(told((await e.ask('A', 'C', '2027-03-06T23:40:00+02:00')).ways[1]), ['Sun 00:20:00', 'Sun 00:30:00', 0, 'NPT N1 00:20'], 'and from the evening before as the second way');
});
T('on a Sunday and on a holiday the Sunday line runs; when nothing runs any more, the first way of the next day is given', async e => {
  assert.deepEqual((await e.ask('A', 'C', '2027-03-07T09:00:00+02:00')).ways.map(w => told(w)[3]), ['NPT S 10:00', 'NPT S 16:00', 'NPT 1 06:00']);
  const late = await e.ask('A', 'C', '2027-03-07T17:00:00+02:00'); assert.deepEqual(told(late.ways[0]), ['Mon 06:00:00', 'Mon 06:10:00', 0, 'NPT 1 06:00']);
  const holiday = await e.ask('A', 'C', '2027-03-25T08:00:00+02:00'); assert.deepEqual(told(holiday.ways[0]), ['Thu 10:00:00', 'Thu 10:12:00', 0, 'NPT S 10:00'], 'Thursday 25 March is a holiday');
  assert.deepEqual(told((await e.ask('A', 'C', '2027-03-24T08:00:00+02:00')).ways[0]), ['Wed 08:00:00', 'Wed 08:10:00', 0, 'NPT 1 08:00']);
});
T('when the clocks change: the night bus before, the Sunday line after, each at the hour that the clocks show', async e => {
  const night = await e.ask('A', 'C', '2027-03-27T23:55:00+02:00'); assert.equal(night.ways[0].dep, Date.parse('2027-03-27T22:20:00Z') / 1000, '24:20 of Saturday is 00:20 winter time');
  const sunday = await e.ask('A', 'C', '2027-03-28T04:30:00+03:00'); assert.deepEqual([sunday.ways[0].dep, told(sunday.ways[0])[3]], [Date.parse('2027-03-28T07:00:00Z') / 1000, 'NPT S 10:00'], '10:00 on the Sunday is 10:00 summer time');
  assert.equal((await e.ask('A', 'C', '2027-03-28T16:30:00+03:00')).ways[0].dep, Date.parse('2027-03-29T03:00:00Z') / 1000, 'Monday 06:00 summer time');
});
T('no way at all: no stop within reach, and stops that no line joins', async e => {
  const none = await e.ask('A', [33.6, 35.3], '2027-03-01T08:00:00+02:00'); assert.deepEqual([none.ways.length, none.noStop, none.runs], [0, 'to', 0]);
  assert.equal((await e.ask([33.6, 35.3], 'A', '2027-03-01T08:00:00+02:00')).noStop, 'from'); assert(!e.asked.includes('osea'), 'nothing of OSEA was needed so far');
  const apart = await e.ask('A', 'H', '2027-03-01T08:00:00+02:00'); assert.deepEqual([apart.ways.length, apart.noStop, apart.asked], [0, '', ['npt', 'osea', 'pame']], 'stops at both ends, and no line between them');
});
T('only the operators that can matter are loaded, each once; a timetable that has run out is named', async e => {
  const a = await e.ask('A', 'B', '2027-03-01T08:00:00+02:00'); assert.deepEqual(e.asked, ['index', 'npt', 'pame']); assert.deepEqual(a.ended, [['Pame Express', '2027-02-28']]);
  assert.deepEqual(told(a.ways[0]), ['Mon 08:00:00', 'Mon 08:05:00', 0, 'NPT 1 08:00']);
  await e.ask('A', 'E', '2027-03-01T08:00:00+02:00'); await e.ask('A', 'B', '2027-03-02T08:00:00+02:00'); assert.deepEqual(e.asked, ['index', 'npt', 'pame', 'intercity']);
  const over = await e.ask('A', 'B', '2027-04-05T08:00:00+03:00'); assert.deepEqual([over.ways.length, over.ended], [0, [['NPT', '2027-03-31'], ['Intercity Buses', '2027-03-31'], ['Pame Express', '2027-02-28']]], 'with no way, the operators that a chain of lines could reach were asked too');
  const lastBus = await e.ask('A', 'B', '2027-03-31T23:58:00+03:00'); assert.deepEqual([lastBus.ways.length, lastBus.ended, lastBus.ending], [0, [['Pame Express', '2027-02-28']], [['NPT', '2027-03-31'], ['Intercity Buses', '2027-03-31']]], 'after the last bus of the last day nothing has ended yet, but it ends: that is named too');
  assert.deepEqual((await e.ask('A', 'B', '2027-03-01T08:00:00+02:00')).ending, [], 'while there is a way, nothing is said about the end');
  const lastNight = await e.ask('A', 'B', '2027-02-28T23:30:00+02:00'); assert.deepEqual(lastNight.ended, [], 'on its last day a timetable has not ended'); assert.deepEqual(lastNight.early, [['NPT', '2027-03-01']]);
});
T('a file that does not come is named, and the others still answer', async () => {
  const {npt, ...rest} = net.files, e = engine(rest), a = await e.ask('A', 'E', '2027-03-01T08:00:00+02:00');
  assert.deepEqual([a.failed, a.ways.length], [['NPT'], 0]);
  const b = await e.ask('C', 'E', '2027-03-01T08:00:00+02:00'); assert.deepEqual([b.failed, told(b.ways[0])[3]], [['NPT'], 'Intercity Buses 20 08:12']);
  assert.equal((await engine({}).ask('A', 'E', '2027-03-01T08:00:00+02:00')).lost, true, 'without the list of operators the answer says so');
});
T('a bus that is late: the change is missed, the way says how late, and a bus that has passed is gone', async e => {
  const start = Date.parse('2027-03-01T08:00:00+02:00') / 1000, late = {op: 'npt', t: 0, start, late: 180, s: 0};
  const a = await e.ask('A', 'E', '2027-03-01T07:40:00+02:00', {delays: [late]}), w = a.ways.find(w => w.legs[1].start === start);
  assert.deepEqual(told(w), ['Mon 08:03:00', 'Mon 09:19:00', 1, 'NPT 1 08:03 + Intercity Buses 20 08:41'], 'three minutes late at Gamma: the 08:12 is gone, the 08:41 is caught'); assert.equal(w.legs[1].late, 180);
  const gone = await e.ask('B', 'C', '2027-03-01T08:04:00+02:00', {delays: [{...late, s: 2500}]});      // it reports from 2.5 km along its road: Beta is at 1.8 km
  assert.deepEqual(told(gone.ways[0]), ['Mon 08:35:00', 'Mon 08:40:00', 0, 'NPT 1 08:35'], 'by its time it would still come to Beta at 08:08, but it has passed');
  assert.deepEqual(told((await e.ask('B', 'C', '2027-03-01T08:04:00+02:00', {delays: [{...late, s: 900}]})).ways[0]), ['Mon 08:08:00', 'Mon 08:13:00', 0, 'NPT 1 08:08']);
  assert.deepEqual(told((await e.ask('A', 'E', '2027-03-01T07:40:00+02:00')).ways[0]).slice(0, 2), ['Mon 08:00:00', 'Mon 08:50:00'], 'without the report everything is by timetable again');
});
T('a short walk needs no bus stop on either side of the UN buffer zone', async e => {
  for (const lat of [35.3385, 34.7]) {
    const a = await e.ask([33.32, lat], [33.323, lat], '2027-03-01T00:00:00+02:00');
    assert.equal(a.noStop, 'from');
    assert.deepEqual(a.ways.map(w => [w.alone, w.legs[0].metres]), [[true, 356]]);
  }
});
T('a delay can put two different departures less than a minute apart', async () => {
  const files = structuredClone(net.files);
  files.npt.trips[0][2] = [480, 481, 540];
  const start = Date.parse('2027-03-01T08:00:00+02:00') / 1000;
  const a = await engine(files).ask('A', 'C', '2027-03-01T07:59:00+02:00', {delays: [{op:'npt', t:0, start, late:40}]});
  assert.deepEqual(a.ways.map(w => w.dep - start), [40, 60, 3600]);
});
T('a short way is a walk: the straight line times 1.3 at 4.5 km/h, and a bus that is no faster is left out', async e => {
  const a = await e.ask('A', [33.303, 35.1], '2027-03-01T07:58:00+02:00'), w = a.ways[0];
  assert.deepEqual([w.alone, w.legs.length, w.legs[0].metres, Math.round(w.arr - w.dep)], [true, 1, 356, 285]); assert.equal(a.ways.length, 1);
  const b = await e.ask('A', 'B', '2027-03-01T07:58:00+02:00'); assert.deepEqual([b.ways[0].alone, told(b.ways[0])[3]], [false, 'NPT 1 08:00'], '1.8 km is too far to walk all the way when a bus goes');
});

(async () => {
  let bad = 0; const only = process.argv[2];
  for (const [name, body] of tests.filter(t => !only || t[0].includes(only))) try { await body(engine(net.files)); console.log('ok   journey search: ' + name); } catch (x) { bad++; console.log('FAIL journey search: ' + name + '\n     ' + String(x.message).split('\n').slice(0, 30).join('\n     ')); }
  console.log(`${tests.length - bad} of ${tests.length} passed`); process.exit(bad ? 1 : 0);
})();
