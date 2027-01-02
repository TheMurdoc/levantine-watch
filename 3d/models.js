/* Landmarks as 3D models of our own, and the city walls of Nicosia and Famagusta. Blender builds the models from their outlines in OpenStreetMap:
   tools/landmarks/build.py makes 3d/models/*.glb and 3d/models.json, and says for each what is measured and what is estimated.
   A model is loaded only when the map comes near it. Mapbox's own building in the same place is left out, so nothing is drawn twice. */
worded(() => {
  const L = LAYERS.models = {name: txt('layer.models'), on: true, ids: ['models-wall', 'models-hit', 'models-names'], colour: '#e7c184', note: txt('models.note')};
  // the layer `models` itself is not among the ids: the map library cannot be asked what lies under the mouse in it, and it is emptied when the switch is off
  /* ---------- which models stand, and in which order they come ----------
     With ten landmarks every model near the middle of the map could come at once. With 150, some 55 of them inside the walls of Nicosia, the rule is:
     - the nearest first: at most MOST at once (90, on a phone 30, fewer with each step of 3d/speed.js), within REACH of the middle of the map. The reach shrinks as the map comes closer,
       because less of the land is in the picture then: 7 km up to zoom 14, half of it with each zoom, never under 2.5 km;
     - a small one (under 25 m wide and under 20 m high) only from zoom 15: from farther away it is a few pixels, and Mapbox's plain building does as well;
     - a few at a time (FEW), the next handful when the last one stands and the map has drawn it, so that the picture does not jerk. A large one comes before a small one up to twice as far away;
     - what is far away goes. A model that stands stays a little longer (STAY times the reach), so that it does not come and go at the edge;
     - until a model stands, and when it is not loaded, Mapbox's plain building stays in its place: only under a model that stands is it taken out. */
  const FROM = 13.2, CLOSE = 15, REACH = 7000, LEAST = 2500, STAY = 1.3, MOST = SMALL ? 30 : 90, FEW = SMALL ? 2 : 4, PAUSE = 150, PATIENCE = 20000, SETTLE = 4000;
  const here = file => new URL('3d/' + file, location.href.split('#')[0]).href;
  let asked = null, placed = '', sent = [], sentAt = 0, timer = 0, under = '', fresh = false, drawing = false, soon = 0;
  const wide = m => {                                // the longer side of the box round its outline, laid along its longest wall, in metres
    const r = m.hide[0], k = Math.cos(m.lat * Math.PI / 180); let long = 0, ux = 1, uy = 0;
    r.forEach((p, i) => { const q = r[(i + 1) % r.length], x = (q[0] - p[0]) * k, y = q[1] - p[1], d = Math.hypot(x, y); if (d > long) { long = d; ux = x / d; uy = y / d; } });
    const a = r.map(p => p[0] * k * ux + p[1] * uy), b = r.map(p => p[1] * ux - p[0] * k * uy);
    return Math.max(Math.max(...a) - Math.min(...a), Math.max(...b) - Math.min(...b)) / METRE;
  };
  const load = () => asked ??= get('3d/models.json').then(d => {
    L.items = [...d.models, ...d.walls].map(m => ({...m, en: m.name, name: named({en: m.name, el: m.el, tr: m.tr}), lon: m.at[0], lat: m.at[1]}));      // the name in the page's language; `en` keeps the English one
    for (const m of L.items) if (m.hide) m.small = wide(m) < 25 && m.high < 20;
    L.lost = false; fill(); place(); rows(); document.dispatchEvent(new Event('layers-refreshed'));
  }).catch(() => { asked = null; L.lost = !L.items; L.note = L.lost ? undefined : L.note; rows(); });
  const far = m => { const c = map.getCenter(); return Math.hypot((m.lon - c.lng) * Math.cos(c.lat * Math.PI / 180), m.lat - c.lat) / METRE; };
  L.most = () => L.on ? Math.round(MOST * [1, 5 / 6, 2 / 3, 1 / 2, 1 / 3, 0][SPEED.level]) : 0;      // 90, 75, 60, 45, 30 and none; on a phone 30, 25, 20, 15, 10 and none
  const standing = () => new Set((map.getSource('models')?.getModels?.() || []).map(m => m.id).filter(id => !id.includes('+')));       // the models that are really there, as the map library says; a piece of one (below) is not counted
  L.standing = () => [...standing()];
  /* The models that should stand now, in the order in which they come. */
  const wanted = L.wanted = () => {
    const z = map.getZoom(), most = L.most(); if (!L.items || !most || z < FROM) return [];
    const reach = Math.min(REACH, Math.max(LEAST, REACH * 2 ** (14 - z))), there = standing();
    return L.items.filter(m => m.hide && !m.failed && (z >= CLOSE || !m.small)).map(m => [far(m), m]).filter(([d, m]) => d < reach * (there.has(m.id) ? STAY : 1))
      .sort((a, b) => a[0] - b[0]).slice(0, most).sort((a, b) => a[0] * (a[1].small ? 2 : 1) - b[0] * (b[1].small ? 2 : 1)).map(([, m]) => m);
  };

  /* by night the windows are lit and the stone stands in floodlight. That is decoration, like the windows of the houses */
  const NIGHT = {day: [0, 0], dawn: [.45, .05], dusk: [.9, .14], night: [1, .3]};
  const lightOf = flood => ['match', ['get', 'what'], ['curtain', 'ruin', 'tower'], flood, 0];       // the town walls stay as they were
  const later = () => { clearTimeout(timer); timer = setTimeout(() => place(false), PAUSE); };
  /* Hands a list of models to the map, in the light of this hour. `placed` and `lit` remember what was handed over, and in which light */
  let lit = '';
  const hand = (source, list) => {
    const [glow, flood] = NIGHT[preset()];
    placed = list.map(m => m.id).sort() + preset(); lit = preset();
    if (map.getLayer('models-wall')) map.setPaintProperty('models-wall', 'fill-extrusion-emissive-strength', lightOf(flood));       // the walls of a castle stand in the same light as its rooms
    // A castle on a rock is several files, because one stiff model cannot follow the ground: its own file stands at `stand` (or at `at`, where its pin is), and each of
    // its `pieces` at a place of its own, on the ground that the map has there. A piece comes and goes with its landmark; its key has a + in it, which no id has
    const file = (id, at) => ({uri: here(`models/${id}.glb`), position: at, orientation: [0, 0, 0],
      materialOverrides: {window: {'model-color': '#ffcf87', 'model-color-mix-intensity': glow ? 1 : 0, 'model-emissive-strength': glow}, body: {'model-emissive-strength': flood}}});
    source.setModels(Object.fromEntries(list.flatMap(m => [[m.id, file(m.id, m.stand || m.at)], ...(m.pieces || []).map(p => [m.id + '+' + p.id, file(p.id, p.at)])])));
  };
  const place = (look = true) => {                   // one step: what is far away goes, and the next handful is asked for. `look`: also look for Mapbox's buildings under the models
    const source = ready && map.getSource('models'); if (!source || !L.items) return;
    const want = wanted(), there = standing(), now = performance.now(), coming = sent.filter(m => !there.has(m.id) && !m.failed);
    if (coming.some(m => want.includes(m))) {       // don't restart a wanted download, but never wait for a town we have left
      if (now - sentAt < PATIENCE) { later(); return settle(want, there, look); }
      for (const m of coming) if (want.includes(m)) m.failed = true;       // the switch retries timed-out models
      return place(look);
    }
    // The handful stands, but the map has not drawn it yet, and the first picture of a model is the expensive one: it goes to the graphics chip then. Without this wait
    // several handfuls pile up between two pictures on a slow computer, and the picture after them takes as long as all of them together
    if (fresh) { fresh = false; drawing = true; map.once('render', () => { drawing = false; later(); }); map.triggerRepaint(); }
    if (drawing && want.length) {
      if (sent.length && lit !== preset()) hand(source, sent);       // the light has changed meanwhile: the same models in the new light, at once. Nothing new goes to the graphics chip for that
      return settle(want, there, look);
    }
    const list = [...want.filter(m => there.has(m.id)), ...want.filter(m => !there.has(m.id)).slice(0, FEW)], key = list.map(m => m.id).sort() + preset();
    if (key !== placed) { sent = list; sentAt = now; fresh = list.some(m => !there.has(m.id)); hand(source, list); }
    if (list.some(m => !there.has(m.id))) later();
    settle(want, standing(), look);
  };

  /* Mapbox's buildings under a model: their numbers are found once, when their tile is there. They stay out while the model stands, and are back when it is not there */
  const inside = (x, y, ring) => { let is = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [a, b] = ring[i], [c, d] = ring[j]; if (b > y !== d > y && x < (c - a) * (y - b) / (d - b) + a) is = !is; } return is; };
  const settle = (want, there, look) => {
    // Usually this is done when the map rests or a move ends (`look`). But while handfuls of models keep coming the map does not rest, and the list of models may arrive after
    // the move has ended, when the new tiles are not there yet: in a town with 25 models one stood inside its plain building until the last one had come. So a model that
    // stands and was never looked under is looked under as soon as the tiles are there: once for each, which is once for a handful at most
    const near = want.filter(m => !m.under && far(m) < 1500), todo = look || near.some(m => there.has(m.id) && !m.looked) ? near : [];
    if (todo.length && map.getZoom() >= 14 && map.isSourceLoaded('streets')) {
      for (const m of todo) m.looked = true;
      for (const f of map.querySourceFeatures('streets', {sourceLayer: 'building', filter: BUILT})) {
        const all = (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates).flatMap(p => p[0]), xs = all.map(p => p[0]), ys = all.map(p => p[1]);
        const x = (Math.min(...xs) + Math.max(...xs)) / 2, y = (Math.min(...ys) + Math.max(...ys)) / 2;
        for (const m of todo) if (Math.abs(x - m.lon) < .003 && Math.abs(y - m.lat) < .003 && m.hide.some(r => inside(x, y, r))) (m.under ||= new Set()).add(f.id);
      }
    }
    leave(there);
  };
  const leave = (there = standing(), due = false) => {       // without the layer, or without the model, the plain buildings are there
    const on = L.on && SPEED.level < 5, up = on ? (L.items || []).map((m, i) => [m, i]).filter(([m]) => there.has(m.id)) : [], gone = [...new Set(up.flatMap(([m]) => [...m.under || []]))].sort((a, b) => a - b);
    const filter = gone.length ? ['all', BUILT, ['!', ['in', ['id'], ['literal', gone]]]] : BUILT, cut = on ? 'visible' : 'none', key = up.map(([, i]) => i).join();
    if (map.getLayer('models-clip')) {
      if (map.getLayoutProperty('models-clip', 'visibility') !== cut) map.setLayoutProperty('models-clip', 'visibility', cut);
      if (key !== under) { under = key; map.setFilter('models-clip', ['in', ['get', 'i'], ['literal', up.map(([, i]) => i)]]); }       // what the basemap draws is cut out only where a model stands
    }
    if (JSON.stringify(filter) === JSON.stringify(HOUSES.filter || BUILT)) return;
    // Each change builds the houses of the whole view again (cyprus-3d.html, HOUSES), and the page stands for a moment when they arrive. While handfuls of models come,
    // one change for each would be fifteen in a few seconds. So while more models are on their way the houses change every SETTLE at most, and a model stands inside its
    // plain building for that long at most. When the last one stands, and when the layer goes, they change at once
    if (!due && on && wanted().some(m => !there.has(m.id))) { soon ||= setTimeout(() => { soon = 0; leave(standing(), true); }, SETTLE); return; }
    clearTimeout(soon); soon = 0; HOUSES.filter = filter; HOUSES.made = '';
    map.getLayer('blocks') && map.setFilter('blocks', filter); housesSoon();
  };

  /* the walls follow the ground, which one rigid model could not */
  const shape = (rings, i, more) => feature('Polygon', rings, {i, ...more});
  const fill = () => {
    if (!L.items || !map.getSource('models-wall')) return;
    map.getSource('models-wall').setData(collection(L.items.flatMap((w, i) => (w.parts || w.walls || []).map(p => shape(p.rings, i, {what: p.what, high: p.high})))));       // `walls`: the walls of a castle, which follow the ground as the town walls do
    map.getSource('models-hit').setData(collection(L.items.flatMap((m, i) => {
      if (!m.hide) return [];
      const hits = [shape([m.hide[0]], i, {high: m.high * .7})];
      if (m.pillar) hits.push(shape([m.pillar], i, {high: 1.85}));
      return hits;
    })));
    map.getSource('models-names').setData(collection(L.items.map((m, i) => feature('Point', m.at, {i, name: m.name, up: m.parts ? 30 : m.high + 6}))));
  };
  EXTRAS.push((add, css) => {
    for (const id of ['models-wall', 'models-hit', 'models-names']) map.getSource(id) || map.addSource(id, {type: 'geojson', data: collection([])});
    map.getSource('models') || map.addSource('models', {type: 'model', models: {}});
    const terrain = {'fill-extrusion-height-alignment': 'terrain', 'fill-extrusion-base-alignment': 'terrain'};
    add({id: 'models-wall', slot: 'middle', type: 'fill-extrusion', source: 'models-wall', minzoom: FROM, paint: {...terrain, 'fill-extrusion-height': ['get', 'high'], 'fill-extrusion-color': ['match', ['get', 'what'], 'bank', '#b9ad82', 'slope', '#c9ab78', 'ruin', '#c2a97c', 'tower', '#ccb083', '#d6b985'],
      'fill-extrusion-emissive-strength': lightOf(NIGHT[preset()]?.[1] || 0), 'fill-extrusion-ambient-occlusion-intensity': .4, 'fill-extrusion-cast-shadows': true, 'fill-extrusion-vertical-gradient': true}});
    add({id: 'models', slot: 'middle', type: 'model', source: 'models', minzoom: FROM, paint: {'model-cast-shadows': true, 'model-receive-shadows': true, 'model-opacity': 1}});
    add({id: 'models-hit', slot: 'middle', type: 'fill-extrusion', source: 'models-hit', minzoom: FROM, paint: {'fill-extrusion-height': ['get', 'high'], 'fill-extrusion-opacity': 0}});           // unseen: what a click finds
    // The basemap draws something of its own where a building stands, even with its buildings switched off: a low block, and a model for some well-known ones. It showed in the
    // yard of Larnaca Castle and around the church of Kiti, dark at night. This takes it out inside the outline of each model, and Mapbox's trees with it. Our own layers stay.
    add({id: 'models-clip', type: 'clip', source: 'models-hit', minzoom: FROM, filter: ['in', ['get', 'i'], ['literal', []]], layout: {'clip-layer-types': ['model'], 'clip-layer-scope': ['basemap']}});
    add({id: 'models-names', type: 'symbol', source: 'models-names', minzoom: 11.6, layout: {'text-field': ['get', 'name'], 'text-font': ['DIN Pro Medium', 'Arial Unicode MS Regular'], 'text-size': ['interpolate', ['linear'], ['zoom'], 12, 11, 17, 14], 'text-max-width': 9, 'text-anchor': 'bottom'},
      paint: {'symbol-z-offset': ['get', 'up'], 'text-color': L.colour, 'text-halo-color': css('--bg'), 'text-halo-width': 1.4, 'text-emissive-strength': 1, 'text-occlusion-opacity': .3}});
    placed = ''; under = ''; sent = []; fresh = drawing = false; HOUSES.filter = null; fill();       // after a change of look the map has forgotten everything, the models too
    if (!wired) {
      wired = true; for (const type of ['idle', 'moveend']) map.on(type, () => { if (map.getZoom() > 10.5) load(); place(); });
      map.on('error', e => { const id = /^Could not load model (\S+) from/.exec(e.error?.message || '')?.[1], m = id && sent.find(m => m.id === id); if (m) { m.failed = true; later(); } });       // a file that is not there: the others need not wait for it
    }
    place();
  });
  let wired = false;
  // the last thing the page gives up when the map is too slow (3d/speed.js): the models go, Mapbox's plain buildings come back in their place, the names and the cards stay
  document.addEventListener('speed-changed', () => { if (!L.lost) L.note = txt(SPEED.level < 5 ? 'models.note' : 'models.left'); rows(); if (ready) { place(); leave(); } });
  const glowBefore = glow; glow = () => { glowBefore(); place(); };       // the page calls glow() whenever the light changes
  L.start = () => { for (const m of L.items || []) m.failed = false; load(); setTimeout(place); };       // switched on again: a file that did not come is asked for once more
  $('.layers').addEventListener('click', () => setTimeout(() => { if (ready) { place(); leave(); } }));

  // `kind`, `known` and `guessed` are our own English words in 3d/models.json, one set for each of 139 models: they are not translated yet
  CARDS.models = m => card(m.name, LANG === 'en' ? m.kind : txt('kind.model') + ' · ' + txt('text.english') + ': ' + m.kind, [...others(m, m.name), [txt('fact.known'), m.known], [txt('fact.estimated'), m.guessed],
    [txt('fact.photos'), m.photos && (m.by ? txt('models.by', {photos: m.photos, by: m.by}) : m.photos)], [txt('fact.outline'), txt('credit.osm.plain') + ', ODbL']],
    txt(m.photos ? 'models.photos' : 'models.simple') + ' ' + txt(m.parts ? 'models.openings' : 'models.decoration'));
  FINDS.models = {kind: txt('kind.model'), zoom: m => m.parts ? 14.6 : 16.9, pitch: 60, names: m => [m.name, m.en, m.el, m.tr]};
  $('#q')?.addEventListener('focus', load);
  rows();
});
