/* Landmarks as 3D models of our own, and the city walls of Nicosia and Famagusta. Blender builds the models from their outlines in OpenStreetMap:
   tools/landmarks/build.py makes 3d/models/*.glb and 3d/models.json, and says for each what is measured and what is estimated.
   A model is loaded only when the map comes near it. Mapbox's own building in the same place is left out, so nothing is drawn twice. */
{
  const L = LAYERS.models = {name: 'Landmarks in 3D', on: true, ids: ['models-wall', 'models-hit', 'models-names'], colour: '#e7c184', note: 'our own models, simplified'};
  // the layer `models` itself is not among the ids: the map library cannot be asked what lies under the mouse in it, and it is emptied when the switch is off
  const FROM = 13.2, REACH = 7000, here = file => new URL('3d/' + file, location.href.split('#')[0]).href;
  let asked = null, placed = '', gone = new Set();
  const load = () => asked ??= get('3d/models.json').then(d => {
    L.items = [...d.models, ...d.walls].map(m => ({...m, lon: m.at[0], lat: m.at[1]})); L.lost = false;
    fill(); place(); rows(); document.dispatchEvent(new Event('layers-refreshed'));
  }).catch(() => { asked = null; L.lost = !L.items; L.note = L.lost ? undefined : L.note; rows(); });
  const far = m => { const c = map.getCenter(); return Math.hypot((m.lon - c.lng) * Math.cos(c.lat * Math.PI / 180), m.lat - c.lat) / METRE; };

  /* by night the windows are lit and the stone stands in floodlight. That is decoration, like the windows of the houses */
  const NIGHT = {day: [0, 0], dawn: [.45, .05], dusk: [.9, .14], night: [1, .3]};
  const place = () => {                              // the models near the middle of the map, dressed for the hour
    const source = ready && map.getSource('models'); if (!source || !L.items) return;
    const near = L.on && SPEED.level < 5 && map.getZoom() >= FROM ? L.items.filter(m => m.hide && far(m) < REACH) : [], key = near.map(m => m.id) + preset();
    if (key !== placed) {
      const [lit, flood] = NIGHT[preset()];
      placed = key;
      source.setModels(Object.fromEntries(near.map(m => [m.id, {uri: here(`models/${m.id}.glb`), position: m.at, orientation: [0, 0, 0],
        materialOverrides: {window: {'model-color': '#ffcf87', 'model-color-mix-intensity': lit ? 1 : 0, 'model-emissive-strength': lit}, body: {'model-emissive-strength': flood}}}])));
    }
    clear(near);
  };

  /* Mapbox's buildings under a model: their numbers are found once, when their tile is there, and stay out from then on */
  const inside = (x, y, ring) => { let is = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [a, b] = ring[i], [c, d] = ring[j]; if (b > y !== d > y && x < (c - a) * (y - b) / (d - b) + a) is = !is; } return is; };
  const leave = () => {                           // without the layer, the plain buildings come back
    const filter = L.on && SPEED.level < 5 && gone.size ? ['all', BUILT, ['!', ['in', ['id'], ['literal', [...gone]]]]] : BUILT;
    const cut = L.on && SPEED.level < 5 ? 'visible' : 'none';
    if (map.getLayer('models-clip') && map.getLayoutProperty('models-clip', 'visibility') !== cut) map.setLayoutProperty('models-clip', 'visibility', cut);
    if (JSON.stringify(filter) === JSON.stringify(HOUSES.filter || BUILT)) return;
    HOUSES.filter = filter; HOUSES.made = '';
    map.getLayer('blocks') && map.setFilter('blocks', filter); housesSoon();
  };
  const clear = (near) => {
    const wanted = near.filter(m => !m.clear && far(m) < 1500);
    if (wanted.length && map.getZoom() >= 14 && map.isSourceLoaded('streets')) {
      for (const f of map.querySourceFeatures('streets', {sourceLayer: 'building', filter: BUILT})) {
        const all = (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates).flatMap(p => p[0]), xs = all.map(p => p[0]), ys = all.map(p => p[1]);
        const x = (Math.min(...xs) + Math.max(...xs)) / 2, y = (Math.min(...ys) + Math.max(...ys)) / 2;
        for (const m of wanted) if (Math.abs(x - m.lon) < .003 && Math.abs(y - m.lat) < .003 && m.hide.some(r => inside(x, y, r))) { gone.add(f.id); m.clear = true; }
      }
    }
    leave();
  };

  /* the walls follow the ground, which one rigid model could not */
  const shape = (rings, i, more) => feature('Polygon', rings, {i, ...more});
  const fill = () => {
    if (!L.items || !map.getSource('models-wall')) return;
    map.getSource('models-wall').setData(collection(L.items.flatMap((w, i) => (w.parts || []).map(p => shape(p.rings, i, {what: p.what, high: p.high})))));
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
    add({id: 'models-wall', slot: 'middle', type: 'fill-extrusion', source: 'models-wall', minzoom: FROM, paint: {...terrain, 'fill-extrusion-height': ['get', 'high'], 'fill-extrusion-color': ['match', ['get', 'what'], 'bank', '#b9ad82', 'slope', '#c9ab78', '#d6b985'],
      'fill-extrusion-ambient-occlusion-intensity': .4, 'fill-extrusion-cast-shadows': true, 'fill-extrusion-vertical-gradient': true}});
    add({id: 'models', slot: 'middle', type: 'model', source: 'models', minzoom: FROM, paint: {'model-cast-shadows': true, 'model-receive-shadows': true, 'model-opacity': 1}});
    add({id: 'models-hit', slot: 'middle', type: 'fill-extrusion', source: 'models-hit', minzoom: FROM, paint: {'fill-extrusion-height': ['get', 'high'], 'fill-extrusion-opacity': 0}});           // unseen: what a click finds
    // The basemap draws something of its own where a building stands, even with its buildings switched off: a low block, and a model for some well-known ones. It showed in the
    // yard of Larnaca Castle and around the church of Kiti, dark at night. This takes it out inside the outline of each model, and Mapbox's trees with it. Our own layers stay.
    add({id: 'models-clip', type: 'clip', source: 'models-hit', minzoom: FROM, layout: {'clip-layer-types': ['model'], 'clip-layer-scope': ['basemap']}});
    add({id: 'models-names', type: 'symbol', source: 'models-names', minzoom: 11.6, layout: {'text-field': ['get', 'name'], 'text-font': ['DIN Pro Medium', 'Arial Unicode MS Regular'], 'text-size': ['interpolate', ['linear'], ['zoom'], 12, 11, 17, 14], 'text-max-width': 9, 'text-anchor': 'bottom'},
      paint: {'symbol-z-offset': ['get', 'up'], 'text-color': L.colour, 'text-halo-color': css('--bg'), 'text-halo-width': 1.4, 'text-emissive-strength': 1, 'text-occlusion-opacity': .3}});
    placed = ''; HOUSES.filter = null; fill();
    if (!wired) { wired = true; for (const type of ['idle', 'moveend']) map.on(type, () => { if (map.getZoom() > 10.5) load(); place(); }); }
    place();
  });
  let wired = false;
  // the last thing the page gives up when the map is too slow (3d/speed.js): the models go, Mapbox's plain buildings come back in their place, the names and the cards stay
  document.addEventListener('speed-changed', () => { if (!L.lost) L.note = SPEED.level < 5 ? 'our own models, simplified' : 'left out, to keep the map smooth'; rows(); if (ready) { place(); leave(); } });
  const glowBefore = glow; glow = () => { glowBefore(); place(); };       // the page calls glow() whenever the light changes
  L.start = () => { load(); setTimeout(place); };                         // switched on again
  $('.layers').addEventListener('click', () => setTimeout(() => { if (ready) { place(); leave(); } }));

  CARDS.models = m => card(m.name, m.kind, [['Greek', m.el], ['Turkish', m.tr], ['Known', m.known], ['Estimated', m.guessed], ['Photos', m.photos && m.photos + (m.by ? ' by ' + m.by : '')], ['Outline', 'OpenStreetMap contributors, ODbL']],
    (m.photos ? 'Our own model, made from photos. ' : 'Our own model, simplified. ') + (m.parts ? 'The openings are where streets pass.' : 'Lit windows and floodlight at night are decoration.'));
  FINDS.models = {kind: 'Landmark in 3D', zoom: m => m.parts ? 14.6 : 16.9, pitch: 60, names: m => [m.name, m.el, m.tr]};
  $('#q')?.addEventListener('focus', load);
  rows();
}
