/* Landmarks: a pin and a short text for castles, churches, mosques, ancient cities and villages on the whole island.
   3d/landmarks.json holds them: {id, name, c: [lon, lat], view: [zoom, pitch, bearing], text, source}, and for the record `osm` (the
   OpenStreetMap object whose middle is `c`), `wikidata` (the same thing there) and `names` (its Greek and Turkish labels in Wikidata:
   the search box finds a landmark by them, the page does not show them). tools/landmarks/places.py checks every place.
   The texts are our own words. Each fact in them is on the page named in `source`. No pictures.
   The order of the list is the order of importance: up to zoom 17 a landmark gives way to those before it in the list, so that there are only as many pins as there is room
   for. In old Nicosia some 55 stand within a square kilometre. From zoom 17 on every pin shows. (The map library decides at whole zooms, so between two of them the pins are a
   little farther apart.) The names never cover each other or a pin: where a name has no room, it gives way, the less important one first.
   A landmark whose pin does not show is still in the search, and a click on its model opens its card.
   In Greek, Turkish and Russian: 3d/i18n/landmarks.el.json (.tr, .ru) has {machine, tours: {English title: title}, texts: {id: {name, text}}} for the landmarks that a tour visits.
   `machine` is true until the owner has read the texts: then a card says that a machine translated it. A landmark that is not in the file keeps its English text, and its card says "in English".
   Its name is the one of the file, else its Greek or Turkish label, else the English one. L.worded(l) gives a landmark in the page's language, L.title(t) the title of a tour.
   3d/tours.js takes its stops from here: LAYERS.landmarks.load() resolves when the list is in, .find(id) gives one, .story(l) its text for a panel.
   Some landmarks also stand on the map as a model of our own (3d/models.js, the layer "Landmarks in 3D"). Such a landmark has the same id here and
   there, and the place gets one pin, one name, one card and one line in the search: see "one place, one pin" below. */
worded(() => {
  const CREDIT = `${txt('layer.landmarks')}: © ${linked('https://www.openstreetmap.org/copyright', txt('credit.osm.plain'))}, ODbL, ${txt('word.and')} ${linked('https://en.wikipedia.org/', txt('source.wikipedia'))}`;
  const APART = 56, ALL = 17;                     // pixels between two pins before the less important one shows; the zoom from which every pin shows
  const L = LAYERS.landmarks = {name: txt('layer.landmarks'), on: true, ids: ['landmarks', 'landmarks-names'], colour: '#ffffff', items: [], start() { load(); }};
  let loading = null;
  const number = x => typeof x === 'number' && Number.isFinite(x);
  // a landmark, or a tour stop with the same fields. Whatever is not one is left out, so that one bad entry does not take the others with it
  L.ok = l => !!l && typeof l === 'object' && [l.name, l.text, l.source].every(s => typeof s === 'string' && s.trim()) && /^https:\/\//.test(l.source)
    && Array.isArray(l.c) && l.c.length === 2 && l.c.every(number) && near(l.c[0], l.c[1]) && Array.isArray(l.view) && l.view.length === 3 && l.view.every(number);
  function thin(items) {                          // from which zoom a pin shows: when it is APART pixels away from every landmark before it
    const metre = Math.cos(35 * Math.PI / 180);
    items.forEach((l, i) => {
      const away = Math.min(...items.slice(0, i).map(e => Math.hypot((e.lon - l.lon) * metre, e.lat - l.lat) / METRE));
      l.from = i ? Math.round(Math.min(ALL, Math.max(0, Math.log2(78271.5 * metre * APART / Math.max(away, 1)))) * 10) / 10 : 0;
    });
  }
  let own = null;                                 // the texts in the page's language: 3d/i18n/landmarks.el.json and so on. Without the file everything stays English
  const string = s => typeof s === 'string' && s.trim();
  L.worded = l => {
    if (LANG === 'en') return l;
    const w = own?.texts?.[l.id], text = string(w?.text) ? w.text : null;
    return {...l, en: l.name, name: string(w?.name) ? w.name : named({en: l.name, ...l.names}), text: text || l.text, said: text ? LANG : 'en', machine: !!text && own.machine !== false};
  };
  L.title = title => string(own?.tours?.[title]) ? own.tours[title] : title;
  L.machineTitles = () => own?.machine !== false && Object.values(own?.tours || {}).some(string);
  const load = L.load = () => loading ??= Promise.all([get('3d/landmarks.json'), LANG === 'en' ? null : get(`3d/i18n/landmarks.${LANG}.json`).catch(() => null)]).then(([list, words]) => {
    if (!Array.isArray(list)) throw Error('not a list');
    own = words && typeof words === 'object' ? words : null;
    const seen = new Set(), items = list.filter(l => L.ok(l) && typeof l.id === 'string' && !seen.has(l.id) && seen.add(l.id)).map(l => ({...L.worded(l), lon: l.c[0], lat: l.c[1]}));
    if (!items.length) throw Error('no landmark');
    thin(items);
    Object.assign(L, {items, lost: false, note: txt('landmarks.note')});
  }).catch(() => { loading = null; Object.assign(L, {items: [], lost: true, note: undefined}); })       // switched off and on again, it asks again
    .then(() => { draw(); rows(); document.dispatchEvent(new Event('layers-refreshed')); });
  L.find = id => L.items.find(l => l.id === id);
  /* ---------- one place, one pin ----------
     While both layers are on, a landmark with a model keeps its pin and its name, lifted above the roof, and the model has no name of its own:
     its name comes with its pin, when there is room for it. (In a crowd the models' own names would fill every gap that the pins leave on purpose.)
     Its card shows our text first and then what the model's card says. The search lists it once, under all the names that either file knows.
     With one of the two layers off, the other is as it would be alone. */
  const M = () => LAYERS.models, model = l => (M()?.items || []).find(m => m.id === l.id), twin = l => M()?.on ? model(l) : undefined;
  let agreed = null;
  const agree = () => {
    if (!map?.getLayer('models-names')) return;
    const twice = L.on ? (M().items || []).flatMap((m, i) => L.find(m.id) ? [i] : []) : [], key = twice + '|' + M().on;
    if (key === agreed) return;
    agreed = key; map.setFilter('models-names', twice.length ? ['!', ['in', ['get', 'i'], ['literal', twice]]] : null); draw();
  };
  const draw = () => map?.getSource('landmarks')?.setData(collection(L.items.map((l, i) => feature('Point', l.c, {i, name: l.name, from: l.from, up: L.on && twin(l)?.high ? twin(l).high + 6 : 0}))));
  SOURCES.landmarks = [() => { draw(); return []; }];
  const pin = fill => icon(g => {
    const p = new Path2D('M0 29C-3 17-19 8-19-8A19 19 0 0 1 19-8C19 8 3 17 0 29Z');
    g.strokeStyle = 'rgba(8,14,22,.9)'; g.lineWidth = 5; g.stroke(p); g.fillStyle = fill; g.fill(p);
    g.fillStyle = 'rgba(8,14,22,.9)'; g.beginPath(); g.arc(0, -8, 7, 0, 7); g.fill();
  });
  EXTRAS.push((add, css) => {
    map.hasImage('landmark') || map.addImage('landmark', pin(L.colour), {pixelRatio: 2});
    map.getSource('landmarks') || map.addSource('landmarks', {type: 'geojson', data: collection([]), attribution: CREDIT});      // the credit shows while the layer does
    // Every pin from its own zoom on. A name only where it covers no pin and no other name, the most important first (`symbol-sort-key` is the place in the list).
    // The names are a layer of their own under the pins: the map library finds room for the upper layer first, so every pin is in place before any name looks for room.
    const from = ['>=', ['zoom'], ['get', 'from']], up = {'symbol-z-offset': ['get', 'up']};
    add({id: 'landmarks-names', type: 'symbol', source: 'landmarks', minzoom: 11, filter: from,
      layout: {'text-field': ['get', 'name'], 'text-font': ['DIN Pro Medium', 'Arial Unicode MS Regular'], 'text-size': 12, 'text-anchor': 'top', 'text-offset': [0, .35], 'text-max-width': 9, 'symbol-sort-key': ['get', 'i']},
      paint: {...up, 'text-color': css('--ink'), 'text-halo-color': css('--bg'), 'text-halo-width': 1.4, 'text-emissive-strength': 1}});
    add({id: 'landmarks', type: 'symbol', source: 'landmarks', filter: from,
      layout: {'icon-image': 'landmark', 'icon-anchor': 'bottom', 'icon-size': ['interpolate', ['linear'], ['zoom'], 8, .6, 12, .8, 16, 1], 'icon-allow-overlap': true, 'icon-padding': 0, 'symbol-sort-key': ['get', 'i']},
      paint: {...up, 'icon-emissive-strength': 1}});
    draw(); agreed = null; agree();               // after a change of look the map has forgotten everything
    if (!wired) { wired = true; for (const t of ['idle', 'moveend']) map.on(t, agree); }      // moving cars (3d/cars.js) keep the map from coming to rest
  });
  let wired = false;
  $('.layers').addEventListener('click', () => setTimeout(agree));

  /* The text and where its facts come from, as elements for a card or a panel. Everything goes in as text, never as markup. */
  const site = url => { try { const h = new URL(url).hostname.replace(/^www\./, ''); return /(^|\.)wikipedia\.org$/.test(h) ? txt('source.wikipedia') : /(^|\.)wikidata\.org$/.test(h) ? 'Wikidata' : h; } catch { return txt('landmark.source'); } };
  L.story = l => { const [before, after] = txt('landmark.from', {place: l.placed || txt('credit.osm')}).split('{site}');      // `placed`: who gave the place, where OpenStreetMap does not draw the thing
    return [el('p', {className: 'story', lang: l.said || 'en', textContent: l.text}),
      el('p', {className: 'from'}, before, el('a', {href: /^https:\/\//.test(l.source) ? l.source : '#', target: '_blank', rel: 'noopener', textContent: site(l.source)}), after ?? '', l.machine ? ' ' + txt('text.machine') : '')]; };
  const kind = l => txt('kind.landmark') + (LANG !== 'en' && l.said === 'en' ? ' · ' + txt('text.english') : '');      // a text that is not translated says so
  const modelCard = CARDS.models, modelNames = FINDS.models?.names;
  let shown = null;                               // the landmark in the card, for the moment when the list of models arrives
  CARDS.landmarks = l => {
    const m = twin(l); shown = l;
    if (m) { modelCard({...m, name: l.name}); $('#card .kind').before(el('p', {className: 'kind', textContent: kind(l)}), ...L.story(l)); }       // our text first, then the model's card
    else { card(l.name, kind(l), []); $('#card').append(...L.story(l)); if (M()?.on && !M().items && !M().lost) M().start?.(); }
  };
  if (modelCard) CARDS.models = m => {
    const l = L.on && L.find(m.id);
    if (l) return CARDS.landmarks(l);
    shown = null; modelCard(m);
    if (L.on && loading && !L.items.length) {
      const heading = $('#card h2');
      loading.then(() => {
        const late = L.find(m.id);
        if (late && L.on && M().on && !$('#card').hidden && heading === $('#card h2')) CARDS.landmarks(late);
      });
    }
  };
  FINDS.landmarks = {kind: txt('kind.landmark'), zoom: l => l.view[0], names: l => { const m = model(l); return [l.name, l.en, l.names?.el, l.names?.tr, ...(m ? [m.name, m.en, m.el, m.tr] : [])]; }};
  if (modelNames) FINDS.models.names = m => L.find(m.id) ? [] : modelNames(m);
  document.addEventListener('layers-refreshed', () => {
    agree();
    if (shown && !$('#card').hidden && $('#card .story')?.textContent === shown.text && !$('#card dl').children.length && twin(shown)) CARDS.landmarks(shown);
  });
  document.head.append(el('style', {textContent: `
    .story{margin:0 0 8px;line-height:1.5}
    .from{margin:0;font-size:12px;color:var(--dim)}
    #card dl:empty{display:none}`}));
  rows(); load();                                 // on from the start
});
