// The words of the 3D map (task M5), without a browser: 3d/i18n/en.json, el.json, tr.json and ru.json, the landmark texts beside them, and the keys that the code asks for.
const fs = require('fs'), path = require('path'), assert = require('assert');
const ROOT = path.join(__dirname, '../..'), read = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const LANGS = ['en', 'el', 'tr', 'ru'], W = Object.fromEntries(LANGS.map(l => [l, read(`3d/i18n/${l}.json`)])), keys = Object.keys(W.en);
let n = 0; const T = (name, f) => { if (require.main !== module) return; f(); n++; console.log('ok   words: ' + name); };      // test.js takes `latin` from here and runs nothing

T('the four files have the same keys, and no word is empty', () => {
  assert(keys.length >= 60, 'only ' + keys.length + ' keys');
  for (const l of LANGS) {
    assert.deepEqual(Object.keys(W[l]).filter(k => !(k in W.en)), [], l + ' has keys that English has not'); assert.deepEqual(keys.filter(k => !(k in W[l])), [], l + ' lacks keys');
    assert.deepEqual(keys.filter(k => typeof W[l][k] !== 'string' || !W[l][k].trim() || W[l][k].split('|').some(form => !form.trim())), [], l + ' has an empty word');
  }
});
T('a word has the same {places} in every language, and as many forms as the language counts with', () => {
  const places = s => [...new Set(s.match(/\{\w+\}/g) || [])].filter(p => p !== '{n}').sort().join();      // {n} may be left out of a form: "one flash"
  const most = {en: 2, el: 2, tr: 2, ru: 3};      // forms of a number: one|other, and in Russian one|few|many
  for (const l of LANGS) for (const k of keys) {
    assert.equal(places(W[l][k]), places(W.en[k]), `${l} ${k}: ${W[l][k]}`);
    const forms = W[l][k].split('|').length; assert(forms === 1 || forms === most[l], `${l} ${k} has ${forms} forms`);
  }
});
T('Greek, Turkish and Russian are translated: few words are the same as in English', () => {
  for (const l of ['el', 'tr', 'ru']) { const same = keys.filter(k => W[l][k] === W.en[k]); assert(same.length < keys.length / 5, `${l}: ${same.length} of ${keys.length} are English: ${same.slice(0, 20)}`); }
});
// Names that stay as they are in every language: sources, products, units of the trade and the keys of a keyboard.
const NAMES = /^(Levantine|Watch|Mapbox|OpenStreetMap|ODbL|Open-Meteo|Meteo|Open|GPS|GNSS|CCTV|PM|Waze|CyNAP|TV|T|Escape|NOTAM|FAA|UTC|AIS|AISHub|Waters|MMSI|IMO|ICAO|Copernicus|DEM|CC|BY|km|h|m|mm|cm|hPa|kW|MW|ft|C|pk|sk|WebGL|Wikipedia|Wikidata|nextbike|Cyprus|CAMS|ENSEMBLE|RainViewer|NASA|GIBS|MODIS|Terra|NDSI|EMSC|USGS|GFZ|HD|D|N|S|E|W|ID|URL|GitHub|Pages|adsb|lol|Wingbits|SeaLagom|cyprusbus|info|Roman|Iakimenok|NAVTEX|NAVAREA|ECMWF|IFS|GFS|NOAA|Sentinel|Troodos|BY-SA|NACp|ms|kn|Mw|mb|Md|Ms|GBFS|VIIRS|[A-Z]{1,3}\d*)$/;
const latin = s => (s.replace(/<[^>]+>|\{\w+\}|µg\/m³/g, ' ').replace(/https?:\S+|\b[\w.-]+\.(?:com|org|info|net|cy|ai|lol|io|eu|json)\b(?:\/[\w\/-]*)?/g, ' ').match(/[A-Za-z]+(?:-[A-Za-z]+)*/g) || []).filter(w => !NAMES.test(w));
T('no English word is left in Greek or in Russian, but the names of sources and units', () => {
  for (const l of ['el', 'ru']) { const left = keys.flatMap(k => latin(W[l][k]).map(w => `${k}: ${w}`)); assert.deepEqual(left, [], l); }
});
T('every key that the code asks for is in the files, and every key of the files is asked for', () => {
  const files = ['cyprus-3d.html', ...fs.readdirSync(path.join(ROOT, '3d')).filter(f => f.endsWith('.js')).map(f => '3d/' + f)], text = files.map(f => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('\n');
  const asked = new Set([...text.matchAll(/\btxt\(\s*'([\w.-]+)'\s*[,)]/g)].map(m => m[1])), missing = [...asked].filter(k => !(k in W.en) && k !== 'key');      // 'key' is the example in the page's own comment
  assert.deepEqual(missing, [], 'the code asks for keys that are not there');
  const said = new Set([...text.matchAll(/['"`]([a-z][\w-]*(?:\.[\w-]+)*)['"`]/g)].map(m => m[1])), starts = ['look.', 'light.',      // these two are made of the id of their box: options() in the page
    ...text.matchAll(/['"`]([a-z][\w-]*\.(?:[\w-]+\.)*)['"`$]/g), ...text.matchAll(/[`']([a-z][\w-]*\.(?:[\w-]+\.)*)\$\{/g)].map(m => typeof m === 'string' ? m : m[1]);
  const unused = keys.filter(k => !said.has(k) && !starts.some(s => k.startsWith(s)));
  assert.deepEqual(unused, [], 'keys that nothing asks for');
});
T('the texts of the landmarks: every stop of a tour and every title, in Greek, Turkish and Russian, marked as a machine\'s until they are read', () => {
  const tours = read('3d/tours.json'), stops = new Set(tours.flatMap(t => t.stops.map(s => typeof s === 'string' ? s : s.id))), by = Object.fromEntries(read('3d/landmarks.json').map(l => [l.id, l]));
  for (const t of tours) for (const s of t.stops) if (typeof s !== 'string') by[s.id] = s;
  for (const l of ['el', 'tr', 'ru']) {
    const f = read(`3d/i18n/landmarks.${l}.json`); assert.equal(typeof f.machine, 'boolean');
    assert.deepEqual(tours.map(t => t.title).filter(t => !f.tours[t]?.trim() || f.tours[t] === t), [], l + ': titles');
    assert.deepEqual([...stops].filter(id => !f.texts[id]?.text?.trim() || f.texts[id].text === by[id].text), [], l + ': texts'); assert.deepEqual(Object.keys(f.texts).filter(id => !by[id]), [], l + ': a text without a landmark');
    assert.deepEqual([...stops].filter(id => !(f.texts[id].name || by[id].names?.[l])), [], l + ': a stop without a name in this language');
    for (const id of stops) { const a = by[id].text.match(/\d[\d,.\u00a0]*\d|\d/g) || [], b = f.texts[id].text.match(/\d[\d,.\u00a0]*\d|\d/g) || []; const plain = x => x.replace(/[,.\s]/g, '');
      assert.deepEqual(a.map(plain).filter(x => x.length > 2 && !b.map(plain).includes(x)), [], `${l} ${id}: a number of the English text is missing`); }
  }
});
exports.latin = latin;
if (require.main === module) console.log(`${n} of ${n} passed`);
