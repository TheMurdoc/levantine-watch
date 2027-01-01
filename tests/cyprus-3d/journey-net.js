// A small made-up bus net for the tests of 3d/journey.js, in the form of data/buses/ (collector/buses.py says what the files hold). March 2027; 1 March is a Monday,
// Thursday 25 March is a holiday, and on Sunday 28 March the clocks go forward.
//   NPT            line 1   Alpha - Beta - Gamma, 5 minutes each: Monday to Friday every 30 minutes from 06:00 to 22:00, Saturday every hour from 07:00 to 21:00
//                  line 3   Alpha - Epsilon without a change, 89 minutes: Monday to Friday 08:01
//                  line N1  Alpha - Gamma, 10 minutes: Saturday 23:50 and 24:20
//                  line S   Alpha - Beta - Gamma, 6 minutes each: Sundays and the holiday, 10:00 and 16:00
//   Intercity      line 20  Gamma Interchange (91 m from Gamma) - Delta - Epsilon, 10 and 28 minutes: every day 08:12, 08:41, 09:12, 10:12, 12:12, 18:12
//   Intercity      line 5   Epsilon - Zeta, 3 minutes: every day 08:52, 09:52. Zeta is 638 m from Epsilon: on foot or with this bus
//   OSEA           line 700 Eta - Theta, far in the east, every day 09:00: nothing leads there
//   Pame Express   line P   Alpha - Beta: its timetable ended on 28 February
const MX = 91188, MY = 111320;
const encode = points => { let out = '', a = 0, b = 0; const put = v => { v = v < 0 ? ~(v << 1) : v << 1; while (v >= 32) { out += String.fromCharCode((32 | v & 31) + 63); v >>= 5; } out += String.fromCharCode(v + 63); };
  for (const [lon, lat] of points) { const y = Math.round(lat * 1e5), x = Math.round(lon * 1e5); put(y - a); put(x - b); a = y; b = x; } return out; };
const PLACES = {A: ['Alpha Square', 33.300, 35.100, 'Πλατεία Άλφα'], B: ['Beta Street', 33.320, 35.100], C: ['Gamma Avenue', 33.340, 35.100], C2: ['Gamma Interchange', 33.341, 35.100], D: ['Delta Junction', 33.400, 35.100],
  E: ['Epsilon Harbour', 33.500, 35.050], Z: ['Zeta Beach', 33.507, 35.050], G: ['Eta Market', 33.900, 35.000], H: ['Theta Church', 33.950, 35.000]};
const days = (n, f) => Array.from({length: n}, (_, i) => f(i) ? '1' : '0').join('');
const week = i => i % 7, HOLIDAY = 24;                                 // 1 March 2027 is a Monday: day 0
const operator = (key, name, area, from, n, lines, services) => {      // lines: [number, long name, colour, [stop, ...], [minutes between stops], {service: [starts in minutes]}]
  const ids = [...new Set(lines.flatMap(l => l[3]))], stops = ids.map((id, i) => [id, String(100 + Object.keys(PLACES).indexOf(id)), PLACES[id][0], PLACES[id][1], PLACES[id][2], ...(PLACES[id][3] ? [PLACES[id][3]] : [])]);
  const to = new Date(Date.parse(from + 'T00:00Z') + (n - 1) * 864e5).toISOString().slice(0, 10), names = Object.keys(services);
  const file = {key, zone: 'Asia/Nicosia', from, to, unit: 60, stops, shapes: [], routes: [], services: names.map(k => days(n, services[k])), patterns: [], times: [], trips: []};
  const entry = {key, own: name, url: 'https://buses.example/', file: key + '.json', from, to, version: 'MADE-UP', shapes_within_m: 3, stops: stops.length, trips: 0, greek: true, name, area, got: from + 'T01:00:00Z', lines: []};
  lines.forEach(([number, long, colour, calls, gaps, runs], i) => {
    const pts = calls.map(id => [PLACES[id][1], PLACES[id][2]]), far = [0]; for (let k = 1; k < pts.length; k++) far.push(Math.round(far[k - 1] + Math.hypot((pts[k][0] - pts[k - 1][0]) * MX, (pts[k][1] - pts[k - 1][1]) * MY)));
    file.shapes.push(encode(pts)); file.routes.push([number, long, colour, 'FFFFFF']); file.patterns.push([i, i, calls.at(-1) === 'E' ? 'Epsilon' : '', calls.map(id => ids.indexOf(id)), far]); file.times.push([i, gaps]);
    for (const [service, starts] of Object.entries(runs)) { file.trips.push([i, names.indexOf(service), starts]); entry.trips += starts.length; }
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    entry.lines.push({n: number, names: [long], c: colour, t: 'FFFFFF', box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]});
  });
  const b = entry.lines.map(l => l.box); entry.box = [Math.min(...b.map(x => x[0])), Math.min(...b.map(x => x[1])), Math.max(...b.map(x => x[2])), Math.max(...b.map(x => x[3]))]; entry.bytes = JSON.stringify(file).length;
  return [file, entry];
};
const every = (from, to, step) => Array.from({length: Math.floor((to - from) / step) + 1}, (_, i) => from + i * step);
const SERVICES = {work: i => week(i) < 5 && i !== HOLIDAY, saturday: i => week(i) === 5, sunday: i => week(i) === 6 || i === HOLIDAY, daily: () => true};
const made = [
  operator('npt', 'NPT', 'Nicosia', '2027-03-01', 31, [
    ['1', 'Alpha - Gamma', '0000FF', ['A', 'B', 'C'], [5, 5], {work: every(360, 1320, 30), saturday: every(420, 1260, 60)}],
    ['3', 'Alpha - Epsilon', 'AA5500', ['A', 'E'], [89], {work: [481]}],
    ['N1', 'Night line', '8899AA', ['A', 'C'], [10], {saturday: [1430, 1460]}],
    ['S', 'Sunday line', '00AAAA', ['A', 'B', 'C'], [6, 6], {sunday: [600, 960]}]], SERVICES),
  operator('intercity', 'Intercity Buses', 'between the towns', '2027-03-01', 31, [
    ['20', 'Gamma - Epsilon', '00AA00', ['C2', 'D', 'E'], [10, 28], {daily: [492, 521, 552, 612, 732, 1092]}],
    ['5', 'Epsilon - Zeta', 'AA00AA', ['E', 'Z'], [3], {daily: [532, 592]}]], SERVICES),
  operator('osea', 'OSEA', 'Famagusta district', '2027-03-01', 31, [['700', 'Eta - Theta', '804040', ['G', 'H'], [12], {daily: [540]}]], SERVICES),
  operator('pame', 'Pame Express', 'Nicosia, park and ride', '2027-02-01', 28, [['P', 'Alpha - Beta', '408080', ['A', 'B'], [4], {daily: every(420, 1140, 60)}]], SERVICES),
];
exports.PLACES = PLACES;
exports.at = id => [PLACES[id][1], PLACES[id][2]];
exports.files = Object.fromEntries([['index', {made: '2027-03-01T01:00:00Z', credit: 'made up', licence: 'CC BY 4.0', operators: made.map(m => m[1])}], ...made.map(m => [m[0].key, m[0]])]);
exports.site = Object.fromEntries(Object.entries(exports.files).map(([k, v]) => [`data/buses/${k}.json`, v]));        // as `files` of page.js
