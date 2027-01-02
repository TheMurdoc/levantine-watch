// Runs the page's own 3d/buses.js outside a browser, on recorded answers, with a clock that the caller moves. So what is measured is what the page does.
//   const page = require('./replay.js').open(folderWithIndexAndOperatorFiles);
//   page.hear(recordedBuses, ms)  ->  the page asks for positions at that moment and gets these;   page.L is LAYERS.buses
const fs = require('fs'), path = require('path'), vm = require('vm');
exports.open = (data, edit = text => text) => {      // `edit` changes the script's text before it runs: to try another limit without touching the file
  let clock = 0, answer = null, tick = null;
  const nothing = () => {}, source = {setData: nothing}, node = () => ({hidden: true, append: nothing, replaceChildren: nothing, lastChild: {replaceChildren: nothing}, focus: nothing, addEventListener: nothing, textContent: ''});
  // The page's words (task M5): here always the English ones of 3d/i18n/en.json, at once. txt() is the page's own, without the other languages.
  const WORDS = JSON.parse(fs.readFileSync(path.join(__dirname, '../../3d/i18n/en.json'), 'utf8'));
  const txt = (key, put) => { let s = WORDS[key] ?? key; if (put && typeof put.n === 'number' && s.includes('|')) s = s.split('|')[put.n === 1 ? 0 : 1]; return put ? s.replace(/\{(\w+)\}/g, (all, k) => put[k] ?? all) : s; };
  const box = {LAYERS: {}, SOURCES: {}, CARDS: {}, EXTRAS: [], FINDS: {}, DATA: 'data/live.json', ready: true, console, txt, worded: f => f(), LANG: 'en', LOCALE: 'en-GB', named: n => n.en || n.el || n.tr,
    nf: (x, digits) => digits == null ? x.toLocaleString('en-GB') : x.toFixed(digits), linked: (href, text) => `<a href="${href}" target="_blank" rel="noopener">${text}</a>`, Intl, Math, JSON, Number, String, Array, Object, Map, Set, Promise, Error, Symbol, RegExp, URL,
    map: {getSource: () => source, getZoom: () => 10, getLayer: nothing, addSource: nothing}, rows: nothing, refresh: nothing, show: nothing, card: nothing, el: node, $: node,
    num: x => { const n = parseFloat(x); return Number.isFinite(n) ? n : null; }, collection: features => ({type: 'FeatureCollection', features}), feature: (type, coordinates, properties) => ({type: 'Feature', geometry: {type, coordinates}, properties}),
    offset: (lon, lat) => [lon, lat], performance: {now: () => clock}, setInterval: f => { tick = f; return 1; }, clearInterval: nothing, setTimeout: nothing,
    document: {hidden: false, querySelector: node, querySelectorAll: () => [], dispatchEvent: nothing, activeElement: null}, Event: class {}, MutationObserver: class { observe() {} },
    get: async url => url.includes('bus-positions') ? (answer ?? Promise.reject(Error('no answer'))) : JSON.parse(fs.readFileSync(path.join(data, path.basename(url)), 'utf8'))};
  vm.createContext(box);
  vm.runInContext('Date.now = () => __clock();', Object.assign(box, {__clock: () => clock}));
  // The script keeps its own names inside braces. For a look inside (measure.js --why), a line before the last brace hands some of them out. The page never does that.
  const text = edit(fs.readFileSync(path.join(__dirname, '../../3d/buses.js'), 'utf8')), cut = text.lastIndexOf('}');
  vm.runInContext(text.slice(0, cut) + ';globalThis.inside = {ops, gps, plan, knot, group, fit, due, upon, path, goal};\n' + text.slice(cut), box, {filename: '3d/buses.js'});
  const L = box.LAYERS.buses, rest = () => new Promise(r => setImmediate(r));
  return {L, box, get inside() { return box.inside; },
    async start(ms) { clock = ms; L.on = true; L.start(); for (let i = 0; i < 50 && (!L.note || L.loading); i++) await rest(); },
    async hear(buses, ms) { clock = ms; answer = buses ? {buses} : null; tick(); for (let i = 0; i < 5; i++) await rest(); },      // tick() draws and asks, and the answer is taken in
    async pass(ms) { clock = ms; answer = null; box.SOURCES.buses[0](); await rest(); }};
};
// Lines of a recording made by record.js, in the order they were written.
exports.record = folder => fs.readFileSync(path.join(folder, 'record.jsonl'), 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l));
