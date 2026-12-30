// Made-up landmarks for the tests of a crowd: models and pins spread over old Nicosia, where some 55 real ones will stand within a square kilometre.
// They live in the tests only, never in 3d/models.json or 3d/landmarks.json. test.js and measure.js give `files` to page.js, which serves them as if they were on the site.
const fs = require('fs'), path = require('path'), ROOT = path.resolve(__dirname, '../..');
const MID = [33.3639, 35.1757], K = 111319.49, EAST = K * Math.cos(MID[1] * Math.PI / 180);       // the middle of the walled city; metres for a degree
const words = n => Array.from({length: n}, (_, i) => 'word' + i).join(' ') + '.';
exports.MID = MID;
/* n models on a spiral round the middle, the first one nearest, the last one `reach` metres away. Every third one is small (12 m wide, 9 m high), the others large (28 m, 24 m).
   real: each is a copy of one of the models that exist, in turn, so that the map has real files to load and to draw. Otherwise all are the smallest file there is: for tests that only count.
   missing: the numbers of those whose file is not there. pins: also a landmark with a text for each (`3d/landmarks.json`), in the same order. */
exports.crowd = (n, {real = false, reach = 520, missing = [], pins = false} = {}) => {
  const have = JSON.parse(fs.readFileSync(path.join(ROOT, '3d/models.json'), 'utf8')).models.map(m => m.id), tiny = fs.readFileSync(path.join(ROOT, '3d/models/car.glb'));
  const models = [], files = {}, landmarks = [];
  for (let i = 0; i < n; i++) {
    const r = reach * Math.sqrt((i + .5) / n), a = i * 2.39996323, lon = +(MID[0] + r * Math.cos(a) / EAST).toFixed(6), lat = +(MID[1] + r * Math.sin(a) / K).toFixed(6), small = i % 3 === 2, half = small ? 6 : 14;
    const hide = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [+(lon + x * half / EAST).toFixed(6), +(lat + y * half / K).toFixed(6)]), id = 'copy-' + i;
    const glb = real ? fs.readFileSync(path.join(ROOT, `3d/models/${have[i % have.length]}.glb`)) : tiny;
    models.push({id, name: 'Copy ' + i, el: 'Αντίγραφο ' + i, tr: 'Kopya ' + i, kind: 'A made-up landmark', at: [lon, lat], high: small ? 9 : 24, known: '', guessed: 'everything', more: 'https://example.org/' + i, osm: 'https://www.openstreetmap.org/', kb: Math.round(glb.length / 1024), hide: [hide]});
    if (!missing.includes(i)) files[`3d/models/${id}.glb`] = glb;
    landmarks.push({id, name: 'Copy ' + i, names: {el: 'Αντίγραφο ' + i, tr: 'Kopya ' + i}, c: [lon, lat], view: [17, 60, 0], text: `Copy ${i} is made up. ` + words(30), source: 'https://example.org/' + i});
  }
  files['3d/models.json'] = {credit: 'made up for a test', made: 'tests/cyprus-3d/crowd.js', models, walls: []};
  if (pins) files['3d/landmarks.json'] = landmarks;
  return {models, landmarks, files};
};
/* How far a model is from a place, in metres, as the page counts it. */
exports.away = (m, [lon, lat]) => Math.hypot((m.at[0] - lon) * Math.cos(lat * Math.PI / 180), m.at[1] - lat) * 111320;
