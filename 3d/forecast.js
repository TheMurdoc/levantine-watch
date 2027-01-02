/* The next 24 hours on a slider (task M4): temperature, wind, rain, cloud, waves and dust from the desert, hour by hour, from Open-Meteo's models.
   It is off until somebody presses "+24 h" among the places. Then one line stands above the places: play, the slider from "Now" to +24 h, and a line of text for
   the place in the middle of the map. While the slider stands on an hour:
   - the weather labels show that hour, each with the words "forecast 14:00", in another colour and frame than a reading;
   - the light is the sun's of that hour (`shown` in the page), whatever was chosen under "Time of day". Pressing one of those buttons goes back to "Now";
   - rain falls where the middle of the map has more than 0.1 mm forecast for that hour, and a dust day is a warm haze, stronger with more PM10 (from 50 µg/m³);
   - the sea has labels with the height of the waves, and the buses and cars follow the same hour (LAYERS.buses.now, LAYERS.cars.now).
   "Now", the left end of the slider and closing it bring the measured values, the chosen light and Mapbox's own sky back.
   Everything here is a model's value: every label, card, row and line says "forecast" and the hour. Nothing is stored.

   Requests: one round is three requests, to https://api.open-meteo.com/v1/forecast (the weather places of the page), https://marine-api.open-meteo.com/v1/marine
   (30 points off the coast, SEA below) and https://air-quality-api.open-meteo.com/v1/air-quality (the 16 towns of the page). Open-Meteo counts each place as a call:
   about 110 a round, against its limit of 10,000 a day. There is at most one round in 30 minutes, also after one that failed, none while the tab is hidden, and none
   before the slider is opened. Terms and credit: docs/cyprus-3d/sources.yaml.

   For a test or the console: LAYERS.weather.forecast has `hour` (0 is now), `set(hour)`, `text`, `rain`, `haze`, `rounds`, and `pace` (0.1 plays ten times as fast). */
worded(() => {
  const HOURS = 24, HOUR = 36e5, ROUND = 30 * 60000, PLAY = 20000, AHEAD = 28;      // AHEAD: hours asked for, so that an answer is good for three more hours
  const REACH = 30, COAST = 15, AIRY = 45;        // km from the middle of the map: to a weather place, to a point at sea ("near the coast"), to a town with PM10
  const DUSTY = 50, THICK = 300;                  // PM10 in µg/m³: where the haze begins (the legal limit for a day's average) and where it is as thick as it gets
  const TAIL = `&timeformat=unixtime&timezone=GMT&forecast_hours=${AHEAD}`;
  const ASK = {
    weather: ['https://api.open-meteo.com/v1/forecast?hourly=temperature_2m,relative_humidity_2m,precipitation,cloud_cover,wind_speed_10m,wind_direction_10m&wind_speed_unit=kn', 'temperature_2m'],
    sea: ['https://marine-api.open-meteo.com/v1/marine?hourly=wave_height,wave_direction,wave_period,sea_surface_temperature', 'wave_height'],
    air: ['https://air-quality-api.open-meteo.com/v1/air-quality?hourly=pm10,dust', 'pm10']};
  /* Where the wave model is asked: points of our own choosing, 3 to 5 km off the coast and about 20 km apart, all the way round. On 30 December 2026 each of them had waves in
     Open-Meteo's answer. The model's grid is 1/12 of a degree, so the answer is for the nearest cell at sea, up to 12 km away: the card names it. */
  const SEA = [['latchi', 32.42, 35.08], ['pomos', 32.62, 35.22], ['morphou', 32.88, 35.25], ['kormakitis', 32.92, 35.44], ['lapithos', 33.12, 35.40], ['kyrenia', 33.32, 35.38],
    ['amvrosios', 33.60, 35.39], ['davlos', 33.90, 35.46], ['yialousa', 34.20, 35.58], ['rizokarpaso.north', 34.42, 35.68], ['andreas', 34.62, 35.72],
    ['rizokarpaso.south', 34.48, 35.50], ['galinoporni', 34.28, 35.44], ['bogazi', 34.00, 35.30], ['famagusta', 34.05, 35.13], ['greco', 34.11, 35.02], ['ayia-napa', 33.98, 34.95],
    ['larnaca.bay', 33.75, 34.94], ['larnaca', 33.68, 34.90], ['kiti', 33.62, 34.78], ['zygi', 33.34, 34.69], ['limassol', 33.07, 34.64], ['gata', 33.03, 34.52],
    ['episkopi', 32.85, 34.62], ['pissouri', 32.70, 34.62], ['kouklia', 32.50, 34.66], ['paphos', 32.38, 34.73], ['peyia', 32.33, 34.86], ['akamas.west', 32.28, 34.98],
    ['akamas', 32.27, 35.12]].map(([key, lon, lat]) => ({name: txt('sea.' + key), lon, lat, sea: true}));      // the first of each is its key in 3d/i18n/, after "sea."
  const BEAUFORT = [1, 4, 7, 11, 17, 22, 28, 34, 41, 48, 56, 64];       // the knots at which each force begins
  const HAZE = {day: [222, 184, 135], dawn: [205, 152, 106], dusk: [205, 152, 106], night: [92, 72, 54]};      // the colour of dust in the air, by the light

  const got = {weather: null, sea: null, air: null};      // each: {at: when it was answered, list: [{name, lon, lat, cell, h: the hourly values, k: Map from an hour to its place in them}]}
  let asking = false, failed = new Set(), playing = false, timer = 0, from = 0, began = 0, minute = 0, wired = false;
  let lit = '', hazed = '', ownSky, labelled = -1e9, labelsDue = 0, moved = 0, carded = null;
  const F = LAYERS.weather.forecast = {hour: 0, open: false, pace: 1, asked: 0, rounds: 0, rain: 0, haze: 0, get text() { return said.textContent; }};

  /* ---------- hours and words ---------- */
  const timeOf = k => Math.floor(Date.now() / HOUR) * HOUR + k * HOUR;      // +1 is the next full hour, as the models count
  const at = () => F.hour ? timeOf(F.hour) : null;
  const local = (t, o) => new Date(t).toLocaleString(LOCALE, {timeZone: 'Asia/Nicosia', hourCycle: 'h23', ...o});
  const clock = t => local(t, {hour: '2-digit', minute: '2-digit'}), when = t => `${local(t, {weekday: 'short'})} ${clock(t)}`;
  const bft = kn => BEAUFORT.filter(x => Math.round(kn) >= x).length;
  const amount = x => x < 10 ? nf(x, 1) : String(Math.round(x));
  const val = (e, key, t) => { const n = e?.k.get(t), v = n == null ? null : e.h[key]?.[n]; return typeof v === 'number' && Number.isFinite(v) ? v : null; };
  const km = (a, c) => Math.hypot((a.lon - c.lng) * 91.2, (a.lat - c.lat) * 110.9);      // good enough at 35° north
  const nearest = (kind, t, c, reach) => {      // the nearest place of that kind that has a value for the hour
    let best = null, far = reach;
    for (const e of got[kind]?.list || []) { const d = km(e, c); if (d <= far && val(e, ASK[kind][1], t) != null) { best = e; far = d; } }
    return best;
  };
  const covered = t => !!got.weather?.list.some(e => val(e, 'temperature_2m', t) != null);

  /* ---------- asking Open-Meteo ---------- */
  const read = (answer, list) => {
    const all = [answer].flat();                  // one place comes alone, several come in a list
    if (all.length !== list.length) throw Error('places');
    return all.map((x, i) => { if (!Array.isArray(x?.hourly?.time)) throw Error('hours'); return {name: list[i].name, lon: list[i].lon, lat: list[i].lat, north: list[i].north, cell: [num(x.longitude), num(x.latitude)], h: x.hourly, k: new Map(x.hourly.time.map((t, n) => [t * 1000, n]))}; });
  };
  const round = async () => {
    if (asking || !F.open || document.hidden || Date.now() - F.asked < ROUND) return;
    asking = true; F.asked = Date.now(); F.rounds++; draw();
    const places = {weather: weatherPlaces().map(({name, lon, lat, north}) => ({name, lon, lat, north})), sea: SEA, air: TOWNS}, kinds = Object.keys(ASK);
    const usable = (k, list) => list.some(e => Array.from(e.k.keys()).some(t => t >= timeOf(1) && t <= timeOf(HOURS) && val(e, ASK[k][1], t) != null));
    const answers = await Promise.allSettled(kinds.map(async k => {
      const list = read(await get(`${ASK[k][0]}&latitude=${places[k].map(p => p.lat.toFixed(3))}&longitude=${places[k].map(p => p.lon.toFixed(3))}${TAIL}`), places[k]);
      if (!usable(k, list)) throw Error('no usable hours');
      return list;
    }));
    failed = new Set(kinds.filter((k, i) => answers[i].status !== 'fulfilled'));
    kinds.forEach((k, i) => { if (answers[i].status === 'fulfilled') got[k] = {at: Date.now(), list: answers[i].value}; else if (got[k] && !usable(k, got[k].list)) got[k] = null; });
    asking = false;
    if (!got.weather) { stop(); F.hour = 0; }
    apply(true);
  };

  /* ---------- what is on the page ---------- */
  const key = (text, onclick, more) => el('button', {type: 'button', textContent: text, onclick, ...more});
  const opener = key(txt('forecast.button'), () => F.open ? close(true) : open(), {id: 'forecast-open', ariaLabel: txt('forecast.label'), title: txt('forecast.label')});      // short, so that the places still fit a screen of 1024 pixels
  const player = key('▶', () => playing ? stop() : play(), {className: 'play'}), back = key(txt('light.now'), () => { set(0); input.focus(); }, {className: 'now'}), shut = key('×', () => close(true), {className: 'shut', ariaLabel: txt('forecast.close')});
  const input = el('input', {type: 'range', min: 0, max: HOURS, step: 1, value: 0, ariaLabel: txt('forecast.hour')}), hour = el('output', {textContent: txt('light.now')}), said = el('span');
  const line = el('p', {className: 'line'}, said, ' · ', el('a', {href: 'https://open-meteo.com/', target: '_blank', rel: 'noopener', textContent: 'Open-Meteo'}));
  const bar = el('section', {id: 'forecast', className: 'panel', ariaLabel: txt('forecast.label'), hidden: true}, player, input, hour, back, line, shut);
  opener.setAttribute('aria-controls', 'forecast'); opener.ariaExpanded = 'false'; if (SMALL) line.tabIndex = 0;       // on a phone the line scrolls sideways: the keyboard reaches it too
  $('#places').insertBefore(opener, $('#places').lastChild); $('#places').before(bar);
  document.head.append(el('style', {textContent: `
    #forecast{position:static;display:flex;flex-wrap:wrap;align-items:center;gap:2px 6px;width:min(640px,calc(100vw - 24px));padding:3px;pointer-events:auto}
    #forecast button{flex:none;min-width:36px;min-height:36px;padding:0 10px;border:0;border-radius:9px;background:none;white-space:nowrap}
    #forecast button:not(:disabled):not([aria-pressed=true]):hover{background:var(--panel-2)}
    #forecast button:disabled,#forecast input:disabled{opacity:.45;cursor:default}
    #forecast button[aria-pressed=true]{background:var(--accent);color:#14100a}
    #forecast .shut{font-size:20px;line-height:1}
    #forecast input{flex:1 1 140px;min-width:0;height:36px;margin:0 4px;accent-color:var(--accent);cursor:pointer}
    #forecast output{flex:none;min-width:12.5em;font:500 13px var(--mono);text-align:center}
    #forecast .line{order:9;flex:1 1 100%;margin:0;padding:2px 9px 6px;font-size:13px;overflow-wrap:anywhere;max-height:5em;overflow:auto}
    #forecast .line a{white-space:nowrap}
    #places #forecast-open[aria-expanded=true]{background:var(--panel-2);box-shadow:inset 0 0 0 1px var(--accent)}
    @media (min-width:721px){
      /* a card on the right and a tour on the left end above the slider */
      body.forecasting #card{max-height:calc(100vh - 170px - var(--top-extra,0px) - var(--forecast-height,0px) - var(--raised,0px))}
      body.forecasting #tour{bottom:calc(118px + var(--forecast-height,0px) + var(--raised,0px));max-height:calc(100vh - 196px - var(--forecast-height,0px) - var(--raised,0px))}
    }
    @media (min-width:721px) and (max-width:1240px){
      #forecast{align-self:flex-start;margin-left:calc(var(--gap) + 276px);width:min(640px,calc(100vw - var(--gap) - 288px))}      /* beside the layers, not under them */
    }
    @media (max-width:720px){
      /* one line above the places: play, the slider, the words (they scroll sideways), close. The left end of the slider is "Now" */
      #forecast{flex-wrap:nowrap;gap:4px;width:calc(100vw - 24px)}
      #forecast output,#forecast .now{display:none}
      #forecast input{flex:0 0 clamp(84px,30vw,128px);margin:0 2px}
      #forecast .line{order:0;flex:1 1 0;min-width:0;padding:0 4px;line-height:36px;white-space:nowrap;overflow-x:auto;scrollbar-width:none}
      #forecast .line::-webkit-scrollbar{display:none}
      #side:not(.closed)~#dock #forecast,#side.finding~#dock #forecast{display:none}       /* the open list of layers and the search box need the room */
    }`}));
  new ResizeObserver(() => document.body.style.setProperty('--forecast-height', bar.offsetHeight + 'px')).observe(bar);

  const words = () => {
    const t = at(), again = txt('forecast.again', {at: clock(F.asked + ROUND)});
    if (!got.weather) return asking ? txt('forecast.loading') : failed.size ? txt('forecast.failed', {again}) : '';
    if (t == null) return txt('forecast.now');
    if (!covered(t)) return txt('forecast.short', {when: when(t), again});
    const c = map.getCenter(), w = nearest('weather', t, c, REACH), a = nearest('air', t, c, AIRY), s = nearest('sea', t, c, COAST), v = k => val(w, k, t), head = txt('forecast.head', {when: when(t)}) + ': ';
    if (!w) return head + txt('forecast.noplace', {km: REACH});
    const kn = v('wind_speed_10m'), dir = v('wind_direction_10m'), mm = v('precipitation'), cloud = v('cloud_cover'), dust = val(a, 'dust', t), way = val(s, 'wave_direction', t);
    return head + [txt('unit.c', {n: Math.round(v('temperature_2m'))}),
      kn == null ? null : fromWay(txt('forecast.wind', {kn: Math.round(kn), bft: bft(kn)}), kn >= 1 ? dir : null),
      mm == null ? null : mm > 0 ? txt('forecast.rain', {mm: amount(mm)}) : txt('forecast.norain'),
      cloud == null ? null : txt('forecast.cloud', {n: Math.round(cloud)}),
      a ? txt('forecast.pm10', {n: Math.round(val(a, 'pm10', t))}) + (dust >= 10 ? ', ' + txt('forecast.dust', {n: Math.round(dust)}) : '') : txt('forecast.pm10.none'),
      s ? fromWay(txt('forecast.waves', {m: nf(val(s, 'wave_height', t), 1)}), way) : SEA.some(p => km(p, c) <= COAST) ? txt('forecast.waves.none') : null,
      txt('forecast.near', {name: w.name})].filter(Boolean).join(' · ');
  };
  const draw = () => {
    const t = at(), text = F.open && map ? words() : '';
    document.body.classList.toggle('forecasting', F.open); bar.hidden = !F.open; opener.ariaExpanded = String(F.open);
    if (!playing || calm) input.value = F.hour;
    input.disabled = player.disabled = !got.weather;
    input.setAttribute('aria-valuetext', t == null ? txt('light.now') : txt('forecast.for', {when: when(t)}));
    hour.textContent = t == null ? txt('light.now') : txt('forecast.hourly', {when: when(t)}); back.ariaPressed = String(t == null);
    player.textContent = playing ? '❚❚' : '▶'; player.ariaLabel = txt(playing ? 'tour.pause' : 'forecast.play');
    line.setAttribute('aria-live', playing ? 'off' : 'polite');      // a screen reader is not told 24 hours in 20 seconds
    if (said.textContent !== text) said.textContent = text;
  };

  /* ---------- the sky: rain and dust at the middle of the map ---------- */
  const haze = (s, light) => {
    const [r, g, b] = HAZE[light] || HAZE.day, pale = k => `rgb(${[r, g, b].map(x => Math.round(x + (255 - x) * k))})`;
    // never quite opaque: Mapbox takes a label away where the fog covers nine tenths, and the weather labels must stay
    return {color: `rgba(${r},${g},${b},${(.55 + .3 * s).toFixed(2)})`, 'high-color': pale(light === 'night' ? 0 : .15), 'space-color': pale(light === 'night' ? 0 : .3), 'horizon-blend': +(.1 + .25 * s).toFixed(2),
      range: [+(1 - 2 * s).toFixed(2), +(8.5 - 5 * s).toFixed(2)], 'star-intensity': 0};
  };
  const sky = () => {
    if (!ready) return;
    const t = at(), c = map.getCenter(), mm = t == null ? 0 : val(nearest('weather', t, c, REACH), 'precipitation', t) ?? 0, pm = t == null ? 0 : val(nearest('air', t, c, AIRY), 'pm10', t) ?? 0;
    const fall = mm > .1 ? mm < 1 ? .45 : mm < 4 ? .75 : 1 : 0;          // three strengths, so that not every hour sets the rain anew
    if (fall !== F.rain) {
      F.rain = fall;
      if (!calm) try { map.setRain?.(fall ? {...RAIN, intensity: fall} : null); } catch { /* rain is experimental in Mapbox: the line of text says it all the same */ }      // with reduced motion nothing falls
    }
    const thick = pm >= DUSTY ? Math.max(.05, Math.round(Math.min(1, (pm - DUSTY) / (THICK - DUSTY)) ** .6 * 20) / 20) : 0, now = thick ? thick + preset() : '';      // quickly thicker at first: a day of 120 µg/m³ is a dust day to the eye. In 20 steps
    if (now !== hazed) {
      try {
        if (thick && !hazed) ownSky = map.getFog();                      // Mapbox's own sky, kept in memory only, to put it back
        map.setFog(thick ? haze(thick, preset()) : ownSky ?? null);
      } catch (e) { console.warn('Map: haze', e); }
      hazed = now; F.haze = thick;
    }
  };

  /* ---------- the labels and the cards ---------- */
  const measured = SOURCES.weather[0];
  SOURCES.weather[0] = () => {
    const out = measured(), t = at();              // the readings, and the row as it is for the present
    if (t == null) return [out[0], collection([])];
    const fc = txt('forecast.mark', {at: clock(t)}), v = (e, k) => val(e, k, t);
    const land = (got.weather?.list || []).filter(e => v(e, 'temperature_2m') != null).map(e => ({name: e.name, lon: e.lon, lat: e.lat, north: e.north, own: false, forecast: t,
      now: {t: v(e, 'temperature_2m'), rh: v(e, 'relative_humidity_2m'), rain: v(e, 'precipitation'), cloud: v(e, 'cloud_cover'), wind: v(e, 'wind_speed_10m'), dir: v(e, 'wind_direction_10m'), at: t}}));
    const sea = (got.sea?.list || []).filter(e => v(e, 'wave_height') != null).map(e => ({name: e.name, lon: e.lon, lat: e.lat, sea: true, own: false, forecast: t, cell: e.cell,
      now: {high: v(e, 'wave_height'), dir: v(e, 'wave_direction'), period: v(e, 'wave_period'), water: v(e, 'sea_surface_temperature'), at: t}}));
    Object.assign(LAYERS.weather, {items: [...land, ...sea], at: null, note: txt(land.length ? 'forecast.note' : 'forecast.note.none', {when: when(t)})});
    return [collection(land.map((s, i) => feature('Point', [s.lon, s.lat], {i, name: s.name, text: Math.round(s.now.t) + '°', fc, own: false, windy: s.now.wind >= 3 && s.now.dir != null, rank: s.north || MAIN.test(s.name) ? 0 : 1, way: ((s.now.dir || 0) + 180) % 360}))),
      collection(sea.map((s, i) => feature('Point', [s.lon, s.lat], {i: land.length + i, name: s.name, text: txt('forecast.waves', {m: nf(s.now.high, 1)}), fc})))];
  };
  SOURCES.weather.push('forecast-sea'); LAYERS.weather.ids.push('forecast-sea');
  const f = (x, unit) => x == null ? null : txt('unit.' + unit, {n: nf(x)}), source = kind => `Open-Meteo, ${txt('forecast.model.' + kind)}, CC BY 4.0`, NOT = txt('forecast.not');
  const present = CARDS.weather;
  CARDS.weather = s => {
    const x = s.now, t = s.forecast;
    if (s.sea) card(s.name, txt('forecast.sea.kind', {when: when(t)}), [[txt('fact.waves'), fromWay(txt('unit.m', {n: nf(x.high, 1)}), x.dir)], [txt('fact.period'), f(x.period, 's')], [txt('fact.water'), f(x.water, 'c')],
      [txt('fact.forecast.for'), utc(t)], [txt('fact.grid'), s.cell[0] != null && s.cell[1] != null ? txt('coords', {lat: nf(s.cell[1], 2), lon: nf(s.cell[0], 2)}) : null], [txt('fact.loaded'), got.sea ? ago(got.sea.at) : null], [txt('fact.source'), source('wave')]], NOT + ' ' + txt('forecast.sea.text'));
    else if (t) card(s.name, txt('forecast.weather.kind', {when: when(t)}), [[txt('fact.temperature'), f(x.t, 'c')], [txt('fact.wind'), x.wind == null ? null : fromWay(txt('forecast.knots', {n: Math.round(x.wind), bft: bft(x.wind)}), x.wind >= 1 ? x.dir : null)],
      [txt('fact.rain'), x.rain == null ? null : x.rain > 0 ? txt('forecast.rain.hour', {mm: amount(x.rain)}) : txt('word.none')], [txt('fact.cloud'), f(x.cloud, 'percent')], [txt('fact.humidity'), f(x.rh, 'percent')], [txt('fact.forecast.for'), utc(t)],
      [txt('fact.loaded'), got.weather ? ago(got.weather.at) : null], [txt('fact.source'), source('weather')]], NOT);
    else present(s);
    carded = [s.name, $('#card .kind')?.textContent];
  };
  if (FINDS.weather) { const kind = FINDS.weather.kind; FINDS.weather.kind = s => s.forecast ? txt(s.sea ? 'forecast.find.sea' : 'forecast.find.weather', {when: when(s.forecast)}) : typeof kind === 'function' ? kind(s) : kind; }
  /* An open weather card goes with the slider: the same place at the new hour. */
  const follow = () => {
    if (!carded || $('#card').hidden || $('#card h2')?.textContent !== carded[0] || $('#card .kind')?.textContent !== carded[1]) { carded = null; return; }
    const s = LAYERS.weather.items.find(x => x.name === carded[0]), held = $('#card').contains(document.activeElement);
    if (!s) { $('#card').hidden = true; carded = null; return; }
    CARDS.weather(s); if (held) $('#card .close').focus();
  };
  /* The labels are handed to the map at most once a second, as the rule for every layer says. While it plays an hour lasts 0.83 s, so a label can be a moment behind the
     slider: it carries its own hour. */
  const labels = () => {
    clearTimeout(labelsDue);
    const wait = labelled + 1000 - performance.now();
    if (wait > 0) { labelsDue = setTimeout(labels, wait); return; }
    labelled = performance.now();
    if (ready) { refresh('weather'); follow(); wet(); }      // wet(): back at "Now" the readings are on the map again, and their rain falls
  };

  /* ---------- the slider ---------- */
  const apply = (fresh) => {
    const t = at(), was = shown;
    shown = t;                                    // the page's light and the clocks of the buses and cars read it
    if (was !== t) document.dispatchEvent(new Event('forecast-time'));
    if (ready) {
      if (t != null && raining) { raining = false; try { map.setRain?.(null); } catch { /* no rain in this Mapbox */ } }      // the rain of now ends; wet() lets it fall again at "Now"
      sky();
      if ((was == null) !== (t == null) || preset() !== lit) { light(); lit = preset(); }      // light() also draws the buttons of "Time of day" and, at "Now", calls wet()
      if (fresh || was !== t) labels();
    }
    draw();
  };
  const set = (k, go) => {
    if (!go) stop();
    k = Math.max(0, Math.min(HOURS, Math.round(k)));
    if (k && !got.weather) k = 0;
    if (k !== F.hour) { F.hour = k; apply(); } else draw();
  };
  F.set = k => set(k);
  const frame = () => {
    if (!playing) return;
    const p = Math.min(HOURS, from + (performance.now() - began) / (PLAY * F.pace) * HOURS), k = Math.floor(p + 1e-6);
    if (!calm) input.value = p;                   // the thumb glides; with reduced motion it steps with the hour
    if (k !== F.hour) { F.hour = k; apply(); }
    if (p >= HOURS) return stop();
    timer = calm ? setTimeout(frame, PLAY * F.pace / HOURS) : requestAnimationFrame(frame);
  };
  const play = () => {
    if (playing || !got.weather) return;
    if (F.hour >= HOURS) set(0);
    playing = true; from = F.hour; began = performance.now(); input.step = calm ? 1 : .01;
    draw(); frame();
  };
  const stop = () => {
    if (!playing) return;
    playing = false; calm ? clearTimeout(timer) : cancelAnimationFrame(timer); input.step = 1;
    draw();
  };
  const tick = () => {                               // once a minute while it is open: a new round when one is due, and the hours move on with the clock
    if (!F.open || document.hidden) return;
    round();
    if (F.hour && at() !== shown) apply(); else draw();
  };
  const open = () => {
    F.open = true; minute ||= setInterval(tick, 60000);
    draw(); round();
    (input.disabled ? shut : input).focus();
  };
  const close = (focus) => {
    stop(); F.hour = 0; apply(); F.open = false; draw();
    if (focus) opener.focus();
  };
  input.oninput = () => set(+input.value);
  bar.onkeydown = e => { if (e.key === 'Escape') close(true); };
  $('#light').addEventListener('click', e => { if (F.hour && e.target.closest('button')) set(0); }, true);      // a time of day chosen by hand: the slider goes back to "Now" first
  document.addEventListener('visibilitychange', () => document.hidden ? stop() : tick());
  if (LAYERS.buses) LAYERS.buses.now = () => shown ?? Date.now();          // the buses drive by timetable at the hour of the slider, and their row says so
  if (LAYERS.cars) LAYERS.cars.now = () => shown ?? Date.now();            // as many cars as that hour of the day has

  EXTRAS.push((add, css) => {
    add({id: 'forecast-sea', slot: null, type: 'symbol', source: 'forecast-sea', minzoom: 8.6, layout: {'icon-image': 'pill-forecast', 'icon-text-fit': 'both', 'text-font': ['DIN Pro Medium', 'Arial Unicode MS Regular'],
      'text-field': ['format', ['get', 'text'], {}, ['concat', '\n', ['get', 'fc']], {'font-scale': .82}], 'text-size': 12}, paint: {'text-color': css('--accent'), 'text-emissive-strength': 1, 'icon-emissive-strength': 1}});
    F.rain = 0; F.haze = 0; hazed = ''; ownSky = undefined; lit = preset();      // a new look has its own sky: rain and haze are set again
    sky();
    if (wired) return;
    wired = true;
    for (const type of ['mousedown', 'touchstart', 'wheel']) map.on(type, stop);      // touching the map stops the play
    map.getCanvas().addEventListener('keydown', stop);
    map.on('move', () => { if (!F.hour || performance.now() - moved < 500) return; moved = performance.now(); sky(); draw(); });      // the middle of the map is another place now
    map.on('moveend', () => { if (F.open) { sky(); draw(); } });
  });
});
