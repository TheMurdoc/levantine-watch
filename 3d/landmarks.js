/* Landmarks: a pin and a short text for castles, churches, mosques, ancient cities and villages on the whole island.
   3d/landmarks.json holds them: {id, name, c: [lon, lat], view: [zoom, pitch, bearing], text, source}, and for the record `osm` (the
   OpenStreetMap object whose middle is `c`), `wikidata` (the same thing there) and `names` (its Greek and Turkish labels in Wikidata:
   the search box finds a landmark by them, the page does not show them). tools/landmarks.py checks every place.
   The texts are our own words. Each fact in them is on the page named in `source`. No pictures.
   The order of the list is the order of importance: seen from afar, a landmark gives way to those before it in the list.
   3d/tours.js takes its stops from here: LAYERS.landmarks.load() resolves when the list is in, .find(id) gives one, .story(l) its text for a panel. */
{
  const CREDIT = 'Landmarks: © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>, ODbL, and <a href="https://en.wikipedia.org/" target="_blank" rel="noopener">Wikipedia</a>';
  const APART = 56;                               // pixels between two pins before the less important one shows
  const L = LAYERS.landmarks = {name: 'Landmarks', on: true, ids: ['landmarks'], colour: '#ffffff', items: [], start() { load(); }};
  let loading = null;
  const number = x => typeof x === 'number' && Number.isFinite(x);
  // a landmark, or a tour stop with the same fields. Whatever is not one is left out, so that one bad entry does not take the others with it
  L.ok = l => !!l && typeof l === 'object' && [l.name, l.text, l.source].every(s => typeof s === 'string' && s.trim()) && /^https:\/\//.test(l.source)
    && Array.isArray(l.c) && l.c.length === 2 && l.c.every(number) && near(l.c[0], l.c[1]) && Array.isArray(l.view) && l.view.length === 3 && l.view.every(number);
  function thin(items) {                          // from which zoom a pin shows: when it is APART pixels away from every landmark before it
    const metre = Math.cos(35 * Math.PI / 180);
    items.forEach((l, i) => {
      const away = Math.min(...items.slice(0, i).map(e => Math.hypot((e.lon - l.lon) * metre, e.lat - l.lat) / METRE));
      l.from = i ? Math.round(Math.min(15, Math.max(0, Math.log2(78271.5 * metre * APART / Math.max(away, 1)))) * 10) / 10 : 0;
    });
  }
  const load = L.load = () => loading ??= get('3d/landmarks.json').then(list => {
    if (!Array.isArray(list)) throw Error('not a list');
    const seen = new Set(), items = list.filter(l => L.ok(l) && typeof l.id === 'string' && !seen.has(l.id) && seen.add(l.id)).map(l => ({...l, lon: l.c[0], lat: l.c[1]}));
    if (!items.length) throw Error('no landmark');
    thin(items);
    Object.assign(L, {items, lost: false, note: 'our short texts, facts from Wikipedia'});
  }).catch(() => { loading = null; Object.assign(L, {items: [], lost: true, note: undefined}); })       // switched off and on again, it asks again
    .then(() => { draw(); rows(); document.dispatchEvent(new Event('layers-refreshed')); });
  L.find = id => L.items.find(l => l.id === id);
  const draw = () => map?.getSource('landmarks')?.setData(collection(L.items.map((l, i) => feature('Point', l.c, {i, name: l.name, from: l.from}))));
  SOURCES.landmarks = [() => { draw(); return []; }];
  const pin = fill => icon(g => {
    const p = new Path2D('M0 29C-3 17-19 8-19-8A19 19 0 0 1 19-8C19 8 3 17 0 29Z');
    g.strokeStyle = 'rgba(8,14,22,.9)'; g.lineWidth = 5; g.stroke(p); g.fillStyle = fill; g.fill(p);
    g.fillStyle = 'rgba(8,14,22,.9)'; g.beginPath(); g.arc(0, -8, 7, 0, 7); g.fill();
  });
  EXTRAS.push((add, css) => {
    map.hasImage('landmark') || map.addImage('landmark', pin(L.colour), {pixelRatio: 2});
    map.getSource('landmarks') || map.addSource('landmarks', {type: 'geojson', data: collection([]), attribution: CREDIT});      // the credit shows while the layer does
    add({id: 'landmarks', type: 'symbol', source: 'landmarks', filter: ['>=', ['zoom'], ['get', 'from']],
      layout: {'icon-image': 'landmark', 'icon-anchor': 'bottom', 'icon-size': ['interpolate', ['linear'], ['zoom'], 8, .6, 12, .8, 16, 1], 'icon-allow-overlap': true, 'icon-ignore-placement': true,
        'text-field': ['step', ['zoom'], '', 11, ['get', 'name']], 'text-font': ['DIN Pro Medium', 'Arial Unicode MS Regular'], 'text-size': 12, 'text-anchor': 'top', 'text-offset': [0, .2], 'text-max-width': 9, 'text-optional': true},
      paint: {'icon-emissive-strength': 1, 'text-color': css('--ink'), 'text-halo-color': css('--bg'), 'text-halo-width': 1.4, 'text-emissive-strength': 1}});
    draw();                                       // after a change of look the map has forgotten everything
  });

  /* The text and where its facts come from, as elements for a card or a panel. Everything goes in as text, never as markup. */
  const site = url => { try { const h = new URL(url).hostname.replace(/^www\./, ''); return /(^|\.)wikipedia\.org$/.test(h) ? 'Wikipedia' : /(^|\.)wikidata\.org$/.test(h) ? 'Wikidata' : h; } catch { return 'the source'; } };
  L.story = l => [el('p', {className: 'story', textContent: l.text}),
    el('p', {className: 'from'}, 'Our own words. Facts: ', el('a', {href: /^https:\/\//.test(l.source) ? l.source : '#', target: '_blank', rel: 'noopener', textContent: site(l.source)}), '. Place: © OpenStreetMap contributors.')];
  CARDS.landmarks = l => { card(l.name, 'Landmark', []); $('#card').append(...L.story(l)); };
  FINDS.landmarks = {kind: 'Landmark', zoom: l => l.view[0], names: l => [l.name, l.names?.el, l.names?.tr]};
  document.head.append(el('style', {textContent: `
    .story{margin:0 0 8px;line-height:1.5}
    .from{margin:0;font-size:12px;color:var(--dim)}
    #card dl:empty{display:none}`}));
  rows(); load();                                 // on from the start
}
