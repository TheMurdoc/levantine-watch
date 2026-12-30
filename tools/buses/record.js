// Records what the page sees and what the operators say, side by side, so that tools/buses/measure.js can compare them later.
//   node tools/buses/record.js folder [minutes]
// The positions come from cyprusbus.info (Roman Iakimenok), once in 20 seconds, as one visitor's browser asks. The operators' own feed (GTFS-realtime)
// is asked once in 31 seconds: its owner allows no more than once in 30. Number plates (`label`, `license_plate`) are thrown away before anything is written.
// Nothing recorded here belongs in the repository or on the page: give a folder outside the checkout.
const fs = require('fs'), path = require('path'), {decode} = require('./realtime.js');
const POSITIONS = 'https://api.cyprusbus.info/cy/bus-positions', OPERATORS = 'http://20.19.98.194:8328/Api/api/gtfs-realtime';
const folder = process.argv[2], minutes = +process.argv[3] || 60;
if (!folder) { console.error('usage: node tools/buses/record.js folder [minutes]'); process.exit(2); }
if (!path.relative(path.resolve(__dirname, '../..'), path.resolve(folder)).startsWith('..')) { console.error('the folder must lie outside the checkout'); process.exit(2); }
fs.mkdirSync(folder, {recursive: true});
const out = fs.createWriteStream(path.join(folder, 'record.jsonl'), {flags: 'a'}), end = Date.now() + minutes * 60e3;
const write = x => out.write(JSON.stringify(x) + '\n'), sleep = ms => new Promise(r => setTimeout(r, ms));
const positions = async () => {
  const d = await fetch(POSITIONS, {signal: AbortSignal.timeout(15000)}).then(r => r.json());
  for (const b of d.buses) delete b.label;          // a number plate at four operators: gone before anything is looked at or written
  write({kind: 'positions', at: Date.now(), buses: d.buses});
  return d.buses.length;
};
const operators = async () => {
  const f = decode(Buffer.from(await fetch(OPERATORS, {signal: AbortSignal.timeout(15000)}).then(r => r.arrayBuffer())));
  const vehicles = [], updates = [];
  for (const e of f.entities || []) {
    const v = e.vehicle, u = e.trip_update;
    if (v) vehicles.push({id: v.vehicle?.id, trip: v.trip?.trip_id, start: v.trip?.start_time, date: v.trip?.start_date, route: v.trip?.route_id, lat: v.position?.lat, lon: v.position?.lon, speed: v.position?.speed, seen: v.timestamp, seq: v.seq, stop: v.stop_id});
    if (u) updates.push({id: u.vehicle?.id, trip: u.trip?.trip_id, start: u.trip?.start_time, date: u.trip?.start_date, route: u.trip?.route_id, seen: u.timestamp, stops: (u.stops || []).slice(0, 3).map(s => [s.seq, s.stop_id, s.arrival?.delay ?? s.departure?.delay, s.arrival?.time ?? s.departure?.time])});
  }
  write({kind: 'operators', at: Date.now(), stamp: f.header?.timestamp, vehicles, updates});
  return vehicles.length;
};
(async () => {
  let a = 0, b = 0;
  while (Date.now() < end) {
    const now = Date.now(), said = [];
    if (now >= a) { a = now + 20e3; said.push(await positions().then(n => n + ' positions', e => { write({kind: 'failed', what: 'positions', at: now, why: String(e.message)}); return 'positions failed'; })); }
    const requestAt = Date.now(); // positions() may have taken up to 15 seconds
    if (requestAt >= b) { b = requestAt + 31e3; said.push(await operators().then(n => n + ' from the operators', e => { write({kind: 'failed', what: 'operators', at: requestAt, why: String(e.message)}); return 'operators failed'; })); }
    if (said.length) console.log(new Date().toISOString(), said.join(', '));
    await sleep(1000);
  }
  out.end();
})();
