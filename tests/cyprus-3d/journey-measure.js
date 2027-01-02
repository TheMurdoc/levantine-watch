// Journeys on the real timetables, without a browser: what the search of 3d/journey.js finds, and how long it takes. For docs/cyprus-3d/journeys-report.md.
//   node tests/cyprus-3d/journey-measure.js [folder with index.json and the operators' files] [2027-01-11T08:00]
// The folder is data/buses of a checkout that has run the collector; without one, $WORK/levantine-watch/data/buses. Times are Cyprus time.
const fs = require('fs'), path = require('path');
const folder = [process.argv[2], path.join(__dirname, '../../data/buses'), path.join(process.env.WORK || path.join(require('os').homedir(), 'cyprus3d'), 'levantine-watch/data/buses')].find(f => f && fs.existsSync(path.join(f, 'index.json')));
if (!folder) { console.error('No timetables: give the folder that holds index.json.'); process.exit(2); }
const engine = () => { const waiting = new Map(), asked = []; let n = 0; const self = {postMessage: a => { waiting.get(a.id)?.(a); waiting.delete(a.id); }};
  new Function('self', 'fetch', fs.readFileSync(path.join(__dirname, '../../3d/journey.js'), 'utf8'))(self, async url => { const name = url.split('/').pop(); asked.push(name); return {ok: true, json: async () => JSON.parse(fs.readFileSync(path.join(folder, name), 'utf8'))}; });
  return {asked, ask: (from, to, at) => new Promise(done => { const id = ++n; waiting.set(id, done); self.onmessage({data: {id, data: 'x/', from, to, at, delays: []}}); })}; };
const zone = ms => { const f = new Intl.DateTimeFormat('en-GB', {timeZone: 'Asia/Nicosia', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit'}).formatToParts(ms), p = Object.fromEntries(f.map(x => [x.type, x.value])); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute); };
const cyprus = text => { const guess = Date.parse(text + ':00Z'), ms = guess - (zone(guess) - guess); return (guess - (zone(ms) - ms)) / 1000; };
const hm = s => new Date(s * 1000).toLocaleString('en-GB', {timeZone: 'Asia/Nicosia', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'});
const PLACES = {'Nicosia, Eleftheria Square': [33.3608, 35.1690], 'Paphos, harbour': [32.4088, 34.7560], 'Limassol, old port': [33.0420, 34.6712], 'Larnaca, Finikoudes': [33.6365, 34.9125], 'Agia Napa, monastery': [34.0006, 34.9876],
  'Platres': [32.8655, 34.8895], 'Polis Chrysochous': [32.4257, 35.0364], 'Paphos Airport': [32.4840, 34.7130], 'Larnaca Airport': [33.6080, 34.8720], 'Paralimni': [33.9830, 35.0380], 'Troodos Square': [32.8790, 34.9230],
  'Nicosia, Makario Stadium': [33.3130, 35.1373], 'Kakopetria': [32.9030, 34.9880], 'Kyrenia, harbour': [33.3203, 35.3385], 'Pissouri': [32.7010, 34.6690], 'Kiti': [33.5720, 34.8480]};
const LIST = [['Nicosia, Eleftheria Square', 'Paphos, harbour'], ['Nicosia, Eleftheria Square', 'Limassol, old port'], ['Nicosia, Eleftheria Square', 'Larnaca, Finikoudes'], ['Larnaca, Finikoudes', 'Agia Napa, monastery'], ['Limassol, old port', 'Platres'],
  ['Paphos, harbour', 'Polis Chrysochous'], ['Paphos, harbour', 'Paphos Airport'], ['Larnaca Airport', 'Larnaca, Finikoudes'], ['Agia Napa, monastery', 'Paralimni'], ['Nicosia, Eleftheria Square', 'Nicosia, Makario Stadium'],
  ['Limassol, old port', 'Paphos, harbour'], ['Nicosia, Eleftheria Square', 'Troodos Square'], ['Nicosia, Eleftheria Square', 'Kakopetria'], ['Pissouri', 'Kiti'], ['Nicosia, Eleftheria Square', 'Kyrenia, harbour']];
(async () => {
  const e = engine(), at = cyprus(process.argv[3] || '2027-01-11T08:00'), only = process.argv[4], times = [];
  console.log(`Timetables in ${folder}, made ${JSON.parse(fs.readFileSync(path.join(folder, 'index.json'), 'utf8')).made}. Leaving after ${hm(at)}, Cyprus time.\n`);
  for (const [a, b] of LIST.filter(l => !only || l.join(' ').includes(only))) {
    const cold = await e.ask(PLACES[a], PLACES[b], at), warm = []; for (let i = 0; i < 5; i++) warm.push((await e.ask(PLACES[a], PLACES[b], at)).ms);
    warm.sort((x, y) => x - y); times.push(warm[2]);
    console.log(`${a} to ${b}: ${warm[2]} ms warm (middle of 5; first time ${cold.ms} ms and ${cold.loading} ms for the files), ${cold.runs} runs, operators ${cold.asked.join(' ')}${cold.noStop ? `, no stop within reach of the ${cold.noStop === 'to' ? 'end' : 'start'}` : ''}`);
    for (const w of cold.ways) console.log(`   ${hm(w.dep)} -> ${hm(Math.ceil(w.arr / 60) * 60)}, ${w.changes} change${w.changes === 1 ? '' : 's'}, ${Math.round(w.foot / 60)} min on foot: ` + w.legs.map(l => l.walk ? `walk ${Math.round((l.arr - l.dep) / 60)} min` : `[${l.by} ${l.line} to ${l.to}: ${hm(l.dep).slice(4)} ${l.a.name} - ${hm(l.arr).slice(4)} ${l.b.name}]`).join(' '));
  }
  console.log(`\nFiles asked for: ${e.asked.join(' ')}. Slowest warm search: ${Math.max(...times)} ms.`);
})();
