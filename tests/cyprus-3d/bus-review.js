// Exercise the recorder without a network or files, and the matching engine without a map.
const assert = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm');
const folder = __dirname + '/../../tools/buses';
async function cadence() {
  let now = 0;
  const calls = [], output = {write() {}, end() {}};
  class Clock extends Date { static now() { return now; } }
  await vm.runInNewContext(fs.readFileSync(folder + '/record.js', 'utf8'), {
    __dirname: folder, Date: Clock, Buffer, AbortSignal, console: {log() {}},
    process: {argv: ['node', 'record.js', '/unused', '1']},
    require: name => name === 'fs' ? {mkdirSync() {}, createWriteStream: () => output} :
      name === 'path' ? require('node:path') : {decode: () => ({})},
    setTimeout: (done, ms) => { now += ms; done(); },
    fetch: async url => {
      if (url.includes('bus-positions')) { now += 5000; return {json: () => ({buses: []})}; }
      calls.push(now); return {arrayBuffer: () => []};
    }
  });
  assert(calls.length >= 2 && calls[1] - calls[0] >= 30000, 'operator request starts (ms): ' + calls);
}
async function crowded() {
  const page = require(folder + '/replay').open('unused'), files = require('./buses.json'), ms = Date.parse('2027-03-10T08:08:00+02:00');
  page.box.get = async url => files[url.split('/').pop().split('.')[0]];
  await page.start(ms);
  const buses = Array.from({length: 2000}, (_, i) => ({vehicle_id: 'npt:' + i, lat: 35.17, lon: 33.365, heading: 90, speed: 8,
    last_update: new Date(ms).toISOString(), route_short_name: '7', route_long_name: 'Alpha - Delta'}));
  page.box.get = async () => ({buses});
  const before = performance.now(); await page.hear(buses, ms);
  assert(performance.now() - before < 20000, 'a single answer blocked the next poll');
  assert.equal(page.inside.gps.size, 2000);
  assert([...page.inside.gps.values()].every(b => page.L.delay(b) === null));
}
Promise.all([cadence(), crowded()]).then(() => console.log('Bus recorder cadence and crowded route passed'));
