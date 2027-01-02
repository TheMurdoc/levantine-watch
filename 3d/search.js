/* The search box. It finds the places in 3d/places.json (OpenStreetMap, made by tools/places.py) and whatever the layers hold: ships,
   aircraft, cameras, stations, road reports. Another feature adds its own things with one line, see FINDS in cyprus-3d.html.
   Nothing is asked from a search service: all names are in the page. */
worded(() => {
  // a kind of place: its word, and the zoom to see it from. A town from farther away than a castle.
  const KINDS = {city: [txt('place.kind.city'), 12.5], town: [txt('place.kind.town'), 13.5], village: [txt('place.kind.village'), 14.8], hamlet: [txt('place.kind.hamlet'), 15.2], suburb: [txt('place.kind.suburb'), 14.8], quarter: [txt('place.kind.quarter'), 15.2], airport: [txt('place.kind.airport'), 13.5], harbour: [txt('place.kind.harbour'), 15.5],
    castle: [txt('place.kind.castle'), 16.6], monastery: [txt('place.kind.monastery'), 16.6], ancient: [txt('place.kind.ancient'), 16.3], beach: [txt('place.kind.beach'), 15.5], cape: [txt('place.kind.cape'), 14], peak: [txt('place.kind.peak'), 13.5]};
  const ORDER = Object.keys(KINDS), MOST = 8;
  // what the layers of the page hold. They come after the places, in this order.
  FINDS.ships ??= {kind: v => typeof v.type === 'number' ? shipType(v.type) : v.type || txt('kind.ship'), zoom: 13.5, names: v => [(v.name || '').replaceAll('_', ' '), v.mmsi]};
  FINDS.aircraft ??= {kind: f => txt(f.mil ? 'kind.aircraft.mil' : 'kind.aircraft'), zoom: 9.5, pitch: 45, names: f => [f.callsign, f.reg, f.hex]};
  FINDS.weather ??= {kind: s => txt(s.own ? 'weather.station' : 'search.weather.model'), zoom: 13, names: s => [s.name]};
  FINDS.air ??= {kind: txt('air.station'), zoom: 14, names: s => [s.name]};
  FINDS.cameras ??= {kind: c => txt(c.kind === 'cctv' ? 'camera.cctv.short' : 'camera.speed'), zoom: 16.5, names: c => [c.name, c.other, c.number]};
  FINDS.roads ??= {kind: r => txt(REPORTS[r.type][0]), zoom: 16, names: r => [r.name]};

  /* Accents and capitals do not matter: "Λευκωσία", "Lefkoşa", "lefkosa" and "Nicosia" are compared as "λευκωσια", "lefkosa", "lefkosa" and "nicosia". */
  const fold = s => String(s ?? '').toLowerCase().replaceAll('ı', 'i').normalize('NFD').replace(/\p{M}/gu, '').replaceAll('ς', 'σ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  // Greek in Latin letters, as on the road signs (ELOT 743), so that "lefkosia" and "lemesos" find their towns too
  const LETTERS = {α: 'a', β: 'v', γ: 'g', δ: 'd', ε: 'e', ζ: 'z', η: 'i', θ: 'th', ι: 'i', κ: 'k', λ: 'l', μ: 'm', ν: 'n', ξ: 'x', ο: 'o', π: 'p', ρ: 'r', σ: 's', τ: 't', υ: 'y', φ: 'f', χ: 'ch', ψ: 'ps', ω: 'o'};
  const latin = s => s.replace(/ου/g, 'ou').replace(/([αεη])υ(?=[θκξπστφχψ ]|$)/g, (m, a) => LETTERS[a] + 'f').replace(/([αεη])υ/g, (m, a) => LETTERS[a] + 'v').replace(/γ(?=[γξχ])/g, 'n').replace(/(^| )μπ/g, '$1b').replace(/[α-ω]/g, c => LETTERS[c] ?? c);
  const keys = names => [...new Set(names.map(fold).flatMap(k => /[α-ω]/.test(k) ? [k, latin(k)] : [k]).filter(Boolean))];
  // how well a name fits what was typed: 0 the whole name, 1 its start, 2 the start of a word in it, 3 every typed word starts one of its words, 4 somewhere inside
  const fit = (key, q, words) => key === q ? 0 : key.startsWith(q) ? 1 : key.includes(' ' + q) ? 2 : words.length > 1 && words.every(w => key.startsWith(w) || key.includes(' ' + w)) ? 3 : q.length > 2 && key.includes(q) ? 4 : 9;

  let places = [], asked = false, lost = false, found = [], active = 0, open = false, pin = null, due = 0;
  let loading = false, searching = false, pending = false, moved = false;
  const phone = () => matchMedia('(max-width:720px)').matches;
  const input = el('input', {id: 'q', type: 'text', role: 'combobox', autocomplete: 'off', spellcheck: false, enterKeyHint: 'go', placeholder: txt('search.placeholder')});
  const list = el('ul', {id: 'found', role: 'listbox', ariaLabel: txt('search.found.label'), hidden: true}), note = el('p', {className: 'tell quiet', role: 'status'});
  const credit = el('p', {className: 'tell', hidden: true}, txt('places.label') + ': ', el('a', {href: 'https://www.openstreetmap.org/copyright', target: '_blank', rel: 'noopener', textContent: txt('credit.osm')}), ', ODbL');
  const box = el('div', {id: 'search', role: 'search'}, el('label', {htmlFor: 'q', className: 'quiet', textContent: txt('search.label')}), input, list, note, credit);
  const button = el('button', {id: 'find', textContent: txt('search.button'), onclick: () => $('#side').classList.contains('finding') ? shut() : begin()}), tools = el('div', {id: 'tools'});
  input.setAttribute('aria-controls', 'found'); input.setAttribute('aria-autocomplete', 'list'); input.setAttribute('autocapitalize', 'off'); button.setAttribute('aria-controls', 'search');
  document.head.append(el('style', {textContent: `
    #search{margin:0 0 6px}
    #search input{width:100%;min-height:40px;padding:0 10px;border:1px solid var(--line);border-radius:8px;background:var(--bg)}
    #search input::placeholder{color:var(--dim)}
    #found{list-style:none;margin:4px -8px 0;padding:0}
    #found li{min-height:40px;padding:4px 8px;border-radius:8px;cursor:pointer}
    #found li[aria-selected=true]{background:var(--panel-2);box-shadow:inset 3px 0 var(--accent)}
    #found b{display:block;font-weight:500;overflow-wrap:anywhere}
    #found small,#search .tell{display:block;color:var(--dim);font-size:12px;overflow-wrap:anywhere}
    #search .tell{margin:6px 0 0}
    .quiet{position:absolute!important;width:1px;height:1px;margin:0!important;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
    #find{display:none}
    @media (max-width:720px){
      #tools{position:absolute;top:0;right:0;display:flex}
      #side h1{margin-right:calc(var(--tools,0px) - 6px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}       /* a long title in another language ends before the two buttons */
      #tools button{outline-offset:-3px}
      #tools #fold{position:static;padding:0 8px 0 6px}
      #find{display:block;min-height:40px;padding:0 6px;border:0;background:none;color:var(--accent);font-weight:500}
      #search{display:none;margin:8px 0 2px}
      #side.finding #search{display:block}
      /* Leave room for the dock including two lines of ship credit at 320px (38px), for what our own credits are higher than that (--credit: every layer that is on
         and has a credit makes the line longer), and for the map's credits when they are open: every layer adds a line to them. */
      #side.finding{max-height:calc(100vh - max(148px, var(--credits, 0px) + 34px) - max(0px, var(--credit, 38px) - 38px) - env(safe-area-inset-bottom))}
      #side.finding~#top{display:none}
      #search input{min-height:44px;font-size:16px}
    }
    @media (max-width:360px){ #side h1{font-size:15px} #find{padding:0 4px} #tools #fold{padding:0 5px 0 3px} }       /* the Greek words for search and layers are long */`}));
  $('.layers').before(box); $('#fold').before(tools); tools.append(button, $('#fold'));
  new ResizeObserver(() => $('#side').style.setProperty('--tools', tools.offsetWidth + 'px')).observe(tools);       // how wide the two buttons are in this language: the title ends before them

  async function load() {                           // the places come when somebody first wants to search, not with the page
    if (asked) return;
    asked = loading = true; lost = false;
    try { places = (await get('3d/places.json')).map(p => ({place: p, name: named(p.n), keys: keys(Object.values(p.n)), order: ORDER.indexOf(p.k)})).filter(p => p.order >= 0); }
    catch { lost = true; asked = false; }
    loading = false;
    update();
  }
  function cancel() { searching = pending = moved = false; }
  function update() {
    if (!searching || document.activeElement !== input) return;
    const selected = moved && found[active];
    search(selected);
    if (pending && !loading) { pending = false; if (open) choose(found[active]); }
  }
  document.addEventListener('layers-refreshed', update);
  const folded = new WeakMap();                     // a thing keeps its keys while its names stay the same: thousands of bus stops are folded once, not at every letter
  function everything() {                           // what the layers hold right now
    return Object.entries(FINDS).flatMap(([k, f], n) => (f.items?.() || LAYERS[k]?.items || []).flatMap(item => {
      const names = [f.names(item)].flat().filter(x => x != null && x !== '').map(String);
      if (!names.length || !Number.isFinite(item.lon) || !Number.isFinite(item.lat)) return [];
      const text = names.join('\n'); let known = folded.get(item);
      if (known?.text !== text) folded.set(item, known = {text, keys: keys(names)});
      return [{layer: k, item, name: names[0], keys: known.keys, order: 100 + (f.order ?? n)}];
    }));
  }
  // Search a shared place under all its spellings, but open the landmark, not a second marker and a plain place card.
  function combined() {
    const layers = everything(), landmarks = layers.filter(x => x.layer === 'landmarks');
    if (!landmarks.length) return [...places, ...layers];
    const at = new Map(landmarks.map(x => [x.item.c.join(), x]));
    const separate = places.filter(p => {
      const {c, k} = p.place;
      // The grounds and building can have different centres. Require a shared name too in that case.
      const l = at.get(c.join()) || (['castle', 'ancient', 'monastery'].includes(k) && landmarks.find(x =>
        Math.hypot((x.item.lon - c[0]) * .82, x.item.lat - c[1]) < 60 * METRE && p.keys.some(key => x.keys.includes(key))));
      if (!l) return true;
      l.keys = [...new Set([...l.keys, ...p.keys])]; l.order = Math.min(l.order, p.order); l.osm = true;
      return false;
    });
    return [...separate, ...layers];
  }
  function search(selected) {
    const q = fold(input.value), words = q.split(' ');
    searching = !!q;
    found = !q ? [] : combined().map(x => ({...x, fit: Math.min(...x.keys.map(k => fit(k, q, words)))})).filter(x => x.fit < 9)
      .sort((a, b) => a.fit - b.fit || a.order - b.order || a.name.length - b.name.length || a.name.localeCompare(b.name)).slice(0, MOST);
    active = selected ? Math.max(0, found.findIndex(x => x.layer === selected.layer && x.name === selected.name && x.place === selected.place)) : 0;
    draw(found.length > 0);
    note.textContent = !q ? '' : loading && !found.length ? txt('search.loading') : [found.length ? txt('search.found', {n: found.length}) : txt('search.nothing'), lost ? txt('search.lost') : ''].filter(Boolean).join('. ');
    note.classList.toggle('quiet', found.length > 0 && !lost);
  }
  /* For a feature that needs a place by its name (the journeys of 3d/journey.js): what the box would find, as {name, words, lon, lat}. Nothing is opened, and the map does
     not move. `without` names layers of FINDS that are left out. */
  SEARCH.find = async (text, most = 6, without = []) => {
    if (!asked) await load(); while (loading) await new Promise(r => setTimeout(r, 50));
    const q = fold(text), parts = q.split(' ');
    return !q ? [] : combined().filter(x => x.place || !without.includes(x.layer)).map(x => ({...x, fit: Math.min(...x.keys.map(k => fit(k, q, parts)))})).filter(x => x.fit < 9)
      .sort((a, b) => a.fit - b.fit || a.order - b.order || a.name.length - b.name.length || a.name.localeCompare(b.name)).slice(0, most)
      .map(x => ({name: x.name, words: words(x), lon: x.place ? x.place.c[0] : x.item.lon, lat: x.place ? x.place.c[1] : x.item.lat}));
  };
  const words = x => x.place ? [KINDS[x.place.k][0], ...Object.values(x.place.n).filter(n => n !== x.name)].join(' · ') : [FINDS[x.layer].kind].flat().map(k => typeof k === 'function' ? k(x.item) : k).join('');
  function draw(show = open) {
    open = show && found.length > 0;
    list.replaceChildren(...found.map((x, i) => {
      const li = el('li', {id: 'found-' + i, role: 'option', onclick: () => choose(x)}, el('b', {textContent: x.name}), el('small', {textContent: words(x)}));
      li.ariaSelected = String(i === active); li.onmousedown = e => e.preventDefault();          // the box keeps the focus
      return li;
    }));
    list.hidden = !open; input.ariaExpanded = String(open); credit.hidden = !(open && found.some(x => x.place || x.osm));     // the credit shows while names from OpenStreetMap do
    if (open) { input.setAttribute('aria-activedescendant', 'found-' + active); list.children[active].scrollIntoView({block: 'nearest'}); } else input.removeAttribute('aria-activedescendant');
  }
  function fly(lon, lat, zoom, pitch = 62) {
    stopTour(); go(-1);
    const c = camera([, lon, lat, zoom, pitch, map.getBearing()]);
    if (calm) { map.jumpTo(c); map.once('idle', () => map.jumpTo(c)); } else map.flyTo({...c, duration: 4500, essential: true});      // twice, as in go()
  }
  function choose(x) {
    if (!map) return;
    cancel();
    input.value = x.name; draw(false); pin?.remove(); pin = null;
    if (x.place) {
      const {n, k, c} = x.place;
      fly(c[0], c[1], KINDS[k][1]);
      pin = new mapboxgl.Marker({color: getComputedStyle(document.documentElement).getPropertyValue('--accent').trim()}).setLngLat(c).addTo(map);
      // a single name may come from a plain `name` in Latin letters, whose language OpenStreetMap does not give: then no language is claimed
      card(x.name, KINDS[k][0], [...(Object.keys(n).length > 1 ? [[txt('lang.en'), n.en], [txt('lang.el'), n.el], [txt('lang.tr'), n.tr]] : []), [txt('fact.source'), txt('credit.osm') + ', ODbL']]);
    } else {
      const f = FINDS[x.layer], l = LAYERS[x.layer];
      if (l && !l.on) { l.on = true; l.start?.(); show(); rows(); }                             // what was asked for is shown
      fly(x.item.lon, x.item.lat, (typeof f.zoom === 'function' ? f.zoom(x.item) : f.zoom) ?? 16, f.pitch);
      (f.open || CARDS[x.layer])?.(x.item);
    }
    if (phone()) shut();
  }
  function begin() {                                // on a phone the box waits behind its button
    if (phone()) $('#card').hidden = true;
    if (phone() && !$('#side').classList.contains('closed')) $('#fold').click();
    $('#side').classList.add('finding'); button.ariaExpanded = 'true';
    input.focus(); input.select();
  }
  function shut() { cancel(); $('#side').classList.remove('finding'); button.ariaExpanded = 'false'; draw(false); if (document.activeElement === input && phone()) button.focus(); }
  input.ariaExpanded = button.ariaExpanded = 'false';
  $('#fold').addEventListener('click', () => { if (!$('#side').classList.contains('closed')) shut(); });
  input.onfocus = load;
  input.oninput = () => { cancel(); search(); };
  input.onblur = () => { cancel(); clearTimeout(due); due = setTimeout(() => { if (document.activeElement !== input) draw(false); }, 200); };
  input.onkeydown = e => {
    const n = found.length;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); pending = false; if (!open) search(); else active = (active + (e.key === 'ArrowDown' ? 1 : n - 1)) % n; moved = open; draw(true); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      if (loading && !moved && fold(input.value)) { searching = pending = true; }
      else if (open) choose(found[active]); else if (input.value.trim()) search();
    }
    else if (e.key === 'Escape') {                  // first the list, then what was typed, then on a phone the box itself
      cancel();
      if (open) draw(false);
      else if (input.value) { input.value = ''; search(); pin?.remove(); pin = null; }
      else if (phone()) shut();
    }
  };
  document.addEventListener('keydown', e => {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || $('#ask').open || e.target.closest?.('input,textarea,select,[contenteditable]')) return;
    e.preventDefault(); begin();
  });
});
