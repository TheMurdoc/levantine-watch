/* The countryside (task M9): three rows.
   - "Woods and orchards": small trees where Mapbox's own map shows a wood, an orchard or a vineyard (`landuse` of Mapbox Streets v8, read in sight and in memory only, as
     houses() reads the buildings): pines on the mountains, pines and round trees in the lowland woods, round trees in rows in the orchards, vines in rows in the vineyards.
     EVERY TREE IS DRAWN: nobody told the map where one stands. From zoom 14.5, up to 4,000 (1,000 on a phone), the nearest to the middle of the map.
     A tree stands on a crossing of a net that is laid over the whole island once and for all, so the same place has the same tree every time; farther out the page draws
     every second or fourth crossing of the same net. None on a road, on or beside a building, or in a built-up part of a town: there the street style has a few of its own.
   - "Wind turbines": at their real places (OpenStreetMap, 3d/turbines.json, tools/nature.py), one model built in Blender (3d/models/turbine.glb, tools/turbine.py). Each
     faces the wind of the nearest weather place of the layer "Weather" and turns as fast as that wind says; how fast is OUR ESTIMATE, nobody measures a turbine for us.
   - "Lighthouses": at their real places (OpenStreetMap, 3d/lighthouses.json). When the map shows dusk or night each one is lit, in the rhythm that OpenStreetMap gives
     (`seamark:light:*`), steady where it gives none and for anybody who asked for reduced motion.
   Nothing military is named: a lighthouse that stands on such ground is in the file without a name or a number, and the page shows its light and nothing else.
   Trees, lighthouse towers and lights are one mesh in a layer of our own, each shape drawn once for all of its kind: five orders to the graphics chip at most.
   docs/cyprus-3d/nature-report.md has the numbers and what is guessed. */
{
  const OSM = '© OpenStreetMap contributors, ODbL';
  const NOTE = 'trees drawn where the map shows woods and fields';
  const FROM = 14.5, MOST = SMALL ? 1000 : 4000;          // trees: from which zoom, and how many at most
  const NEAR = 11.5, MOST_TURBINES = SMALL ? 16 : 48;     // turbines as models: from which zoom, and how many at most
  const HUB = 85, ROTOR = 82.3;                           // the size of the model in metres (tools/turbine.py)
  const CUT_IN = 6, RATED = 23, CUT_OUT = 49, SLOW = 6, FAST = 15;      // knots: from where a rotor turns, from where it turns no faster, from where it is stopped; turns a minute at both ends. Our estimate for turbines of this size
  const KY = 111320, KX = KY * Math.cos(35 * Math.PI / 180), LON0 = 32, LAT0 = 34.4;      // the net of the trees: metres east and north of a corner south-west of the island
  const HIGH = 450;                                       // metres above the sea: from here up a wood is all pines
  /* the net of each kind: metres from tree to tree along a row and from row to row; the zoom from which every crossing has a tree; whether it is laid in rows */
  const NETS = {wood: {id: 0, along: 11, across: 11, full: 16.5}, orchard: {id: 1, along: 8, across: 8, full: 17, rows: true}, vineyard: {id: 2, along: 2.5, across: 5, full: 17.5, rows: true}};
  const ANGLES = 8;                                       // the rows of a field run one of eight ways
  const W = LAYERS.woods = {name: 'Woods and orchards', on: true, ids: [], colour: '#5f9a55', note: NOTE, items: [], frames: 0};
  const T = LAYERS.turbines = {name: 'Wind turbines', on: true, ids: ['turbines'], colour: '#e6ecef', items: [], still: false};
  const H = LAYERS.lighthouses = {name: 'Lighthouses', on: true, ids: ['lighthouses'], colour: '#ffe08a', items: [], all: [], clock: () => Date.now()};
  const here = file => new URL('3d/' + file, location.href.split('#')[0]).href;
  const mix = (a, b, c) => { let h = Math.imul(a ^ 0x9E3779B9, 0x85EBCA6B) ^ Math.imul(b + 0x7F4A7C15 | 0, 0xC2B2AE35) ^ Math.imul(c + 0x165667B1 | 0, 0x27D4EB2F); h ^= h >>> 15; h = Math.imul(h, 0x2C1B3C6D); h ^= h >>> 12; h = Math.imul(h, 0x297A2D39); return (h ^ h >>> 15) >>> 0; };      // the same number for the same three, always
  const dark = () => preset() === 'dusk' || preset() === 'night';

  /* ---------- the files ---------- */
  const place = (x, n0) => ({...x, lon: x.c[0], lat: x.c[1], n0});      // n0: its place in the file
  const fetched = {};
  const load = (layer, file, take) => fetched[file] ??= get('3d/' + file).then(list => {
    if (!Array.isArray(list) || !list.length || !list.every(x => Array.isArray(x?.c) && x.c.length === 2 && x.c.every(Number.isFinite) && near(...x.c) &&
      (x.s == null || Array.isArray(x.s) && x.s.length % 2 === 0 && x.s.every(v => Number.isFinite(v) && v >= 0) && x.s.some(v => v > 0)))) throw Error('not the file of tools/nature.py');
    take(list.map(place)); layer.lost = false;
  }).catch(() => { layer.lost = true; layer.note = undefined; setTimeout(() => { delete fetched[file]; }, 60000); }).then(() => { if (ready) { refresh(layer === T ? 'turbines' : 'lighthouses'); soon(0); } else rows(); });      // it did not come: the row says so, and it is asked for again a minute later at the earliest
  const loadTurbines = () => load(T, 'turbines.json', list => { T.all = list; T.items = list.filter(t => !t.bare); T.note = 'they turn with the wind at the nearest weather place'; });       // what has a dot and a card
  const loadLights = () => load(H, 'lighthouses.json', list => { H.all = list; H.items = list.filter(x => !x.bare); H.count = list.length; H.note = 'lit when the map shows dusk or night'; });
  T.all = [];
  SOURCES.turbines = [() => [collection(T.items.map((t, i) => feature('Point', [t.lon, t.lat], {i})))], 'turbines'];
  SOURCES.lighthouses = [() => [collection(H.items.map((x, i) => feature('Point', [x.lon, x.lat], {i})))], 'lighthouses'];
  CREDITS.turbines = CREDITS.lighthouses = 'Wind turbines, lighthouses: ' + OSM;      // one line for both: the map shows the same words once

  /* ---------- the wind ---------- */
  /* The nearest place of the layer "Weather" that has a wind: a station's reading, a model's value where there is no station, or the forecast of the hour that the slider shows */
  const windAt = (lon, lat) => {
    let best = null, far = Infinity;
    for (const s of LAYERS.weather.items || []) { if (s.sea || s.now?.wind == null) continue; const d = Math.hypot((s.lon - lon) * KX, (s.lat - lat) * KY); if (d < far) { far = d; best = s; } }
    return best && {knots: best.now.wind, from: best.now.dir, name: best.name, km: far / 1000, own: !!best.own, forecast: best.forecast ?? null, at: best.own ? Date.parse(best.at) : best.now.at};
  };
  const turns = knots => !(knots >= CUT_IN) || knots > CUT_OUT ? 0 : SLOW + (FAST - SLOW) * Math.min(1, (knots - CUT_IN) / (RATED - CUT_IN));      // turns a minute
  T.wind = t => windAt(t.lon, t.lat); T.turns = turns;

  /* ---------- the lights ---------- */
  /* Is this light lit at this time? `s` is its rhythm in seconds: lit, dark, lit, dark ... The lights do not all start together. Also: how long until it changes. */
  const beat = (x, n, time) => {
    if (!x.s || calm) return [true, Infinity];
    const all = x.s.reduce((a, b) => a + b, 0); let p = ((time / 1000 + n * 3.7) % all + all) % all;
    for (let k = 0; k < x.s.length; k++) { if (p < x.s[k]) return [k % 2 === 0, x.s[k] - p]; p -= x.s[k]; }
    return [false, 0];
  };
  const TONE = {white: [1, .93, .74], red: [1, .2, .16], green: [.25, 1, .45], yellow: [1, .85, .3]};
  /* how high above the ground the light is: on top of our own model of the lighthouse, if it has one (3d/models.js; Paphos); else on top of a tower whose height
     OpenStreetMap has; else the light's height above the sea less the ground's, which Mapbox's ground says at that moment (between 6 and 40 m); else 12 m, a guess */
  const modelAt = x => (LAYERS.models?.items || []).find(m => m.high && Math.abs(m.lon - x.lon) < 2e-4 && Math.abs(m.lat - x.lat) < 2e-4);
  const lampHeight = (x, ground) => { const m = modelAt(x); return m ? m.high + .4 : x.h ? x.h + .6 : x.lh ? Math.max(6, Math.min(40, x.lh - ground)) + 1 : 12; };

  /* ---------- the shapes: x to the right, y forwards, z up, in metres ---------- */
  const mesh = [];
  const tri = (a, b, c, col, {tint = 0, from = null} = {}) => {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(...n) || 1, mid = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3];
    if ((from ? n[0] * (mid[0] - from[0]) + n[1] * (mid[1] - from[1]) + n[2] * (mid[2] - from[2]) : n[2]) < 0) n = n.map(x => -x);      // away from the middle of its shape, or upwards
    for (const p of [a, b, c]) mesh.push(p[0], p[1], p[2], n[0] / l, n[1] / l, n[2] / l, ...col, tint);
  };
  const quad = (a, b, c, d, col, how) => { tri(a, b, c, col, how); tri(a, c, d, col, how); };
  const ring = (z, r, sides, turn = 0) => Array.from({length: sides}, (_, k) => { const a = (k + turn) / sides * 2 * Math.PI; return [Math.cos(a) * r, Math.sin(a) * r, z]; });
  const tube = (z0, r0, z1, r1, sides, col, how = {}) => { const a = ring(z0, r0, sides), b = ring(z1, r1, sides); for (let k = 0; k < sides; k++) quad(a[k], a[(k + 1) % sides], b[(k + 1) % sides], b[k], typeof col === 'function' ? col(k) : col, {from: [0, 0, (z0 + z1) / 2], ...how}); };
  const cone = (z0, z1, r, sides, col, how = {}) => { const a = ring(z0, r, sides, .5); for (let k = 0; k < sides; k++) tri(a[k], a[(k + 1) % sides], [0, 0, z1], typeof col === 'function' ? col(k) : col, {from: [0, 0, z0 - (z1 - z0)], ...how}); };
  const SHAPES = {}, shape = (name, draw) => { const from = mesh.length / 10; draw(); SHAPES[name] = [from, mesh.length / 10 - from]; };
  const BARK = [.4, .31, .24];
  shape('pine', () => {                                  // 13 triangles: a trunk and two tiers
    const a = ring(0, .3, 3); a.forEach((p, k) => tri(p, a[(k + 1) % 3], [0, 0, 3.4], BARK, {from: [0, 0, 1]}));
    cone(2, 8.4, 2.7, 5, k => k % 2 ? [.17, .37, .22] : [.13, .31, .19], {tint: 1}); cone(5.8, 12, 1.9, 5, k => k % 2 ? [.19, .4, .24] : [.15, .34, .21], {tint: 1});
  });
  shape('round', () => {                                 // 15 triangles: a trunk and a crown like a spinning top. An olive, a carob, a citrus tree
    const a = ring(0, .28, 3); a.forEach((p, k) => tri(p, a[(k + 1) % 3], [0, 0, 2.6], BARK, {from: [0, 0, 1]}));
    cone(3, 5.2, 2.6, 6, k => k % 2 ? [.47, .58, .4] : [.41, .52, .35], {tint: 1}); cone(3, 1.5, 2.6, 6, [.3, .4, .27], {tint: 1, from: [0, 0, 4]});
  });
  shape('vine', () => {                                  // 6 triangles: a piece of a green row, the row runs forwards
    const g = [.5, .72, .3], d = [.4, .6, .25], l = 1.25, w = .8, h = 1.4;
    quad([-w, -l, 0], [-w, l, 0], [0, l, h], [0, -l, h], g, {tint: 1, from: [0, 0, 0]}); quad([w, -l, 0], [w, l, 0], [0, l, h], [0, -l, h], d, {tint: 1, from: [0, 0, 0]});
    tri([-w, -l, 0], [w, -l, 0], [0, -l, h], d, {tint: 1, from: [0, 0, .4]}); tri([-w, l, 0], [w, l, 0], [0, l, h], d, {tint: 1, from: [0, 0, .4]});
  });
  shape('tower', () => {                                 // 58 triangles, 14 m high: a white tower, a gallery, a lantern and its cap
    const white = [.95, .95, .92], shade = [.86, .86, .83];
    tube(-1.5, 2.1, 10.4, 1.45, 8, k => k % 2 ? white : shade); tube(10.4, 2.05, 10.9, 2.05, 8, [.7, .7, .68]); cone(10.9, 10.9, 2.05, 8, [.62, .62, .6], {from: [0, 0, 0]});
    tube(10.9, 1.1, 12.9, 1.1, 6, [.2, .27, .33]); cone(12.9, 14, 1.35, 6, [.55, .2, .16]);
  });
  const KINDS = ['pine', 'round', 'vine', 'tower'];
  const VERT = `#version 300 es
precision highp float;
in vec3 a_pos; in vec3 a_nor; in vec3 a_col; in float a_tint;
in vec3 i_at; in vec2 i_how; in vec4 i_col;
uniform mat4 u_m; uniform vec3 u_sun; uniform vec3 u_light;
out vec3 v_col;
void main() {
  float c = cos(i_how.x), s = sin(i_how.x), size = i_how.y * u_light.z;
  vec3 q = vec3(a_pos.x * c + a_pos.y * s, a_pos.y * c - a_pos.x * s, a_pos.z), n = vec3(a_nor.x * c + a_nor.y * s, a_nor.y * c - a_nor.x * s, a_nor.z);
  v_col = mix(a_col, a_col * i_col.rgb * 1.25, a_tint) * (u_light.x + u_light.y * max(dot(n, u_sun), 0.));
  gl_Position = u_m * vec4(i_at + q * size, 1.);
}`, FRAG = `#version 300 es
precision mediump float;
in vec3 v_col; out vec4 o;
void main() { o = vec4(v_col, 1.); }`;
  /* a light: a small square that always faces the eye, as many pixels wide as its row says, bright in the middle and soft round it */
  const LAMP_VERT = `#version 300 es
precision highp float;
in vec2 a_corner; in vec3 i_at; in vec4 i_glow;
uniform mat4 u_m; uniform vec3 u_px;
out vec2 v_at; out vec3 v_col;
void main() { v_at = a_corner; v_col = i_glow.rgb; gl_Position = u_m * vec4(i_at, 1.); gl_Position.xy += a_corner * i_glow.a * u_px.z * u_px.xy * gl_Position.w; }`, LAMP_FRAG = `#version 300 es
precision mediump float;
in vec2 v_at; in vec3 v_col; out vec4 o;
void main() { float d = length(v_at), core = smoothstep(.24, .1, d), halo = pow(max(0., 1. - d), 1.7) * .75; o = vec4(mix(v_col, vec3(1.), core * .7) * (core + halo), 1.); }`;
  const LIGHT = {day: [.62, .5], dawn: [.5, .32], dusk: [.34, .2], night: [.14, .05]};      // all round, and from the sun
  const STRIDE = 24, ROOM = {pine: MOST, round: MOST, vine: MOST, tower: 32};
  const store = Object.fromEntries(KINDS.map(k => { const b = new ArrayBuffer(ROOM[k] * STRIDE); return [k, {f: new Float32Array(b), b: new Uint8Array(b), n: 0, list: [], sent: -1, version: 0}]; }));
  let lamps = new Float32Array(ROOM.tower * 7);
  const M = new Float32Array(16);
  let gl = null, program = null, shine = null, vaos = {}, lampVao = null, lampEach = null, buffers = [], where = {}, lampWhere = {}, cost = 0;
  const make = g => {
    gl = g; const shader = (type, text) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s)); return s; };
    const link = (v, f) => { const p = gl.createProgram(); gl.attachShader(p, shader(gl.VERTEX_SHADER, v)); gl.attachShader(p, shader(gl.FRAGMENT_SHADER, f)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p)); return p; };
    program = link(VERT, FRAG); shine = link(LAMP_VERT, LAMP_FRAG);
    for (const n of ['u_m', 'u_sun', 'u_light']) where[n] = gl.getUniformLocation(program, n);
    for (const n of ['u_m', 'u_px']) lampWhere[n] = gl.getUniformLocation(shine, n);
    const at = (p, name, size, type, norm, stride, offset, per) => { const i = gl.getAttribLocation(p, name); if (i < 0) return; gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, size, type, norm, stride, offset); gl.vertexAttribDivisor(i, per); };
    const shapes = gl.createBuffer(); buffers = [shapes]; gl.bindBuffer(gl.ARRAY_BUFFER, shapes); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(mesh), gl.STATIC_DRAW);
    vaos = Object.fromEntries(KINDS.map(k => {          // the same mesh for all, and for each kind its own list of places
      const v = gl.createVertexArray(), each = gl.createBuffer(); buffers.push(each); gl.bindVertexArray(v);
      gl.bindBuffer(gl.ARRAY_BUFFER, shapes); at(program, 'a_pos', 3, gl.FLOAT, false, 40, 0, 0); at(program, 'a_nor', 3, gl.FLOAT, false, 40, 12, 0); at(program, 'a_col', 3, gl.FLOAT, false, 40, 24, 0); at(program, 'a_tint', 1, gl.FLOAT, false, 40, 36, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, each); gl.bufferData(gl.ARRAY_BUFFER, store[k].f.byteLength, gl.DYNAMIC_DRAW);
      at(program, 'i_at', 3, gl.FLOAT, false, STRIDE, 0, 1); at(program, 'i_how', 2, gl.FLOAT, false, STRIDE, 12, 1); at(program, 'i_col', 4, gl.UNSIGNED_BYTE, true, STRIDE, 20, 1);
      store[k].sent = -1; return [k, [v, each]]; }));
    lampVao = gl.createVertexArray(); gl.bindVertexArray(lampVao); const corners = gl.createBuffer(); lampEach = gl.createBuffer(); buffers.push(corners, lampEach);
    gl.bindBuffer(gl.ARRAY_BUFFER, corners); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]), gl.STATIC_DRAW); at(shine, 'a_corner', 2, gl.FLOAT, false, 8, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, lampEach); gl.bufferData(gl.ARRAY_BUFFER, lamps.byteLength, gl.DYNAMIC_DRAW); at(shine, 'i_at', 3, gl.FLOAT, false, 28, 0, 1); at(shine, 'i_glow', 4, gl.FLOAT, false, 28, 12, 1);
    gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null);
  };
  const drop = () => { if (gl && program) { try { gl.deleteProgram(program); gl.deleteProgram(shine); Object.values(vaos).forEach(([v]) => gl.deleteVertexArray(v)); gl.deleteVertexArray(lampVao); buffers.forEach(b => gl.deleteBuffer(b)); } catch { /* the graphics memory is gone already */ } } program = shine = gl = null; vaos = {}; };

  /* ---------- the trees in sight ---------- */
  let origin = null, key = '', due = 0, drawn = 0, said = -1, wired = false, stale = true, busy = 0, again = false, towersAt = '', spent = 0, slice = 0;      // spent: the milliseconds of the work itself, without the pictures in between
  const mx = lon => (lon + 180) / 360, my = lat => .5 - Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)) / (2 * Math.PI);
  const treesOn = () => ready && W.on && map.getZoom() >= FROM && !document.hidden;
  const lightsOn = () => ready && H.on && H.all.length > 0 && !document.hidden;
  const heights = new Map();                            // the ground under a crossing of the net, asked once
  const ground = (lon, lat) => map.queryTerrainElevation([lon, lat]) ?? 0;
  const FOUND = ['any', ['==', ['get', 'class'], 'wood'], ['match', ['get', 'type'], ['orchard', 'vineyard'], true, false]];
  const ROADS = ['match', ['get', 'class'], ['motorway', 'motorway_link', 'trunk', 'trunk_link', 'primary', 'primary_link', 'secondary', 'secondary_link', 'tertiary', 'tertiary_link', 'street', 'street_limited', 'service', 'track', 'major_rail', 'minor_rail'], true, false];
  const empty = () => { for (const k of ['pine', 'round', 'vine']) { const q = store[k]; q.n = 0; q.list.length = 0; q.version++; } drawn = 0; key = ''; };
  /* Everything in our layer is counted in metres from one place near the middle of the map. When the map has gone 6 km from it, a new place is taken: what was counted from the old one goes */
  const setOrigin = c => { if (origin && Math.hypot(mx(c.lng) - origin[0], my(c.lat) - origin[1]) / origin[2] <= 6000) return; origin = [mx(c.lng), my(c.lat), 1 / (40075016.686 * Math.cos(c.lat * Math.PI / 180))]; towersAt = ''; empty(); };
  /* The work of finding the trees, with a `yield` wherever the page may do something else in between. It ends with true if it could look. */
  const work = function* () {
    if (!treesOn()) { clear(); return true; }
    if (!map.isSourceLoaded('streets') || !map.isSourceLoaded('ground') || map.isZooming()) return false;
    const began = performance.now(), c = map.getCenter(); spent = 0; const zoom = Math.floor(map.getZoom() * 2) / 2, share = SPEED.share, most = Math.max(1, Math.round(MOST * share));
    const level = net => Math.max(0, Math.min(3, Math.ceil(net.full - zoom)));
    const reach = 56 * NETS.wood.along * 2 ** level(NETS.wood) * Math.sqrt(MOST / 4000), cx = (c.lng - LON0) * KX, cy = (c.lat - LAT0) * KY;      // 4,000 trees of an unbroken wood reach 36 trees far: where the woods are patches, the nearest 4,000 are looked for half as far again
    const now = [Math.round(cx / (reach / 8)), Math.round(cy / (reach / 8)), zoom, share, chosenLook].join();
    if (now === key && !stale) return true;
    const found = map.querySourceFeatures('streets', {sourceLayer: 'landuse', filter: FOUND}); const asked = performance.now() - began;
    yield;
    /* 1. every crossing of each net that lies in a wood or a field, within reach */
    const seen = new Set(), list = []; let corners = 0;
    for (const f of found) {
      const p = f.properties, net = p.class === 'wood' ? NETS.wood : p.type === 'orchard' ? NETS.orchard : p.type === 'vineyard' ? NETS.vineyard : null; if (!net) continue;
      const stride = 2 ** level(net), a = net.rows ? (f.id != null ? mix(f.id % 4294967296 | 0, Math.floor(f.id / 4294967296), 7) % ANGLES : 1) : 0, turn = a * Math.PI / ANGLES, cos = Math.cos(turn), sin = Math.sin(turn);
      const su = net.along * stride, sv = net.across * stride, cu = cx * cos + cy * sin, cv = cy * cos - cx * sin;
      for (const polygon of f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates) {
        const rings = polygon.map(r => r.map(([lon, lat]) => { const x = (lon - LON0) * KX, y = (lat - LAT0) * KY; return [x * cos + y * sin, y * cos - x * sin]; }));
        let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity; for (const [u, v] of rings[0]) { if (u < u0) u0 = u; if (u > u1) u1 = u; if (v < v0) v0 = v; if (v > v1) v1 = v; }
        if (u0 > cu + reach || u1 < cu - reach || v0 > cv + reach || v1 < cv - reach) continue;
        corners += rings.reduce((n, r) => n + r.length, 0);
        const inside = (u, v) => { let is = false; for (const r of rings) for (let q = 0, p = r.length - 1; q < r.length; p = q++) if (r[p][1] > v !== r[q][1] > v && u < (r[p][0] - r[q][0]) * (v - r[q][1]) / (r[p][1] - r[q][1]) + r[q][0]) is = !is; return is; };
        for (let j = Math.ceil(Math.max(v0, cv - reach) / sv); j <= Math.min(v1, cv + reach) / sv; j++) {
          const v = j * sv, cuts = [];
          for (const r of rings) for (let q = 0, p = r.length - 1; q < r.length; p = q++) if (r[p][1] > v !== r[q][1] > v) cuts.push(r[q][0] + (v - r[q][1]) / (r[p][1] - r[q][1]) * (r[p][0] - r[q][0]));
          cuts.sort((x, y) => x - y);
          for (let k = 0; k + 1 < cuts.length; k += 2) for (let i = Math.ceil(Math.max(cuts[k], cu - reach) / su); i <= Math.min(cuts[k + 1], cu + reach) / su; i++) {
            const I = i * stride, J = j * stride, id = ((net.id * 16 + a) * 4194304 + I + 2097152) * 4194304 + J + 2097152;      // one number for each crossing of each net
            if (seen.has(id)) continue;
            const h = mix(I, J, net.id * 16 + a); let u = i * su, w = v;
            if (net.rows) {
              u += ((h & 255) / 255 - .5) * net.along * .24;
              if (u < cuts[k] || u >= cuts[k + 1]) continue;      // the variation must not cross a field edge or a hole
            }
            else { const loose = net.along * .42 * (I % 2 || J % 2 ? 1 : 2); u += ((h & 255) / 255 - .5) * 2 * loose; w += ((h >>> 8 & 255) / 255 - .5) * 2 * loose; if (!inside(u, w)) continue; }      // in a wood, anywhere round its crossing, but in the wood
            const x = u * cos - w * sin, y = u * sin + w * cos, far = Math.hypot(x - cx, y - cy);
            if (far > reach) continue;
            seen.add(id); list.push({id, far, x, y, h, net, turn, big: stride});
          }
        }
        yield;
      }
    }
    /* 2. where none may stand: on a road or a railway, on or beside a building, in a built-up part of a town */
    const roads = new Set(), boxes = new Map(), built = new Map(), cell = (x, y) => Math.floor(x / 6) * 1048576 + Math.floor(y / 6), block = (x, y, size) => Math.floor(x / size) * 65536 + Math.floor(y / size);
    if (list.length) {
      const w = cx - reach - 60, e = cx + reach + 60, s = cy - reach - 60, n = cy + reach + 60;
      let lines = 0;
      for (const f of map.querySourceFeatures('streets', {sourceLayer: 'road', filter: ROADS})) {
        if (!(++lines & 63)) yield;
        if (f.geometry.type !== 'LineString' && f.geometry.type !== 'MultiLineString') continue;
        for (const line of f.geometry.type === 'LineString' ? [f.geometry.coordinates] : f.geometry.coordinates) for (let k = 0; k + 1 < line.length; k++) {
          const ax = (line[k][0] - LON0) * KX, ay = (line[k][1] - LAT0) * KY, bx = (line[k + 1][0] - LON0) * KX, by = (line[k + 1][1] - LAT0) * KY;
          if (Math.max(ax, bx) < w || Math.min(ax, bx) > e || Math.max(ay, by) < s || Math.min(ay, by) > n) continue;
          const steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 4));
          for (let t = 0; t <= steps; t++) { const x = ax + (bx - ax) * t / steps, y = ay + (by - ay) * t / steps; for (const dx of [-5, 0, 5]) for (const dy of [-5, 0, 5]) roads.add(cell(x + dx, y + dy)); }
        }
      }
      yield;
      let k = 0;
      for (const f of map.querySourceFeatures('streets', {sourceLayer: 'building'})) {
        let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
        for (const polygon of f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates : []) for (const [lon, lat] of polygon[0]) { const x = (lon - LON0) * KX, y = (lat - LAT0) * KY; if (x < u0) u0 = x; if (x > u1) u1 = x; if (y < v0) v0 = y; if (y > v1) v1 = y; }
        if (u0 > e || u1 < w || v0 > n || v1 < s) continue;
        const box = [u0 - 5, v0 - 5, u1 + 5, v1 + 5], mid = block((u0 + u1) / 2, (v0 + v1) / 2, 100);
        (built.get(mid) || built.set(mid, new Set()).get(mid)).add(f.id ?? 'piece ' + k);      // a building that crosses the edge of a tile comes in pieces: it counts once
        for (let i = Math.floor(box[0] / 50); i <= Math.floor(box[2] / 50); i++) for (let j = Math.floor(box[1] / 50); j <= Math.floor(box[3] / 50); j++) { const b = i * 65536 + j; boxes.get(b)?.push(box) || boxes.set(b, [box]); }
        if (!(++k & 511)) yield;
      }
    }
    const free = t => !roads.has(cell(t.x, t.y)) && !((built.get(block(t.x, t.y, 100))?.size || 0) >= 8) && !boxes.get(block(t.x, t.y, 50))?.some(b => t.x > b[0] && t.x < b[2] && t.y > b[1] && t.y < b[3]);
    yield;
    /* 3. the nearest, as many as there is room for; fewer when the map is slow, and always the same ones */
    list.sort((p, q) => p.far - q.far || p.id - q.id);
    setOrigin(c); const mine = origin, [ox, oy, scale] = origin; let n = 0, k = 0;
    const next = {pine: [], round: [], vine: []};      // the new trees are written behind the old picture: what is drawn changes once, when all of them are there
    if (heights.size > 60000) heights.clear();
    for (const t of list) {
      if (n >= most) break;
      if (!(++k & 255)) { yield; if (origin !== mine) { empty(); stale = true; return false; } }      // the map has gone far away meanwhile: once more
      if (share < 1 && (t.h >>> 16 & 255) / 256 >= share || !free(t)) continue;
      const lon = LON0 + t.x / KX, lat = LAT0 + t.y / KY; let z = heights.get(t.id); if (z === undefined) heights.set(t.id, z = ground(lon, lat));
      const r = (t.h >>> 24) / 255, g = (t.h >>> 16 & 255) / 255, wood = t.net === NETS.wood, vine = t.net === NETS.vineyard;
      const kind = vine ? 'vine' : wood && (z >= HIGH || (t.h >>> 12 & 15) < 9) ? 'pine' : 'round', q = store[kind], m = next[kind].length, o = m * 6;
      const size = vine ? [1, 1.5, 2.3, 3.4][Math.log2(t.big)] : kind === 'pine' ? (z >= HIGH ? .85 : .7) + r * .5 : wood ? 1.1 + r * .45 : .8 + r * .35, shade = 150 + g * 55;
      q.f[o] = (mx(lon) - ox) / scale; q.f[o + 1] = (oy - my(lat)) / scale; q.f[o + 2] = z; q.f[o + 3] = vine ? Math.PI / 2 - t.turn : r * 6.283; q.f[o + 4] = size;
      q.b.set(wood && kind === 'round' ? [shade * .8, shade * .92, shade * .7, 255] : [shade * (.9 + r * .1), shade, shade * (.86 + g * .14), 255], m * STRIDE + 20);
      next[kind][m] = {kind: kind === 'round' ? (wood ? 'tree' : 'orchard') : kind, lon: +lon.toFixed(6), lat: +lat.toFixed(6), size: +size.toFixed(3), id: t.id}; n++;
    }
    for (const kind of ['pine', 'round', 'vine']) { const q = store[kind]; q.list = next[kind]; q.n = q.list.length; q.version++; }
    key = now; stale = false; drawn = n;
    W.last = {...W.last, built: spent + performance.now() - slice, took: performance.now() - began, asked, pieces: found.length, corners, crossings: list.length, reach: Math.round(reach), pine: store.pine.n, round: store.round.n, vine: store.vine.n};
    told(); map.triggerRepaint(); return true;
  };
  /* in pieces of 4 ms with room for a picture of the map in between, as the houses are built */
  const piece = state => {
    if (state.cancelled) return;
    if (!treesOn()) { busy = 0; again = false; clear(); return; }
    slice = performance.now(); const until = slice + 4; let step;
    try { do step = state.run.next(); while (!step.done && performance.now() < until); spent += performance.now() - slice; } catch (e) { step = {done: true, value: true}; console.warn('Map: trees', e); }
    if (!step.done) { busy = setTimeout(piece, 0, state); return; }
    busy = 0; if (again || step.value === false) { again = false; soon(step.value === false ? 400 : 0); }
  };
  let running = null;
  const build = () => { due = 0; towers(); turbines(); if (busy) { again = true; return; } const state = running = {run: work()}; busy = -1; piece(state); };
  const soon = (ms = 250) => { if (!due && ready && (W.on || H.on || T.on)) due = setTimeout(build, ms); };
  const clear = () => { if (drawn || key) { empty(); told(); } };
  const told = () => { const n = treesOn() ? drawn : -1; if (n === said || n >= 0 && said >= 0 && Math.abs(n - said) <= Math.max(3, said * .15)) return; said = n; rows(); };      // the number in the row, when it has changed enough to be worth it
  Object.defineProperty(W, 'count', {get: () => treesOn() && drawn ? drawn : '', enumerable: true});

  /* ---------- the lighthouses: a tower where OpenStreetMap has only a point, and the light ---------- */
  const towers = () => {
    const q = store.tower; q.n = 0; q.list.length = 0; q.version++; if (!lightsOn()) { towersAt = ''; return; }
    if (H.all.length > ROOM.tower) {
      ROOM.tower = H.all.length;
      q.b = new Uint8Array(ROOM.tower * STRIDE); q.f = new Float32Array(q.b.buffer);
      lamps = new Float32Array(ROOM.tower * 7);
      if (program) {
        for (const [buffer, bytes] of [[vaos.tower[1], q.b.byteLength], [lampEach, lamps.byteLength]]) {
          gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, bytes, gl.DYNAMIC_DRAW);
        }
        gl.bindBuffer(gl.ARRAY_BUFFER, null);
      }
    }
    setOrigin(map.getCenter()); const [ox, oy, scale] = origin;
    H.all.forEach(x => {
      const z = ground(x.lon, x.lat), high = lampHeight(x, map.queryTerrainElevation([x.lon, x.lat], {exaggerated: false}) ?? 0);
      x.at = [(mx(x.lon) - ox) / scale, (oy - my(x.lat)) / scale, z + high];
      if (x.b || x.bare || modelAt(x)) return;                         // the basemap draws the building that OpenStreetMap has; and where the page says nothing about the place, it shows the light alone
      const o = q.n * 6; q.f[o] = x.at[0]; q.f[o + 1] = x.at[1]; q.f[o + 2] = z; q.f[o + 3] = 0; q.f[o + 4] = (high - .6) / 14; q.b.set([255, 255, 255, 255], q.n * STRIDE + 20); q.list[q.n++] = x;
    });
    towersAt = map.getZoom().toFixed(1); q.version++;
  };
  let flash = 0;
  const layer = {id: 'nature', type: 'custom', slot: 'middle', renderingMode: '3d',
    onAdd(m, g) { try { make(g); } catch (e) { program = null; console.warn('Map: nature', e); } },
    onRemove() { drop(); },
    render(g, matrix) {
      W.frames++;
      const trees = treesOn() && drawn > 0, lights = lightsOn();
      if (!trees && !lights || !origin) return;
      if (!program || g !== gl || g.isContextLost()) { if (g.isContextLost()) return; try { drop(); make(g); } catch { return; } }
      const t = performance.now(), zoom = map.getZoom(); if (lights && towersAt !== zoom.toFixed(1)) towers();      // from afar the mountains are drawn higher than they are: the towers go with the ground
      const [ox, oy, k] = origin, m = matrix, [amb, sun] = LIGHT[preset()] || LIGHT.day;
      for (let i = 0; i < 4; i++) { M[i] = m[i] * k; M[4 + i] = -m[4 + i] * k; M[8 + i] = m[8 + i] * k; M[12 + i] = m[i] * ox + m[4 + i] * oy + m[12 + i]; }      // metres round the origin to the screen, as in 3d/cars.js
      g.useProgram(program); g.uniformMatrix4fv(where.u_m, false, M); g.uniform3f(where.u_sun, .3, -.42, .86);
      g.enable(g.DEPTH_TEST); g.depthMask(true); g.disable(g.BLEND); g.disable(g.CULL_FACE);
      const big = zoom < 16 ? 2.3 - (zoom - 14.5) * .5 : Math.max(1.1, 1.55 - (zoom - 16) * .3);      // trees are drawn larger than life, as the cars are: 2.3 times at zoom 14.5, 1.1 times from 17.5
      for (const kind of KINDS) {
        const q = store[kind]; if (!q.n || (kind === 'tower' ? !lights || zoom < 12 : !trees)) continue;
        const [vao, each] = vaos[kind];
        if (q.sent !== q.version) { q.sent = q.version; g.bindBuffer(g.ARRAY_BUFFER, each); g.bufferSubData(g.ARRAY_BUFFER, 0, q.b, 0, q.n * STRIDE); }      // their places: only when the view has changed
        g.uniform3f(where.u_light, amb, sun, kind === 'tower' ? 1 : big);
        g.bindVertexArray(vao); g.drawArraysInstanced(g.TRIANGLES, SHAPES[kind][0], SHAPES[kind][1], q.n);
      }
      let lit = 0, next = Infinity;
      if (lights && dark()) {                            // the lights that are lit at this moment, and when the next one changes
        const time = H.clock(), wide = Math.max(9, Math.min(30, 9 + (zoom - 9) * 2.6));      // pixels from its middle to its edge
        const c = map.getCanvas();
        for (const x of H.all) { const [on, left] = beat(x, x.n0, time), p = left < next && map.project([x.lon, x.lat]); if (p && p.x > -40 && p.y > -40 && p.x < c.clientWidth + 40 && p.y < c.clientHeight + 200) next = left; if (!on || !x.at) continue; lamps.set(x.at, lit * 7); lamps.set(TONE[x.col] || TONE.white, lit * 7 + 3); lamps[lit * 7 + 6] = wide * (x.range >= 10 ? 1.25 : 1); lit++; }
        if (lit) {
          g.useProgram(shine); g.uniformMatrix4fv(lampWhere.u_m, false, M); g.uniform3f(lampWhere.u_px, 2 / g.drawingBufferWidth, 2 / g.drawingBufferHeight, g.drawingBufferWidth / (map.getCanvas().clientWidth || g.drawingBufferWidth));
          g.bindVertexArray(lampVao); g.bindBuffer(g.ARRAY_BUFFER, lampEach); g.bufferSubData(g.ARRAY_BUFFER, 0, lamps, 0, lit * 7);
          g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); g.depthMask(false); g.drawArraysInstanced(g.TRIANGLES, 0, 6, lit); g.depthMask(true); g.disable(g.BLEND);
        }
        clearTimeout(flash); if (next < Infinity) flash = setTimeout(() => { if (lightsOn() && dark()) map.triggerRepaint(); }, Math.max(20, next * 1000 + 5));      // a picture when a light changes, and none in between
      }
      g.bindVertexArray(null); g.bindBuffer(g.ARRAY_BUFFER, null);
      cost = cost * .95 + (performance.now() - t) * .05; W.last = {...W.last, ms: cost, lamps: lit};
    }};

  /* ---------- the turbines ---------- */
  let standing = [], spinning = 0, spun = performance.now(), frame = 40;
  const modelScale = t => { const s = t.hub ? t.hub / HUB : t.rotor ? t.rotor / ROTOR : 1; return [s, s, s]; };
  const turbinesOn = () => ready && T.on && T.all.length > 0 && map.getZoom() >= NEAR && !document.hidden;
  /* Hands the turbines near the middle of the map to the map's model source: where each stands, which way it faces, and how far its rotor has turned */
  const put = () => {
    const source = ready && map.getSource('turbines-3d'); if (!source?.setModels) return;      // the map library swaps the object behind such a source: it is asked for every time
    source.setModels(Object.fromEntries(standing.map(t => ['t' + t.n0, {uri: here('models/turbine.glb'), position: [t.lon, t.lat], orientation: [0, 0, t.facing], nodeOverrides: {rotor: {orientation: [0, 0, t.angle]}}, featureProperties: {scale: modelScale(t)}}])));
  };
  const inSight = t => { const p = map.project([t.lon, t.lat]), c = map.getCanvas(); return p.x > -120 && p.y > -120 && p.x < c.clientWidth + 120 && p.y < c.clientHeight + 300; };      // its foot, with room for a mast above the lower edge
  const turning = () => turbinesOn() && !calm && !T.still && standing.some(t => t.turns > 0 && inSight(t));
  const spin = () => {
    spinning = 0; if (!turning()) return;
    const now = performance.now(), dt = Math.min(.5, (now - spun) / 1000); spun = now;
    for (const t of standing) t.angle = (t.angle + t.turns * 6 * dt) % 360;      // a turn a minute is six degrees a second
    put(); SPEED.moved(); map.triggerRepaint(); map.once('render', () => { frame = frame * .8 + Math.min(400, performance.now() - now) * .2; });
    spinning = setTimeout(spin, Math.min(250, Math.max(33, frame * 2)));          // never more than half of the computer's time
  };
  const wake = () => { if (!spinning && turning()) { spun = performance.now(); spin(); } };
  /* which turbines stand as models: the nearest to the middle of the map, as far as the eye sees at this zoom; and the wind for each */
  const turbines = () => {
    const before = standing.map(t => t.n0 + ' ' + t.facing + ' ' + t.turns).join();
    if (!turbinesOn()) standing = [];
    else {
      const c = map.getCenter(), reach = Math.min(45000, Math.max(8000, 78271.5 * Math.cos(c.lat * Math.PI / 180) / 2 ** map.getZoom() * Math.hypot(innerWidth, innerHeight) * .8));
      standing = T.all.map(t => { return [Math.hypot((t.lon - c.lng) * KX, (t.lat - c.lat) * KY), t]; }).filter(x => x[0] < reach).sort((a, b) => a[0] - b[0]).slice(0, Math.max(1, Math.round(MOST_TURBINES * SPEED.share))).map(x => x[1]);
      for (const t of standing) { const w = windAt(t.lon, t.lat); t.turns = turns(w?.knots); if (w?.from != null) t.facing = w.from; t.facing ??= 0; t.angle ??= t.n0 * 47 % 120; }      // in a calm it keeps facing where it faced
    }
    if (before !== standing.map(t => t.n0 + ' ' + t.facing + ' ' + t.turns).join()) put();
    wake();
  };
  T.list = () => standing.map(t => ({n: t.n0, lon: t.lon, lat: t.lat, facing: t.facing, turns: t.turns, angle: t.angle, scale: modelScale(t)[0]}));
  T.turning = () => !!spinning;

  /* ---------- the layers of the map ---------- */
  const sync = () => { if (!ready) return; if (map.getLayer('nature')) map.setLayoutProperty('nature', 'visibility', W.on || H.on ? 'visible' : 'none'); if (map.getLayer('turbines-3d')) map.setLayoutProperty('turbines-3d', 'visibility', T.on ? 'visible' : 'none'); };      // neither is among `ids`: the map cannot be asked what lies under the mouse in them
  EXTRAS.push((add, css) => {
    map.getSource('turbines-3d') || map.addSource('turbines-3d', {type: 'model', models: {}});
    const dot = (id, colour, sizes) => add({id, type: 'circle', source: id, paint: {'circle-color': colour, 'circle-radius': ['interpolate', ['linear'], ['zoom'], ...sizes], 'circle-stroke-color': css('--bg'), 'circle-stroke-width': 1.2, 'circle-emissive-strength': 1}});
    dot('turbines', '#eef2f4', [7, 1.6, 11, 3, 12.5, 2.4, 15, 2]); dot('lighthouses', '#ffe08a', [7, 2.6, 11, 4, 14, 3]);      // small once the model or the tower stands above it
    add({id: 'turbines-3d', slot: 'middle', type: 'model', source: 'turbines-3d', minzoom: NEAR, paint: {'model-scale': ['array', 'number', 3, ['get', 'scale']], 'model-cast-shadows': true, 'model-receive-shadows': true}});
    add(layer); sync();
    key = ''; stale = true; heights.clear(); towersAt = ''; standing = []; soon();       // a new look: the ground is asked again, and the models are handed over again
    if (wired) return; wired = true;
    for (const type of ['moveend', 'idle']) map.on(type, () => soon());
    map.on('sourcedata', e => { if (e.sourceId === 'streets' && e.tile && treesOn()) { stale = true; soon(); } });      // a tile of the map has come: there may be a wood in it
    map.on('webglcontextrestored', () => { program = null; });
    map.on('click', e => {                               // after the page's own: a click on a mast or on a tower, not only on the dot at its foot
      if (!$('#card').hidden) return;
      const perPixel = 78271.5 * Math.cos(map.getCenter().lat * Math.PI / 180) / 2 ** map.getZoom(), up = Math.sin(map.getPitch() * Math.PI / 180) / perPixel; let best = null, near = 14;
      const reach = (item, high, show) => { const p = map.project([item.lon, item.lat]), top = p.y - high * up, y = Math.max(top, Math.min(p.y, e.point.y)), d = Math.hypot(p.x - e.point.x, y - e.point.y); if (d < near) { near = d; best = () => show(item); } };
      if (T.on && map.getZoom() >= NEAR) for (const t of standing) if (!t.bare) reach(t, HUB * modelScale(t)[0], CARDS.turbines);
      if (H.on && map.getZoom() >= 12) for (const x of H.items) reach(x, lampHeight(x, 0), CARDS.lighthouses);
      best?.();
    });
  });
  const glowBefore = glow; glow = () => { glowBefore(); if (lightsOn() || treesOn()) map.triggerRepaint(); };       // the page calls glow() whenever the light changes
  document.addEventListener('layers-refreshed', () => { if (ready) turbines(); });      // the wind may have changed
  document.addEventListener('forecast-time', () => { if (ready) setTimeout(turbines); });
  document.addEventListener('speed-changed', () => { W.note = SPEED.share < 1 ? NOTE + '; fewer, to keep the map smooth' : NOTE; stale = true; soon(0); rows(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && ready) { map.triggerRepaint(); soon(); } });
  W.start = () => { sync(); stale = true; soon(50); };
  T.start = () => { sync(); loadTurbines(); soon(50); };
  H.start = () => { sync(); loadLights(); soon(50); if (ready) map.triggerRepaint(); };
  $('.layers').addEventListener('click', () => setTimeout(() => { sync(); if (!W.on) clear(); if (!T.on) turbines(); if (!H.on) towers(); }));

  /* ---------- what a click says ---------- */
  const power = kw => kw >= 1000 ? `${+(kw / 1000).toFixed(2)} MW` : `${kw} kW`;
  const windWords = w => !w ? 'not known: no weather place has a wind now' : `${Math.round(w.knots)} knots${w.knots >= 1 && w.from != null ? ' from ' + compass(w.from) : ''} at ${w.name}, ${w.km < 10 ? w.km.toFixed(1) : Math.round(w.km)} km away, ` +
    (w.forecast != null ? `a model's forecast for ${utc(w.forecast)} (Open-Meteo)` : w.own ? `measured ${ago(w.at)} (Department of Meteorology)` : `a model's value for ${Number.isFinite(w.at) ? utc(w.at) : 'an unknown time'} (Open-Meteo)`);
  CARDS.turbines = t => {
    const w = windAt(t.lon, t.lat), n = turns(w?.knots), sized = t.hub || t.rotor;
    card(t.n || 'Wind turbine', t.farm ? `Wind turbine of ${/wind farm/i.test(t.farm) ? t.farm : t.farm + ' wind farm'}` : 'Wind turbine', [['Power', t.kw ? power(t.kw) : null], ['Type', [t.make, t.model].filter(Boolean).join(' ')], ['Hub', t.hub ? `${t.hub} m above the ground` : null],
      ['Rotor', t.rotor ? `${t.rotor} m across` : null], ['Since', t.since], ['Wind', windWords(w)],
      ['Drawn', !w ? 'standing still' : calm || T.still ? 'standing still: this device asked for less motion' : n ? `turning about ${Math.round(n)} times a minute: our estimate` : w.knots > CUT_OUT ? `standing still: above ${CUT_OUT} knots such a turbine is stopped` : `standing still: under about ${CUT_IN} knots such a turbine does not turn`],
      ['Place', `${OSM}${t.osm ? ' (' + t.osm + ')' : ''}`]],
      `Its place is real. The model is an example of its kind, ${sized ? 'at the size that OpenStreetMap gives for this turbine' : `and OpenStreetMap has no size for this one: it is drawn ${HUB} m to the hub and ${Math.round(ROTOR)} m across, like those whose size is known. That is a guess`}. ` +
      'Nobody measures this turbine for the map: how fast it turns and which way it faces are drawn from the wind at the nearest weather place, ten metres above the ground there.');
  };
  const rhythm = x => { if (!x.s) return x.ch ? `${x.ch}: shown steady` : 'no rhythm in OpenStreetMap: shown steady'; const n = x.s.length / 2, all = +x.s.reduce((a, b) => a + b, 0).toFixed(2);
    return `${n === 1 ? 'one flash' : n + ' flashes'} every ${all} seconds${x.ch ? ` (${x.ch})` : ''}`; };
  CARDS.lighthouses = x => card(x.n || 'Lighthouse', 'Lighthouse', [['Greek', x.names?.el], ['Turkish', x.names?.tr], ['Light', rhythm(x)], ['Colour', x.col], ['Light above the sea', x.lh ? `${x.lh} m` : null], ['Tower', x.h ? `${x.h} m high` : null],
    ['Seen from', x.range ? `${x.range} sea miles` : null], ['Now', dark() ? 'lit: the map shows ' + preset() : 'not lit: it is lit when the map shows dusk or night'], ['Source', `${OSM}${x.osm ? ' (' + x.osm + ')' : ''}`]],
    [x.s && x.sg ? 'The number of flashes and their period are OpenStreetMap\'s. How long one flash lasts is our guess.' : '', x.s && calm ? 'Shown steady, because this device asked for less motion.' : '',
      x.b ? '' : 'OpenStreetMap has this lighthouse as a point: the tower is drawn for the eye' + (x.h ? ', as high as OpenStreetMap says.' : x.lh ? ', as high as the light stands above the sea, less the ground.' : ', 12 m high: a guess.'),
      'The light on the map is lit by the light of the map, not by a report from the lighthouse.'].filter(Boolean).join(' '));
  FINDS.lighthouses = {kind: 'Lighthouse', zoom: 16, names: x => [x.n, x.names?.el, x.names?.tr]};
  FINDS.turbines = {kind: t => t.farm ? `Wind turbine of ${t.farm}` : 'Wind turbine', zoom: 15, names: t => [t.n]};
  const farms = () => Object.values(T.items.reduce((all, t) => { if (t.farm) { const f = all[t.farm] ||= {name: t.farm, lon: 0, lat: 0, n: 0, kw: 0}; f.lon += t.lon; f.lat += t.lat; f.kw += t.kw || 0; f.n++; } return all; }, {})).map(f => ({...f, lon: f.lon / f.n, lat: f.lat / f.n}));
  FINDS.windfarms = {kind: f => `Wind farm, ${f.n} turbines in OpenStreetMap`, zoom: 12.6, items: farms, names: f => [f.name], open: f => {
    if (!T.on) { T.on = true; T.start(); show(); rows(); }
    card(f.name, 'Wind farm', [['Turbines', `${f.n} in OpenStreetMap`], ['Power', f.kw ? `${power(f.kw)} together, where OpenStreetMap gives it` : null], ['Wind', windWords(windAt(f.lon, f.lat))], ['Source', OSM]], 'Each turbine has a card of its own.'); }};

  /* for the tests, and for the console */
  W.list = () => ['pine', 'round', 'vine'].flatMap(k => store[k].list.slice(0, store[k].n));
  W.look = () => { clearTimeout(due); due = 0; if (running) running.cancelled = true; clearTimeout(busy); busy = 0; again = false; key = ''; stale = true; towers(); turbines(); slice = performance.now(); const run = work(); let step; do step = run.next(); while (!step.done); return step.value; };       // all at once; true when it could look
  W.triangles = () => ['pine', 'round', 'vine'].reduce((a, k) => a + store[k].n * SHAPES[k][1] / 3, 0);      // of the trees that are drawn now
  W.shapes = Object.fromEntries(KINDS.map(k => [k, SHAPES[k][1] / 3]));
  H.list = (time = H.clock()) => H.all.map(x => ({n: x.n, bare: !!x.bare, tower: !x.b && !x.bare && !modelAt(x), rhythm: x.s || null, lit: lightsOn() && dark() && beat(x, x.n0, time)[0]}));
  H.beat = beat;
  if (T.on) loadTurbines();
  if (H.on) loadLights();
  rows();
}
