/* Rain radar (task M13): RainViewer's pictures of the last two hours, one every ten minutes, as a soft layer over the island.
   Off until somebody switches it on. Then one line stands above the places: play, a slider through the pictures, the time of the picture shown and how old it is.
   - The list of pictures comes from https://api.rainviewer.com/public/weather-maps.json, at most once in ten minutes and never while the tab is hidden. The tiles come
     from the host that the list names, up to zoom 7 (about one kilometre a pixel here): the map asks for them itself, and only for the picture that is shown, until
     somebody presses play. Their terms: personal and educational use, with a credit that links to them. The credit stands on the map while the layer is on.
   - A picture's time is when RainViewer put it together, not when each radar looked: the page says "picture of 18:40".
   - Rain drops: while the newest picture is younger than 30 minutes, the radar and nothing else says where drops fall (`wet()` in the page asks LAYERS.radar.rain()).
     They fall when the picture that is shown has an echo within about two kilometres of the middle of the map. For that the page reads the two tiles that cover
     the island once more as pictures and looks at how opaque they are; a faint echo (ECHO) counts as none. With reduced motion nothing falls.
   - An older picture is shown with its age and without drops. After three hours it is not shown at all: old rain is not rain.
   For a test or the console: LAYERS.radar.frames() lists the pictures, .show(k) shows one, .shown() says which, .play(). */
{
  const LIST = 'https://api.rainviewer.com/public/weather-maps.json', EVERY = 10 * 60000, FRESH = 30 * 60000, GONE = 3 * 36e5, ZOOM = 7, STEP = 600, SOFT = .72, ECHO = 48, NEAR = 2;      // ECHO: opacity of a pixel from 0 to 255; NEAR: pixels round the middle of the map
  const COLOUR = '#6fb7ff', PEN = {willReadFrequently: true};
  let on = false, frames = [], k = -1, playing = false, timer = 0, failed = 0, asked = 0, empty = false, newest = 0;
  const read = new Map();                          // the time of a picture -> where it has an echo, once its tiles are read
  const added = new Set();                         // the pictures that the map has as layers
  const L = LAYERS.radar = {name: 'Rain radar', ids: [], colour: COLOUR, items: [], count: '', thanks: a => ['Radar: ', a('https://www.rainviewer.com/', 'RainViewer')],
    get on() { return on; }, set on(v) { on = !!v; changed(); }};
  const clock = t => new Date(t).toLocaleTimeString('en-GB', {timeZone: 'Asia/Nicosia', hour: '2-digit', minute: '2-digit'});
  const tx = lon => (lon + 180) / 360 * 2 ** ZOOM, ty = lat => (1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * 2 ** ZOOM;
  const X0 = Math.floor(tx(32.2)), X1 = Math.floor(tx(34.7)), Y0 = Math.floor(ty(35.75)), Y1 = Math.floor(ty(34.5));      // the tiles that cover the island

  /* ---------- asking RainViewer ---------- */
  const ask = async () => {
    try {
      const a = await get(LIST), past = a?.radar?.past;
      if (!/^https:\/\/[\w.-]*rainviewer\.com$/.test(a?.host || '') || !Array.isArray(past)) throw Error('not a list');
      const list = past.filter(f => f && Number.isFinite(f.time) && /^\/[\w./-]+$/.test(f.path || '')).map(f => ({time: f.time * 1000, id: 'radar-' + f.time, tiles: `${a.host}${f.path}/256/{z}/{x}/{y}/2/1_1.png`})).sort((x, y) => x.time - y.time);
      const held = frames[k]?.time, last = k === frames.length - 1;
      frames = list; empty = !list.length; newest = list.at(-1)?.time || 0; asked = Date.now(); failed = 0; L.lost = false;
      k = last || !list.some(f => f.time === held) ? list.length - 1 : list.findIndex(f => f.time === held);       // on the newest picture it goes on to the next newest; on an older one it stays
      for (const t of read.keys()) if (!list.some(f => f.time === t)) read.delete(t);
    } catch { failed = Date.now(); L.lost = !asked; }
    draw();
  };
  const turn = again(L, EVERY, ask);
  const usable = () => frames.length && Date.now() - newest < GONE;
  const echoes = async f => {                        // where this picture has an echo: its tiles over the island, read as pictures
    if (read.has(f.time)) return;
    read.set(f.time, null);
    try {
      const w = (X1 - X0 + 1) * 256, h = (Y1 - Y0 + 1) * 256, g = el('canvas', {width: w, height: h}).getContext('2d', PEN), jobs = [];
      for (let x = X0; x <= X1; x++) for (let y = Y0; y <= Y1; y++) jobs.push((async () => { const i = new Image(); i.crossOrigin = 'anonymous'; i.src = f.tiles.replace('{z}', ZOOM).replace('{x}', x).replace('{y}', y); await i.decode(); g.drawImage(i, (x - X0) * 256, (y - Y0) * 256); })());
      await Promise.all(jobs);
      const data = g.getImageData(0, 0, w, h).data, alpha = new Uint8Array(w * h);
      for (let i = 0; i < alpha.length; i++) alpha[i] = data[i * 4 + 3];
      read.set(f.time, (lon, lat) => {
        const px = Math.round((tx(lon) - X0) * 256), py = Math.round((ty(lat) - Y0) * 256);
        for (let y = Math.max(0, py - NEAR); y <= Math.min(h - 1, py + NEAR); y++) for (let x = Math.max(0, px - NEAR); x <= Math.min(w - 1, px + NEAR); x++) if (alpha[y * w + x] >= ECHO) return true;
        return false;
      });
    } catch { read.delete(f.time); }               // the tiles did not come: no drops for this picture, and another try with the next list
    if (frames[k] === f && ready) wet();
  };
  /* What wet() of the page asks: true or false while the radar decides where drops fall, undefined when it does not (off, no picture, or the newest is too old). */
  L.rain = () => {
    const f = frames[k];
    if (!on || !f || !usable() || Date.now() - newest > FRESH) return undefined;
    const c = map.getCenter();
    return !!read.get(f.time)?.(c.lng, c.lat);
  };

  /* ---------- the line above the places ---------- */
  const key = (text, onclick, more) => el('button', {type: 'button', textContent: text, onclick, ...more});
  const player = key('▶', () => playing ? stop() : play(), {className: 'play'}), input = el('input', {type: 'range', min: 0, max: 12, step: 1, value: 12, ariaLabel: 'Radar picture, from two hours ago to the newest'}), said = el('output');
  const bar = el('section', {id: 'radar', className: 'panel', ariaLabel: 'Rain radar of the last two hours', hidden: true}, player, input, said, el('a', {href: 'https://www.rainviewer.com/', target: '_blank', rel: 'noopener', textContent: 'RainViewer'}));
  $('#places').before(bar);
  new ResizeObserver(() => document.body.style.setProperty('--radar-height', (bar.offsetHeight ? bar.offsetHeight + 6 : 0) + 'px')).observe(bar);      // for what ends above the dock: see --raised in the page
  document.head.append(el('style', {textContent: `
    #radar{position:static;display:flex;align-items:center;gap:2px 8px;width:min(640px,calc(100vw - 24px));padding:3px 10px 3px 3px;pointer-events:auto}
    #radar button{flex:none;min-width:36px;min-height:36px;padding:0 10px;border:0;border-radius:9px;background:none}
    #radar button:not(:disabled):hover{background:var(--panel-2)}
    #radar button:disabled,#radar input:disabled{opacity:.45;cursor:default}
    #radar input{flex:1 1 90px;min-width:0;height:36px;margin:0 2px;accent-color:${COLOUR};cursor:pointer}
    #radar output{flex:none;font:500 13px var(--mono);white-space:nowrap}
    #radar a{flex:none;font-size:12px;line-height:36px}
    @media (min-width:721px) and (max-width:1240px){ #radar{align-self:flex-start;margin-left:calc(var(--gap) + 276px);width:min(640px,calc(100vw - var(--gap) - 288px))} }
    @media (max-width:720px){ #radar a{display:none} #side:not(.closed)~#dock #radar,#side.finding~#dock #radar{display:none} }`}));
  const words = () => {
    const f = frames[k], old = Date.now() - newest;
    Object.assign(L, {at: null, note: !asked && !failed ? on ? 'loading' : 'the last two hours' : !frames.length ? empty ? 'RainViewer has no picture now' : undefined
      : old >= GONE ? `not shown: the newest picture is of ${dayOf(newest)}` : old > FRESH ? `picture of ${clock(newest)}, ${ago(newest)}: too old for rain drops`
      : failed ? `picture of ${clock(newest)}, ${ago(newest)}; RainViewer did not answer ${ago(failed)}` : `picture of ${clock(newest)}, ${ago(newest)}`});
    const can = on && usable() && f;
    bar.hidden = !can; if (!can) return;
    input.max = frames.length - 1; input.value = k; input.disabled = player.disabled = frames.length < 2;
    input.setAttribute('aria-valuetext', `Picture of ${clock(f.time)}, ${ago(f.time)}`);
    said.textContent = `${clock(f.time)} · ${ago(f.time)}`;
    player.textContent = playing ? '❚❚' : '▶'; player.ariaLabel = playing ? 'Pause' : 'Play the last two hours';
  };
  /* ---------- the pictures on the map ---------- */
  const put = (f, add) => {
    map.getSource(f.id) || map.addSource(f.id, {type: 'raster', tiles: [f.tiles], tileSize: 256, maxzoom: ZOOM, bounds: BOUNDS.flat()});
    (add || (l => map.getLayer(l.id) || map.addLayer(l)))({id: f.id, slot: 'middle', type: 'raster', source: f.id, layout: {visibility: on ? 'visible' : 'none'},
      paint: {'raster-opacity': 0, 'raster-opacity-transition': {duration: calm ? 0 : 250}, 'raster-fade-duration': 0, 'raster-resampling': 'linear', 'raster-emissive-strength': 1}});
    added.add(f.id);
  };
  const draw = add => {
    words(); rows();
    if (!ready) return;
    if (document.hidden) return;
    const want = on && usable() ? playing || added.size > 1 ? frames : [frames[k]] : [];      // once played, all pictures stay on the map: playing again asks for nothing
    for (const id of [...added]) if (!(on ? want : frames).some(f => f.id === id) || !usable()) { if (map.getLayer(id)) map.removeLayer(id); if (map.getSource(id)) map.removeSource(id); added.delete(id); }
    for (const f of want) if (f && !map.getLayer(f.id)) put(f, add);
    L.ids = [...added];
    for (const id of added) map.setPaintProperty(id, 'raster-opacity', id === frames[k]?.id ? SOFT : 0);
    if (frames[k] && on && usable()) echoes(frames[k]);
    wet();
  };
  const show = n => { k = Math.max(0, Math.min(frames.length - 1, n)); draw(); };
  const stop = () => { if (!playing) return; playing = false; clearTimeout(timer); draw(); };
  const play = () => {
    if (playing || frames.length < 2) return;
    playing = true; k = 0; draw();
    const began = performance.now(), loaded = () => frames.every(f => !map.getSource(f.id) || map.isSourceLoaded(f.id));
    const step = () => { if (!playing) return; if (k >= frames.length - 1) return stop(); k++; draw(); timer = setTimeout(step, (calm ? 1000 : STEP) * (L.pace || 1)); };
    const wait = () => { if (!playing) return; timer = loaded() || performance.now() - began > 3000 ? setTimeout(step, STEP) : setTimeout(wait, 150); };      // the pictures come first, for three seconds at most
    wait();
  };
  input.oninput = () => { stop(); show(+input.value); };
  bar.onkeydown = e => { if (e.key === 'Escape') { stop(); show(frames.length - 1); } };
  const changed = () => { if (!on) stop(); else turn(); draw(); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else if (on) draw(); });
  setInterval(() => { if (on && !document.hidden) draw(); }, 60000);          // the ages move on, and a picture that has grown too old goes
  Object.assign(L, {frames: () => frames.map(f => ({...f})), shown: () => k, show: n => { stop(); show(n); }, play, stop});
  Object.defineProperty(L, 'playing', {get: () => playing});
  EXTRAS.push(add => { added.clear(); draw(add); });       // a new look has no layers of ours: the pictures that are wanted come back
  rows();
}
