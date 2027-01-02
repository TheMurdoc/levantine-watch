/* TV view (task M15): press T, or open the page with ?tv in its address, and the map shows the island by itself, shot after shot, for as long as it is left alone.
   The panels go. One quiet line at the bottom says what is in the picture, how old it is and where it comes from. Mapbox's mark and all credits stay.
   There is no camera here. A shot is either a ride along of 3d/ride.js (RIDE: a bus, a ship, an aircraft) or a place shown the way 3d/tours.js shows a stop
   (LAYERS.landmarks.shot: go there, then round it). This file only decides what comes next:
   - Shots of 14 to 24 seconds, chosen from what is there now: a bus on the road, a ship under way, an aircraft whose position is fresh, once round a landmark, a harbour,
     a village in the hills, a place where it rains, a coast towards which the sun sets now. The order is live, place, live, place, weather, place; whatever is
     missing (no bus at night, nothing live at all) gives its turn to a place.
   - Never the same one twice within 15 minutes.
   - North and south of the UN buffer zone alike: the shots on land are counted on each side, and the next place is taken from the side that has had fewer.
     Buses report only in the south, so a place in the north follows them. `line` in 3d/tv.json (OpenStreetMap, tools/tv.py) is the middle of the zone.
   - A flight to the next shot only if it is a place within 12 km of the middle of the map. Otherwise the picture fades to dark and comes back there.
   - In the dark the page waits for the tiles of the new shot, four seconds at most. If they are still on their way then, it takes another shot, and shows that one
     as far as it has come after its four seconds (and so every shot, until one is in time again: a slow computer is not a broken connection). If a tile fails it
     takes another shot too; if that fails as well, or the browser says that there is no connection, it goes back to the last good picture, stands still on it and
     says so in the line. It asks our own site now and then (one HEAD request, first after 10 seconds, then less and less often, at most every two minutes) and
     goes on when that answers.
   - T or Escape ends it, and so does any touch of the map. The arrow keys take the next or the last shot, Space holds the one that is on.
   - With reduced motion nothing flies, turns or rides: still pictures that fade. A bus, a ship or an aircraft is then shown where it is now.
   - While it runs the light is "Now" and the layer "Buses" is on; both are given back at the end. The screen is asked not to go to sleep.
   There is no "Record" button: Mapbox's Product Terms (section 1.7) allow video of its map only where the map appears incidentally in a film that promotes the
   application, and a film of this view is the map and nothing else. docs/cyprus-3d/tv-report.md has the words and the address.
   For a test or the console: TV.start(), TV.end(), TV.now() (what is on, and `shots`: how many there have been), TV.shots() (the last 200), TV.speed (60 runs an hour in a minute: every wait is that much
   shorter and the clock of the 15 minutes that much faster), TV.random (a function like Math.random). */
const TV = {on: false, speed: 1, random: Math.random};
{
  const bus = LAYERS.buses, L = LAYERS.landmarks, fleet = LAYERS.ships, air = LAYERS.aircraft;
  const AGAIN = 15 * 60000, NEAR = 12000, TILES = 4000, FADE = 600, BACK = 10000, SLOWEST = 120000, PAD = {top: 0, bottom: 0, left: 0, right: 0};
  const ISLAND = [31.9, 34.3, 34.8, 35.9];        // west, south, east, north: a ship or an aircraft outside is not "the island"
  const TIME = {bus: 20000, ship: 18000, plane: 14000, landmark: 24000, harbour: 20000, village: 18000, town: 16000, rain: 15000, sunset: 20000};      // how long a shot is
  const RATE = {landmark: 15, harbour: 5, village: 5, town: 4, rain: 3, sunset: 1.5};      // degrees a second: once round a landmark in 24 seconds, slowly past everything else
  const VIEW = {harbour: [15.8, 64], village: [15.6, 62], rain: [13.4, 58], sunset: [13.6, 76]};      // zoom and tilt
  const PROGRAMME = ['live', 'place', 'live', 'place', 'sky', 'place'], LIVE = ['bus', 'ship', 'plane'], PLACE = ['landmark', 'harbour', 'landmark', 'village', 'landmark', 'town'];
  const HINT = 'TV view. T or a touch of the map ends it, the arrow keys take the next or the last shot, Space holds.';
  const auto = new URLSearchParams(location.search).has('tv');

  /* ---------- what is on the page ---------- */
  const words = el('span'), hint = el('small'), line = el('p', {id: 'tv-line', hidden: true}, words, hint), dark = el('div', {id: 'tv-dark'});
  line.setAttribute('role', 'status');
  const button = el('button', {type: 'button', textContent: 'TV', title: 'TV view: the map shows the island by itself. Key T', onclick: () => start()});
  button.setAttribute('aria-keyshortcuts', 'T');
  $('#places').insertBefore(button, $('#places').lastChild); $('#dock').append(line);
  document.head.append(el('style', {textContent: `
    #tv-line{margin:0;padding:5px 14px;max-width:min(920px,calc(100vw - 24px));font-size:clamp(14px,1.05vw,22px);line-height:1.35;text-align:center;overflow-wrap:anywhere;background:var(--panel);border-radius:9px;pointer-events:auto}
    #tv-line span{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:5;overflow:hidden}
    #tv-line small{display:block;color:var(--dim);font-size:.82em}
    #tv-line small:empty{display:none}
    #tv-dark{position:absolute;inset:0;z-index:1;background:#05090e;opacity:0;pointer-events:none;transition:opacity linear}      /* under Mapbox's mark and credits, which are 2 */
    body.tv #side,body.tv #top,body.tv #card,body.tv #journey,body.tv #map .mapboxgl-ctrl-top-right,body.tv #dock>:not(#credit):not(#tv-line){display:none!important}
    body.tv #credit{align-self:center;margin-left:0;max-width:calc(100vw - 24px);text-align:center}
    body.tv.riding #credit:not([hidden]){display:block}      /* the credit for the ships is a condition of AISHub's terms: it stays during a ride */
    body.tv #map .mapboxgl-canvas-container{cursor:none}`}));

  /* ---------- time: TV.speed makes it run faster, for a test of many hours ---------- */
  let base = Date.now(), from0 = performance.now();
  const clock = () => base + (performance.now() - from0) * TV.speed;
  const wait = ms => new Promise(r => setTimeout(r, ms / TV.speed)), real = ms => new Promise(r => setTimeout(r, ms));

  /* ---------- the places of 3d/tv.json ---------- */
  let data = null, asking = null;
  const title = p => [p?.n?.en, p?.n?.el, p?.n?.tr].find(s => typeof s === 'string' && s.trim())?.trim() || '';      // English first, then Greek, then Turkish: one rule for every place
  const spot = p => !!title(p) && Array.isArray(p.c) && p.c.length === 2 && p.c.every(Number.isFinite) && near(p.c[0], p.c[1]);
  const turned = text => { let h = 0; for (const c of text) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % 360 - 180; };       // which way the first look goes: always the same for a place
  const place = (kind, p, said) => ({key: `${kind}:${title(p)}@${p.c.map(x => x.toFixed(3))}`, kind, name: title(p), at: p.c, stop: {c: p.c, view: [...VIEW[kind], turned(title(p))]}, says: () => said(title(p))});
  const load = () => asking ??= get('3d/tv.json').then(d => {
    const list = k => (Array.isArray(d?.[k]) ? d[k] : []).filter(spot), pair = p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite);
    data = {line: Array.isArray(d?.line) && d.line.length > 1 && d.line.every(pair) ? d.line : null,
      harbour: list('harbours').map(p => place('harbour', p, n => n + ' · harbour')), village: list('villages').map(p => ({...place('village', p, n => n + ' · a village in the hills'), credit: 'Which villages lie in the hills: heights of the Copernicus DEM, through Open-Meteo'})),
      coast: list('coast').filter(p => pair(p.sea))};
  }).catch(() => { asking = null; data = null; });       // without the file: landmarks and the towns, and no counting of north and south
  /* North of the middle of the UN buffer zone? null when the line is not known. West of its western end everything is south; east of its eastern end, what lies north of that end is north. */
  const north = ([lon, lat]) => {
    const l = data?.line; if (!l) return null;
    if (lon < l[0][0]) return false;
    if (lon >= l.at(-1)[0]) return lat > l.at(-1)[1];
    let a = 0, b = l.length - 1;
    while (b - a > 1) { const m = (a + b) >> 1; if (l[m][0] <= lon) a = m; else b = m; }
    return lat > l[a][1] + (l[b][1] - l[a][1]) * (lon - l[a][0]) / ((l[b][0] - l[a][0]) || 1);
  };
  TV.north = north;

  /* the sun over Cyprus, good to about a degree: how high it stands and in which direction (the page's sunHeight() has the height alone) */
  const sun = t => {
    const d = t / 864e5 - 10957.5, r = Math.PI / 180, g = (357.529 + .98560028 * d) * r, q = 280.459 + .98564736 * d, l = (q + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * r, e = 23.439 * r;
    const ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)), dec = Math.asin(Math.sin(e) * Math.sin(l)), h = ((18.697374558 + 24.06570982441908 * d) * 15 + 33.2) * r - ra, lat = 35 * r;
    return {high: Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(h)) / r, way: ((Math.atan2(Math.sin(h), Math.cos(h) * Math.sin(lat) - Math.tan(dec) * Math.cos(lat)) / r + 180) % 360 + 360) % 360};
  };
  TV.sun = sun;

  /* ---------- what could be shown now: a list for each kind of shot ---------- */
  const around = v => v.lon > ISLAND[0] && v.lon < ISLAND[2] && v.lat > ISLAND[1] && v.lat < ISLAND[3];
  const recent = (at, minutes) => { const age = Date.now() - at; return age >= 0 && age < minutes * 60000; };
  // The ship's age is relative to the feed, not the time this shot starts. Keep its report time even across a refresh.
  const reported = v => (ships ? fleet.at : Date.parse(live?.generated)) - v.age * 60000;
  // The collector can carry aircraft over from a previous run without their original timestamps.
  const currentPlane = f => f.src === 'AirNav Radar'
    ? !live?.sources?.some(s => s.name === 'AirNav Radar (area)' && /showing cached|at the last call/.test(s.note))
    : !live?.sources?.some(s => /showing previous run's \d+ aircraft/.test(s.note));
  const any = list => list[Math.floor(TV.random() * list.length) % list.length];
  const still = (lon, lat, zoom, tilt, way) => ({c: [lon, lat], view: [zoom, tilt, ((way || 0) + 540) % 360 - 180]});
  const POOLS = {
    bus() {                                       // a bus that reports by GPS and drives, before one that the timetable puts on the road
      if (!bus.on || !bus.where) return [];
      const now = bus.now(), all = (bus.items || []).filter(b => b.bus && (!b.gps || b.speed > 1) && bus.where(b, now + 45000)), real = all.filter(b => b.gps);
      return (real.length ? real : all).map(b => ({key: 'bus:' + (b.gps ? b.id : [b.op.n, b.t, b.start].join(' ')), kind: 'bus', live: true, at: [b.lon, b.lat],
        start() { RIDE.bus(b); RIDE.view(any(['behind', 'behind', 'front'])); }, still() { const [lon, lat, way] = bus.where(b, bus.now()) || [b.lon, b.lat, b.way]; return still(lon, lat, 16.6, 62, way); },
        says() { const n = bus.next(b, bus.now()); return `Line ${n?.line ?? ''}${n?.to ? ' to ' + n.to : ''} · ${b.gps ? 'where its GPS put it about a minute ago' : 'where the timetable puts it now, not GPS'}`; }}));
    },
    ship: () => !fleet.on ? [] : (fleet.items || []).filter(v => Number.isFinite(v.sog) && v.sog > 3 && around(v) && Number.isFinite(v.age) && recent(reported(v), 15)).map(item => {
      const at = reported(item), v = {...item, get age() { return (Date.now() - at) / 60000; }};
      return {key: 'ship:' + (v.mmsi ?? v.name), kind: 'ship', live: true, at: [v.lon, v.lat],
      start() { RIDE.ship(v); RIDE.view(any(['behind', 'above'])); }, still: () => still(v.lon, v.lat, 14.8, 58, v.heading ?? v.cog),
      says: () => `${(v.name || 'Unnamed ship').replaceAll('_', ' ')} · ${v.sog.toFixed(1)} knots, where it reported to be ${ago(at)}`};
    }),
    plane: () => !air.on ? [] : (air.items || []).filter(f => !f.mil && around(f) && RIDE.can.plane(f) && currentPlane(f)).map(f => ({key: 'plane:' + f.hex, kind: 'plane', live: true, at: [f.lon, f.lat],      // no military aircraft: the TV view picks by itself, and it does not pick those
      start() { RIDE.plane(f); }, still: () => still(f.lon, f.lat, 11.6, 40, f.trk),
      says: () => `${f.callsign || f.reg || f.hex} · ${Math.round((num(f.alt) ?? 0) * .3048).toLocaleString('en')} m high, where it reported to be ${ago(Date.parse(live.generated))}`})),
    landmark: () => !L.on ? [] : L.items.map(l => l.tv ??= {key: 'landmark:' + l.id, kind: 'landmark', name: l.name, at: l.c, stop: {c: l.c, view: l.view}, says: () => l.name}),
    harbour: () => data?.harbour || [],
    village: () => data?.village || [],
    town: () => towns,
    rain: () => !LAYERS.weather.on ? [] : (LAYERS.weather.items || []).filter(s => s.now?.rain > .1 && recent(s.own ? Date.parse(s.at) : s.now.at, 90)).map(s => ({key: 'rain:' + s.name, kind: 'rain', name: s.name, at: [s.lon, s.lat], stop: still(s.lon, s.lat, ...VIEW.rain, turned(s.name)),
      says: () => `Rain at ${s.name} · ` + (s.own ? `${s.now.rain} mm in the last 10 minutes, measured ${ago(Date.parse(s.at))}` : `${s.now.rain} mm, a weather model's value for ${utc(s.now.at)}`)})),
    sunset() {                                    // from 10 degrees above the horizon to 3 below, while it goes down: a coast from which the sea is open that way
      const t = clock(), s = sun(t);
      if (!(s.high < 10 && s.high > -3 && sun(t + 6e5).high < s.high)) return [];
      return (data?.coast || []).filter(p => s.way >= p.sea[0] && s.way <= p.sea[1]).map(p => ({key: `sunset:${title(p)}@${p.c.map(x => x.toFixed(3))}`, kind: 'sunset', name: title(p), at: p.c, stop: still(p.c[0], p.c[1], ...VIEW.sunset, s.way),
        says: () => { const now = sun(clock()); return `Towards the sunset from ${title(p)} · the sun ${now.high > 0 ? `${Math.max(1, Math.round(now.high))}° above the horizon` : 'just under the horizon'} in the ${compass(now.way)}, by calculation`; }}));
    },
  };
  const towns = PLACES.slice(1).map(([name, lon, lat, zoom, tilt, way]) => ({key: 'town:' + name, kind: 'town', name, at: [lon, lat], stop: {c: [lon, lat], view: [zoom, tilt, way]}, says: () => name}));       // the page's own good views

  /* ---------- which one ---------- */
  const seen = new Map(), failed = new Set(), tally = {north: 0, south: 0}, order = {live: 0, place: 0}, made = [];
  let slot = 0, total = 0;
  const metres = (a, b) => Math.hypot((a[0] - b[0]) * Math.cos(a[1] * Math.PI / 180), a[1] - b[1]) / METRE;
  const open = s => !(clock() - seen.get(s.key) < AGAIN) && !failed.has(s.key);
  const take = (kind, here) => {
    let list = POOLS[kind]().filter(open);
    if (!list.length) return null;
    if (kind !== 'rain' && !list[0].live) {       // a place: from the side that has had fewer shots, and now and then one that is near enough to fly to
      const side = tally.north <= tally.south, ours = list.filter(s => north(s.at) === side), close = (ours.length ? ours : list).filter(s => here && metres(here, s.at) < NEAR);
      list = close.length && TV.random() < .5 ? close : ours.length ? ours : list;
    }
    return any(list);
  };
  const choose = () => {
    for (const [k, t] of seen) if (clock() - t >= AGAIN) seen.delete(k);
    const what = PROGRAMME[slot++ % PROGRAMME.length], here = cur && map.getZoom() >= 11 ? map.getCenter().toArray() : null;
    const first = (kinds, n) => { for (let i = 0; i < kinds.length; i++) { const s = take(kinds[(n + i) % kinds.length], here); if (s) return s; } return null; };
    return (what === 'live' && first(LIVE, order.live++)) || (what === 'sky' && (take('rain') || take('sunset', here))) || first(PLACE, order.place++) || first(LIVE, order.live++) || take('rain') || take('sunset', here);
  };
  /* A shot of before, for the arrow keys: a place as it was, a bus, a ship or an aircraft only if it is still there. */
  const renew = s => !s.live ? s : POOLS[s.kind]().find(x => x.key === s.key) || null;

  /* ---------- the line ---------- */
  let cur = null, good = null, held = false, lost = false, hinting = false, jump = 0, run = 0, before = null, wired = false, errors = 0, drawn = 0, lock = null;
  const alive = mine => TV.on && mine === run;
  const say = () => {
    const s = cur, ride = s?.riding && RIDE.who();
    let text = !s ? 'TV view' : ride ? ride.words.filter(Boolean).join(' · ') : s.riding || s.frozen ? s.last || s.says() : s.says();
    if (s) s.last = text;
    if (lost) text += navigator.onLine === false ? ' · no connection: this picture stays' : ' · the next picture did not load: this one stays';
    else if (held) text += ' · held';
    if (words.textContent !== text) words.textContent = text;
    const small = s?.credit || (hinting ? HINT : '');
    if (hint.textContent !== small) hint.textContent = small;
  };

  /* ---------- a shot ---------- */
  const fade = to => { dark.style.transitionDuration = FADE / TV.speed + 'ms'; dark.style.opacity = to ? 1 : 0; return wait(FADE); };
  const leave = () => { RIDE.stop(); L.shot.leave(); };
  /* Have the tiles of the new view come? 'yes' not before the map has drawn twice with it; 'no' at once when the browser is offline or a tile failed; 'slow' when
     they are still on their way after four seconds. */
  const tiles = mine => new Promise(done => {
    const from = performance.now(), bad = errors, pictures = drawn;
    const end = how => { clearInterval(timer); done(how); };
    const timer = setInterval(() => {
      if (!alive(mine) || navigator.onLine === false || errors > bad) return end('no');
      const ms = performance.now() - from;
      if ((drawn - pictures >= 2 || ms > 700) && map.areTilesLoaded() && map.isStyleLoaded()) return end('yes');
      if (ms > TILES) end('slow');
    }, 50);
  });
  /* The houses are built a moment after their tiles have come: the picture waits for them, a second and a half at most. */
  const built = async mine => { if (map.getZoom() < HOUSES.from) return; await wait(400); for (let i = 0; i < 11 && alive(mine) && HOUSES.busy; i++) await wait(100); };
  const reachable = () => navigator.onLine === false ? Promise.resolve(false) : fetch('3d/tv.json', {method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout(4000)}).then(r => r.ok, () => false);
  const keep = () => { if (cur?.ok && !cur.frozen) good = {shot: cur, view: {center: map.getCenter().toArray(), zoom: map.getZoom(), pitch: map.getPitch(), bearing: map.getBearing()}}; };       // the picture to go back to
  /* Show it. True when it is on the screen; false when its tiles did not come (then the picture is dark, or on the way) or when the TV view has ended.
     `patient`: tiles that are only slow are shown as far as they have come. Without it a slow shot is given up (`shot.slow`), for another to be taken. */
  const put = async (shot, mine, patient) => {
    const enough = how => how === 'yes' || (shot.slow = how === 'slow') && patient;
    const ride = !!shot.live && !calm, stop = shot.stop || shot.still();
    const fly = !ride && !calm && cur?.ok && !lost && map.getZoom() >= 11 && metres(map.getCenter().toArray(), stop.c) < NEAR;
    keep();
    Object.assign(shot, {how: fly ? 'flight' : 'fade', riding: ride, frozen: false, ok: false, slow: false, last: ''});
    if (fly) {                                    // near: the tour's flight, and round it as soon as it is there
      leave(); cur = shot; say();
      if (!await L.shot.visit(stop, true, PAD) || !alive(mine)) return false;
      L.shot.turn(RATE[shot.kind]);
      return shot.ok = await tiles(mine) !== 'no';       // it is there already: tiles that are slow come while it turns
    }
    if (+dark.style.opacity !== 1) await fade(true);
    if (!alive(mine)) return false;
    leave(); cur = null;
    if (ride) shot.start(); else await L.shot.visit(stop, false, PAD);
    if (!enough(await tiles(mine)) || ride && !RIDE.who()) { if (alive(mine)) leave(); return false; }
    if (!ride) { L.shot.settle(); await built(mine); if (!alive(mine)) return false; L.shot.turn(RATE[shot.kind] ?? RATE.town); }      // the height of the ground is known now: once more, exactly
    cur = shot; shot.ok = true; say();
    await fade(false);
    return alive(mine);
  };
  /* The last good picture again, standing still. */
  const back = async mine => {
    leave();
    if (good) { map.jumpTo({...good.view, padding: PAD}); cur = {...good.shot, frozen: true, riding: false, ok: false}; } else cur = null;
    lost = true; say();
    await fade(false);
  };
  /* While a shot is on: until its time is over, an arrow key asks for another, or its ride has ended. Space stops the clock. */
  const stay = async (mine, ms) => {
    let until = clock() + ms, last = clock(), told = last;
    while (alive(mine) && !jump) {
      await wait(200);
      const t = clock();
      if (held || document.hidden) until += t - last;
      last = t;
      if ((!lost && navigator.onLine === false) || t >= until || (cur?.riding && !held && !RIDE.who())) break;
      if (t - told >= 5000) { told = t; say(); }       // a ride's words change (the speed, the next stop)
    }
  };
  const past = [];
  let at = -1;
  const direct = async mine => {
    hinting = true; say(); setTimeout(() => { if (alive(mine)) { hinting = false; say(); } }, 8000);
    await Promise.race([Promise.all([load(), L.load?.()]), real(3000)]);       // the places; without them it starts with what it has
    let tries = 0, retry = BACK, patient = false;
    const night = () => +dark.style.opacity === 1;       // is the picture dark, between two shots?
    while (alive(mine)) {
      if (document.hidden) { await real(1000); continue; }
      if (lost && !night()) {                     // calm on the last good picture, until our own site answers again
        await stay(mine, retry);
        if (!alive(mine)) return;
        if (!jump && !await reachable()) { retry = Math.min(retry * 2, SLOWEST); continue; }
      }
      const want = jump; jump = 0;
      let shot = null, old = false;
      if (want < 0) { for (let i = at - 1; i >= 0 && !shot; i--) if ((shot = renew(past[i]))) at = i; old = true; }
      else { for (let i = at + 1; i < past.length && !shot; i++) if ((shot = renew(past[i]))) at = i; old = !!shot; if (!shot) shot = choose(); }
      if (navigator.onLine === false) {           // the browser says that there is no connection: what is on stands still and stays
        if (night()) await back(mine); else if (!lost) { keep(); leave(); if (cur) Object.assign(cur, {frozen: true, riding: false}); lost = true; retry = BACK; say(); }
        continue;
      }
      if (!shot) { if (night()) await back(mine); else if (!lost) await stay(mine, BACK); continue; }       // nothing that may be shown yet: what is on stays
      const ok = await put(shot, mine, patient);
      if (!alive(mine)) return;
      if (!ok) {                                  // its tiles did not come: another one, and after two the last good picture
        failed.add(shot.key);
        if (shot.slow) patient = true;            // slow, not broken: another one, and from now on a shot is shown as far as it has come after its four seconds
        else if (++tries >= 2 || !await reachable()) { if (alive(mine)) await back(mine); tries = 0; retry = BACK; failed.clear(); }
        if (alive(mine) && !lost && !night()) { await fade(true); leave(); cur = null; }       // it flew there: dark, like after a fade, and on to another
        continue;
      }
      if (!shot.slow) patient = false;            // the tiles came in time again
      tries = 0; retry = BACK; failed.clear(); lost = false;
      if (!old) { past.push(shot); if (past.length > 30) past.shift(); at = past.length - 1; }
      const side = shot.kind === 'bus' || !shot.live ? north(stopOf(shot)) : null;
      if (side != null) tally[side ? 'north' : 'south']++;
      seen.set(shot.key, clock()); total++; made.push({at: clock(), key: shot.key, kind: shot.kind, how: shot.how, north: side, c: stopOf(shot)}); if (made.length > 200) made.shift();
      say();
      await stay(mine, TIME[shot.kind]);
    }
  };
  const stopOf = s => s.stop?.c || s.at;

  /* ---------- on and off ---------- */
  const awake = () => { if (TV.on && !lock && !document.hidden) navigator.wakeLock?.request('screen').then(l => { if (TV.on) { lock = l; l.addEventListener('release', () => { if (lock === l) lock = null; }); } else l.release(); }).catch(() => {}); };
  document.addEventListener('visibilitychange', awake);
  const start = () => {
    if (TV.on || !map || !ready || $('#ask').open) return false;
    TV.on = true; const mine = ++run;
    base = Date.now(); from0 = performance.now();
    before = {light: chosenLight, buses: bus.on};
    stopTour(); go(-1); $('#card').hidden = true;
    if (LAYERS.weather.forecast?.open) LAYERS.weather.forecast.set(0);       // stop playback even before the first hour advances
    if (chosenLight !== 'now') light('now');
    if (!bus.on) { bus.on = true; bus.start(); show(); rows(); }
    cur = good = null; held = lost = false; jump = 0; at = past.length - 1; failed.clear();
    document.body.classList.add('tv'); line.hidden = false; button.ariaPressed = 'true';
    awake(); direct(mine);
    return true;
  };
  const end = touched => {
    if (!TV.on) return;
    TV.on = false; run++;
    leave(); cur = good = null;
    dark.style.transitionDuration = '0ms'; dark.style.opacity = 0;
    document.body.classList.remove('tv'); line.hidden = true; hinting = false; hint.textContent = ''; button.ariaPressed = 'false';
    if (before.light !== 'now' && chosenLight === 'now') light(before.light);
    if (!before.buses && bus.on) { bus.on = false; show(); rows(); }
    // the middle of the map makes room for the panels again. Under a hand the picture must not move: the place that is in the new middle now becomes the middle
    const p = camera([0, 0, 0, 0, 0, 0]).padding;
    if (touched) { try { map.jumpTo({center: map.unproject([(p.left + innerWidth) / 2, (innerHeight - p.bottom) / 2]), padding: p}); } catch { /* a view without ground under that point: the padding comes with the next place */ } }
    else map.easeTo({padding: p, duration: calm ? 0 : 600, essential: true});
    lock?.release().catch(() => {}); lock = null;
    if (!touched) button.focus();
  };
  Object.assign(TV, {start, end: () => end(false), shots: () => made.map(s => ({...s})),
    now: () => TV.on ? {kind: cur?.kind ?? null, key: cur?.key ?? null, how: cur?.how ?? null, line: words.textContent, held, lost, dark: +dark.style.opacity === 1, seen: seen.size, tally: {...tally}, shots: total} : null});

  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || $('#ask').open || e.target.closest?.('input,textarea,select,[contenteditable]')) return;
    const k = e.key;
    if (e.repeat && (k === 't' || k === 'T' || (TV.on && k === ' '))) { e.preventDefault(); return; }
    if (!TV.on) { if ((k === 't' || k === 'T') && start()) e.preventDefault(); return; }
    if (k === 't' || k === 'T' || k === 'Escape') end(false);
    else if (k === 'ArrowRight' || k === 'ArrowLeft') { jump = k === 'ArrowRight' ? 1 : -1; held = false; say(); }
    else if (k === ' ') { held = !held; say(); }
    else return;                                  // any other key is the page's
    e.preventDefault(); e.stopPropagation();      // the map does not move with the arrows, a ride does not hear Escape a second time
  }, true);
  EXTRAS.push(() => {
    if (!wired) {
      wired = true;
      map.getCanvasContainer().after(dark);
      for (const type of ['mousedown', 'touchstart', 'wheel']) map.on(type, () => end(true));
      map.on('movestart', e => { if (e.originalEvent && e.originalEvent.type !== 'resize') end(true); });      // somebody moved the map, by whatever means
      map.on('render', () => { if (TV.on) drawn++; });
      map.on('error', e => { if (TV.on && e.error && (e.tile || e.sourceId) && !['houses', 'districts'].includes(e.sourceId) && e.error.status !== 404) errors++; });      // a tile of Mapbox that did not come
    }
    if (auto && !TV.on && !run) start();          // ?tv in the address: at once, for a screen on a wall
  });
}
