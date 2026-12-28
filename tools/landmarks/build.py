"""Landmarks of Cyprus as 3D models, built by Blender from their outlines in OpenStreetMap (outlines.txt) and the measures below.

    python tools/landmarks/build.py                       all of them: 3d/models/*.glb and 3d/landmarks.json
    python tools/landmarks/build.py kolossi --pictures out  one, with pictures from Blender to look at

Needs `pip install bpy numpy pillow` (Python 3.13), or run it inside Blender 5: blender --background --python tools/landmarks/build.py
What is measured and what is estimated stands with every model (`known`, `guessed`) and on its card on the page. Nothing here comes from Mapbox or from
somebody else's 3D model."""
import json, math, os, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent; ROOT = HERE.parents[1]; sys.path.insert(0, str(HERE))
from shapes import Frame, Shape, anticlockwise, arc, area, bake, fresh, glb, inset, mesh, opening, photograph, triangles, PLAIN  # noqa: E402

FOOT = -4.0                                          # every wall starts this far below the ground: the ground of the map is not level


def outlines():
    out, name = {}, None
    for line in (HERE / 'outlines.txt').read_text(encoding='utf-8').splitlines():
        if line.startswith('@'):
            name, place, osm = line[1:].split(); lat, lon = map(float, place.split(',')); out[name] = {'at': [lon, lat], 'osm': osm, 'o': [], 'i': []}
        elif line[:2] in ('o ', 'i '):
            out[name][line[0]].append([tuple(map(float, p.split(','))) for p in line[2:].split()])
    return out


OSM = outlines()
row = lambda a, b, n: [a + (b - a) * (i + .5) / n for i in range(n)]                    # n places evenly along a wall


def kolossi():
    s, at = Shape(), Frame(0, 0, 5.6); r, high = 8.15, 19.4
    slits = lambda *zs: [(m, z, .55, 1.5, 'flat') for z in zs for m in (4.6, 11.7)]
    s.hall(-r, r, -r, r, 0, high, 'stone', 'terrace', at, parapet=.5, deep=.5, south=[(8.15, 5.6, 1.5, 2.9, 'pointed')] + slits(11.2, 15.6), east=[(4.6, 5.4, 1.2, 2.2, 'round'), (11.7, 5.4, 1.2, 2.2, 'round')] + slits(11.6, 15.6),
           north=slits(6, 11.4, 15.6), west=slits(6, 11.4, 15.6))
    s.box(-r, r, -r, r, FOOT, 0, 'old', at=at)
    s.merlons([(-r, -r), (r, -r), (r, r), (-r, r)], high, 'stone', 1.25, 1.6, .6, 1.2, at)
    s.box(-1.7, 1.7, -r - 1.1, -r, 17.6, high + 1.1, 'stone', at=at, floor=True)             # the box above the gate, for defending it
    for u in (-1.45, -.35, .75): s.prism([(-r - 1.0, 16.7), (-r, 15.6), (-r, 17.6), (-r - 1.0, 17.6)], u, u + .7, 'old', at=lambda y, z, x: at(x, y, z), floor=True)
    s.box(-1.3, 1.3, -r - 5.5, -r - 3.2, FOOT, 5.4, 'old', 'terrace', at)                    # the stair and its bridge
    s.box(-1.0, 1.0, -r - 3.2, -r, 5.0, 5.4, 'door', at=at, floor=True)
    for k in range(9): s.box(1.3 + k * .75, 1.3 + (k + 1) * .75, -r - 5.5, -r - 3.6, FOOT, 5.4 - (k + 1) * .56, 'old', at=at)
    for z, w in ((7.9, 2.0), (8.55, 2.0), (9.2, 2.0)): s.box(r, r + .12, -w / 2, w / 2, z, z + .6, 'white', at=at)       # the coat of arms on the east wall
    s.box(-r + .9, -r + 4.0, r - 4.0, r - .9, high - .5, high + 2.2, 'stone', 'terrace', at)       # the head of the spiral stair
    # what is left of the outer court
    for p, q, h in (((9, -14), (24, -14), 1.7), ((24, -14), (24, 12), 1.2), ((9, 12), (24, 12), .9), ((-12, -20), (9, -20), 1.4)):
        x0, x1, y0, y1 = min(p[0], q[0]) - .6, max(p[0], q[0]) + .6, min(p[1], q[1]) - .6, max(p[1], q[1]) + .6; s.box(x0, x1, y0, y1, FOOT, h, 'old', at=at)
    return s


def minaret(s, x, y, z, high, r, at, balcony=.62):
    b = z + (high - z) * balcony; tip = high - (high - z) * .16; foot = min(3.4, (high - z) * .12)
    s.turned([(r * 1.45, z), (r * 1.45, z + foot * .65), (r, z + foot), (r * .96, b - 1.2), (r * 1.75, b), (r * 1.75, b + 1.05), (r * .92, b + 1.05), (r * .86, tip), (r * 1.12, tip), (.06, high - 1.0), (.05, high)], x, y, 'white', 14, at,
             names=['stone', 'stone', 'stone', 'stone', 'stone', 'stone', 'stone', 'stone', 'lead', 'lead'])
    a = math.radians(200); w = r * .42                                             # the door to the balcony
    s.face([at(x + r * .97 * math.cos(a) + w * i * math.sin(a), y + r * .97 * math.sin(a) - w * i * math.cos(a), h) for i, h in ((-1, b + 1.05), (1, b + 1.05), (1, b + 2.6), (-1, b + 2.6))], 'shade')


def selimiye():
    s, at = Shape(), Frame(-38.65, -3.15, 4.5)                                           # u runs from the west front to the apse, v to the north
    N, A, high, low = 5.7, 11.7, 20.5, 11.2; bays = 5; u0, u1 = 8.0, 55.0; step = (u1 - u0) / bays
    # west front: porch with three doors, two towers that were never finished
    s.hall(0, 6.5, -A, A, 0, 12.2, 'stone', 'terrace', at, parapet=.6, deep=1.3, inside='shade', west=[(A, 0, 5.2, 9.2), (4.1, 0, 3.6, 7.2), (2 * A - 4.1, 0, 3.6, 7.2)], north=[(3.2, 0, 3.4, 7.2)], south=[(3.2, 0, 3.4, 7.2)])
    for v in (-A - .5, -N - .9, N - .3, A - .7): s.prism([(-1.5, v), (0, v), (0, v + 1.2), (-1.5, v + 1.2)], 0, 12.0, 'stone', at=at, shrink=.12)
    for sign in (-1, 1):
        a, b = sorted((sign * (N + .1), sign * (A + .3)))
        s.hall(6.5, 13.5, a, b, 0, 19.2, 'stone', 'terrace', at, parapet=.7, deep=.6, west=[((b - a) / 2, 13.4, 1.7, 4.6)], north=[(3.5, 13.0, 1.8, 4.8)], south=[(3.5, 13.0, 1.8, 4.8)])
        s.merlons([(6.5, a), (13.5, a), (13.5, b), (6.5, b)], 19.2, 'stone', .8, .9, .5, .8, at)
        minaret(s, 10.2, (a + b) / 2, 18.6, 49, 1.35, at)
    s.hall(6.5, 9.5, -N, N, 0, high + .8, 'stone', 'terrace', at, deep=.8, west=[(N, 11.6, 6.4, 7.6)])      # the great west window
    # nave and aisles
    tall = [(m - u0, 13.0, 4.0, 6.2) for m in row(u0, u1, bays)]; side = [(m - u0, 3.2, 3.4, 6.0) for m in row(u0, u1, bays)]
    s.hall(u0, u1 + 6, -N, N, low - 1, high, 'stone', 'terrace', at, parapet=.7, deep=.6, south=tall, north=[((u1 + 6 - u0) - m, *r) for m, *r in tall])
    for sign in (-1, 1):
        a, b = sorted((sign * N, sign * A))
        s.hall(u0 + 3, u1, a, b, 0, low, 'stone', 'terrace', at, parapet=.5, deep=.6, **({'south': [(m - 3, *r) for m, *r in side]} if sign < 0 else {'north': [((u1 - u0) - m, *r) for m, *r in side]}))
        for k in range(1, bays + 1):
            u = u0 + k * step
            s.box(u - .9, u + .9, *sorted((sign * A, sign * (A + 2.3))), 0, 13.4, 'stone', at=at, shrink=.12)
            s.flyer(u, sign * (N - .1), sign * (A + .6), high - 2.2, 13.0, 'stone', at)
    # choir: the apse with a lower walk around it
    s.turned([(5.75, low - 1), (5.75, high), (5.2, high), (5.2, high - .7)], u1 + 6, 0, 'stone', 10, at, start=-90, sweep=180); s.filled([(u1 + 6, -5.2)] + arc(u1 + 6, 0, 5.2, -90, 90, 10) + [(u1 + 6, 5.2)], [], lambda x, y: at(x, y, high - .7), 'terrace')
    s.turned([(A, 0), (A, low - .6), (A - .5, low - .6), (A - .5, low - 1.1)], u1 + 5.4, 0, 'stone', 12, at, start=-90, sweep=180); s.filled(arc(u1 + 5.4, 0, A - .5, -90, 90, 12), [], lambda x, y: at(x, y, low - 1.1), 'terrace')
    for a in (-72, -36, 0, 36, 72):
        c, d = math.cos(math.radians(a)), math.sin(math.radians(a)); m = Frame(*at(u1 + 5.4 + c * A, d * A)[:2], 4.5 + a)
        s.box(-.3, 2.0, -.8, .8, 0, 12.4, 'stone', at=m, shrink=.12)
        p = Frame(*at(u1 + 6, 0)[:2], 4.5 + a); s.flyer(0, 5.6, A + .2, high - 2.4, 12.2, 'stone', lambda u, v, z, p=p: p(v, -u, z), n=4)
    for a in (-54, -18, 18, 54):                                                     # the windows of the apse
        p = Frame(*at(u1 + 6, 0)[:2], 4.5 + a)
        for r, z, w, h in ((5.80, 12.6, 1.5, 6.0), (A + .06, 3.4, 2.0, 5.0)): s.filled(opening(0, z, w, h), [], lambda x, y, r=r, p=p: p(r * (.985 if r < 6 else .992), x, y), 'window')
    # chapels, from the outline
    s.prism([(9.4, 20.0), (30.3, 22.0), (31.6, 12.6), (9.0, 11.8)], 0, 10.4, 'stone', 'terrace'); s.prism([(-8.0, -22.0), (-16.2, -22.0), (-16.6, -13.7), (-7.7, -13.6)], 0, 7.6, 'stone', 'terrace')
    s.prism([(9.2, -13.2), (9.6, -17.4), (14.3, -21.0), (20.4, -19.9), (23.7, -16.3), (26.0, -13.2), (26, -10), (9.2, -10)], 0, 9.4, 'stone', 'terrace')
    s.prism(OSM['selimiye']['o'][0], FOOT, .02, 'old')
    return s


def lala_mustafa():
    s, at = Shape(), Frame(-26.6, -9.2, 22.65)
    N, A, high, low = 5.4, 11.3, 23.0, 13.4; bays = 6; u0, u1 = 8.5, 44.5; step = (u1 - u0) / bays
    # the west front: three doors under pointed gables, a great window, two broken towers
    s.hall(0, 8.5, -A - .6, A + .6, 0, 13.6, 'stone', 'terrace', at, parapet=.5, deep=1.5, inside='shade', west=[(A + .6, 0, 4.4, 8.4), (4.2, 0, 3.2, 6.6), (2 * A + 1.2 - 4.2, 0, 3.2, 6.6)])
    for v, w, z, h in ((0, 3.4, 8.2, 6.6), (-A + 3, 2.5, 6.4, 5.0), (A - 3, 2.5, 6.4, 5.0)):
        s.filled([(v - w, z), (v + w, z), (v, z + h)], [], lambda y, zz: at(-.35, -y, zz), 'stone'); s.face([at(-.35, v - w, z), at(0, v - w, z), at(0, v, z + h), at(-.35, v, z + h)][::-1], 'old'); s.face([at(-.35, v + w, z), at(0, v + w, z), at(0, v, z + h), at(-.35, v, z + h)], 'old')
    s.hall(1.0, 5.5, -N - .2, N + .2, 13.0, high + 1.4, 'stone', 'terrace', at, deep=.7, west=[(N + .2, 13.8, 7.6, 9.4)])
    s.gable(1.0, 5.5, -N - .2, N + .2, high + 1.4, 3.6, 'stone', 'stone', at, over=0)
    for k in (-2.3, -.8, .8, 2.3): s.box(1.2, 1.55, k - .12, k + .12, 13.8, 20.2, 'stone', at=at)                          # the stone bars of the great window
    for sign, top in ((-1, 27.5), (1, 29.5)):
        a, b = sorted((sign * (N + .2), sign * (A + .8)))
        s.hall(.4, 7.6, a, b, 13.0, top, 'stone', 'terrace', at, parapet=.9, deep=.6, **{k: [((b - a) / 2 if k in ('west', 'east') else 3.6, 15.0, 2.6, top - 17.6)] for k in ('west', 'east', 'north', 'south')})
        for u, v in ((.4, a), (.4, b), (7.6, a), (7.6, b)): s.box(u - .7, u + .7, v - .7, v + .7, 0 if u < 1 else 12, top + .8, 'stone', at=at, shrink=.1)
    minaret(s, 4.6, A - 1.6, 29.0, 41, .95, at, .5)
    tall = [(m - u0, 14.6, 2.6, 7.0) for m in row(u0, u1, bays)]; side = [(m - u0, 3.0, 2.8, 8.0) for m in row(u0, u1, bays)]
    s.hall(u0 - 3, u1, -N, N, low - 1, high, 'stone', 'terrace', at, parapet=.7, deep=.6, south=[(m + 3, *r) for m, *r in tall], north=[(u1 - u0 - m, *r) for m, *r in tall])
    for sign in (-1, 1):
        a, b = sorted((sign * N, sign * A))
        s.hall(u0, u1, a, b, 0, low, 'stone', 'terrace', at, parapet=.5, deep=.6, **({'south': side} if sign < 0 else {'north': [(u1 - u0 - m, *r) for m, *r in side]}))
        for k in range(bays + 1):
            u = u0 + k * step; s.box(u - .7, u + .7, *sorted((sign * A, sign * (A + 1.7))), 0, 15.4, 'stone', at=at, shrink=.1); s.turned([(.75, 15.4), (.5, 16.2), (0, 18.4)], u, sign * (A + .85), 'stone', 4, at, start=45)
            if k: s.flyer(u, sign * (N - .1), sign * (A + .4), high - 2.0, 14.8, 'stone', at, thick=.6, deep=1.2)
        for m in row(u0, u1, bays):                                                 # a small gable over every upper window
            v = sign * (N + .05); t = [(m - 1.75, high - .9), (m + 1.75, high - .9), (m, high + 2.2)]
            for d in (0, .4): s.filled(t, [], lambda x, z, d=d: at(x, v - sign * d, z), 'stone', back=(sign > 0) != (d > 0))
    # three choirs side by side, each a half ring of tall windows
    for v, r, h in ((0, 5.4, high), (-8.4, 3.0, low + .4), (8.4, 3.0, low + .4)):
        s.turned([(r, 0), (r, h), (r - .5, h), (r - .5, h - .6)], u1, v, 'stone', 6, at, start=-90, sweep=180); s.filled(arc(u1, v, r - .5, -90, 90, 6), [], lambda x, y, h=h: at(x, y, h - .6), 'terrace')
        for k in range(6):
            a = -75 + 30 * k; p = Frame(*at(u1, v)[:2], 22.65 + a); f = r * math.cos(math.radians(15)) + .03
            s.filled(opening(0, 3.2 if r < 4 else 11.6, r * .28, h - (5.4 if r < 4 else 14.2)), [], lambda x, y, f=f, p=p: p(f, x, y), 'window')
            if r > 4: s.filled(opening(0, 3.0, r * .28, 6.8), [], lambda x, y, f=f, p=p: p(f, x, y), 'window')
    s.prism(OSM['lala-mustafa']['o'][0], FOOT, .02, 'old')
    return s


def paphos_castle():
    s, at = Shape(), Frame(0, 0, 0); ring = OSM['paphos-castle']['o'][0]
    d = math.degrees(math.atan2(19.0 - -4.7, -1.2 - 18.5)); at = Frame(-1.2, -.4, d)                # u along the long side, to the north-west
    s.prism(ring, FOOT, 3.2, 'old', 'terrace')                                               # the platform in the water
    a, b = 13.6, 8.4; high = 11.4
    ports = lambda n, w: [(m, 5.2, .8, 1.0, 'flat') for m in row(0, w, n)] + [(m, 8.6, .55, 1.1, 'flat') for m in row(0, w, n + 1)]
    s.hall(-a, a, -b, b, 0, high, 'stone', 'terrace', at, parapet=1.1, deep=.6, inside='shade', south=[(a, 3.2, 2.2, 3.4, 'round'), (6, 6.4, .8, 1.0, 'flat'), (21, 6.4, .8, 1.0, 'flat')], north=ports(4, 2 * a), east=ports(2, 2 * b), west=ports(2, 2 * b))
    s.merlons([(-a, -b), (a, -b), (a, b), (-a, b)], high, 'stone', 2.6, .9, .8, 1.2, at)
    s.hall(2.2, 9.8, -4.0, 4.0, high - 1.1, 16.4, 'stone', 'terrace', at, parapet=.8, deep=.5, inside='shade', west=[(4, high - .9, 1.3, 2.4, 'round')], south=[(3.8, 13, .6, 1.2, 'flat')], north=[(3.8, 13, .6, 1.2, 'flat')])
    s.box(-1.3, 1.3, -b - 12, -b - .02, 2.5, 3.35, 'old', 'terrace', at, floor=True); s.box(-1.0, 1.0, -b - 9, -b - 7.4, FOOT, 2.5, 'old', at=at)     # the bridge to the shore
    return s


def lazarus():
    s, at = Shape(), Frame(0, 0, 0); w, e, b = -16.6, 13.4, 7.4                                  # the church, and its porch along the south side
    lancets = [(m, 3.6, .9, 2.6, 'round') for m in row(0, e - w, 6)]
    s.hall(w, e, -b, 11.0, 0, 8.6, 'stone', 'terrace', at, deep=.5, north=lancets, south=[(m, 6.2, .9, 1.6, 'round') for m in row(0, e - w, 6)], west=[(9.2, 0, 2.4, 4.4, 'round'), (4, 3.4, .9, 2.4, 'round'), (14.4, 3.4, .9, 2.4, 'round')])
    s.box(w, e, -b, 11.0, FOOT, 0, 'old', at=at)
    mid = 1.8
    s.box(w + .1, e - .1, mid - 4.2, mid + 4.2, 8.6, 10.6, 'stone', at=at); s.gable(w + .1, e - .1, mid - 4.2, mid + 4.2, 10.6, 1.5, 'tiles', 'stone', at)
    for v0, v1, up in ((-b, mid - 4.2, 1), (mid + 4.2, 11.0, -1)):                                   # the lower roofs lean against the nave
        z0, z1 = (8.6, 10.2) if up > 0 else (10.2, 8.6); s.face([at(w, v0, z0 + .05), at(e, v0, z0 + .05), at(e, v1, z1 + .05), at(w, v1, z1 + .05)], 'tiles')
        for u, turn in ((w, 1), (e, 0)): p = [at(u, v0, 8.6), at(u, v1, 8.6), at(u, v1 if up > 0 else v0, 10.25)]; s.face(p[::-1] if turn else p, 'stone')
    for u in (-10.6, -1.6, 7.4):                                                       # three drums, whose domes were never rebuilt to their old height
        s.turned([(3.1, 10.4), (3.1, 13.4), (3.35, 13.4), (3.35, 13.7)], u, mid, 'stone', 12, at); s.turned([(3.35, 13.7), (1.7, 14.7), (0, 15.1)], u, mid, 'tiles', 12, at)
        for k in range(6): p = Frame(*at(u, mid)[:2], 60 * k + 15); s.filled(opening(0, 11.3, .6, 1.5, 'round', 2), [], lambda x, y, p=p: p(3.05, x, y), 'window')
    for v, r, h in ((mid, 3.0, 8.2), (-3.8, 1.9, 6.4), (7.6, 1.9, 6.4)):
        s.turned([(r, FOOT), (r, h)], e, v, 'stone', 8, at, start=-90, sweep=180); s.turned([(r + .25, h), (r * .5, h + r * .45), (0, h + r * .55)], e, v, 'tiles', 8, at, start=-90, sweep=180)
    # the porch: seven arches
    n = 7; p0, p1 = w, e - 4.6; wide = p1 - p0
    s.wall((p0, -11.0), (p1, -11.0), 0, 5.6, 'stone', [opening(m, 0, 2.7, 4.5, 'pointed') for m in row(0, wide, n)], 1.0, 'shade', at)
    s.wall((p0, -b), (p0, -11.0), 0, 5.6, 'stone', [opening(1.8, 0, 2.2, 4.2, 'pointed')], 1.0, 'shade', at); s.box(p0, p1, -11.0, -b, FOOT, 0, 'old', at=at)
    s.face([at(p0, -11.3, 5.5), at(p1, -11.3, 5.5), at(p1, -b, 6.6), at(p0, -b, 6.6)], 'tiles')
    # the bell tower: four storeys, open on top
    c, d = e - 2.4, -8.9; z = 0
    for k, (r, h) in enumerate(((2.35, 6.4), (2.15, 5.2), (1.95, 4.8), (1.75, 4.2))):
        o = [(r, z + (3.2 if k == 0 else .9), 1.0 if k == 0 else 1.5 - .1 * k, 2.0 if k == 0 else h - 1.7, 'round')]
        s.hall(c - r, c + r, d - r, d + r, z, z + h, 'stone', 'terrace', at, deep=.5, inside='shade' if k else 'window', south=o, east=o, north=o, west=o); z += h
        s.box(c - r - .25, c + r + .25, d - r - .25, d + r + .25, z - .3, z, 'white', at=at, floor=True)
    s.turned([(1.55, z), (1.55, z + .7)], c, d, 'stone', 8, at); s.dome(c, d, 1.55, z + .7, 1.5, 'lead', 8, 3, at); s.box(c - .06, c + .06, d - .06, d + .06, z + 2.1, z + 3.6, 'white', at=at); s.box(c - .06, c + .06, d - .45, d + .45, z + 2.9, z + 3.05, 'white', at=at, floor=True)
    s.box(c - 2.35, c + 2.35, d - 2.35, d + 2.35, FOOT, 0, 'old', at=at)
    return s


def tekke():
    s, ring = Shape(), OSM['tekke']['o'][0]; at = Frame(-.4, 1.4, -8.6)                          # v points north, away from Mecca's side
    s.prism(ring, FOOT, .02, 'old')
    s.hall(-7.4, 7.4, -5.6, 5.8, 0, 7.4, 'white', 'terrace', at, deep=.5, **{k: [(m, 2.0, 1.0, 2.2, 'flat') for m in row(0, 14.8 if k in ('north', 'south') else 11.4, 3)] + [(m, 5.0, .8, 1.4, 'round') for m in row(0, 14.8 if k in ('north', 'south') else 11.4, 3)] for k in ('east', 'west', 'south')})
    s.turned([(5.9, 7.4), (5.9, 9.6), (6.1, 9.6), (6.1, 9.9)], 0, .1, 'white', 8, at, start=22.5); s.dome(0, .1, 5.55, 9.9, 4.9, 'lead', 24, 6, at); s.turned([(.12, 14.7), (.12, 16.2), (0, 16.3)], 0, .1, 'lead', 5, at)
    for k in range(8): p = Frame(*at(0, .1)[:2], -8.6 + 45 * k); s.filled(opening(0, 7.9, .7, 1.2, 'round', 2), [], lambda x, y, p=p: p(5.48, x, y), 'window')
    # the porch on the north side, five arches wide
    s.wall((8.4, 16.4), (-8.4, 16.4), 0, 5.4, 'white', [opening(m, 0, 2.5, 4.2, 'pointed') for m in row(0, 16.8, 5)], 1.4, 'shade', at); s.wall((-8.4, 16.4), (-8.4, 10.6), 0, 5.4, 'white', [opening(2.9, 0, 2.8, 4.2, 'pointed')], 1.4, 'shade', at)
    s.wall((8.4, 10.6), (8.4, 16.4), 0, 5.4, 'white', [opening(2.9, 0, 2.8, 4.2, 'pointed')], 1.4, 'shade', at); s.wall((-8.4, 10.6), (8.4, 10.6), 0, 5.4, 'white', at=at); s.box(-5.8, 5.8, 5.8, 10.6, 0, 6.2, 'white', 'terrace', at)
    s.filled([(-8.8, 10.4), (8.8, 10.4), (8.8, 16.8), (-8.8, 16.8)], [], lambda x, y: at(x, y, 5.4), 'terrace')
    # the tomb to the south, with a dome of its own
    s.hall(-7.0, 7.4, -20.2, -5.6, 0, 5.6, 'white', 'terrace', at, deep=.4, south=[(m, 1.8, .9, 1.9, 'flat') for m in row(0, 14.4, 4)], east=[(m, 1.8, .9, 1.9, 'flat') for m in row(0, 14.6, 4)], west=[(m, 1.8, .9, 1.9, 'flat') for m in row(0, 14.6, 4)])
    s.turned([(4.0, 5.6), (4.0, 7.2)], .2, -12.4, 'white', 8, at, start=22.5); s.dome(.2, -12.4, 3.7, 7.2, 3.3, 'lead', 20, 5, at); s.turned([(.1, 10.4), (.1, 11.5), (0, 11.6)], .2, -12.4, 'lead', 5, at)
    minaret(s, -7.4, 7.6, 0, 23.0, .95, at, .66)
    return s


def buyuk_han():
    s = Shape(); ring, yard = anticlockwise(OSM['buyuk-han']['o'][0]), anticlockwise(OSM['buyuk-han']['i'][0]); high = 8.4
    # outside: plain below, a row of small windows above, two gates
    for i in range(len(ring)):
        p, q = ring[i], ring[(i + 1) % len(ring)]; n = math.dist(p, q); k = max(1, round(n / 4.6))
        o = [opening(m, 5.2, .9, 1.4, 'flat') for m in row(0, n, k)]
        gate = {2: (.62, 3.4, 5.0), 5: (.5, 2.6, 4.2)}.get(i)
        if gate: o = [w for w in o if abs(w[0][0] + .45 - n * gate[0]) > 3.4] + [opening(n * gate[0], 0, gate[1], gate[2])]
        s.wall(p, q, 0, high, 'stone', o, .8, 'window' if not gate else 'shade')
    s.prism(ring, FOOT, 0, 'old', holes=[yard])
    # inside: pointed arches below, round ones above
    for i in range(len(yard)):
        p, q = yard[(i + 1) % len(yard)], yard[i]; n = math.dist(p, q); k = max(2, round(n / 3.5)); w = n / k
        s.wall(p, q, 0, high, 'stone', [opening(m, 0, w * .72, 3.7) for m in row(0, n, k)] + [opening(m, 4.6, w * .68, 2.9, 'round', 3) for m in row(0, n, k)], 1.5, 'shade')
    s.filled(ring, [yard], lambda x, y: (x, y, high), 'terrace'); s.filled(yard, [], lambda x, y: (x, y, .03), 'terrace')
    lip = inset(ring, .4)
    for i in range(len(ring)):                                                        # a low edge around the roof
        a, b, c, d = ring[i], ring[(i + 1) % len(ring)], lip[(i + 1) % len(ring)], lip[i]; z = high + .5
        s.face([(*a, high), (*b, high), (*b, z), (*a, z)], 'stone'); s.face([(*a, z), (*b, z), (*c, z), (*d, z)], 'stone'); s.face([(*c, high), (*d, high), (*d, z), (*c, z)], 'stone')
    line = inset(ring, 1.7)                                                            # the chimneys: one for each room
    for i in range(len(line)):
        p, q = line[i], line[(i + 1) % len(line)]; n = math.dist(p, q)
        for m in row(0, n, max(1, round(n / 5.6))):
            x, y = p[0] + (q[0] - p[0]) * m / n, p[1] + (q[1] - p[1]) * m / n; s.turned([(.55, high), (.5, high + 2.0), (.72, high + 2.0), (.0, high + 3.0)], x, y, 'stone', 6)
    # the small mosque in the middle, on pillars over its fountain
    x, y = -1.6, -.9
    for k in range(8): a = math.radians(45 * k + 22.5); s.turned([(.32, 0), (.32, 3.0)], x + 2.6 * math.cos(a), y + 2.6 * math.sin(a), 'stone', 6)
    s.turned([(1.0, 0), (1.0, .9), (0, .9)], x, y, 'old', 8); s.turned([(0, 3.0), (3.0, 3.0), (3.0, 6.9), (3.2, 6.9), (3.2, 7.1), (2.7, 7.1)], x, y, 'stone', 8, start=22.5); s.dome(x, y, 2.7, 7.1, 2.4, 'lead', 16, 4)
    for k in range(8): p = Frame(x, y, 45 * k); s.filled(opening(0, 4.4, .8, 1.6, 'round', 2), [], lambda u, z, p=p: p(3.0 * math.cos(math.radians(22.5)) + .03, u, z), 'window')
    return s


def fortress(name, high, towers, tooth=(1.7, 1.3, .8, 1.5), yard_high=0.0):
    """A ring of walls from the outline, with a walk on top. towers: (x, y, radius, extra height) or a list of corners."""
    s = Shape(); ring, yard = anticlockwise(OSM[name]['o'][0]), anticlockwise(OSM[name]['i'][0])
    s.prism(ring, FOOT * 2, high, 'stone', 'terrace', holes=[yard]); s.filled(yard, [], lambda x, y: (x, y, yard_high + .03), 'terrace'); wide, tall, thick, gap = tooth
    s.merlons(ring, high, 'stone', wide, tall, thick, gap)
    return s, ring, yard


def kyrenia_castle():
    s, ring, yard = fortress('kyrenia-castle', 14.0, None)
    for x, y, r, more in ((-64.2, 74.9, 12.6, 1.6), (64.2, -67.4, 12.4, 1.6), (39.8, 55.8, 5.4, 3.2)):                 # round towers rise a little above the walls
        s.turned([(r, 13), (r, 14 + more), (r - 1.6, 14 + more), (r - 1.6, 14 + more - 1.0)], x, y, 'stone', 20); s.merlons(arc(x, y, r, 0, 342, 19), 14 + more, 'stone', 1.6, 1.2, .7, 1.6)
    bastion = [(-64.6, -47.9), (-64.3, -87.2), (-31.0, -80.4), (-29.6, -68.2), (-41.0, -61.0), (-47.6, -44.0)]
    s.prism(bastion, 13, 15.8, 'stone', 'terrace'); s.merlons(anticlockwise(bastion), 15.8, 'stone', 2.2, 1.3, 1.0, 1.8)
    # the royal rooms along the west side of the yard, the chapel, the guard rooms
    west = Frame(-50.0, 48.0, -80.4)
    s.hall(4, 74, .5, 9.5, 0, 10.6, 'old', 'terrace', west, parapet=.5, deep=.6, inside='shade', north=[(m, 0, 2.6, 4.4) for m in row(0, 70, 11)] + [(m, 6.4, 1.3, 2.4, 'round') for m in row(0, 70, 11)])
    s.hall(18, 38, .5, 10.5, 10.4, 14.6, 'old', 'terrace', west, parapet=.6, deep=.5, inside='shade', north=[(m, 11.4, 1.5, 2.2, 'round') for m in row(0, 20, 4)])
    north = Frame(-20, 35.6, 6.9); s.hall(2, 44, -9, -.6, 0, 6.8, 'old', 'terrace', north, parapet=.5, deep=.6, inside='shade', south=[(m, 0, 2.6, 4.2) for m in row(0, 42, 8)])
    east = Frame(42.0, -7.5, -79.0); s.hall(-34, -4, -9.4, -1.0, 0, 6.4, 'old', 'terrace', east, parapet=.5, deep=.6, inside='shade', south=[(m, 0, 2.6, 4.2) for m in row(0, 30, 6)])
    s.turned([(0, 10.6), (2.6, 10.6), (2.6, 13.8)], -40.2, -56.0, 'old', 8); s.dome(-40.2, -56.0, 2.6, 13.8, 1.9, 'lead', 12, 3)                                # the church of Saint George
    return s


def othello():
    s, ring, yard = fortress('othello', 9.6, None, (1.9, 1.2, .8, 1.7))
    for x, y, r, more in ((-40.6, -32.8, 5.9, 1.2), (-40.2, 32.8, 5.6, 1.2), (36.2, 17.2, 10.0, 1.2), (36.1, -31.9, 6.1, 1.2)):
        s.turned([(r, 8.6), (r, 9.6 + more), (r - 1.4, 9.6 + more), (r - 1.4, 9.6 + more - .9)], x, y, 'stone', 18); s.merlons(arc(x, y, r, 0, 340, 17), 9.6 + more, 'stone', 1.4, 1.1, .7, 1.5)
    hall = Frame(-20, 3.0, 2.95); s.hall(0, 47, -5.6, -.2, 0, 7.0, 'old', 'terrace', hall, parapet=.4, deep=.8, inside='shade', south=[(m, 0, 4.2, 5.4) for m in row(0, 47, 7)])                    # the great hall
    south = Frame(-20, -14.4, 2.2); s.hall(0, 31, .4, 4.4, 0, 5.4, 'old', 'terrace', south, parapet=.4, deep=.8, inside='shade', north=[(m, 0, 3.0, 4.0) for m in row(0, 31, 6)])
    return s


def gsp_stadium():
    from shapely.geometry import LineString, Polygon
    s = Shape(); ring = Polygon(OSM['gsp-stadium']['o'][0]); cx, cy, tilt = -4.0, -3.2, 101.3; steps = 72
    near, far = [], []                                               # the inner and the outer edge of the stands, all the way round
    for i in range(steps):
        a = math.tau * i / steps; ray = LineString([(cx, cy), (cx + 140 * math.cos(a), cy + 140 * math.sin(a))]).intersection(ring)
        d = [math.dist((cx, cy), p) for g in getattr(ray, 'geoms', [ray]) for p in g.coords] if not ray.is_empty else []
        near.append(min(d) if d else None); far.append(max(d) if d else None)
    at = lambda i, r, z: (cx + r * math.cos(math.tau * i / steps), cy + r * math.sin(math.tau * i / steps), z)
    for i in range(steps):
        j = (i + 1) % steps
        if None in (near[i], near[j]) or abs(near[i] - near[j]) > 16 or abs(far[i] - far[j]) > 16: continue
        n0, n1, f0, f1 = near[i], near[j], far[i], far[j]; m0, m1 = n0 + (f0 - n0) * .52, n1 + (f1 - n1) * .52; what = 'orange' if (i // 6) % 2 else 'seats'
        s.face([at(i, n0, 0), at(i, n0, 1.4), at(j, n1, 1.4), at(j, n1, 0)], 'concrete'); s.face([at(i, n0, 1.4), at(i, m0, 7.4), at(j, m1, 7.4), at(j, n1, 1.4)], what)
        g0, g1 = f0 - .5, f1 - .5                                        # the rail along the top is half a metre thick
        s.face([at(i, m0, 7.4), at(i, m0, 9.6), at(j, m1, 9.6), at(j, m1, 7.4)], 'concrete'); s.face([at(i, m0, 9.6), at(i, g0, 17.4), at(j, g1, 17.4), at(j, m1, 9.6)], what)
        s.face([at(i, g0, 17.4), at(i, g0, 18.6), at(j, g1, 18.6), at(j, g1, 17.4)], 'concrete'); s.face([at(i, g0, 18.6), at(i, f0, 18.6), at(j, f1, 18.6), at(j, g1, 18.6)], 'concrete')
        s.face([at(j, f1, 18.6), at(i, f0, 18.6), at(i, f0, FOOT), at(j, f1, FOOT)], 'concrete')
        for a, b in ((i, None), (j, None)):
            k = (a - 1) % steps if a == i else (a + 1) % steps
            if near[k] is None or abs(near[k] - near[a]) > 16 or abs(far[k] - far[a]) > 16:                       # the end of a stand
                n, f = near[a], far[a]; p = [at(a, n, FOOT), at(a, f, FOOT), at(a, f, 18.6), at(a, n + (f - n) * .52, 9.6), at(a, n, 1.4)]; s.face(p if a == i else p[::-1], 'concrete')
    p = Frame(cx, cy, tilt)                                               # the pitch, 105 by 68
    s.box(-58, 58, -38, 38, -.5, .12, 'grass', at=p)
    band = lambda u0, u1, v0, v1: s.filled([(u0, v0), (u1, v0), (u1, v1), (u0, v1)], [], lambda x, y: p(x, y, .16), 'line')
    for v in (-34, 33.7): band(-52.5, 52.5, v, v + .3)
    for u in (-52.5, -.15, 52.2): band(u, u + .3, -34, 34)
    for sign in (-1, 1):
        u = sign * 36; band(min(u, u + .3 * sign), max(u, u + .3 * sign), -20.2, 20.2)
        for v in (-20.2, 19.9): band(*sorted((sign * 52.5, u)), v, v + .3)
    s.filled(arc(0, 0, 9.3, 0, 360, 28)[:-1], [arc(0, 0, 9.0, 0, 360, 28)[:-1]], lambda x, y: p(x, y, .16), 'line')
    # the main stand in the west, with its roof hanging from four masts
    q = Frame(-93.0, -21.5, tilt)
    s.prism([(-40, -30), (40, -30), (40, 8), (-40, 8)], FOOT, 11.0, 'concrete', 'terrace', at=lambda u, v, z: q(u, -v, z))
    s.face([q(40, -30, 1.4), q(40, -8, 13), q(-40, -8, 13), q(-40, -30, 1.4)], 'orange'); s.face([q(40, -8, 13), q(40, -8, 15), q(-40, -8, 15), q(-40, -8, 13)], 'concrete')
    s.face([q(-41, 31, 23), q(-41, -31, 26.5), q(41, -31, 26.5), q(41, 31, 23)], 'steel'); s.face([q(-41, 31, 22.4), q(41, 31, 22.4), q(41, -31, 25.9), q(-41, -31, 25.9)], 'steel')
    for a, b in (((-41, 31), (41, 31)), ((41, -31), (-41, -31)), ((41, 31), (41, -31)), ((-41, -31), (-41, 31))): z = lambda v: 23 if v > 0 else 26.5; s.face([q(*a, z(a[1]) - .6), q(*a, z(a[1])), q(*b, z(b[1])), q(*b, z(b[1]) - .6)], 'steel')
    s.hall(-38, 38, 8, 24, 0, 21, 'concrete', 'terrace', q, deep=.4, north=[(m, z, 5.6, 2.6, 'flat') for m in row(0, 76, 10) for z in (4, 9, 14)])
    for u in (-30, -10, 10, 30): s.turned([(.7, 0), (.5, 40)], *q(u, 12)[:2], 'steel', 6)
    for u, v in ((-66, -50), (66, -50), (-66, 46), (66, 46)):                                    # floodlights
        x, y, _ = p(u, v); s.turned([(.6, 0), (.4, 42)], x, y, 'steel', 6); f = Frame(x, y, math.degrees(math.atan2(cy - y, cx - x))); s.box(-.3, .3, -4, 4, 40, 45, 'white', at=f, floor=True)
    return s


LANDMARKS = {'kolossi': kolossi, 'selimiye': selimiye, 'lala-mustafa': lala_mustafa, 'paphos-castle': paphos_castle, 'lazarus': lazarus, 'tekke': tekke, 'buyuk-han': buyuk_han, 'kyrenia-castle': kyrenia_castle, 'othello': othello, 'gsp-stadium': gsp_stadium}


# ---------- what the page needs to know ----------
WIKI = 'https://en.wikipedia.org/wiki/'
INFO = {  # name, Greek, Turkish, what it is, height in metres, what is known about its size, what was estimated, more about it
    'kolossi': ('Kolossi Castle', 'Κάστρο Κολοσσίου', 'Kolossi Kalesi', 'Tower of the Knights Hospitaller, built in 1454', 21, 'Height 21 m, 17 by 17 m', 'windows, battlements and stair', WIKI + 'Kolossi_Castle'),
    'selimiye': ('Selimiye Mosque', 'Τέμενος Σελιμιγιέ', 'Selimiye Camii', 'Built as the Cathedral of Saint Sophia, the largest and oldest Gothic church left on the island. Its minarets came in 1570', 49, 'Inside 66 by 21 m', 'all heights, windows and buttresses', WIKI + 'Selimiye_Mosque,_Nicosia'),
    'lala-mustafa': ('Lala Mustafa Pasha Mosque', 'Τέμενος Λαλά Μουσταφά Πασά', 'Lala Mustafa Paşa Camii', 'Built as the Cathedral of Saint Nicholas, the largest medieval building in Famagusta. A mosque since 1571', 41, '', 'all heights, windows and buttresses', WIKI + 'Lala_Mustafa_Pasha_Mosque'),
    'paphos-castle': ('Paphos Castle', 'Κάστρο Πάφου', 'Baf Kalesi', 'Fort at the harbour of Paphos', 16, '', 'heights, windows and the tower on the roof', WIKI + 'Paphos_Castle'),
    'lazarus': ('Church of Saint Lazarus', 'Ναός Αγίου Λαζάρου', 'Aziz Lazarus Kilisesi', 'Church in the old town of Larnaca', 25, '', 'heights, domes, porch and bell tower', WIKI + 'Church_of_Saint_Lazarus,_Larnaca'),
    'tekke': ('Hala Sultan Tekke', 'Χαλά Σουλτάν Τεκκές', 'Hala Sultan Tekkesi', 'Mosque and tomb by the salt lake of Larnaca', 23, '', 'heights, domes, porch and the place of the minaret', WIKI + 'Hala_Sultan_Tekke'),
    'buyuk-han': ('Great Inn', 'Μεγάλο Χάνι', 'Büyük Han', 'Inn for travellers, with two floors around a yard', 11, '', 'heights, arches, chimneys and the small mosque in the yard', WIKI + 'B%C3%BCy%C3%BCk_Han'),
    'kyrenia-castle': ('Kyrenia Castle', 'Κάστρο Κερύνειας', 'Girne Kalesi', 'Castle at the old harbour of Kyrenia', 17, '', 'heights, battlements and the buildings in the yard', WIKI + 'Kyrenia_Castle'),
    'othello': ("Othello's Tower", 'Πύργος του Οθέλλου', 'Othello Kalesi', 'Castle in the harbour wall of Famagusta', 11, '', 'heights, battlements and the halls in the yard', WIKI + 'Othello_Castle'),
    'gsp-stadium': ('GSP Stadium', 'Στάδιο ΓΣΠ', 'GSP Stadyumu', 'Football stadium south of Nicosia', 45, '', 'heights, seats, roof and floodlights', WIKI + 'GSP_Stadium'),
}
HIDE = {'gsp-stadium': [[(-150, -64), (-150, 24), (-60, 24), (-52, -64)]]}               # more buildings that a model stands for, besides its own outline
WALLS = {  # the ring, how high it is drawn, how thick, the places where a street passes (metres from the anchor, half its width), and the texts
    'nicosia-walls': (7.0, 15, [(-664, -205, 11), (-655, -224, 5), (-528, 424, 22), (-459, -519, 24), (-197, 649, 7), (-181, 655, 7), (55, -696, 11), (188, 652, 9), (405, -569, 8), (526, 435, 7), (700, -12, 12), (418, -562, 5), (-430, -540, 3), (329, 618, 3), (692, 60, 3)],
                      ('City walls of Nicosia', 'Ενετικά τείχη Λευκωσίας', 'Lefkoşa Surları', 'Venetian walls with eleven bastions', 'Height 12 m from the bottom of the moat', 'the thickness. The ground of the map has no moat, so only the upper 7 m are drawn', WIKI + 'Venetian_walls_of_Nicosia')),
    'famagusta-walls': (10.0, 8, [(-154, -437, 9), (-155, 378, 5), (521, -232, 5)],
                        ('City walls of Famagusta', 'Ενετικά τείχη Αμμοχώστου', 'Mağusa Surları', 'Walls with fifteen bastions around the old town', '15 m high from the moat and 8 m thick', 'the walk on top. The ground of the map has no moat, so 10 m are drawn', WIKI + 'Fortifications_of_Famagusta')),
}


def world(name, ring):
    """Metres from the anchor to longitude and latitude."""
    lon, lat = OSM[name]['at']; k = 111319.49 * math.cos(math.radians(lat))
    return [[round(lon + x / k, 6), round(lat + y / 111319.49, 6)] for x, y in ring]


def told(name, texts, high):
    en, el, tr, kind, size, guessed, more = texts
    return {'id': name, 'name': en, 'el': el, 'tr': tr, 'kind': kind, 'at': OSM[name]['at'], 'high': high, 'known': size, 'guessed': guessed, 'more': more, 'osm': 'https://www.openstreetmap.org/' + OSM[name]['osm']}


def walls(name):
    """The ring as flat rings of a certain height: a slope outside, a parapet, and the earth behind it."""
    from shapely.geometry import Point, Polygon
    from shapely.ops import unary_union
    high, thick, gaps, texts = WALLS[name]; outer = Polygon(OSM[name]['o'][0]); cut = unary_union([Point(x, y).buffer(r, 8) for x, y, r in gaps]); parts = []
    for what, a, b, share in (('slope', 0, 1.6, .55), ('wall', 1.6, 3.6, 1), ('bank', 3.6, thick, .78)):
        ring = outer.buffer(-a, join_style='mitre').difference(outer.buffer(-b, join_style='mitre')).difference(cut)
        for g in getattr(ring, 'geoms', [ring]):
            g = g.simplify(.3)
            if g.area > 3: parts.append({'what': what, 'high': round(high * share, 1), 'rings': [world(name, r.coords) for r in (g.exterior, *g.interiors)]})
    return {**told(name, texts, high), 'parts': parts}


def index():
    models = []
    for name, (en, el, tr, kind, high, size, guessed, more) in INFO.items():
        f = ROOT / f'3d/models/{name}.glb'
        if f.exists(): models.append({**told(name, (en, el, tr, kind, size, guessed, more), high), 'kb': round(f.stat().st_size / 1024), 'hide': [world(name, r) for r in [OSM[name]['o'][0], *HIDE.get(name, [])]]})
    photos = ROOT / 'tools/photos/models.json'                            # made from photos of your own: tools/photos/build.py
    if photos.exists(): models += [m for m in json.loads(photos.read_text(encoding='utf-8')) if (ROOT / f"3d/models/{m['id']}.glb").exists()]
    d = {'credit': 'Outlines \u00a9 OpenStreetMap contributors, ODbL 1.0', 'made': 'tools/landmarks/build.py', 'models': models, 'walls': [walls(n) for n in WALLS]}
    text = json.dumps(d, ensure_ascii=False, separators=(',', ':')).replace('{"id"', '\n{"id"')
    (ROOT / '3d/models.json').write_text(text + '\n', encoding='utf-8'); print(f'3d/models.json   {len(models)} models, {len(WALLS)} walls, {len(text.encode()) / 1024:.0f} KB')


def main():
    if '--index' in sys.argv: return index()
    wanted = [a for a in sys.argv[1:] if a in LANDMARKS] or list(LANDMARKS)
    pictures = Path(sys.argv[sys.argv.index('--pictures') + 1]) if '--pictures' in sys.argv else None
    out = ROOT / '3d/models'; out.mkdir(parents=True, exist_ok=True)
    for name in wanted:
        fresh(); shape = LANDMARKS[name](); o = mesh(shape, name)
        picture = bake(o, int(os.environ.get('BAKE', 1024)))
        size, count = glb(out / f'{name}.glb', triangles(o), picture, looks={'window': (PLAIN['window'], .25, 0, 0)})
        print(f'{name:16} {count:6,} triangles {size / 1024:6.0f} KB', flush=True)
        if pictures:
            pictures.mkdir(parents=True, exist_ok=True); from PIL import Image
            Image.fromarray(picture).save(pictures / f'{name}-skin.jpg', quality=85)
            top = max(p[2] for p in shape.points); wide = max(max(abs(p[0]), abs(p[1])) for p in shape.points)
            import bpy
            g = bpy.data.meshes.new('g'); r = 3000; g.from_pydata([(-r, -r, 0), (r, -r, 0), (r, r, 0), (-r, r, 0)], [], [(0, 1, 2, 3)]); from shapes import material
            g.materials.append(material('soil', '#c9b48a', '#b7a377')); bpy.context.scene.collection.objects.link(bpy.data.objects.new('g', g))
            far = max(wide * 2.3, top * 2.2)
            for k, (x, y) in enumerate(((-.75, -.8), (.8, .7))):
                photograph([o], pictures / f'{name}-{k + 1}.jpg', (far * x, far * y, far * .55 + top * .3), (0, 0, top * .33), samples=int(os.environ.get('SAMPLES', 16)))
    index()


if __name__ == '__main__':
    main()
