/* Tours: the button "Tour" opens a list. A tour from 3d/tours.json flies from stop to stop, circles slowly and shows the stop's text, with
   back, next, pause and stop. "Round the island" is the page's own tour of its towns, without texts.
   A tour is {title, stops: [...]}. A stop is the id of a landmark in 3d/landmarks.json, or an object with the fields of a landmark.
   - Touching the map, a place button, a search or a ride along (3d/ride.js) pauses the tour. "Continue" flies back to the stop and goes on.
   - A tour that takes the camera ends a ride along first: the two cannot both hold it.
   - While it is paused nothing moves by itself: "Back" and "Next" fly to the stop and wait there.
   - With reduced motion it jumps and does not circle.
   - On a phone a card covers the tour until it is closed, and so do the open list of layers and the search box.
   - "Read aloud" uses the browser's own voice (speechSynthesis). It is off until somebody presses it, and hidden where the browser has no voice.
   A test, or a later feature, can change the pace: LAYERS.landmarks.pace = 0.1 makes every wait ten times shorter. */
worded(() => {
  const L = LAYERS.landmarks, FLY = 6000, TURN = 3.5, WORD = 420, REST = 4000;      // a flight in ms; degrees a second; reading time for a word, and on top of that for a stop
  const button = $('#places').lastChild, voice = window.speechSynthesis;
  const pace = () => L.pace ?? 1, words = s => s.text.split(/\s+/).length;
  let tours = null, asking = null, lost = false, now = null, step = 0, timer = 0, ahead = 0, aloud = false, wired = false;      // now: {tour, i, playing, done, there}; step: every change makes what was planned before void
  let talk = 0, said = false, heard = null;       // the voice: which speech counts, whether it has finished the stop, and what happens then

  /* ---------- what is on the page ---------- */
  const menu = el('div', {id: 'tours', className: 'panel', role: 'group', ariaLabel: txt('tours.label'), hidden: true});
  const where = el('p', {className: 'where'}), title = el('h2'), body = el('div', {className: 'text'});
  const key = (text, onclick) => el('button', {type: 'button', textContent: text, onclick});
  const back = key(txt('tour.back'), () => to(now.i - 1)), next = key(txt('tour.next'), () => to(now.i + 1)), hold = key(txt('tour.pause'), () => now.done ? to(0, true) : now.playing ? pause() : to(now.i, true));
  const read = key(txt('tour.read'), () => { aloud = !aloud; hush(); draw(); if (aloud) say(stop()); if (now.playing && now.there) plan(step); });
  const panel = el('section', {id: 'tour', className: 'panel', ariaLabel: txt('places.tour'), hidden: true}, where, title, body, el('div', {className: 'keys'}, back, hold, next, read, key(txt('places.stop'), () => end(true))));
  body.setAttribute('aria-live', 'polite');
  button.setAttribute('aria-haspopup', 'true'); button.setAttribute('aria-controls', 'tours'); button.ariaExpanded = 'false';
  $('#dock').prepend(menu, panel);
  document.head.append(el('style', {textContent: `
    #tours,#tour{pointer-events:auto;width:min(460px,calc(100vw - 24px))}
    #tours{position:static;padding:4px;max-height:calc(100vh - 160px - var(--raised,0px));overflow:auto}
    #tours p{margin:6px 10px;color:var(--dim)}
    #tours button{display:block;width:100%;min-height:40px;padding:5px 10px;border:0;border-radius:8px;background:none;text-align:left}
    #tours button:hover{background:var(--panel-2)}
    #tours small{display:block;color:var(--dim);font-size:12px}
    #tour{position:static;display:flex;flex-direction:column;max-height:40vh;padding:10px 14px 12px}
    #tour .text{min-height:3em;overflow:auto;margin-bottom:8px}      /* a long text scrolls; the keys under it stay in sight */
    #tour .where{margin:0;color:var(--dim);font-size:12px}
    #tour h2{flex:none;margin:2px 0 6px;font:700 16px/1.3 var(--mono);overflow-wrap:anywhere;max-height:3.9em;overflow:auto}
    #tour .keys{display:flex;flex-wrap:wrap;gap:6px;flex:none}
    #tour .keys button{min-height:36px;padding:0 12px;border:1px solid var(--line);border-radius:9px;background:none;white-space:nowrap}
    #tour .keys button:hover{background:var(--panel-2)}
    #tour .keys button[aria-pressed=true]{background:var(--accent);border-color:var(--accent);color:#14100a}
    #tour .keys button:disabled{opacity:.45;cursor:default}
    @media (min-width:721px){
      /* beside the layers, above the places; a card on the right ends above it */
      #tour{position:fixed;left:calc(var(--gap) + 276px);bottom:calc(112px + var(--raised,0px));width:min(460px,calc(100vw - var(--gap) - 288px));max-height:calc(100vh - 190px - var(--raised,0px))}
      #tours:not([hidden])~#tour{display:none}
    }
    @media (min-width:721px) and (max-width:1160px){
      body.touring #card{max-height:calc(100vh - 200px - var(--top-extra,0px) - var(--tour-height,0px) - var(--raised,0px))}
    }
    @media (max-width:720px){
      #tour{max-height:46vh}
      #tour .keys button{padding:0 9px}
      body.touring #places,body.touring #top{display:none}       /* room for the map: the look and the time of day are back when the tour ends */
      #side:not(.closed)~#dock #tour,#side.finding~#dock #tour,#side:not(.closed)~#dock #tours,#side.finding~#dock #tours{display:none}
      body:has(#card:not([hidden])) #tour{display:none}       /* one sheet at a time: the tour is back when the card is closed */
    }`}));
  new ResizeObserver(() => document.body.style.setProperty('--tour-height', panel.offsetHeight + 'px')).observe(panel);

  /* ---------- the list of tours ---------- */
  const load = () => asking ??= Promise.all([L.load(), get('3d/tours.json')]).then(([, list]) => {
    tours = (Array.isArray(list) ? list : []).map(t => ({title: L.title(String(t?.title || '').trim()), stops: (Array.isArray(t?.stops) ? t.stops : []).map(s => typeof s === 'string' ? L.find(s) : L.ok(s) ? L.worded(s) : null).filter(Boolean)}))      // the title and a stop of its own in the page's language, where 3d/i18n/ has them
      .filter(t => t.title && t.stops.length);
    if (!tours.length) throw Error('no tour');
    lost = false;
  }).catch(() => { tours = null; asking = null; lost = true; });
  function list() {
    const row = (name, note, onclick) => el('button', {type: 'button', onclick}, name, el('small', {textContent: note}));
    menu.replaceChildren(...(tours || []).map(t => row(t.title, txt('tour.stops', {n: t.stops.length}), () => begin(t))),
      ...(tours ? [] : [el('p', {role: 'status', textContent: txt(lost ? 'tours.lost' : 'tours.loading')})]),
      row(txt('tour.island'), txt('tour.island.note'), () => { open(false); end(); tour(); button.focus(); }),
      ...(tours && L.machineTitles() ? [el('p', {textContent: txt('text.machine')})] : []));
  }
  function open(yes) {
    menu.hidden = !yes; button.ariaExpanded = String(yes);
    if (!yes) return;
    list(); menu.querySelector('button').focus();
    if (!tours) load().then(() => { if (menu.hidden) return; const held = menu.contains(document.activeElement); list(); if (held) menu.querySelector('button').focus(); });
  }
  button.onclick = () => button.textContent === txt('places.stop') ? stopTour() : open(menu.hidden);
  menu.onkeydown = e => { if (e.key === 'Escape') { open(false); button.focus(); } };
  button.addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) open(false); else if (e.key === 'ArrowUp' && !menu.hidden) { e.preventDefault(); menu.querySelector('button')?.focus(); } });
  document.addEventListener('pointerdown', e => { if (!menu.hidden && !menu.contains(e.target) && e.target !== button) open(false); });

  /* ---------- a tour ---------- */
  const stop = () => now.tour.stops[now.i];
  /* Only offer a voice in the language of the text, including an untranslated English stop. */
  const tongue = s => s?.said || 'en', voices = s => voice.getVoices().filter(v => new RegExp(`^${tongue(s)}\\b`, 'i').test(v.lang));
  const canSpeak = s => { try { return !!voice && typeof SpeechSynthesisUtterance === 'function' && voices(s).length > 0; } catch { return false; } };
  function draw() {
    if (!now) { panel.hidden = true; document.body.classList.remove('touring'); return; }
    const s = stop(), n = now.tour.stops.length;
    if (!canSpeak(s)) aloud = false;
    where.textContent = txt('tour.where', {title: now.tour.title, i: now.i + 1, n}) + (now.done ? ' · ' + txt('tour.end') : now.playing ? '' : ' · ' + txt('tour.paused'));
    if (title.textContent !== s.name || body.firstChild?.textContent !== s.text) { title.textContent = s.name; body.replaceChildren(...L.story(s)); body.scrollTop = 0; }
    if (LANG !== 'en' && s.said === 'en' && !body.querySelector('.english')) body.querySelector('.from').prepend(el('span', {className:'english', textContent: txt('text.english') + ' · '}));
    back.disabled = now.i === 0; next.disabled = now.i === n - 1;
    hold.textContent = txt(now.done ? 'tour.again' : now.playing ? 'tour.pause' : 'tour.continue');
    read.hidden = !canSpeak(s); read.ariaPressed = String(aloud);
    body.setAttribute('aria-live', aloud ? 'off' : 'polite');      // a screen reader does not speak over the voice
    panel.hidden = false; document.body.classList.add('touring');
  }
  function begin(t) {
    if (!map) return;
    open(false); stopTour();                      // the page's own tour, if it runs
    aloud = false;
    now = {tour: t, i: 0, playing: true, done: false};
    to(0, true); hold.focus();
  }
  function end(focus) {
    if (!now) return;
    now = null; step++; clearTimeout(timer); clearTimeout(ahead); hush(); draw(); map.stop();
    map.easeTo({padding: camera([0, 0, 0, 0, 0, 0]).padding, duration: calm ? 0 : 600, essential: true});       // the map's middle is no longer kept clear of the panel
    if (focus) button.focus();
  }
  function pause() {
    if (!now?.playing) return;
    now.playing = false; step++; clearTimeout(timer); clearTimeout(ahead); hush(); map.stop(); draw();
  }
  const letGo = () => { if (document.body.classList.contains('riding')) $('#ride button:last-child')?.click(); };      // the "Stop" of a ride along
  /* Go to a stop. `play` says whether the tour runs on from there; left out, it stays as it is. */
  function to(i, play = now.playing) {
    if (!now || !now.tour.stops[i]) return;
    letGo();
    Object.assign(now, {i, playing: play, done: false, there: false});
    const mine = ++step, s = stop();
    clearTimeout(timer); clearTimeout(ahead); hush(); draw(); go(-1);
    const arrive = () => {
      if (mine !== step) return;
      now.there = true;
      if (!now.playing) return;
      turn(mine); plan(mine);
    };
    if (aloud) say(s);
    travel(view(s, room()), mine, !calm, arrive);
  }
  const view = (s, padding) => { const [zoom, pitch, bearing] = s.view; return {center: s.c, zoom, pitch: Math.min(pitch, 80), bearing, padding}; };
  /* The way to a stop: a flight, or a jump with reduced motion or when `fly` is false. `arrive` runs when it is there. */
  function travel(c, mine, fly, arrive) {
    if (!fly) { map.jumpTo(c); map.once('idle', () => { if (mine === step) map.jumpTo(c); }); arrive(); }      // twice, as in go(): only then the height of the ground there is known
    else {                                        // it has arrived when the flight ends. A slow computer may draw the last picture late, so the clock alone is not asked
      map.flyTo({...c, duration: FLY * pace(), essential: true});
      const landed = () => { clearTimeout(timer); map.off('moveend', landed); arrive(); };
      map.once('moveend', landed); timer = setTimeout(landed, FLY * pace() + 4000);      // `once`: it is gone when the flight ends, and whoever counts the map's lasting listeners during a flight (the TV view's test) does not count it
    }
  }
  /* Slowly round the stop, a third of a circle at a time, until the tour moves on. `rate` is in degrees a second; `going` says whether it still turns. */
  function turn(mine, rate = TURN, going = () => now?.playing) {
    if (calm || mine !== step || !going()) return;
    map.easeTo({bearing: map.getBearing() + 120, duration: 120000 / rate, easing: t => t, essential: true});
    map.once('moveend', () => turn(mine, rate, going));
  }
  /* ---------- one place by itself, for 3d/tv.js ----------
     The tour's own way to a place and round it, for a place that is in no tour: no panel, no text, no voice. A tour that runs ends first.
     L.shot.visit(stop, fly, padding) goes to a stop ({c, view}, as in a tour): a flight if `fly`, else a jump. It resolves with true when it is there, and with false when
     something else has moved the map meanwhile. L.shot.settle() jumps there once more, for the time when the ground's height has come (a jump knows it only then).
     L.shot.turn(rate) goes round it until L.shot.leave(). */
  let shot = null;
  L.shot = {
    visit(s, fly, padding = camera([0, 0, 0, 0, 0, 0]).padding) {
      end(); stopTour(); letGo(); go(-1);
      const mine = ++step; clearTimeout(timer); shot = {mine, c: view(s, padding)};
      return new Promise(done => {
        const arrive = () => done(mine === step);
        if (!fly || calm) { map.jumpTo(shot.c); arrive(); } else travel(shot.c, mine, true, arrive);
      });
    },
    settle() { if (shot?.mine === step) map.jumpTo(shot.c); },
    turn(rate = TURN) { const mine = shot?.mine; turn(mine, rate, () => shot?.mine === mine); },
    leave() { if (shot?.mine !== step) { shot = null; return; } shot = null; step++; clearTimeout(timer); map.stop(); },
  };
  /* The stop stays in sight: on a phone above the panel and below the title, on a wide screen above the panel if that reaches under the middle of the map. */
  function room() {
    const p = camera([0, 0, 0, 0, 0, 0]).padding, box = panel.getBoundingClientRect();
    if (innerWidth <= 720) return {...p, top: 60, bottom: Math.min(innerHeight * .5, innerHeight - box.top)};
    return box.right > (p.left + innerWidth) / 2 - 60 ? {...p, bottom: Math.min(innerHeight * .5, innerHeight - box.top)} : p;
  }
  /* When the tour moves on: after the time it takes to read the text, or a moment after the voice has finished. */
  function plan(mine) {
    clearTimeout(ahead);
    const on = () => { if (mine !== step || !now?.playing) return; if (now.i < now.tour.stops.length - 1) to(now.i + 1); else { Object.assign(now, {playing: false, done: true}); step++; map.stop(); draw(); } };
    const after = ms => { clearTimeout(ahead); ahead = setTimeout(on, ms * pace()); };
    if (!aloud) return after(words(stop()) * WORD + REST);
    if (said) return after(1500);
    heard = () => after(1500);
    after(words(stop()) * WORD * 2.2 + 15000);    // a voice that never says it has finished does not hold the tour for ever
  }
  function hush() { talk++; said = false; heard = null; try { voice?.cancel(); } catch { /* no voice */ } }
  function say(s) {
    hush();
    const mine = talk;
    try {
      const own = voices(s).find(v => v.default) || voices(s)[0], form = tongue(s) === LANG ? LOCALE : 'en-GB';
      const parts = [s.name + '.', ...(s.text.match(/[^.!?]+[.!?]+/g) || [s.text])];       // sentence by sentence: some browsers cut a long speech off
      parts.forEach((text, n) => {
        const u = new SpeechSynthesisUtterance(text.trim());
        u.lang = own?.lang || form; if (own) u.voice = own;
        if (n === parts.length - 1) u.onend = () => { if (mine === talk) { said = true; heard?.(); } };
        voice.speak(u);
      });
    } catch { aloud = false; draw(); }
  }
  voice?.addEventListener?.('voiceschanged', () => { if (now) draw(); });

  // touching the map pauses; so does anything that stops the page's own tour: a place button, a search
  EXTRAS.push(() => {
    if (wired) return;
    wired = true;
    for (const type of ['mousedown', 'touchstart', 'wheel']) map.on(type, pause);
    map.on('movestart', e => { if (e.originalEvent && e.originalEvent.type !== 'resize') pause(); });      // somebody moved the map; a window that changes its size did not
    map.getCanvas().addEventListener('keydown', pause);
    $('#map .mapboxgl-ctrl-top-right')?.addEventListener('click', pause, true);      // the zoom buttons and the compass, before they move the map
  });
  document.addEventListener('tour-stopped', pause);
  panel.onkeydown = e => { if (e.key === 'Escape') end(true); };
  addEventListener('pagehide', hush);
});
