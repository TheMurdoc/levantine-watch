/* Shared bikes (task M13): the stations of nextbike Cyprus, each with as many small bikes as stand there now, up to eight. The card has the exact number.
   The source is nextbike's open feed (GBFS 2.3, licence CC0-1.0, no key): gbfs.json lists the addresses, `station_information` has the places and names,
   `station_status` how many bikes stand at each. The page asks while the layer is on: the list of addresses and the places once an hour, the numbers at most once a
   minute (the feed's own `ttl`), nothing while the tab is hidden. Numbers older than 15 minutes are not "now": the stations stay as dots, without bikes, and the row
   says how old the last numbers are. Nothing is stored. A bike that is rented or on the road is nowhere on this map: the feed has only what stands at a station.
   From zoom 13 a station is drawn with its bikes, below that as a dot. */
{
  const START = 'https://gbfs.nextbike.net/maps/gbfs/v2/nextbike_cy/gbfs.json', MINUTE = 60000, HOUR = 36e5, OLD = 15 * MINUTE, MOST = 8, COLOUR = '#7bd389';
  const L = LAYERS.bikes = {name: 'Shared bikes', on: false, ids: ['bikes-dot', 'bikes'], colour: COLOUR, items: [], failed: 0,
    thanks: a => ['Bikes: ', a('https://www.nextbike.com.cy/', 'nextbike Cyprus')], start() { turn(); },
    get note() {
      const fresh = !!counts && Date.now() - counted < OLD, bikes = this.items.reduce((a, s) => a + (s.n || 0), 0);
      return !places ? this.failed ? undefined : this.on ? 'loading' : 'nextbike Cyprus, as many as stand there now' : !this.items.length ? 'nextbike lists no station now' : !counts ? 'no numbers from nextbike: the stations only'
        : !fresh ? `the stations only: the last numbers are of ${dayOf(counted)}` : this.failed ? `${bikes} bikes ${ago(counted)}; nextbike did not answer ${ago(this.failed)}` : undefined;
    }};
  let feeds = null, places = null, placed = 0, counts = null, counted = 0;      // counted: the feed's own time of its numbers
  const number = x => typeof x === 'number' && Number.isFinite(x);
  const ask = async resume => {
    try {
      if (!places || Date.now() - placed > HOUR) {
        const list = (await get(START)).data, en = (list.en || Object.values(list)[0]).feeds, url = name => { const u = en.find(f => f.name === name)?.url; if (!/^https:\/\/gbfs\.nextbike\.net\//.test(u || '')) throw Error('no address for ' + name); return u; };
        feeds = {places: url('station_information'), now: url('station_status')};
        if (!await resume()) return;
        const stations = (await get(feeds.places)).data.stations;
        if (!Array.isArray(stations)) throw Error('not a list');
        places = stations.filter(s => s && number(s.lat) && number(s.lon) && near(s.lon, s.lat) && s.station_id != null).map(s => ({id: String(s.station_id), name: String(s.name || 'Station'), code: s.short_name ? String(s.short_name) : '', lon: s.lon, lat: s.lat, room: number(s.capacity) ? s.capacity : null}));
        placed = Date.now();
      }
      if (!await resume()) return;
      const status = await get(feeds.now), list = status.data.stations;
      if (!Array.isArray(list)) throw Error('not a list');
      counts = new Map(list.filter(s => s && number(s.num_bikes_available)).map(s => [String(s.station_id), s]));
      counted = number(status.last_updated) && status.last_updated > 0 && status.last_updated * 1000 <= Date.now() ? status.last_updated * 1000 : 0;
      if (!counted) counts = null;
      Object.assign(L, {failed: 0, lost: false});
    } catch { L.failed = Date.now(); L.lost = !places; }
    if (ready) refresh('bikes'); else rows();
  };
  const turn = again(L, MINUTE, ask);
  SOURCES.bikes = [() => {
    const fresh = !!counts && Date.now() - counted < OLD;
    L.items = (places || []).map(p => {
      const s = counts?.get(p.id), at = number(s?.last_reported) ? s.last_reported * 1000 : counted;
      const current = fresh && s && at <= Date.now() && Date.now() - at < OLD;
      const valid = n => Number.isSafeInteger(n) && n >= 0;
      return {...p, n: current && valid(s.num_bikes_available) ? s.num_bikes_available : null, free: current && valid(s.num_docks_available) ? s.num_docks_available : null,
        shut: !!current && s.is_renting === false, gone: !!s && s.is_installed === false, at};
    }).filter(s => !s.gone);
    Object.assign(L, {count: places ? L.items.length : '', at: fresh && !L.failed ? counted : null});
    return [collection(L.items.map((s, i) => feature('Point', [s.lon, s.lat], {i, name: s.name, icon: s.n == null ? 'bikes-unknown' : 'bikes-' + Math.min(MOST, s.n), text: s.n > MOST ? String(s.n) : '', has: s.n == null ? -1 : Math.min(1, s.n)})))];
  }, 'bikes'];
  CARDS.bikes = s => card(s.name, 'Shared bike station, nextbike', [['Bikes there', s.n == null ? 'not known now' : String(s.n)], ['Free places', s.free != null && s.room ? `${s.free} of ${s.room}` : null], ['Station', s.code], ['Renting', s.shut ? 'not renting now' : null],
    ['Reported', s.n == null ? null : ago(s.at)], ['Source', 'nextbike Cyprus, open feed (GBFS), CC0']], s.n == null ? 'The last numbers are too old to show.' : 'Bikes that stand at the station. A bike on the road is not on this map.');
  FINDS.bikes = {kind: s => s.n == null ? 'Shared bike station' : `Shared bike station, ${s.n} bike${s.n === 1 ? '' : 's'}`, zoom: 16.5, names: s => [s.name, s.code]};

  /* The pictures: a plate with n small bikes, four to a row. Drawn here, as all icons of the page are. */
  const PEN = {willReadFrequently: true};
  const bike = (g, x, y) => {
    g.save(); g.translate(x, y); g.lineWidth = 2.2; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#10261a';
    for (const cx of [-7, 7]) { g.beginPath(); g.arc(cx, 4, 5, 0, 2 * Math.PI); g.stroke(); }
    g.beginPath(); g.moveTo(-7, 4); g.lineTo(-2, -4); g.lineTo(5, -4); g.lineTo(7, 4); g.moveTo(-2, -4); g.lineTo(1, 4); g.lineTo(5, -4); g.moveTo(-4, -7); g.lineTo(-1, -7); g.moveTo(5, -4); g.lineTo(4, -8); g.lineTo(7, -8); g.stroke();
    g.restore();
  };
  const plate = n => {
    const across = Math.max(1, Math.min(4, n)), down = n > 4 ? 2 : 1, w = across * 28 + 12, h = down * 24 + 12, g = el('canvas', {width: w, height: h}).getContext('2d', PEN);
    g.beginPath(); g.roundRect(2, 2, w - 4, h - 4, 9); g.fillStyle = n > 0 ? COLOUR : 'rgba(16,24,32,.85)'; g.fill(); g.strokeStyle = n > 0 ? 'rgba(8,14,22,.85)' : COLOUR; g.lineWidth = 3; g.stroke();
    if (n > 0) for (let i = 0; i < n; i++) bike(g, 6 + 14 + (i % 4) * 28, 6 + 12 + Math.floor(i / 4) * 24);
    else { g.fillStyle = g.strokeStyle = COLOUR; g.font = '700 17px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n === 0 ? '0' : '?', w / 2, h / 2 + 1); }
    return g.getImageData(0, 0, w, h);
  };
  L.plate = plate;
  EXTRAS.push((add, css) => {
    for (let n = 0; n <= MOST; n++) map.hasImage('bikes-' + n) || map.addImage('bikes-' + n, plate(n), {pixelRatio: 2});
    map.hasImage('bikes-unknown') || map.addImage('bikes-unknown', plate(-1), {pixelRatio: 2});
    add({id: 'bikes-dot', type: 'circle', source: 'bikes', maxzoom: 13, paint: {'circle-radius': ['interpolate', ['linear'], ['zoom'], 8, 1.6, 13, 4.5], 'circle-color': ['case', ['>', ['get', 'has'], 0], COLOUR, css('--bg')],
      'circle-stroke-color': ['case', ['>', ['get', 'has'], 0], css('--bg'), COLOUR], 'circle-stroke-width': 1, 'circle-emissive-strength': 1}});
    add({id: 'bikes', type: 'symbol', source: 'bikes', minzoom: 13, layout: {'icon-image': ['get', 'icon'], 'icon-size': ['interpolate', ['linear'], ['zoom'], 13, .55, 16, 1], 'icon-allow-overlap': true, 'icon-ignore-placement': true,
      'text-field': ['step', ['zoom'], '', 15, ['get', 'text']], 'text-font': ['DIN Pro Medium', 'Arial Unicode MS Regular'], 'text-size': 12, 'text-offset': [0, 1.5], 'text-anchor': 'top', 'text-optional': true},
      paint: {'text-color': css('--ink'), 'text-halo-color': css('--bg'), 'text-halo-width': 1.2, 'text-emissive-strength': 1, 'icon-emissive-strength': 1}});
  });
  rows();
}
