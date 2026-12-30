/* How smooth the map is, and what it gives up when it is not. docs/cyprus-3d/SPEC.md says how another feature uses this.
   SPEED counts real pictures of the map while it moves: the time from one to the next, as the browser reports it. While the map stands still nothing runs here at all.
   Pictures during a flight or a zoom are left out: they are slow because new tiles come in, on any computer.
   When a picture takes longer than 40 ms, typically, over two seconds of movement, the page leaves one thing out, the cheapest loss first:
     1 the shadows of the houses   2 the farther houses (4 in 10 stay)   3 Mapbox's own landmark models while the map moves   4 some sharpness (fewer pixels)   5 our own landmark models
   It never puts anything back by itself, so nothing comes and goes in turns. The next visit starts one step better than this one ended.
   "Quality" decides: automatic (as above), high (everything, whatever it costs), low (steps 1 to 4 from the start, and no further). The choice is kept in this browser, if it allows that.
   Nothing here ends a ride along or a tour. */
const SPEED = {level: 0, quality: 'automatic', frame: null, lost: 0};
{
  const SLOW = 40, SPAN = 2000, LEAST = 8, REST = 1000, BACK = 1000, LOW = 4, LAST = 5, CHOICES = ['automatic', 'high', 'low'];
  const LEFT = ['', 'the shadows of the houses', 'the farther houses', 'Mapbox\u2019s landmarks while the map moves', 'some sharpness', 'our own landmark models'];
  const all = HOUSES.most, within = n => Math.max(0, Math.min(LAST, Math.round(n) || 0));
  const chosen = kept.get('quality');
  SPEED.quality = CHOICES.includes(chosen) ? chosen : 'automatic';
  SPEED.level = SPEED.quality === 'high' ? 0 : SPEED.quality === 'low' ? LOW : within((+kept.get('quality-step') || 0) - 1);
  Object.defineProperty(SPEED, 'share', {get: () => [1, 1, .5, .5, .25, .25][SPEED.level]});       // how much of a decoration (cars, trees) there is room for

  /* ---------- counting ---------- */
  let frames = [], span = 0, rest = 0, since = 0, watching = false, moved = false, still = 0, last = 0, skip = true, wired = false;
  const typical = a => [...a].sort((x, y) => x - y)[a.length >> 1];
  /* One picture took `ms`. The loop below calls this; a test may call it too. */
  SPEED.count = ms => {
    if (rest > 0) { rest -= ms; return; }           // right after a change the map has work to do that says nothing about how it runs from now on
    const crossing = span < SPAN && span + ms >= SPAN;
    frames.push(ms); span += ms;
    while (frames.length > LEAST && span - frames[0] >= SPAN) span -= frames.shift();       // the last two seconds of movement, and never fewer than eight pictures
    if (frames.length < LEAST || (++since < 5 && !crossing)) return;
    since = 0; SPEED.frame = typical(frames);       // the one in the middle: a single long stop for new tiles does not count as slowness
    if (span >= SPAN && SPEED.frame > SLOW && SPEED.quality === 'automatic' && SPEED.level < LAST) to(SPEED.level + 1);
    say();
  };
  const tick = t => {
    const ms = t - last; last = t;
    if (moved && !skip && !map.isZooming()) SPEED.count(ms);       // not in a flight or a zoom: then the map is busy with new tiles, and leaving things out would not help
    skip = false; still = moved ? 0 : still + 1; moved = false;
    if (still < 4) requestAnimationFrame(tick); else watching = false;       // the map stands still: stop looking
  };
  /* Something on the map moved in this picture. The map says so itself when its camera moves; a feature that moves things on a still map says so here. */
  SPEED.moved = () => { moved = true; if (!watching) { watching = true; skip = true; still = 0; requestAnimationFrame(tick); } };
  Object.defineProperty(SPEED, 'watching', {get: () => watching});
  document.addEventListener('visibilitychange', () => { skip = true; });     // the time in the background was not a picture

  /* ---------- giving up, one thing at a time ---------- */
  let fewer = false, shown = true, going = false, back = 0, lowered = false, sizing = false;
  const landmarks = on => {                         // Mapbox's own models of well-known buildings. The satellite look has none
    if (on === shown || !ready || !('show3dLandmarks' in (map.getSchema('basemap') || {}))) return;
    shown = on; map.setConfigProperty('basemap', 'show3dLandmarks', on);
  };
  /* Fewer pixels. Mapbox has no switch for it: it asks the browser how many pixels a point of the screen has, whenever the map's size changes. So the browser's answer is
     made smaller for this page, and the map is told that its size has changed. Where a browser does not allow that, this step does nothing. */
  const mine = Object.getOwnPropertyDescriptor(window, 'devicePixelRatio'), own = mine || Object.getOwnPropertyDescriptor(Window.prototype, 'devicePixelRatio');
  const less = r => r > 1 ? Math.max(1, Math.min(1.5, r * .75)) : .75;
  const ratio = low => {
    if (low === lowered || !own?.get || !own.configurable) return;
    try { if (low) Object.defineProperty(window, 'devicePixelRatio', {...own, get: () => less(own.get.call(window))}); else if (mine) Object.defineProperty(window, 'devicePixelRatio', mine); else delete window.devicePixelRatio; } catch { return; }
    lowered = low; sizing = true;
    try { const box = map.getContainer(); box.style.right = '1px'; map.resize(); box.style.right = ''; map.resize(); } finally { sizing = false; }
  };
  // back after a second of rest, not between two strokes of a finger; and not between two pictures of a map so slow that each takes a second
  const home = () => { if (going) return; if (watching) back = setTimeout(home, 250); else landmarks(true); };
  const apply = () => {
    if (!ready) return;
    const n = SPEED.level;
    if (map.getLayer('houses')) map.setPaintProperty('houses', 'building-cast-shadows', n < 1);
    if (fewer !== n >= 2) { fewer = n >= 2; HOUSES.most = fewer ? Math.round(all * .4) : all; HOUSES.made = ''; housesSoon(); }
    // From step 3 on Mapbox's landmarks are away while the map moves, and only a second of rest brings them back (`home`). A ride along moves the camera picture by picture:
    // between two of them no movement is under way (`going`), but the map does not rest (`watching`). To show them here for one picture would make Mapbox load their tiles twice.
    if (n < 3) landmarks(true); else if (going || watching) { landmarks(false); if (!going) { clearTimeout(back); back = setTimeout(home, BACK); } }
    ratio(n >= 4);
  };
  const to = n => {
    n = within(n); if (n === SPEED.level) return;
    SPEED.level = n; frames = []; span = 0; rest = REST;
    if (SPEED.quality === 'automatic') kept.set('quality-step', n || null);
    try { apply(); } catch (e) { console.warn('Map: quality', e); }
    say(true); document.dispatchEvent(new Event('speed-changed'));       // 3d/models.js listens: step 5 is its own
  };
  /* Holds one step by hand until the page is loaded again, and keeps nothing. For comparing steps in the console, and for the tests: their browser draws without a graphics chip. */
  SPEED.hold = n => { SPEED.quality = 'held'; to(n); draw(); };
  const choose = k => {
    SPEED.quality = k; kept.set('quality', k === 'automatic' ? null : k); kept.set('quality-step', null);
    frames = []; span = 0; rest = 0; since = 0; to(k === 'low' ? LOW : 0); draw();            // "automatic" starts again with everything, and measures afresh
  };

  EXTRAS.push(() => {
    if (!wired) {
      wired = true;
      // Save the recovered step only after a successful start, even if the map never slows down again.
      if (SPEED.quality === 'automatic') kept.set('quality-step', SPEED.level || null);
      map.on('move', SPEED.moved);
      map.on('movestart', () => { if (sizing) return; going = true; clearTimeout(back); if (SPEED.level >= 3) landmarks(false); });
      map.on('moveend', () => { if (sizing) return; going = false; clearTimeout(back); if (!shown) back = setTimeout(home, BACK); });
      map.on('webglcontextlost', () => { SPEED.lost++; if (SPEED.quality === 'automatic') to(Math.max(SPEED.level, LOW)); say(true); });                 // the graphics memory ran out: do not wait for slow pictures
    }
    shown = true; apply();                          // a new look has Mapbox's landmarks again, and the houses their shadows
  });

  /* ---------- the setting ---------- */
  const box = el('div', {id: 'quality'}), keys = el('div'), told = el('small');
  keys.setAttribute('role', 'group'); keys.setAttribute('aria-label', 'Quality');
  keys.append(...CHOICES.map(k => el('button', {type: 'button', textContent: k[0].toUpperCase() + k.slice(1), onclick: () => choose(k)})));
  box.append(el('b', {textContent: 'Quality'}), keys, told); $('.layers').after(box);
  document.head.append(el('style', {textContent: `
    #quality{margin:8px 0 2px;padding-top:8px;border-top:1px solid var(--line)}
    #quality b{display:block;margin-bottom:5px;font-weight:500}
    #quality div{display:flex;gap:4px}
    #quality button{flex:1;min-height:36px;padding:0 4px;border:1px solid var(--line);border-radius:9px;background:none;font-size:13px}
    #quality button[aria-pressed=true]{background:var(--accent);border-color:var(--accent);color:#14100a}
    #quality button:not([aria-pressed=true]):hover{background:var(--panel-2)}
    #quality small{display:block;margin-top:6px;color:var(--dim);font-size:12px}
    @media (max-width:720px){#side.closed #quality{display:none}}`}));
  let saidAt = 0;
  function say(now) {                               // at most twice a second: it is read by people
    const t = performance.now(); if (!now && t - saidAt < 500) return; saidAt = t;
    const text = (SPEED.level ? `Left out: ${LEFT.slice(1, SPEED.level + 1).join(', ')}.` : 'Everything is drawn.')
      + (SPEED.frame == null ? ' Move the map, and its speed is measured here.' : ` Measured while the map moved: ${Math.round(SPEED.frame)} ms for a picture, ${Math.round(1000 / SPEED.frame)} a second.`)
      + (SPEED.lost ? ` The graphics memory ran out ${SPEED.lost === 1 ? 'once' : SPEED.lost + ' times'}.` : '');
    if (told.textContent !== text) told.textContent = text;
  }
  function draw() { [...keys.children].forEach((b, i) => { b.ariaPressed = String(CHOICES[i] === SPEED.quality); }); say(true); }
  draw();
}
