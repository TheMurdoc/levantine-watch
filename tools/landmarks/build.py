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
from kinds import write, FOOT, Look, Lay, arcade, edge, even, bell_tower, church, civic, face, gothic, grow, house, mansion, minaret, moved, mosque, office, out, oval, panes, podium, porch, rounded, row, simpler, stack, start, base, tower, watchtower, yard, room, round_tower, ruins, wing, broken, apse, pillars, footings, steps, theatre, shelter, block, looks_to  # noqa: E402, F401  (the common kinds of building, and their parts)


def outlines():
    out, name = {}, None
    for line in (HERE / 'outlines.txt').read_text(encoding='utf-8').splitlines():
        if line.startswith('@'):
            name, place, osm = line[1:].split(); lat, lon = map(float, place.split(',')); out[name] = {'at': [lon, lat], 'osm': osm, 'o': [], 'i': [], 'l': []}
        elif line[:2] in ('o ', 'i ', 'l '):                                 # outer ring, inner ring, or a line that does not close
            out[name][line[0]].append([tuple(map(float, p.split(','))) for p in line[2:].split()])
    return out


OSM = outlines()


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


# ---------- twelve more: Nicosia and the south coast (task M6) ----------
def famagusta_gate():
    s, at = Shape(), Frame(0, 0, -29.4); a, b, roof = 22.3, 11.9, 5.6               # u runs along the passage, from the town in the north-west out to the moat; v to its left
    w = 3.0; c = b                                                                  # the buttress at each end of the front, and the middle of the front
    crown = [(c + 4.4 * math.cos(math.radians(k)), 7.9 + 2.3 * math.sin(math.radians(k))) for k in range(0, 181, 15)]
    front = [(0, FOOT), (2 * b, FOOT), (2 * b, 0), (2 * b - w, 5.9), (c + 4.4, 7.4)] + crown + [(c - 4.4, 7.4), (w, 5.9), (0, 0)]
    holes = [opening(c, 0, 3.4, 4.8, 'round'), opening(c - 5.6, 0, 1.3, 2.1, 'flat'), opening(c + 5.6, 0, 1.3, 2.1, 'flat'), oval(c - 6.0, 3.9, 2.0, 1.3), oval(c + 6.0, 3.9, 2.0, 1.3)]
    s.slab((-a, b), (-a, -b), front, 'stone', 1.0, holes, through=False, deep=.7, inside=['shade', 'door', 'door', 'window', 'window'], at=at)
    s.box(-a + 1.0, 10.0, -b + w, b - w, FOOT, roof, 'earth', 'terrace', at)         # the passage and its side rooms lie in the earth of the rampart: its sides wear the colour of the bank
    s.turned([(6.0, roof), (6.0, roof + .8)], 0, 0, 'old', 16, at); s.dome(0, 0, 5.7, roof + .8, 2.0, 'terrace', 16, 3, at)        # the dome over the middle of the passage
    s.turned([(1.0, roof + 2.7), (1.0, roof + 3.4), (0, roof + 3.8)], 0, 0, 'old', 8, at)                                         # and the opening in its top
    s.hall(9.5, a + .3, -3.4, 3.4, 0, 5.0, 'stone', 'terrace', at, deep=1.2, inside='shade', east=[(3.4, 0, 2.8, 3.8, 'round')]); s.box(9.5, a + .3, -3.4, 3.4, FOOT, 0, 'old', at=at)     # the outer doorway, in the corner of the bastion
    return s


def venetian_column():
    s = Shape()
    s.turned([(1.9, FOOT), (1.9, .25), (1.6, .25), (1.6, .5), (1.3, .5), (1.3, .75)], 0, 0, 'pale', 6)                             # three steps, six-sided like the base
    s.turned([(1.0, .75), (1.0, 1.0), (.85, 1.1), (.85, 2.5), (1.0, 2.6), (1.0, 2.8), (.5, 2.8), (.45, 3.0)], 0, 0, 'marble', 6)     # the base with the coats of arms
    s.turned([(.36, 3.0), (.33, 9.0)], 0, 0, 'granite', 12)                                                                          # the shaft: about 6 m high and 70 cm thick
    s.turned([(.34, 9.0), (.38, 9.1), (.36, 9.2), (.52, 9.6), (.52, 9.72)], 0, 0, 'marble', 12); s.turned([(.56, 9.72), (.56, 9.95), (.2, 9.95), (.14, 10.05)], 0, 0, 'marble', 6)
    s.turned([(.14, 10.05)] + [(.34 * math.sin(math.pi * k / 8) if 0 < k < 8 else (.14 if k == 0 else 0), 10.38 - .34 * math.cos(math.pi * k / 8)) for k in range(1, 9)], 0, 0, 'bronze', 10)      # the globe of 1915
    return s


def paphos_lighthouse():
    s = Shape(); ring = OSM['paphos-lighthouse']['o'][0]
    s.prism(ring, FOOT, .5, 'white')
    s.turned([(2.95, .5), (2.75, 2.4), (2.55, 2.6), (1.95, 15.3), (2.0, 15.5), (2.75, 16.0), (2.75, 16.2), (1.5, 16.2)], 0, 0, 'white', 20)       # the tower, 20 m high in all, and its gallery
    s.turned([(2.7, 16.2), (2.7, 17.1), (2.62, 17.1), (2.62, 16.2)], 0, 0, 'steel', 20)                                                              # the rail
    s.turned([(1.5, 16.2), (1.5, 16.7)], 0, 0, 'white', 12); s.turned([(1.45, 16.7), (1.45, 18.3)], 0, 0, 'window', 12)                              # the lantern: its glass is lit at night
    s.turned([(1.65, 18.3), (1.65, 18.45), (1.35, 18.95), (.7, 19.4), (.12, 19.55), (.1, 20.0), (0, 20.0)], 0, 0, 'white', 12)
    for a, zs in ((250, (0, 5.6, 9.6, 13.2)), (70, (5.6, 9.6, 13.2))):                                                                               # the door and the small windows above it
        for z in zs:
            r = 2.95 - (2.95 - 1.95) * max(0, z + .6 - .5) / 14.8 + .04; p = Frame(0, 0, a)
            s.filled(opening(0, z + (.5 if z == 0 else 0), .9 if z == 0 else .5, 2.0 if z == 0 else .9, 'flat'), [], lambda x, y, r=r, p=p: p(r, x, y), 'door' if z == 0 else 'window')
    f = Frame(0, 0, 250); s.box(3.2, 4.6, -.6, .6, FOOT, .45, 'white', at=f)                                                                          # the steps to the door
    return s


def kamares():
    s = Shape(); line = OSM['kamares']['l'][0]; top, thick, n = 9.5, 1.7, 31
    lengths = [math.dist(p, q) for p, q in zip(line, line[1:])]; pitch = sum(lengths) / n; span = pitch * .62; start = 0.0
    for p, q, length in zip(line, line[1:], lengths):
        ux, uy = (q[0] - p[0]) / length, (q[1] - p[1]) / length; over = .3                                 # each straight piece reaches a little into the next, so that no gap opens at a bend
        mids = [m - start + over for m in (pitch * (i + .5) for i in range(n)) if start <= m < start + length]
        mids = [min(max(m, span / 2 + 1.0), length + 2 * over - span / 2 - 1.0) for m in mids]
        a = (p[0] - ux * over + uy * thick / 2, p[1] - uy * over - ux * thick / 2); b = (q[0] + ux * over + uy * thick / 2, q[1] + uy * over - ux * thick / 2)
        s.slab(a, b, [(0, FOOT), (length + 2 * over, FOOT), (length + 2 * over, top), (0, top)], 'stone', thick, [opening(m, FOOT + .05, span, top - 1.3 - FOOT - .05, 'round', 3) for m in mids], rim='old')
        start += length
    for x, y in line[1:-1]: s.turned([(thick / 2 + .3, FOOT), (thick / 2 + .3, top + .02)], x, y, 'stone', 8)                 # a pier at every bend covers the joint
    return s


def kourion_theatre():
    s, at = Shape(), Frame(-3.5, -8.0, 53.9); ring = OSM['kourion-theatre']['o'][0]            # u runs from the stage up the slope to the north-east
    back = [p for p in anticlockwise(ring)]; i = max(range(len(back)), key=lambda k: math.dist(back[k], back[(k + 1) % len(back)])); back = back[i + 1:] + back[:i + 1]     # the round wall, from one end of the straight side to the other
    orchestra, run, rise, rows, steps = 8.6, .95, .42, 17, 30; deep = 2 * FOOT                # the walls reach deeper on the downhill side
    s.filled([(0, -orchestra)] + arc(0, 0, orchestra, -90, 90, 16)[1:-1] + [(0, orchestra)], [], lambda x, y: at(x, y, .05), 'terrace')
    s.turned([(orchestra, .05), (orchestra, .5), (orchestra + .8, .5)], 0, 0, 'pale', steps, at, start=-90, sweep=180)                                                   # the low wall around the orchestra
    r, high = s.tiers(0, 0, orchestra + .8, run, rise, rows, 'pale', at, .5, steps=steps, stairs={6, 12, 17, 23}, stair='old')                # four stairways, none in the middle: five wedges of seats
    walk = r + 2.2; top = high + .9
    s.turned([(r, high), (walk, high), (walk, top)], 0, 0, 'pale', steps, at, start=-90, sweep=180)                                                                      # the walk above the seats, and what is left of the wall behind it
    inner = [at(*p)[:2] for p in arc(0, 0, walk, 90, -90, steps)]
    s.filled(back + inner, [], lambda x, y: (x, y, top), 'old')
    for p, q in zip(back, back[1:]): s.face([(*p, deep), (*q, deep), (*q, top), (*p, top)], 'old')
    side = [(orchestra + .8, deep), (orchestra + .8, .5)] + [(orchestra + .8 + k * run, .5 + (k + (1 if j else 0)) * rise) for k in range(rows) for j in (0, 1)] + [(r, high), (walk, high), (walk, top)]
    for sign, end in ((-1, back[0]), (1, back[-1])):                                                                                                                      # the two walls that hold the seats at the sides
        far = math.dist(end, at(0, 0)[:2]); line = side + [(far, top), (far, deep)]
        s.filled(line, [], lambda d, z, sign=sign: at(0, sign * d, z), 'old', back=sign > 0)
    s.box(-9.5, -.6, -15.5, 15.5, deep, .9, 'old', 'terrace', at)                                                                                                         # the stage building: only its foot is left
    return s


def larnaca_castle():
    from shapely.geometry import LineString
    s = Shape(); ring = OSM['larnaca-castle']['o'][0]
    fort = [(11.8, -27.8), (-12.2, -28.0), (-16.8, -22.7), (-23.7, -22.2), (-23.3, -13.5), (16.5, -13.5), (17.2, 3.3), (20.2, 3.3), (23.6, -6.0), (23.4, -26.1), (13.8, -25.6)]      # the battery towards the sea: the south of the outline
    s.prism(fort, FOOT, 9.0, 'stone', 'terrace', shrink=.5); edge = inset(anticlockwise(fort), .5); k = min(range(len(edge)), key=lambda i: math.dist(edge[i], (-23.3, -13.5)))
    s.merlons((edge[k:] + edge[:k])[:9], 9.0, 'stone', 1.5, 1.0, .7, 1.3, closed=False)                                    # battlements on the sides that look out, none towards the yard
    for m in (-14.0, -6.5, 1.0):                                                       # the vaults under it open to the yard
        s.filled(opening(m, 0, 4.2, 4.6), [], lambda x, z: (x, -13.5 + .28 - .5 * z / 13 + .04, z), 'shade', back=True)
    house = Frame(-12.6, 28.0, -4.1)                                                   # the house over the entrance, along the street in the north
    upper = lambda n, wide: [(m, 4.9, 1.1, 2.0, 'flat') for m in row(0, wide, n)]
    s.hall(0, 26.4, -8.6, 0, 0, 8.0, 'stone', 'terrace', house, deep=.4, north=upper(7, 26.4) + [(13.2, 0, 1.7, 3.1, 'pointed'), (4.2, 1.6, 1.4, 1.5, 'flat'), (22.2, 1.6, 1.4, 1.5, 'flat')],
           south=upper(7, 26.4) + [(m, 0, 2.6, 3.4, 'pointed') for m in row(0, 26.4, 5)], east=upper(2, 8.6), west=upper(2, 8.6))
    s.box(0, 26.4, -8.6, 0, FOOT, 0, 'old', at=house); s.gable(0, 26.4, -8.6, 0, 8.0, 2.1, 'tiles', 'stone', house)
    for line in ([(-23.3, -13.5), (-21.5, 21.4), (-12.6, 28.0)], [house(26.3, -8.6)[:2], (17.2, 3.3)]):                    # the walls of the yard, west and east
        wall = LineString(line).buffer(-1.5, single_sided=True, join_style='mitre')
        s.prism(list(wall.exterior.coords)[:-1], FOOT, 5.4, 'stone', 'terrace')
    return s


def limassol_castle():
    s, at = Shape(), Frame(0, 0, 1.0); a, b0, b1, high = 23.6, -13.0, 11.3, 12.0
    low = lambda wide, n: [(m, 2.2, 1.0, 1.9, 'round') for m in row(0, wide, n)]; slits = lambda wide, n: [(m, 8.6, .5, 1.5, 'flat') for m in row(0, wide, n)]
    s.hall(-a, a, b0, b1, 0, high, 'stone', 'terrace', at, parapet=1.0, deep=.9, south=low(2 * a, 3) + slits(2 * a, 2), north=low(2 * a, 3) + slits(2 * a, 2), east=slits(b1 - b0, 2), west=low(b1 - b0, 2))
    s.box(-a, a, b0, b1, FOOT, 0, 'old', at=at); s.box(-a - .15, a + .15, b0 - .15, b1 + .15, 7.3, 7.6, 'old', at=at, floor=True)                    # the band of stone between the two floors
    s.hall(-7.0, 17.0, -8.0, 6.5, high - 1.0, 14.8, 'stone', 'terrace', at, parapet=.6, deep=.5, south=[(m, 12.4, .8, 1.2, 'flat') for m in row(0, 24, 4)], north=[(m, 12.4, .8, 1.2, 'flat') for m in row(0, 24, 4)])
    s.hall(-10.0, -1.0, b1 - .2, 16.3, 0, 6.6, 'stone', 'terrace', at, parapet=.6, deep=.7, inside='shade', north=[(4.5, 0, 2.0, 3.4, 'pointed')]); s.box(-10.0, -1.0, b1 - .2, 16.3, FOOT, 0, 'old', at=at)       # the porch in the north
    s.hall(-5.9, 2.9, -16.3, b0 + .2, 0, 8.8, 'stone', 'terrace', at, parapet=.6, deep=.5, south=[(4.4, 4.6, .9, 1.6, 'round')]); s.box(-5.9, 2.9, -16.3, b0 + .2, FOOT, 0, 'old', at=at)
    return s


def angeloktisti():
    s, at = Shape(), Frame(0, 0, 11.4); cu, cv = 2.2, .15                          # u runs to the apse in the east. The dome stands at (cu, cv)
    s.prism(OSM['angeloktisti']['o'][0], FOOT, .02, 'old')
    # the church of the 11th century: a cross of four barrel vaults under a dome, lower rooms in its corners
    s.hall(-7.4, 8.0, -6.3, 6.6, 0, 5.6, 'old', 'terrace', at, deep=.5, west=[(6.45, 0, 1.5, 2.6, 'round')], north=[(11.0, 2.4, .7, 1.4, 'round')])
    s.hall(-7.4, 8.0, cv - 2.6, cv + 2.6, 5.6, 7.6, 'old', 'terrace', at, deep=.4, east=[(2.6, 5.9, .7, 1.2, 'round')], west=[(2.6, 5.9, .7, 1.2, 'round')]); s.vault(-7.4, 8.0, cv - 2.6, cv + 2.6, 7.6, 1.5, 'old', 'old', at)
    s.hall(cu - 2.6, cu + 2.6, -6.3, 6.6, 5.6, 7.6, 'old', 'terrace', at, deep=.4, north=[(2.6, 5.9, .7, 1.2, 'round')], south=[(2.6, 5.9, .7, 1.2, 'round')])
    s.vault(-6.3, 6.6, -cu - 2.6, -cu + 2.6, 7.6, 1.5, 'old', 'old', lambda a, b, c=0.0: at(-b, a, c))
    s.turned([(2.9, 8.2), (2.9, 11.0), (3.1, 11.0), (3.1, 11.2)], cu, cv, 'old', 12, at); s.turned([(3.1, 11.2), (2.2, 12.1), (1.0, 12.7), (0, 12.9)], cu, cv, 'tiles', 12, at); s.cross(cu, cv, 12.9, .9, 'white', at)
    for k in range(4): p = Frame(*at(cu, cv)[:2], 11.4 + 45 + 90 * k); s.filled(opening(0, 9.0, .6, 1.4, 'round', 2), [], lambda x, y, p=p: p(2.9 * math.cos(math.radians(15)) + .03, x, y), 'window')
    s.turned([(2.9, FOOT), (2.9, 4.6)], 8.0, cv, 'old', 9, at, start=-90, sweep=180); s.turned([(3.1, 4.6), (1.6, 5.9), (0, 6.3)], 8.0, cv, 'tiles', 9, at, start=-90, sweep=180)          # the apse, with the mosaic inside
    p = Frame(*at(8.0, cv)[:2], 11.4); s.filled(opening(0, 2.0, .7, 1.5, 'round', 2), [], lambda x, y: p(2.9 * math.cos(math.radians(10)) + .03, x, y), 'window')
    # the porch in the west, with its vault across
    s.hall(-12.0, -7.4, -6.3, 6.6, 0, 4.6, 'old', 'terrace', at, deep=.5, south=[(2.3, 0, 1.3, 2.4, 'round')], west=[(6.45, 0, 1.5, 2.6, 'round')])
    s.vault(-6.3, 6.6, 7.4, 12.0, 4.6, 1.3, 'old', 'old', lambda a, b, c=0.0: at(-b, a, c))
    # the chapel of the 14th century in the south, where the door is today, and the bell above its wall
    s.hall(-3.5, 10.8, -12.8, -6.3, 0, 6.6, 'old', 'terrace', at, deep=.5, south=[(7.15, 0, 1.4, 2.7, 'round'), (2.6, 1.5, 1.0, 1.7, 'round'), (11.7, 1.5, 1.0, 1.7, 'round')], east=[(3.25, 2.4, .7, 1.6, 'pointed')])
    s.gable(-3.5, 10.8, -12.8, -6.3, 6.6, .9, 'old', 'old', at, over=.12)
    s.slab(at(2.45, -12.8)[:2], at(4.85, -12.8)[:2], [(0, 6.6), (2.4, 6.6), (2.4, 8.9), (1.2, 9.7), (0, 8.9)], 'old', .7, [opening(1.2, 7.0, 1.0, 1.7, 'round', 3)]); s.cross(3.65, -12.45, 9.7, .7, 'white', at)
    # the small chapel in the north
    s.hall(2.7, 9.3, 6.6, 11.4, 0, 3.6, 'old', 'terrace', at, deep=.4, north=[(3.3, 1.4, .6, 1.1, 'round')]); s.vault(2.7, 9.3, 6.6, 11.4, 3.6, 1.6, 'old', 'old', at)
    s.turned([(1.6, FOOT), (1.6, 3.2), (.8, 3.9), (0, 4.1)], 9.3, 9.0, 'old', 8, at, start=-90, sweep=180)
    return s


def agia_kyriaki():
    s, at = Shape(), Frame(0, 0, -8.1); cu, cv = .5, .15                           # u runs to the apse in the east
    s.prism(OSM['agia-kyriaki']['o'][0], FOOT, .02, 'old')
    s.hall(-9.4, 10.4, -7.1, 7.4, 0, 6.4, 'old', 'terrace', at, deep=.5, south=[(m, 2.6, .8, 1.6, 'round') for m in (3.5, 16.3)], north=[(m, 2.6, .8, 1.6, 'round') for m in (3.5, 16.3)])       # the lower rooms in the corners
    s.hall(-9.4, 10.4, cv - 3.0, cv + 3.0, 6.4, 9.0, 'old', 'terrace', at, deep=.4, west=[(3.0, 6.9, .9, 1.5, 'round')]); s.gable(-9.4, 10.4, cv - 3.0, cv + 3.0, 9.0, 1.5, 'terrace', 'old', at, over=.2)
    s.hall(cu - 3.0, cu + 3.0, -7.1, 7.4, 6.4, 9.0, 'old', 'terrace', at, deep=.4, south=[(3.0, 6.9, .9, 1.5, 'round')], north=[(3.0, 6.9, .9, 1.5, 'round')])
    s.gable(-7.1, 7.4, -cu - 3.0, -cu + 3.0, 9.0, 1.5, 'terrace', 'old', lambda a, b, c=0.0: at(-b, a, c), over=.2)
    s.turned([(3.1, 9.6), (3.1, 12.8), (3.3, 12.8), (3.3, 13.0)], cu, cv, 'old', 8, at, start=22.5); s.dome(cu, cv, 3.0, 13.0, 2.0, 'white', 16, 4, at); s.cross(cu, cv, 15.0, .9, 'white', at)
    for k in range(4): p = Frame(*at(cu, cv)[:2], -8.1 + 90 * k); s.filled(opening(0, 10.4, .6, 1.5, 'round', 2), [], lambda x, y, p=p: p(3.1 * math.cos(math.radians(22.5)) + .03, x, y), 'window')
    # the west end with the door, and the choir in the east with its apse
    s.hall(-14.5, -9.4, -4.3, 3.1, 0, 6.6, 'old', 'terrace', at, deep=.5, inside='door', west=[(3.7, 0, 1.6, 2.9, 'pointed')]); s.gable(-14.5, -9.4, -4.3, 3.1, 6.6, 1.4, 'terrace', 'old', at, over=.2)
    s.hall(10.4, 12.6, -4.6, 2.6, 0, 6.0, 'old', 'terrace', at, deep=.4); s.turned([(2.3, FOOT), (2.3, 4.4)], 12.4, -1.0, 'old', 10, at, start=-90, sweep=180); s.turned([(2.4, 4.4), (1.7, 5.6), (0, 6.2)], 12.4, -1.0, 'white', 10, at, start=-90, sweep=180)
    # the bell tower at the south-west corner
    x, y, r = -8.4, -6.1, 1.0
    s.box(x - r, x + r, y - r, y + r, 0, 9.4, 'old', at=at); s.belfry(x, y, r, 9.4, 12.2, 'old', at, wide=.9, thick=.35, sill=.5); s.turned([(r * 1.5, 12.2), (0, 13.6)], x, y, 'old', 4, at, start=45)
    # Saint Paul's Pillar stands in the ruins of the older basilica, north-west of the church: a stump of white marble
    k = 111319.49; px, py = (OSM['pauls-pillar']['at'][0] - OSM['agia-kyriaki']['at'][0]) * k * math.cos(math.radians(OSM['agia-kyriaki']['at'][1])), (OSM['pauls-pillar']['at'][1] - OSM['agia-kyriaki']['at'][1]) * k
    s.turned([(.3, FOOT), (.3, 1.5), (.26, 1.7), (.15, 1.82), (0, 1.85)], px, py, 'marble', 10)
    return s


def faneromeni():
    s, at = Shape(), Frame(0, 0, -16.4); a, b, n = 19.6, 9.7, 4.3                 # u runs to the apse in the east. The nave is 2 n wide
    e = a - 4.0; aisle, nave = 8.2, 12.2                                           # where the apse begins, and how high the walls are
    tall = lambda wide, k: [(m, 2.2, 1.5, 4.3, 'round') for m in row(0, wide, k)]
    s.hall(-a + .8, e, -b, b, 0, aisle, 'stone', 'terrace', at, deep=.5, south=tall(a + e - .8, 6)[:5], north=tall(a + e - .8, 6)); s.box(-a, e, -b, b, FOOT, 0, 'old', at=at)
    s.hall(-a + .8, e, -n, n, aisle, nave, 'stone', 'terrace', at, deep=.4, south=[(m, 9.9, 1.0, 1.7, 'round') for m in row(0, a + e - .8, 6)], north=[(m, 9.9, 1.0, 1.7, 'round') for m in row(0, a + e - .8, 6)])
    s.gable(-a + .8, e, -n, n, nave, 2.0, 'tiles', 'stone', at)
    for v0, v1, sign in ((-b, -n, 1), (n, b, -1)):                                 # the roofs of the aisles lean against the nave
        z0, z1 = (aisle, aisle + 1.7) if sign > 0 else (aisle + 1.7, aisle); s.face([at(-a + .8, v0, z0 + .05), at(e, v0, z0 + .05), at(e, v1, z1 + .05), at(-a + .8, v1, z1 + .05)], 'tiles')
        p = [at(e, v0, aisle), at(e, v1, aisle), at(e, v1 if sign > 0 else v0, aisle + 1.75)]; s.face(p, 'stone')
    # the west front: three doors, three windows, a round gable
    c = b; crown = [(c + n * math.cos(math.radians(k)), nave + .4 + 2.7 * math.sin(math.radians(k))) for k in range(0, 181, 20)]
    front = [(0, FOOT), (2 * b, FOOT), (2 * b, aisle + .3), (c + n, aisle + 2.2)] + crown + [(c - n, aisle + 2.2), (0, aisle + .3)]
    holes = [opening(c, 0, 2.6, 4.6, 'round'), opening(c - 6.9, 0, 1.7, 3.3, 'round'), opening(c + 6.9, 0, 1.7, 3.3, 'round'), opening(c, 7.0, 1.1, 3.4, 'round'), opening(c - 1.7, 7.0, 1.0, 2.7, 'round'), opening(c + 1.7, 7.0, 1.0, 2.7, 'round'),
             oval(c - 6.9, 5.6, 1.3, 1.3, 8), oval(c + 6.9, 5.6, 1.3, 1.3, 8)]
    s.slab((-a, b), (-a, -b), front, 'stone', .8, holes, through=False, deep=.5, inside=['door'] * 3 + ['window'] * 5, at=at)
    # the dome, nearer to the east end
    du = 5.0; s.box(du - n, du + n, -n, n, nave, nave + 2.6, 'stone', 'terrace', at)
    s.turned([(3.3, nave + 2.6), (3.3, nave + 5.2), (3.5, nave + 5.2), (3.5, nave + 5.4)], du, 0, 'white', 12, at); s.dome(du, 0, 3.4, nave + 5.4, 2.6, 'tiles', 12, 4, at)
    s.turned([(.7, nave + 7.9), (.7, nave + 9.0), (.85, nave + 9.0), (0, nave + 9.7)], du, 0, 'white', 8, at); s.cross(du, 0, nave + 9.7, .9, 'white', at)
    for k in range(12): p = Frame(*at(du, 0)[:2], -16.4 + 30 * k + 15); s.filled(opening(0, nave + 3.1, .7, 1.7, 'round', 2), [], lambda x, y, p=p: p(3.3 * math.cos(math.radians(15)) + .03, x, y), 'window')
    # the apse: seven blind arches around it
    s.turned([(4.0, FOOT), (4.0, aisle), (4.2, aisle), (4.2, aisle + .2)], e, 0, 'stone', 7, at, start=-90, sweep=180); s.turned([(4.2, aisle + .2), (2.2, aisle + 2.0), (0, aisle + 2.5)], e, 0, 'tiles', 7, at, start=-90, sweep=180)
    for k in range(7):
        p = Frame(*at(e, 0)[:2], -16.4 - 90 + 180 * (k + .5) / 7); s.filled(opening(0, 2.6, .9, 2.3 if k % 2 == 0 else 0.01 + 2.3, 'round', 2), [], lambda x, y, p=p: p(4.0 * math.cos(math.radians(90 / 7)) + .03, x, y), 'window' if k % 2 == 0 else 'shade')
    # the bell tower stands at the south side, near the east end
    bell_tower(s, e - 5.2, -b - 1.8, 2.0, 9.4, (4.0, 3.8, 3.4), 'stone', at, cap='stone')
    return s


def agia_napa():
    s, at = Shape(), Frame(0, 0, 30.7); a, b, n = 16.8, 8.5, 4.4                  # u runs to the apse; the towers stand at the west front
    e = a - 3.6; aisle, nave = 9.0, 13.2; t0, t1 = .5, 10.3                         # the transept, along u
    s.box(-a + 3.0, e, -b, b, FOOT, 0, 'old', at=at)
    # Five bays between tower and transept, one beyond. Measure the north wall from the opposite end.
    bays = row(-a + 4.4, t0, 5) + [(t1 + e) / 2]
    openings = [(m + a - 3, z, wide, h, 'round') for m in bays for z, wide, h in ((.3, 1.7, 3.8), (5.1, 1.35, 3.0))]
    s.hall(-a + 3.0, e, -b, b, 0, aisle, 'cream', 'terrace', at, deep=.5, south=openings, north=[(e + a - 3 - m, *r) for m, *r in openings])
    s.hall(-a + 3.0, e, -n, n, aisle, nave, 'cream', 'terrace', at, deep=.4, south=[(bays[2] + a - 3, 10.9, .9, 1.6, 'round')], north=[(e - bays[2], 10.9, .9, 1.6, 'round')])
    s.gable(-a + 3.0, e, -n, n, nave, 1.9, 'tiles', 'cream', at)
    for v0, v1, sign in ((-b, -n, 1), (n, b, -1)):
        z0, z1 = (aisle, aisle + 1.5) if sign > 0 else (aisle + 1.5, aisle); s.face([at(-a + 3.0, v0, z0 + .05), at(e, v0, z0 + .05), at(e, v1, z1 + .05), at(-a + 3.0, v1, z1 + .05)], 'tiles')
        p = [at(e, v0, aisle), at(e, v1, aisle), at(e, v1 if sign > 0 else v0, aisle + 1.55)]; s.face(p, 'cream')
    # the transept: a gable to the south and one to the north, each with a great window of three lights
    c = (t0 + t1) / 2; w = (t1 - t0) / 2
    for sign in (-1, 1):
        g = [(0, FOOT), (2 * w, FOOT), (2 * w, nave), (w, nave + 2.2), (0, nave)]; three = [opening(w, 5.4, 1.3, 5.6, 'round'), opening(w - 1.6, 5.4, 1.1, 4.6, 'round'), opening(w + 1.6, 5.4, 1.1, 4.6, 'round'), opening(w, 0, 1.6, 3.2, 'round')]
        p, q = ((t0, -10.6), (t1, -10.6)) if sign < 0 else ((t1, 10.6), (t0, 10.6))
        s.slab(p, q, g, 'cream', .6, three, through=False, deep=.4, inside=['window'] * 3 + ['door'], at=at)
        v0, v1 = sorted((sign * 10.0, sign * (n - .5))); s.box(t0, t1, v0, v1, 0, nave, 'cream', at=at)
    s.gable(-10.6, 10.6, -t1, -t0, nave, 2.2, 'tiles', 'cream', lambda x, y, z=0.0: at(-y, x, z), over=.3)
    # the dome on its drum, with twelve windows
    s.box(c - n - .3, c + n + .3, -n - .3, n + .3, nave - .2, nave + 3.0, 'cream', 'terrace', at)
    s.turned([(4.0, nave + 3.0), (4.0, nave + 7.4), (4.25, nave + 7.4), (4.25, nave + 7.7)], c, 0, 'cream', 12, at); s.dome(c, 0, 4.0, nave + 7.7, 3.6, 'lead', 16, 5, at)
    s.turned([(.5, nave + 11.2), (.5, nave + 12.0), (0, nave + 12.3)], c, 0, 'lead', 6, at); s.cross(c, 0, nave + 12.3, 1.1, 'white', at)
    for k in range(12): p = Frame(*at(c, 0)[:2], 30.7 + 30 * k + 15); s.filled(opening(0, nave + 3.9, .8, 2.6, 'round', 2), [], lambda x, y, p=p: p(4.0 * math.cos(math.radians(15)) + .03, x, y), 'window')
    # the apse
    s.turned([(3.6, FOOT), (3.6, 7.4), (3.8, 7.4), (3.8, 7.6)], e, 0, 'cream', 9, at, start=-90, sweep=180); s.turned([(3.8, 7.6), (2.6, 9.2), (0, 9.9)], e, 0, 'white', 9, at, start=-90, sweep=180)
    for k in (2, 4, 6): p = Frame(*at(e, 0)[:2], 30.7 - 90 + 180 * (k + .5) / 9); s.filled(opening(0, 2.4, .8, 2.6, 'round', 2), [], lambda x, y, p=p: p(3.6 * math.cos(math.radians(10)) + .03, x, y), 'window')
    # West front: five arched bays on both floors between solid towers with octagonal lanterns.
    gap = b - 4.4
    holes = [opening(m, z, 1.32, h, 'round', 3) for z, h in ((0, 4.5), (5.7, 4.3)) for m in row(0, 2 * gap, 5)]
    s.slab((-a, gap), (-a, -gap), [(0, FOOT), (2 * gap, FOOT), (2 * gap, 11), (0, 11)], 'cream', 3.0, holes, through=False, deep=.45, inside=['door'] * 5 + ['window'] * 5, at=at)
    for sign in (-1, 1): bell_tower(s, -a + 2.2, sign * (b - 2.2), 2.2, 17.8, (), 'cream', at)
    return s


def archbishops_palace():
    s, at = Shape(), Frame(0, 0, -7.1); high, floor = 10.6, 1.0                   # two floors of arches, in the Byzantine manner of the 1950s. The main front looks east
    ring = anticlockwise([(41.8, 29.6), (41.9, -23.1), (-.4, -23.1), (-.4, -38.1), (-19.0, -38.1), (-19.1, -4.5), (-44.9, -4.6), (-44.9, 19.1), (-22.9, 19.2), (-22.9, 23.8), (-8.5, 23.9), (-8.5, 37.0), (12.5, 37.0), (12.55, 29.55)])
    turn = lambda p, d=7.1: (p[0] * math.cos(math.radians(d)) + p[1] * math.sin(math.radians(d)), -p[0] * math.sin(math.radians(d)) + p[1] * math.cos(math.radians(d)))
    yard = anticlockwise([turn(p, -7.1) for p in OSM['archbishops-palace']['i'][0]])           # the outline, turned so that the main front runs north to south (a step of 2.4 m in the north side is left out)
    arch = lambda m, z, w, h, k=2: opening(m, z, w, h, 'round', k)
    entrance = 29.9  # metres along the east wall from its south end
    for i in range(len(ring)):
        p, q = ring[i], ring[(i + 1) % len(ring)]; n = math.dist(p, q)
        if abs(p[0] - 41.85) < .2 and abs(q[0] - 41.85) < .2:                      # the main front: a loggia of five arches over the door, arched windows to both sides
            # Counted from the east: seven arches and a pair of windows south of the entrance; six windows north.
            o = [arch(m, z, 2.05, 3.9, 3) for m in row(.25, 17.75, 7) for z in (floor, 6.0)]
            o += [arch(entrance + 2.65 * k, z, 2.2, 3.9, 3) for k in range(-2, 3) for z in (floor, 6.0)]
            o += [arch(m, z, 1.45, 2.9) for m in (19.6, 21.5, 37.9, 39.8, 43.0, 46.1, 48.0, 51.1) for z in (floor + .9, 6.4)]
            s.wall(p, q, 0, high, 'ochre', o, 1.6, 'shade', at)
        else:
            k = max(1, round(n / 4.6)); s.wall(p, q, 0, high, 'ochre', [arch(m, z, 1.4, 2.6) for m in row(0, n, k) for z in (floor + .9, 6.4)], .4, 'window', at)
    for i in range(len(yard)):
        p, q = yard[(i + 1) % len(yard)], yard[i]; n = math.dist(p, q); s.wall(p, q, 0, high, 'ochre', [opening(m, z, 1.3, 2.4, 'flat') for m in row(0, n, max(1, round(n / 4.6))) for z in (floor + .9, 6.4)], .4, 'window', at)
    s.prism(ring, FOOT, 0, 'old', holes=[yard], at=at)
    # a low tiled roof all the way round
    eave, ridge, out, back = inset(ring, -.5), inset(ring, 3.0), inset(yard, .4), inset(yard, -3.0)
    for i in range(len(ring)): j = (i + 1) % len(ring); s.face([at(*eave[i], high - .15), at(*eave[j], high - .15), at(*ridge[j], high + 1.25), at(*ridge[i], high + 1.25)], 'tiles'); s.face([at(*ring[i], high), at(*ring[j], high), at(*eave[j], high - .15), at(*eave[i], high - .15)][::-1], 'ochre')
    for i in range(len(yard)): j = (i + 1) % len(yard); s.face([at(*out[j], high - .15), at(*out[i], high - .15), at(*back[i], high + 1.25), at(*back[j], high + 1.25)], 'tiles')
    s.filled(ridge, [back], lambda x, y: at(x, y, high + 1.25), 'tiles')
    mid = entrance - 23.1
    for left, right in ((-22.85, -5.35), (mid - 6.65, mid + 6.65)):
        s.box(41.95, 42.12, left, right, 6.0, 6.85, 'white', at=at, floor=True)
    s.box(42.0, 45.6, mid - 7.5, mid + 7.5, FOOT, floor, 'white', at=at); s.box(45.6, 47.4, mid - 6.5, mid + 6.5, FOOT, floor / 2, 'white', at=at)
    return s


# ---------- task L0: four landmarks from kinds.py. One line each says which kind it is and what was seen on photos ----------
def haydarpasa():                                    # three bays between buttresses, doors in the west and in the south, the minaret at the south-west corner
    return gothic(OSM['haydarpasa-mosque']['o'][0], 'haydarpasa-mosque', bays=3, high=13.6, minaret_at='sw', tall=27.5, thick=1.35, doors='ws', cap='lime', turret='ne')


def iplik_pazari():                                  # the porch of three arches looks north-west, the old minaret with its stone cap stands at the north corner
    return mosque(OSM['iplik-pazari-mosque']['o'][0], 'iplik-pazari-mosque', roof='tiles', porch_at='nw', arches=3, minaret_at='n', cap='stone', high=6.2, tall=19.5, thick=1.05, wall='lime', porch_wall='stone')


def kumarcilar_han():                                # every room shows its vault on the outside; a wooden gallery round the yard; the gate in the south (OpenStreetMap node 5943274766)
    return yard(OSM['kumarcilar-han']['o'][0], OSM['kumarcilar-han']['i'][0], 'kumarcilar-han', upper='posts', top='vaults', gate=(1.3, -16.8), kind='pointed', high=7.3)


def one_limassol():                                  # an oval that swells above its foot and narrows to a slanted top, a balcony all round every floor
    return tower(OSM['one-limassol']['o'][0], 'one-limassol', 37, 170, foot=(4, 3.0), top=None, pattern='bands', curved=2, belly=lambda t: .84 + .5 * t - .7 * t * t, slant=7, glass='#86786a', slabs='#eadcc2')


# ---------- task L1: old Nicosia, the south side. What was counted on photos and on the satellite picture stands above each ----------
# Seen: one round arch right through the rampart, about 3 m wide, small under some 9 m of wall on the moat side; on the town side two walls spread from it like a funnel,
# with a door and steps in the southern one. No floor above, no dome, no window; a string course of stone below the parapet. The long yellow house of two floors above it
# is the neighbour in OpenStreetMap (way 1086932107), which the map draws itself. What stands on the roof of the gate is not drawn.
def paphos_gate():
    (s, look), at = start('paphos-gate'), Frame(0, 0, 116.3); a, b, high = 8.7, 3.6, 8.0                  # u runs along the wall to the north-north-west, v out to the moat
    arch = opening(a, FOOT + .05, 3.3, 4.3 - FOOT, 'round', 3)
    s.slab((a, b), (-a, b), [(0, FOOT), (2 * a, FOOT), (2 * a, high), (0, high)], 'stone', 2 * b, [arch], at=at, rim='old')
    s.box(-a + .05, a - .05, -b + .05, b - .05, high - .4, high + .04, 'old', 'terrace', at)                               # the roof, and its parapets
    s.box(-a, a, b - .7, b, high, high + 1.1, 'stone', at=at); s.box(-a, a, -b, -b + .5, high, high + .6, 'stone', at=at)
    s.box(-a, a, b, b + .16, high - 1.5, high - 1.2, 'old', at=at, floor=True)                                              # the string course
    for u0, u1 in ((-a, -2.3), (2.3, a)): s.prism([(b - .05, FOOT), (b + 1.7, FOOT), (b - .05, 6.2)], u0, u1, 'stone', at=lambda y, z, x: at(x, y, z), floor=True)   # the wall leans towards the moat
    for sign in (-1, 1):                                                             # the two walls of the funnel on the town side
        p, q = (sign * 2.3, -b + .05), (sign * 4.6, -b - 7.5); p, q = (p, q) if sign < 0 else (q, p); n = math.dist(p, q)
        s.slab(p, q, [(0, FOOT), (n, FOOT)] + ([(n, 2.4), (0, 5.6)] if sign < 0 else [(n, 5.6), (0, 2.4)]), 'old', .8, at=at)
    panes(s, (-2.3 - 2.3 * .35, -b - 7.5 * .35), (-2.3 - 2.3 * .6, -b - 7.5 * .6), [opening(1.0, .8, 1.0, 2.0, 'flat')], at, 'door')
    s.box(-2.2, -.9, -b - 5.2, -b - 2.4, FOOT, .8, 'old', at=at)                      # the steps to that door
    return s


# Seen: one aisle, about 24 m long. Six buttresses and five windows on each long side; a low grey roof, not tiles. In the west a porch as wide as the church with
# three round arches under a tiled roof. The apse in the east, round. The bell tower at the south-east corner: a closed foot to above the roof, then two open storeys
# with one arch a side, a small cap and a cross. No dome.
def agios_ioannis():
    return church(OSM['agios-ioannis-theologos']['o'][0], 'agios-ioannis-theologos', aisles=1, roof='vault', rise=.3, apse='e', porch_at='w', arches=3, depth=4.4, belfry='se', stages=(3.3, 2.9),
                  high=7.6, bays=5, buttresses=5, wall='stone')


# Seen: two floors of dressed stone to the street in the north, small barred windows below and taller ones above (the corner block in the north-west shows three rows);
# a closed wooden balcony of three windows on brackets over a pointed door, about a third along from the west corner. Towards the garden pointed arches below and white
# plaster with green shutters above, under tiles with wide eaves. Satellite: tiles on the wings, a flat pale roof on the north-west corner.
def hadjigeorgakis():
    return mansion(OSM['hadjigeorgakis-mansion']['o'][0], 'hadjigeorgakis-mansion', street='n', yard=(-.5, -7), door=.69, high=8.2)


# Seen: a cross of four arms in a square, all of pale stone under red tiles. Each arm ends in a round gable with a window of three lights; one dome on a drum with
# windows over the middle; four square bell towers in the corners of the square, each with one open arch a side under a small tiled roof; a low porch of five round
# arches before the west arm. One floor. Satellite: the dome in the middle, the four towers, tiles everywhere. The apse does not show in the outline of OpenStreetMap.
def apostle_barnabas():
    s, at = Shape(), Frame(0, 0, -26.2); wall = 'cream'; s.skin = 640; s.prism(OSM['apostle-barnabas-cathedral']['o'][0], FOOT, .02, 'old')       # u runs to the east-south-east, v to the north-north-east
    cu, cv, half, H = .4, .8, 7.1, 11.3; W, E, S, N = -17.8, 17.1, -15.8, 16.1; q = {(-1, 0): -11.7, (1, 0): 12.4, (0, -1): -12.4, (0, 1): 12.1}; deep = 3.4
    T = lambda x, y, z=0.0: at(-y, x, z)                                                     # the same frame turned a quarter: x runs along v
    s.box(W + deep, E, cv - half, cv + half, 0, H, wall, at=at); s.vault(W + deep, E, cv - half, cv + half, H, 2.7, 'tiles', wall, at)
    s.box(S, N, -cu - half, -cu + half, 0, H - .05, wall, at=T); s.vault(S, N, -cu - half, -cu + half, H - .05, 2.7, 'tiles', wall, T)
    three = lambda c: [opening(c, 6.4, 1.3, 5.4, 'round', 2), opening(c - 2.0, 6.4, 1.1, 4.4, 'round', 2), opening(c + 2.0, 6.4, 1.1, 4.4, 'round', 2)]
    for a, b, door in (((W + deep, cv + half), (W + deep, cv - half), True), ((E, cv - half), (E, cv + half), False), ((cu - half, S), (cu + half, S), True), ((cu + half, N), (cu - half, N), True)):
        panes(s, a, b, three(half) + ([opening(half, 0, 1.9, 3.4, 'round', 2)] if door else [opening(half + k * 2.6, 1.6, .9, 2.6, 'round', 2) for k in (-1, 0, 1)]), at, ['window'] * 3 + (['door'] if door else ['window'] * 3))
    porch(s, 'w', 5, deep, 4.7, (W + deep, E, cv - half, cv + half), at, wall, 'terrace')
    for su in (-1, 1):                                                                       # the corners of the square, and a bell tower in each
        for sv in (-1, 1):
            u0, u1 = sorted((q[su, 0], cu + su * (half - .05))); v0, v1 = sorted((q[0, sv], cv + sv * (half - .05)))
            s.box(u0, u1, v0, v1, 0, 8.4, wall, at=at); s.hip(u0, u1, v0, v1, 8.4, 1.1, 'tiles', at, over=.25)
            for side, (a, b) in (('u', ((q[su, 0], v0), (q[su, 0], v1))), ('v', ((u0, q[0, sv]), (u1, q[0, sv])))):
                a, b = (a, b) if (su > 0 if side == 'u' else sv < 0) else (b, a); panes(s, a, b, [opening(math.dist(a, b) * .62, 2.0, .9, 2.6, 'round', 2)], at)
            x, y, r = q[su, 0] - su * 2.1, q[0, sv] - sv * 2.1, 2.1
            s.box(x - r, x + r, y - r, y + r, FOOT, 13.4, wall, at=at); s.belfry(x, y, r - .15, 13.4, 16.4, wall, at, wide=1.9, thick=.45, sill=.7, roof='terrace')
            s.turned([(r * 1.3, 16.4), (0, 18.0)], x, y, 'tiles', 4, at, start=45 - 26.2 * 0); s.cross(x, y, 18.0, .8, 'white', at)
    s.box(cu - half, cu + half, cv - half, cv + half, H - .3, H + 2.4, wall, 'tiles', at)                                # the foot of the dome: 14 m across, 22.3 m to its top
    s.turned([(7.0, H + 2.4), (7.0, 17.0), (7.25, 17.0), (7.25, 17.3)], cu, cv, wall, 16, at); s.dome(cu, cv, 7.1, 17.3, 5.0, 'tiles', 16, 4, at); s.cross(cu, cv, 22.3, 1.1, 'white', at)
    for k in range(16): p = Frame(*at(cu, cv)[:2], -26.2 + 22.5 * k + 11.25); s.filled(opening(0, H + 3.0, .95, 2.3, 'round', 2), [], lambda x, y, p=p: p(7.0 * math.cos(math.radians(11.25)) + .04, x, y), 'window')
    return s


# Seen: two floors of rough limestone in the shape of the Greek letter Π, its long back on the street in the west and the yard open to the east (satellite: old tiles on
# the wings, a yard with a palm in the east). On the street front a door and, above it, an open balcony with wooden posts and a rail; small barred windows below, tall
# wooden ones above. A row of arches between the yard and the rooms. No photo of the yard was found: its arches are those of the kind.
def axiothea():
    return mansion(OSM['axiothea-mansion']['o'][0], 'axiothea-mansion', street='w', yard=(6.5, .5), balcony='open', wall='rubble', door=.45, high=7.4)


# Seen: three aisles under a flat pale roof, one dome on a low drum over the middle, pale like the roof; three round apses in the east; a porch of pointed arches
# along the south side; a tall slender bell tower with three open storeys on the south side (satellite: a dark square 8 m south of the dome). Doors in the west and under the porch.
def trypiotis():
    return church(OSM['trypiotis-church']['o'][0], 'trypiotis-church', aisles=3, roof='domes', domes=1, apse='e', porch_at='s', arches=4, belfry='se', stages=(3.6, 3.3, 2.9), tower_at=(3.6, -7.0),
                  lean='terrace', porch_roof='terrace', cap='lime', high=8.6, wall='stone')


# Seen (one photo and the satellite picture): a long low hall of rough stone with one floor, lower than the street beside it; buttresses, a few small openings, a low
# pale roof with a ridge along it. No tower, no dome. OpenStreetMap gives it one level and 4 m. The small gate with steps at its end is not drawn: its place is not known.
def kasteliotissa():
    lay = Lay(OSM['kasteliotissa']['o'][0]); at, a, b = lay.at, lay.long / 2 - .25, lay.wide / 2 - 1.0; s, look = start('kasteliotissa'); base(s, lay.ring, at); h = 4.0
    lights = [(m, 1.5, .9, 1.7, 'pointed') for m in row(0, 2 * a, 4)]
    s.hall(-a, a, -b, b, 0, h, 'old', 'terrace', at, deep=.5, south=lights, north=lights[1:], west=[(b, 0, 1.7, 2.9, 'pointed')], east=[(b, 1.6, 1.1, 1.8, 'pointed')], inside='shade')
    s.gable(-a, a, -b, b, h, 1.0, 'terrace', 'old', at, over=.15)
    for u in row(-a, a, 5)[::1] + [-a + .5, a - .5]:                                       # buttresses
        for sign in (-1, 1): v0, v1 = sorted((sign * (b - .05), sign * (b + .85))); s.box(u - .55, u + .55, v0, v1, FOOT, h * .8, 'old', at=at, shrink=.12)
    return s


# Seen: two wings at a right angle. The church runs east to west in the north, under old tiles, with two low domes on round drums in a row (satellite: 10 m apart).
# The wing to the south is a porch: four pointed arches to the west and three to the south, under a tiled roof; a plain stone pier with one bell at its south-east
# corner. One floor. The apse in the east is hidden by trees on the satellite picture: one round apse is assumed.
def chrysaliniotissa():
    s, look = start('chrysaliniotissa'); at = Frame(0, 0, 3.9); wall = 'rubble'; base(s, OSM['chrysaliniotissa']['o'][0]); h, p = 6.4, 4.8
    u0, u1, v0, v1 = -9.95, 10.69, -.5, 11.3; a0, a1, w0 = -3.4, 7.1, -11.8                 # the church; the porch wing reaches from v = w0 up to it
    lights = lambda n, wide: [(m, 2.3, .8, 1.7, 'round') for m in row(0, wide, n)]
    s.hall(u0, u1, v0, v1, 0, h, wall, 'terrace', at, deep=.4, north=lights(4, u1 - u0), south=[(m, z, w, t, k) for m, z, w, t, k in lights(4, u1 - u0) if m < 5 or m > 17], west=[((v1 - v0) / 2, 0, 1.5, 2.8, 'pointed')])
    s.gable(u0, u1, v0, v1, h, 1.7, 'tiles', wall, at, over=.3)
    for u, r in ((-4.2, 2.4), (5.8, 2.2)):                                                  # the two domes
        s.turned([(r, h + .4), (r, h + 3.0), (r + .18, h + 3.0), (r + .18, h + 3.2)], u, 5.9, wall, 10, at); s.dome(u, 5.9, r + .05, h + 3.2, r * .72, 'terrace', 10, 3, at); s.cross(u, 5.9, h + 3.2 + r * .72, .8, 'white', at)
        for k in range(4): f = Frame(*at(u, 5.9)[:2], 3.9 + 90 * k + 45); s.filled(opening(0, h + 1.9, .5, .9, 'round', 2), [], lambda x, y, f=f, r=r: f(r * math.cos(math.radians(18)) + .04, x, y), 'window')
    s.turned([(2.5, FOOT), (2.5, 4.6)], u1, 5.4, wall, 6, at, start=-90, sweep=180); s.turned([(2.65, 4.6), (1.7, 5.5), (0, 5.9)], u1, 5.4, 'terrace', 6, at, start=-90, sweep=180)
    arcade(s, (a0, v0), (a0, w0), 0, p, 4, at, wall, 'pointed'); arcade(s, (a0, w0), (a1, w0), 0, p, 3, at, wall, 'pointed')          # the porch
    s.box(a1 - .55, a1, w0, v0, 0, p, wall, at=at); s.box(a0, a1, w0, v0, FOOT, .1, 'old', at=at)
    T = lambda x, y, z=0.0: at(-y, x, z); s.gable(w0, v0 + .2, -a1, -a0, p, 1.5, 'tiles', wall, T, over=.3)
    s.slab((a1, w0), (a1, w0 + 1.9), [(0, p), (1.9, p), (1.9, 8.2), (.95, 8.9), (0, 8.2)], wall, .6, [opening(.95, 6.2, .85, 1.5, 'round', 2)], at=at); s.cross(a1 - .3, w0 + .95, 8.9, .7, 'white', at)
    return s


# Seen: two aisles side by side, each under its own steep roof of tiles; on the long sides a row of four small gables above the eaves and a pier between two bays, a
# blind arch and a window in each bay; one round apse in the east; a lower wing with a porch in the west; a short square belfry with pointed openings and a flat top.
# One floor. Where the belfry stands is not sure: the photo called "north side" shows it at an end of that side, and the outline has a step at the north-west.
def agios_kassianos():
    s, look = start('agios-kassianos'); at = Frame(0, 0, 10.3); wall = 'stone'; base(s, OSM['agios-kassianos']['o'][0]); h, rise = 6.8, 2.5
    u0, u1, s0, m, n1 = -6.8, 13.0, -6.8, .15, 7.1; bays = 4; step = (u1 - u0) / bays
    lights = [(x, 2.6, .9, 2.0, 'round') for x in row(0, u1 - u0, bays)]
    s.hall(u0, u1, s0, m, 0, h, wall, 'terrace', at, deep=.4, south=lights, west=[((m - s0) / 2, 0, 1.5, 2.8, 'round')]); s.gable(u0, u1, s0, m, h, rise, 'tiles', wall, at, over=.25)
    s.hall(u0, u1, m, n1, 0, h, wall, 'terrace', at, deep=.4, north=lights[:1] + lights[2:] + [(u1 - u0 - step * 1.5, 0, 1.4, 2.7, 'round')], west=[((n1 - m) / 2, 0, 1.5, 2.8, 'round')]); s.gable(u0, u1, m, n1, h, rise, 'tiles', wall, at, over=.25)
    for v, sign in ((s0, 1), (n1, -1)):
        half = (m - s0) / 2 if sign > 0 else (n1 - m) / 2; deep = 1.5 * half / rise
        for x in row(u0, u1, bays):                                                         # a small gable over every bay
            tri = [at(x - 1.9, v, h), at(x + 1.9, v, h), at(x, v, h + 1.5)]; s.face(tri if sign > 0 else tri[::-1], wall)
            for side in (-1, 1): q = [at(x + side * 1.9, v, h + .03), at(x, v, h + 1.53), at(x, v + sign * deep, h + 1.53)]; s.face(q if side * sign < 0 else q[::-1], 'tiles')
        for k in range(bays + 1): x = u0 + k * step; a, b = sorted((v + sign * .05, v - sign * .5)); s.box(x - .45, x + .45, a, b, FOOT, h, wall, at=at)
    s.turned([(3.3, FOOT), (3.3, 5.6)], u1, m, wall, 7, at, start=-90, sweep=180); s.turned([(3.45, 5.6), (2.2, 6.9), (0, 7.4)], u1, m, 'terrace', 7, at, start=-90, sweep=180)
    f = Frame(*at(u1, m)[:2], 10.3); s.filled(opening(0, 2.2, .8, 1.8, 'round', 2), [], lambda x, y: f(3.3 * math.cos(math.radians(180 / 14)) + .04, x, y), 'window')
    s.box(-15.75, -10.6, s0, 9.5, 0, 4.2, wall, at=at); s.hip(-15.75, -10.6, s0, 9.5, 4.2, 1.3, 'tiles', at, over=.3)                           # the lower wing in the west
    s.face([at(-10.9, s0, 4.3), at(u0, s0, 4.9), at(u0, n1, 4.9), at(-10.9, n1, 4.3)], 'tiles'); s.face([at(-10.9, s0, 4.25), at(-10.9, n1, 4.25), at(u0, n1, 4.85), at(u0, s0, 4.85)], 'wood')   # the porch before the doors: tiles on posts
    for v in row(s0, n1, 4): s.box(-10.6, -10.3, v - .15, v + .15, 0, 4.3, 'wood', at=at)
    x, y, r = u0 + 1.5, n1 - 1.4, 1.45; s.box(x - r, x + r, y - r, y + r, FOOT, h + 2.4, wall, at=at); s.belfry(x, y, r - .1, h + 2.4, h + 5.0, wall, at, wide=1.3, thick=.4, sill=.6, kind='pointed', roof='terrace')
    return s


# Seen: one aisle, six buttresses and five windows on each long side, a round roof under tiles, a round end with one window in the east. The bell tower of dressed
# stone stands at the north-west corner (satellite: a dark square there): a closed foot to well above the roof, two open storeys with one arch a side, an eight-sided
# lantern and a small dome. The cross wing at the west end is drawn as part of the aisle.
def agios_antonios():
    return church(OSM['agios-antonios-nicosia']['o'][0], 'agios-antonios-nicosia', aisles=1, roof='vault', cover='tiles', rise=.5, apse='e', belfry='nw', stages=(3.9, 3.4), lantern=True,
                  high=8.0, bays=5, buttresses=5, wall='stone')


# Seen: one long hall of dressed stone, about 44 m, plain and high, under a low roof of tiles; an end of several sides with buttresses in the east; a lower block with a
# flat roof and a Gothic doorway in the west. On the north side the minaret with two balconies on a square foot, and east of it a round stair turret with a small cap
# (OpenStreetMap maps both as rounds, 10 m apart), then two low annexes with flat roofs. No dome. One floor. Windows were not counted: the north wall is nearly blind.
def omeriye():
    s, look = start('omeriye-mosque', skin=640); at = Frame(0, 0, 1.4); o = OSM['omeriye-mosque']['o']; H = 10.4
    for ring in o: s.prism(ring, FOOT, .02, 'old')
    u0, u1, v0, v1 = -20.3, 19.6, -11.9, 2.4
    s.hall(u0, u1, v0, v1, 0, H, 'stone', 'terrace', at, deep=.5, south=[(m, 4.2, 1.5, 4.4, 'pointed') for m in row(0, u1 - u0, 6)], north=[(m, 6.6, 1.0, 2.2, 'pointed') for m in row(0, u1 - u0, 6)[:2] + row(0, u1 - u0, 6)[4:]])
    s.gable(u0, u1, v0, v1, H, 2.3, 'tiles', 'stone', at, over=.3)
    for k in range(7):                                                                       # buttresses along both sides
        u = u0 + .6 + (u1 - u0 - 1.2) * k / 6
        for a, b in ((v0 - .9, v0 + .05), (v1 - .05, v1 + .9)): s.box(u - .6, u + .6, a, b, FOOT, H * .82, 'stone', at=at, shrink=.1)
    tip = [(19.5, 2.4), (24.0, -.8), (24.5, -4.4), (24.2, -7.8), (21.0, -10.8), (19.5, -11.4)]; s.prism(tip, 0, H - .6, 'stone', 'terrace', at=at)   # the east end
    for (x, y), (p, q) in zip(tip[1:-1], zip(tip, tip[2:])):
        f = Frame(*at(x, y)[:2], 1.4 + math.degrees(math.atan2(q[1] - p[1], q[0] - p[0])) - 90); s.box(-.2, 1.3, -.55, .55, FOOT, H * .8, 'stone', at=f, shrink=.1)
    for i in range(1, 4): p, q = tip[i], tip[i + 1]; panes(s, p, q, [opening(math.dist(p, q) / 2, 3.6, 1.2, 4.6, 'pointed')], at)
    s.hall(-25.6, u0 + .1, -12.3, 1.0, 0, 7.4, 'stone', 'lime', at, deep=1.0, inside='door', west=[(6.65, 0, 2.6, 4.8, 'pointed')]); s.box(-25.6, u0, -12.3, 1.0, 7.4, 7.9, 'stone', 'lime', at)   # the west block and its doorway
    s.prism(o[3], 0, 8.6, 'stone', 'terrace')                                                # the block between the hall and the minaret
    cx, cy = (sum(c) / len(o[4]) for c in zip(*o[4])); s.box(cx - 2.0, cx + 2.0, cy - 2.0, cy + 2.0, FOOT, 9.4, 'stone', 'terrace'); minaret(s, cx, cy, 9.2, 31.0, 1.45, Frame(), .5, 2, 'lead', 12)
    tx, ty = (sum(c) / len(o[5]) for c in zip(*o[5])); s.turned([(1.55, FOOT), (1.55, 11.4), (1.7, 11.4), (0, 12.8)], tx, ty, 'stone', 8)                       # the stair turret
    s.prism(o[1], 0, 4.6, 'lime', 'terrace'); s.prism(o[2], 0, 3.8, 'stone', 'terrace')
    return s


# Seen: a small white hall under a tiled roof with two slopes; a porch with three round arches in front and two at the sides (the satellite shows it in the north);
# a short, thick minaret of stone with one balcony and a pointed cap of lead, on the left of the porch as one stands before it. One floor.
def tahtakale():
    return mosque(OSM['tahtakale-mosque']['o'][0], 'tahtakale-mosque', roof='tiles', porch_at='n', arches=3, minaret_at='ne', cap='lead', high=5.8, tall=14.5, thick=1.4, wall='lime', porch_wall='stone')


# Seen: a hall with white walls under a hipped roof of tiles; a porch of three pointed arches along the long side that looks west-north-west (flat and pale on the
# satellite picture); at its northern end a small domed tomb, and beside it the minaret of stone with one balcony and a pointed cap. One floor.
def bayraktar():
    ring = OSM['bayraktar-mosque']['o'][0]; s = mosque(ring, 'bayraktar-mosque', roof='tiles', porch_at='w', arches=3, minaret_at='nw', cap='lead', high=6.0, tall=19.0, thick=1.1, wall='lime', porch_wall='stone')
    lay = Lay(ring); su, sv = lay.corner('nw'); x, y, r = su * (lay.long / 2 - 4.6), sv * (lay.wide / 2 - 2.3), 2.0
    s.box(x - r, x + r, y - r, y + r, FOOT, 4.9, 'stone', 'terrace', lay.at); s.dome(x, y, r * .92, 4.9, r * .7, 'terrace', 10, 3, lay.at)       # the tomb
    # It stands on the bastion, and the wall of the map is drawn 7 m high there (WALLS): all of it is lifted to the top of the wall, on a foot of earth.
    from shapely.geometry import MultiPoint
    lift = WALLS['nicosia-walls'][0]; foot = list(MultiPoint([(x, y) for x, y, z in s.points]).convex_hull.buffer(.4, join_style='mitre').exterior.coords[:-1])
    s.points = [(x, y, z + lift) for x, y, z in s.points]; s.prism(foot, FOOT, lift + FOOT + .05, 'earth')
    return s


# Seen: a small square church of rough stone with a low dome on an eight-sided drum, pale on top; a short minaret of stone with one balcony and a pointed cap at a
# corner. One floor. Which corner the minaret stands at was read from two photos and is not sure: the north-west one is drawn.
def araplar():
    return mosque(OSM['araplar-mosque']['o'][0], 'araplar-mosque', roof='dome', porch_at=None, minaret_at='nw', cap='lime', high=5.6, tall=12.0, thick=.9, wall='rubble')


# Seen: low walls of rough stone, one floor, under flat white roofs; one large white dome with a small lantern over the hall in the west and two smaller domes east of
# it (satellite: 4.3 m and about 2.5 m in radius); a lower part with the door in the south. No tower.
def omeriye_hamam():
    s, look = start('omeriye-hamam'); ring = OSM['omeriye-hamam']['o'][0]; base(s, ring); h = 5.2
    s.prism(ring, 0, h, 'rubble', 'lime'); s.prism([(-7.9, -9.3), (5.6, -11.5), (6.8, -5.4), (-6.5, -3.2)], 0, 3.7, 'rubble', 'lime', shrink=0); 
    s.turned([(4.5, h - .05), (4.5, h + .9)], -11.6, 4.3, 'rubble', 12); s.dome(-11.6, 4.3, 4.45, h + .9, 3.3, 'lime', 12, 4); s.turned([(.8, h + 4.1), (.8, h + 4.9), (.95, h + 4.9), (0, h + 5.4)], -11.6, 4.3, 'lime', 8)
    for x, y, r in ((-3.1, 5.3, 2.5), (3.1, 1.8, 2.5)): s.turned([(r, h - .05), (r, h + .4)], x, y, 'rubble', 10); s.dome(x, y, r - .05, h + .4, r * .7, 'lime', 10, 3)
    p, q = (-7.9, -9.3), (5.6, -11.5); panes(s, p, q, [opening(math.dist(p, q) * .45, 0, 1.3, 2.4, 'round', 2), opening(math.dist(p, q) * .75, 1.3, .8, 1.1, 'flat')], Frame(), ['door', 'window'])
    return s


# Seen: a church of two aisles under tiles; an arcade of round arches along the south side towards the street; an apse in the east; the belfry with two open
# storeys at the south-east corner (satellite: a dark square there). The small gables across the roof are left out, and it is drawn with one aisle.
def agios_savvas():
    return church(OSM['agios-savvas']['o'][0], 'agios-savvas', aisles=1, roof='gable', apse='e', porch_at='s', arches=5, belfry='se', stages=(3.0, 2.6), high=7.4, wall='stone')


# ---------- task L2: old Nicosia, the north side. What was counted on photos and on the satellite picture stands above each function ----------
# Seen: a block of dressed stone that stands free between two roads. Below, one passage with a round arch runs through it from north to south, between two
# shoulders whose tops slope down to the east and to the west. Above, one square room, narrower than the foot, with one small window to the north and one to the
# south and a pale tablet under it, a cornice, and one low dome, pale on top. Two floors, one dome, one arch on each face.
def kyrenia_gate():
    lay = Lay(OSM['kyrenia-gate']['o'][0]); at, L, W = lay.at, lay.long, lay.wide; s, look = start('kyrenia-gate'); base(s, lay.ring, at)
    a, b, h1, h2 = 2.9, W / 2, 6.0, 9.6                                                              # half the room's width, half the depth, the shoulders' top, the room's top
    for sign in (-1, 1):                                                                             # the shoulders: high at the room, low at their outer end
        p, q = ((-L / 2, -b + .3), (-a + .05, -b + .3)) if sign < 0 else ((a - .05, -b + .3), (L / 2, -b + .3)); n = math.dist(p, q)
        s.slab(p, q, [(0, FOOT), (n, FOOT), (n, h1 - .4 if sign < 0 else 3.4), (0, 3.4 if sign < 0 else h1 - .4)], 'stone', 2 * b - .6, at=at)
    arch = [(a, 0, 3.0, 4.3, 'round')]; s.hall(-a, a, -b, b, 0, h2, 'stone', 'terrace', at, south=arch, north=arch, deep=1.5, inside='shade')
    for side in 'sn': panes(s, *edge(side, -a, a, -b, b), [opening(a, 7.3, .8, 1.2, 'flat'), opening(a, 5.1, 1.5, .8, 'flat')], at, ['window', 'white'])
    s.box(-a - .12, a + .12, -b - .12, b + .12, h1 - .25, h1, 'stone', at=at, floor=True); s.box(-a - .2, a + .2, -b - .2, b + .2, h2 - .3, h2 + .06, 'stone', 'terrace', at, floor=True)
    r = 2.1; s.turned([(r + .1, h2), (r + .1, h2 + .45)], 0, 0, 'stone', 12, at); s.dome(0, 0, r, h2 + .45, 1.35, 'lime', 12, 4, at)
    return s


# Seen: a square hall of dressed stone under one large dome, pale, on a low eight-sided drum; a small dome in each of its four corners; a porch along the north side
# with three arches in front, one at each end and three small domes (satellite: three in a row). The minaret, one balcony and a pointed cap of lead, stands at the
# north-west corner, where porch and hall meet. One floor, two rows of windows, the upper ones round. Eight domes in all.
def arabahmet():
    return mosque(OSM['arabahmet-mosque']['o'][0], 'arabahmet-mosque', roof='dome', porch_at='n', arches=3, minaret_at='nw', cap='lead', dome='lime', corner_domes=True, depth=5.6, high=7.6, tall=25.0, thick=1.15, wall='stone', arch='pointed')


# Seen: a long hall under a hipped roof of tiles; along its north side, towards the street, a porch of pointed arches of stone (six, says Wikipedia; four or more
# show on the photo) and a second porch along the west side under tiles (four arches; the satellite picture shows its roof). The minaret of stone, one balcony and a
# pointed cap of lead, stands at the north-east corner. One floor, no dome.
def turunclu():
    ring = OSM['turunclu-mosque']['o'][0]; d = 3.3
    s = mosque(ring, 'turunclu-mosque', roof='tiles', porch_at='n', arches=6, minaret_at='ne', cap='lead', depth=d, outside=True, high=6.4, tall=22.0, thick=1.1, wall='lime', porch_wall='stone', arch='pointed', porch_roof='terrace')
    lay = Lay(ring); u0, u1, v0, v1 = -lay.long / 2, lay.long / 2, -lay.wide / 2, lay.wide / 2
    porch(s, lay.side('w'), 4, d, 4.3, (u0, u1, v0, v1), lay.at, 'stone', 'tiles', 'pointed')
    return s


# Seen: a low hall under a hipped roof of tiles, its long sides east to west; along the north side a whitewashed porch with three pointed arches and a flat roof;
# a small end of three sides in the east (the outline shows it: the apse of the chapel it was); a slim minaret of grey stone with one balcony and a pointed cap of
# lead at the north-east corner. One floor, no dome. The small house that touches it in the north-east is not drawn.
def laleli():
    ring = [(-8.1, 4.5), (4.8, 6.3), (6.1, -3.1), (-6.8, -4.9)]                                       # the hall without the apse and without the small room in the south-west
    s = mosque(ring, 'laleli-mosque', roof='tiles', porch_at='n', arches=3, minaret_at='ne', cap='lead', depth=3.0, high=5.0, tall=17.0, thick=.85, wall='lime', arch='pointed', porch_roof='terrace', upper=False)
    s.prism([(5.5, -2.2), (6.8, -2.1), (8.1, -.7), (8.0, 1.6), (5.4, 2.4)], FOOT, 4.2, 'lime', 'terrace'); s.prism([(-7.4, -6.3), (-1.2, -6.1), (-1.2, -4.4), (-6.9, -4.6)], FOOT, 3.2, 'lime', 'terrace')
    return s


# Seen: a hall of white plaster between piers and bands of yellow stone, two rows of windows in pointed frames, under a hipped roof of tiles; across its north-north-west
# end a porch of stone with five pointed, horseshoe-like arches and a flat roof (grey on the satellite picture). The old minaret, thick, of plain stone, one balcony,
# stands by itself beside the porch. Its cap was not seen: a pointed one is drawn.
def sarayonu():
    ring = OSM['sarayonu-mosque']['o'][0]
    s = mosque(ring, 'sarayonu-mosque', roof='tiles', porch_at='n', arches=5, minaret_at=None, depth=4.2, high=8.4, wall='lime', porch_wall='stone', arch='pointed', porch_roof='terrace', windows='pointed')
    lay = Lay(ring); su, sv = lay.corner('nw'); u0, u1, v0, v1 = -lay.long / 2, lay.long / 2, -lay.wide / 2, lay.wide / 2
    for u in (u0, u1):                                                                               # the piers of stone at the corners
        for v in (v0, v1): s.box(u - .5, u + .5, v - .5, v + .5, FOOT, 8.1, 'stone', at=lay.at)
    w = lay.side('n'); x, y = (su * (lay.long / 2 - 1.6), sv * (lay.wide / 2 + 2.6)) if w in 'ns' else (su * (lay.long / 2 + 2.6), sv * (lay.wide / 2 - 1.6))
    minaret(s, x, y, 0, 21.0, 1.45, lay.at, .66, 1, 'lead', 10)
    return s


# Seen: a plain hall of cut stone under a hipped roof of tiles, its long sides north to south (satellite); three pointed arches in the front, which the text of its
# page puts opposite the south wall, so in the north. No minaret, no dome, one floor. No photo of it was found: the arches are those of this kind of building.
def akkavuk():
    return mosque(OSM['akkavuk-mosque']['o'][0], 'akkavuk-mosque', roof='tiles', porch_at='n', arches=3, minaret_at=None, depth=3.0, high=5.6, wall='stone', arch='pointed', upper=False)


# Seen: a wide hall of stone under a hipped roof of tiles; along the north side, towards the yard with the fountain, an open porch of round arches on slim columns
# (four show on one photo, two more on another: six are drawn); a tall round minaret of stone on a wide foot, one balcony, a pointed cap of lead, at the north-west
# corner, where OpenStreetMap has a point for it (node 12493112697). One floor, no dome. The fountain and the tomb in the yard are not drawn.
def yeni_cami():
    return mosque(OSM['yeni-cami']['o'][0], 'yeni-cami', roof='tiles', porch_at='n', arches=6, minaret_at='nw', cap='lead', depth=4.2, high=6.4, tall=25.0, thick=1.3, wall='stone', arch='round', porch_roof='tiles', upper=False)


# Seen (one photo, and the satellite picture): a round stair tower of old stone, about three times as high as it is thick, with a rounded top and one slit, and
# beside it a piece of a wall that ends broken at about two thirds of the tower's height. No roof, no floor left. The Turkish Wikipedia says that the minaret and the
# south-west corner were left: so the tower is drawn in the south-west of the outline, with a piece of the west wall and a piece of the south wall. Which wall is
# the longer one, and the window in it, are not known.
def old_yeni_cami():
    s, look = start('old-yeni-cami'); ring = OSM['old-yeni-cami']['o'][0]; base(s, ring, name='earth'); x, y = -3.2, -2.9
    s.turned([(2.0, FOOT), (1.85, 0), (1.6, 10.8), (1.25, 12.0), (0, 12.6)], x, y, 'old', 10)
    s.filled(opening(0, 7.4, .35, 1.3, 'flat'), [], lambda a, z: (x + a, y - 1.72, z), 'shade')
    n = 6.4; s.slab((-2.5, 4.9), (x - .1, y + 1.3), [(0, FOOT), (n, FOOT), (n, 9.2), (n - 1.5, 9.0), (n - 2.2, 7.6), (n - 3.9, 6.9), (n - 4.6, 4.4), (0, 3.1)], 'old', .95, [opening(n - 3.2, 2.4, 1.1, 3.4)])
    n = 5.0; s.slab((x + 1.3, y - .5), (2.9, -4.6), [(0, FOOT), (n, FOOT), (n, 2.6), (n - .9, 5.0), (n - 2.2, 5.6), (n - 3.0, 8.0), (0, 8.4)], 'old', .95)
    return s


# Seen (a photo of 2024, after it was built again): a hall of yellow cut stone under a hipped roof of tiles. In the front, which looks north-west to the street, one
# wide round arch, as high as the wall, opens into a white recess with the door and two windows; a small fountain of stone stands before it. The minaret, round, of
# stone, one balcony, a pointed cap of lead, stands at the western corner, where the outline in OpenStreetMap has a round foot. Windows in two rows, with frames of stone. One floor.
def dukkanlar_onu():
    ring = [(6.2, 6.6), (8.5, .4), (-4.2, -6.5), (-8.5, 2.0)]                                         # the outline without the round foot of the minaret
    s = mosque(ring, 'dukkanlar-onu-mosque', roof='tiles', porch_at=None, minaret_at='w', cap='lead', high=6.3, tall=17.5, thick=1.1, wall='stone')
    lay = Lay(ring); p, q = edge(lay.side('nw'), -lay.long / 2, lay.long / 2, -lay.wide / 2, lay.wide / 2); n = math.dist(p, q); ux, uy = (q[0] - p[0]) / n, (q[1] - p[1]) / n; out = (uy, -ux)
    m, half = n * .58, 3.9; a = (p[0] + ux * (m - half) + out[0] * .9, p[1] + uy * (m - half) + out[1] * .9); b = (a[0] + ux * 2 * half, a[1] + uy * 2 * half)
    s.slab(a, b, [(0, FOOT), (2 * half, FOOT), (2 * half, 6.6), (0, 6.6)], 'stone', 1.0, [opening(half, 0, 5.6, 5.5, 'round', 5)], through=False, deep=.85, inside='lime', at=lay.at)
    panes(s, a, b, [opening(half, 0, 1.5, 2.6, 'round', 2), opening(half - 1.9, 1.0, .8, 1.3, 'flat'), opening(half + 1.9, 1.0, .8, 1.3, 'flat')], lay.at, ['door', 'window', 'window'], out=-.8)
    f = (a[0] + ux * 1.2 + out[0] * 1.6, a[1] + uy * 1.2 + out[1] * 1.6); s.box(f[0] - .9, f[0] + .9, f[1] - .55, f[1] + .55, FOOT, 2.1, 'stone', at=Frame(*lay.at(0, 0)[:2], lay.turn))   # the fountain
    return s


# Seen: a plot along the street in the west. In its southern half, right on the street, one long low range of stone with six whitewashed domes in a row (the
# tombs; six on the satellite picture) and one small window under each. North of it the dancing hall: nearly square, one floor, round-headed windows, under one
# wide hipped roof of tiles. North of the hall a short piece of wall with an arched gate to the street. The rest of the plot is a yard with trees.
# The low rooms east of the hall are left out. Where the door of the hall is was not seen.
def mevlevi_tekke():
    lay = Lay(OSM['mevlevi-tekke']['o'][0]); at, L, W = lay.at, lay.long, lay.wide; s, look = start('mevlevi-tekke', skin=640)      # u runs north-north-east along the street, v towards the street
    e, w, so, no = -W / 2 + .1, W / 2 - .1, -L / 2 + .1, L / 2 - .1; t0, t1, h = so + .9, 6.5, 4.4
    s.box(t0, t1, w - 5.5, w, FOOT, h, 'stone', 'terrace', at)                                        # the tombs
    for u in row(t0, t1, 6): s.turned([(2.3, h - .05), (2.3, h + .3)], u, w - 2.75, 'stone', 10, at); s.dome(u, w - 2.75, 2.25, h + .3, 1.6, 'lime', 10, 3, at)
    panes(s, *edge('n', t0, t1, w - 5.5, w), [opening(m, 1.5, .8, 1.1, 'flat') for m in row(0, t1 - t0, 6)], at); panes(s, *edge('s', t0, t1, w - 5.5, w), [opening(m, 1.2, .8, 1.3, 'flat') for m in row(0, t1 - t0, 6)], at)
    a0, a1, b0, hh = t1 + .05, 23.0, -6.8, 5.4; s.box(a0, a1, b0, w, FOOT, hh, 'stone', 'terrace', at); s.hip(a0, a1, b0, w, hh, 2.8, 'tiles', at, over=.45)      # the dancing hall
    for side in 'nsew':
        p, q = edge(side, a0, a1, b0, w); n = math.dist(p, q); panes(s, p, q, [opening(m, 1.4, 1.0, 2.3, 'round', 2) for m in row(0, n, 4)], at)
    panes(s, *edge('s', a0, a1, b0, w), [opening(4.0, 0, 1.5, 2.7, 'round', 2)], at, 'door', out=.07)
    n = no - a1; s.slab((no, w), (a1, w), [(0, FOOT), (n, FOOT), (n, 4.2), (0, 4.2)], 'stone', .6, [opening(n / 2, 0, 2.2, 3.1, 'round', 3)], at=at)                # the gate
    for p, q in (((no, b0), (no, w)), ((t0, w), (so, w)), ((so, w), (so, w - 5.5))):                    # the walls of the yard towards the street. Towards the east the plot is open: a newer house stands across its edge
        n = math.dist(p, q); s.slab(p, q, [(0, FOOT), (n, FOOT), (n, 2.5), (0, 2.5)], 'old', .45, at=at)
    return s


# Seen (eight photos, all from the yard or from inside, and the satellite picture): a small prayer room, whitewashed, with a door and one window to the yard in
# the west and a small window high in its end wall; beside it in the east the tomb, a square room of yellow stone with small windows under one dome of stone,
# grey on the satellite picture. One floor, one dome. OpenStreetMap has only a point here: the sizes (room about 4.6 by 9 m, tomb about 5 m square) and the way
# they are turned are estimates from above.
AZIZIYE = Frame(0, 0, 10)                                                                            # metres from the point, turned as the roofs are
def aziziye_tekke():
    s, look = start('aziziye-tekke'); at = AZIZIYE
    s.box(-6.1, -1.5, -2.9, 6.3, FOOT, 5.2, 'lime', 'terrace', at)
    panes(s, *edge('w', -6.1, -1.5, -2.9, 6.3), [opening(3.0, 0, 1.2, 2.5, 'round', 2), opening(6.3, 1.1, 1.3, 1.9, 'flat')], at, ['door', 'window']); panes(s, *edge('s', -6.1, -1.5, -2.9, 6.3), [opening(2.3, 3.6, 1.1, .7, 'flat')], at)
    s.box(-1.45, 3.9, -.4, 4.95, FOOT, 4.5, 'stone', 'terrace', at); s.turned([(2.5, 4.45), (2.5, 4.9)], 1.22, 2.28, 'stone', 12, at); s.dome(1.22, 2.28, 2.45, 4.9, 1.9, 'concrete', 12, 4, at)
    panes(s, *edge('e', -1.45, 3.9, -.4, 4.95), [opening(1.6, 1.2, .8, 1.2, 'flat'), opening(3.8, 1.2, .8, 1.2, 'flat')], at); panes(s, *edge('s', -1.45, 3.9, -.4, 4.95), [opening(2.7, 1.2, .8, 1.2, 'flat')], at)
    return s


# Seen (one photo from the south, and the satellite picture): a low, wide church of yellow stone under a flat roof; along the top of the south wall a row of four
# low round gables, one for each vault (the roof shows four bands from above); the door in the middle of the south wall, under a pointed arch; a slim belfry of
# two open storeys, one above the other, at the right end of that wall, the south-east corner. One floor, no dome. The apse was not seen and is assumed. Its
# Turkish page says: two aisles, a door in the south and one in the north.
def agios_loukas():
    ring = OSM['agios-loukas']['o'][0]; h = 6.0
    s = church(ring, 'agios-loukas', aisles=1, roof='vault', rise=.1, apse='e', belfry='se', stages=(2.5, 2.3), high=h, bays=4, wall='stone', cover='terrace')
    lay = Lay(ring, u='e', along=True); b = lay.wide / 2; w, e = -lay.long / 2, lay.long / 2 - b * .62
    for side in 'sn':
        p, q = edge(side, w, e, -b, b); n = math.dist(p, q); line = [(0, h - .3)]
        for k in range(4): line += [(n * k / 4 + x, h + 1.0 * math.sin(math.pi * (x / (n / 4)))) for x in (.3, n / 16, n / 8, n * 3 / 16, n / 4 - .3)]
        s.slab(p, q, line + [(n, h - .3)], 'stone', .45, at=lay.at); panes(s, p, q, [opening(n / 2, 0, 1.6, 3.0, 'pointed')], lay.at, 'door', out=.06)
    return s


# Seen: a tall nave of yellow stone with buttresses and pointed windows, an end of three sides in the east (the outline shows it), under a roof of tiles with two
# slopes (red on the satellite picture); a lower arm in the west; along the north side a whitewashed porch of pointed arches towards the yard of the monastery
# (three show on a photo); a square belfry of two open storeys with a small cap and a cross. Where the belfry stands was not clear from the photos: it is drawn
# at the south-west corner of the nave. One floor.
def panagia_tyrou():
    nave = [(-6.0, -3.5), (7.5, -6.5), (11.5, -5.8), (13.3, -3.2), (12.9, .6), (9.9, 3.4), (-4.2, 6.5)]; h = 9.4
    s = gothic(nave, 'panagia-tyrou', bays=3, high=h, apse='e', sides=3, doors='n', roof='tiles')
    lay = Lay(nave, u='e', along=True); b = lay.wide / 2; w = -lay.long / 2
    s.prism([(-13.3, .4), (-12.0, 6.2), (-4.7, 4.6), (-5.7, -1.2)], FOOT, 6.4, 'stone', 'terrace')                # the western arm
    porch(s, lay.side('n'), 3, 3.0, 4.3, (w + .8, w + 12.0, -b, b + 1.45), lay.at, 'lime', 'terrace', 'pointed')
    bell_tower(s, w + 1.5, -b + 1.5, 1.35, h + 1.2, (2.7, 2.3), 'stone', lay.at, cap='stone', lantern=False)
    return s


# Seen: two churches side by side, of yellow stone, with their long sides east to west. The northern one has a flat roof and, towards Selimiye Mosque, a wall
# with five buttresses (the outline has them): in one bay a tall pointed doorway under a gable, in two more a smaller pointed door, in the bay towards the dome
# a large window. South of it the higher nave under a new curved roof of grey metal with slatted ends, a round window and a pointed one in the west front, and
# at its east end an eight-sided drum with round-headed windows under a low dome of stone. A high rounded end of several sides in the east. A lower part with
# flat roofs in the south-east, and three pointed arches in the south wall west of it. One dome. Heights were not found anywhere: all are estimates.
def bedesten():
    from shapely.geometry import Polygon, box as rect
    s, look = start('bedesten', skin=640); turn = 17.2; at = Frame(0, 0, turn); c, n = math.cos(math.radians(turn)), math.sin(math.radians(turn))
    ring = [(x * c + y * n, y * c - x * n) for x, y in OSM['bedesten']['o'][0]]; whole = Polygon(ring); base(s, ring, at)      # u runs along the churches, v to the north
    def part(u0, u1, v0, v1, high, shrink=0.0):
        g = whole.intersection(rect(u0, v0, u1, v1)).buffer(-shrink, join_style='mitre'); s.prism(list(g.exterior.coords)[:-1], 0, high, 'stone', 'terrace', at=at)
    part(-19, 13.0, 2.5, 12, 11.4); part(-19, 13.0, -5.6, 2.5, 10.4, .03); part(12.9, 22, -7, 3, 10.0, .03); part(-3.6, 10.7, -12.7, -5.6, 7.4, .03)
    s.vault(-18.85, 4.9, -5.5, 2.4, 10.4, 2.6, 'lead', 'shade', at)                                   # the new roof over the nave
    x, y, r = 8.6, -1.6, 3.7; s.turned([(r, 10.3), (r, 14.2), (r + .2, 14.2), (r + .2, 14.5)], x, y, 'stone', 8, at, start=22.5); s.dome(x, y, r - .1, 14.5, 2.3, 'terrace', 12, 4, at)
    for k in range(8): f = Frame(*at(x, y)[:2], turn + 45 * k); s.filled(opening(0, 11.6, 1.0, 2.0, 'round', 2), [], lambda a, z, f=f: f(r * math.cos(math.radians(22.5)) + .04, a, z), 'window')
    p, q = (13.0, 9.7), (-18.9, 9.7); u = lambda x: 13.0 - x                                          # the north wall, from its east end
    panes(s, p, q, [opening(u(6.15), 4.4, 1.9, 4.4), opening(u(-7.7), 0, 2.3, 4.6), opening(u(-14.5), 0, 2.3, 4.6), opening(u(-7.7), 7.0, 1.0, 2.4), opening(u(-14.5), 7.0, 1.0, 2.4)], at, ['window', 'door', 'door', 'window', 'window'])
    s.slab((1.8, 10.5), (-3.0, 10.5), [(0, FOOT), (4.8, FOOT), (4.8, 6.6), (2.4, 9.4), (0, 6.6)], 'stone', .85, [opening(2.4, 0, 3.2, 6.0)], through=False, deep=.7, inside='door', at=at)   # the great doorway
    panes(s, (-18.9, 9.7), (-18.9, -5.6), [oval(3.9, 8.3, 1.5, 1.5), opening(11.4, 5.2, 1.7, 4.0)], at)
    panes(s, (-18.9, -5.6), (-3.6, -5.6), [opening(m, 0, 2.7, 4.3) for m in (3.4, 7.6, 11.8)], at, 'shade')
    for k in (1, 2, 3):                                                                              # the east end: a window in three of its sides
        a0 = math.radians(-60 + 60 * (k - 1)); f = Frame(*at(17.5 + 4.05 * math.cos(a0), -1.8 + 4.05 * math.sin(a0))[:2], turn + math.degrees(a0)); s.filled(opening(0, 4.6, 1.0, 2.6, 'round', 2), [], lambda a, z, f=f: f(.12, a, z), 'window')
    panes(s, (-3.6, -12.6), (10.6, -12.6), [opening(m, 2.6, .9, 1.6, 'round', 2) for m in (3.5, 7.1, 10.7)], at)
    return s


# ---------- task L3: old Nicosia, the north side: inns, houses, offices. What was counted on photos and on the satellite picture stands above each function ----------
def wall_to(ring, side):
    """The longest wall of an outline that looks to that compass side, from its left end to its right end as seen from outside (the outline runs anticlockwise)."""
    from kinds import COMPASS
    ring = anticlockwise(ring); walls = [(ring[i], ring[(i + 1) % len(ring)]) for i in range(len(ring))]
    return max(walls, key=lambda w: math.dist(*w) * (math.cos(math.atan2(-(w[1][0] - w[0][0]), w[1][1] - w[0][1]) - math.radians(COMPASS[side])) > .7))


def hang(s, m, a0, a1, out, z0, z1, wall='lime', windows=6, struts=4, lit=('window', 'shutter', 'window', 'window', 'shutter', 'window')):
    """The hall of an upper floor that stands out over the street on slanting wooden struts: a box from a0 to a1 along the wall whose frame is `m` (u along the wall, the
    street on the right), `out` metres in front of it, with a row of windows."""
    s.box(a0, a1, -out, .05, z0, z1, wall, at=m, floor=True); n = a1 - a0
    panes(s, (a0, -out), (a1, -out), [opening(x, z0 + .85, min(1.0, n / windows * .62), z1 - z0 - 1.35, 'flat') for x in row(0, n, windows)], m, [lit[k % len(lit)] for k in range(windows)])
    for p, q in (((a0, 0), (a0, -out)), ((a1, -out), (a1, 0))): panes(s, p, q, [opening(out / 2, z0 + .85, out * .5, z1 - z0 - 1.35, 'flat')], m, 'window')
    for x in row(a0 + .1, a1 - .1, struts): s.prism([(-out + .1, z0), (0, z0 - 1.25), (0, z0 - .9), (-out + .45, z0)], x - .08, x + .08, 'wood', at=lambda y, z, x, m=m: m(x, y, z), floor=True)


def eave(s, m, a0, a1, out, z, drop=.3, tiles='tiles'):
    """Eaves that stand far out over a wall, as a piece of the roof that goes on: z is its height at the wall, `drop` how much it falls for each metre. Tiles above, boards below."""
    top = [m(a0, -out, z - out * drop), m(a1, -out, z - out * drop), m(a1, .5, z + .5 * drop), m(a0, .5, z + .5 * drop)]
    s.face(top, tiles); s.face([m(a0, 0, z - .1), m(a1, 0, z - .1), m(a1, -out, z - out * drop - .06), m(a0, -out, z - out * drop - .06)], 'wood')


# Büyük Hamam. Seen (Wikimedia Commons, eight photos; satellite): the outline lies north to south. Its northern third is a hall under tiles with a stone gable to the
# street in the north. The door is in the middle of that front: a carved round arch of which only the upper half stands above the street. A leaning roof of tiles runs
# across the front above it. Two buttresses stand at the east wall, a small square window is high up there. The southern two thirds have a flat pale roof with one low
# dome (seen from above, and from inside). No windows to the street. Floors: 1. Domes: 1. Arches: 1 (the door).
def buyuk_hamam():
    lay = Lay(OSM['buyuk-hamam']['o'][0], u='n', along=True); at, A, D = lay.at, lay.long, lay.wide; s, look = start('buyuk-hamam'); base(s, lay.ring, at)
    cut = A / 2 - 10.4; h, low = 6.4, 4.8; e, w = -D / 2, D / 2                                       # u runs north, v west
    s.hall(cut, A / 2, e, w, FOOT, h, 'stone', 'terrace', at, east=[(D / 2, -1.3, 3.1, 2.9, 'round')], deep=.8, inside='door')
    s.gable(cut, A / 2, e, w, h, 2.1, 'tiles', 'stone', at, over=.25)
    a, b, n = A / 2, A / 2 + 1.5, .7                                                                 # the leaning roof across the front
    s.face([at(a, e + n, 4.2), at(b, e + n, 3.6), at(b, w - n, 3.6), at(a, w - n, 4.2)], 'tiles'); s.face([at(a, w - n, 4.12), at(b, w - n, 3.52), at(b, e + n, 3.52), at(a, e + n, 4.12)], 'wood')
    for u in (cut + 2.4, cut + 7.6):                                                                 # the buttresses of the east wall, stepped
        s.box(u - .75, u + .75, e - 1.3, e + .05, FOOT, 4.3, 'stone', at=at); s.box(u - .75, u + .75, e - .65, e + .05, 4.3, 5.3, 'stone', at=at)
    panes(s, *edge('s', cut, A / 2, e, w), [opening(5.0, 4.5, .9, .9, 'flat')], at, 'window')
    s.box(-A / 2, cut + .02, e + .02, w - .02, FOOT, low, 'rubble', 'lime', at=at)                    # the bath rooms: a flat roof and one dome
    u = cut - 6.9; s.turned([(3.5, low - .05), (3.5, low + .45)], u, 0, 'rubble', 14, at); s.dome(u, 0, 3.4, low + .45, 2.0, 'lime', 14, 4, at)
    return s


# Eaved House. Seen (Wikimedia Commons, nine photos; satellite): two floors in white plaster, doors and windows framed in yellow stone. The outline is an L round a yard
# in the west. Over the street in the north-east the hall of the upper floor stands out on slanting wooden struts, with six shuttered windows in a row and one at each
# end, under eaves that stand far out. To the yard pointed arches below (three on each wing) and an open wooden gallery above. Tiles that slope to all sides.
# Floors: 2. Arches: 6 to the yard as counted, drawn by the length of the walls.
def eaved_house():
    ring = anticlockwise(OSM['eaved-house']['o'][0]); h = 6.9
    s = mansion(ring, 'eaved-house', street='ne', yard=(-8.0, 6.0), balcony=False, wall='lime', upper='stone', high=h, door=.88)
    p, q = wall_to(ring, 'ne')                                                                        # the wall to the street
    m = Frame(*p, math.degrees(math.atan2(q[1] - p[1], q[0] - p[0]))); n = math.dist(p, q)
    hang(s, m, 1.2, n - 3.2, 1.15, 3.75, h - .3); eave(s, m, .4, n - 2.4, 2.1, h + .13)
    return s


# Lapidary Museum. Seen (Wikimedia Commons, fourteen photos; satellite): a house of dressed stone, two floors, under a low roof of tiles that slopes to all sides. The
# street is in the south: a pointed door right of the middle, three tall windows above with sills on carved brackets, the windows of the ground floor walled up. Behind
# it in the north a paved yard inside a wall with battlements; in the wall opposite the door stands the great Gothic window, under a raised piece of wall.
# Floors: 2. Arches: 2 (the door, the great window).
def lapidary_museum():
    lay = Lay(OSM['lapidary-museum']['o'][0], front='s'); at, A, D = lay.at, lay.long, lay.wide; s, look = start('lapidary-museum'); base(s, lay.ring, at); u0, u1, v0, v1 = -A / 2, A / 2, -D / 2, D / 2; h = 7.0
    s.box(u0, u1, v0, v1, FOOT, h, 'stone', 'terrace', at=at); front = edge('s', u0, u1, v0, v1); ups = (A * .2, A * .56, A * .86)
    panes(s, *front, [opening(A * .6, 0, 1.7, 2.9, 'pointed', 3)] + [opening(x, 4.05, 1.0, 1.75, 'flat') for x in ups], at, ['door', 'window', 'pane', 'window'])
    for x in ups: s.box(u0 + x - .8, u0 + x + .8, v0 - .4, v0, 3.6, 3.98, 'stone', at=at, floor=True)
    for side, k in (('w', 1), ('e', 1), ('n', 2)): p, q = edge(side, u0, u1, v0, v1); panes(s, p, q, [opening(x, 4.05, .9, 1.6, 'flat') for x in row(0, math.dist(p, q), k)], at, 'pane')
    s.hip(u0, u1, v0, v1, h + .02, 1.25, 'tiles', at, over=.3)
    Y, t, z = 10.5, .5, 3.2; n = v1 + Y                                                              # the yard: its size is read from the satellite picture
    for a, b in ((u0, u0 + t), (u1 - t, u1)): s.box(a, b, v1 - .02, n, FOOT, z, 'stone', at=at)
    L = A - 2 * t; s.slab((u1 - t, n), (u0 + t, n), [(0, FOOT), (L, FOOT), (L, z), (L * .7, z), (L * .7, 5.0), (L * .3, 5.0), (L * .3, z), (0, z)], 'stone', t, [opening(L / 2, 1.1, 2.3, 3.3, 'pointed', 3)], at=at)
    s.merlons([(u1, v1 + .4), (u1, n), (u0, n), (u0, v1 + .4)], z, 'stone', wide=.7, high=.6, thick=t, gap=.75, at=at, closed=False)
    s.box(u0 + t, u1 - t, v1, n - t, FOOT, .04, 'terrace', at=at)
    return s


# Samanbahçe. Seen (Wikimedia Commons, twelve photos; satellite): straight rows of small houses of one floor, white, each row under one roof of tiles with its ridge
# along the row; a door in a frame of yellow stone and shuttered windows to the lane. The rows stand in pairs, back to back, with their yards between them, and a lane
# between two pairs. Four pairs north of the cross lane, shorter rows south of it, one row in the west. The fountain stands where the lanes cross: six sides of stone
# under a white dome. Counted from above: 8 rows in the north, 5 in the south, 3 in the west. Floors: 1. Domes: 1 (the fountain). Arches: 0.
SAMAN = Frame(0, 0, -12.3)                                                                           # v runs along the rows, as the satellite picture shows them
def saman_rows():
    """(u0, u1, v0, v1, the side of the lane) for each row, in metres of SAMAN: read from the satellite picture, to about a metre."""
    foot = lambda u: -24.8 - .07 * (u + 34.5); rows = []                                             # the cross lane is not square to the rows
    for k, (a, b) in enumerate(((32, 32), (32, 32), (31, 31), (28.9, 26.6))):
        u = -38 + 21.2 * k; rows += [(u, u + 7, foot(u + 3.5), a, 'w'), (u + 12.4, u + 19.4, foot(u + 16), b, 'e')]
    rows += [(3.8, 10.8, -60.5, foot(7.3) - 4.6, 'w'), (14, 20.6, -60.5, foot(17.3) - 4.6, 'e'), (23.3, 29.7, -60.5, foot(26.5) - 4.6, 'w'), (32.6, 40, -60.5, foot(36.3) - 4.6, 'e'), (-3.8, 3.0, -52, -37.5, 'w')]
    return rows + [(-49, -41.8, -23, 8, 'e'), (-15.7, -8.7, -48, -32.5, 'e'), (-40, -33, -44, -31.5, 'e')]
def saman_ground():
    """The ground under the rows: the outline in OpenStreetMap is the whole quarter, with its park. So the trees of the park stay."""
    from shapely.geometry import MultiPoint
    hull = MultiPoint([SAMAN(u, v)[:2] for u0, u1, v0, v1, _ in saman_rows() for u in (u0, u1) for v in (v0, v1)]).convex_hull.buffer(1.5, join_style='mitre')
    return [(round(x, 1), round(y, 1)) for x, y in hull.exterior.coords[:-1]]
def samanbahce():
    s, look = start('samanbahce-houses', skin=768, lime='#f3efe4'); h = 3.3; pairs = {}
    for u0, u1, v0, v1, lane in saman_rows():
        a, w = (v1 - v0) / 2, u1 - u0; m = Frame(*SAMAN((u0 + u1) / 2, (v0 + v1) / 2)[:2], 90 - 12.3)   # u runs up the row, v to the west
        s.box(-a, a, -w / 2, w / 2, FOOT, h, 'lime', 'terrace', at=m); s.gable(-a, a, -w / 2, w / 2, h, 1.45, 'tiles', 'lime', m, over=.3)
        p, q = edge('n' if lane == 'w' else 's', -a, a, -w / 2, w / 2); n = max(1, round(2 * a / 8.6)); mid = row(0, 2 * a, n)
        panes(s, p, q, [opening(c, 0, 1.5, 2.55, 'flat') for c in mid], m, 'stone'); panes(s, p, q, [opening(c, 0, 1.0, 2.25, 'flat') for c in mid], m, 'door', out=.08)
        panes(s, p, q, [opening(c + e, .95, 1.0, 1.5, 'flat') for c in mid for e in (-2.5, 2.5)], m, [look.pick('shutter', 'shutter', 'window') for _ in range(2 * n)])
        p, q = edge('s' if lane == 'w' else 'n', -a, a, -w / 2, w / 2); panes(s, p, q, [opening(c, 1.0, .8, 1.2, 'flat') for c in row(0, 2 * a, n)], m, [look.lit(.5) for _ in range(n)])
        pairs.setdefault(round((u0 + (0 if lane == 'w' else -12.4)) / 5), []).append((u0, u1, v0, v1))
    for two in pairs.values():                                                                       # the walls that close the yards between two rows
        if len(two) == 2:
            (a0, a1, b0, b1), (c0, c1, d0, d1) = sorted(two)
            for v in (max(b0, d0) + .2, min(b1, d1) - .5): s.box(a1 - .05, c0 + .05, v, v + .3, FOOT, 2.3, 'lime', at=SAMAN)
    x, y = SAMAN(3.4, -29.7)[:2]                                                                     # the fountain
    s.turned([(3.1, FOOT), (3.1, .35), (2.0, .35)], x, y, 'stone', 6); s.turned([(2.0, .3), (2.0, 1.75), (2.15, 1.75), (2.15, 1.9)], x, y, 'stone', 6); s.dome(x, y, 1.95, 1.9, 1.5, 'lime', 12, 3)
    return s


# Law Courts, the block on the square. Seen (Wikimedia Commons, six photos and an old one; satellite): yellow stone, two floors under tiles that slope to all sides
# with wide eaves. Along the south front, towards the square, an arcade of round arches on piers with a verandah above it: white posts and a white rail. Nine arches
# were counted there on one photo, three on the east end. The tower with the door that its Wikipedia page describes is not on this outline: it stands 35 m further
# west, in the middle of the south wing of the neighbouring building (see hukuk_dairesi). Floors: 2. Arches: 9 (south) and 3 or 4 (east).
def law_courts():
    return civic(OSM['law-courts']['o'][0], 'law-courts', arcade=('s', 'e'), gallery='posts', high=8.6, ridge=4.6, rise=2.1, smooth=9.0, eaves=.9, skin=640)


# Evkaf building. Seen (one photo of the front on its Wikipedia page; satellite): two floors, white plaster, corners and frames of yellow stone, green shutters, a door
# under a pointed arch in the middle of the front, tiles that slope to all sides. The front looks east, over a garden, to Kyrenia Avenue. OpenStreetMap says three
# floors; the photo shows two. Floors: 2. Arches: 1 (the door).
def evkaf_building():
    return civic(OSM['evkaf-building']['o'][0], 'evkaf-building', high=8.4, wall='lime', doors=(('e', .5, 'pointed'),), shutters=True, ridge=5.0, rise=2.3, bay=3.7, smooth=45.0, lime='#efe9da')


# Land Registry. No photo was found. Seen from above only: a plain rectangle under tiles that slope to all sides, beside the courts. It is drawn as a plain office of
# two floors in the stone of its neighbours; the floors, the door and the windows are assumed.
def land_registry():
    return civic(OSM['land-registry']['o'][0], 'land-registry', high=7.8, doors=(('s', .5, 'round'),), ridge=5.0, rise=2.2)


# Ombudsman's Office. No photo was found. Seen from above only: a long house along the street in the north with a short wing to the south, under tiles that slope to
# all sides. Three floors are from OpenStreetMap. It is drawn as a plain plastered house; the door and the windows are assumed.
def ombudsman_office():
    return civic(OSM['ombudsman-office']['o'][0], 'ombudsman-office', floors=3, high=9.9, wall='plaster', doors=(('n', .5, 'round'),), shutters=True, ridge=2.9, rise=1.5, eaves=.5, bay=3.2, smooth=1.0)


# Walled City Museum. Seen (three photos on its Wikipedia page; satellite): a modern block, long from north to south, clad in pale stone slabs, with few windows and a
# flat roof; a glass door under a flat canopy in the east front, towards the avenue, with bronze figures beside it. The photos show the door, not the whole front.
# Floors: 5 (an estimate, not counted). Arches: 0.
def walled_city_museum():
    ring = anticlockwise(OSM['walled-city-museum']['o'][0]); s = civic(ring, 'walled-city-museum', floors=5, high=16.0, wall='cream', top='flat', bay=5.2, lit=.35)
    p, q = wall_to(ring, 'e')                                                                         # the east front
    m = Frame(*p, math.degrees(math.atan2(q[1] - p[1], q[0] - p[0]))); c = math.dist(p, q) * .42
    panes(s, (c - 1.6, 0), (c + 1.6, 0), [opening(1.6, 0, 2.8, 2.7, 'flat')], m, 'window', out=.08); s.box(c - 2.4, c + 2.4, -1.5, .05, 3.0, 3.3, 'cream', at=m, floor=True)
    for x in (c - 3.4, c + 3.4, c + 5.0): s.box(x - .25, x + .25, -1.2, -.7, FOOT, .5, 'cream', at=m); s.turned([(.22, .5), (.26, 1.6), (.16, 2.6), (.2, 2.9), (0, 3.2)], *m(x, -.95)[:2], 'bronze', 6)
    return s


# Lusignan House. Seen (Wikimedia Commons, fourteen photos, all of the yard; satellite): two floors under tiles, long from north to south, the street in the west and
# the yard in the east. To the yard stone arches on round columns below, a glazed wooden gallery above, and a stone stair on an arch. The street front was not seen on
# a photo: the Gothic door and the wooden bay over the street are from its Wikipedia page. Floors: 2. Arches: 1 (the door), and those of the yard by its length.
def lusignan_house():
    return mansion(OSM['lusignan-house']['o'][0], 'lusignan-house', street='w', yard=(13.0, 0.0), door=.45, upper='plaster', high=7.2)


# Post Office. Seen (Wikimedia Commons, two photos; satellite): yellow stone, three floors under tiles that slope to all sides, green shutters. The front looks north
# over the street to the garden of the courts: seven windows wide; in the middle three round arches on the ground floor and, above them, a balcony with a rail and
# four tall columns that pass both upper floors. The outline is an L with a wing to the south. Floors: 3. Arches: 3. Columns: 4.
def post_office():
    ring = anticlockwise(OSM['post-office-sarayonu']['o'][0]); h = 12.3
    s = civic(ring, 'post-office-sarayonu', floors=3, high=h, shutters=True, ridge=4.6, rise=2.2, bay=3.36, eaves=.6)
    p, q = wall_to(ring, 'n')                                                                         # the north front
    m = Frame(*p, math.degrees(math.atan2(q[1] - p[1], q[0] - p[0]))); L = math.dist(p, q); w = L / round(L / 3.36); c = L / 2; fh = h / 3
    panes(s, (0, 0), (L, 0), [opening(c + k * w, 0, w * .8, fh - .5, 'round', 3) for k in (-1, 0, 1)], m, 'stone', out=.1)
    panes(s, (0, 0), (L, 0), [opening(c + k * w, 0, w * .62, fh - .85, 'round', 3) for k in (-1, 0, 1)], m, ['shade', 'door', 'shade'], out=.14)
    s.box(c - 1.6 * w, c + 1.6 * w, -1.0, .05, fh - .25, fh, 'white', at=m, floor=True)                # the balcony, its rail and the four columns
    for a, b in (((c - 1.6 * w, -1.0), (c + 1.6 * w, -1.0)), ((c - 1.6 * w, 0), (c - 1.6 * w, -1.0)), ((c + 1.6 * w, -1.0), (c + 1.6 * w, 0))):
        rail = [m(*a, fh), m(*b, fh), m(*b, fh + .95), m(*a, fh + .95)]; s.face(rail, 'white'); s.face(rail[::-1], 'white')
    s.columns(m(c - 1.5 * w, -.75)[:2], m(c + 1.5 * w, -.75)[:2], 4, .27, fh, h - .45, 'white')
    s.box(c - 1.7 * w, c + 1.7 * w, -1.05, .05, h - .45, h - .1, 'white', at=m, floor=True)
    return s


# Mısırlızade Inn. Seen (the paper named in its text: an air photo, four photos; satellite): the outline is the wing along the street in the east, two floors of stone
# under tiles, with a closed wooden bay over the street; towards the yard in the west a gallery of arches under a wooden ceiling. The yard is overgrown, and what
# stands round it was not seen. A second door is drawn in the south end. Floors: 2. Arches: those of the yard, by its length.
def misirlizade_han():
    ring = anticlockwise(OSM['misirlizade-han']['o'][0]); s = mansion(ring, 'misirlizade-han', street='e', yard=(-13.0, 0.0), door=.6, high=6.9)
    p, q = wall_to(ring, 's'); n = math.dist(p, q)                                                    # the south end
    panes(s, p, q, [opening(n / 2, 0, 2.6, 3.3, 'round', 3)], Frame(), 'stone', out=.07); panes(s, p, q, [opening(n / 2, 0, 2.0, 3.0, 'round', 3)], Frame(), 'door', out=.1)
    return s


# Law Office, and the courts round the same yard. Seen (Wikimedia Commons, three photos of the south front; satellite): four wings of two floors round a yard full of
# trees, under tiles that slope to both sides. The south front has an arcade of round arches with a verandah above, like the block at the square. In its middle the
# tower stands out, 5.7 by 3.7 m in OpenStreetMap: a great round arch on each of its three sides, an arched opening with a rail above, a gable of stone with a round
# window, and two flagpoles. The walls to the yard, and the north, east and west fronts, were not seen. Floors: 2. Arches: 14 along the front as drawn, 3 in the tower.
def hukuk_dairesi():
    o = OSM['hukuk-dairesi']['o'][0]; ring = o[:2] + o[6:]; a, b = o[1], o[6]; turn = math.degrees(math.atan2(b[1] - a[1], b[0] - a[0]))    # the outline without the tower
    s = civic(ring, 'hukuk-dairesi', hole=OSM['hukuk-dairesi']['i'][0], arcade=('s',), gallery='posts', high=8.6, ridge=3.9, rise=1.9, eaves=.9, skin=768)       # the north wing is 8.2 m wide: the ridge lies less than half of that inside
    T = Frame((o[2][0] + o[5][0]) / 2, (o[2][1] + o[5][1]) / 2, turn); w, d, top = math.dist(o[3], o[4]) / 2, math.dist(o[2], o[3]), 11.3     # u along the front, v into the building
    s.slab((-w, -d), (w, -d), [(0, FOOT), (2 * w, FOOT), (2 * w, top), (w, top + 1.9), (0, top)], 'ochre', .6, [opening(w, 0, 3.3, 4.3, 'round', 3), opening(w, 5.3, 2.2, 3.3, 'round', 3)], at=T)
    panes(s, (-w, -d), (w, -d), [oval(w, top - .1, 1.0, 1.0)], T, 'pane'); panes(s, (-w, -d), (w, -d), [[(w - 1.1, 5.3), (w + 1.1, 5.3), (w + 1.1, 6.2), (w - 1.1, 6.2)]], T, 'white', out=.05)
    for p, q in (((-w, 0), (-w, -d)), ((w, -d), (w, 0))): s.slab(p, q, [(0, FOOT), (d, FOOT), (d, top - .25), (0, top - .25)], 'ochre', .5, [opening(d / 2, 0, 2.3, 4.3, 'round', 3), opening(d / 2, 5.6, 1.2, 2.5, 'round', 3)], at=T)
    s.box(-w, w, -d, 0, 4.55, 4.75, 'ochre', at=T, floor=True); R = Frame(*T(0, -d / 2)[:2], turn - 90)
    s.gable(-d / 2, d / 2 - .7, -w, w, top - .25, 1.9, 'tiles', 'ochre', R, over=.1)
    for x in (-1.6, 1.6): s.turned([(.07, top + .8), (.05, top + 6.0), (0, top + 6.1)], *T(x, -d + .3)[:2], 'steel', 4)
    return s


# Dervish Pasha Mansion (an extra of the list). Seen (Wikimedia Commons, fourteen photos; satellite): two floors; the ground floor of stone with a round-arched door
# to the street in the south; the upper floor white, standing out over the street along most of the front, with a row of shuttered windows under wide eaves; tiles
# that slope to all sides; arches towards the yard behind. Floors: 2. Arches: 1 (the door) and those of the yard, by its length.
def dervis_pasa():
    ring = anticlockwise(OSM['dervis-pasa-mansion']['o'][0]); h = 7.0; s = mansion(ring, 'dervis-pasa-mansion', street='s', yard=(0.0, 11.0), door=.7, balcony=False, upper='plaster', high=h)
    p, q = wall_to(ring, 's'); m = Frame(*p, math.degrees(math.atan2(q[1] - p[1], q[0] - p[0]))); n = math.dist(p, q)
    hang(s, m, .3, n * .58, .8, 3.75, h - .3, windows=6, struts=4, lit=('shutter', 'window', 'shutter', 'shutter', 'window', 'shutter')); eave(s, m, 0, n * .62, 1.7, h + .13)
    return s


# Library of Sultan Mahmud II (an extra of the list). Seen (Wikimedia Commons, two photos; satellite): a cube of dressed stone under one whitewashed dome, three
# round-arched windows in a side; a lower porch at its east end. The two small domes of the porch are from the page of Evkaf, not seen. Floors: 1. Domes: 1 and 2.
# Arches: 2 at the front of the porch and 1 at each end, as drawn.
def sultan_mahmud_library():
    lay = Lay(OSM['sultan-mahmud-library']['o'][0], u='e', along=True); at, A, D = lay.at, lay.long, lay.wide; s, look = start('sultan-mahmud-library'); base(s, lay.ring, at)
    u0, u1, v0, v1 = -A / 2, -A / 2 + D, -D / 2, D / 2; h, low = 6.3, 4.1
    s.box(u0, u1, v0, v1, FOOT, h, 'stone', 'terrace', at=at); c = (u0 + u1) / 2
    s.turned([(D / 2 - .7, h - .05), (D / 2 - .7, h + .8)], c, 0, 'stone', 8, at, start=22.5); s.dome(c, 0, D / 2 - .8, h + .8, 2.5, 'lime', 14, 4, at)
    for side in 'snw': p, q = edge(side, u0, u1, v0, v1); panes(s, p, q, [opening(x, 2.0, 1.15, 2.4, 'round', 2) for x in row(0, D, 3)], at, [look.lit(.5) for _ in range(3)])
    panes(s, *edge('e', u0, u1, v0, v1), [opening(D / 2, 0, 1.4, 2.6, 'round', 2)], at, 'door')
    porch(s, 'e', 2, A - D, low, (u0, u1, v0, v1), at, 'stone', 'terrace')
    for y in (-D / 4, D / 4): s.dome(u1 + (A - D) / 2, y, min(1.5, (A - D) / 2 - .2), low + .05, 1.0, 'lime', 10, 3, at)
    return s

# Bandabulya, the municipal market (an extra of the list). Seen (Wikimedia Commons, six photos: three of the north gate, three of the inside; satellite): long halls
# under tiles, side by side, north to south: a row of shops along the west wall, a hall beside it, a wider and higher hall in the middle with white walls of two
# floors of shops and a wooden ceiling, a lower one in the east. A wing runs east from them, and lower roofs close the south end round a small yard. The gate in the
# north is a screen of yellow stone with a stepped top, an eight-sided window in it and the year 1939 over the opening; beside it a low house with tall barred
# windows. The outline in OpenStreetMap takes in a small domed house in the south: that is Aziziye Tekke, a model of its own, and is left out here.
# OpenStreetMap marks three entrances: that one, one in a recess at the north-west corner and one in the south. Floors: 1 (two rows of shops inside the
# middle hall). Domes: 0. Arches: 0 (the gates have flat lintels). Gates: 3, of which one was seen.
def market_gate(s, at, wide, high, steps=0):
    """A gate of stone with a flat lintel in front of a wall: u along the wall, v outwards. steps: so many steps up to the middle, as on the gate of 1939."""
    w, pier, d0, d1 = wide / 2, 1.2, -.3, .45; top = high - .8 * steps - (.4 if steps else 0)
    for a in (-w, w - pier): s.box(a, a + pier, d0, d1, FOOT, top - 1.5, 'stone', at=at)
    s.box(-w, w, d0, d1, top - 1.5, top, 'stone', at=at)
    for k in range(steps): s.box(-w + .85 * (k + 1), w - .85 * (k + 1), d0, d1, top + .8 * k, top + .8 * (k + 1), 'stone', at=at)
    if steps: s.box(-w + .85 * steps + .7, w - .85 * steps - .7, d0, d1, top + .8 * steps, high, 'stone', at=at)
    panes(s, (w - pier, .1), (-w + pier, .1), [opening(w - pier, 0, 2 * (w - pier), top - 1.5, 'flat')], at, 'window', out=0)
    if steps: panes(s, (w, d1), (-w, d1), [arc(w, top + .8 * steps - .55, .5, 22.5, 382.5, 8)[:-1]], at, 'window')
def bandabulya():
    ring = anticlockwise(GROUND['bandabulya']); s, look = start('bandabulya', skin=768, lime='#f1ece0'); h, mid = 4.8, 6.9
    base(s, ring); s.prism(ring, 0, h, 'stone', 'tiles')
    W = Frame(0, 0, 96.8)                                                                              # u runs up the west wall, v to the west
    s.gable(-49.5, 36, 38.7, 46.0, h, 1.5, 'tiles', 'stone', W, over=.2)                             # the row of shops along the west wall
    s.gable(-35.5, 36, 27.0, 38.5, h, 2.3, 'tiles', 'stone', W, over=.2)                             # the west hall
    C = Frame(-19.2, 12.8, 86.1)                                                                       # the middle hall: higher, with windows above the roofs beside it
    s.box(-20, 20, -6.2, 6.2, h - .05, mid, 'lime', at=C); s.gable(-20, 20, -6.2, 6.2, mid, 2.4, 'tiles', 'lime', C, over=.3)
    for side in 'sn':
        p, q = edge(side, -20, 20, -6.2, 6.2); panes(s, p, q, [opening(x, h + .75, 1.5, 1.0, 'flat') for x in row(0, 40, 10)], C, [look.lit(.4) for _ in range(10)])
    s.gable(-11.5, 11, -4.7, 4.7, h, 1.9, 'tiles', 'stone', Frame(-8.0, 18.4, 84), over=.2)        # the east hall
    s.hip(-52.3, -22.6, 37.6, 50.8, h, 2.4, 'tiles', over=.2)                                         # across the north end
    s.box(-20.9, -15.0, 33.5, 40.0, h - .05, h + .5, 'stone', 'terrace')
    E = Frame(36.2, 2.2, 14.9); s.gable(-19.2, 19.2, -6.9, 6.9, h, 2.6, 'tiles', 'stone', E, over=.25)   # the wing to the east
    s.hip(-3.4, 17.2, -8.8, 5.6, h, 2.4, 'tiles', over=.2)                                            # where the wing meets the halls
    s.hip(-26.5, 17.2, -20.6, -9.0, h, 2.2, 'tiles', over=.2)                                         # the south end: across, and two wings round the small yard
    s.hip(-26.5, -6.3, -37.6, -20.6, h, 2.6, 'tiles', over=.2)
    s.gable(-8, 8.5, -4.2, 4.2, h, 1.7, 'tiles', 'stone', Frame(16.6, -25.6, -70.3), over=.2)
    market_gate(s, Frame(-17.95, 40.15, -4.7), 7.4, 8.6, steps=3)                                     # the gate of 1939
    market_gate(s, Frame(-42.9, 51.6, 4.4), 5.0, 5.6); market_gate(s, Frame(-23.0, -39.3, 185.3), 6.0, 5.6)
    panes(s, (-1.5, 29.7), (-13.0, 32.5), [opening(x, 1.1, 2.0, 2.7, 'flat') for x in (2.4, 5.9, 9.4)], name='window')   # the low house beside the gate
    for p, q in (((17.3, -10.4), (56.2, 0.1)), ((48.0, 13.4), (18.0, 4.7))):                          # the wing: small windows high up, as its hall has them inside
        n = int(math.dist(p, q) // 4.2); panes(s, p, q, [opening(x, 3.0, 1.3, 1.0, 'flat') for x in row(0, math.dist(p, q), n)], name=[look.lit(.4) for _ in range(n)])
    return s


# ---------- task L4: Limassol. The towers stand on `stack()` of kinds.py: every floor has its own outline ----------
MAP = Frame()                                                                            # metres east and north of the anchor, as they are


def part(name, main):
    """The outline of a part of a landmark that has a block of its own in outlines.txt, in metres from the anchor of the landmark itself."""
    (lon0, lat0), (lon, lat) = OSM[main]['at'], OSM[name]['at']
    return moved(OSM[name]['o'][0], ((lon - lon0) * 111319.49 * math.cos(math.radians(lat0)), (lat - lat0) * 111319.49))


def about(ring, p, k, l=None):
    """The outline made larger or smaller round a point that stays where it is."""
    return [(p[0] + (x - p[0]) * k, p[1] + (y - p[1]) * (k if l is None else l)) for x, y in ring]


def waves(ring, k, deep=1.3, swing=1.0, turns=2.0, per=7.0):
    """The edge of a floor whose balconies swell and narrow along the wall, and a little further along on every floor: waves."""
    g = grow(ring, 1.0); n = len(ring)
    return [(x + (gx - x) * d, y + (gy - y) * d) for i, ((x, y), (gx, gy)) in enumerate(zip(ring, g)) for d in [deep + swing * math.sin(math.tau * (i * turns / n + k / per))]]


def sloped(s, last, top, lid, side='slabs', roof='terrace'):
    """A roof that slopes over the last floor: the wall under it, and the roof itself. lid(x, y) gives its height."""
    n = len(last)
    for i in range(n): j = (i + 1) % n; s.face([(*last[i], top - .5), (*last[j], top - .5), (*last[j], lid(*last[j])), (*last[i], lid(*last[i]))], side)
    s.filled(last, [], lambda x, y: (x, y, lid(x, y)), roof)


# Library of the Cyprus University of Technology: the court house of 1911. Seen (two photos of the front, satellite): one high floor of yellow stone under tiles that slope
# to all sides; in the middle of the front, which looks south-east over a square with pines, 3 arches under a raised parapet with the year; arched windows with blue
# shutters, about 4 to each side of the arches.
def cut_library():
    ring = [q for q in OSM['cut-library']['o'][0] if q not in ((11.9, -7.0), (10.8, -5.9), (9.1, -7.7), (10.2, -8.8))]      # without the small step at the door
    s = civic(ring, 'cut-library', floors=1, high=6.6, shutters=True, ridge=4.4, rise=2.5, bay=3.6, smooth=40.0, eaves=.6, shutter='#4d6c93')
    m = Frame(9.1, -9.25, 45.4)                                                              # u runs along the front, v into the building
    s.box(-5.6, 5.6, -.7, .4, 0, 8.1, 'stone', 'terrace', at=m); s.box(-6.0, 6.0, -.85, .5, 6.3, 6.75, 'cream', at=m, floor=True)
    panes(s, m(-5.6, -.7)[:2], m(5.6, -.7)[:2], [opening(a, .5, 2.5, 4.6, 'round', 5) for a in (2.2, 5.6, 9.0)], name='shade', out=.06)
    panes(s, m(-5.6, -.7)[:2], m(5.6, -.7)[:2], [opening(5.6, 7.0, 4.6, .8, 'flat')], name='white', out=.06)
    for k in range(3): s.box(-5.6, 5.6, -1.5 - k * .4, -.7, FOOT, .45 - k * .15, 'cream', at=m)
    return s


# Trilogy, West Tower. Seen (two photos from the shore, the developer's picture from the sea, satellite): glass with a white edge at every floor, narrow at the foot and
# wider up to about two thirds, the roof slanted and highest towards the sea; a white box of two floors hangs out at about 40 per cent of the height (the "Retreat",
# levels 17 and 18). 39 floors.
def trilogy_west():
    ring = anticlockwise(simpler(OSM['trilogy-west']['o'][0], 8)); s, look = start('trilogy-west', slabs='#f3f1ea'); s.glass = {'window': '#6f8ca3', 'pane': '#5a768d'}
    F, ph, crown = 37, 9.0, 9.0; fh = (170 - ph - crown - .5) / F; plan = lambda k: about(ring, (2.0, 14.0), .74 + .26 * min(1, k / (F * .62)))
    podium(s, look, MAP, grow(plan(0), 2.0), ph)
    top, last = stack(s, look, MAP, plan, F, ph, fh, edge=lambda k: grow(plan(k), 1.3), chunk=2, roof=None, lit=.22)
    lo, hi = min(y for _, y in last), max(y for _, y in last); sloped(s, last, top, lambda x, y: top + crown * (hi - y) / (hi - lo), side=look.lit(.3))
    m = Frame(-9.0, -22.0, 111); z = ph + 15 * fh                                              # the box that hangs out towards the sea
    s.box(-9, 9, -5, 5, z, z + 2 * fh, 'slabs', 'terrace', at=m, floor=True)
    for a, b in (((-9, -5.05), (9, -5.05)), ((9, 5.05), (-9, 5.05)), ((-9.05, 5), (-9.05, -5))): panes(s, m(*a)[:2], m(*b)[:2], [[(.6, z + 1.0), (math.dist(a, b) - .6, z + 1.0), (math.dist(a, b) - .6, z + 2 * fh - 1.0), (.6, z + 2 * fh - 1.0)]], name=look.lit(.7), out=.05)
    return s


# Trilogy, East Tower. Seen (the same pictures): the same glass and white edges, a little lower, no box; it also widens upwards, and its roof is slanted towards the sea.
# Its straight side looks east. 37 floors by its architect and the Council on Vertical Urbanism, 35 in Wikipedia.
def trilogy_east():
    ring = anticlockwise(simpler(OSM['trilogy-east']['o'][0], 10)); s, look = start('trilogy-east', slabs='#f1efe6'); s.glass = {'window': '#7391a6', 'pane': '#5e7b90'}
    F, ph, crown = 35, 9.0, 7.0; fh = (160 - ph - crown - .5) / F; plan = lambda k: about(ring, (17.0, 6.0), .78 + .22 * min(1, k / (F * .5)))
    podium(s, look, MAP, grow(plan(0), 2.0), ph)
    top, last = stack(s, look, MAP, plan, F, ph, fh, edge=lambda k: grow(plan(k), 1.6 if k % 2 else .9), chunk=2, roof=None, lit=.28)
    lo, hi = min(y for _, y in last), max(y for _, y in last); sloped(s, last, top, lambda x, y: top + crown * (hi - y) / (hi - lo), side=look.lit(.3), roof='grass')
    return s


# Limassol Del Mar. Seen (five photos from the coast road, satellite): two curved wings on a glass foot with shops. White balconies run round every floor and swell
# and narrow like waves. The east tower has 27 floors; the west wing has 18 at its eastern end and steps down towards the west (13 floors at its end, by its builder).
def limassol_del_mar():
    s, look = start('limassol-del-mar', skin=1024, slabs='#f4f2ec'); s.glass = {'window': '#6d8a9c', 'pane': '#587486'}; ph = 9.0
    east = even(OSM['limassol-del-mar']['o'][0], 18); F = 25; fh = (107 - ph - .5) / F
    plan = lambda k: about(east, (0.0, 0.0), 1 if k < F - 3 else 1 - .08 * (k - F + 4))        # the last three floors step back
    podium(s, look, MAP, grow(east, 1.5), ph)
    stack(s, look, MAP, plan, F, ph, fh, edge=lambda k: waves(plan(k), k, 1.5, .8, 1.5, 11), lit=.28)
    lay = Lay(simpler(part('limassol-del-mar-2', 'limassol-del-mar'), 12)); L = lay.long; end = L / 2 if math.cos(math.radians(lay.turn - 45)) > 0 else -L / 2   # the end that looks north-east stays
    fw = (68 - ph - .5) / 16; low = 11; wing = even(lay.ring, 18)
    step = lambda k: [(end - (end - u) * (1 if k < 6 else 1 - .05 * (k - 5)), v) for u, v in wing]
    podium(s, look, lay.at, grow(wing, 1.5), ph)
    stack(s, look, lay.at, step, low, ph, fw, edge=lambda k: waves(step(k), k, 1.4, .7, 1.5, 9), lit=.28)
    high = even(part('limassol-del-mar-3', 'limassol-del-mar'), 14); mid = (sum(x for x, _ in high) / len(high), sum(y for _, y in high) / len(high))
    up = lambda k: about(high, mid, 1 if k < 3 else .88)
    stack(s, look, MAP, up, 5, ph + low * fw, fw, edge=lambda k: waves(up(k), k + low, 1.4, .7, 1.5, 9), lit=.28)
    return s


# The Icon. Seen (four photos from the street, by day and at night; satellite): a slab that grows wider towards the top between two dark frames that lean outwards,
# white balconies along both long sides, a dark foot of three floors with upright slats, a dark, set-back double floor with the pool at the 10th floor, a dark frame
# over the roof. 21 floors: 3 in the foot, 6 below the pool, the pool's two, 10 above.
def the_icon():
    lay = Lay(OSM['the-icon']['o'][0]); L, W, at = lay.long, lay.wide, lay.at; s, look = start('the-icon', slabs='#f4f3ee', granite='#3b3d42'); s.glass = {'window': '#5f7486', 'pane': '#4a5d6e'}
    F, ph, crown = 18, 13.0, 7.0; fh = (125 - ph - crown - .5) / F; pool = (6, 7)
    half = lambda k: L / 2 * (.74 + .24 * k / F); deep = lambda k: W / 2 * (.78 if k in pool else .9)
    plan = lambda k: [(-half(k), -deep(k)), (half(k), -deep(k)), (half(k), deep(k)), (-half(k), deep(k))]
    base(s, lay.ring, at); s.prism(lay.ring, 0, ph, 'granite', 'terrace', at=at)
    for a, b in ((0, 1), (2, 3)):
        p, q = lay.ring[a], lay.ring[b]; n = math.dist(p, q); panes(s, p, q, [[(1, .6), (n - 1, .6), (n - 1, 4.6), (1, 4.6)]], at, look.lit(.9), out=.05)
    top, last = stack(s, look, at, plan, F, ph, fh, edge=lambda k: out(plan(k), (.3 if k in pool else 2.0, .5, .3 if k in pool else 2.0, .5)), solid=lambda k, i: 'granite' if i % 2 else None,
                      slab=lambda k: 'granite' if k in pool else 'slabs', open=pool, lit=.30)
    for sign in (-1, 1):                                                                     # the two frames that lean outwards, and the beams over the roof
        for v in (-W / 2 * .9 - 2.0, W / 2 * .9 + 1.2):
            s.face([at(sign * (half(0) + .5), v, ph), at(sign * (half(0) + .5), v + .8, ph), at(sign * (half(F) + .5), v + .8, top + crown), at(sign * (half(F) + .5), v, top + crown)], 'granite')
            s.face([at(sign * (half(0) + .5), v, ph), at(sign * (half(0) + 1.3), v, ph), at(sign * (half(F) + 1.3), v, top + crown), at(sign * (half(F) + .5), v, top + crown)], 'granite')
    for v in (-W / 2 * .9 - 2.0, W / 2 * .9 + 1.2, -.4): s.box(-half(F) - 1.3, half(F) + 1.3, v, v + .8, top + crown - .9, top + crown, 'granite', at=at, floor=True)
    s.box(-half(F) * .5, half(F) * .5, -W * .2, W * .2, top - .1, top + 3.2, 'concrete', at=at)
    return s


# The Oval. Seen (three photos from the street, satellite): an egg that stands on its narrow end, seen from the south: narrow at the ground, widest half-way up, round
# at the top. Glass to the south, a silver skin that runs over the top and down the north side, where the stairs and lifts are. 16 floors.
def the_oval():
    lay = Lay(OSM['the-oval']['o'][0]); L, W, at = lay.long, lay.wide, lay.at; s, look = start('the-oval', slabs='#eef0f0', steel='#c9ced2'); s.glass = {'window': '#587a94', 'pane': '#46667f'}
    F = 16; fh = (75 - .5) / F; zc, b = .4556 * 75, 1.195 * .4556 * 75; north = 1 if math.cos(math.radians(lay.turn)) > 0 else -1
    half = lambda k: L / 2 * math.sqrt(max(.04, 1 - (((k + .5) * fh - zc) / b) ** 2))
    plan = lambda k: rounded(2 * half(k), W * (.86 if k < F - 2 else .7), 8, 3.0)
    back = lambda i: (i in (0, 1, 2)) == (north > 0)                                           # the sides that look north
    stack(s, look, at, plan, F, 0, fh, edge=lambda k: grow(plan(k), .5), solid=lambda k, i: 'steel' if back(i) else None, slab=lambda k: 'steel' if k >= F - 2 else 'slabs', roof='steel', lit=.33)
    base(s, plan(0), at)
    return s


# Olympic Residence. Seen (two photos from the sea and the pier, satellite): two towers of cream-coloured concrete with blue-green glass in upright strips and balconies
# on every floor; the upper floors step back, plant rooms and a mast stand on the roof. Both stand on one low building with gardens, a pool and a tennis court on it.
# 20 floors each. The neighbours of 7 floors reach a third of their height.
def olympic_residence():
    s, look = start('olympic-residence', skin=1024, slabs='#ece2cc', cream='#e6d9bd'); s.glass = {'window': '#5a8c98', 'pane': '#487682'}
    low = anticlockwise(simpler(OSM['olympic-residence']['o'][0], 22)); base(s, low); s.prism(low, 0, 3.6, 'cream', 'terrace')
    for i in range(len(low)):
        p, q = low[i], low[(i + 1) % len(low)]; n = math.dist(p, q)
        if n > 9: panes(s, p, q, [[(1, .5), (n - 1, .5), (n - 1, 2.9), (1, 2.9)]], name=look.lit(.7), out=.05)
    F = 20; fh = 3.2
    for name, corners in (('olympic-residence-2', 12), ('olympic-residence-3', 10)):
        ring = anticlockwise(simpler(part(name, 'olympic-residence'), corners)); mid = (sum(x for x, _ in ring) / corners, sum(y for _, y in ring) / corners)
        plan = lambda k: about(ring, mid, 1 if k < F - 4 else .86 if k < F - 2 else .7)
        top, last = stack(s, look, MAP, plan, F, 3.0, fh, edge=lambda k: grow(plan(k), .9), solid=lambda k, i: 'cream' if i % 2 == 0 else None, open=(F - 4, F - 2), lit=.28)
        s.prism(about(ring, mid, .36), top - .1, top + 4.2, 'cream', 'terrace'); s.prism(about(ring, mid, .2), top + 4.1, top + 6.6, 'slabs', 'terrace')
        s.box(mid[0] - .18, mid[0] + .18, mid[1] - .18, mid[1] + .18, top + 6.5, 76, 'steel')
    return s


# City of Dreams Mediterranean. Seen (four photos from the pool and the drive, satellite): a hotel like a hill of white steps. The middle is highest; to both sides the
# floors step down, and two wings turn towards the pools and step down further. White balconies on every floor, glass between them. 16 floors in the middle (its builder),
# about 10 where the wings begin and 4 at their ends, as counted on a photo.
def city_of_dreams():
    s, look = start('city-of-dreams', skin=1024, slabs='#f5f3ee'); s.glass = {'window': '#5b7d96', 'pane': '#496980'}
    lay = Lay(OSM['city-of-dreams']['o'][0]); F = 16; fh = (75 - 3.2 - .5) / F
    wide = lambda k: 1 if k < 9 else 1 - .45 * (k - 8) / (F - 9)
    plan = lambda k: [(u * wide(k), v) for u, v in lay.ring]
    base(s, lay.ring, lay.at)
    top, last = stack(s, look, lay.at, plan, F, 0, fh, edge=lambda k: grow(plan(k), 1.5), lit=.33)
    s.box(-lay.long * .2, lay.long * .2, -lay.wide * .22, lay.wide * .22, top - .1, top + 3.2, 'slabs', 'terrace', at=lay.at)
    for name in ('city-of-dreams-2', 'city-of-dreams-3'):
        w = Lay(part(name, 'city-of-dreams')); ox, oy = w.at(0, 0)[:2]; c, n = math.cos(math.radians(w.turn)), math.sin(math.radians(w.turn))
        inner = w.long / 2 if (0 - ox) * c + (0 - oy) * n > 0 else -w.long / 2                # the end of the wing that is nearer to the middle of the hotel stays
        size = lambda k, inner=inner: 1 if k < 3 else 1 - .62 * (k - 2) / 7
        wing = lambda k, w=w, inner=inner, size=size: [(inner - (inner - u) * size(k), v) for u, v in w.ring]
        base(s, w.ring, w.at); stack(s, look, w.at, wing, 10, 0, fh, edge=lambda k, wing=wing: grow(wing(k), 1.5), lit=.33)
    return s


# Ritz-Carlton Residences. Seen (one photo from the sea, the developer's pictures, satellite): a plain tower of dark blue glass with thin light lines at every floor and
# a few upright white lines; the balconies lie behind the glass line. A lower building at its foot, a screen of glass round the roof. 33 floors.
def ritz_carlton():
    lay = Lay(OSM['ritz-carlton-residences']['o'][0]); L, W, at = lay.long, lay.wide, lay.at; s, look = start('ritz-carlton-residences', slabs='#e9edf0'); s.glass = {'window': '#3f6088', 'pane': '#324f73'}
    F, ph, crown = 31, 9.0, 4.0; fh = (130 - ph - crown - .5) / F; a, b, cut = L / 2 * .86, W / 2 * .86, 3.0
    ring = [(-a + cut, -b), (a - cut, -b), (a, -b + cut), (a, b - cut), (a - cut, b), (-a + cut, b), (-a, b - cut), (-a, -b + cut)]
    podium(s, look, at, lay.ring, ph)
    top, last = stack(s, look, at, lambda k: ring, F, ph, fh, chunk=2, rail=.3, under=.15, lit=.28)
    s.prism(grow(ring, -.6), top - .1, top + crown, look.lit(.3), 'terrace', at=at)
    for u in (-a * .45, a * .45):
        for v in (-b - .3, b + .05): s.box(u - .25, u + .25, v, v + .25, ph, top + crown, 'slabs', at=at)
    for v in (-b * .45, b * .45):
        for u in (-a - .3, a + .05): s.box(u, u + .25, v - .25, v + .25, ph, top + crown, 'slabs', at=at)
    return s


# Dream Tower. Seen (the developer's four pictures, satellite): a slender tower of cream-coloured stone with upright piers at the corners and glass between them,
# gardens that hang over the edge on a few floors, two floors that step back at the top. 27 floors.
def dream_tower():
    lay = Lay(OSM['dream-tower']['o'][0]); L, W, at = lay.long, lay.wide, lay.at; s, look = start('dream-tower', slabs='#eadcbf', cream='#e3d2ae'); s.glass = {'window': '#6b7f8c', 'pane': '#566a77'}
    F, ph, crown = 25, 8.0, 4.5; fh = (119 - ph - crown - .5) / F; a, b, pier = L / 2 * .8, W / 2 * .76, 3.2
    def plan(k):
        f = 1 if k < F - 2 else .82; x, y, q = a * f, b * f, pier * f
        return [(-x, -y), (-x + q, -y), (x - q, -y), (x, -y), (x, -y + q), (x, y - q), (x, y), (x - q, y), (-x + q, y), (-x, y), (-x, y - q), (-x, -y + q)]
    podium(s, look, at, lay.ring, ph, slab='cream')
    top, last = stack(s, look, at, plan, F, ph, fh, edge=lambda k: grow(plan(k), .9 if k % 8 == 6 else .25), solid=lambda k, i: 'cream' if i % 3 != 1 else None,
                      slab=lambda k: 'grass' if k % 8 == 6 else 'slabs', chunk=2, rail=.6, lit=.28)
    s.prism([(u * .5, v * .5) for u, v in plan(0)], top - .1, top + crown, 'cream', 'terrace', at=at)
    return s


# Sky Tower. Seen (the developer's four pictures, satellite): a curved tower, its plan a crescent that opens to the north; pale blue glass, white edges, upright white
# ribs, and a roof that rises to a point in the middle of the curve. A long pool on the lower building in front of it. 24 floors.
def sky_tower():
    ring = anticlockwise(OSM['sky-tower-limassol']['o'][0]); s, look = start('sky-tower-limassol', slabs='#f3f3ef'); s.glass = {'window': '#6f9db4', 'pane': '#5a879e'}
    F, ph, crown = 23, 5.0, 8.0; fh = (105 - ph - crown - .5) / F
    podium(s, look, MAP, grow(ring, 3.0), ph)
    top, last = stack(s, look, MAP, lambda k: ring, F, ph, fh, edge=lambda k: grow(ring, .8), chunk=2, rail=.45, roof=None, lit=.30)
    far = max(math.hypot(x, y) for x, y in last); rise = lambda x, y: max(0, 1 - math.hypot(x - 3.0, y + 4.0) / far) ** 1.5; peak = max(rise(*q) for q in last)
    sloped(s, last, top, lambda x, y: top + crown * rise(x, y) / peak, side=look.lit(.4), roof='slabs')
    for x, y in grow(ring, 1.0): s.box(x - .35, x + .35, y - .35, y + .35, 0, top + 1.2, 'slabs')      # the ribs
    return s


# Only Tower (i100). Seen (one photo from a neighbour's roof, satellite): boxes of two floors pushed out of a narrow slab to one side and the other, like drawers,
# each in a white frame with dark infill; a black lower building. 24 floors.
def only_tower():
    lay = Lay(OSM['only-tower']['o'][0]); L, W, at = lay.long, lay.wide, lay.at; s, look = start('only-tower', slabs='#f1efe9', granite='#2f3033'); s.glass = {'window': '#5a5148', 'pane': '#463f38'}
    F, ph, crown = 22, 8.0, 3.5; fh = (102 - ph - crown - .5) / F; a, b = L / 2 * .78, W / 2 * .8
    move = [look.r.choice((-2.4, -1.2, 0, 1.2, 2.4)) for _ in range(F // 2 + 1)]; front = [look.r.choice((.3, .3, 1.8, 2.8)) for _ in range(F // 2 + 1)]; rear = [look.r.choice((.3, 1.8, 2.8)) for _ in range(F // 2 + 1)]
    plan = lambda k: [(-a + move[k // 2], -b), (a + move[k // 2], -b), (a + move[k // 2], b), (-a + move[k // 2], b)]
    base(s, lay.ring, at); s.prism(lay.ring, 0, ph, 'granite', 'terrace', at=at)
    top, last = stack(s, look, at, plan, F, ph, fh, edge=lambda k: out(plan(k), (front[k // 2], .3, rear[k // 2], .3)), solid=lambda k, i: 'slabs' if i % 2 and k % 2 else None,
                      open=lambda k: k % 2 == 0 and (front[k // 2] > 1 or rear[k // 2] > 1), rail=1.0, lit=.28)
    s.box(-a * .5, a * .5, -b * .6, b * .6, top - .1, top + crown, 'granite', at=at)
    return s


# Sunmar Residence. Seen (the architect's four pictures, satellite): a slender dark tower: thin dark slabs at every floor, balconies that are deep on one half of a
# floor and shallow on the other, changing from floor to floor, plants on them, a roof slab that stands out. 25 floors.
def sunmar():
    lay = Lay(OSM['sunmar-residence']['o'][0]); L, W, at = lay.long, lay.wide, lay.at; s, look = start('sunmar-residence', slabs='#565a5f', granite='#3a3c40'); s.glass = {'window': '#44525d', 'pane': '#35424c'}
    F, ph, crown = 24, 6.0, 4.0; fh = (116 - ph - crown - .5) / F; a, b = L / 2 * .84, W / 2 * .8
    ring = [(-a, -b), (0, -b), (a, -b), (a, b), (0, b), (-a, b)]
    deep = lambda k: (2.4, .9, .3, 2.4, .9, .3) if k % 2 else (.9, 2.4, .3, .9, 2.4, .3)
    podium(s, look, at, lay.ring, ph, slab='granite')
    top, last = stack(s, look, at, lambda k: ring, F, ph, fh, edge=lambda k: out(ring, deep(k)), slab=lambda k: 'green' if k % 6 == 3 else 'slabs', rail=.5, lit=.28)
    s.prism(grow(ring, 2.6), top - .1, top + .6, 'granite', at=at, floor=True); s.box(-a * .5, a * .5, -b * .5, b * .5, top + .5, top + crown, 'granite', at=at)
    return s


# The Arc-Ship. Seen (two photos from the coast road, one from the sea): white round balconies on the side that looks to the sea; they reach furthest half-way up and
# draw back towards the top and the foot, like a sail in the wind. A white screen with a pattern runs up one side, a brown lower building stands at the foot,
# and a curved white fin ends the sail above the roof. 17 floors.
def arc_ship():
    lay = Lay(OSM['arc-ship']['o'][0]); L, W, at = lay.long, lay.wide, lay.at; s, look = start('arc-ship', slabs='#f5f4f0', wood='#8a6248'); s.glass = {'window': '#6d8ea5', 'pane': '#58788f'}
    F, ph, crown = 15, 7.0, 6.0; fh = (66.5 - ph - crown - .5) / F; core = rounded(L * .8, W * .78, 10, 3.0)
    sx, sy = math.cos(math.radians(-90 - lay.turn)), math.sin(math.radians(-90 - lay.turn))    # where the sea is, in the frame of the tower
    def edge(k):
        g = grow(core, 1.0); swell = .3 + 3.4 * math.sin(math.pi * (k + .8) / (F + 1)) ** .7
        return [(x + (gx - x) * (.2 + swell * max(0, ((x * sx + y * sy) / math.hypot(x, y) + .35) / 1.35)), y + (gy - y) * (.2 + swell * max(0, ((x * sx + y * sy) / math.hypot(x, y) + .35) / 1.35))) for (x, y), (gx, gy) in zip(core, g)]
    base(s, lay.ring, at); s.prism(lay.ring, 0, ph, 'wood', 'terrace', at=at)
    for i in range(4): p, q = lay.ring[i], lay.ring[(i + 1) % 4]; n = math.dist(p, q); panes(s, p, q, [[(1, .6), (n - 1, .6), (n - 1, 3.6), (1, 3.6)]], at, look.lit(.8), out=.05)
    top, last = stack(s, look, at, lambda k: core, F, ph, fh, edge=edge, lit=.28)
    fin = Frame(*at(0, 0)[:2], -90 - 0 + 0)                                                    # the fin stands across the tower, its high end to the land
    hi = W * .39
    s.prism([(-hi * sy - .2 * sx, hi * sx - .2 * sy), (-hi * sy + .2 * sx, hi * sx + .2 * sy), (hi * sy + .2 * sx, -hi * sx + .2 * sy), (hi * sy - .2 * sx, -hi * sx - .2 * sy)], top - .1, top + 1.2, 'slabs', at=at)
    for j in range(6):
        f0, f1 = j / 6, (j + 1) / 6; h0, h1 = top + crown * (1 - f0) ** 1.6, top + crown * (1 - f1) ** 1.6
        p0, p1 = (-sx * hi * (1 - 2 * f0), -sy * hi * (1 - 2 * f0)), (-sx * hi * (1 - 2 * f1), -sy * hi * (1 - 2 * f1))
        s.face([at(*p0, top), at(*p1, top), at(*p1, h1), at(*p0, h0)], 'slabs'); s.face([at(p1[0] + .25 * sy, p1[1] - .25 * sx, top), at(p0[0] + .25 * sy, p0[1] - .25 * sx, top), at(p0[0] + .25 * sy, p0[1] - .25 * sx, h0), at(p1[0] + .25 * sy, p1[1] - .25 * sx, h1)], 'slabs')
    return s


# Neocleous Tower. Seen (the developer's pictures in two newspapers and at its engineer's, satellite from the time of building): a thin slab, about three times as
# long as thick, with a roof that slopes from one end to the other; a grid of light frames and glass on the long sides, a lower building under it. The outline in
# OpenStreetMap is the whole wedge of the plot, 57 m long: the tower is drawn 35 m long and 13 m thick along its straight side, at its wide end. 26 floors.
def neocleous():
    lay = Lay(OSM['neocleous-tower']['o'][0]); L, W, at = lay.long, lay.wide, lay.at; s, look = start('neocleous-tower', slabs='#eceae4'); s.glass = {'window': '#7d92a5', 'pane': '#687d90'}
    r = lay.ring; i = max(range(len(r)), key=lambda i: math.dist(r[i - 1], r[i])); side = 1 if r[i][1] > 0 else -1          # the straight side, and the corner farthest from it: the wide end
    wide = 1 if max(r, key=lambda q: abs(q[1] - side * W / 2))[0] > 0 else -1
    u0, u1 = sorted((wide * (L / 2 - 4), wide * (L / 2 - 39))); v0, v1 = sorted((side * (W / 2 - 1), side * (W / 2 - 14)))
    ring = [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]; F, ph, crown = 23, 13.0, 9.0; fh = (120 - ph - crown - .5) / F
    podium(s, look, at, r, ph)
    top, last = stack(s, look, at, lambda k: ring, F, ph, fh, chunk=2, rail=.45, roof=None, lit=.33)
    lid = lambda u, v: top + crown * (u - u0) / (u1 - u0) if wide > 0 else top + crown * (u1 - u) / (u1 - u0)
    for a in range(4): b = (a + 1) % 4; s.face([at(*last[a], top - .5), at(*last[b], top - .5), at(*last[b], lid(*last[b])), at(*last[a], lid(*last[a]))], 'slabs')
    s.filled(last, [], lambda u, v: at(u, v, lid(u, v)), 'terrace')
    for u in row(u0, u1, 6):
        for v in (v0 - .35, v1 + .1): s.box(u - .2, u + .2, v, v + .25, ph, top, 'slabs', at=at)
    return s


# Ararat Grand Residences. Seen (one photo from the garden, the architect's pictures): a square tower in the manner of the 1930s, clad in pale travertine, with upright
# piers and dark strips of windows between them; the top steps back three times and ends in a small block. A wider foot of three floors. 24 floors.
def ararat():
    lay = Lay(OSM['ararat-grand']['o'][0]); L, W, at = lay.long, lay.wide, lay.at; s, look = start('ararat-grand', slabs='#e6d8ba', cream='#dfcfab'); s.glass = {'window': '#55606a', 'pane': '#434d56'}
    F, ph, crown = 21, 12.0, 6.0; fh = (94 - ph - crown - .5) / F; a, b = L / 2 * .76, W / 2 * .76
    size = lambda k: 1 if k < F - 7 else .84 if k < F - 4 else .68
    def plan(k):
        x, y = a * size(k), b * size(k); p, q = x * .34, y * .34
        return [(-x, -y), (-x + p, -y), (x - p, -y), (x, -y), (x, -y + q), (x, y - q), (x, y), (x - p, y), (-x + p, y), (-x, y), (-x, y - q), (-x, -y + q)]
    podium(s, look, at, lay.ring, ph, slab='cream', lit=.33)
    top, last = stack(s, look, at, plan, F, ph, fh, edge=lambda k: grow(plan(k), .2), solid=lambda k, i: 'cream' if i % 3 != 1 else None, open=(F - 7, F - 4), chunk=2, rail=.5, lit=.25)
    for u, v in ((0, -b), (0, b), (-a, 0), (a, 0)): s.box(u - 1.1, u + 1.1, v - 1.1, v + 1.1, ph, ph + (F - 7) * fh + 1.5, 'cream', at=at)      # the pier in the middle of each side
    s.box(-a * .36, a * .36, -b * .36, b * .36, top - .1, top + crown - 1.5, 'cream', at=at); s.box(-a * .2, a * .2, -b * .2, b * .2, top + crown - 1.6, top + crown, 'slabs', at=at)
    return s


# Portgate Tower. Seen (the architect's picture, an aerial photo, two photos from below): offices in a slender tower with round corners; white balconies run round
# every floor and are deepest towards the sea, their glass is blue-green; an upright white screen with a wavy pattern stands on the land side. 15 floors.
def portgate():
    lay = Lay(OSM['portgate-tower']['o'][0]); L, W, at = lay.long, lay.wide, lay.at; s, look = start('portgate-tower', slabs='#f2f1ec'); s.glass = {'window': '#5f979d', 'pane': '#4c8187'}
    F, z0 = 14, 5.0; fh = (60 - z0 - 1.5) / F; core = rounded(L * .8, W * .8, 12, 4.0)
    sx, sy = math.cos(math.radians(-90 - lay.turn)), math.sin(math.radians(-90 - lay.turn))    # where the sea is, in the frame of the tower
    def edge(k):
        g = grow(core, 1.0)
        return [(x + (gx - x) * d, y + (gy - y) * d) for (x, y), (gx, gy) in zip(core, g) for d in [.25 + 2.0 * max(0, ((x * sx + y * sy) / math.hypot(x, y) + .5) / 1.5)]]
    base(s, grow(core, .3), at); s.prism(core, 0, z0 - .2, look.lit(.8), at=at)
    top, last = stack(s, look, at, lambda k: core, F, z0, fh, edge=edge, lit=.33)
    s.prism(grow(last, .4), top - .1, top + 1.0, 'slabs', 'terrace', at=at)
    far = max(core, key=lambda q: -(q[0] * sx + q[1] * sy)); m = Frame(*at(far[0] - sx * .5, far[1] - sy * .5)[:2], lay.turn + math.degrees(math.atan2(sy, sx)) + 90)     # the screen: across the land side
    s.box(-3.2, 3.2, -.3, .3, 0, top + 1.0, 'slabs', at=m)
    for k in range(10): z = 6 + k * (top - 8) / 10; s.box(-2.6 if k % 2 else .2, -.2 if k % 2 else 2.6, -.42, .42, z, z + (top - 8) / 10 - .6, 'steel', at=m)
    return s


# Cedar Oasis Tower. Seen (two photos from Makarios Avenue, satellite): an oval tower with a white balcony round every floor, 15 of them over a lower building of two
# floors with shops; a white fin with upright slots runs up the land side, and a white hoop stands over the roof.
def cedar_oasis():
    s, look = start('cedar-oasis-tower', slabs='#f4f3ef', concrete='#c9c8c4'); s.glass = {'window': '#6f8fa0', 'pane': '#5a7989'}
    low = anticlockwise(part('cedar-oasis-tower-2', 'cedar-oasis-tower')); ph = 8.5; podium(s, look, MAP, low, ph, slab='concrete')
    core = even(OSM['cedar-oasis-tower']['o'][0], 14, soft=0); F = 15; fh = (54 - ph - 2.2 - .5) / F
    top, last = stack(s, look, MAP, lambda k: core, F, ph, fh, edge=lambda k: grow(core, 1.2 + .7 * math.sin(math.pi * (k + .5) / F)), lit=.28)
    s.prism(grow(core, 1.6), top + 1.5, top + 2.2, 'slabs', holes=[grow(core, .6)], floor=True)
    for x, y in grow(core, 1.1)[::4]: s.box(x - .2, x + .2, y - .2, y + .2, top - .1, top + 1.6, 'slabs')
    north = max(core, key=lambda q: q[1]); s.box(north[0] - 3.0, north[0] + 3.0, north[1] - .5, north[1] + 2.0, ph, top + 1.0, 'slabs')
    return s


# Westminster Residences. It was being built in October 2026. Seen (the architect's three pictures; the satellite picture is older and shows the pit): an oval tower with
# a white balcony round every floor, a darker double floor with a garden at floors 15 and 16, a dark upright strip in the middle of one long side. It is drawn as
# OpenStreetMap has it, with 17 floors and without the crown of the plan.
def westminster():
    ring = even(OSM['westminster-residences']['o'][0], 14); s, look = start('westminster-residences', slabs='#f1f0eb', granite='#4b4e53'); s.glass = {'window': '#62808f', 'pane': '#4f6c7b'}
    F, z0 = 16, 6.0; fh = (63.5 - z0 - .5) / F; garden = (13, 14)
    base(s, ring); s.prism(grow(ring, -.8), 0, z0 - .2, look.lit(.7))
    stack(s, look, MAP, lambda k: ring, F, z0, fh, edge=lambda k: grow(ring, .3 if k in garden else 1.5), slab=lambda k: 'granite' if k in garden else 'slabs',
          solid=lambda k, i: 'granite' if i == 3 else None, lit=.19)
    return s


# Limassol Blu Marine, Poseidon Tower. Seen (a photo of the bare frame, the developer's pictures of the plan): an oval tower that grows wider up to about four fifths
# of its height, a balcony round every floor, the roof slanted. 33 floors. The second tower beside it (Cavalli) was not finished and is left out.
def blu_marine():
    lay = Lay(OSM['blu-marine-poseidon']['o'][0]); L, W, at = lay.long, lay.wide, lay.at; s, look = start('blu-marine-poseidon', slabs='#efe9dc'); s.glass = {'window': '#6b8799', 'pane': '#577284'}
    F, ph, crown = 31, 8.0, 6.0; fh = (132 - ph - crown - .5) / F; size = lambda k: .8 + .2 * math.sin(math.pi / 2 * min(1, k / (F * .8)))
    plan = lambda k: rounded(L * .92 * size(k), W * .92 * size(k), 12, 2.4)
    podium(s, look, at, lay.ring, ph)
    top, last = stack(s, look, at, plan, F, ph, fh, edge=lambda k: grow(plan(k), 1.4), chunk=2, roof=None, lit=.22)
    lo, hi = min(u for u, _ in last), max(u for u, _ in last); lid = lambda u, v: top + crown * (u - lo) / (hi - lo)
    for a in range(12): b = (a + 1) % 12; s.face([at(*last[a], top - .5), at(*last[b], top - .5), at(*last[b], lid(*last[b])), at(*last[a], lid(*last[a]))], 'slabs')
    s.filled(last, [], lambda u, v: at(u, v, lid(u, v)), 'terrace')
    return s


LANDMARKS = {'kolossi': kolossi, 'selimiye': selimiye, 'lala-mustafa': lala_mustafa, 'paphos-castle': paphos_castle, 'lazarus': lazarus, 'tekke': tekke, 'buyuk-han': buyuk_han, 'kyrenia-castle': kyrenia_castle, 'othello': othello, 'gsp-stadium': gsp_stadium,
             'famagusta-gate': famagusta_gate, 'venetian-column': venetian_column, 'paphos-lighthouse': paphos_lighthouse, 'kamares': kamares, 'kourion-theatre': kourion_theatre,
             'larnaca-castle': larnaca_castle, 'limassol-castle': limassol_castle, 'angeloktisti': angeloktisti, 'agia-kyriaki': agia_kyriaki,
             'faneromeni': faneromeni, 'agia-napa-cathedral': agia_napa, 'archbishops-palace': archbishops_palace,
             'haydarpasa-mosque': haydarpasa, 'iplik-pazari-mosque': iplik_pazari, 'kumarcilar-han': kumarcilar_han, 'one-limassol': one_limassol,
             'paphos-gate': paphos_gate, 'agios-ioannis-theologos': agios_ioannis, 'hadjigeorgakis-mansion': hadjigeorgakis, 'apostle-barnabas-cathedral': apostle_barnabas,
             'axiothea-mansion': axiothea, 'trypiotis-church': trypiotis, 'kasteliotissa': kasteliotissa, 'chrysaliniotissa': chrysaliniotissa,
             'agios-kassianos': agios_kassianos, 'agios-antonios-nicosia': agios_antonios, 'omeriye-mosque': omeriye, 'tahtakale-mosque': tahtakale,
             'bayraktar-mosque': bayraktar, 'araplar-mosque': araplar, 'omeriye-hamam': omeriye_hamam, 'agios-savvas': agios_savvas,
             'kyrenia-gate': kyrenia_gate, 'arabahmet-mosque': arabahmet, 'turunclu-mosque': turunclu, 'laleli-mosque': laleli, 'sarayonu-mosque': sarayonu,
             'akkavuk-mosque': akkavuk, 'yeni-cami': yeni_cami, 'old-yeni-cami': old_yeni_cami, 'dukkanlar-onu-mosque': dukkanlar_onu,
             'mevlevi-tekke': mevlevi_tekke, 'aziziye-tekke': aziziye_tekke, 'agios-loukas': agios_loukas, 'panagia-tyrou': panagia_tyrou, 'bedesten': bedesten,
             'buyuk-hamam': buyuk_hamam, 'eaved-house': eaved_house, 'lapidary-museum': lapidary_museum,
             'samanbahce-houses': samanbahce, 'law-courts': law_courts, 'evkaf-building': evkaf_building, 'land-registry': land_registry,
             'ombudsman-office': ombudsman_office, 'walled-city-museum': walled_city_museum, 'lusignan-house': lusignan_house, 'post-office-sarayonu': post_office,
             'misirlizade-han': misirlizade_han, 'hukuk-dairesi': hukuk_dairesi, 'dervis-pasa-mansion': dervis_pasa, 'sultan-mahmud-library': sultan_mahmud_library, 'bandabulya': bandabulya}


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
    # task M6. Sizes "from OpenStreetMap" are measured on the outline; a size with no source named is an estimate
    'famagusta-gate': ('Famagusta Gate', 'Πύλη Αμμοχώστου', 'Mağusa Kapısı', 'Chief gate of the Venetian walls of Nicosia, built in 1567: a vaulted passage through the rampart', 10, 'Dome over the passage 11 m across (Wikipedia). Outline 45 by 24 m (OpenStreetMap)',
                       'all heights, the front with its doors and oval windows as counted on photos, how the dome shows on the roof, the outer doorway. The rampart around it is drawn only 15 m thick', WIKI + 'Famagusta_Gate'),
    'archbishops-palace': ("Archbishop's Palace", 'Αρχιεπισκοπικό Μέγαρο', 'Başpiskoposluk Sarayı', 'Seat of the Archbishop of Cyprus, built from 1956 to 1960 in a Byzantine manner', 12, 'Main front 53 m long (OpenStreetMap)',
                           'all heights, the number of arches and windows, the roof. A step of 2.4 m in the north side is left out', WIKI + 'Archbishop%27s_Palace,_Nicosia'),
    'faneromeni': ('Faneromeni Church', 'Εκκλησία Φανερωμένης', 'Faneromeni Kilisesi', 'Church of 1872, the largest inside the walls of Nicosia', 25, '39 by 20 m (OpenStreetMap)', 'all heights, windows and the dome; the place and the size of the bell tower', WIKI + 'Faneromeni_Square'),
    'venetian-column': ('Venetian Column', 'Ενετική Στήλη', 'Venedik Sütunu', 'Granite column from the ruins of Salamis, set up by the Venetians in 1550', 10, 'Shaft about 6 m high and 70 cm thick (Wikipedia)',
                        'the six-sided base and its steps, the capital and the globe, from photos: about 10 m in all', WIKI + 'Iplik_Bazar%E2%80%93Korkut_Effendi'),
    'larnaca-castle': ('Larnaca Castle', 'Κάστρο Λάρνακας', 'Larnaka Kalesi', 'Fort on the shore of Larnaca, with a museum in the house over its gate', 10, 'Outline 47 by 56 m (OpenStreetMap)',
                       'all heights, battlements and windows, and where the battery ends inside the walls', WIKI + 'Larnaca_Castle'),
    'kamares': ('Kamares Aqueduct', 'Υδραγωγείο Καμάρες', 'Bekir Paşa Su Kemeri', 'Aqueduct of 1747 to 1750 that brought water to Larnaca', 10, 'Third span: 31 arches, possibly 33 (Wikipedia). 344 m along the mapped line (OpenStreetMap)',
                'the height of 9.5 m, drawn level all along; the thickness, and arches of one width', WIKI + 'Kamares_Aqueduct'),
    'angeloktisti': ('Panagia Angeloktisti', 'Παναγία Αγγελόκτιστη', 'Panagia Angeloktisti Kilisesi', 'Domed church in Kiti, built in the 11th century over the remains of an older basilica', 14, 'Outline 23 by 24 m (OpenStreetMap)',
                     'all heights, vaults and windows, the dome, and the roofs of the chapels in the south and the north', WIKI + 'Panagia_tis_Angeloktistis'),
    'limassol-castle': ('Limassol Castle', 'Κάστρο Λεμεσού', 'Limasol Kalesi', 'Castle in the old town of Limassol, above the old harbour', 15, '47 by 25 m (OpenStreetMap)', 'all heights, windows, the block on the roof and the porch', WIKI + 'Limassol_Castle'),
    'agia-napa-cathedral': ('Agia Napa Cathedral', 'Καθεδρικός Ναός Αγίας Νάπας', 'Agia Napa Katedrali', 'Orthodox cathedral in the old town of Limassol, with a dome and two bell towers', 27, '34 by 17 m, 21 m across the transept (OpenStreetMap)',
                            'all heights, windows, the dome and the towers', 'https://www.visitcyprus.com/discover-cyprus/culture/sites-and-monuments/agia-napa-church-lemesos-limassol/'),
    'kourion-theatre': ('Kourion Theatre', 'Θέατρο Κουρίου', 'Kourion Tiyatrosu', 'Theatre of ancient Kourion above the sea, enlarged under Trajan and restored in modern times', 9, 'Up to 3,500 spectators in Roman times (Wikipedia). 68 m across (OpenStreetMap)',
                        '17 rows of seats rising 7.6 m, four stairways, the walk on top and the foot of the stage building. The hill behind it is lower on this map than it is', WIKI + 'Kourion'),
    'paphos-lighthouse': ('Paphos Lighthouse', 'Φάρος Πάφου', 'Baf Deniz Feneri', 'Lighthouse on the point of Paphos, among the ruins of the ancient town', 20, 'Tower 20 m high; its light is 36 m above the sea and seen for 17 nautical miles (Wikipedia)',
                          "the taper, the gallery, the lantern and the windows. The keeper's house beside it is not drawn", WIKI + 'Paphos_Lighthouse'),
    'agia-kyriaki': ("Saint Paul's Pillar and Agia Kyriaki", 'Στήλη Αποστόλου Παύλου και Αγία Κυριακή Χρυσοπολίτισσα', 'Aziz Pavlus Sütunu ve Agia Kyriaki Kilisesi',
                     "Church of Agia Kyriaki Chrysopolitissa in the ruins of a much larger early basilica, and the marble stump known as Saint Paul's Pillar", 16, 'Church 30 by 15 m; the pillar stands 58 m north-west of its middle (OpenStreetMap)',
                     'all heights, roofs and windows, the dome and the bell tower; the pillar is drawn 1.85 m high. The columns of the old basilica are not drawn', WIKI + 'Panagia_Chrysopolitissa'),
    # task L0: built by kinds.py. Each is a kind of building dressed for this one: what was counted on photos stands under `guessed`
    'haydarpasa-mosque': ('Haydar Pasha Mosque (Saint Catherine)', 'Ναός Αγίας Αικατερίνης (Τέμενος Χαϊδάρ Πασά)', 'Haydarpaşa Camii', 'Gothic church of Saint Catherine from the 14th century, a mosque from 1570, an art gallery today', 28, '21 by 13 m (OpenStreetMap)',
                          'all heights (walls 13.6 m, minaret 27.5 m); three windows a side between buttresses, the doors in the west and the south, an apse of five sides, the room beside it, and the minaret at the south-west corner, as seen on photos', WIKI + 'Haydar_Pasha_Mosque'),
    'iplik-pazari-mosque': ('İplik Pazarı Mosque', 'Τέμενος Ιπλίκ Παζαρί', 'İplik Pazarı Camii', 'Mosque of the 19th century, rebuilt in the British time. Its older minaret is one of very few in Cyprus with a cap of stone', 20, '16 by 10 m (OpenStreetMap)',
                            'all heights (hall 6.2 m, minaret 19.5 m), the tiled roof and the windows; the porch of three arches in the north-west and the minaret beside it, as seen on photos', WIKI + '%C4%B0plik_Pazar%C4%B1_Mosque'),
    'kumarcilar-han': ("Gamblers' Inn", 'Χάνι των Κουμαρτζήδων', 'Kumarcılar Hanı', 'Inn of two floors round a yard, thought to date from the end of the 17th century and much smaller than the Great Inn nearby', 10, '35 by 26 m, yard 23 by 16 m (OpenStreetMap)',
                       'all heights; how many rooms there are, their vaults and chimneys; the arches of the yard and the wooden gallery above them, as seen on photos. The gate is where OpenStreetMap marks an entrance, in the south', WIKI + 'Kumarcilar_Han'),
    'one-limassol': ('ONE Limassol', 'ONE Λεμεσός', 'ONE Limasol', 'Residential tower in Limassol, built from 2017 to 2021', 170, 'Height 170 m. 37 floors above ground (Council on Tall Buildings and Urban Habitat); Wikipedia and OpenStreetMap count 38. Outline 25 by 21 m (OpenStreetMap)',
                     'the oval plan and how the tower swells and narrows, as seen on photos (OpenStreetMap draws a box); the height of a floor, the balconies, the slanted top, and four floors for the lower building. Which windows are lit at night is made up', WIKI + 'One_Limassol'),
    # task L1: old Nicosia, the south side
    'paphos-gate': ('Paphos Gate', 'Πύλη Πάφου', 'Baf Kapısı', 'Gate in the Venetian walls of Nicosia, begun in 1567: a vaulted passage through the rampart, closed to traffic since 1879', 9, 'Outline 17 by 7 m (OpenStreetMap)',
                    'all heights (8 m to the roof), the width of the arch, the two walls on the town side and the lean of the wall towards the moat, as seen on photos. What stands on its roof is not drawn; the long house above it is the map\'s own building', WIKI + 'Paphos_Gate'),
    'agios-ioannis-theologos': ('Cathedral of Saint John the Theologian', 'Καθεδρικός Ναός Αγίου Ιωάννη του Θεολόγου', 'Aziz Yuhanna Katedrali', 'Church of one aisle rebuilt from 1662 on the site of a Benedictine abbey; the Archbishops of Cyprus are enthroned here', 18, 'Outline 27 by 10 m (OpenStreetMap)',
                                'all heights (walls 7.6 m, tower about 18 m); six buttresses and five windows a side, the porch of three arches in the west and the bell tower with two open storeys at the south-east corner, as counted on photos. The room over the porch is left out', WIKI + 'St._John%27s_Cathedral,_Nicosia'),
    'hadjigeorgakis-mansion': ('House of Hadjigeorgakis Kornesios', 'Αρχοντικό Χατζηγεωργάκη Κορνέσιου', 'Hacıyorgakis Kornesios Konağı', 'Mansion of 1793, the house of the dragoman Hadjigeorgakis Kornesios; the Ethnological Museum today', 10, 'Outline 31 by 26 m, two floors (OpenStreetMap)',
                               'all heights (8.2 m to the eaves); the number of windows, the place of the door and of the closed balcony over it, and the arches towards the garden, as seen on photos. One roof of tiles is drawn over the whole house. The bath in the garden is not drawn: its place is not in OpenStreetMap', WIKI + 'Hadjigeorgakis_Kornesios_Mansion'),
    'apostle-barnabas-cathedral': ('Cathedral of Apostle Barnabas', 'Καθεδρικός Ναός Αποστόλου Βαρνάβα', 'Aziz Barnabas Katedrali', 'Cathedral of the Church of Cyprus beside the Archbishop\'s Palace, consecrated on 11 June 2021: a domed cross with four bell towers', 23,
                                   'Dome 14 m across and 22.3 m high, bell towers 18 m (Petit Futé). Outline 32 by 35 m (OpenStreetMap)', 'the height of the walls (11.3 m) and of the roofs; the windows, 16 in the drum; the porch of five arches in the west, as seen on one photo. The apse is not drawn',
                                   'https://www.nicosia.org.cy/el-GR/discover/religion/15888/'),
    'axiothea-mansion': ('Axiothea Mansion', 'Αρχοντικό Αξιοθέας', 'Aksiotea Konağı', 'Mansion of the 18th century in the shape of the Greek letter Π, the cultural centre of the University of Cyprus', 9, 'Outline 21 by 38 m, two floors (OpenStreetMap; Municipality of Nicosia)',
                         'all heights (7.4 m to the eaves), every window and door, the open balcony over the door and the arches of the yard: no photo of the yard was found, so they are those of this kind of house. One roof of tiles is drawn over the whole house', 'https://www.nicosia.org.cy/en-GB/discover/sights/archontiko-axiothea/'),
    'trypiotis-church': ('Archangel Michael Trypiotis', 'Ναός Αρχαγγέλου Μιχαήλ Τρυπιώτη', 'Başmelek Mikail Tripiotis Kilisesi', 'Church of three aisles with a dome, built in 1695', 21, 'Outline 21 by 17 m (OpenStreetMap)',
                         'all heights (walls 8.6 m, tower about 21 m); the dome on its low drum, the porch of four arches along the south side, the three open storeys of the bell tower and its place on the south side, as seen on photos and on the satellite picture. One apse is drawn, there are three', WIKI + 'Archangel_Michael_Trypiotis_Church'),
    'kasteliotissa': ('Kasteliotissa Hall', 'Καστελιώτισσα', 'Kastelyotissa', 'Medieval hall in the area of the second royal palace of the Lusignans, a place for exhibitions and concerts since 1996', 5, 'Height 4 m, one floor; outline 27 by 13 m (OpenStreetMap)',
                      'the buttresses, the openings and the low roof, from one photo and the satellite picture. The gate with steps at its end is not drawn', 'https://www.nicosia.org.cy/en-GB/discover/sights/22249/'),
    'chrysaliniotissa': ('Panagia Chrysaliniotissa', 'Παναγία η Χρυσαλινιώτισσα', 'Panayia Hrisaliniotissa Kilisesi', 'Parish church built at several periods, with two domes and arcades of pointed arches', 11, 'Outline 21 by 23 m (OpenStreetMap)',
                         'all heights (walls 6.4 m); two domes ten metres apart as on the satellite picture; four and three arches for the porch and the pier with one bell, as seen on photos; one round apse is assumed', WIKI + 'Chrysaliniotissa'),
    'agios-kassianos': ('Agios Kassianos', 'Άγιος Κασσιανός', 'Aziz Kasyanos Kilisesi', 'Church of two aisles built in 1854, the only one in Cyprus dedicated to Saint Kassianos', 12, 'Outline 32 by 16 m (OpenStreetMap)',
                        'all heights (walls 6.8 m); four bays with a small gable each, the apse, the porch and the lower wing in the west, as seen on photos. The place of the belfry, at the north-west corner, is not sure', 'https://www.nicosia.org.cy/en-GB/discover/religion/49842/'),
    'agios-antonios-nicosia': ('Agios Antonios', 'Άγιος Αντώνιος', 'Aziz Antonios Kilisesi', 'Church of one aisle with a tall bell tower of dressed stone', 21, 'Outline 31 by 9 m (OpenStreetMap)',
                               'all heights (walls 8 m, tower about 21 m); six buttresses and five windows a side, the round roof, and the tower at the north-west corner with two open storeys and a lantern, as counted on photos', WIKI + 'Ayios_Antonios,_Nicosia'),
    'omeriye-mosque': ('Ömeriye Mosque', 'Τέμενος Ομεριέ', 'Ömeriye Camii', 'Mosque on the site of the Augustinian church of Saint Mary of the 14th century, with a minaret of two balconies', 31, 'Hall 53 by 18 m with its buttresses; six outlines (OpenStreetMap)',
                       'all heights (walls 10.4 m, minaret 31 m), the windows and buttresses, the roof; the minaret, the stair turret and the low annexes stand where OpenStreetMap maps them', WIKI + '%C3%96meriye_Mosque'),
    'tahtakale-mosque': ('Taht-el-Kale Mosque', 'Τέμενος Ταχτ-ελ-Καλέ', 'Tahtakale Camii', 'Small mosque of 1826 with a porch of three arches; its minaret was rebuilt in 1948', 15, 'Outline 19 by 12 m (OpenStreetMap). Three round arches in front and two at the sides (Wikipedia)',
                         'all heights (hall 5.8 m, minaret 14.5 m), the windows, and that the porch looks north with the minaret at its eastern end, as read from a photo and the satellite picture', WIKI + 'Taht-el-kale,_Nicosia'),
    'bayraktar-mosque': ('Bayraktar Mosque', 'Τέμενος Μπαϊρακτάρ', 'Bayraktar Camii', 'Mosque on the Constanza bastion of the city walls, beside the tomb of the standard-bearer who fell there in 1570', 26, 'Outline 18 by 14 m (OpenStreetMap). A porch of three arches, the minaret beside the tomb (Wikipedia)',
                         'all heights (hall 6 m, minaret 19 m), the windows, the size of the domed tomb, and that porch, tomb and minaret are on the west-north-west side, as read from photos and the satellite picture. It stands on the bastion: the model is lifted 7 m, to the top of the wall as the map draws it', WIKI + 'Bayraktar_Mosque'),
    'araplar-mosque': ('Araplar Mosque', 'Τέμενος Αραπλάρ', 'Araplar Camii', 'Small domed church of the first half of the 16th century, Timios Stavros tou Missirikou, that became a mosque under Ottoman rule', 12, 'Outline 9 by 9 m (OpenStreetMap)',
                       'all heights (walls 5.6 m, minaret 12 m), the dome and its drum, the windows; the corner where the minaret stands is not sure. The dome is drawn wider than it is', 'https://www.visitcyprus.com/wp-content/uploads/files/cultural_routes/Cyprus_island_of_saints_EN.pdf'),
    'omeriye-hamam': ('Ömeriye Hamam', 'Χαμάμ Ομεριέ', 'Ömeriye Hamamı', 'Ottoman bath of the 1570s beside the Ömeriye Mosque, restored from 2002 to 2004 and still a bath', 11, 'Outline 40 by 18 m (OpenStreetMap)',
                      'all heights (walls 5.2 m); one large dome and two small ones where the satellite picture shows them, the door in the south. More small domes and the yard walls are left out', WIKI + '%C3%96meriye_Hamam'),
    'agios-savvas': ('Agios Savvas', 'Άγιος Σάββας', 'Aziz Savvas Kilisesi', 'Church built in 1851, probably on the site of an earlier one that belonged to the Patriarchate of Jerusalem', 16, 'Outline 26 by 13 m (OpenStreetMap)',
                     'all heights (walls 7.4 m); the arcade of five arches along the south side and the belfry at the south-east corner, as seen on photos. It is drawn with one aisle and one roof; the small gables across the roof are left out', 'https://publications.gov.cy/assets/user/publications/2026/2026_141/HTML/26/'),
    # task L2
    'kyrenia-gate': ('Kyrenia Gate', 'Πύλη Κερύνειας', 'Girne Kapısı', 'Gate of the Venetian city walls of 1567. The room with the dome on top was added in 1821', 11, 'Outline 10 by 8 m (OpenStreetMap)',
                     'all heights (passage 4.3 m, shoulders about 6 m, room 9.6 m, dome 11 m); one arch on each face, the sloping shoulders, the room with one window a side and the low dome, as seen on photos', WIKI + 'Kyrenia_Gate'),
    'arabahmet-mosque': ('Arabahmet Mosque', 'Τέμενος Αράπ Αχμέτ', 'Arabahmet Camii', 'Mosque of the late 16th century, rebuilt in 1845: one large dome, four small ones at the corners and three over the porch', 25, 'Outline 20 by 17 m (OpenStreetMap). The large dome is about 6 m across inside (Wikipedia)',
                         'all heights (hall 7.6 m, minaret 25 m), the windows, the width of the domes; the porch of three arches in the north and the minaret at the north-west corner, as seen on photos and on the satellite picture', WIKI + 'Arab_Ahmet_Mosque'),
    'turunclu-mosque': ('Turunçlu Mosque', 'Τέμενος Τουρουντσλού', 'Turunçlu Fethiye Camii', 'Mosque of 1825 with a porch of pointed arches along two sides', 22, 'Outline 17 by 10 m (OpenStreetMap). Six arches in the north and four in the west, the minaret in the north-east with one balcony (Wikipedia)',
                        'all heights (hall 6.4 m, minaret 22 m), the windows, the depth of the porches (3.3 m) and that they stand outside the outline, as read from a photo and the satellite picture', WIKI + 'Turun%C3%A7lu_Mosque'),
    'laleli-mosque': ('Laleli Mosque', 'Τέμενος Λαλελί', 'Laleli Camii', 'Medieval chapel that became a small mosque and was enlarged in 1827. Its minaret was replaced in 1978-79', 17, 'Outline 16 by 12 m (OpenStreetMap). A porch of three pointed arches in the north, the apse in the east, the minaret in the north-east (Wikipedia)',
                      'all heights (hall 5 m, minaret 17 m), the windows, the roof. The small house that touches it in the north-east (way/1596738316) is not drawn: nothing was found that makes it a part of the mosque', WIKI + 'Laleli_Mosque,_Nicosia'),
    'sarayonu-mosque': ('Sarayönü Mosque', 'Τέμενος Σεραγιού', 'Sarayönü Camii', 'Mosque in Moorish style, built from 1901 to 1903 after an earthquake had destroyed the older one. Its minaret is that of the older mosque', 21, 'Outline 17 by 15 m (OpenStreetMap, way/400056651). A front of five parts with horseshoe arches; the minaret of stone stands by itself (Wikipedia)',
                        'all heights (hall 8.4 m, minaret 21 m); that the front looks north-north-west, as read from the satellite picture; the place of the minaret beside it, and its cap, which was not seen. The arches are drawn pointed, not as horseshoes', WIKI + 'Saray%C3%B6n%C3%BC_Mosque'),
    'akkavuk-mosque': ('Akkavuk Mosque', 'Τέμενος Ακκαβούκ', 'Akkavuk Mescidi', 'Small mosque of cut stone without a minaret, rebuilt in the first years of the 20th century', 8, 'Outline 14 by 11 m (OpenStreetMap). Three pointed arches in the front (Wikipedia)',
                       'all heights (walls 5.6 m), the windows and the roof of tiles, which the satellite picture shows. No photo was found: that the arches look north follows from the text, which puts the entrance opposite the south wall. The glass in the arches is not drawn', WIKI + 'Akkavuk_Mosque'),
    'yeni-cami': ('Yeni Cami (New Mosque)', 'Γενί Τζαμί', 'Yeni Cami (Kuruçeşme Yeni Cami)', 'Mosque of 1898-99 beside the ruin of the older one; its minaret was built again in 1979', 25, 'Outline 20 by 16 m (OpenStreetMap). The minaret is a point of its own there (node/12493112697)',
                  'all heights (hall 6.4 m, minaret 25 m), the windows; a porch of six round arches on the north side is drawn, where its Turkish page describes a porch round two sides. The fountain and the tombs in the yard are not drawn', 'https://tr.wikipedia.org/wiki/Yeni_Cami_(Lefko%C5%9Fa)'),
    'old-yeni-cami': ('Ruin of the old Yeni Cami', 'Ερείπιο του παλιού Γενί Τζαμί', 'Eski Yeni Cami kalıntısı', 'What is left of a Gothic church of the 14th century that became a mosque in 1570 and was pulled down in 1740-41: a corner and the stair tower that was its minaret', 13, 'Outline 10 by 9 m (OpenStreetMap)',
                      'everything but the outline: the height of the tower (12.6 m) and of the broken walls, from one photo; that the tower stands in the south-west of the outline, from the satellite picture and from the text, which says that the minaret and the south-west corner were left', 'https://www.lefkosabelediyesi.org/tarihi-ve-turistik-yerler/14'),
    'dukkanlar-onu-mosque': ('Dükkânlar Önü Mosque', 'Τέμενος Ντουκιανλάρ Ονού', 'Dükkânlar Önü Camii', 'Mosque that fell down in 1962 and was built again from 2017 on', 18, 'Outline 15 by 12 m (OpenStreetMap), with the round foot of the minaret at its western corner',
                             'all heights (hall 6.3 m, minaret 17.5 m); the front with one wide arch towards the north-west, the fountain before it, the windows and the roof, from one photo of 2024 and the satellite picture', 'https://tr.wikipedia.org/wiki/D%C3%BCkk%C3%A2nlar_%C3%96n%C3%BC_Camii'),
    'mevlevi-tekke': ('Mevlevi Tekke', 'Τεκκές των Μεβλεβήδων', 'Mevlevi Tekkesi Müzesi', 'Lodge of the whirling dervishes beside the Kyrenia Gate, a museum today: the hall for the ritual and a row of domes over the tombs', 8, 'The plot is 55 by 18 m (OpenStreetMap); the outline is the plot, not the buildings',
                      'everything inside the plot: where the hall and the range of tombs stand and how large they are, from the satellite picture; all heights (tombs 4.4 m, hall 5.4 m to the eaves); six domes, as counted from above; windows, gate and yard walls. The low rooms east of the hall are not drawn', WIKI + 'Mevlevi_Tekke_Museum'),
    'aziziye-tekke': ('Aziziye Tekke', 'Τεκκές Αζιζιέ', 'Aziziye Tekkesi', 'Small lodge in the south-east corner of the municipal market: a prayer room and the domed tomb of Aziz Efendi', 7, 'Not measured: OpenStreetMap has only a point for it (node/12625670965), inside the block of the market. About 10 by 9 m, estimated from above',
                      'everything: the size of the prayer room (about 4.6 by 9 m) and of the tomb (about 5 m square), their place and the way they are turned, estimated from the satellite picture; all heights (room 5.2 m, tomb 4.5 m, dome 6.8 m); door and windows, from photos of the yard', 'https://tr.wikipedia.org/wiki/Aziziye_Tekkesi'),
    'agios-loukas': ('Agios Loukas', 'Άγιος Λουκάς', 'Ayluka (Aziz Luka) Kilisesi', 'Church of 1758, restored in 1985-86 and used by a folk arts association', 14, 'Outline 17 by 13 m (OpenStreetMap)',
                     'all heights (walls 6 m, belfry about 13.6 m); four low round gables along the walls, the door in the south and the belfry of two open storeys at the south-east corner, from one photo; the apse, which was not seen. It is drawn with one aisle; it has two', 'https://tr.wikipedia.org/wiki/Ayluka_Kilisesi'),
    'panagia-tyrou': ('Our Lady of Tyre (Armenian church)', 'Παναγία της Τύρου', 'Ermeni Kilisesi (Tire Meryem Ana)', 'Gothic church of 1308-10 in the yard of the Armenian monastery, with a belfry of 1860', 17, 'Outline 27 by 10 m (OpenStreetMap). A square nave, an apse of half an octagon, a porch in the north (Wikipedia)',
                      'all heights (walls 9.4 m, belfry about 17 m); the windows and buttresses; the roof of tiles, from the satellite picture; three arches for the north porch. The place of the belfry, drawn at the south-west corner of the nave, is not sure', WIKI + 'Notre_Dame_de_Tyre'),
    'bedesten': ('Bedesten', 'Μπεζεστένι', 'Bedesten', 'Two churches side by side, built between the 6th and the 16th century, a covered market from 1573 and a cultural centre today', 17, 'Outline 24 by 41 m, with the five buttresses of the north wall (OpenStreetMap)',
                 'all heights (north church 11.4 m, nave 10.4 m and 13 m with its roof, dome 16.8 m, south part 7.4 m); how the outline is shared between the two churches; the place and width of the dome, from the satellite picture; doors, windows and the three arches in the south, from photos. The carving of the north front is not drawn', WIKI + 'Bedesten,_Nicosia'),
    # task L3
    'buyuk-hamam': ('Great Hamam', 'Μπουγιούκ Χαμάμ', 'Büyük Hamam', 'Ottoman bath of the first years after 1571, built into a medieval building whose door now lies below the street', 8.5, 'Outline 29 by 12 m (OpenStreetMap). The door lies about 2 m below the ground of today (Wikipedia)',
                    'all heights (hall 6.4 m to the eaves and 8.5 m to the ridge, bath rooms 4.8 m, dome 7.3 m); where the hall ends and the bath rooms begin, and the place and width of the dome, from the satellite picture; the door, the leaning roof over it and the two buttresses, from photos. The carving of the door is not drawn', WIKI + 'B%C3%BCy%C3%BCk_Hamam'),
    'eaved-house': ('Eaved House', 'Σπίτι με το Γείσο (Σατσακλί Εβ)', 'Saçaklı Ev', 'Mansion of two floors round a yard, an Ottoman upper floor on a medieval ground floor, named after the wide eaves over the hall that stands out into the street', 9.2, 'Outline 19 by 21 m, an L round a yard (OpenStreetMap)',
                    'all heights (walls 6.9 m, roof 8.2 m, chimney 9.2 m); how far the hall and the eaves stand out, the number of windows and struts, and the arches to the yard, from photos. The open wooden gallery to the yard is drawn as a closed wall with shutters', WIKI + 'Eaved_House'),
    'samanbahce-houses': ('Samanbahçe Houses', 'Σπίτια του Σαμάν Μπαχτσέ', 'Samanbahçe Evleri', 'Quarter of small houses alike in straight rows, built by Evkaf as housing for people of small means, with a fountain where its lanes cross', 4.8, 'The quarter is 167 by 109 m with its park (OpenStreetMap)',
                          'every row: its place, length and width are read from the satellite picture, to about a metre; all heights (walls 3.3 m, ridge 4.8 m, fountain 3.4 m); one house for every 8.6 m of a row; doors, shutters and the fountain, from photos. The rooms and sheds in the yards between the rows are not drawn', 'https://www.evkaf.org/kultur-varliklari/samanbahce-evleri/'),
    'law-courts': ('Law Courts', 'Δικαστικό Μέγαρο', 'Mahkemeler Binası', 'Courts of yellow stone on Sarayönü Square, built by the British from 1900 to 1904 where the Lusignan palace had stood', 10.7, 'Outline 35 by 24 m: the block at the square (OpenStreetMap)',
                   'all heights (walls 8.6 m, roof 10.7 m); the arches and the verandah of the south and east fronts, from photos; all other walls, which were not seen. The tower with the door stands on the neighbouring outline and is drawn there', WIKI + 'Law_Courts,_Nicosia'),
    'evkaf-building': ('Evkaf Building', 'Κτήριο του Εβκάφ', 'Kıbrıs Vakıflar İdaresi Binası', 'Seat of the Evkaf administration on Kyrenia Avenue, a late Ottoman court building that was rebuilt in 1928', 10.7, 'Outline 30 by 20 m (OpenStreetMap)',
                       'all heights (walls 8.4 m, roof 10.7 m); two floors, as its photo shows (OpenStreetMap says three); the door and the windows of the front, from one photo; all other walls', 'https://tr.wikipedia.org/wiki/K%C4%B1br%C4%B1s_Vak%C4%B1flar_%C4%B0daresi_Binas%C4%B1'),
    'land-registry': ('Land Registry', 'Κτηματολόγιο', 'Lefkoşa Kaza Tapu Dairesi', 'District land registry office beside the courts', 10.0, 'Outline 20 by 16 m (OpenStreetMap)',
                      'everything but the outline and the tiled roof, which the satellite picture shows: no photo was found. Two floors, the door and the windows are assumed; all heights (walls 7.8 m, roof 10 m)', 'https://tapu.gov.ct.tr/%C4%B0LET%C4%B0%C5%9E%C4%B0M'),
    'ombudsman-office': ("Ombudsman's Office", 'Γραφείο Ombudsman', 'Yüksek Yönetim Denetçisi (Ombudsman) Dairesi', 'Office of the ombudsman, in a house on Celaliye Street near Kyrenia Gate', 11.4, 'Outline 19 by 11 m, three floors (OpenStreetMap)',
                         'everything but the outline, the three floors and the tiled roof, which the satellite picture shows: no photo was found. The door, the windows and all heights (walls 9.9 m, roof 11.4 m) are assumed', 'https://ombudsman.gov.ct.tr/'),
    'walled-city-museum': ('Walled City Museum', 'Μουσείο της Εντός των Τειχών Πόλης', 'Surlariçi Şehir Müzesi', 'Museum beside Kyrenia Gate, opened in 2020 in the former building of a bank', 16.7, 'Outline 22 by 10 m (OpenStreetMap)',
                           'the five floors and the height of 16 m: no source that names them could be found again, and its photos show the door, not the whole front; the windows, of which only those beside the door were seen; the door, its canopy and three of the nine bronze figures, from photos. A lower part with a tiled roof at its south end, which the satellite picture seems to show, is not drawn', 'https://pio.mfa.gov.ct.tr/en/walled-city-museum-to-be-opened/'),
    'lusignan-house': ('Lusignan House', 'Σπίτι των Λουζινιανών', 'Lüzinyan Evi', 'Mansion of the 15th century with a Gothic doorway, to which a wooden bay was added in Ottoman times', 9.5, 'Outline 23 by 12 m (OpenStreetMap). Two floors (Wikipedia)',
                       'all heights (walls 7.2 m, roof 8.5 m, chimney 9.5 m); the street front, which was not seen on a photo: the place of the door and of the wooden bay, and the windows; the arches to the yard are drawn by its length, the glazed wooden gallery above them as a plastered wall with shutters', WIKI + 'Lusignan_House'),
    'post-office-sarayonu': ('Post Office on Sarayönü', 'Ταχυδρομείο', 'Lefkoşa Merkez Postanesi', 'Post office built by the British administration in 1925, restored and opened again in 2003', 14.5, 'Outline 25 by 24 m (OpenStreetMap)',
                             'all heights (walls 12.3 m for three floors, roof 14.5 m); the front with its three arches, balcony and four columns, from two photos; all other walls', 'https://posta.gov.ct.tr/KURUMSAL/Tarih%C3%A7e'),
    'misirlizade-han': ('Mısırlızade Inn', 'Χάνι Μισιρλιζαντέ', 'Mısırlızade Hanı', 'Inn of the 19th century with 17 rooms round a yard, run down today', 9.2, 'Outline 26 by 13 m: the wing along the street (OpenStreetMap)',
                        'all heights (walls 6.9 m, roof 8.2 m, chimney 9.2 m); doors, windows and the wooden bay, from small photos in its source; the arches to the yard, by its length. The yard and what stands round it are not drawn', 'https://journal.iccaua.com/jiccaua/article/download/760/701/1562'),
    'hukuk-dairesi': ('Law Office (Attorney General)', 'Νομική Υπηρεσία', 'Hukuk Dairesi (Başsavcılık)', 'Four wings of two floors round a yard, beside the Law Courts; the tower with the door of the courts stands in the middle of its south front', 17.4, 'Outline 57 by 51 m, yard 33 by 27 m; the tower stands 3.7 m out and is 5.7 m wide (OpenStreetMap)',
                      'all heights (walls 8.6 m, roof 10.5 m, tower 13.2 m, flagpoles 17.4 m); the arcade and the verandah of the south front and the tower, from photos; the walls to the yard and the north, east and west fronts, which were not seen', 'https://tr.wikipedia.org/wiki/Mahkemeler_Binas%C4%B1'),
    'bandabulya': ('Municipal Market (Bandabulya)', 'Δημοτική Αγορά (Παντοπούλειο)', 'Belediye Pazarı (Bandabulya)', 'Covered market of the 1930s at the end of the Arasta: long halls under tiles, and a stepped stone gate with the year 1939', 9.3, 'Outline 112 by 111 m (OpenStreetMap). It covers 4,500 square metres (Wikipedia)',
                   'all heights (walls 4.8 m, middle hall 9.3 m, gate 8.6 m); how the roofs lie, read from the satellite picture to about two metres, and simpler than they are; that the middle hall is higher and has windows above the roofs beside it; the north gate, from photos; the two other gates, which OpenStreetMap marks and no photo showed; which of the three entrances is the gate of 1939 is assumed. The outer walls were not seen and are drawn blank', 'https://tr.wikipedia.org/wiki/Bandabuliya_(Lefko%C5%9Fa)'),
    'dervis-pasa-mansion': ('Dervish Pasha Mansion', 'Αρχοντικό Ντερβίς Πασά', 'Derviş Paşa Konağı', 'Ottoman mansion of two floors with a large inner yard, an ethnographic museum since 1988', 9.3, 'Outline 14 by 9 m (OpenStreetMap). Two floors, the lower of stone and the upper of adobe (Wikipedia)',
                            'all heights (walls 7 m, roof 8.3 m, chimney 9.3 m); how far the upper floor stands out, its windows and the door, from photos; the arches to the yard, by its length. The wings round the yard are not in this outline and are not drawn', WIKI + 'Dervish_Pasha_Mansion'),
    'sultan-mahmud-library': ('Sultan Mahmud Library', 'Βιβλιοθήκη Σουλτάνου Μαχμούτ', 'Sultan II. Mahmut Kütüphanesi', 'Small domed library of 1829 east of Selimiye Mosque', 9.6, 'Outline 12 by 8 m (OpenStreetMap)',
                              'all heights (walls 6.3 m, dome 9.6 m, porch 4.1 m); that the porch is at the east end, from the satellite picture; its arches and its two small domes, which were not seen on a photo; the windows, from two photos', 'https://evkaf.org/en/sultan-ii-mahmut-library/'),
    'lapidary-museum': ('Lapidary Museum', 'Μουσείο Λίθινων Μνημείων', 'Taş Eserler Müzesi', 'Stone house of the 15th century, two floors, a museum of medieval stonework since 2003', 8.3, 'Outline 11 by 6 m (OpenStreetMap)',
                        'all heights (walls 7 m, roof 8.3 m, yard wall 3.2 m); the size of the yard behind it, from the satellite picture; door, windows and the great window in the yard, from photos', 'https://tr.wikipedia.org/wiki/Ta%C5%9F_Eserler_M%C3%BCzesi'),
}
VIEWS = {  # where Blender's two pictures are taken from, if south-west and north-east do not show the front: east, north, and how near (1 is the usual distance)
    'famagusta-gate': ((-.95, .45, 1.3), (.9, -.35, 1.1)), 'kamares': ((.45, -.6, .32), (-.6, .25, .5)), 'agia-kyriaki': ((-.75, -.8, .3), (.8, .7, .3)), 'archbishops-palace': ((.9, -.5), (-.6, .8)), 'agia-napa-cathedral': ((-.9, -.3), (.6, .8)), 'faneromeni': ((-.8, -.6), (.9, .2)),
    'larnaca-castle': ((.6, -.9), (-.5, .9)),
    'haydarpasa-mosque': ((-.55, -.9), (.9, .45)), 'iplik-pazari-mosque': ((-.75, .75), (.8, -.6)), 'kumarcilar-han': ((.25, -.95), (-.7, .75)), 'one-limassol': ((-.7, -.75), (.8, .55, .45)),
    'paphos-gate': ((-.9, .1, 1.4), (.95, -.25, 1.4)), 'hadjigeorgakis-mansion': ((-.35, .95), (.3, -.95)), 'agios-ioannis-theologos': ((-.8, -.6), (.75, -.65)), 'apostle-barnabas-cathedral': ((-.95, -.3), (.6, .8)), 'axiothea-mansion': ((-.95, -.3), (.9, .35)), 'trypiotis-church': ((-.45, -.9), (.9, .3)),
    'chrysaliniotissa': ((-.75, -.75), (.8, .6)), 'agios-kassianos': ((-.6, -.85), (.75, .7)), 'agios-antonios-nicosia': ((-.7, .75), (.8, -.6)),
    'omeriye-mosque': ((-.5, .9), (.7, -.75)), 'tahtakale-mosque': ((.5, .9), (-.75, -.7)), 'bayraktar-mosque': ((-.9, .45), (.85, -.5)), 'araplar-mosque': ((-.7, .75), (.8, -.6)), 'omeriye-hamam': ((-.4, -.9), (.6, .8)), 'agios-savvas': ((.3, -.95), (-.6, .8)),
    'kyrenia-gate': ((-.6, -.85, 1.6), (.7, .75, 1.6)), 'arabahmet-mosque': ((-.6, .85), (.8, -.6)), 'turunclu-mosque': ((-.7, .75), (.8, .6)), 'laleli-mosque': ((-.6, .85), (.8, -.6)), 'sarayonu-mosque': ((-.75, .7), (.6, -.8)),
    'akkavuk-mosque': ((-.6, .85), (.8, -.6)), 'yeni-cami': ((-.6, .85), (.8, -.6)), 'old-yeni-cami': ((-.7, -.75, 1.5), (.8, .6, 1.5)), 'dukkanlar-onu-mosque': ((-.75, .7), (.2, -.98)),
    'mevlevi-tekke': ((-.9, -.4), (.8, .6)), 'panagia-tyrou': ((-.5, .9), (.7, -.75)), 'bedesten': ((-.3, .95), (.6, -.8)),
    'buyuk-hamam': ((.6, .85), (-.7, -.75)), 'eaved-house': ((.85, .6), (-.8, .5)), 'lapidary-museum': ((-.5, -.9), (.6, .85)),
    'samanbahce-houses': ((-.5, -.9, .55), (.7, .75, .55)), 'law-courts': ((.5, -.9), (-.7, .75)), 'evkaf-building': ((.9, -.4), (-.8, .6)), 'land-registry': ((.3, -.95), (-.6, .8)),
    'ombudsman-office': ((.4, .9), (-.6, -.8)), 'walled-city-museum': ((.9, -.4), (-.8, .6)), 'lusignan-house': ((-.9, -.4), (.85, .5)), 'post-office-sarayonu': ((.3, .95), (-.7, -.7)),
    'misirlizade-han': ((.9, -.45), (-.85, .5)), 'hukuk-dairesi': ((.25, -.95), (-.7, .7)), 'dervis-pasa-mansion': ((.3, -.95), (-.5, .9)), 'sultan-mahmud-library': ((.8, -.6), (-.7, .7)), 'bandabulya': ((.15, 1.0), (-.6, -.8)),
}
HIDE = {'gsp-stadium': [[(-150, -64), (-150, 24), (-60, 24), (-52, -64)]], 'omeriye-mosque': OSM['omeriye-mosque']['o'][1:],
        'sarayonu-mosque': [[(x + (OSM['sarayonu-yard']['at'][0] - OSM['sarayonu-mosque']['at'][0]) * 111319.49 * math.cos(math.radians(35.1776)), y + (OSM['sarayonu-yard']['at'][1] - OSM['sarayonu-mosque']['at'][1]) * 111319.49) for x, y in OSM['sarayonu-yard']['o'][0]]]}   # the yard before its porch, which OpenStreetMap maps as the mosque (way/399320051) and the map draws as a house               # more buildings that a model stands for, besides its own outline
GROUND = {'aziziye-tekke': [tuple(round(c, 1) for c in AZIZIYE(u, v)[:2]) for u, v in ((-6.4, -3.2), (4.2, -3.2), (4.2, 6.6), (-6.4, 6.6))],
          'samanbahce-houses': saman_ground(),
          # the outline of the market in OpenStreetMap takes in the small domed house in the south: that is Aziziye Tekke, which stands as a model of its own
          'bandabulya': [p for p in OSM['bandabulya']['o'][0] if p not in ((6.8, -21.3), (9.0, -29.9), (1.0, -30.8), (-1.3, -21.4))]}   # the ground of a model that is a point in OpenStreetMap: our own estimate, a plain rectangle
WALLS = {  # the ring, how high it is drawn, how thick, the places where a street passes (metres from the anchor, half its width), and the texts
    'nicosia-walls': (7.0, 15, [(-664, -205, 11), (-655, -224, 5), (-528, 424, 22), (-459, -519, 24), (-197, 649, 7), (-181, 655, 7), (55, -696, 11), (188, 652, 9), (405, -569, 8), (526, 435, 7), (700, -12, 12), (418, -562, 5), (-430, -540, 3), (329, 618, 3), (692, 60, 3)],
                      ('City walls of Nicosia', 'Ενετικά τείχη Λευκωσίας', 'Lefkoşa Surları', 'Venetian walls with eleven bastions', 'Height 12 m from the bottom of the moat', 'the thickness. The ground of the map has no moat, so only the upper 7 m are drawn', WIKI + 'Venetian_walls_of_Nicosia')),
    'famagusta-walls': (10.0, 8, [(-154, -437, 9), (-155, 378, 5), (521, -232, 5)],
                        ('City walls of Famagusta', 'Ενετικά τείχη Αμμοχώστου', 'Mağusa Surları', 'Walls with fifteen bastions around the old town', '15 m high from the moat and 8 m thick', 'the walk on top. The ground of the map has no moat, so 10 m are drawn', WIKI + 'Fortifications_of_Famagusta')),
}


# ---------- task L4: what the lists above need to know about Limassol ----------
LANDMARKS.update({'cut-library': cut_library, 'trilogy-west': trilogy_west, 'trilogy-east': trilogy_east, 'limassol-del-mar': limassol_del_mar, 'the-icon': the_icon,
                  'the-oval': the_oval, 'olympic-residence': olympic_residence, 'city-of-dreams': city_of_dreams, 'ritz-carlton-residences': ritz_carlton,
                  'dream-tower': dream_tower, 'sky-tower-limassol': sky_tower, 'only-tower': only_tower, 'sunmar-residence': sunmar, 'arc-ship': arc_ship,
                  'neocleous-tower': neocleous, 'ararat-grand': ararat, 'portgate-tower': portgate, 'cedar-oasis-tower': cedar_oasis, 'westminster-residences': westminster, 'blu-marine-poseidon': blu_marine})
LIGHTS = 'Which windows are lit at night is made up'
INFO.update({
    'cut-library': ('Library of the Cyprus University of Technology', 'Βιβλιοθήκη ΤΕΠΑΚ «Βασίλης Μιχαηλίδης»', 'Kıbrıs Teknoloji Üniversitesi Kütüphanesi', 'The court house of Limassol of 1911, a library since 2009', 10, 'Outline 27 by 34 m (OpenStreetMap). Built in 1911 (the library\'s own page)',
                    'all heights; the roof; the number and place of the windows; the three arches of the door and the parapet over them, as seen on photos', 'https://library.cut.ac.cy/el/node/1780'),
    'trilogy-west': ('Trilogy, West Tower', 'Trilogy, Δυτικός Πύργος', 'Trilogy, Batı Kulesi', 'Tower with offices and flats on the seafront of Limassol, finished in 2024', 170, 'Height 170 m and 39 floors (Wikipedia; its structural engineer Thornton Tomasetti also gives 170 m). The Council on Vertical Urbanism gives 163 m and 40 floors, its architect 161 m. Outline 41 by 34 m (OpenStreetMap)',
                     'how the tower widens towards the top, the slant of the roof, the height of a floor, the balconies, and where the box of the two "Retreat" floors hangs out. ' + LIGHTS, WIKI + 'Trilogy_Limassol'),
    'trilogy-east': ('Trilogy, East Tower', 'Trilogy, Ανατολικός Πύργος', 'Trilogy, Doğu Kulesi', 'Tower of flats on the seafront of Limassol, finished in 2024', 160, 'Height 160 m (Wikipedia; its structural engineer Thornton Tomasetti gives the same). The Council on Vertical Urbanism gives 156 m. 37 floors (its architect and the Council); Wikipedia counts 35. Outline 41 by 37 m (OpenStreetMap)',
                     'how the tower widens towards the top, the slant of the roof, the height of a floor and the balconies. ' + LIGHTS, WIKI + 'Trilogy_Limassol'),
    'limassol-del-mar': ('Limassol Del Mar', 'Limassol Del Mar', 'Limassol Del Mar', 'Two curved blocks of flats over shops on the coast road of Limassol', 107, 'East tower 107 m and 27 floors, west wing 68 m and 18 floors (Wikipedia; Forbes Cyprus also gives 107 m and 27). Its builder counts 13 floors at the western end. Outlines from OpenStreetMap',
                         'the height of a floor, the waves of the balconies, where the west wing steps down, and the floors that step back at the top. ' + LIGHTS, 'https://www.benoy.com/projects/del-mar-residences'),
    'the-icon': ('The Icon', 'The Icon', 'The Icon', 'Tower of flats in Germasogeia, Limassol, finished in 2021', 125, '21 floors. 125 m by its developer Imperio, Forbes Cyprus, Wikidata and OpenStreetMap; Wikipedia\'s list of tall buildings gives 100 m. Outline 41 by 21 m (OpenStreetMap)',
                 'the height: 125 m is the developer\'s number, and with 21 floors it may be too much. How far the tower widens, the height of the foot and of the frame over the roof, the place of the pool floor. ' + LIGHTS, 'https://www.udsarchitects.com/project/the-icon'),
    'the-oval': ('The Oval', 'The Oval', 'The Oval', 'Office tower in Limassol, finished in 2017', 75, 'Height 75 m, 16 floors (Wikipedia and the Council on Vertical Urbanism). Outline 48 by 24 m (OpenStreetMap)',
                 'the curve of the egg, drawn by eye from photos; the height of a floor; which sides are glass and which are metal. ' + LIGHTS, WIKI + 'The_Oval_(Limassol)'),
    'olympic-residence': ('Olympic Residence', 'Olympic Residence', 'Olympic Residence', 'Two towers of flats on the seafront of Limassol, finished in 2012', 76, '20 floors each. 76 m in Wikipedia\'s list of tall buildings; Forbes Cyprus and SKYDB give 63 m, which is what 20 floors of flats come to. Outlines from OpenStreetMap',
                          'the roofs are drawn at 67 m, and the plant rooms and a mast reach the 76 m of Wikipedia. The height of the lower building, the balconies, the strips of wall and glass, and the floors that step back. ' + LIGHTS, 'https://index.cy/complex/olympic-residence-limassol/'),
    'city-of-dreams': ('City of Dreams Mediterranean', 'City of Dreams Mediterranean', 'City of Dreams Mediterranean', 'Casino resort with a hotel of 500 rooms in Zakaki, Limassol, opened in 2023', 75, 'Height 75 m (Wikipedia\'s list of tall buildings). 16 floors by its builder GEK Terna; Wikipedia\'s article counts 14. Outlines from OpenStreetMap',
                       'where and how far the floors step back, counted roughly on photos; the height of a floor; the balconies. The low buildings of the casino round the hotel are not part of the model. ' + LIGHTS, WIKI + 'City_of_Dreams_Mediterranean'),
    'ritz-carlton-residences': ('Ritz-Carlton Residences', 'Ritz-Carlton Residences', 'Ritz-Carlton Residences', 'Tower of flats in Mouttagiaka, Limassol, finished in 2023', 130, '33 floors (its developer Marfields). 130 m by the Cyprus Business News; Wikipedia\'s list gives 138 m and 34 floors, OpenStreetMap 128 m and 32. Outline 37 by 35 m (OpenStreetMap)',
                                'how much narrower the tower is than its outline in OpenStreetMap, the cut corners, the upright lines, the screen on the roof and the height of the lower building. ' + LIGHTS, 'https://www.marfields.com/projects/the-ritz-carlton-residences'),
    'dream-tower': ('Dream Tower', 'Dream Tower', 'Dream Tower', 'Tower of flats in Agios Tychonas, Limassol, finished in 2023', 119, 'Height 119 m, 27 floors (Wikipedia\'s list of tall buildings; its contractor A.R. Hourie gives 27 floors and 120 m). OpenStreetMap: 108 m. Outline 37 by 27 m (OpenStreetMap)',
                    'how much narrower the tower is than its outline in OpenStreetMap, the piers, the floors with gardens and the two floors that step back. ' + LIGHTS, 'https://bbf.com/projects/dream-tower'),
    'sky-tower-limassol': ('Sky Tower', 'Sky Tower', 'Sky Tower', 'Tower of flats in Germasogeia, Limassol, finished in 2021', 105, 'Height 105 m (Council on Vertical Urbanism, Forbes Cyprus, OpenStreetMap); Wikipedia\'s list gives 103 m and 24 floors, Forbes Cyprus 23 floors. Outline from OpenStreetMap',
                           'the height of a floor, the white ribs and how the roof rises to a point. ' + LIGHTS, 'https://www.skyscrapercenter.com/city/limassol'),
    'only-tower': ('Only Tower', 'Only Tower', 'Only Tower', 'Tower of flats in Germasogeia, Limassol, finished in 2020, also called i100', 102, 'Height 102 m (Wikipedia\'s list and Forbes Cyprus). 24 floors in Wikipedia, 23 in Forbes Cyprus, 21 in OpenStreetMap. Outline 47 by 17 m (OpenStreetMap)',
                   'which boxes stand out, how far and to which side: their pattern is made up, only its kind was seen on a photo. The height of the black lower building. ' + LIGHTS, 'https://dtagroup.com/projects/only-boutique-suites-residences/'),
    'sunmar-residence': ('Sunmar Residence', 'Sunmar Residence', 'Sunmar Residence', 'Tower of flats in Germasogeia, Limassol, begun as MARR Tower', 116, 'Height 116 m (Council on Vertical Urbanism). 25 floors (Forbes Cyprus, which gave 110 m for the plan of MARR Tower). Outline 30 by 24 m (OpenStreetMap)',
                         'how much narrower the tower is than its outline, the pattern of the balconies, the roof slab. Seen on the architect\'s pictures only, not on a photo of the finished tower. ' + LIGHTS, 'https://www.skyscrapercenter.com/building/sunmar-residence/49223'),
    'arc-ship': ('The Arc-Ship', 'The Arc-Ship', 'The Arc-Ship', 'Tower of flats in Mouttagiaka, Limassol, finished in 2018', 66.5, 'Height 66.5 m, 17 floors (Wikipedia\'s list of tall buildings); Forbes Cyprus gives 62 m and 18 floors. Outline 22 by 20 m (OpenStreetMap)',
                 'the curve of the balconies and of the fin on the roof, drawn by eye; the height of the lower building. ' + LIGHTS, 'https://in-cyprus.philenews.com/insider/business/limassols-28-skyscrapers-factsfigures/'),
    'neocleous-tower': ('Neocleous Tower', 'Neocleous Tower', 'Neocleous Tower', 'Office tower on Makarios Avenue in Limassol, finished in 2025', 120, 'Height 120 m (Wikipedia\'s list of tall buildings and DOM). 26 floors in Wikipedia, 23 in DOM. An older plan had 84 m and 22 floors (Forbes Cyprus). Outline of the plot, 57 by 21 m (OpenStreetMap)',
                        'the size and place of the tower inside the outline, which is the whole plot: 35 by 13 m, by eye from pictures. The slope of the roof, the grid of the long sides, the height of the lower building. ' + LIGHTS, 'https://dom.com.cy/en/live/digest/neocleous-tower-limassol-s-new-business-landmark/'),
    'ararat-grand': ('Ararat Grand Residences', 'Ararat Grand Residences', 'Ararat Grand Residences', 'Tower of flats on the coast road east of Limassol, finished in 2023', 94, 'Height 94 m, 24 floors (Wikipedia\'s list of tall buildings). Its builder Atlas Pantou counts 23 floors, OpenStreetMap 23 floors and 69 m. Outline 29 by 27 m (OpenStreetMap)',
                     'how much narrower the tower is than its outline, the piers, and where the top steps back. No second source was found for the height. ' + LIGHTS, 'https://www.atlaspantou.com/project/ararat-grand-residences'),
    'portgate-tower': ('Portgate Tower', 'Portgate Tower', 'Portgate Tower', 'Office tower near the port of Limassol, finished in 2022', 60, 'Height 60 m, 15 floors (Wikipedia\'s list of tall buildings); OpenStreetMap counts 16 floors. Outline 29 by 24 m (OpenStreetMap)',
                       'the round corners, how deep the balconies are and which way they look, the place of the white screen. No second source was found for the height. ' + LIGHTS, 'https://css-architects.com/big-see-architecture-award-portgate-tower/'),
    'cedar-oasis-tower': ('Cedar Oasis Tower', 'Cedar Oasis Tower', 'Cedar Oasis Tower', 'Tower with offices and flats on Makarios Avenue in Limassol, finished in 2019', 54, 'Height 54 m (Wikipedia\'s list of tall buildings and Forbes Cyprus); OpenStreetMap gives 70 m. 17 floors in OpenStreetMap, 16 in Wikipedia, 18 in Forbes Cyprus. Outlines from OpenStreetMap',
                          'the height may be more than 54 m: a photo shows 15 floors over a lower building of two. The swell of the balconies, the fin and the hoop on the roof. ' + LIGHTS, 'https://in-cyprus.philenews.com/insider/business/limassols-28-skyscrapers-factsfigures/'),
    'westminster-residences': ('Westminster Residences', 'Westminster Residences', 'Westminster Residences', 'Tower of flats in Germasogeia, Limassol, being built in 2026', 63.5, 'Height 63.5 m and 17 floors (OpenStreetMap). The plan of 2023 has 25 floors (Cyprus Business News). Outline 49 by 21 m (OpenStreetMap)',
                               'how high it stands today: no photo of the site from 2026 was found, so it is drawn as OpenStreetMap has it. The balconies, the dark double floor and the dark strip are from pictures of the plan. ' + LIGHTS, 'https://www.cbn.com.cy/article/112718/westminster-residences-the-new-40-million-residential-tower-in-limassol'),
    'blu-marine-poseidon': ('Limassol Blu Marine, Poseidon Tower', 'Limassol Blu Marine, Πύργος Poseidon', 'Limassol Blu Marine, Poseidon Kulesi', 'Tower of flats near the old port of Limassol, nearly finished in 2026', 132, 'Height 132 m, 33 floors (Wikipedia\'s list of tall buildings; DOM also counts 33 floors). Outline 40 by 23 m (OpenStreetMap)',
                            'the oval plan (OpenStreetMap draws a box), how the tower widens, the slant of the roof. No second source was found for the height. The second tower of the project is left out: it was not finished. ' + LIGHTS, 'https://dom.com.cy/live/digest/limassol-blu-marine-takes-shape/'),
})
VIEWS.update({'cut-library': ((.75, -.75), (-.7, .75)), 'trilogy-west': ((-.6, -.85, .8), (.8, .5, .8)), 'trilogy-east': ((-.6, -.85, .8), (.8, .5, .8)), 'limassol-del-mar': ((-.2, -1.0, .75), (.6, .85, .75)), 'the-icon': ((.2, -1.0, .8), (-.8, .6, .8)),
              'the-oval': ((.1, -1.0, .9), (-.6, .8, .9)), 'olympic-residence': ((.3, -.95, 1.0), (-.7, .7, 1.0)), 'city-of-dreams': ((.5, -.85, .8), (-.6, .8, .8))})
HIDE.update({'limassol-del-mar': [part('limassol-del-mar-2', 'limassol-del-mar'), part('limassol-del-mar-3', 'limassol-del-mar')],
             'city-of-dreams': [part(n, 'city-of-dreams') for n in ('city-of-dreams-2', 'city-of-dreams-3', 'city-of-dreams-4')],
             'olympic-residence': [part(n, 'olympic-residence') for n in ('olympic-residence-2', 'olympic-residence-3')], 'cedar-oasis-tower': [part('cedar-oasis-tower-2', 'cedar-oasis-tower')]})


# ---------- task L5: castles and abbeys of the north ----------
# A castle on a rock is several files (PIECES), each at a place of its own on the ground that the map has there, and its curtain walls are flat rings that follow the
# ground (CASTLE), as the town walls do. The outline of a castle in OpenStreetMap is its whole site. Where OpenStreetMap maps a wall or a room, its place is from there;
# everything else was placed by eye from above, and the card says so.
HILARION_WALLS = {'south': [(65.3, -76.8), (25.7, -87.5), (23.3, -93.1), (-9.3, -84.1)], 'west': [(-9.3, -84.1), (-21.1, -19.0), (-25.0, 6.4), (-37.1, 15.9), (-41.0, 25.2), (-39.2, 29.9)],      # way/204181167
                  'gate': [(89.6, -61.9), (84.4, -65.1), (65.3, -76.8)], 'east': [(107.1, 31.7), (110.1, 14.4), (114.4, -2.8), (110.1, -40.3), (106.5, -48.0), (91.4, -56.1), (89.6, -61.9)],      # ways/204181145 and 204181161
                  'upper': [(-39.2, 29.9), (-64.0, 29.9), (-79.7, 34.0), (-93.7, 27.1), (-109.8, 35.4)]}                                                                                         # way/204181158


# Saint Hilarion. Seen on two photos (the wall of the lower ward with its battlements, a half-round tower and the square gate tower of two floors; the "Queen's window" with two
# lights and a quatrefoil), from above, and read on the page of its source: a lower ward behind a long wall (OpenStreetMap has its line; a tower is drawn at each of nine corners,
# which is not a count); a middle ward in the north-east with the church (no dome is left; three tall arches are drawn, not counted), the hall under its new tiled roof and rooms of
# several floors beyond; the upper ward between the two peaks with the royal rooms, 25 by 6 m on two floors, their carved windows in the west wall (four are drawn, one was seen);
# a square tower alone on a crag. The satellite picture lies some 22 m north of OpenStreetMap on this rock (the hall shows it): places were taken from OpenStreetMap, not from it.
def saint_hilarion():                                # the middle ward: the file that carries the name
    hall = [(94.5, 31.4), (93.4, 23.5), (74.4, 26.1), (75.4, 33.9)]                                    # way/204181131: the hall with its new roof
    return ruins('saint-hilarion-castle', STAND['saint-hilarion-castle'], [
        (84.4, 28.7, -7.8, 19.2, 7.9, 6.4, {'roof': 'tiles', 'wall': 'stone', 'kind': 'round', 'holes': {'s': [(m, 3.4, 1.0, 1.9) for m in (.14, .38, .62, .86)] + [(m, 0, 1.3, 2.4) for m in (.26, .74)], 'n': [(m, 3.4, 1.0, 1.9) for m in (.2, .5, .8)]}}),
        (68.0, 33.8, -26, 9.4, 5.5, 5.4, {'roof': 'tiles', 'wall': 'stone', 'kind': 'round', 'holes': {'s': [(.3, 0, 2.2, 3.4), (.72, 0, 2.2, 3.4)], 'n': [(.5, 0, 2.2, 3.4)]}}),      # way/204181137: the passage beside the hall, under tiles like it
        (88.0, 12.5, -7.8, 12.0, 11.0, 9.0, {'broken': .4, 'thick': 1.0, 'kind': 'round', 'holes': {'s': [(.5, 0, 5.2, 6.6)], 'n': [(.5, 0, 5.2, 6.6)], 'w': [(.5, 0, 4.6, 6.2)]}}),      # the church of the tenth century, without its dome
        (70.5, 16.0, -7.8, 6.2, 6.2, 10.0, {'roof': 'terrace', 'teeth': True, 'holes': {'s': [(.5, 0, 2.0, 3.4)], 'n': [(.5, 0, 2.0, 3.4)], 'w': [(.5, 6.2, .8, 1.6, 'flat')]}}),            # the gate of the middle ward
        (103.0, 37.0, 80, 12.0, 6.4, 11.5, {'broken': .3, 'kind': 'flat', 'holes': {'s': [(m, z, .9, 1.5) for m in (.25, .75) for z in (2.0, 5.2, 8.2)], 'n': [(m, z, .9, 1.5) for m in (.3, .7) for z in (2.0, 5.2)]}}),      # rooms on four floors on the north-east edge
    ], towers=[(94.0, 12.5, 4.2, 6.2, {'start': -98, 'sweep': 180, 'teeth': False})])                                                                                                # the apse of the church


def saint_hilarion_gate():                           # the gate of the lower ward: a square tower of two floors over the gatehouse (way/204181132), and the wall of the barbican with its arch (way/204181148)
    o = PIECES['saint-hilarion-castle'][0][1]; s = ruins('saint-hilarion-castle-2', o, [
        (76.2, -65.7, 31.8, 10.8, 4.8, 5.6, {'roof': 'terrace', 'teeth': True, 'holes': {'s': [(.3, 0, 2.2, 3.4)], 'n': [(.3, 0, 2.2, 3.4)]}}),
        (79.2, -63.8, 31.8, 5.2, 5.0, 10.4, {'roof': 'terrace', 'teeth': True, 'kind': 'flat', 'holes': {'s': [(.5, 6.6, .9, 1.6)], 'e': [(.5, 6.6, .9, 1.6)]}})])
    p, q = (65.3 - o[0], -76.8 - o[1]), (74.5 - o[0], -91.3 - o[1]); n = math.dist(p, q)
    s.slab(p, q, [(0, -8), (n, -8), (n, 5.6), (0, 5.6)], 'old', 1.2, [opening(n * .56, 0, 2.6, 4.0)]); s.merlons([p, q], 5.6, 'old', 1.2, 1.0, .5, 1.1, closed=False, inside=.1)
    return s


def saint_hilarion_upper():                          # the upper ward: the royal rooms, 25 by 6 m on two floors (Wikipedia), with Gothic windows to the west (four are drawn), and the ruined kitchen north-east of them
    lights = [(m, 7.6, 1.9, 3.2) for m in (.14, .38, .62, .86)]                                      # the ground floor is 7 m high (Wikipedia), the windows are in the floor above it
    return ruins('saint-hilarion-castle-3', PIECES['saint-hilarion-castle'][1][1], [
        (-101.0, 76.0, 60, 25.0, 6.0, 12.4, {'broken': .06, 'holes': {'n': lights + [(m, 2.4, .5, 1.6, 'flat') for m in (.26, .5, .74)], 's': [(m, 0, 1.6, 2.9) for m in (.2, .5, .8)] + [(m, 7.6, 1.2, 2.2) for m in (.35, .65)], 'e': [(.5, 7.6, 1.9, 3.2)]}}),
        (-88.0, 82.0, 60, 9.0, 6.0, 4.4, {'broken': .5, 'holes': {'n': [(.5, 0, 1.4, 2.6)]}})])


def saint_hilarion_tower():                          # Prince John's tower, alone on its crag
    return ruins('saint-hilarion-castle-4', PIECES['saint-hilarion-castle'][2][1], [(-76.0, 38.0, 20, 6.6, 6.6, 12.0, {'broken': .2, 'kind': 'flat', 'holes': {'s': [(.5, 7.0, .9, 1.7)], 'e': [(.5, 3.2, .8, 1.5)], 'n': [(.5, 0, 1.3, 2.4, 'pointed')]}})], foot=-10.0)


# Buffavento. Seen from above and on photos, and read on the page of its source: a lower ward on the south slope (a building of two floors in the west, a room that kept its flat roof,
# two or three ruined rooms behind the gate) with the gate below it in a tower of two floors with a pointed arch; an upper ward along the crest (a row of ruined rooms some 50 m long,
# one room with a flat roof) and, at its east end, a short tower. No dome. The satellite picture lies some 6 m north of the outline of OpenStreetMap here (a mountain is shown
# from the side): every place read from it was moved 6 m south, to where the outline is.
def buffavento():                                    # the lower ward
    return ruins('buffavento-castle', STAND['buffavento-castle'], [
        (-36.0, -9.0, 20, 11.0, 10.0, 7.8, {'broken': .25, 'kind': 'flat', 'holes': {'s': [(.5, 0, 1.4, 2.6, 'pointed')] + [(m, 4.6, .8, 1.5) for m in (.25, .75)], 'e': [(.5, 4.6, .8, 1.5)], 'w': [(.5, 1.6, .8, 1.5)]}}),
        (-22.5, -8.5, -5, 9.0, 11.0, 5.6, {'roof': 'terrace', 'holes': {'s': [(.5, 0, 1.5, 2.7)], 'w': [(.5, 2.4, .8, 1.5, 'flat')]}}),
        (-16.5, -16.0, -5, 6.0, 8.0, 4.4, {'broken': .4, 'holes': {'s': [(.5, 0, 1.3, 2.4)]}}),
        (-1.0, -18.0, -10, 13.0, 9.0, 4.8, {'broken': .5, 'holes': {'s': [(.3, 1.6, .8, 1.5, 'flat')]}})])


def buffavento_gate():                               # the gate tower: two floors, a pointed arch
    return ruins('buffavento-castle-2', PIECES['buffavento-castle'][0][1], [(-14.0, -38.0, -8, 8.0, 7.0, 8.0, {'broken': .25, 'holes': {'s': [(.5, 0, 2.0, 3.4), (.25, 5.0, .7, 1.4, 'flat'), (.75, 5.0, .7, 1.4, 'flat')], 'n': [(.5, 0, 2.0, 3.4)]}})])


def buffavento_upper():                              # the row of rooms along the crest
    return ruins('buffavento-castle-3', PIECES['buffavento-castle'][1][1], [
        (-31.0, 22.0, 2, 18.0, 8.0, 5.0, {'broken': .45, 'holes': {'s': [(m, 0, 1.4, 2.5) for m in (.3, .7)]}}),
        (-3.0, 23.0, 2, 18.0, 6.0, 5.2, {'broken': .35, 'holes': {'s': [(m, 0, 1.4, 2.5) for m in (.2, .8)] + [(.5, 2.6, .7, 1.4, 'flat')]}}),
        (11.0, 23.0, 2, 8.0, 8.0, 6.0, {'roof': 'terrace', 'holes': {'s': [(.5, 0, 1.4, 2.6)], 'e': [(.5, 3.2, .8, 1.5, 'flat')]}})])


def buffavento_top():                                # the east end of the upper ward: ruined rooms and the short tower
    return ruins('buffavento-castle-4', PIECES['buffavento-castle'][2][1], [
        (28.0, 25.0, -30, 10.0, 12.0, 5.0, {'broken': .5, 'holes': {'s': [(.5, 0, 1.4, 2.5)]}}),
        (46.0, 16.5, 4, 12.0, 6.0, 5.6, {'roof': 'terrace', 'teeth': True, 'holes': {'s': [(.3, 0, 1.4, 2.6)], 'e': [(.5, 2.6, .8, 1.5, 'flat')]}})])


# Kantara. Seen from above and on photos, and read on the page of its source: the way in from the east through a barbican with two towers of its own; north of the gate a tall
# horseshoe tower, the tallest part (drawn 12 m); south of the gate a rectangular keep with a vault and a window in the middle of its north wall; a long range with battlements along
# the south-east (the barracks, about 24 m); rooms along the north wall; a walled yard at the north-west; one small room on the summit. No dome. A large flat roof 60 m south-west
# of all this is left out: the page of the source says that the largest cistern stood outside the walls, and it may be that.
def kantara():                                       # the horseshoe tower, the barbican and the rooms along the north wall: the file that carries the name
    o = STAND['kantara-castle']; a, b = (16.0, 24.0), (20.0, 31.0)
    s = ruins('kantara-castle', o, [(26.0, 45.0, 0, 6.0, 11.0, 10.0, {'roof': 'terrace', 'teeth': True, 'kind': 'flat', 'holes': {'w': [(.5, 0, 1.4, 2.6, 'pointed')], 's': [(.5, 6.0, .8, 1.5)]}}),
                                     (5.0, 35.0, 31, 22.0, 6.0, 5.2, {'broken': .4, 'holes': {'s': [(m, 0, 1.4, 2.5) for m in (.2, .5, .8)]}})],
              towers=[(29.0, 45.0, 5.5, 12.0, {'start': -90, 'sweep': 180, 'corners': 10}), (*a, 3.2, 8.0, {'corners': 10}), (*b, 3.2, 8.0, {'corners': 10})])
    p, q = (b[0] - o[0], b[1] - o[1]), (a[0] - o[0], a[1] - o[1]); n = math.dist(p, q)                # the gate between the two towers looks east
    s.slab(p, q, [(0, -8), (n, -8), (n, 6.0), (0, 6.0)], 'old', 1.4, [opening(n / 2, 0, 2.2, 3.6)]); s.merlons([p, q], 6.0, 'old', 1.0, 1.0, .5, .9, closed=False, inside=.1)
    return s


def kantara_keep():
    return ruins('kantara-castle-2', PIECES['kantara-castle'][0][1], [(8.0, -6.0, 0, 12.0, 8.0, 9.6, {'roof': 'terrace', 'teeth': True, 'holes': {'n': [(.5, 4.0, 1.4, 2.4)], 'w': [(.5, 0, 1.4, 2.6)], 's': [(m, 5.0, .5, 1.6, 'flat') for m in (.25, .75)]}})])


def kantara_barracks():                              # the long range along the south-east: slits to the outside, doors to the yard
    return ruins('kantara-castle-3', PIECES['kantara-castle'][1][1], [(-7.0, -29.0, 68, 24.0, 7.0, 6.6, {'roof': 'terrace', 'teeth': True, 'holes': {'s': [(m, 2.4, .5, 1.6, 'flat') for m in row(0, 1, 6)], 'n': [(m, 0, 1.4, 2.6) for m in row(0, 1, 4)]}})])


def kantara_summit():                                # the room on the summit
    return ruins('kantara-castle-4', PIECES['kantara-castle'][2][1], [(-27.0, -25.0, 30, 6.5, 5.0, 5.2, {'broken': .3, 'holes': {'n': [(.5, 1.4, 1.5, 2.6)], 's': [(.5, 0, 1.2, 2.4)]}})])


# Bellapais Abbey. Seen on four photos, from above and on a plan of 1918: a cloister with arcades on all four sides (18 pointed arches are drawn: 5 north, 5 south, 4 east, 4 west;
# the plan was too small to count them) and four cypresses; the refectory along the north, on the edge of the cliff, with six windows to the north, seven buttresses and a round window in the east wall; the church along the south, with a
# flat roof, a porch of three pointed arches in the west and, over the west front, a belfry that is a wall with four openings (three in a row, one above); the east range without its
# upper floor and roof; the west range in ruins. One floor everywhere but in the east range, which had two. No dome.
def bellapais():
    s, look = start('bellapais-abbey', 1024); ring, hole = OSM['bellapais-abbey']['o'][0], OSM['bellapais-abbey']['i'][0]; N, C, A = 11.4, 9.6, 6.2
    s.prism(ring, -12, .02, 'old', holes=[hole]); s.filled(hole, [], lambda x, y: (x, y, .03), 'grass')
    # the refectory: 30 by 10 m inside
    s.hall(-20.2, 13.2, 20.9, 32.5, 0, N, 'stone', 'terrace', north=[(m, 4.4, 1.5, 4.8) for m in row(0, 33.4, 6)], south=[(4.0, 0, 2.0, 3.4)] + [(m, 7.4, 1.0, 2.2) for m in row(6, 33.4, 4)], west=[(5.8, 0, 1.6, 2.8)], parapet=.6, deep=.5)
    panes(s, (13.2, 20.9), (13.2, 32.5), [oval(5.8, 7.6, 2.8, 2.8, 12)], MAP)
    for k in range(7): x = 13.2 - .6 - k * (33.4 - 1.2) / 6; s.box(x - .55, x + .55, 32.45, 33.9, -12, N * .8, 'stone'); s.face([(x - .55, 33.9, N * .8), (x + .55, 33.9, N * .8), (x + .55, 32.5, N * .94), (x - .55, 32.5, N * .94)], 'stone')
    # the church: nave and two aisles under flat roofs, the nave a little higher
    s.hall(-19.7, 15.0, -30.8, -12.2, 0, C, 'stone', 'terrace', south=[(m, 3.4, 1.3, 3.8) for m in row(0, 34.7, 5)], west=[(9.3, 0, 2.2, 3.8), (9.3, 5.4, 1.6, 2.6)], east=[(9.3, 3.4, 1.6, 4.2)], parapet=.5, deep=.5)
    s.box(-19.3, 9.0, -24.7, -18.3, C - .3, C + 2.0, 'stone', 'terrace')
    for a, b in (((-19.3, -24.7), (9.0, -24.7)), ((9.0, -18.3), (-19.3, -18.3))): panes(s, a, b, [opening(m, C + .5, .9, 1.2) for m in row(0, 28.3, 4)], MAP)
    porch(s, 'w', 3, 4.2, 5.6, (-19.7, 15.0, -30.8, -12.2), MAP, 'stone', 'terrace', 'pointed')
    s.slab((-19.7, -17.4), (-19.7, -25.6), [(0, C + .02), (8.2, C + .02), (8.2, C + 4.8), (5.7, C + 4.8), (5.7, C + 7.2), (4.1, C + 8.3), (2.5, C + 7.2), (2.5, C + 4.8), (0, C + 4.8)], 'stone', .9,
           [opening(m, C + .9, 1.5, 3.1) for m in (1.6, 4.1, 6.6)] + [opening(4.1, C + 5.1, 1.4, 2.2)])
    # the east range: undercroft and chapter house stand, the dormitory over them is gone; the west range is low walls
    room(s, look, Frame(22.3, 3.7, 90), 35.2, 10.4, 8.6, broken=.3, foot=-12, wall='stone', holes={'s': [(m, 1.0, 1.1, 2.4) for m in row(0, 1, 6)] + [(m, 5.2, 1.2, 2.4) for m in row(0, 1, 6)], 'n': [(m, 0, 1.7, 3.2) for m in (.2, .5, .8)]})
    room(s, look, Frame(-19.2, 7.5, 90), 26.4, 5.4, 4.2, broken=.5, foot=-4, wall='stone', holes={'n': [(.5, 0, 1.6, 2.8)]})
    # the cloister: its walks lie between the yard of OpenStreetMap and the ranges
    for p, q, n, far in (((-13.1, 14.4), (11.4, 14.4), 5, (11.4, 20.9)), ((11.4, 14.4), (11.4, -7.8), 4, (17.1, -7.8)), ((11.4, -7.8), (-13.1, -7.8), 5, (-13.1, -12.2)), ((-13.1, -7.8), (-13.1, 14.4), 4, (-16.5, 14.4))):
        arcade(s, p, q, 0, A, n, MAP, 'stone', 'pointed', thick=.7); (x0, y0), (x1, y1) = p, far
        s.face([(min(x0, x1, q[0]), min(y0, y1, q[1]), A + .04), (max(x0, x1, q[0]), min(y0, y1, q[1]), A + .04), (max(x0, x1, q[0]), max(y0, y1, q[1]), A + .04), (min(x0, x1, q[0]), max(y0, y1, q[1]), A + .04)], 'terrace')
    for x, y in ((-6.5, -1.5), (4.5, -1.5), (-6.5, 8.5), (4.5, 8.5)): s.turned([(.9, 0), (1.5, 2.2), (1.2, 8), (0, 13)], x, y, 'green', 6)
    return s


# Agios Mamas, Morphou. Counted on two photos and from above: three aisles, the nave higher, with a gable to the west; one dome on a high round drum with eight windows; an open
# porch with a tiled roof along the north (six arches) and the west (four arches); a slender bell tower of three open storeys at the north-east corner. One floor.
def agios_mamas_morphou():
    lay = Lay(OSM['agios-mamas-morphou']['o'][0], u='e', along=True); d, L, W = 4.6, lay.long, lay.wide
    body = [lay.at(u, v)[:2] for u, v in ((-L / 2 + d, -W / 2), (L / 2, -W / 2), (L / 2, W / 2), (-L / 2 + d, W / 2))]
    s = church(body, 'agios-mamas-morphou', aisles=3, roof='domes', domes=1, porch_at='n', arches=6, depth=d, belfry='ne', stages=(3.2, 2.9, 2.6), wall='stone', cap='stone', high=9.2, drum=4.4, dome=.6, arch='pointed')
    lay = Lay(body, u='e', along=True); north = lay.side('n')                                # the porch along the west, round the corner of the one in the north
    porch(s, 'w', 4, d, 4.3, (-lay.long / 2, lay.long / 2, -lay.wide / 2, lay.wide / 2), lay.at, 'stone', 'tiles', 'pointed')
    return s


# Agios Panteleimon, Myrtou. Seen from above, and read on the page of its source (no photo was found in time): a long church under two tiled roofs side by side, the nave and the
# older chapel of the saint south of it; along the south a covered walk of pointed arches; a small belfry at the south-east. One floor. The arches (six) are a guess.
def agios_panteleimon():
    return church(OSM['agios-panteleimon-myrtou']['o'][0], 'agios-panteleimon-myrtou', aisles=1, roof='gable', porch_at='s', arches=6, depth=3.6, belfry='se', wall='stone', high=7.2, arch='pointed')


# Panagia Kanakaria. Counted on two photos from the south and from above: three aisles under tiled roofs; a dome on a high round drum over the middle of the nave and a low dome
# on each side of it, west and east; a narthex across the west end; a square porch with one arch and a small dome before the south door; the apse in the east. All roofs are tiled.
def kanakaria():
    lay = Lay(OSM['kanakaria']['o'][0], u='e', along=True); d, L, W = 3.4, lay.long, lay.wide; at = lay.at
    body = [at(u, v)[:2] for u, v in ((-L / 2 + d, -W / 2), (L / 2, -W / 2), (L / 2, W / 2), (-L / 2 + d, W / 2))]
    s = church(body, 'kanakaria', aisles=3, roof='domes', domes=1, belfry=None, wall='rubble', cap='tiles', high=7.6, drum=2.6, dome=.7)
    mid = d / 2 - W * .1                                                                    # the middle of the nave, where the kind put the dome
    for u in (mid - 5.0, mid + 4.6): s.turned([(2.3, 7.5), (2.3, 8.0)], u, 0, 'rubble', 10, at); s.dome(u, 0, 2.4, 8.0, 1.5, 'tiles', 10, 3, at)
    s.box(-L / 2, -L / 2 + d + .05, -W / 2 + .4, W / 2 - .4, FOOT, 4.6, 'rubble', 'terrace', at); s.hip(-L / 2, -L / 2 + d, -W / 2 + .4, W / 2 - .4, 4.6, 1.3, 'tiles', at, over=.3)       # the narthex
    panes(s, (-L / 2, W / 2 - .4), (-L / 2, -W / 2 + .4), [opening(W / 2 - .4, 0, 1.4, 2.6, 'round', 2)], at, 'door')
    v = -W / 2 if lay.side('s') == 's' else W / 2; out = -1 if v < 0 else 1                  # the porch before the south door
    lo, hi = sorted((v - out * .05, v + out * 3.4)); s.box(mid - 2.2, mid + 2.2, lo, hi, FOOT, 5.0, 'rubble', 'terrace', at)
    p, q = ((mid - 2.2, v + out * 3.4), (mid + 2.2, v + out * 3.4)) if out < 0 else ((mid + 2.2, v + out * 3.4), (mid - 2.2, v + out * 3.4))
    panes(s, p, q, [opening(2.2, 0, 2.4, 3.6, 'round', 3)], at, 'shade'); s.dome(mid, v + out * 1.7, 1.7, 5.0, 1.1, 'tiles', 8, 3, at)
    return s


# Apostolos Andreas. Counted on five photos and from above: the church of 1867 with three aisles under a pale vault; a walk of arches along its south side under tiles (the wooden
# gallery over it is left out); a block of two floors with a tiled roof across the west, its entrance a gabled front with three arches; a small white belfry of two open storeys over
# the south-east corner; a lower stone building of two floors east of the church, towards the sea, where the old chapel is; and one of the long low guest houses, with ten arches.
def apostolos_andreas():
    ring = OSM['apostolos-andreas-monastery']['o'][0]; lay = Lay(ring, u='e'); at = lay.at; L, W = lay.long, lay.wide       # u runs east along the church, not along the west block, which is the longest side
    us = sorted(u for u, v in lay.ring); split = us[5]; cut = [(u, v) for u, v in lay.ring if u > split + 1]; v0, v1 = min(v for u, v in cut), max(v for u, v in cut)       # where the west block ends, and how wide the church is
    body = [at(u, v)[:2] for u, v in ((split, v0), (L / 2, v0), (L / 2, v1), (split, v1))]
    s = church(body, 'apostolos-andreas-monastery', aisles=3, roof='vault', cover='lime', porch_at='s', arches=7, depth=3.6, belfry=None, wall='stone', high=8.2)
    # the block across the west, two floors
    s.box(-L / 2, split + .05, -W / 2, W / 2, FOOT, 7.0, 'stone', 'terrace', at); s.hip(-L / 2, split, -W / 2, W / 2, 7.0, 2.2, 'tiles', at, over=.45)
    for side in 'swn':
        p, q = edge(side, -L / 2, split, -W / 2, W / 2); n = math.dist(p, q); k = max(3, round(n / 3.6))
        panes(s, p, q, [opening(m, z, 1.0, 1.7, 'flat') for z in (1.1, 4.4) for m in row(0, n, k) if side != 'w' or abs(m - n / 2) > 3.4 or z > 4], at, 'window')
    s.slab((-L / 2 - 2.6, 3.6), (-L / 2 - 2.6, -3.6), [(0, FOOT), (7.2, FOOT), (7.2, 6.0), (3.6, 7.6), (0, 6.0)], 'stone', .6, [opening(m, 0, 1.5, 3.4, 'round', 3) for m in (1.4, 3.6, 5.8)], at=at)
    s.face([at(-L / 2 - 2.7, -3.7, 6.05), at(-L / 2, -3.7, 6.05), at(-L / 2, 3.7, 6.05), at(-L / 2 - 2.7, 3.7, 6.05)], 'tiles')
    # the belfry over the south-east corner, the lower building to the east, one guest house
    bell_tower(s, L / 2 - 3.2, v0 + 5.6, 1.5, 10.2, (2.4, 2.0), 'lime', at, cap='lime', lantern=False)
    east = part('apostolos-andreas-monastery-2', 'apostolos-andreas-monastery'); s.prism(east, -9, 3.4, 'old', 'terrace'); p, q = (38.3, -11.3), (37.9, 11.2)
    panes(s, p, q, [opening(m, z, 1.0, 1.4, 'flat') for z in (-3.6, .2) for m in row(0, 22.5, 4)] + [opening(11.2, -8.5, 3.4, 3.6, 'round', 3)], MAP, 'pane')
    guest = part('apostolos-andreas-monastery-3', 'apostolos-andreas-monastery'); g = Lay(guest, u='e', along=True)
    wing(s, look_of(s), Frame(*g.at(0, 1.6)[:2], g.turn), g.long, g.wide - 3.2, 4.2, arches=10, walk=3.2, roof='tiles', wall='stone')
    return s


# Monastery of Saint Barnabas. Counted on two photos of the west front and from above: a church with three aisles and two flat domes on round drums, a round window and three
# arched ones in the west front; a square bell tower that stands apart, north-west of the front, with one open storey; and a yard west of the church with rooms on three sides
# (west, north, south) behind walks of pointed arches. One floor. The south wing is not in OpenStreetMap: its place and size are from above.
def saint_barnabas():
    ring = OSM['saint-barnabas-monastery']['o'][0]; lay = Lay(ring, u='e', along=True); at = lay.at; L, W = lay.long, lay.wide
    s = church(simpler(ring, 4), 'saint-barnabas-monastery', aisles=3, roof='domes', domes=2, belfry=None, wall='stone', cap='stone', high=9.4, drum=2.4, dome=.5, lean='terrace')
    x, y, half, foot = -L / 2 - 4.5, W / 2 + 5.0, 2.3, 11.0                                 # the bell tower
    s.box(x - half, x + half, y - half, y + half, FOOT, foot, 'stone', at=at); s.belfry(x, y, half - .1, foot, foot + 3.6, 'stone', at, wide=half * .8, thick=.5, sill=.8)
    s.turned([(half * 1.2, foot + 3.6), (0, foot + 5.0)], x, y, 'stone', 4, at, start=45); s.cross(x, y, foot + 5.0, .9, 'white', at)
    look = look_of(s)
    for a, b, arches in (((-45.9, -27.8), (-53.2, 5.5), 8), ((-56.5, 6.9), (-18.5, 19.2), 9), ((14.0, -23.5), (-44.0, -30.5), 13)):   # the middle line of the rooms. West and north: way/646828083; south: by eye
        m = Frame((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, math.degrees(math.atan2(b[1] - a[1], b[0] - a[0])))                            # the yard is on the right of each line
        wing(s, look, m, math.dist(a, b), 6.4, 4.4, arches=arches, walk=3.0, roof='terrace', wall='stone', kind='pointed')
    return s


def look_of(s):
    """Something to draw lit windows with, for parts that are added to a building of a kind."""
    import random
    class L: r = random.Random(len(s.points))
    L.lit = lambda self, share: 'window' if self.r.random() < share else 'pane'
    return L()


STAND = {'saint-hilarion-castle': (84.0, 26.0), 'buffavento-castle': (-22.0, -12.0), 'kantara-castle': (20.0, 36.0)}               # where the file that carries the name stands, if not at the pin
PIECES = {'saint-hilarion-castle': [('saint-hilarion-castle-2', (75.0, -72.0)), ('saint-hilarion-castle-3', (-98.0, 74.0)), ('saint-hilarion-castle-4', (-76.0, 38.0))],
          'buffavento-castle': [('buffavento-castle-2', (-14.0, -38.0)), ('buffavento-castle-3', (-8.0, 23.0)), ('buffavento-castle-4', (37.0, 21.0))],
          'kantara-castle': [('kantara-castle-2', (8.0, -6.0)), ('kantara-castle-3', (-7.0, -29.0)), ('kantara-castle-4', (-27.0, -25.0))]}
CASTLE = {  # walls that follow the ground: (what, height, thickness, line) and towers on them: (what, height, radius, place)
    'saint-hilarion-castle': [('curtain', 5.5, 1.7, HILARION_WALLS[k]) for k in ('south', 'west', 'gate', 'east')] + [('ruin', 3.6, 1.4, HILARION_WALLS['upper'])]       # the wall of the upper ward is 1.4 m thick (Wikipedia)
                             + [('tower', 8.0, 3.6, p) for p in ((-9.3, -84.1), (-15.2, -51.5), (-21.1, -19.0), (-25.0, 6.4), (-37.1, 15.9), (23.3, -93.1), (45.5, -82.2), (106.5, -48.0), (114.4, -2.8))],
    'kantara-castle': [('curtain', 5.0, 1.5, [(26.5, 40.0), (20.0, 31.0)]), ('curtain', 5.0, 1.5, [(16.0, 24.0), (14.0, 10.0), (13.0, -2.0)]), ('curtain', 5.0, 1.5, [(6.0, -10.0), (0.0, -18.0)]),
                       ('curtain', 4.4, 1.5, [(-12.0, -40.0), (-27.0, -43.0), (-48.0, -48.0)]), ('ruin', 3.2, 1.3, [(-40.0, 8.0), (-78.0, 2.0), (-76.0, -15.0), (-45.0, -20.0)]),
                       ('curtain', 4.4, 1.5, [(16.0, 40.0), (-5.0, 30.0), (-16.0, 25.0), (-40.0, 8.0)])],
}


# ---------- task L5: what the lists above need to know ----------
LANDMARKS.update({'saint-hilarion-castle': saint_hilarion, 'saint-hilarion-castle-2': saint_hilarion_gate, 'saint-hilarion-castle-3': saint_hilarion_upper, 'saint-hilarion-castle-4': saint_hilarion_tower,
                  'buffavento-castle': buffavento, 'buffavento-castle-2': buffavento_gate, 'buffavento-castle-3': buffavento_upper, 'buffavento-castle-4': buffavento_top,
                  'kantara-castle': kantara, 'kantara-castle-2': kantara_keep, 'kantara-castle-3': kantara_barracks, 'kantara-castle-4': kantara_summit})
BY_EYE = 'Lit windows are made up'
INFO.update({
    'saint-hilarion-castle': ('Saint Hilarion Castle', 'Κάστρο του Αγίου Ιλαρίωνα', 'Saint Hilarion Kalesi', 'Castle in three wards on a rock of the Kyrenia mountains', 11.5,
                              'Site 211 by 220 m, the walls of the lower ward, the hall and the gatehouse (OpenStreetMap). The royal rooms are 25 m long and 6 m wide, their ground floor is 7 m high, and the wall of the upper ward is 1.4 m thick (Wikipedia)',
                              'all other heights of walls and rooms (the royal rooms are drawn 12.4 m high, the walls of the lower ward 5.5 m); the nine wall towers and where they stand; the place of the church, of the royal rooms, of the kitchen and of Prince John\'s tower, by eye from above; windows and doors, from photos. The model is in four pieces, so that each stands on the rock where it is', WIKI + 'Saint_Hilarion_Castle'),
    'buffavento-castle': ('Buffavento Castle', 'Κάστρο Βουφαβέντο', 'Bufavento Kalesi', 'Ruined castle on a peak of the Kyrenia mountains, in a lower and an upper ward', 7.8,
                          'Site 110 by 97 m (OpenStreetMap), 960 m above the sea. The gate is in a rectangular tower of two floors with a pointed arch, and a building of two floors stands west of it (Wikipedia)',
                          'the place and size of each room, by eye from above, moved 6 m south to fit the outline; all heights (4 to 8 m); which rooms kept a roof; doors and windows. The model is in four pieces, so that each stands on the rock where it is', WIKI + 'Buffavento_Castle'),
    'kantara-castle': ('Kantara Castle', 'Κάστρο της Καντάρας', 'Kantara Kalesi', 'Castle on a rock at the eastern end of the Kyrenia mountains', 13,
                       'Its wall encloses 120 by 70 m. A horseshoe tower stands north of the main gate, a rectangular keep south of it (Wikipedia). OpenStreetMap draws a site of 78 by 83 m',
                       'walls, towers and rooms were placed by eye from above; all heights (the horseshoe tower 13 m with its battlements, the keep 10 m); doors, windows and battlements; the room on the summit, whose place is a guess. The model is in four pieces, so that each stands on the rock where it is', WIKI + 'Kantara_Castle'),
})
VIEWS.update({'saint-hilarion-castle': ((.2, -1.0, .8), (-.8, .6, .8)), 'saint-hilarion-castle-3': ((-.9, .45), (.9, -.4)), 'kantara-castle': ((.9, -.3), (-.7, .7))})
GROUND.update({'kantara-castle': [(-82, -18), (-52, -54), (-8, -52), (16, -28), (22, -8), (42, 40), (36, 54), (18, 52), (-12, 36), (-44, 14), (-82, 8)],   # OpenStreetMap draws the eastern part only: this is the ground of all its pieces, by eye
               'buffavento-castle': [(round(x, 1), round(y, 1)) for x, y in grow(anticlockwise(OSM['buffavento-castle']['o'][0]), 6)]})                  # the rooms on the crest stand on the edge of the outline


LANDMARKS.update({'bellapais-abbey': bellapais, 'agios-mamas-morphou': agios_mamas_morphou, 'agios-panteleimon-myrtou': agios_panteleimon, 'kanakaria': kanakaria,
                  'apostolos-andreas-monastery': apostolos_andreas, 'saint-barnabas-monastery': saint_barnabas})
INFO.update({
    'bellapais-abbey': ('Bellapais Abbey', 'Αββαείο Μπελαπάις', 'Bellapais Manastırı', 'Ruin of a Gothic monastery above Kyrenia: church, cloister and refectory', 18,
                        'Outline 65 by 55 m, yard 25 by 22 m (OpenStreetMap). The refectory is 30 m long and 10 m wide inside, with six windows to the north and a round one in the east wall (Wikipedia)',
                        'all heights (refectory 11.4 m, church 9.6 m, belfry 18 m, cloister 6.2 m); how deep the walks of the cloister are; the 18 arches of the cloister, which were not counted; the three arches of the porch and the four openings of the belfry, counted on a photo; how much of the east and west ranges stands. The forecourt and its gate are left out', WIKI + 'Bellapais_Abbey'),
    'agios-mamas-morphou': ('Agios Mamas, Morphou', 'Άγιος Μάμας, Μόρφου', 'Aziz Mamas Kilisesi, Güzelyurt', 'Church of the monastery of Saint Mamas in Morphou, with a dome on a high drum', 20.6,
                            'Outline 25 by 19 m (OpenStreetMap)', 'all heights (walls 9 m, dome 17 m, bell tower 20.6 m); that the porch runs along the north and the west, with six and four arches, and that the bell tower stands at the north-east corner, from two photos and from above; windows and doors. ' + BY_EYE, 'https://www.mcw.gov.cy/dmculture/DA/DA.nsf/All/5C63072411078AB9C22572750055D67D?OpenDocument&print'),
    'agios-panteleimon-myrtou': ('Agios Panteleimon, Myrtou', 'Άγιος Παντελεήμονας, Μύρτου', 'Aziz Panteleimon Manastırı, Çamlıbel', 'Church of the former monastery of Saint Panteleimon', 13.7,
                                 'Outline 25 by 13 m (OpenStreetMap). A covered walk of pointed arches runs along the south side (Wikipedia)', 'all heights; the number of arches; the place of the belfry, from above; windows and doors. No photo was looked at: it is drawn from the picture from above and from the description. The buildings of the monastery round it are not part of the model. ' + BY_EYE, WIKI + 'St._Panteleimon_Monastery,_Myrtou'),
    'kanakaria': ('Panagia Kanakaria', 'Παναγία Κανακαριά', 'Kanakarya Kilisesi, Boltaşlı', 'Church with several domes in Lythrangomi', 13.3,
                  'Outline 21 by 16 m (OpenStreetMap)', 'all heights (walls 7.6 m, the high dome 13.3 m); the size and place of the three domes, the narthex and the south porch, from two photos and from above; windows. ' + BY_EYE, 'https://el.wikipedia.org/wiki/%CE%A0%CE%B1%CE%BD%CE%B1%CE%B3%CE%AF%CE%B1_%CE%9A%CE%B1%CE%BD%CE%B1%CE%BA%CE%B1%CF%81%CE%B9%CE%AC'),
    'apostolos-andreas-monastery': ('Apostolos Andreas Monastery', 'Μονή Αποστόλου Ανδρέα', 'Apostolos Andreas Manastırı', 'Monastery at the tip of the Karpas peninsula: church, belfry, the old chapel towards the sea, a guest house', 16.3,
                                    'Outlines of the church with its west block (28 by 42 m), of the building east of it and of one guest house (OpenStreetMap)', 'all heights (church 11 m, belfry 16.3 m); the arches of the walk and of the guest house, counted on photos; the wooden gallery over the south walk is left out; windows and doors. The other guest houses are not part of the model. ' + BY_EYE, WIKI + 'Apostolos_Andreas_Monastery'),
    'saint-barnabas-monastery': ('Monastery of Saint Barnabas', 'Μονή Αποστόλου Βαρνάβα', 'St. Barnabas Manastırı ve İkon Müzesi', 'Church with two domes, a bell tower and a yard with rooms on three sides', 16.9,
                                 'Outlines of the church (31 by 19 m) and of the west and north wings (OpenStreetMap)', 'all heights (church walls 9.4 m, domes 14 m, bell tower 16.9 m); the place of the bell tower, from photos; the south wing, which is not in OpenStreetMap: its place and length are from above; the arches of the walks. ' + BY_EYE, WIKI + 'Monastery_of_Saint_Barnabas'),
})
VIEWS.update({'bellapais-abbey': ((-.6, -.85), (.5, .9)), 'agios-mamas-morphou': ((-.8, .65), (.7, -.75)), 'saint-barnabas-monastery': ((-.9, -.4, .8), (.6, .8, .8)), 'apostolos-andreas-monastery': ((-.7, -.75, .8), (.9, .3, .8)), 'kanakaria': ((.1, -1.0), (-.8, .6))})
HIDE.update({'apostolos-andreas-monastery': [part('apostolos-andreas-monastery-2', 'apostolos-andreas-monastery'), part('apostolos-andreas-monastery-3', 'apostolos-andreas-monastery')],
             'saint-barnabas-monastery': [part('saint-barnabas-monastery-2', 'saint-barnabas-monastery')]})


# ---------- task L6: Larnaca and Famagusta ----------
# Pyla Tower. Counted on three photos (the long west face, the short south face, the north-east corner) and from above: a plain oblong tower without a sloping foot, only a
# low batter; three levels (a closed basement, the floor of the door, an upper floor) under a flat roof with a low wall round it and no battlements; on a long face two
# square barred windows on the upper floor and slits above and below them, on a short face one window; the door in the west face on the first floor; a stone box on
# corbels (the latrine) high on the east face. OpenStreetMap does not draw it: its place and its plan, about 9.5 by 7.5 m, are read by eye from above.
PYLA = Frame(1.0, 0.5, -40)                                                                          # u along its long side, which runs north-west to south-east
def pyla_tower():
    s, look = start('pyla-tower'); at = PYLA; A, D, H = 9.5, 7.5, 12.0; r = [(-A / 2, -D / 2), (A / 2, -D / 2), (A / 2, D / 2), (-A / 2, D / 2)]
    s.prism(grow(r, .4), FOOT, 0, 'rubble', at=at); s.prism(grow(r, .4), 0, 2.6, 'rubble', at=at, shrink=.4); s.prism(r, 2.58, H, 'rubble', at=at)
    s.prism(r, H, H + .55, 'stone', holes=[inset(r, .45)], at=at, floor=True); s.filled(inset(r, .45), [], lambda x, y: at(x, y, H + .08), 'terrace')
    west, east = edge('s', -A / 2, A / 2, -D / 2, D / 2), edge('n', -A / 2, A / 2, -D / 2, D / 2)
    panes(s, *west, [opening(A * .5, 4.3, 1.15, 2.0, 'flat')], at, 'door'); s.box(-.9, .9, -D / 2 - .7, -D / 2, 4.05, 4.3, 'stone', at=at, floor=True)          # the sill of the door, where the stair or bridge ended
    for wall_ in (west, east):
        panes(s, *wall_, [opening(A * .3, 7.9, .75, .85, 'flat'), opening(A * .7, 7.9, .75, .85, 'flat')], at, [look.lit(.5), look.lit(.5)])
        panes(s, *wall_, [opening(A * m, z, .22, .8, 'flat') for m, z in ((.3, 10.4), (.7, 10.4), (.2, 5.0), (.8, 5.0))], at, 'pane')
    for side in 'ew':
        p, q = edge(side, -A / 2, A / 2, -D / 2, D / 2); panes(s, p, q, [opening(D * .5, 7.9, .75, .85, 'flat')], at, look.lit(.5)); panes(s, p, q, [opening(D * .5, z, .22, .8, 'flat') for z in (5.0, 10.4)], at, 'pane')
    s.box(A / 2 - 2.3, A / 2 - 1.2, D / 2, D / 2 + .7, 9.6, 11.3, 'stone', 'stone', at=at, floor=True)                                                          # the latrine on its corbels
    for x in (A / 2 - 2.2, A / 2 - 1.3): s.prism([(D / 2, 9.6), (D / 2 + .6, 9.6), (D / 2, 8.9)], x - .12, x + .12, 'stone', at=lambda y, z, xx: at(xx, y, z), floor=True)
    return s


# Rigaina's Tower. Counted on six photos from four sides: a square tower whose sloping foot takes nearly half its height and ends in a round moulding; a plain shaft above
# it; nine or ten heavy corbels of three steps on each side, which carry what is left of the parapet; one opening only, a tall rectangular door in the shaft, with the
# slab of the three coats of arms right above it. No window. Two levels inside. The door is drawn in the north-west side (see the report: sources say north, and west).
def rigaina_tower():
    return watchtower(OSM['rigaina-tower']['o'][0], 'rigaina-tower', 8.0, top='parapet', door='nw', door_high=4.3, floors=2, foot=.47, every=.72, cordon=True, rim=.5, door_kind='flat', door_size=(.95, 2.1), slits=False, arms=.12)


# Agios Mamas at Agios Sozomenos. Counted on one photo from the north and from above (the shadows): three aisles, never roofed; two rows of three pointed arches on square
# piers, of which hardly more than the rings of the arches stand; the south wall stands to its full height, with a square door in its middle; the west wall stands, higher
# at its north end, with a pointed door; of the north wall only the foot is left; in the east a pointed arch opens to what is left of the apse.
def agios_mamas_sozomenos():
    lay = Lay(OSM['agios-mamas-agios-sozomenos']['o'][0], u='e', along=True); at, L, W = lay.at, lay.long, lay.wide; s, look = start('agios-mamas-agios-sozomenos')
    w, e, b, ra = -L / 2, L / 2 - 2.7, W / 2, 2.6; n = 2.35                                    # the nave is n to each side of the middle; the apse stands in the outline's east end
    ruin = lambda p, q, lo, hi, holes=(), thick=.8, ends=None: broken(s, look, p, q, lo, hi, holes, thick, 'stone', at, ends)
    ruin(*edge('s', w, e, -b, b), 5.6, 6.3, [opening((e - w) * .5, 0, 1.5, 2.6, 'flat'), opening((e - w) * .2, 2.6, .5, 1.3), opening((e - w) * .8, 2.6, .5, 1.3)], ends=(6.2, 5.9))
    ruin(*edge('w', w, e, -b + .02, b - .02), 5.8, 6.6, [opening(b, 0, 1.7, 3.3), opening(b, 4.0, .8, 1.5)], ends=(7.4, 6.2))
    ruin(*edge('n', w, e, -b, b), .5, 1.3, ends=(1.2, 7.4))
    for sign in (-1, 1):                                                                            # the arcades: three arches each, and little of the wall above them
        p, q = (w + .8, sign * n + .4), (e, sign * n + .4); length = e - w - .8; step = length / 3; top = []
        for k in range(3): top += [(x, z + look.r.uniform(-.12, .12)) for x, z in opening(k * step + step * .5, 0, step - .12, 6.45)[2:][::-1]]   # the back of each arch is the upper edge
        s.slab(p, q, [(0, FOOT), (length, FOOT)] + top[::-1], 'stone', .8, [opening(k * step + step * .5, 0, step - 1.0, 5.6) for k in range(3)], at=at)
    for sign in (-1, 1):                                                                            # the east end: a wall to each side of the arch of the apse
        a0, a1 = sorted((sign * n, sign * b)); ruin((e, a0 + .02), (e, a1 - .02), 3.2, 5.6, [opening((a1 - a0) / 2, 1.6, .6, 1.4)], thick=.8)
    s.slab((e + .02, -n), (e + .02, n), [(0, FOOT), (2 * n, FOOT), (2 * n, 5.2), (n, 6.6), (0, 5.2)], 'stone', .8, [opening(n, 0, 2 * n - 1.3, 5.4)], at=at)
    s.turned([(ra, FOOT), (ra, 2.4), (ra - .7, 2.4), (ra - .7, 0)], e + .8, 0, 'old', 6, at, start=-90, sweep=180)
    s.filled([(w, -b), (e + 2.6, -b), (e + 2.6, b), (w, b)], [], lambda x, y: at(x, y, .05), 'earth')
    return s


# The church of Agios Sozomenos. No photo of it was found: seen from above only, a small oblong church under a brown roof with two slopes, with nothing on its roof.
# The apse is assumed at the south-east end, the door and a small belfry at the other.
def agios_sozomenos_church():
    return church(OSM['agios-sozomenos-church']['o'][0], 'agios-sozomenos-church', aisles=1, roof='gable', apse='e', belfry='front', wall='rubble', high=4.6, bays=3)


LANDMARKS.update({'pyla-tower': pyla_tower, 'rigaina-tower': rigaina_tower, 'agios-mamas-agios-sozomenos': agios_mamas_sozomenos, 'agios-sozomenos-church': agios_sozomenos_church})
INFO.update({
    'pyla-tower': ('Pyla Tower', 'Μεσαιωνικός Πύργος Πύλας', 'Pile Kulesi', 'Medieval tower in the middle of the village of Pyla', 12.6,
                   'Three levels: a basement without openings, a first storey entered by a square doorway on its west, and an upper storey with a flat roof (Famagusta Gazette, from the Department of Antiquities). OpenStreetMap does not draw the tower: its plan of 9.5 by 7.5 m was read by eye from above',
                   'its exact place (the pin is where the Larnaka Tourism Board puts it); its height of 12 m, judged from photos against its width, while the Famagusta Gazette says 7 m; windows and slits, from three photos; the metal stair of today is left out', 'https://larnakaregion.com/directory/product/venetian-network-watchtowers'),
    'rigaina-tower': ("Rigaina's Tower (Kiti Tower)", 'Πύργος της Ρήγαινας', 'Kiti Kulesi', 'Venetian watchtower between Pervolia and Kiti', 8.2,
                      'Outline 7 by 6 m (OpenStreetMap). Eight metres high, two levels, one opening only (The Latins of Cyprus, House of Representatives)',
                      'how high the sloping foot is; the number of corbels (ten on a side); which side the door is on: it is drawn in the north-west, because one source says north and another west. The fence round it is left out', 'https://larnakaregion.com/directory/product/venetian-network-watchtowers'),
    'agios-mamas-agios-sozomenos': ('Agios Mamas at Agios Sozomenos', 'Άγιος Μάμας, Άγιος Σωζόμενος', 'Aziz Mamas Kilisesi, Arpalık', 'Ruin of a Gothic church that was never finished: arches without a roof', 7.4,
                                    'Outline 15 by 12 m (OpenStreetMap). Three aisles; parts of the apse, walls, the pillars between the aisles and two doors remain (Cyprus-Venice cultural routes)',
                                    'all heights (walls about 6 m, arches 6.5 m); three arches in each row, counted on one photo; which walls stand and how high, from that photo and from the shadows seen from above; the two tombs in the south wall are left out', 'https://www.visitcyprus.com/wp-content/uploads/2015/11/Cyprus_Venice_Cultural_Routes_2011_EN.pdf'),
    'agios-sozomenos-church': ('Church of Agios Sozomenos', 'Ναός Αγίου Σωζομένου', 'Aziz Sozomenos Kilisesi, Arpalık', 'Small church of the abandoned village', 9.6,
                               'Outline 13 by 6 m (OpenStreetMap)', 'everything else: no photo of it was found. A roof with two slopes was seen from above; the apse in the south-east, the door, the belfry, windows and all heights are assumed', WIKI + 'Agios_Sozomenos'),
})
VIEWS.update({'pyla-tower': ((-.6, -.8), (.75, .7)), 'rigaina-tower': ((-.75, .7), (.8, -.6)), 'agios-mamas-agios-sozomenos': ((.25, .95), (-.6, -.8))})
GROUND.update({'pyla-tower': [tuple(round(c, 1) for c in PYLA(u, v)[:2]) for u, v in ((-5.2, -4.2), (5.2, -4.2), (5.2, 4.2), (-5.2, 4.2))]})


# The Venetian Palace (Palazzo del Provveditore). Counted on six photos of the front and from above: the front of dressed stone with three round arches between four
# columns on pedestals, a cornice above, one storey high; behind it a plain wall with arches, parallel to it; south of the front a block of two floors under tiles; the
# walls of the yard behind. One floor at the front, two in the block. The front is laid where it shows from above, 24 m long; the chapel is left out, its place was not found.
def venetian_palace():
    s, look = start('venetian-palace', 1024); S, N = (3.6, -9.0), (-3.6, 13.5); n = math.dist(S, N); m = Frame(*S, math.degrees(math.atan2(N[1] - S[1], N[0] - S[0])))   # u runs north along the front, v into the palace
    H = 8.6; arches = [n * k for k in (.2, .5, .8)]
    s.slab((0, 0), (n, 0), [(0, FOOT), (n, FOOT), (n, H), (0, H)], 'stone', 1.5, [opening(a, 0, 4.6, 6.3, 'round', 5) for a in arches], at=m)
    s.box(-.25, n + .25, -.35, 1.75, H, H + .55, 'stone', 'terrace', at=m, floor=True)                                                    # the cornice
    s.columns((n * .04, -.75), (n * .96, -.75), 4, .42, 1.3, H - .2, 'granite', at=m)
    for i in range(4): x = n * (.04 + .92 * i / 3); s.box(x - .7, x + .7, -1.4, 0, FOOT, 1.3, 'stone', at=m)                              # their pedestals
    s.box(n * .5 - .5, n * .5 + .5, -.1, 0, 6.9, 7.9, 'marble', at=m)                                                                     # the coat of arms over the middle arch
    line = [(0, 5.6), (n * .3, 6.2), (n * .5, 4.4), (n * .7, 6.0), (n, 5.2)]                                                              # the plain arches behind the front
    s.slab((0, 5.6), (n, 5.6), [(0, FOOT), (n, FOOT)] + line[::-1], 'old', .9, [opening(a, 0, 4.0, 4.3) for a in arches[::2]], at=m)
    s.box(-17.5, -.05, .2, 6.6, FOOT, 7.2, 'stone', 'terrace', at=m); s.hip(-17.5, -.05, .2, 6.6, 7.2, 1.7, 'tiles', m)                   # the block of two floors south of the front
    for z in (1.2, 4.6):
        panes(s, (-17.5, .2), (-.05, .2), [opening(a, z, .95, 1.6 if z > 2 else 2.1, 'flat') for a in row(0, 17.45, 5)], m, [look.lit(.4) for _ in range(5)] if z > 2 else 'door')
    ring = anticlockwise(OSM['venetian-palace']['o'][0]); wall = lambda a, b, lo, hi, holes=(): broken(s, look, a, b, lo, hi, holes, .9, 'old', every=4.5, ends=(hi, hi))
    back = [(-41.6, -34.6), (-42.6, -31.0), (-47.5, -7.9), (-67.8, -11.6), (-72.2, 2.5)]                                                 # the L-shaped wall at the back of the yard
    for a, b in zip(back, back[1:]): wall(b, a, 4.6, 6.4, [opening(math.dist(a, b) * k, 0, 2.2, 3.4) for k in (.3, .7)] if math.dist(a, b) > 15 else ())
    wall((-6.8, 22.7), (-72.2, 2.5), 2.4, 3.6); wall((-41.6, -34.6), (m(-17.5, .2)[0], m(-17.5, .2)[1]), 1.6, 2.6)                       # the walls along the streets in the north and the south
    return s


# Saint George of the Greeks. Counted on eight photos from the south, the east and inside, and from above: three aisles without a roof; in the east three round apses
# that kept their half domes, the middle one much higher, with two rows of pointed windows; the south wall stands to its full height with six tall windows and its
# buttresses, and a round stair turret at its east end; the west wall stands with the door; of the north wall and of the eight round pillars only the feet are left.
# Agios Symeon leans on the south wall near its east end: low, two aisles, two small domes, two apses, its west part open. It is not in OpenStreetMap: placed from above.
def saint_george_of_the_greeks():
    lay = Lay(OSM['saint-george-of-the-greeks']['o'][0], u='e', along=True); at, L, W = lay.at, lay.long, lay.wide; s, look = start('saint-george-of-the-greeks', 1024)
    w, b = -L / 2, W / 2; n = 4.9; es = max(u for u, v in lay.ring if v < -b + 1.5); e = es; H, A = 13.0, 19.0     # e: the line of the three arches, where the south wall ends in the east
    bays = 6; step = (es - w) / bays
    broken(s, look, (w, -b), (es, -b), 11.6, H, [opening(step * (k + .5), 6.4, 1.5, 4.6) for k in range(bays)] + [opening(step * 2.5, 0, 2.2, 4.2)], 1.1, 'stone', at, (H, H))
    for k in range(bays + 1): u = w + k * step; s.box(u - .6, u + .6, -b - 1.5, -b + .02, FOOT, 9.2, 'stone', at=at); s.box(u - .5, u + .5, -b - .8, -b + .02, 9.2, 11.8, 'stone', at=at)
    s.turned([(1.7, FOOT), (1.7, H + .8), (0, H + .8)], es + .3, -b + .2, 'stone', 8, at)                                         # the stair turret
    broken(s, look, (w, b - .02), (w, -b + .02), 8.0, 13.5, [opening(b, 0, 2.8, 5.0), opening(b, 7.0, 2.0, 3.6), opening(b * .35, 0, 1.6, 3.2), opening(b * 1.65, 0, 1.6, 3.2)], 1.2, 'stone', at, (6.0, H))
    broken(s, look, (e, b), (w, b), .8, 2.6, (), 1.0, 'stone', at, (9.5, 6.0), every=4)                                            # the north wall: its foot, higher where it meets the east end
    side = (b - n) / 2 - .1; mid = (b + n) / 2; r = n - .3; ce = L / 2 - r                                                          # the east end: three arches, three apses; the middle one stands a bay farther east
    front = [(0, FOOT), (2 * b, FOOT), (2 * b, 11.0), (b + n + .4, 12.0), (b + n, A), (b, A + 1.2), (b - n, A), (b - n - .4, 12.6), (0, 11.4)]
    s.slab((e, b), (e, -b), front, 'stone', 1.1, [opening(b, 0, 2 * n - 1.8, 15.5), opening(b - mid, 0, 2 * side - .8, 8.6), opening(b + mid, 0, 2 * side - .8, 8.6)], at=at)
    for sign in (-1, 1): a0, a1 = sorted((sign * (r - .9), sign * r)); s.box(e + 1.0, ce + .05, a0, a1, FOOT, 16.2, 'stone', at=at)        # the bay before the middle apse
    apse(s, ce, 0, r, 16.2, at, windows=((4.0, 1.0, 2.6), (9.6, 1.1, 3.4)), lit='pane')
    for sign in (-1, 1): apse(s, e + 1.0, sign * mid, side, 9.6, at, corners=5, windows=((4.2, .9, 2.4),), lit='pane')
    for u in row(w + 2, e - 2, 4):
        for sign in (-1, 1): s.turned([(1.0, FOOT), (1.0, look.r.uniform(.7, 2.2)), (0, 2.3)], u, sign * n, 'stone', 7, at)
    s.filled([(w, -b), (e + 1.1, -b), (e + 1.1, -r), (ce, -r), (ce, r), (e + 1.1, r), (e + 1.1, b), (w, b)], [], lambda x, y: at(x, y, .05), 'earth')
    u1, u0, v1, v0 = es - .3, es - 14.5, -b - .04, -b - 8.4; h = 5.2                                                                  # Agios Symeon
    s.box(u0 + 4.5, u1 - 1.9, v0, v1, FOOT, h, 'old', 'terrace', at)
    for v in (v0 + 2.1, v1 - 2.1):
        apse(s, u1 - 1.9, v, 1.9, 4.2, at, wall='old', cap='old', corners=5, windows=((1.6, .45, 1.1),), lit='pane')
        s.turned([(2.0, h - .05), (2.0, h + .9)], u1 - 5.2, v, 'old', 8, at); s.dome(u1 - 5.2, v, 2.05, h + .9, 1.5, 'old', 8, 3, at)
    broken(s, look, (u0, v0), (u0 + 4.5, v0), 1.8, 4.6, (), .8, 'old', at, (2.2, h)); broken(s, look, (u0, v1), (u0, v0), 1.4, 3.4, [opening(4.2, 0, 2.2, 3.0)], .8, 'old', at, (3.0, 2.2))
    panes(s, (u0 + 4.5, v1), (u0 + 4.5, v0), [opening(4.2, 0, 4.4, 4.4)], at, 'shade')
    return s


def symeon_ground():
    """The ground of Saint George of the Greeks with Agios Symeon, which stands outside its outline."""
    from shapely.geometry import Polygon
    lay = Lay(OSM['saint-george-of-the-greeks']['o'][0], u='e', along=True); b = lay.wide / 2; es = max(u for u, v in lay.ring if v < -b + 1.5)
    more = Polygon([lay.at(u, v)[:2] for u, v in ((es - 15, -b - 9), (es + 2.6, -b - 9), (es + 2.6, -b + 1), (es - 15, -b + 1))])
    return [(round(x, 1), round(y, 1)) for x, y in Polygon(OSM['saint-george-of-the-greeks']['o'][0]).union(more).exterior.coords[:-1]]


# Saints Peter and Paul (Sinan Pasha Mosque). Counted on five photos from the south-west, the east and inside, and from above: a high nave of five bays and two lower
# aisles under flat roofs; on each long side six heavy piers in two steps, and five flying arches from them to the nave; in the east three round apses with low
# half domes, the middle one higher, and a round window in the gable above it; in the west a door and a tall window; at the south-west corner a round stair turret
# that ends as the stump of a minaret above the roof. The outline in OpenStreetMap is the plot: the church is way/838950737, 29 by 23 m with its piers.
PP_BY = ((OSM['saints-peter-and-paul-2']['at'][0] - OSM['saints-peter-and-paul']['at'][0]) * 111319.49 * math.cos(math.radians(35.124)), (OSM['saints-peter-and-paul-2']['at'][1] - OSM['saints-peter-and-paul']['at'][1]) * 111319.49)
PP = moved(OSM['saints-peter-and-paul-2']['o'][0], PP_BY)
def saints_peter_and_paul():
    lay = Lay(PP, u='e', along=True); at, L, W = lay.at, lay.long, lay.wide; s, look = start('saints-peter-and-paul', 1024)
    out = 2.7; b = W / 2 - out; n = b * .47; w, e = -L / 2 + .3, L / 2 - n + .2; low, H = 11.2, 20.4; bays = 5; step = (e - w) / bays
    for sign in (-1, 1):
        a0, a1 = sorted((sign * (n - .06), sign * b)); s.box(w, e, a0, a1, FOOT, low, 'stone', 'terrace', at)
        panes(s, *edge('s' if sign < 0 else 'n', w, e, -b, b), [opening(step * (k + .5), 4.2, 1.2, 4.4) for k in range(bays)], at)
        for k in range(bays + 1):
            u = w + k * step + (.6 if k == 0 else -.6 if k == bays else 0); v0, v1 = sorted((sign * (b - .04), sign * (b + out))); v2, v3 = sorted((sign * (b - .04), sign * (b + out * .6)))
            s.box(u - .75, u + .75, v0, v1, FOOT, 9.4, 'stone', at=at); s.box(u - .65, u + .65, v2, v3, 9.4, 14.6, 'stone', at=at)
            if k: s.flyer(u, sign * n, sign * (b + out * .3), 17.2, 14.4, 'stone', at, thick=.7, deep=1.3)
    s.box(w, e, -n, n, low - .4, H, 'stone', 'terrace', at)
    for side in 'sn': panes(s, *edge(side, w, e, -n, n), [opening(step * (k + .5), 13.4, 1.3, 4.6) for k in range(bays)], at)
    panes(s, *edge('w', w, e, -n, n), [opening(n, 0, 2.6, 4.8), opening(n, 8.4, 2.4, 6.4)], at, ['door', 'window'])
    for sign in (-1, 1): panes(s, (w, sign * (n + b) / 2 + 1.2), (w, sign * (n + b) / 2 - 1.2), [opening(1.2, 4.6, 1.1, 3.6)], at)
    panes(s, *edge('e', w, e, -n, n), [oval(n, 16.4, 1.9, 1.9, 10)], at)
    apse(s, e - .1, 0, n - .2, 13.6, at, windows=((5.0, 1.2, 4.2),)); mid = (n + b) / 2
    for sign in (-1, 1): apse(s, e - .1, sign * mid, (b - n) / 2 - .15, 8.8, at, corners=5, windows=((3.6, .9, 2.6),))
    x, y = w + 1.0, -b - .9; s.turned([(1.55, FOOT), (1.55, 22.6), (1.85, 22.6), (1.85, 23.3), (1.25, 23.3), (1.25, 24.2), (0, 25.0)], x, y, 'stone', 10, at)   # the stair turret and what is left of the minaret
    return s


# Saint George of the Latins. Counted on six photos from the north, the south and inside, and from above: one nave of four bays without a roof; the north wall stands
# to its full height with four tall windows between buttresses, and so does the apse with three; at the north-west corner the wall rises higher, as a turret; of the
# south and west walls only the foot is left; a low room stands against the north side by the apse.
def saint_george_of_the_latins():
    lay = Lay(OSM['saint-george-of-the-latins']['o'][0], u='e', along=True); at, L, W = lay.at, lay.long, lay.wide; s, look = start('saint-george-of-the-latins')
    w, b = -L / 2, W / 2; depth = 3.3; e = L / 2 - depth; H = 13.2; bays = 4; step = (e - w) / bays
    broken(s, look, (e, b), (w, b), 12.2, H + .4, [opening(step * (k + .5), 4.6, 1.7, 7.2) for k in range(bays)], 1.1, 'stone', at, (H, H + 1.9))
    s.box(w - .3, w + 2.3, b - 2.3, b + .35, FOOT, H + 2.2, 'stone', 'stone', at)                                                  # the corner that rises as a turret
    tip = [(e, -b), (L / 2, -b + depth), (L / 2, b - depth), (e, b)]
    for i in range(3):
        p, q = tip[i], tip[i + 1]; d = math.dist(p, q); broken(s, look, p, q, 11.6, H, [opening(d / 2, 4.6, min(1.7, d * .34), 7.0)], 1.0, 'stone', at, (H if i else 9.0, H), every=3)
    for k in range(bays + 1): u = w + k * step; s.box(u - .6, u + .6, b - .02, b + 1.4, FOOT, 8.6, 'stone', at=at); s.box(u - .5, u + .5, b - .02, b + .8, 8.6, 11.6, 'stone', at=at)
    for x, y in tip[1:3]: s.box(x - .1, x + 1.2, y - .6, y + .6, FOOT, 10.4, 'stone', at=at)
    broken(s, look, (w, -b), (e, -b), 1.0, 3.2, (), 1.0, 'stone', at, (2.6, 9.0), every=3.5); broken(s, look, (w, b - 2.3), (w, -b), 1.4, 4.2, [opening((W - 2.3) / 2 - 1.1, 0, 2.2, 3.4)], 1.0, 'stone', at, (6.0, 2.6))
    s.box(e - 5.2, e - .6, b + .05, b + 3.6, FOOT, 4.4, 'stone', 'terrace', at); panes(s, (e - .6, b + 3.6), (e - 5.2, b + 3.6), [opening(2.3, 1.6, .6, 1.4)], at, 'pane')
    s.filled([(w, -b), (e, -b)] + tip[1:3] + [(e, b), (w, b)], [], lambda x, y: at(x, y, .05), 'earth')
    return s


LANDMARKS.update({'venetian-palace': venetian_palace, 'saint-george-of-the-greeks': saint_george_of_the_greeks, 'saints-peter-and-paul': saints_peter_and_paul, 'saint-george-of-the-latins': saint_george_of_the_latins})
INFO.update({
    'venetian-palace': ('Venetian Palace', 'Ενετικό Παλάτι', 'Venedik Sarayı', 'What is left of the palace of the kings and of the Venetian governors: the front and walls of the yard', 9.2,
                        'Site 78 by 57 m (OpenStreetMap). The front with its three arches, a wing attached to it in the south-east, a chapel and an L-shaped wall at the back of the yard survive; plain arches run behind the front, parallel to it (Wikipedia)',
                        'all heights (front 8.6 m, back walls 5 to 6 m); the place and length of the front (24 m), read from above; the wing of two floors, from a photo; how high the walls of the yard stand. The chapel is left out: its place was not found', WIKI + 'Palazzo_del_Provveditore'),
    'saint-george-of-the-greeks': ('Saint George of the Greeks', 'Άγιος Γεώργιος των Ελλήνων', 'Rum Ortodoks Aziz George Kilisesi', 'Ruin of the Orthodox cathedral of Famagusta, with the small church of Agios Symeon on its south side', 20.2,
                                   'Outline 46 by 23 m (OpenStreetMap)', 'all heights (south wall 13 m, middle apse 19 m); six windows in the south wall and the door in it, counted on photos; how much of the west and north walls stands; the eight pillars, of which only the feet are drawn. Agios Symeon is not in OpenStreetMap: its place (15 by 8 m, against the east half of the south wall) is read from above, its two domes and two apses from photos', 'https://el.wikipedia.org/wiki/%CE%86%CE%B3%CE%B9%CE%BF%CF%82_%CE%93%CE%B5%CF%8E%CF%81%CE%B3%CE%B9%CE%BF%CF%82_%CF%84%CF%89%CE%BD_%CE%95%CE%BB%CE%BB%CE%AE%CE%BD%CF%89%CE%BD_%CE%91%CE%BC%CE%BC%CE%BF%CF%87%CF%8E%CF%83%CF%84%CE%BF%CF%85'),
    'saints-peter-and-paul': ('Saints Peter and Paul (Sinan Pasha Mosque)', 'Άγιοι Πέτρος και Παύλος (Τέμενος Σινάν Πασά)', 'Sinan Paşa Camii', 'Gothic church of the 14th century with flying buttresses, later a mosque', 25,
                              'The building is 29 by 23 m with its piers (OpenStreetMap, way/838950737). The outline of the landmark there is its plot, 50 by 43 m',
                              'all heights (nave 20.4 m, aisles 11.2 m, the stump of the minaret 25 m); five bays, six piers and five flying arches on a side, counted from above and on photos; windows and doors. Seen from above the roof lies about 4 m east of the outline and is turned by about 5 degrees: the model follows the outline. ' + BY_EYE, 'https://ojs.st-andrews.ac.uk/index.php/nsr/article/download/21/17/31'),
    'saint-george-of-the-latins': ('Saint George of the Latins', 'Άγιος Γεώργιος των Λατίνων', 'Latinlerin Aziz George Kilisesi', 'Gothic ruin: the north wall and the apse of a church with one nave', 15.4,
                                   'Outline 22 by 13 m (OpenStreetMap)', 'all heights (walls 13 m, the corner turret 15.4 m); four windows in the north wall and three in the apse, counted on photos; how much of the south and west walls stands; the low room by the apse', 'https://de.wikipedia.org/wiki/St._Georg_der_Lateiner_(Famagusta)'),
})
VIEWS.update({'venetian-palace': ((.95, -.3, .5), (-.6, .8, .8)), 'saint-george-of-the-greeks': ((.5, -.9, .8), (-.6, .8, .8)), 'saints-peter-and-paul': ((-.7, -.75), (.9, .45)), 'saint-george-of-the-latins': ((-.5, -.9), (.6, .85))})
GROUND.update({'saint-george-of-the-greeks': symeon_ground(), 'saints-peter-and-paul': [(round(x, 1), round(y, 1)) for x, y in grow(anticlockwise(PP), .6)]})


# The Franciscan Church. Counted on six photos from the square, the street and inside, and from above: one long nave without a roof; the east end stands high, three
# sides with a tall open window in each, between buttresses; a chapel on the south side kept one wall with a wide pointed arch; a few piers of the nave stand as
# tall stumps; the rest of the walls is low. Which pier stands in which bay could not be read: they are placed evenly.
def franciscan_church():
    lay = Lay(OSM['franciscan-church-famagusta']['o'][0], u='e', along=True); at, L = lay.at, lay.long; s, look = start('franciscan-church-famagusta')
    b = 5.4; depth = 4.0; w, e = -L / 2, L / 2 - depth; H = 12.4; tip = [(e, -b), (L / 2, -b + depth), (L / 2, b - depth), (e, b)]
    for i in range(3):
        p, q = tip[i], tip[i + 1]; d = math.dist(p, q); broken(s, look, p, q, 11.5, H, [opening(d / 2, 3.6, min(1.9, d * .36), 6.6)], 1.0, 'stone', at, (H, H), every=3)
    for x, y in tip: s.box(x - .2, x + 1.2, y - .65, y + .65, FOOT, 10.6, 'stone', at=at)
    broken(s, look, (e - 7.5, -b), (e, -b), 10.6, H, [opening(3.7, 3.6, 1.8, 6.0)], 1.0, 'stone', at, (9.6, H), every=2.5); broken(s, look, (e, b), (e - 7.5, b), 9.8, H, [opening(3.7, 3.6, 1.8, 5.4)], 1.0, 'stone', at, (H, 8.4), every=2.5)
    broken(s, look, (w, -b), (e - 7.5, -b), 1.4, 4.4, [opening(8.0, 0, 1.5, 2.6)], 1.0, 'stone', at, (5.0, 6.0), every=4); broken(s, look, (e - 7.5, b), (w, b), 1.0, 3.6, (), 1.0, 'stone', at, (5.0, 4.0), every=4)
    broken(s, look, (w, b), (w, -b), 4.2, 8.6, [opening(b, 0, 2.2, 3.8)], 1.1, 'stone', at, (4.0, 5.0), every=2.5)
    for u, high in ((w + .4, 10.8), (w + (e - w) * .34, 9.6), (w + (e - w) * .62, 11.2)): s.box(u - .9, u + .9, b - .1, b + 1.7, FOOT, high, 'stone', at=at); s.box(u - .8, u + .8, -b - 1.6, -b + .1, FOOT, high * .6, 'stone', at=at)
    c = w + (e - w) * .55; broken(s, look, (c - 4.5, -b - 5.2), (c + 4.5, -b - 5.2), 5.6, 8.4, (), .9, 'stone', at, (7.6, 6.0), every=3)                 # the chapel on the south side: its outer wall and the arch into it
    s.slab((c + 4.5, -b - 5.2), (c + 4.5, -b - .05), [(0, FOOT), (5.15, FOOT), (5.15, 7.2), (2.6, 8.8), (0, 7.6)], 'stone', .9, [opening(2.6, 0, 3.6, 6.2)], at=at)
    s.filled([(w, -b), (e, -b)] + tip[1:3] + [(e, b), (w, b)], [], lambda x, y: at(x, y, .05), 'earth')
    return s


# The Nestorian Church. Counted on five photos of the west front and the south side, and from above: three aisles, each under its own round roof, the nave higher; three
# round apses in the east; in the west front a pointed door and a round window under the gable of the nave; over the front of the north aisle a belfry wall with two
# arches and a third above them; lancet windows in the south wall. One floor. The body is the square part of the outline; the low annex in the west is left out.
NESTORIAN = [(-1.0, -13.7), (16.0, -3.6), (5.1, 13.7), (-11.9, 3.6)]
def nestorian_church():
    s = church(NESTORIAN, 'nestorian-church', aisles=3, roof='vault', apse='e', belfry=None, wall='stone', high=10.2, bays=3, lean='terrace', cover='terrace', rise=.42)
    lay = Lay(NESTORIAN, u='e', along=True); at, L, b = lay.at, lay.long, lay.wide / 2; n = b * .46; ra = b * .4; e, w = L / 2 - ra, -L / 2; low = 10.2 * .66
    for sign in (-1, 1): apse(s, e - .05, sign * (n + b) / 2, (b - n) / 2 - .2, low * .78, at, corners=5, windows=((1.8, .6, 1.5),))
    d = b - n; z = low + (b - n) * .34 - .3                                                                                         # the belfry over the front of the north aisle
    s.slab((w, b), (w, n), [(0, z), (d, z), (d, z + 3.4), (d * .78, z + 3.4), (d * .5, z + 5.6), (d * .22, z + 3.4), (0, z + 3.4)], 'stone', .8, [opening(d * .3, z + .7, d * .26, 2.2, 'round', 3), opening(d * .7, z + .7, d * .26, 2.2, 'round', 3), opening(d * .5, z + 3.5, d * .2, 1.4, 'round', 3)], at=at)
    return s


# The Carmelite Church. Counted on five photos from the west, the south and inside, on Enlart's plan, and from above: one nave without a roof; the west front stands to
# its full height with a pointed door and a tall window; the long walls stand high near the front and lower in the middle, with tall windows; the apse kept its
# vault, which shows white from above; buttresses at the corners.
def carmelite_church():
    lay = Lay(OSM['carmelite-church']['o'][0], u='e', along=True); at, L, W = lay.at, lay.long, lay.wide; s, look = start('carmelite-church')
    b = W / 2 - .9; w, e = -L / 2 + .6, L / 2 - b; H = 14.2
    broken(s, look, (w, b), (w, -b), 12.6, H + 1.2, [opening(b, 0, 2.6, 4.8), opening(b, 6.4, 2.4, 5.2)], 1.3, 'stone', at, (H, H), every=2.5)
    for sign in (-1, 1):
        p, q = ((w, sign * b), (w + 11.5, sign * b)) if sign < 0 else ((w + 11.5, sign * b), (w, sign * b))
        broken(s, look, p, q, 10.5, H, [opening(5.8, 5.0, 1.8, 6.0)], 1.1, 'stone', at, (H, 8.5) if sign < 0 else (8.5, H), every=3)
        p, q = ((w + 11.5, sign * b), (e - 5, sign * b)) if sign < 0 else ((e - 5, sign * b), (w + 11.5, sign * b))
        broken(s, look, p, q, 3.6, 8.5, [opening(math.dist(p, q) / 2, 0, 3.0, 5.2)] if sign > 0 else (), 1.1, 'stone', at, (8.5, 11.5) if sign < 0 else (11.5, 8.5), every=3)
        p, q = ((e - 5, sign * b), (e + .05, sign * b)) if sign < 0 else ((e + .05, sign * b), (e - 5, sign * b))
        broken(s, look, p, q, 11.5, 12.6, [opening(2.5, 5.0, 1.5, 5.0)], 1.1, 'stone', at, (11.5, 12.6) if sign < 0 else (12.6, 11.5), every=3)
        for u in (w + .2, w + 11.5, e - 5, e): s.box(u - .7, u + .7, *sorted((sign * (b - .05), sign * (b + 1.6))), FOOT, 9.6 if u > w + 1 else 12.8, 'stone', at=at)
    for sign in (-1, 1): s.box(w - 1.5, w + .05, *sorted((sign * (b - .9), sign * (b + .7))), FOOT, 13.2, 'stone', at=at)
    apse(s, e, 0, b, 12.6, at, cap='lime', corners=5, windows=((5.0, 1.4, 5.0),), lit='pane')
    s.filled([(w, -b), (e, -b), (e, b), (w, b)], [], lambda x, y: at(x, y, .05), 'earth')
    return s


# The Armenian church (Ganchvor). Counted on six photos from the west, the south and the east: small and whole; one nave under a low stone roof with two slopes; a
# square pier at each corner, as high as the eaves; in the west front a door under a pointed arch and a window above it, a second door in the north; a round apse
# with a half dome in the east. One floor.
def ganchvor_church():
    lay = Lay(OSM['ganchvor-church']['o'][0], u='e', along=True); at, L, W = lay.at, lay.long, lay.wide; s, look = start('ganchvor-church')
    b = W / 2 - .7; ra = b * .78; w, e = -L / 2 + .5, L / 2 - ra; h = 7.4
    s.box(w, e, -b, b, FOOT, h, 'stone', 'terrace', at); s.gable(w, e, -b, b, h, 1.7, 'terrace', 'stone', at, over=.12)
    for su in (w, e):
        for sv in (-1, 1): s.box(su - .7, su + .7, *sorted((sv * (b - .6), sv * (b + .65))), FOOT, h + .25, 'stone', 'terrace', at)
    panes(s, *edge('w', w, e, -b, b), [opening(b, 0, 1.5, 2.3, 'flat'), opening(b, 2.5, 1.5, 1.1), opening(b, 5.0, .8, 1.9)], at, ['door', 'shade', 'window'])
    panes(s, *edge('n', w, e, -b, b), [opening((e - w) * .45, 0, 1.3, 2.4), opening((e - w) * .45, 4.2, .6, 1.4)], at, ['door', 'window']); panes(s, *edge('s', w, e, -b, b), [opening((e - w) * .5, 4.0, .6, 1.5)], at)
    apse(s, e - .05, 0, ra, 5.6, at, corners=6, windows=((2.4, .5, 1.2),))
    return s


# Saint Anne. Counted on five photos from the west and the south-west, on Enlart's plan, and from above: one nave of two bays under a flat roof, with buttresses; an
# apse of three sides; the west front rises above the roof as a belfry wall with two open arches; in it a pointed door, a band of corbels above the door and one
# narrow window. One floor. The outline of the landmark in OpenStreetMap is its yard; the church is way/1422634377, 16 by 8 m.
def saint_anne():
    s = gothic(OSM['saint-anne-famagusta']['o'][0], 'saint-anne-famagusta', bays=2, high=10.6, apse='e', sides=3, doors='w', roof='terrace')
    lay = Lay(OSM['saint-anne-famagusta']['o'][0], u='e', along=True); at, w, b = lay.at, -lay.long / 2, lay.wide / 2; d = b * 1.5; z = 10.6
    s.slab((w + .04, d / 2), (w + .04, -d / 2), [(0, z - .3), (d, z - .3), (d, z + 4.4), (d * .8, z + 4.9), (d * .8, z + 4.3), (d * .2, z + 4.3), (d * .2, z + 4.9), (0, z + 4.4)], 'stone', .9, [opening(d * .32, z + 1.0, d * .2, 2.6), opening(d * .68, z + 1.0, d * .2, 2.6)], at=at)
    s.box(w - .25, w + .02, -b + .4, b - .4, 5.2, 5.6, 'stone', at=at, floor=True)                                                 # the band of corbels above the door
    return s


# The twin churches. Counted on five photos from the west and the east: two plain boxes under flat roofs, side by side, each with one nave and a round apse with a half
# dome in the east. The larger, northern one has a pointed door, a round window above it and a slim turret at its north-west corner; the smaller one has a pointed door,
# a narrow window and a small bell-cote of one arch in the middle of its front. One floor each. OpenStreetMap and Wikipedia do not agree which is which (see the report).
TWIN_BY = ((OSM['twin-churches-2']['at'][0] - OSM['twin-churches']['at'][0]) * 111319.49 * math.cos(math.radians(35.1255)), (OSM['twin-churches-2']['at'][1] - OSM['twin-churches']['at'][1]) * 111319.49)
def twin_churches():
    s, look = start('twin-churches')
    def chapel(ring, high, big):
        lay = Lay(ring, u='e', along=True); at, L, W = lay.at, lay.long, lay.wide; b = W / 2 - .35; ra = b * .8; w, e = -L / 2 + .2, L / 2 - ra
        base(s, [(w, -b), (e, -b), (e, b), (w, b)], at); s.hall(w, e, -b, b, 0, high, 'stone', 'terrace', at, parapet=.5); apse(s, e - .05, 0, ra, high * .7, at, corners=6, windows=((2.6, .55, 1.5),))
        panes(s, *edge('w', w, e, -b, b), [opening(b, 0, 1.8, 3.4), oval(b, high * .68, 1.5, 1.5, 10) if big else opening(b, high * .5, .7, 2.0)], at, ['door', 'window'])
        for side in 'sn': panes(s, *edge(side, w, e, -b, b), [opening(m, high * .45, .7, 2.2) for m in row(0, e - w, 3 if big else 2)], at)
        if big: s.box(w - .3, w + 1.3, b - 1.3, b + .3, FOOT, high + 3.2, 'stone', 'stone', at)
        else: s.slab((w + .02, .9), (w + .02, -.9), [(0, high + .3), (1.8, high + .3), (1.8, high + 2.0), (.9, high + 2.7), (0, high + 2.0)], 'stone', .7, [opening(.9, high + .7, .7, 1.2, 'round', 3)], at=at)
    chapel(OSM['twin-churches']['o'][0], 9.6, True); chapel(moved(OSM['twin-churches-2']['o'][0], TWIN_BY), 8.8, False)
    return s


LANDMARKS.update({'franciscan-church-famagusta': franciscan_church, 'nestorian-church': nestorian_church, 'carmelite-church': carmelite_church, 'ganchvor-church': ganchvor_church, 'saint-anne-famagusta': saint_anne, 'twin-churches': twin_churches})
INFO.update({
    'franciscan-church-famagusta': ('Franciscan Church', 'Ναός των Φραγκισκανών', 'Fransisken Kilisesi', 'Ruin of the church of the Franciscan friary, beside the palace', 12.4,
                                    'Outline 45 by 15 m (OpenStreetMap)', 'all heights (east end 12.4 m); the width of the nave (10.8 m); which pieces stand and how high, from six photos: the east end with three windows, a chapel wall with an arch on the south side, three piers; where along the nave the piers and the chapel stand is a guess', 'https://de.wikipedia.org/wiki/Franziskanerkirche_(Famagusta)'),
    'nestorian-church': ('Nestorian Church (Agios Georgios Exorinos)', 'Άγιος Γεώργιος Εξορινός', 'Nasturi Kilisesi', 'Church of the 14th century with three aisles and a belfry wall on its front', 13.8,
                         'Outline 22 by 27 m with a low annex in the west; the body is 20 by 20 m (OpenStreetMap)', 'all heights (nave 10.2 m, belfry 13.8 m); the three apses and the three arches of the belfry, counted on photos; windows. The annex in the west is left out. ' + BY_EYE, WIKI + 'Nestorian_Church,_Famagusta'),
    'carmelite-church': ('Carmelite Church', 'Ναός των Καρμηλιτών', 'Karmelit Kilisesi', 'Tall Gothic ruin of the church of Saint Mary of Carmel', 15.4,
                         'Outline 34 by 12 m (OpenStreetMap)', 'all heights (west front 14 to 15 m, apse 12.6 m); how much of the long walls stands, from five photos; windows and buttresses; the side chapels of the plan are left out', 'https://de.wikipedia.org/wiki/Karmelitenkirche_(Famagusta)'),
    'ganchvor-church': ('Armenian Church (Ganchvor)', 'Παναγία του Καντσβώρ', 'Ganchvor Manastırı', 'Small church of the Armenian monastery of Ganchvor, built in 1346', 9.1,
                        'Outline 12 by 8 m (OpenStreetMap)', 'all heights (eaves 7.4 m, ridge 9.1 m); doors and windows, from six photos. ' + BY_EYE, WIKI + 'Ganchvor_Monastery'),
    'saint-anne-famagusta': ('Saint Anne', 'Αγία Άννα', 'Azize Anna Kilisesi', 'Gothic church with one nave and a belfry wall of two arches', 15.5,
                             'The church is 16 by 8 m (OpenStreetMap, way/1422634377); way/732111164 is its yard, 35 by 27 m', 'all heights (roof 10.6 m, belfry 15.5 m); two bays and an apse of three sides, from the plan and photos; windows. ' + BY_EYE, 'https://www.undp.org/sites/g/files/zskgke326/files/migration/cy/bee3a3c68d73d426a2f2f46d3caca54185cf02cd6b7a4502b44081b6a6405e63.pdf'),
    'twin-churches': ('Churches of the Templars and the Hospitallers', 'Δίδυμες εκκλησίες Ναϊτών και Ιωαννιτών', 'İkiz Kiliseler', 'Two small medieval churches side by side', 12.8,
                      'Outlines 20 by 7 m and 14 by 6 m (OpenStreetMap, way/396560040 and way/396560020)', 'all heights (9.6 and 8.8 m, the turret 12.8 m); doors, windows, the turret and the bell-cote, from five photos; the arch between the two is left out. ' + BY_EYE, 'https://www.visitncy.com/discover/twin-churches/'),
})
VIEWS.update({'franciscan-church-famagusta': ((.4, -.95, .8), (-.5, .9, .8)), 'nestorian-church': ((-.9, -.5), (.8, .6)), 'carmelite-church': ((-.8, -.6), (.7, .75)), 'ganchvor-church': ((-.85, -.55), (.8, .6)), 'saint-anne-famagusta': ((-.9, -.45), (.7, .7)), 'twin-churches': ((-.9, -.45), (.8, .6))})
GROUND.update({'nestorian-church': [(round(x, 1), round(y, 1)) for x, y in OSM['nestorian-church']['o'][0]]})
HIDE.update({'twin-churches': [[(round(x, 1), round(y, 1)) for x, y in moved(OSM['twin-churches-2']['o'][0], TWIN_BY)]], 'saint-anne-famagusta': []})


# ---------- task L7: the ancient cities. Salamis, Kourion, Soloi, Paphos ----------
# What stands, stands: nothing is built up again. The buildings of one city are of one stone (`stone=` in `start`). Every place and height that is not from OpenStreetMap
# was read by eye from the satellite picture (`tests/cyprus-3d/above.js`) and from photos, and the cards say so.
def hall_of(s, look, at, turn, u0, u1, v0, v1, high, **more):
    """A hall of a ruin between u0 and u1, v0 and v1 of the frame `at`, which is turned by `turn` degrees: `room` with round arches and thick walls."""
    x, y, _ = at((u0 + u1) / 2, (v0 + v1) / 2); room(s, look, Frame(x, y, turn), u1 - u0, v1 - v0, high, **{'foot': FOOT, 'kind': 'round', 'thick': 1.1, **more})


def apart(a, b):
    """Metres east and north from the anchor of b to the anchor of a."""
    return ((OSM[a]['at'][0] - OSM[b]['at'][0]) * 111319.49 * math.cos(math.radians(OSM[b]['at'][1])), (OSM[a]['at'][1] - OSM[b]['at'][1]) * 111319.49)


# The gymnasium of Salamis with its baths. Counted from above (shadows of the columns) and on three photos from the south-west and from inside the yard: a yard of about 48 by
# 35 m with a row of marble columns on each side; about 17 stand on the west side, about 10 on the north, about 12 on the south, about 8 taller ones on the east, in front
# of a paved walk. Behind that walk the baths: roofless halls of stone, the walls as high as the tall columns or higher, round arches in them; an apse at the east end of
# the middle hall; three tall wall stumps north of the north hall. A half-round latrine at the south-west corner, low rooms along the north and the south. No floors, no domes.
def salamis_gymnasium():
    s, look = start('salamis-gymnasium', stone='salamis'); T = -19.6; at = Frame(0, 0, T); W, E, S, N = -58.5, -10.0, -13.5, 22.0
    pillars(s, look, (W, S + 1.5), (W, N - 1.5), 17, .3, 4.8, .9, 'marble', at)
    pillars(s, look, (W + 3, N), (E - 3, N), 16, .3, 4.8, .65, 'marble', at, gone=.15)
    pillars(s, look, (W + 3, S), (E - 3, S), 16, .3, 4.8, .75, 'marble', at, gone=.1)
    pillars(s, look, (E, S - 1), (E, N + 1), 13, .42, 7.4, .7, 'marble', at, gone=.1)
    footings(s, look, [((W, S), (E, S), .22), ((E, S - 2), (E, N + 2), .3), ((E, N), (W, N), .22), ((W, N), (W, S), .22)], thick=1.3, wall='pale', at=at)
    footings(s, look, [((W - 5, S - 5), (W - 5, N + 1), 1.5), ((W - 5, N + 1), (-47, N + 1), 1.2)], thick=.9, wall='old', at=at)                   # the back walls of the west and north walks
    s.box(-8.6, -.4, -29, 32, FOOT, .12, 'old', 'marble', at)                                                                                       # the paved walk before the baths
    B = lambda u0, u1, v0, v1, h, **m: hall_of(s, look, at, T, u0, u1, v0, v1, h, **m)
    B(.3, 10.2, -3, 11.5, 7.6, holes={'w': [(.28, 0, 1.9, 3.8), (.72, 0, 1.9, 3.8)], 'e': [(.5, 0, 2.2, 4.2)]})                                    # the cold room behind the walk
    B(.3, 11, 12.1, 27, 6.2, holes={'w': [(.5, 0, 1.8, 3.4)], 's': [(.5, 0, 1.6, 3.0)]}); B(.3, 11, -19, -3.6, 6.2, holes={'w': [(.5, 0, 1.8, 3.4)]})   # a sweating room on each side of it
    B(10.8, 20, -3, 11.5, 7.0, holes={'e': [(.5, 0, 2.4, 4.4)], 'n': [(.5, 0, 1.6, 3.2)]})
    B(20.6, 50, -6, 10.5, 8.6, broken=.3, holes={'s': [(.2, 0, 2.2, 4.0), (.62, 0, 2.2, 4.0)], 'n': [(.3, 2.6, 1.6, 2.6), (.7, 2.6, 1.6, 2.6)]})   # the hot hall in the middle
    apse(s, 50.2, 2.25, 5.4, 6.4, at, 'old', dome=False)
    B(14, 50, 11.1, 24, 6.4, holes={'n': [(.25, 0, 2.0, 3.6), (.75, 0, 2.0, 3.6)], 'w': [(.5, 0, 1.8, 3.4)]})                                       # the north hall
    for u in (31, 39, 47): broken(s, look, (u, 24.4), (u, 37), 5.2, 8.0, (), 1.5, 'old', at, ends=(7.6, 3.0))                                     # three wall stumps north of it
    B(11.6, 46, -22, -6.6, 7.4, holes={'s': [(.2, 0, 2.0, 3.6), (.5, 2.4, 1.6, 2.4), (.8, 0, 2.0, 3.6)], 'e': [(.5, 0, 2.2, 4.0)]})                # the south hall
    broken(s, look, (12.6, -13.2), (45, -13.2), 3.0, 6.2, [opening(8, 0, 2.2, 3.8, 'round'), opening(22, 0, 2.2, 3.8, 'round')], 1.0, 'old', at)
    B(50.8, 64, -22, 24, 2.6, broken=.6, thick=.9)                                                                                                  # the stoke rooms in the east: low walls
    B(-8.6, 1.4, 32.6, 41, 3.2, broken=.5, thick=.9); B(-10, -.3, -38, -29.6, 3.0, broken=.5, thick=.9)                                             # a room with a pool at each end of the walk
    footings(s, look, [((-45, 28), (-10, 28)), ((-45, 39), (-10, 39)), ((-45, 28), (-45, 39)), ((-36, 28), (-36, 39)), ((-27, 28), (-27, 39)), ((-18, 28), (-18, 39)), ((-10, 28), (-10, 39))], (1.4, 2.8), .8, 'old', at)   # rooms north of the yard
    footings(s, look, [((-48, -20), (-12, -20)), ((-48, -32), (-12, -32)), ((-48, -20), (-48, -32)), ((-40, -20), (-40, -32)), ((-31, -20), (-31, -32)), ((-22, -20), (-22, -32)), ((-12, -20), (-12, -32))], (1.2, 2.4), .8, 'old', at)   # and south of it
    s.turned([(9.2, FOOT), (9.2, 1.7), (8.5, 1.7), (8.5, .2)], -56, -27, 'old', 10, at, start=170, sweep=190)                                       # the half-round latrine
    for a in range(190, 360, 28): s.turned([(.3, -2), (.28, look.r.uniform(.5, 2.6))], -56 + 5.4 * math.cos(math.radians(a)), -27 + 5.4 * math.sin(math.radians(a)), 'marble', 6, at)
    return s


# The theatre of Salamis. Counted from above and on two photos (from the stage and along the seats): a half circle on level ground, held by walls at both ends; the lower
# rows of pale stone were laid again (Wikipedia: 18 rows; four steps are drawn for them), above them the rubble that the lost rows lay on (three steps are drawn); stairways
# between the wedges; of the stage building only the foot is left. No arches stand.
def salamis_theatre():
    s, look, at = theatre('salamis-theatre', (-6.0, 4.0), -44.5, 13.8, 7, 34.3, run=2.2, rise=1.25, stairs=(3, 7, 11, 15, 18, 22, 26), walk=1.8, rim=.5, edge=6.0, stage=(8.0, 21.0, 1.0), stone='salamis', rough=3, back='rubble')
    footings(s, look, [((-14.5, -24), (-14.5, 24), 1.6), ((-14.5, -24), (-8.6, -24)), ((-14.5, 24), (-8.6, 24)), ((-14.5, -8), (-8.6, -8)), ((-14.5, 8), (-8.6, 8))], (.8, 1.8), .9, 'old', at)       # what is left of the wall behind the stage
    return s


# The stadium and amphitheatre of Salamis. From above almost nothing shows but scrub: a long hollow between two low banks, and one line of stone, about 40 m long, on its north
# side near the east end. No photo that surely shows it was found. Drawn: the two banks as earth, three steps of seats where the stone shows. Nothing else stands.
def salamis_amphitheatre():
    lay = Lay(OSM['salamis-amphitheatre']['o'][0]); s, look = start('salamis-amphitheatre', stone='salamis'); at, L, W = lay.at, lay.long / 2, lay.wide / 2
    for sign in (-1, 1):
        line = [(-L, 0), (-L + 6, 1.2), (L - 6, 1.2), (L, 0)]; n = 12; top = [(-L + 2 * L * i / n, (0 if i in (0, n) else look.r.uniform(1.1, 2.1))) for i in range(n + 1)]
        for (ua, za), (ub, zb) in zip(top, top[1:]):                                                                                                  # a bank: up from outside, down into the hollow
            ridge, out_, in_ = sign * (W - 5.5), sign * W, sign * (W - 10.5)
            s.face([at(ua, out_, -1.5), at(ub, out_, -1.5), at(ub, ridge, zb), at(ua, ridge, za)][::sign], 'earth'); s.face([at(ua, ridge, za), at(ub, ridge, zb), at(ub, in_, -1.5), at(ua, in_, -1.5)][::sign], 'earth')
    for k in range(3): s.box(30, 72, W - 10.5 + k * 1.3, W - 10.5 + (k + 1) * 1.3 + (2.5 if k == 2 else 0), FOOT, .5 + k * .55, 'pale', at=at)       # the seats that show
    for u in (30, 72): s.face([at(u, W - 10.5, .5), at(u, W - 5.3, 2.1), at(u, W - 5.3, -1.5), at(u, W - 10.5, -1.5)][::(1 if u > 50 else -1)], 'rubble')
    return s


# The agora of Salamis and the temple of Zeus. From above: a long field of scrub with a line of stone along each long side, where the columns stood; stumps show along the
# west side. One photo shows the temple: a high platform of large blocks with wide steps. Drawn: the two lines, stumps of columns (not counted: one place in two is left
# empty), and the platform at the south end, in the same file (its outline in OpenStreetMap is `salamis-agora-2`).
def salamis_agora():
    lay = Lay(OSM['salamis-agora']['o'][0]); s, look = start('salamis-agora', stone='salamis'); at, L, W = lay.at, lay.long / 2, lay.wide / 2
    for sign in (-1, 1):
        v = sign * (W - 4.5); footings(s, look, [((-L + 2, v), (L - 2, v), .35)], thick=1.5, wall='pale', at=at); pillars(s, look, (-L + 4, v), (L - 4, v), 44, .6, 8, 0, 'old', at, gone=.5, low=(.4, 2.4), corners=7)
        footings(s, look, [((-L + 2, sign * W), (-L / 3, sign * W)), ((L / 4, sign * W), (L - 2, sign * W))], (.4, .9), 1.0, 'rubble', at)             # pieces of the back walls of the two walks
    footings(s, look, [((-L, -W), (-L, W), .6)], thick=1.2, wall='rubble', at=at)
    salamis_temple(s, look)
    return s


def salamis_temple(s, look):
    """The platform of the temple of Zeus, into the file of the agora: it stands at the south end, 125 m from the anchor, on ground that is level."""
    e, n = apart('salamis-agora-2', 'salamis-agora'); lay = Lay(OSM['salamis-agora-2']['o'][0]); at = Frame(e + 2.5, n + 1.5, lay.turn + 90)        # u runs from the steps in the north to the back
    s.box(-14, 14, -11, 11, FOOT, 2.4, 'pale', 'terrace', at); steps(s, (-18, 8), (-18, -8), 3.98, 2.4, 6, 'pale', at)                                # 28 by 22 m: the measure of the source
    footings(s, look, [((-1, -8), (12.5, -8)), ((12.5, -8), (12.5, 8)), ((12.5, 8), (-1, 8)), ((-1, -8), (-1, 8), 2.8)], (2.9, 3.6), 1.1, 'pale', at, foot=2.3)   # the foot of the room of the god
    for z_, v in ((2.4, -9.5), (2.4, 9.5)): s.turned([(.55, 2.3), (.55, 2.4 + look.r.uniform(.4, 1.0))], -11, v, 'old', 7, at)


LANDMARKS.update({'salamis-gymnasium': salamis_gymnasium, 'salamis-theatre': salamis_theatre, 'salamis-amphitheatre': salamis_amphitheatre, 'salamis-agora': salamis_agora})
SALAMIS_TOPOS = 'https://topostext.org/place/352339PSal'                                                # the text of the Princeton Encyclopedia of Classical Sites
SALAMIS_QUAKE = 'https://deadseaquake.info/EarthquakeCatalogOfTheDeadSea/Sites/Archaeo/Salamis.html'
SALAMIS_VISIT = 'https://www.visitncy.com/discover/salamis-ruins/'
SOLI_LEFKE = 'https://lefkebelediyesi.com/en/gezilecek-yerler/soli-antik-kenti/'                              # the municipality of Lefka / Lefke
PAPHOS_DOA = 'https://www.culture.gov.cy/dmculture/DA/DA.NSF/All/59FFC9310818070EC225719B003A2EB8?OpenDocument'  # the Department of Antiquities on Nea Paphos
INFO.update({
    'salamis-gymnasium': ('Gymnasium of Salamis', 'Γυμνάσιο Σαλαμίνας', 'Salamis Gymnasionu', 'Ruin of the Roman gymnasium and its baths: a yard with marble columns on four sides, and roofless halls east of it', 8.6,
                          'Outline 130 by 82 m (OpenStreetMap)', 'all heights (columns of the yard 4.8 m, those of the east walk 7.4 m, the walls of the baths 6 to 8.6 m); the yard, about 48 by 35 m, and the place of every hall, read from above; how many columns stand (about 17, 10, 12 and 8 by their shadows) and which are stumps; the arches in the walls; the low rooms north and south of the yard. Pools, statues and the mosaics in the niches are left out', SALAMIS_TOPOS),
    'salamis-theatre': ('Theatre of Salamis', 'Θέατρο Σαλαμίνας', 'Salamis Tiyatrosu', 'Roman theatre on level ground: the lower rows of seats were laid again, the rubble of the upper ones rises behind them', 9.8,
                        'The outline is a half circle of 34 m radius round an orchestra of 14 m (OpenStreetMap)', 'the height (9.8 m) and the height of the walls at both ends; how far up the seats were laid again; the stairways; the foot of the stage. Every third row of seats is drawn, the others are painted on', SALAMIS_TOPOS),
    'salamis-amphitheatre': ('Stadium and Amphitheatre of Salamis', 'Στάδιο και Αμφιθέατρο Σαλαμίνας', 'Salamis Stadyumu ve Amfitiyatrosu', 'A long hollow between the gymnasium and the theatre, overgrown: two low banks and a few rows of stone', 2.1,
                             'Outline 162 by 34 m (OpenStreetMap)', 'nearly all of it: the two banks and their height (1 to 2 m), and the three steps of seats, about 40 m long, where stone shows from above on the north side (the source speaks of eight rows there). No photo of it was found', SALAMIS_QUAKE),
    'salamis-agora': ('Agora of Salamis', 'Αγορά Σαλαμίνας', 'Salamis Agorası', 'The long market place of the Roman city: two lines of column stumps, and the platform of the temple of Zeus at its south end', 3.4,
                      'Outline of the market place 200 by 44 m, of the temple 44 by 47 m (OpenStreetMap)', 'the stumps of the columns: their number, their places and their heights (0.4 to 2.4 m, on the platform up to 3.4 m); the platform of the temple, drawn 28 by 22 m as the source gives it and 2.4 m high (from above it looks smaller, about 22 by 16 m), and its steps, from one photo. A column that may stand in the market place was not found from above and is left out', SALAMIS_TOPOS),
})
VIEWS.update({'salamis-gymnasium': ((-.6, -.85, .6), (.75, .7, .6)), 'salamis-theatre': ((-.8, .7, .8), (.9, -.5, .8)), 'salamis-amphitheatre': ((.3, -.95, .35), (-.5, .9, .35)), 'salamis-agora': ((-.9, -.45, .3), (.9, .4, .3))})
HIDE.update({'salamis-agora': [part('salamis-agora-2', 'salamis-agora')]})


# The House of Eustolios at Kourion. Counted from above and on three photos from inside: one large pale roof in two long bands with a strip of glass between them, on
# red-brown frames; under it low walls, floors with mosaics, and raised walks for visitors with red rails. No walls close the sides.
def kourion_eustolios():
    s, look, lay = shelter(OSM['kourion-eustolios']['o'][0], 'kourion-eustolios', 5.2, posts=6.5, roof='roofing', frame='rust', pitch=.1, stone='kourion'); at = Frame(0, 0, -24.5)
    footings(s, look, [((-24, -6), (24, -6)), ((-24, 6), (-8, 6)), ((-8, -18), (-8, 22)), ((8, -20), (8, 14)), ((-8, 14), (24, 14)), ((-24, -6), (-24, 6)), ((8, 2), (26, 2)), ((18, -20), (18, 2))], (.5, 1.4), .7, 'pale', at)
    s.box(-6.5, 6.5, -4.5, 4.5, FOOT, .12, 'pale', 'mosaic', at); s.box(9.5, 16.5, 4, 12, FOOT, .12, 'pale', 'mosaic', at)
    for p, q in (((-26, -14), (26, -14)), ((26, -14), (26, 18))): footings(s, look, [(p, q, 1.5)], thick=1.6, wall='rust', at=at, foot=1.2)   # the raised walk
    return s


# The bishop's basilica of Kourion. Counted from above and on four photos: floors and low walls; two rows of column feet along the nave; two columns were put up again;
# the apse at the east end is a low curve. The outline in OpenStreetMap (30 by 17 m) is the nave and its aisles only: the baptistery and the yards north-west of it are not in the model.
def kourion_basilica():
    lay = Lay(OSM['kourion-basilica']['o'][0], u='e', along=True); s, look = start('kourion-basilica', stone='kourion'); at, L, W = lay.at, lay.long / 2, lay.wide / 2
    footings(s, look, [((-L, -W), (L - 3, -W)), ((-L, W), (L - 3, W)), ((-L, -W), (-L, W), .7), ((L - 3, -W), (L - 3, -3.6)), ((L - 3, W), (L - 3, 3.6))], (.6, 1.5), .9, 'pale', at)
    s.turned([(3.9, FOOT), (3.9, 1.3), (3.2, 1.3), (3.2, .1)], L - 3.4, 0, 'pale', 8, at, start=-90, sweep=180)
    for sign in (-1, 1):
        footings(s, look, [((-L + 1, sign * 3.6), (L - 3, sign * 3.6), .3)], thick=.9, wall='pale', at=at)
        pillars(s, look, (-L + 3, sign * 3.6), (L - 5, sign * 3.6), 10, .3, 4.2, .0, 'granite', at, gone=.3, low=(.3, 1.2))
    for u, v in ((L - 7.5, 3.6), (L - 10.5, -3.6)): pillars(s, look, (u, v), (u, v), 1, .32, 4.2, 1, 'granite', at)
    s.box(-L + 1, L - 4, -3.0, 3.0, FOOT, .08, 'pale', 'terrace', at)
    return s


# The agora of Kourion. OpenStreetMap has a point only, so everything is placed by eye from above: an open square; along its south-east side two long parallel lines, taken for the
# foot of a walk with columns and its back wall; north-east of the square a block of rooms with walls that throw shadows, taken for the baths and the water house; a short row
# of columns north-east of them. Which room is which could not be told. Two photos of the site show low walls and a few standing columns, no arches, no roofs.
AGORA = Frame(0, 0, 25.9)
def kourion_agora():
    s, look = start('kourion-agora', stone='kourion'); at = AGORA
    footings(s, look, [((-12, -17), (20, -17), .3), ((-12, -20.5), (20, -20.5), 1.3)], thick=1.0, wall='pale', at=at)
    pillars(s, look, (-11, -17), (19, -17), 14, .32, 4.4, .45, 'marble', at, gone=.2, low=(.3, 1.4))
    for v in (8, 13, 18, 23, 28, 33): footings(s, look, [((5, v), (22, v))], (1.2, 3.0), .9, 'pale', at)
    footings(s, look, [((5, 8), (5, 40)), ((22, 8), (22, 33)), ((13.5, 8), (13.5, 28)), ((5, 40), (16, 40)), ((-3, 20), (5, 20)), ((-3, 20), (-3, 33)), ((-3, 33), (5, 33))], (1.4, 3.2), .9, 'pale', at)
    s.turned([(3.4, FOOT), (3.4, 2.4), (2.8, 2.4), (2.8, .2)], 22, 20.5, 'pale', 8, at, start=-90, sweep=180)                                    # a round end towards the north-east
    pillars(s, look, (18, 32.5), (30, 32.5), 6, .28, 3.6, .8, 'marble', at)
    footings(s, look, [((-30, 0), (-30, 38), .5), ((-30, 38), (-6, 38), .5), ((-30, 0), (-14, 0), .5)], thick=.8, wall='pale', at=at)             # the edges of the square
    return s


# The stadium of Kourion. Counted on six photos and from above: a track about 20 m wide inside a long ring of large blocks, round at the west end, with a gap in the middle of
# each long side; the ring is low (one to three courses); on one stretch seven rows of seats were built up again. Where that stretch is could not be read from above.
def kourion_stadium():
    s, look = start('kourion-stadium', stone='kourion'); ring = anticlockwise(OSM['kourion-stadium']['o'][0]); lay = Lay(ring); at = lay.at
    s.prism(ring, FOOT, 1.3, 'pale', holes=[inset(ring, 2.6)]); s.prism(inset(ring, 2.62), FOOT, .75, 'pale', holes=[inset(ring, 5.4)]); s.prism(inset(ring, 5.42), FOOT, .3, 'pale', holes=[inset(ring, 6.6)])
    w = lay.wide / 2; steps(s, (16, w - .4), (-6, w - .4), -5.2, 2.9, 7, 'pale', at)
    return s


# The temple of Apollo Hylates. Counted on three photos from the front and the side, and from above: a platform with a flight of steps as wide as its front, which looks
# south-south-west; of four columns in the front the two on the left stand again, with their beam and a corner of the gable over them; the wall of the room behind them
# stands high on that side and low on the others. No roof.
def apollo_hylates():
    lay = Lay(OSM['apollo-hylates-temple']['o'][0], u='s', along=True); s, look = start('apollo-hylates-temple', stone='kourion'); at = lay.at; P = 1.7; a, b, w = -6.6, 4.2, 4.1     # u runs from the back to the front
    s.box(a, b, -w, w, FOOT, P, 'pale', 'terrace', at); steps(s, (b + 3.6, -w), (b + 3.6, w), 3.58, P, 8, 'pale', at)
    side = 1 if lay.corner('w')[1] > 0 else -1                                                                                                     # the side that looks west: the one that stands high
    H = 5.6
    for i, v in enumerate(row(-w + .2, w - .2, 4)):
        up = (v * side > 0); s.turned([(.36, P), (.31, P + (H if up else look.r.uniform(.3, .9)) * .9)] + ([(.5, P + H * .97), (.5, P + H)] if up else []), b - .7, v, 'pale', 8, at)
    v0, v1 = sorted((side * .7, side * (w - .02)))
    s.box(b - 1.15, b - .25, v0, v1, P + H, P + H + .8, 'pale', at=at, floor=True)                                                                 # the beam, and the corner of the gable on it
    s.prism([(v0, P + H + .8), (v1, P + H + .8), (v0 if side > 0 else v1, P + H + 1.9)], b - 1.1, b - .3, 'pale', at=lambda v, z, u: at(u, v, z), floor=True)
    broken(s, look, (b - 2.6, side * (w - .1)), (a + .1, side * (w - .1)), 2.2, H + .6, (), .7, 'pale', at, ends=(H + .7, 1.6), foot=P - .05) if side < 0 else broken(s, look, (a + .1, side * (w - .1)), (b - 2.6, side * (w - .1)), 2.2, H + .6, (), .7, 'pale', at, ends=(1.6, H + .7), foot=P - .05)
    footings(s, look, [((a + .5, -side * (w - .5)), (b - 2.6, -side * (w - .5))), ((a + .5, -w + .5), (a + .5, w - .5)), ((b - 2.6, -w + .5), (b - 2.6, -1.0), P + 2.2), ((b - 2.6, 1.0), (b - 2.6, w - .5), P + 1.4)], (P + .6, P + 1.6), .7, 'pale', at, foot=P - .05)
    return s


LANDMARKS.update({'kourion-eustolios': kourion_eustolios, 'kourion-basilica': kourion_basilica, 'kourion-agora': kourion_agora, 'kourion-stadium': kourion_stadium, 'apollo-hylates-temple': apollo_hylates})
KOURION_DOA = 'https://www.culture.gov.cy/dmculture/da/da.nsf/All/CB2E60AEDED0A248C225719B0038B505'             # the page of the Department of Antiquities on Kourion
INFO.update({
    'kourion-eustolios': ('House of Eustolios', 'Οικία Ευστολίου', 'Eustolios Evi', 'A large shelter over the mosaic floors of a late Roman house with its own baths', 7.5,
                          'Outline of the roof 61 by 46 m (OpenStreetMap)', 'the height of the roof (5.2 m at its edge, 7.5 m in the middle) and its slope; the posts; the low walls, the two floors with mosaics and the raised walk under it, which only stand for what is there', KOURION_DOA),
    'kourion-basilica': ('Basilica of Kourion', 'Βασιλική Κουρίου', 'Kourion Bazilikası', "Ruin of the bishop's church of Kourion: low walls, the feet of two rows of columns, the apse", 4.2,
                         'Outline 30 by 17 m (OpenStreetMap): the nave and its aisles. The baptistery and the yards north-west of it are not in the model', 'all heights (walls 0.6 to 1.5 m, the two columns that stand 4.2 m); which columns stand and how many feet are left; the apse', KOURION_DOA),
    'kourion-agora': ('Agora of Kourion', 'Αγορά Κουρίου', 'Kourion Agorası', 'The Roman market place with a row of columns, and the rooms of the baths and the water house (nymphaeum) beside it', 4.4,
                      'A point only (OpenStreetMap). The model covers about 60 by 65 m round it', 'everything: the lines of walls and the rows of columns were placed by eye from above, their heights (walls 1.2 to 3.2 m, columns 3.6 and 4.4 m) are estimates, and which rooms are the baths and which the water house could not be told', KOURION_DOA),
    'kourion-stadium': ('Stadium of Kourion', 'Στάδιο Κουρίου', 'Kourion Stadyumu', 'A long track inside a low ring of large stone blocks, round at its west end', 2.9,
                        'Outline 246 by 34 m (OpenStreetMap)', 'the height of the ring (0.3 to 1.3 m in three steps); the seven rows of seats that were built up again, 22 m long and 2.9 m high: where they stand along the ring is a guess. The gaps in the middle of the long sides are left out', KOURION_DOA),
    'apollo-hylates-temple': ('Temple of Apollo Hylates', 'Ναός του Απόλλωνα Υλάτη', 'Apollon Hylates Tapınağı', 'Small temple on a platform with steps; a corner of its front with two columns was put up again', 9.2,
                              'Outline 16 by 12 m (OpenStreetMap). The platform in it is drawn 11 by 8 m', 'all heights (platform 1.7 m, columns 5.6 m, the corner of the gable 9.2 m); the eight steps; how much of the walls stands', KOURION_DOA),
})
VIEWS.update({'kourion-eustolios': ((.2, -1.0, .7), (-.7, .75, .7)), 'kourion-agora': ((.2, -1.0, .6), (-.8, .6, .6)), 'kourion-stadium': ((-.3, -.95, .3), (.9, .45, .3)), 'apollo-hylates-temple': ((-.75, -.8), (.9, -.1))})
GROUND.update({'kourion-agora': [tuple(round(c, 1) for c in AGORA(u, v)[:2]) for u, v in ((-31, -22), (32, -22), (32, 42), (-31, 42))]})


# The theatre of Soloi. Counted from above and on one photo from the west end: a half circle of seats in the slope of a hill, open to the north, to the sea; the rows
# were rebuilt up to a walk (17 rows; six steps are drawn for them); stairways between the wedges; above the walk the slope goes on up to an outer wall; a low modern platform
# stands where the stage was. The ground of the map is nearly level here, so a bank of earth is drawn behind the outer wall for the hill. Seen from above the theatre lies about 12 m north of its outline in OpenStreetMap: the model follows the outline.
def soli_theatre():
    s, look, at = theatre('soli-theatre', (1.4, 6.1), -105.5, 8.5, 6, 30.9, run=2.0, rise=1.2, stairs=(4, 9, 14, 15, 20, 25), walk=2.0, rim=1.0, edge=10.4, stage=(6.0, 15.0, .8), stone='soli', back='rubble', z=-1.0, bank='earth')
    return s


# The basilica of Soloi. Counted from above and on two photos from inside: one large white roof, a little higher along its middle, on posts, open on all sides; under it
# low walls, the feet of two rows of columns, floors with mosaics, the apse at the east end, and raised walks for visitors.
def soli_basilica():
    s, look, lay = shelter(OSM['soli-basilica']['o'][0], 'soli-basilica', 6.0, posts=6.0, roof='roofing', frame='wood', pitch=.1, stone='soli'); at = Frame(0, 0, -31)
    footings(s, look, [((-34, -12), (30, -12)), ((-34, 12), (30, 12)), ((-34, -12), (-34, 12)), ((30, -12), (30, -6)), ((30, 12), (30, 6)), ((-22, -12), (-22, 12), .6)], (.6, 1.6), .9, 'old', at)
    s.turned([(6.2, FOOT), (6.2, 1.6), (5.5, 1.6), (5.5, .1)], 30, 0, 'old', 8, at, start=-90, sweep=180)
    for sign in (-1, 1): pillars(s, look, (-19, sign * 5.5), (27, sign * 5.5), 6, .55, 4, 0, 'old', at, low=(.5, 1.3), corners=7)
    s.box(-20, 28, -4.6, 4.6, FOOT, .1, 'old', 'mosaic', at); footings(s, look, [((-36, -15.5), (32, -15.5), 1.3)], thick=1.5, wall='wood', at=at, foot=1.0)
    return s


LANDMARKS.update({'soli-theatre': soli_theatre, 'soli-basilica': soli_basilica})
INFO.update({
    'soli-theatre': ('Theatre of Soloi', 'Θέατρο Σόλων', 'Soli Tiyatrosu', 'Roman theatre in the slope above the sea: the rows of seats were rebuilt up to the walk', 9.4,
                     'The outline is a half circle of 31 m radius (OpenStreetMap)', 'all heights (the walk 7.7 m above the orchestra, the outer wall 10.4 m above it); the radius of the orchestra (8.5 m); the stairways; the foot of the stage. Every third row of seats is drawn, the others are painted on. The bank of earth behind the outer wall stands for the hill, which the ground of the map does not show. Seen from above the theatre lies about 12 m north of the outline: the model follows the outline', SOLI_LEFKE),
    'soli-basilica': ('Basilica of Soloi', 'Βασιλική Σόλων', 'Soli Bazilikası', 'A large roof on posts over the mosaic floors and low walls of an early Christian basilica', 8.2,
                      'Outline of the roof 77 by 44 m (OpenStreetMap)', 'the height of the roof (6 m at its edge, 8.2 m along the middle) and its posts; the low walls, the feet of the columns, the apse and the raised walk under it, which only stand for what is there', SOLI_LEFKE),
})
VIEWS.update({'soli-theatre': ((.3, .95, .8), (-.8, -.6, .8)), 'soli-basilica': ((-.2, -1.0, .7), (.8, .6, .7))})


# Tomb 3 of the Tombs of the Kings. Counted on three photos and from above: a square yard cut down into the rock, open to the sky, about 4 by 5 m, with a walk round it under
# the rock; three Doric columns on a side between corner piers carry a beam with a Doric frieze; doors to the burial rooms open in the back walls of the walk; steps lead
# down from the west. The ground of the map has no holes, so the yard is drawn raised: its floor lies at ground level and the rock stands round it.
def tombs_of_the_kings():
    s, look = start('tombs-of-the-kings', stone='paphos'); at = Frame(-3.0, -.5, 0); H, B = 3.4, 2.6; cu, cv, wu, wv = 2.2, 2.7, 4.6, 5.1                 # the yard and the walk round it, as half widths
    yard = [(-cu, -cv), (cu, -cv), (cu, cv), (-cu, cv)]; walk = [(-wu, -wv), (wu, -wv), (wu, wv), (-wu, wv)]; rock = [(-wu - 1.6, -wv - 1.6), (wu + 1.6, -wv - 1.6), (wu + 1.6, wv + 1.6), (-wu - 1.6, wv + 1.6)]
    s.prism(rock, FOOT, H, 'rock', holes=[walk], at=at); s.prism(walk, B, H, 'rock', holes=[yard], at=at, floor=True); s.filled(walk, [], lambda x, y: at(x, y, .06), 'rock')
    for i in range(4):
        p, q = yard[i], yard[(i + 1) % 4]; s.box(p[0] - .28, p[0] + .28, p[1] - .28, p[1] + .28, .06, B, 'rock', at=at)
        for t in (.25, .5, .75): s.turned([(.27, .06), (.22, B - .16), (.33, B - .08), (.33, B)], p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, 'rock', 8, at)
        a, b = walk[i], walk[(i + 1) % 4]; panes(s, b, a, [opening(math.dist(a, b) * t, .06, .8, 1.5, 'flat') for t in (.3, .7)], at, 'pane', out=.03)
    panes(s, (-wu - 1.6, 1.0), (-wu - 1.6, -1.0), [opening(1.0, .06, 1.4, 2.2, 'flat')], at, 'pane')                                                       # the way in, where the steps come down
    return s


# Saranta Kolones. Counted on four photos and a plan shown at the site, and from above: an inner castle round a square yard with a square tower at each corner and a horseshoe
# tower with the gate on the east side; an outer wall with round towers at its corners and towers on its sides, in a ditch; the walls stand a few metres high; inside,
# heavy piers, and two round arches that still stand between them; grey granite columns lie about. No roof, no floor above the ground.
def saranta_kolones():
    s, look = start('saranta-kolones', stone='paphos'); T = -6.3; at = Frame(-.5, 2.0, T); ring = OSM['saranta-kolones']['o'][0]
    corners = [(-36.9, -30.1), (23.9, -36.9), (31.3, 30.1), (-29.4, 36.8)]
    for i in range(4): p, q = corners[i], corners[(i + 1) % 4]; broken(s, look, p, q, 1.6, 3.2, (), 2.2, 'old', every=5); round_tower(s, *p, 3.5, 3.6, wall='old', teeth=False, foot=FOOT)
    for (u, v, w) in ((-41, 2, 5), (41, -4, 6), (0, -41, 4), (0, 39, 4)): x, y, _ = at(u, v); room(s, look, Frame(x, y, T), w * 2, w * 2, 3.4, wall='old', thick=1.4, foot=FOOT, broken=.5)   # the towers on the sides of the outer wall
    R = 17.5
    for side, (p, q) in zip('senw', (((-R, -R), (R, -R)), ((R, -R), (R, R)), ((R, R), (-R, R)), ((-R, R), (-R, -R)))):
        broken(s, look, p, q, 2.2, 4.6, [opening(R, 0, 2.6, 3.6, 'round')] if side == 'e' else (), 3.0, 'old', at, every=4)
    for su in (-1, 1):
        for sv in (-1, 1): x, y, _ = at(su * (R + 1.5), sv * (R + 1.5)); room(s, look, Frame(x, y, T), 8, 8, 5.2, wall='old', thick=1.6, foot=FOOT, broken=.4)
    s.turned([(5.2, FOOT), (5.2, 4.4), (3.6, 4.4), (3.6, .1)], R + 1.5, 0, 'old', 10, at, start=-90, sweep=180)                                           # the horseshoe tower of the gate
    piers = [(u, v) for u in (-10.5, -3.5, 3.5, 10.5) for v in (-8, 8)]
    for u, v in piers: s.box(u - 1.3, u + 1.3, v - 1.3, v + 1.3, FOOT, look.r.uniform(2.4, 4.6), 'old', at=at)
    arch = lambda n, high, wide, tall: ([(0, FOOT), (n, FOOT), (n, high - .8), (n * .7, high), (n * .3, high), (0, high - .6)], [opening(n / 2, 0, wide, tall, 'round')])
    for (p, q, high, wide, tall) in (((10.5, -9.3), (10.5, -1.0), 6.8, 4.6, 5.6), ((-11.8, 6.7), (-3.5 + 1.3, 6.7), 5.4, 4.4, 4.4)):                      # the two arches that still stand
        outline, holes = arch(math.dist(p, q), high, wide, tall); s.slab(p, q, outline, 'old', 1.6, holes, at=at)
    for u, v, a in ((-14, 0, 20), (5, 0, 70), (0, -13, 130), (13, 12, 40), (-6, 13, 100), (-24, -22, 10)):                                               # a few of the columns that gave it its name: they lie on the ground
        x, y, _ = at(u, v); f = Frame(x, y, T + a); s.prism([(0, .0), (.42, .0), (.42, .84), (0, .84)], -2.2, 2.2, 'granite', at=lambda a_, z, d, f=f: f(d, a_ - .21, z - .3), floor=True)
    return s


LANDMARKS.update({'tombs-of-the-kings': tombs_of_the_kings, 'saranta-kolones': saranta_kolones})
INFO.update({
    'tombs-of-the-kings': ('Tombs of the Kings', 'Τάφοι των Βασιλέων', 'Kral Mezarları', 'Tomb 3: a yard with Doric columns, cut down into the rock. Drawn raised above the ground, because the ground of the map has no holes', 3.4,
                           'The place of Tomb 3 (OpenStreetMap). The cutting measures about 11 by 11 m from above', 'the tomb lies below the ground: here its floor is at ground level and the rock round it stands 3.4 m high, so that the columns show. The yard (4.4 by 5.4 m), the walk round it, the height of the columns (2.6 m) and the doors in the back walls are read from photos and from above; three columns on a side between corner piers. The steps down are left out', WIKI + 'Tombs_of_the_Kings_(Paphos)'),
    'saranta-kolones': ('Saranta Kolones Castle', 'Σαράντα Κολώνες', 'Saranta Kolones Kalesi', 'Ruin of a castle of two rings of walls at the harbour of Paphos; two arches still stand', 6.8,
                        'Outline of the outer wall 84 by 74 m (OpenStreetMap). The yard measured 35 by 35 m, with a tower at each corner; the wall was three metres thick; the gate was in a horseshoe-shaped tower on the east side (Wikipedia)',
                        'all heights (outer wall 1.6 to 3.6 m, inner walls 2.2 to 5.2 m, the higher arch 6.8 m); the place of the two arches and of the piers, by eye from above; the shape of the towers on the outer wall, drawn as plain squares and rounds; the columns on the ground. The ditch is not drawn: the ground of the map has no holes', WIKI + 'Saranta_Kolones'),
})
VIEWS.update({'tombs-of-the-kings': ((-.5, -.6, 1.1), (.6, .5, 1.1)), 'saranta-kolones': ((.9, -.5, .7), (-.7, .7, .7))})
GROUND.update({'tombs-of-the-kings': [(-9.4, -7.4), (3.4, -7.4), (3.4, 6.4), (-9.4, 6.4)]})


# ---------- task L7, the extras ----------
# The basilica of Kampanopetra. Counted from above and on one photo: low walls of a long row of yards and a church between them, on a terrace above the sea; the feet of the
# rows of columns; three apses at the east end of the church; a few columns were put up again in the yard at the sea. No walls stand higher than a person.
def salamis_campanopetra():
    lay = Lay(OSM['salamis-campanopetra']['o'][0]); s, look = start('salamis-campanopetra', stone='salamis'); at = Frame(0, 0, 10.5)
    footings(s, look, [((-62, -13), (62, -13)), ((-62, 20), (62, 20)), ((-62, -13), (-62, 20)), ((62, -13), (62, 20)), ((-28, -13), (-28, 20)), ((-18, -13), (-18, 20), .5), ((27, -13), (27, -8)), ((27, 20), (27, 15))], (.6, 1.7), 1.0, 'old', at)
    for v, r in ((3.5, 5.0), (-7, 2.8), (14, 2.8)): s.turned([(r, FOOT), (r, 1.5), (r - .7, 1.5), (r - .7, .1)], 27, v, 'old', 8, at, start=-90, sweep=180)
    for v in (-2.5, 9.5): footings(s, look, [((-18, v), (27, v), .3)], thick=.9, wall='pale', at=at); pillars(s, look, (-16, v), (25, v), 12, .33, 4.2, .0, 'marble', at, gone=.3, low=(.3, 1.4))
    for (p, q, n) in (((34, -8), (56, -8), 7), ((34, 15), (56, 15), 7), ((34, -8), (34, 15), 6), ((56, -8), (56, 15), 6)): pillars(s, look, p, q, n, .3, 4.2, .25, 'marble', at, gone=.4, low=(.3, 1.2))
    for (p, q, n) in (((-58, -8), (-32, -8), 8), ((-58, 15), (-32, 15), 8)): pillars(s, look, p, q, n, .3, 4.2, 0, 'marble', at, gone=.5, low=(.3, 1.0))
    return s


# The basilica of Saint Epiphanios. Counted from above; no photo that surely shows it was found: a wide church of low walls with rows of broken columns along its nave, an apse
# in the east, and along its south side a narrower part whose walls throw a longer shadow.
def salamis_epiphanios():
    lay = Lay(OSM['salamis-epiphanios']['o'][0]); s, look = start('salamis-epiphanios', stone='salamis'); at = Frame(0, 0, 18.5)
    footings(s, look, [((-42, -16), (40, -16)), ((-42, 18), (40, 18)), ((-42, -16), (-42, 18)), ((40, 18), (40, 8)), ((40, -16), (40, -6)), ((-30, -16), (-30, 18), .6)], (.6, 1.6), 1.0, 'old', at)
    footings(s, look, [((0, -16), (44, -16)), ((0, -10), (44, -10)), ((0, -16), (0, -10)), ((44, -16), (44, -10))], (1.8, 3.2), .9, 'old', at)                 # the later church in the south aisle
    s.turned([(6.5, FOOT), (6.5, 1.8), (5.7, 1.8), (5.7, .1)], 40, 1, 'old', 8, at, start=-90, sweep=180)
    for v in (-6.5, -3.5, 5.5, 8.5): pillars(s, look, (-28, v), (38, v), 14, .42, 4, 0, 'old', at, gone=.35, low=(.4, 1.9), corners=7)
    return s


# The odeon of Paphos. Counted on six photos and from above: a half circle of seats, open to the east; twelve rows were laid again (four steps are drawn for them), with
# stairways between the wedges; walls of rough stone hold the two ends; of the stage only the foot is left.
def paphos_odeon():
    s, look, at = theatre('paphos-odeon', (4.8, .1), 180, 11.0, 4, 23.6, run=2.1, rise=1.2, stairs=(4, 9, 14, 15, 20, 25), walk=1.6, rim=.5, stage=(5.0, 14.0, .9), stone='paphos', back='rubble')
    return s


LANDMARKS.update({'salamis-campanopetra': salamis_campanopetra, 'salamis-epiphanios': salamis_epiphanios, 'paphos-odeon': paphos_odeon})
INFO.update({
    'salamis-campanopetra': ('Basilica of Kampanopetra', 'Βασιλική Καμπανόπετρας', 'Kampanopetra Bazilikası', 'Low walls of an early Christian basilica and its yards above the shore of Salamis, with a few columns put up again', 4.2,
                             'Outline 127 by 47 m (OpenStreetMap)', 'all heights (walls 0.6 to 1.7 m, columns 4.2 m); the cross walls, the three apses and the rows of columns, placed by eye from above; which columns stand', SALAMIS_VISIT),
    'salamis-epiphanios': ('Basilica of Saint Epiphanios', 'Βασιλική Αγίου Επιφανίου', 'Aziz Epiphanios Bazilikası', 'Low walls and rows of broken columns of the largest basilica of Salamis', 3.2,
                           'Outline 97 by 46 m (OpenStreetMap)', 'all heights (walls 0.6 to 3.2 m, column stumps up to 1.9 m); the four rows of columns (the source speaks of three aisles on each side of the nave, which would be six rows), the apse and the narrower part in the south, placed by eye from above. No photo of it was found', SALAMIS_VISIT),
    'paphos-odeon': ('Odeon of Paphos', 'Ωδείο Πάφου', 'Baf Odeonu', 'Small Roman theatre: a half circle of twelve rows of seats that were laid again', 5.8,
                     'The outline is a half circle of 24 m radius (OpenStreetMap)', 'the height (5.8 m); the radius of the orchestra (11 m); the stairways; the foot of the stage. Every third row of seats is drawn, the others are painted on', PAPHOS_DOA),
})
VIEWS.update({'salamis-campanopetra': ((-.3, -.95, .4), (.8, .6, .4)), 'salamis-epiphanios': ((-.3, -.95, .5), (.8, .6, .5)), 'paphos-odeon': ((.9, -.4), (-.7, .7))})



# ---------- task L9: what else the Franks left ----------
# The Royal Chapel at Pyrga. Counted on eight photos from all four sides and on the plan that Enlart drew: one small room under a roof of tiles with two slopes; walls of dark
# field stones with pale dressed corners; a door in the west, the north and the south wall, each under a pointed arch that is walled up above the lintel; one small pointed
# window over the west door; three narrow windows in the east wall, the middle one higher; no apse; a small gabled belfry with one opening on the eaves of the south wall,
# above the south door. One floor, no dome, no arches outside.
def pyrga_royal_chapel():
    lay = Lay(OSM['pyrga-royal-chapel']['o'][0], u='e', along=True); at, L, W = lay.at, lay.long, lay.wide; s, look = start('pyrga-royal-chapel', rubble='#a98f6c')
    u0, u1, v0, v1, H = -L / 2, L / 2, -W / 2, W / 2, 4.6; base(s, lay.ring, at)
    a, b, _, _, more = s.look['rubble']; s.look['rubble'] = (a, b, (.34, .24), .3, more)                                 # field stones: small, and of many shades
    for (p, q), holes in ((edge('s', u0, u1, v0, v1), [opening(L * .42, 0, 1.0, 2.1, 'flat')]), (edge('e', u0, u1, v0, v1), []), (edge('n', u0, u1, v0, v1), [opening(L * .58, 0, 1.0, 2.1, 'flat')]), (edge('w', u0, u1, v0, v1), [opening(W / 2, 0, 1.1, 2.2, 'flat')])):
        s.wall(p, q, 0, H, 'rubble', holes, .4, 'door', at)
        for o in holes: m = sum(x for x, _ in o) / 4; panes(s, p, q, [opening(m, 2.1, 1.3, .95, 'pointed', 3)], at, 'stone', out=.05)       # the walled-up arch over each door
    panes(s, *edge('w', u0, u1, v0, v1), [opening(W / 2, 3.5, .42, .9)], at, 'window')
    panes(s, *edge('e', u0, u1, v0, v1), [opening(W / 2, 2.7, .5, 1.7, 'round', 3), opening(W / 2 - 1.0, 2.6, .45, 1.3, 'round', 3), opening(W / 2 + 1.0, 2.6, .45, 1.3, 'round', 3)], at, 'window')
    for su in (-1, 1):                                                                                                # the dressed stones of the four corners
        for sv in (-1, 1): a0, a1 = sorted((su * (L / 2 + .05), su * (L / 2 - .45))); b0, b1 = sorted((sv * (W / 2 + .05), sv * (W / 2 - .45))); s.box(a0, a1, b0, b1, FOOT, H + .02, 'stone', at=at)
    s.gable(u0, u1, v0, v1, H, 1.45, 'tiles', 'rubble', at, over=.3)
    x = u0 + L * .42; s.slab((x - .75, v0 - .02), (x + .75, v0 - .02), [(0, H - .3), (1.5, H - .3), (1.5, H + 1.0), (.75, H + 1.75), (0, H + 1.0)], 'stone', .5, [opening(.75, H + .2, .5, .95)], at=at)
    return s


# The Lusignan manor of Kouklia. Counted on fourteen photos, most of them of the east side, and from above: four wings round a yard of 46 by 41 m. The east wing is the high
# one: two rows of small square windows towards the slope, a taller square block at its south end (three rows), a lower part at its north end. The gate tower stands in the
# north wing and comes forward from it: two floors, a pointed gateway, one window above it. The south wing has a walk behind pointed arches towards the yard (five show on
# the photos; eight are drawn on its length). North and west wings are low, one floor, under flat roofs. No dome. Floors: one, two in the east wing and the gate tower.
def kouklia_manor():
    o, i = OSM['kouklia-manor']['o'][0], OSM['kouklia-manor']['i'][0]; s, look = start('kouklia-manor', skin=1024)
    A, B, C, D, E, F, G, Hh = [min(o, key=lambda p: math.dist(p, c)) for c in ((-19, 35), (-1, 28), (32, 12), (16, -31), (9, -28), (6, -35), (-32, -22), (-31, -10))]
    a, b, c, d, e = [min(i, key=lambda p: math.dist(p, x)) for x in ((-16, 26), (-4, 21), (21, 10), (7, -26), (-26, -13))]
    mix = lambda p, q, t: (p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t); small = (4.9, .8, 1.0, 3.6)
    block(s, look, [E, D, mix(D, C, .19), mix(d, c, .19), d], 10.4, rows=((2.2, .7, .9, 4.0), (5.4, .8, 1.0, 4.0), (8.2, .8, 1.0, 4.0)), sides='es', lit=.4)             # the tall block at the south end of the east wing
    block(s, look, [mix(d, c, .19), mix(D, C, .19), mix(D, C, .82), mix(d, c, .82)], 7.6, rows=((1.9, .6, .7, 7.0), small), sides='ew', lit=.4, doors=(('w', .3, 1.3, 2.4, 'pointed'), ('w', .7, 1.3, 2.4, 'pointed')))
    block(s, look, [mix(d, c, .82), mix(D, C, .82), C, c], 5.2, rows=((2.0, .8, 1.0, 4.0),), sides='ew', lit=.4)
    block(s, look, [c, C, B, A, a, b], 4.3, rows=((1.5, .8, 1.1, 5.0),), sides='s', lit=.3, doors=(('s', .35, 1.1, 2.2),))                                    # the north wing
    block(s, look, [A, Hh, e, a], 3.7, rows=((1.4, .8, 1.0, 5.0),), sides='e', lit=.3, doors=(('e', .5, 1.1, 2.2),))                                           # the west wing: hardly more than a wall with rooms against it
    n = (lambda k: ((d[1] - e[1]) / k, -(d[0] - e[0]) / k))(math.dist(e, d)); deep = 3.2; e2, d2 = (e[0] + n[0] * deep, e[1] + n[1] * deep), (d[0] + n[0] * deep, d[1] + n[1] * deep)
    block(s, look, [Hh, G, F, E, d2, e2, e], 4.8, rows=((1.6, .8, 1.0, 5.5),), sides='s', lit=.3)                                                              # the south wing, and the walk in front of its rooms
    arcade(s, d, e, 0, 5.3, 8, Frame(), 'stone', 'pointed', thick=.6); panes(s, d2, e2, [opening(m, 0, 1.2, 2.3, 'pointed') for m in row(0, math.dist(d2, e2), 4)], name='door')
    s.face([(*e, 5.0), (*e2, 5.0), (*d2, 5.0), (*d, 5.0)], 'terrace'); s.face([(*e, .12), (*e2, .12), (*d2, .12), (*d, .12)], 'pale')
    T = Frame(*mix(A, C, .345), math.degrees(math.atan2(C[1] - A[1], C[0] - A[0])))                                                                             # the gate tower: u along the north wall, v out of the yard
    s.hall(-3.3, 3.3, -4.0, 5.0, FOOT, 9.4, 'stone', 'terrace', T, north=[(3.3, 0, 3.2, 4.4, 'pointed')], deep=2.2, inside='shade', parapet=.6)
    panes(s, (3.3, 5.0), (-3.3, 5.0), [opening(3.3, 6.2, .9, 1.3, 'flat')], T, look.lit(.6)); panes(s, (-3.3, -4.0), (3.3, -4.0), [opening(3.3, 6.2, .9, 1.3, 'flat')], T, look.lit(.6))
    g = T(0, -8.9)[:2]; k = math.dist(c, b); p = min(max(.1, ((g[0] - c[0]) * (b[0] - c[0]) + (g[1] - c[1]) * (b[1] - c[1])) / k / k), .9)
    if math.dist(g, mix(c, b, p)) < 3: panes(s, b, c, [opening(k * (1 - p), 0, 3.0, 4.0)], name='shade', out=.07)                                                    # the gateway as it opens to the yard
    s.filled(anticlockwise(i), [], lambda x, y: (x, y, .05), 'earth')
    return s
KOUKLIA_TOWER = [tuple(round(v, 1) for v in Frame(-19.0 + 50.7 * .345, 35.3 - 23.2 * .345, math.degrees(math.atan2(-23.2, 50.7)))(u, v)[:2]) for u, v in ((-3.3, -1), (3.3, -1), (3.3, 5.0), (-3.3, 5.0))]   # the part of the gate tower that stands in front of the outline


# The manor of Potamia. Seen from above, on five photos and in the paper of Illampas and others (2021): two parts. The west part, which OpenStreetMap draws, was a farm of
# the Ottoman time and is restored: rooms on one floor under tiles round a garden of 15 m, a block against its south side, and a long building along the south with an open
# walk on its north side. The medieval part stands east of it and is a ruin: a block without a roof, and one building that kept its height of two floors under a roof with
# two slopes. Floors: one in the west part, two in the east. No dome. Arches: those of the walks, which are drawn as the kind has them.
POTAMIA_EAST = Frame(22.4, -6.2, 75), Frame(38.0, -3.2, 75)                                                  # the two parts of the ruin, read by eye from above: u runs north-north-east
def potamia_manor():
    o = OSM['potamia-manor']['o']; main = [(-11.0, 26.2), (-15.6, -1.1), (14.7, -5.3), (17.5, 0.2), (18.3, 13.8), (17.1, 19.9)]
    s = yard(main, OSM['potamia-manor']['i'][0], 'potamia-manor', floors=1, top='tiles', gate='n', chimneys=False, kind='round', wall='rubble', high=3.9, walk=1.4); look = Look('potamia-manor-2')
    for ring, high in (([(-9.9, -2.3), (-9.9, -7.2), (5.3, -9.0), (5.8, -4.5)], 3.5), ([(17.2, 19.8), (18.4, 13.9), (22.5, 14.7), (22.9, 20.8)], 3.4)):   # the block against the south side, the room at the north-east corner
        lay = Lay(ring); s.box(-lay.long / 2, lay.long / 2, -lay.wide / 2, lay.wide / 2, FOOT, high, 'rubble', at=lay.at); s.hip(-lay.long / 2, lay.long / 2, -lay.wide / 2, lay.wide / 2, high, 1.2, 'tiles', lay.at)
    lay = Lay(o[1], front='n'); wing(s, look, Frame(*lay.at(0, 1.5)[:2], lay.turn), lay.long, lay.wide - 3.0, 4.3, arches=7, walk=3.0, roof='tiles', wall='rubble', lit=.3)
    Y, M = POTAMIA_EAST
    room(s, look, Y, 15.0, 11.0, 6.2, broken=.55, wall='old', foot=FOOT, holes={'s': [(.3, 0, 1.4, 2.4), (.7, 3.4, .9, 1.2, 'flat')], 'n': [(.5, 0, 2.6, 3.4)], 'w': [(.5, 3.2, .9, 1.2, 'flat')]})
    room(s, look, M, 13.5, 9.0, 8.2, roof='tiles', wall='old', foot=FOOT, holes={'s': [(.25, 4.9, .9, 1.3, 'flat'), (.75, 4.9, .9, 1.3, 'flat'), (.5, 0, 1.3, 2.4, 'flat')], 'n': [(.3, 4.9, .9, 1.3, 'flat'), (.7, 1.2, .8, 1.0, 'flat')], 'e': [(.5, 5.2, .9, 1.2, 'flat')], 'w': [(.5, 0, 2.4, 3.6)]})
    return s
def potamia_ground():
    from shapely.geometry import MultiPoint
    Y, M = POTAMIA_EAST; points = [p for r in OSM['potamia-manor']['o'] for p in r] + [Y(u, v)[:2] for u in (-8, 8) for v in (-6, 6)] + [M(u, v)[:2] for u in (-7.3, 7.3) for v in (-5, 5)]
    return [(round(x, 1), round(y, 1)) for x, y in MultiPoint(points).convex_hull.exterior.coords[:-1]]


LANDMARKS.update({'pyrga-royal-chapel': pyrga_royal_chapel, 'kouklia-manor': kouklia_manor, 'potamia-manor': potamia_manor})
INFO.update({
    'pyrga-royal-chapel': ('Royal Chapel, Pyrga', 'Βασιλικό Παρεκκλήσιο, Πυργά', 'Kraliyet Şapeli, Pirga', 'Small chapel of the Lusignan time: one room of field stone under a roof of tiles', 6.4,
                           'Outline 8 by 5 m (OpenStreetMap). A single aisle under a vault, without an apse (Visit Cyprus)',
                           'all heights (walls 4.6 m, ridge 6.1 m), judged from photos against the doors; the size and place of the three doors, of the three east windows and of the small belfry on the south wall, from photos', 'https://www.gov.cy/culturalheritage/en/monuments/royal-chapel-of-agia-aikaterini-st-catherine-pyrga/'),
    'kouklia-manor': ('Lusignan Manor House, Kouklia', 'Έπαυλη των Λουζινιανών, Κούκλια', 'Lüzinyan Konağı, Kukla', 'Four wings round a yard, with a gate tower; today the museum of Palaipafos', 10.9,
                      'Outline 62 by 55 m, yard 46 by 41 m (OpenStreetMap). Four wings round an open court; parts of the gate tower and of the east and south wings are medieval (Department of Antiquities). The Gothic hall in the east wing is 27.3 by 6.8 m and 5.7 m high inside (Visit Cyprus)',
                      'all heights outside (east wing 7.6 m, its south block 10.4 m, gate tower 9.4 m, the other wings 4 to 5 m); the place and size of the gate tower (6.6 by 9 m), read from above, where it stands 5 m in front of the outline; eight arches in the south wing, where five show on photos; windows and doors; the ground is drawn level, while the east side really stands on a slope. ' + BY_EYE, 'https://www.culture.gov.cy/dmculture/DA/DA.nsf/All/C855DCAB4B3DD03BC225719B00359F05?OpenDocument'),
    'potamia-manor': ('Royal Manor, Potamia', 'Μεσαιωνική Αγρέπαυλη, Ποταμιά', 'Kraliyet Konağı, Bodamya', 'A restored farm of the Ottoman time round a garden, and east of it the ruin of the medieval manor', 10.9,
                      'Outlines 35 by 35 m with a yard of 15 m, and 39 by 9 m (OpenStreetMap): the west part, added in the Ottoman time and restored. The medieval east part is mainly one storey high, of the 14th to 16th century, and in ruins (Illampas and others 2021)',
                      'the whole east part: OpenStreetMap does not draw it, so its two blocks (15 by 11 m without a roof, 13.5 by 9 m with one) were placed by eye from above, and what else lies in ruins there is left out, as are the sheet roofs south of it; all heights (west part 4 m to the eaves, the building that kept its roof 8.2 m, from the look of photos); arches all round the garden, where the paper names one open walk and a portico; seven arches along the south building. ' + BY_EYE, 'https://www.scipedia.com/wd/images/d/db/Draft_Content_802849018p696.pdf'),
})
VIEWS.update({'kouklia-manor': ((.8, -.7, .8), (-.5, .9, .8)), 'potamia-manor': ((.8, -.7, .8), (-.7, .75, .8)), 'pyrga-royal-chapel': ((-.8, -.65), (.8, .6))})
GROUND.update({'potamia-manor': potamia_ground()})
HIDE.update({'kouklia-manor': [KOUKLIA_TOWER]})



# Panagia Stazousa. Counted on eleven photos from all sides and from above, and read in Jeffery (1918), who gives Enlart's account: a nave of two bays of pale dressed stone,
# no aisles, no tower, no dome over the nave; in the west a narthex and in the east an apse, both lower than the nave, each with a round window in the wall above it; the
# apse shows three sides under a half dome; the west front is plain, one door under a pointed arch with a hood; three buttresses on each long side, none at the west
# corners; a pointed window high in each bay of the nave, a small one low in the narthex; a door in the south side. One floor. The roofs have two low slopes behind the wall
# tops. Of the rooms of the monastery round the church only low walls are left north of it: they are not drawn.
def stazousa_abbey():
    lay = Lay(OSM['stazousa-abbey']['o'][0], u='e', along=True); at, L, W = lay.at, lay.long, lay.wide; s, look = start('stazousa-abbey')
    r = 2.7; w, e, b, H, low = -L / 2, L / 2 - r, W / 2, 9.2, 7.3; n = e - w; m = w + n * .31; base(s, lay.ring, at)            # the narthex ends at m
    s.hall(w, m, -b, b, 0, low, 'stone', 'terrace', at, deep=.5, inside='door', west=[(b, 0, 1.6, 2.9, 'pointed')]); s.gable(w + .02, m, -b + .02, b - .02, low, .6, 'terrace', 'stone', at, over=0)
    s.hall(m, e, -b, b, 0, H, 'stone', 'terrace', at, deep=.5, inside='door', south=[((e - m) * .27, 0, 1.3, 2.6, 'pointed')]); s.gable(m + .02, e - .02, -b + .02, b - .02, H, .75, 'terrace', 'stone', at, over=0)
    for side in 'sn':
        p, q = edge(side, m, e, -b, b); f = (lambda x: x) if side == 's' else (lambda x: e - m - x)
        panes(s, p, q, [opening(f((e - m) * k), 4.7 if side == 's' and k < .5 else 4.4, .95, 2.6) for k in (.27, .73)], at, 'window')
        p, q = edge(side, w, m, -b, b); panes(s, p, q, [opening((m - w) / 2, 1.5, .6, 1.3)], at, 'pane')
    panes(s, *edge('w', w, m, -b, b), [opening(b, 2.95, 2.3, 1.5, 'pointed', 3)], at, 'pale', out=.05)                     # the field under the arch over the west door
    panes(s, *edge('e', m, e, -b, b), [oval(b, 7.4, 1.1, 1.1, 10)], at, 'window'); panes(s, *edge('w', m, e, -b, b), [oval(b, 8.45, .8, .8, 10)], at, 'window')
    for u in (m, w + n * .66, e - .55):                                                              # buttresses: a foot, and a narrower upper part
        for sign in (-1, 1):
            a0, a1 = sorted((sign * (b - .03), sign * (b + 1.15))); c0, c1 = sorted((sign * (b - .03), sign * (b + .7)))
            s.box(u - .55, u + .55, a0, a1, FOOT, H * .55, 'stone', at=at); s.box(u - .5, u + .5, c0, c1, H * .55, H * .9, 'stone', at=at)
    apse(s, e, 0, r, 4.7, at, 'stone', 'terrace', corners=5)
    c = r * math.cos(math.radians(18)) + .05; s.filled(opening(0, 1.7, .6, 1.5), [], lambda d, z: at(e + c, d, z), 'window')
    s.cross(e, 0, H + .75, .7, 'white', at)
    return s


# The old church of Agia Aikaterini at Potamia. No photo of it was found. Seen from above only: no roof and no wall that throws a shadow, only pale lines of walls and
# heaps of stone under trees, inside an outline of 23 by 14 m. Drawn as that: the feet of four walls, of an apse in the east and of buttresses. Floors, domes, arches: none.
def agia_aikaterini_potamia():
    lay = Lay(OSM['agia-aikaterini-potamia']['o'][0], u='e', along=True); at, L, W = lay.at, lay.long, lay.wide; s, look = start('agia-aikaterini-potamia')
    r = 3.4; w, e, b = -L / 2 + 1.2, L / 2 - r - .6, W / 2 - 2.2                                    # the walls stand inside the outline, which takes in the heaps of fallen stone
    broken(s, look, (w, -b), (e, -b), .5, 2.3, [opening((e - w) * .3, 0, 1.4, 1.6, 'flat')], 1.0, 'old', at, (1.9, 1.4))
    broken(s, look, (e, b), (w, b), .4, 1.7, (), 1.0, 'old', at, (1.2, 2.1))
    broken(s, look, (w, b - .02), (w, -b + .02), .6, 2.6, [opening(b, 0, 1.8, 1.9, 'flat')], 1.0, 'old', at, (2.1, 1.9))
    for sign in (-1, 1): a0, a1 = sorted((sign * r, sign * b)); broken(s, look, (e, a0) if sign > 0 else (e, a1), (e, a1) if sign > 0 else (e, a0), .5, 1.6, (), 1.0, 'old', at)
    s.turned([(r, FOOT), (r, 1.5), (r - .9, 1.5), (r - .9, .1)], e, 0, 'old', 7, at, start=-90, sweep=180)
    for k in range(5):
        for sign in (-1, 1): u = w + (e - w) * k / 4; a0, a1 = sorted((sign * (b - .02), sign * (b + 1.2))); s.box(u - .6, u + .6, a0, a1, FOOT, look.r.uniform(.5, 1.9), 'old', at=at)
    for _ in range(9): x, y, d = look.r.uniform(w + 1, e), look.r.uniform(-b + 1.2, b - 1.2), look.r.uniform(.3, .6); s.box(x - d, x + d, y - d * .7, y + d * .7, 0, d * .9, 'old', at=at)   # fallen blocks
    s.filled([(-L / 2, -W / 2), (L / 2, -W / 2), (L / 2, W / 2), (-L / 2, W / 2)], [], lambda x, y: at(x, y, .05), 'earth')
    return s


# The medieval baths of Paphos, by Agia Kyriaki. Counted on twelve photos from three sides and from above: a low block of rough stone without a second floor; three low
# domes, two large ones in the west and a smaller one in the north-east, and a small fourth over the room in the south-east; in the north wall a door at its east end and
# five small round-headed openings in a row; a door under a flat lintel in the east wall; a round-headed recess at the north end of the west wall, where a vault is
# broken open. South and west of the block only the feet of walls are left. Floors: one. Domes: four. Arches: none outside.
BATHS = [(-3.7, 7.9), (-4.4, -4.0), (7.8, -5.2), (8.8, 3.2), (7.4, 6.7)]                              # the block that stands: the outline without the low walls in the south-west
def paphos_medieval_baths():
    s, look = start('paphos-medieval-baths', stone='paphos'); H = 4.0
    block(s, look, BATHS, H, wall='old', top='terrace', parapet=.3)
    north, east, west = (BATHS[4], BATHS[0]), (BATHS[2], BATHS[3]), (BATHS[0], BATHS[1])
    panes(s, *north, [opening(1.4, 0, 1.0, 1.9, 'flat')] + [opening(m, 1.1, .8, 1.3, 'round', 3) for m in row(2.8, math.dist(*north) - .6, 5)], name=['door'] + ['pane'] * 5, out=.06)
    panes(s, *east, [opening(math.dist(*east) * .45, 0, 1.0, 1.9, 'flat')], name='door', out=.06); panes(s, *west, [opening(1.9, .7, 1.5, 2.2, 'round', 3)], name='shade', out=.06)
    for x, y, r in ((-.9, 4.3, 2.6), (4.3, 4.3, 2.1), (-1.5, -1.4, 2.6), (4.9, -1.2, 1.3)):
        s.turned([(r + .25, H - .02), (r + .25, H + .4), (r, H + .4)], x, y, 'old', 12); s.dome(x, y, r, H + .4, r * .55, 'terrace', 12, 3)
    footings(s, look, [((-8.8, -6.8), (-8.7, -2.8)), ((-8.7, -2.8), (-4.6, -3.1)), ((-8.8, -6.8), (2.1, -7.9)), ((2.1, -7.9), (2.5, -4.9)), ((-3.2, -4.6), (-3.4, -7.3)), ((-6.2, -3.0), (-6.3, -7.0))], (.4, 1.4), .7, 'old')
    s.filled([(-8.8, -6.8), (2.1, -7.9), (2.5, -4.6), (-4.4, -4.0), (-4.3, -3.1), (-8.7, -2.8)], [], lambda x, y: (x, y, .05), 'earth')
    return s


LANDMARKS.update({'stazousa-abbey': stazousa_abbey, 'agia-aikaterini-potamia': agia_aikaterini_potamia, 'paphos-medieval-baths': paphos_medieval_baths})
INFO.update({
    'stazousa-abbey': ('Panagia Stazousa', 'Παναγία Σταζούσα', 'Panaya Stazusa Manastırı', 'Gothic church of a Latin monastery: a tall nave with buttresses between a lower narthex and a low apse', 10.7,
                       'Outline 20 by 8 m (OpenStreetMap). A nave of two bays, a round apse and a small narthex, both much lower than the nave, with a round window in the wall above each (Jeffery 1918, after Enlart)', 'all heights (nave 9.2 m, narthex 7.3 m, apse 4.7 m), judged from photos against the doors; how long the narthex is; three buttresses on each long side, the windows and the two doors, counted on photos; the low roofs with two slopes, seen from above. The low walls of the rooms north of the church are left out', 'https://larnakaregion.com/directory/product/panagia-stazousa'),
    'agia-aikaterini-potamia': ('Old Church of Agia Aikaterini, Potamia', 'Παλαιός Ναός Αγίας Αικατερίνης, Ποταμιά', 'Azize Katerina Kilisesi, Bodamya', 'Ruin of a church near the manor of Potamia: only the feet of its walls', 2.6,
                                'Outline 23 by 14 m (OpenStreetMap), which names it a ruined church',
                                'everything else: no photo of it was found. From above only lines of walls and heaps of stone show under trees, and nothing that throws a shadow. The walls are drawn 0.5 to 2.6 m high inside the outline, with an apse in the east, a door in the west and one in the south, and the feet of buttresses: all of that is assumed', 'https://archive.org/stream/cu31924028551319/cu31924028551319_djvu.txt'),
    'paphos-medieval-baths': ('Medieval Baths (Frankish Baths), Paphos', 'Φράγκικα Λουτρά, Πάφος', 'Ebubekir Hamamı, Baf', 'Small bath house under low domes, with the feet of more walls beside it', 5.9,
                              'Outline 17 by 15 m (OpenStreetMap), of which the block that stands takes 12 by 12 m',
                              'all heights (walls 4 m, domes 1.4 m more), judged from photos against the door; the places and sizes of the four domes, read from above; the door and five openings of the north wall and the door of the east wall, from photos; which part of the outline is the standing block. The small glass lights in the domes are left out', 'https://www.explorepafos.org/place/frankish-baths/?lang=en'),
})
VIEWS.update({'stazousa-abbey': ((-.8, -.65), (.85, .55)), 'paphos-medieval-baths': ((-.3, .95), (-.8, -.6)), 'agia-aikaterini-potamia': ((-.75, -.8, 1.2), (.8, .7, 1.2))})


def world(name, ring):
    """Metres from the anchor to longitude and latitude."""
    lon, lat = OSM[name]['at']; k = 111319.49 * math.cos(math.radians(lat))
    return [[round(lon + x / k, 6), round(lat + y / 111319.49, 6)] for x, y in ring]


def told(name, texts, high):
    en, el, tr, kind, size, guessed, more = texts
    return {'id': name, 'name': en, 'el': el, 'tr': tr, 'kind': kind, 'at': OSM[name]['at'], 'high': high, 'known': size, 'guessed': guessed, 'more': more, **({'osm': 'https://www.openstreetmap.org/' + OSM[name]['osm']} if OSM[name]['osm'] != 'none' else {})}   # 'none': a place that OpenStreetMap does not draw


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


def castle_walls(name):
    """The curtain walls and wall towers of a castle as flat rings with a height: the page draws them on the ground as it is at each corner, so they follow the rock."""
    from shapely.geometry import LineString, Point
    parts = []
    for what, high, size, where in CASTLE[name]:
        g = Point(where).buffer(size, 5) if what == 'tower' else LineString(where).buffer(size / 2, cap_style='flat', join_style='mitre')
        parts.append({'what': what, 'high': high, 'rings': [world(name, list(g.exterior.coords)[:-1])]})
    return parts


def footprint(name):
    """The ground that a model stands on: its outline, or 2 m to both sides of a line, or 2.5 m around a single point. A click finds the model there, and Mapbox's building leaves."""
    if name in GROUND: return GROUND[name]                                # our own ground: for a point, or where the outline in OpenStreetMap is more than the buildings
    if OSM[name]['o']: return OSM[name]['o'][0]
    if OSM[name]['l']:
        from shapely.geometry import LineString
        return [(round(x, 1), round(y, 1)) for x, y in LineString(OSM[name]['l'][0]).buffer(2, cap_style='flat', join_style='mitre').exterior.coords[:-1]]
    return [(-2.5, -2.5), (2.5, -2.5), (2.5, 2.5), (-2.5, 2.5)]


def index():
    models = []
    for name, (en, el, tr, kind, high, size, guessed, more) in INFO.items():
        f = ROOT / f'3d/models/{name}.glb'
        if not f.exists(): continue
        models.append({**told(name, (en, el, tr, kind, size, guessed, more), high), 'kb': round(f.stat().st_size / 1024), 'hide': [world(name, r) for r in [footprint(name), *HIDE.get(name, [])]]})
        if name in STAND: models[-1]['stand'] = world(name, [STAND[name]])[0]
        if name in PIECES: models[-1]['pieces'] = [{'id': i, 'at': world(name, [at])[0]} for i, at in PIECES[name] if (ROOT / f'3d/models/{i}.glb').exists()]
        if name in CASTLE: models[-1]['walls'] = castle_walls(name)
        if name == 'agia-kyriaki':  # a separate click target, not a 58 m strip across the ruins
            models[-1]['pillar'] = world('pauls-pillar', footprint('pauls-pillar'))
    photos = ROOT / 'tools/photos/models.json'                            # made from photos of your own: tools/photos/build.py
    if photos.exists(): models += [m for m in json.loads(photos.read_text(encoding='utf-8')) if (ROOT / f"3d/models/{m['id']}.glb").exists()]
    d = {'credit': 'Outlines \u00a9 OpenStreetMap contributors, ODbL 1.0', 'made': 'tools/landmarks/build.py', 'models': models, 'walls': [walls(n) for n in WALLS]}
    text = json.dumps(d, ensure_ascii=False, separators=(',', ':')).replace('{"id"', '\n{"id"')
    (ROOT / '3d/models.json').write_text(text + '\n', encoding='utf-8'); print(f'3d/models.json   {len(models)} models, {len(WALLS)} walls, {len(text.encode()) / 1024:.0f} KB')


def main():
    if '--index' in sys.argv: return index()
    asked = [a for a in sys.argv[1:] if not a.startswith('--') and sys.argv[sys.argv.index(a) - 1] != '--pictures']; unknown = [a for a in asked if a not in LANDMARKS]
    if unknown: sys.exit('No such landmark: ' + ', '.join(unknown) + '. Nothing was built.')          # a misspelt name must not build all of them again
    wanted = asked or list(LANDMARKS)
    wanted = [n for w in wanted for n in [w] + [i for i, _ in PIECES.get(w, []) if i not in wanted]]       # a castle in pieces is built with all of them
    pictures = Path(sys.argv[sys.argv.index('--pictures') + 1]) if '--pictures' in sys.argv else None
    out = ROOT / '3d/models'; out.mkdir(parents=True, exist_ok=True)
    for name in wanted:
        fresh(); shape = LANDMARKS[name](); o = mesh(shape, name)
        picture = bake(o, int(os.environ.get('BAKE', getattr(shape, 'skin', 1024))))                       # a building from kinds.py asks for a skin of 512 pixels
        size, count = write(out / f'{name}.glb', o, picture, shape)                                       # kinds.py: a building of a kind stays under 100 KB
        print(f'{name:16} {count:6,} triangles {size / 1024:6.0f} KB, {max(p[2] for p in shape.points):.1f} m high', flush=True)
        if pictures:
            pictures.mkdir(parents=True, exist_ok=True); from PIL import Image
            Image.fromarray(picture).save(pictures / f'{name}-skin.jpg', quality=85)
            top = max(p[2] for p in shape.points); wide = max(max(abs(p[0]), abs(p[1])) for p in shape.points)
            import bpy
            g = bpy.data.meshes.new('g'); r = 3000; g.from_pydata([(-r, -r, 0), (r, -r, 0), (r, r, 0), (-r, r, 0)], [], [(0, 1, 2, 3)]); from shapes import material
            g.materials.append(material('soil', '#c9b48a', '#b7a377')); bpy.context.scene.collection.objects.link(bpy.data.objects.new('g', g))
            far = max(wide * 2.3, top * 2.2)
            for k, (x, y, *near) in enumerate(VIEWS.get(name, ((-.75, -.8), (.8, .7)))):
                d = far * (near[0] if near else 1); photograph([o], pictures / f'{name}-{k + 1}.jpg', (d * x, d * y, d * .55 + top * .3), (0, 0, top * .33), samples=int(os.environ.get('SAMPLES', 16)))
    index()


if __name__ == '__main__':
    main()
