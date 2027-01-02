/* Buses, ships and aircraft as 3D models close up, and a ride along with one of them. The models come from Blender (tools/vehicles/build.py) and are examples of
   their kind: the data does not say which vehicle it really is. The camera follows a bus where its GPS or its timetable puts it, and a ship on the course and at the speed it last
   reported. An aircraft can be followed only while its position is fresh.
   LAYERS.buses.where(bus, time) and .next(bus, time) say where a bus is, by its GPS or by its timetable.
   For another feature (3d/tv.js) the same rides without a hand on the page: RIDE.bus(b), .ship(v) and .plane(f) start one, as the buttons in the cards do, and RIDE.can has
   what those buttons ask first. RIDE.view(name) chooses behind, front or above. RIDE.who() says what is ridden with now: {item, view, words: [title, more]}, or null.
   RIDE.stop() lets go. */
const RIDE = {};
worded(() => {
  const here = file => new URL('3d/' + file, location.href.split('#')[0]).href, bus = LAYERS.buses, ship = LAYERS.ships, plane = LAYERS.aircraft;
  const NEAR = 14.8, MOST = 24, KNOT = .514444;
  const at3 = (lon, lat, metres) => mapboxgl.MercatorCoordinate.fromLngLat([lon, lat], metres), ground = (lon, lat) => map.queryTerrainElevation([lon, lat]) ?? 0;
  const away = v => { const c = map.getCenter(); return Math.hypot((v.lon - c.lng) * Math.cos(c.lat * Math.PI / 180), v.lat - c.lat) / METRE; };

  /* ---------- models ---------- */
  const SMALL = /^(C1[2-9]\d|C2[0-4]\d|P28|PA\d|DA[24]\d|DR\d|SR2\d|BE[2-5]\d|M20|TB\d|AS2|AT5|AT8)/;
  const shipKind = v => { const t = typeof v.type === 'number' ? v.type : {cargo: 70, tanker: 80, passenger: 60, sail: 36, yacht: 36, pleasure: 37}[Object.keys({cargo: 1, tanker: 1, passenger: 1, sail: 1, yacht: 1, pleasure: 1}).find(k => String(v.type || '').toLowerCase().includes(k))] ?? 0;
    return t === 36 ? 'ship-sail' : t >= 70 && t < 80 ? 'ship-cargo' : t >= 80 && t < 90 ? 'ship-tanker' : t >= 60 && t < 70 && (v.length || 0) > 40 ? 'ship-passenger' : (v.length || 0) > 75 ? 'ship-cargo' : 'ship-small'; };
  const SIZE = {'ship-cargo': [16, 100], 'ship-tanker': [17, 100], 'ship-passenger': [16, 100], 'ship-small': [5.6, 20], 'ship-sail': [3.8, 12]};          // how wide and long the model is
  const shipScale = v => { const [w, l] = SIZE[shipKind(v)], long = v.length > 5 ? v.length : l === 100 ? 90 : l, wide = v.beam > 1.5 ? v.beam : long / (l / w); return [wide / w, long / l, (wide / w + long / l) / 2]; };
  const course = v => v.heading ?? v.cog ?? 0;
  const lamps = () => preset() === 'night' || preset() === 'dusk' ? {glass: {'model-color': '#ffd890', 'model-color-mix-intensity': .85, 'model-emissive-strength': .75}, paint: {'model-emissive-strength': .12}} : {};
  const dressed = (uri, lon, lat, way, colour) => { const night = lamps(); return {uri: here(`models/${uri}.glb`), position: [lon, lat], orientation: [0, 0, way], materialOverrides: {...night, ...(colour ? {paint: {...night.paint, 'model-color': colour, 'model-color-mix-intensity': 1}} : {})}}; };

  let ride = null, cost = 40, timer = null;
  // is this what we ride with? The page makes a new object for the same bus every second, and for the same ship with all new data
  const ridden = v => { const r = ride?.item; return !!r && (v === r || (r.gps || v.gps ? v.id === r.id : r.bus ? v.op === r.op && v.t === r.t && v.start === r.start : r.mmsi ? v.mmsi === r.mmsi : !!r.hex && v.hex === r.hex)); };
  const shownBuses = () => bus.on && map.getZoom() >= NEAR ? (bus.items || []).filter(b => b.bus && !ridden(b) && away(b) < 2500).sort((a, b) => away(a) - away(b)).slice(0, MOST) : [];
  const traffic = () => {                              // the nearest buses, between the seconds as well
    const source = map.getSource('buses-3d'); if (!source || !ready) return;
    const now = bus.now();
    source.setModels(Object.fromEntries(shownBuses().map((b, n) => { const [lon, lat, way] = bus.where(b, now) || [b.lon, b.lat, b.way]; return ['bus' + n, dressed('bus', lon, lat, way, b.pale ? '#aab1ba' : b.op.colour)]; })));
  };
  const busy = () => ready && bus.on && map.getZoom() >= NEAR && !document.hidden && !calm;
  const beat = () => {                            // often enough to look alive, but never more than a quarter of the computer's time
    timer = null; if (!busy() || ride) return;
    const t = performance.now(); traffic(); map.once('render', () => { cost = cost * .8 + Math.min(400, performance.now() - t) * .2; });
    timer = setTimeout(beat, Math.min(1000, Math.max(100, cost * 4)));
  };
  const wake = () => { if (!timer && busy() && !ride) beat(); else if (ready && !busy() && !ride && map.getSource('buses-3d')?.getModels?.().length !== shownBuses().length) traffic(); };
  const fleet = () => {
    map.getSource('ships-3d')?.setData(collection((ship.items || []).flatMap((v, i) => ridden(v) || !v.length && !(v.sog > .5) ? [] : [feature('Point', [v.lon, v.lat], {i, kind: shipKind(v), scale: shipScale(v), turn: [0, 0, course(v)]})])));
  };
  const flights = () => {
    map.getSource('aircraft-3d')?.setData(collection((plane.items || []).flatMap((f, i) => ridden(f) ? [] : [feature('Point', [f.lon, f.lat], {i, kind: SMALL.test(f.type || '') ? 'light-plane' : 'airliner', turn: [0, 0, f.trk ?? 0], lift: [0, 0, f.gnd ? 0 : Math.max(0, num(f.alt) ?? 0) * .3048]})])));
  };
  document.addEventListener('layers-refreshed', () => { if (ready) { fleet(); flights(); wake(); } });

  EXTRAS.push(add => {
    fetched = false; fetch3d();
    for (const id of ['ships-3d', 'aircraft-3d']) map.getSource(id) || map.addSource(id, {type: 'geojson', data: collection([])});
    for (const id of ['buses-3d', 'ride-3d']) map.getSource(id) || map.addSource(id, {type: 'model', models: {}});
    const three = k => ['array', 'number', 3, ['get', k]], shade = {'model-cast-shadows': true, 'model-receive-shadows': true}, bigger = (...stops) => ['interpolate', ['linear'], ['zoom'], ...stops.map((s, i) => i % 2 ? ['literal', [s, s, s]] : s)];
    add({id: 'buses-3d', slot: 'middle', type: 'model', source: 'buses-3d', minzoom: NEAR, paint: {...shade, 'model-scale': bigger(14.8, 3, 16.4, 1.35, 17.5, 1.1)}});
    add({id: 'ships-3d', slot: 'middle', type: 'model', source: 'ships-3d', minzoom: 13, layout: {'model-id': ['get', 'kind']}, paint: {...shade, 'model-scale': three('scale'), 'model-rotation': three('turn')}});
    add({id: 'aircraft-3d', slot: 'middle', type: 'model', source: 'aircraft-3d', minzoom: 11.5, layout: {'model-id': ['get', 'kind']}, paint: {...shade, 'model-elevation-reference': 'sea', 'model-scale': bigger(11.5, 14, 14, 3.2, 16.5, 1), 'model-rotation': three('turn'), 'model-translation': three('lift')}});
    add({id: 'ride-3d', slot: 'middle', type: 'model', source: 'ride-3d', paint: shade});
    // the plain shapes stay, unseen, because a click finds them
    for (const id of ['buses-box', 'ships-hull']) map.getLayer(id) && map.setPaintProperty(id, 'fill-extrusion-opacity', 0);
    map.getLayer('aircraft') && map.setPaintProperty('aircraft', 'icon-opacity', ['interpolate', ['linear'], ['zoom'], 12, 1, 13, 0]);
    fleet(); flights(); if (!wired) { wired = true; for (const t of ['moveend', 'idle']) map.on(t, wake); map.on('zoom', fetch3d); for (const t of ['mousedown', 'touchstart', 'wheel']) map.on(t, () => ride && stop()); }
    if (ride) dress(); wake();
  });
  let wired = false, fetched = false;
  // the first view is the whole island, where no ship and no aircraft is a model yet: their seven files wait until the map comes nearer
  const fetch3d = () => { if (fetched || !ready || map.getZoom() < 10.5) return; fetched = true; for (const k of ['airliner', 'light-plane', ...Object.keys(SIZE)]) map.addModel(k, here(`models/${k}.glb`)); };
  ship.ids.push('ships-3d'); plane.ids.push('aircraft-3d');              // `buses-3d` is no such layer: the map library cannot be asked what lies under the mouse in it, so it is emptied instead
  $('.layers').addEventListener('click', () => setTimeout(() => { if (ready && !ride) traffic(); wake(); }));
  const glowBefore = glow; glow = () => { glowBefore(); if (ready && !ride) traffic(); if (ride) dress(); };

  /* ---------- the ride ---------- */
  const VIEWS = {behind: txt('ride.view.behind'), front: txt('ride.view.front'), above: txt('ride.view.above')}, viewed = k => txt('ride.view', {view: VIEWS[k]});
  const box = el('section', {id: 'ride', className: 'panel', hidden: true}), line = el('p'), more = el('p', {className: 'more'});
  const look3 = el('button', {textContent: viewed('behind'), onclick: () => turn()}), end = el('button', {textContent: txt('places.stop'), onclick: () => stop()});
  box.setAttribute('aria-label', txt('ride.label')); box.append(el('div', {}, line, more), look3, end); $('#dock').prepend(box);
  document.head.append(el('style', {textContent: `#ride{position:static;display:flex;align-items:center;gap:8px;max-width:calc(100vw - 24px);padding:6px 6px 6px 14px;pointer-events:auto}#ride p{margin:0;font-weight:500;overflow-wrap:anywhere}#ride .more{font-weight:400;font-size:12.5px;color:var(--dim)}
#ride button,#card .ride{min-height:40px;padding:0 14px;border:0;border-radius:9px;background:var(--panel-2);white-space:nowrap}#ride button:last-child,#card .ride{background:var(--accent);color:#14100a;font-weight:600}#card .ride{margin-top:12px}body.riding #places,body.riding #credit{display:none}`}));
  const turn = () => { const k = Object.keys(VIEWS); ride.view = k[(k.indexOf(ride.view) + 1) % k.length]; look3.textContent = viewed(ride.view); };
  const dress = () => { const p = ride.now; if (p) map.getSource('ride-3d')?.setModels({one: dressed(ride.model, p.lon, p.lat, p.way, ride.colour)}); };

  const follow = (r) => {
    stopTour(); stop();
    ride = {view: 'behind', way: null, last: 0, told: 0, others: 0, houses: 0, ...r}; look3.textContent = 'View: Behind';
    map.setPaintProperty('ride-3d', 'model-scale', ride.scale || [1.1, 1.1, 1.1]); map.setMaxZoom(24);
    document.body.classList.add('riding'); box.hidden = false; if (innerWidth <= 720) $('#card').hidden = true;
    fleet(); flights(); step(performance.now());
  };
  const stop = (why) => {
    if (!ride) return;
    cancelAnimationFrame(ride.frame); clearTimeout(ride.frame); const r = ride; ride = null;
    document.body.classList.remove('riding'); box.hidden = !why; map.getSource('ride-3d')?.setModels({}); map.setMaxZoom(22);
    if (why) { line.textContent = why; more.textContent = ''; look3.hidden = true; setTimeout(() => { if (!ride) box.hidden = true; look3.hidden = false; }, 6000); }
    if (map.getPitch() > 74 || map.getZoom() > 19.5) { const p = r.now; map.easeTo({...(p ? {center: [p.lon, p.lat]} : {}), zoom: Math.min(map.getZoom(), 17.6), pitch: 62, duration: calm ? 0 : 900, essential: true}); }
    fleet(); flights(); housesSoon(); wake();
  };
  const step = (t) => {
    if (!ride) return;
    const r = ride, p = r.at(r.clock()); if (!p) return stop(r.over);
    const dt = Math.min(.5, Math.max(0, (t - r.last) / 1000)); r.last = t;
    r.way = r.way == null || calm ? p.way : r.way + (((p.way - r.way) % 360 + 540) % 360 - 180) * (1 - Math.exp(-dt / r.ease));                   // turns like a vehicle, not like a clock
    r.now = {...p, way: r.way}; dress();
    const up = (p.high || 0) + (p.high ? 0 : ground(p.lon, p.lat)), a = r.way * Math.PI / 180, go = (ahead, h) => at3(...offset(p.lon, p.lat, Math.sin(a) * ahead, Math.cos(a) * ahead), up + h), c = map.getFreeCameraOptions(), s = r.size;
    const [back, high, pitch] = r.view === 'behind' ? [-s * 4.6, s * 1.75, 70] : r.view === 'front' ? [s * .53, r.eye, 80] : [-s * 5, s * 14, 20];
    c.position = go(back, high); c.setPitchBearing(pitch, r.way); map.setFreeCameraOptions(c);
    if (t - r.told > 500) {                       // twice a second is enough for words
      r.told = t; const [title, text] = r.words(p); if (line.textContent !== title) line.textContent = title; if (more.textContent !== text) more.textContent = text;
    }
    if (bus.on && t - r.others > 250) { r.others = t; traffic(); }                 // the other buses go on
    if (t - r.houses > 3500) { r.houses = t; housesInPieces(); }                    // the page builds houses when the map rests, and now it never rests. In pieces, between the pictures
    r.frame = calm ? setTimeout(() => step(performance.now()), 1000) : requestAnimationFrame(step);
  };
  addEventListener('keydown', e => { if (!ride || /INPUT|TEXTAREA/.test(e.target.tagName)) return; if (e.key === 'Escape') stop(); if (e.key === 'v') turn(); });

  /* ---------- who can be followed ---------- */
  const kmh = x => txt('unit.kmh', {n: Math.round(x)});
  const rideBus = b => {
    const pace = ms => { const p = bus.where(b, ms - 700), q = bus.where(b, ms + 700); return p && q ? Math.hypot((q[0] - p[0]) * Math.cos(p[1] * Math.PI / 180), q[1] - p[1]) / METRE / 1.4 * 3.6 : 0; };
    follow({item: b, model: 'bus', colour: b.op.colour, size: 12, eye: 2.7, ease: .55, clock: bus.now, over: txt(b.gps ? 'ride.over.gps' : 'ride.over.end'), at: ms => { const p = bus.where(b, ms); return p && {lon: p[0], lat: p[1], way: p[2]}; },
      words: () => { const ms = bus.now(), n = bus.next(b, ms); return [n?.to ? txt('bus.line.to', {line: n.line ?? '', to: n.to}) : txt('bus.line', {line: n?.line ?? ''}), `${kmh(pace(ms))}${n?.name ? ', ' + (n.at ? txt('ride.next.at', {name: n.name, at: n.at}) : txt('ride.next', {name: n.name})) : ''}. ${txt(b.gps ? 'ride.by.gps' : 'ride.by.timetable')}`]; }});
  };
  bus.ride = rideBus;                              // for 3d/journey.js: "Ride along" with the first bus of a journey
  const sail = (v, speed, way, high) => { const from = Date.now(); return ms => { const m = speed * KNOT * (ms - from) / 1000, a = way * Math.PI / 180, [lon, lat] = offset(v.lon, v.lat, Math.sin(a) * m, Math.cos(a) * m); return {lon, lat, way, high}; }; };
  const rideShip = v => { const [w, l] = SIZE[shipKind(v)], size = Math.max(14, v.length || l), name = (v.name || txt('ship.unnamed')).replaceAll('_', ' '), way = v.cog ?? course(v);
    follow({item: v, model: shipKind(v), size, eye: Math.max(4, size * .2), ease: 4, scale: shipScale(v), clock: Date.now, over: '', at: sail(v, v.sog, way),
      words: () => [name, `${txt('unit.knots', {n: nf(v.sog, 1)})}${v.destination ? ', ' + txt('ride.to', {to: v.destination}) : ''}. ${txt('ride.course', {ago: ago(Date.now() - (v.age ?? 0) * 60000)})}`]}); };
  const freshPlane = f => !f.gnd && f.spd > 60 && Date.now() - Date.parse(live?.generated) < 6e5;
  const ridePlane = f => follow({item: f, model: SMALL.test(f.type || '') ? 'light-plane' : 'airliner', size: 40, eye: 4, ease: 3, scale: [1, 1, 1], clock: Date.now, over: '', at: sail(f, f.spd, f.trk ?? 0, (num(f.alt) ?? 0) * .3048),
    words: () => [f.callsign || f.reg || f.hex, `${txt('unit.knots', {n: Math.round(f.spd)})}, ${txt('ride.high', {m: txt('unit.m', {n: nf(Math.round(f.alt * .3048))})})}. ${txt('ride.course', {ago: ago(Date.parse(live.generated))})}`]});
  const offer = (kind, can, go) => { const before = CARDS[kind]; CARDS[kind] = x => { before(x); if (x && can(x) && !$('#card').hidden) $('#card').append(el('button', {className: 'ride', textContent: txt(kind === 'aircraft' ? 'ride.fly' : 'ride.label'), onclick: () => go(x)})); }; };
  Object.assign(RIDE, {bus: rideBus, ship: rideShip, plane: ridePlane, can: {bus: b => !!b?.bus, ship: v => v?.sog > 1, plane: f => !!f && freshPlane(f)}, stop: () => stop(),
    view: k => { if (ride && VIEWS[k]) { ride.view = k; look3.textContent = viewed(k); } }, who: () => ride && {item: ride.item, view: ride.view, words: ride.words(ride.now)}});
  offer('buses', RIDE.can.bus, rideBus); offer('ships', RIDE.can.ship, rideShip); offer('aircraft', RIDE.can.plane, ridePlane);

  /* the button among the places: the nearest bus on the road, or a ship at night when no bus runs */
  const any = el('button', {textContent: txt('ride.label'), onclick: async () => {
    if (!bus.on) { bus.on = true; bus.start(); show(); rows(); }
    let list = []; const say = text => { line.textContent = text; more.textContent = ''; look3.hidden = true; box.hidden = false; };
    for (let i = 0; i < 40 && !list.length && !bus.lost; i++) { list = (bus.items || []).filter(b => b.bus && (b.gps ? b.speed > 1 : bus.where(b, bus.now() + 5 * 60000))); if (list.length) break; if (i > 6 && bus.items?.length && !bus.loading) break; say(txt('ride.looking')); await new Promise(r => setTimeout(r, 300)); }
    look3.hidden = false; box.hidden = true;
    const nearest = l => l.sort((a, b) => away(a) - away(b))[0], b = nearest(list), v = nearest((ship.items || []).filter(v => v.sog > 3));
    if (b) { rideBus(b); if (innerWidth > 720) busCardQuietly(b); } else if (v) rideShip(v); else { say(txt('ride.none')); setTimeout(() => { if (!ride) box.hidden = true; }, 6000); }
  }});
  const busCardQuietly = b => { CARDS.buses(b); $('#card .ride')?.remove(); };
  $('#places').insertBefore(any, $('#places').lastChild);
});
