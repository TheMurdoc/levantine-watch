"""Buses, ships, aircraft and cars as small 3D models, built by Blender: python tools/vehicles/build.py [name ...] [--pictures folder]
They are examples of their kind, not a certain type: the data does not say which one it is. Each looks north and stands on the ground at 0,0. The page turns, colours and
stretches them. `paint` is the part that takes the operator's colour. Needs what tools/landmarks/build.py needs."""
import math, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent; ROOT = HERE.parents[1]; sys.path.insert(0, str(HERE.parent / 'landmarks'))
from shapes import Frame, Shape, arc, fresh, glb, photograph, rgb  # noqa: E402

#         colour, roughness, metal, glow
LOOKS = {'paint': ('#e9e6df', .45, 0, 0), 'glass': ('#1f2b35', .12, .2, 0), 'tyre': ('#1b1c1e', .9, 0, 0), 'metal': ('#9aa1a8', .4, .6, 0), 'dark': ('#3a3f45', .8, 0, 0), 'lamp': ('#fff3cf', .4, 0, .9), 'tail': ('#c8322b', .4, 0, .5), 'sign': ('#ffb52e', .5, 0, .9),
         'white': ('#f4f3ef', .5, 0, 0), 'hull': ('#27476b', .6, 0, 0), 'red': ('#a33a2c', .7, 0, 0), 'deck': ('#8c5a44', .85, 0, 0), 'steel': ('#c9ced2', .5, .3, 0), 'box1': ('#b5533c', .8, 0, 0), 'box2': ('#3d6f8e', .8, 0, 0), 'box3': ('#d9a441', .8, 0, 0), 'box4': ('#5d8a5e', .8, 0, 0), 'sail': ('#f7f4ea', .8, 0, 0)}
NORTH = Frame(0, 0, 90)                               # u is forward (north), v is to the left (west)


def loft(s, sections, name, caps=True, at=NORTH):
    """A body along u from rings of points (v, z): (u, ring, material of the stretch that follows)."""
    for (u0, a, what), (u1, b, _) in zip(sections, sections[1:]):
        for i in range(len(a)):
            j = (i + 1) % len(a); m = (what or name) if not isinstance(what, dict) else what.get(i, name); s.face([at(u0, *a[i]), at(u0, *a[j]), at(u1, *b[j]), at(u1, *b[i])][::-1], m)
    if caps:
        (u0, a, _), (u1, b, _) = sections[0], sections[-1]; s.face([at(u0, *p) for p in a], name); s.face([at(u1, *p) for p in b][::-1], name)


def wheel(s, u, v, r, wide):
    at = NORTH
    for side in (1, -1):
        ring = arc(u, r, r, 0, 360, 12)[:-1]; e = v * side; w = wide * side
        s.face([at(x, e, z) for x, z in (ring if side < 0 else ring[::-1])][::-1], 'tyre'); s.face([at(u + (x - u) * .55, e + .012 * side, r + (z - r) * .55) for x, z in (ring if side < 0 else ring[::-1])][::-1], 'metal')
        for i in range(12): (x0, z0), (x1, z1) = ring[i], ring[(i + 1) % 12]; q = [at(x0, e, z0), at(x1, e, z1), at(x1, e - w, z1), at(x0, e - w, z0)]; s.face(q if side > 0 else q[::-1], 'tyre')


def rounded(half, z0, z1, r, low=.12):
    """A cross-section seen from behind, anticlockwise: (v, z)."""
    return [(-half, z0 + low), (-half + low, z0), (half - low, z0), (half, z0 + low), (half, z1 - r), (half - r * .3, z1 - r * .3), (half - r, z1), (-half + r, z1), (-half + r * .3, z1 - r * .3), (-half, z1 - r)]


def bus():
    s, at = Shape(), NORTH; L, w, z0, z1 = 6.0, 1.27, .32, 3.05
    a = rounded(w, z0, z1, .28); b = [(v * .97, z0 + (z - z0) * .985) for v, z in a]
    loft(s, [(-L, b, None), (-L + .12, a, None), (L - .3, a, None), (L, [(v * .95, z0 + (z - z0) * .97) for v, z in a], None)], 'paint')
    for side in (1, -1):                              # windows, doors on the left: people drive on the left here
        q = lambda u0, u1, lo, hi, m, out=.012: s.face([at(u0, (w + out) * side, lo), at(u1, (w + out) * side, lo), at(u1, (w + out) * side, hi), at(u0, (w + out) * side, hi)][::side], m)
        for k in range(6): q(-5.55 + k * 1.78, -5.55 + k * 1.78 + 1.66, 1.42, 2.52, 'glass')
        if side > 0: q(4.15, 5.35, .45, 2.56, 'glass', .03); q(-.75, .65, .45, 2.56, 'glass', .03); q(-.08, -.02, .45, 2.56, 'metal', .045); q(4.72, 4.78, .45, 2.56, 'metal', .045)
        q(-5.8, 5.6, .55, .72, 'dark')
    s.face([at(L + .012, v, z) for v, z in ((1.12, 1.05), (-1.12, 1.05), (-1.08, 2.45), (1.08, 2.45))][::-1], 'glass'); s.face([at(L + .012, v, z) for v, z in ((.95, 2.52), (-.95, 2.52), (-.95, 2.84), (.95, 2.84))][::-1], 'sign')
    s.face([at(-L - .012, v, z) for v, z in ((-1.0, 1.55), (1.0, 1.55), (.95, 2.45), (-.95, 2.45))][::-1], 'glass')
    for v in (-.86, .86):
        s.face([at(L + .015, v + i, z) for i, z in ((.22, .62), (-.22, .62), (-.22, .84), (.22, .84))][::-1], 'lamp'); s.face([at(-L - .015, v + i, z) for i, z in ((-.16, .8), (.16, .8), (.16, 1.3), (-.16, 1.3))][::-1], 'tail')
        s.box(L - .25, L + .12, v * 1.62 - .06, v * 1.62 + .06, 1.9, 2.35, 'dark', at=at, floor=True)
    s.box(-3.6, -1.2, -.85, .85, z1 - .02, z1 + .24, 'white', at=at); s.box(1.4, 3.2, -.75, .75, z1 - .02, z1 + .18, 'white', at=at)
    for u in (-3.35, 3.35): wheel(s, u, w - .02, .48, .3)
    return s


def car():
    s, at = Shape(), NORTH; w = .88; low = [(-w, .3), (w, .3), (w, .78), (w - .06, .86), (-w + .06, .86), (-w, .78)]
    fit = lambda k, h: [(v * k, .3 + (z - .3) * h) for v, z in low]
    loft(s, [(-2.15, fit(.9, .8), None), (-2.0, fit(1, .98), None), (1.5, fit(1, .95), None), (2.0, fit(.95, .78), None), (2.18, fit(.86, .6), None)], 'paint')
    cab = lambda k, z: [(-.8 * k, .82), (.8 * k, .82), (.8 * k * .84, z), (-.8 * k * .84, z)]
    loft(s, [(-1.72, cab(.98, .84), 'glass'), (-1.15, cab(1, 1.42), {0: 'glass', 1: 'glass', 2: 'paint', 3: 'glass'}), (.25, cab(1, 1.42), 'glass'), (1.02, cab(.98, .84), None)], 'glass', caps=False)
    for v in (-.62, .62):
        s.face([at(2.19, v + i, z) for i, z in ((.16, .5), (-.16, .5), (-.16, .62), (.16, .62))][::-1], 'lamp'); s.face([at(-2.16, v + i, z) for i, z in ((-.16, .55), (.16, .55), (.16, .7), (-.16, .7))][::-1], 'tail')
    for u in (-1.32, 1.36): wheel(s, u, w - .01, .32, .2)
    return s


def airliner():
    s, at = Shape(), NORTH; r, z = 1.98, 3.6; n = 14
    ring = lambda k, up=0.0: [(r * k * math.cos(math.tau * i / n), z + up + r * k * 1.04 * math.sin(math.tau * i / n)) for i in range(n)]
    loft(s, [(-18.8, ring(.1, 1.3), None), (-16.5, ring(.36, 1.0), None), (-12.5, ring(.74, .45), None), (-8, ring(1), None), (12.6, ring(1), None), (15.4, ring(.9, -.12), None), (17.4, ring(.62, -.35), None), (18.5, ring(.28, -.55), None), (18.8, ring(.04, -.6), None)], 'white', caps=False)
    for side in (1, -1):
        wing = lambda p: s.prism([(u, v * side) for u, v in p[0]], p[1], p[2], p[3], at=at, floor=True)
        wing(([(4.6, 1.6), (-3.4, 1.6), (-4.2, 6.0), (-6.4, 17.2), (-5.0, 17.2), (1.0, 6.0)], 2.55, 2.85, 'steel')); s.prism([(-5.0, 17.1), (-6.4, 17.1), (-7.0, 17.3), (-6.2, 17.3)] if side > 0 else [(-5.0, -17.3), (-6.4, -17.3), (-7.0, -17.1), (-6.2, -17.1)], 2.6, 4.9, 'paint', at=at)
        wing(([(-15.0, .5), (-17.6, .5), (-18.6, 6.1), (-17.4, 6.1)], 4.9, 5.08, 'steel'))
        e = Frame(*at(1.2, 5.75 * side)[:2], 90); s.turned([(.75, 0), (1.08, .5), (1.12, 2.4), (.8, 4.4), (.0, 4.4)], 0, 0, 'white', 12, lambda a, b, h, e=e: e(3.4 - h, a, 1.75 + b)); s.turned([(0, .25), (.95, .25)], 0, 0, 'dark', 12, lambda a, b, h, e=e: e(3.4 - h, a, 1.75 + b))
        x = (r + .01) * side
        for k in range(24): u = -9 + k * .95; s.face([at(u, x * .992, 4.05), at(u + .5, x * .992, 4.05), at(u + .5, x * .965, 4.55), at(u, x * .965, 4.55)][::side], 'glass')
        for u in (.2, 13.2): s.box(u - .45, u + .45, *sorted((side * (3.4 if u < 1 else .28), side * (3.9 if u < 1 else .05))), 0, .95, 'tyre', at=at, floor=True); s.box(u - .1, u + .1, *sorted((side * (3.55 if u < 1 else .12), side * (3.75 if u < 1 else 0))), .6, 2.6, 'metal', at=at)
    s.prism([(-12.4, 5.2), (-17.0, 5.6), (-18.9, 11.6), (-16.9, 11.6)], -.16, .16, 'paint', at=lambda a, b, h: at(a, h, b), floor=True)
    s.face([at(16.35, -.85, 4.55), at(16.35, .85, 4.55), at(15.7, .95, 5.05), at(15.7, -.95, 5.05)], 'glass')
    return s


def light_plane():
    s, at = Shape(), NORTH; ring = lambda k, up=0.0, h=1.0: [(.58 * k * math.cos(math.tau * i / 10), 1.5 + up + .66 * k * h * math.sin(math.tau * i / 10)) for i in range(10)]
    loft(s, [(-4.6, ring(.12, .25), None), (-1.6, ring(.75, .1), None), (-.7, ring(1, .12, 1.25), None), (1.2, ring(1, .08, 1.2), None), (2.0, ring(.85, -.05), None), (2.9, ring(.6, -.1), None)], 'white')
    s.box(-.55, .95, -5.5, 5.5, 2.35, 2.5, 'paint', at=at, floor=True); s.box(-4.5, -3.6, -1.7, 1.7, 1.75, 1.83, 'paint', at=at, floor=True); s.prism([(-3.5, 1.8), (-4.6, 1.8), (-4.9, 3.2), (-4.3, 3.2)], -.05, .05, 'paint', at=lambda a, b, h: at(a, h, b), floor=True)
    s.face([at(1.55, -.45, 1.85), at(1.55, .45, 1.85), at(1.1, .5, 2.32), at(1.1, -.5, 2.32)], 'glass'); s.box(2.92, 2.98, -.95, .95, 1.33, 1.47, 'dark', at=at, floor=True)
    for side in (1, -1): s.face([at(-.5, .6 * side, 1.7), at(1.1, .6 * side, 1.7), at(1.0, .55 * side, 2.25), at(-.5, .55 * side, 2.25)][::side], 'glass'); wheel(s, -.1, 1.15, .2, .14)
    s.box(2.0, 2.3, -.07, .07, 0, .4, 'tyre', at=at, floor=True); s.box(2.1, 2.2, -.04, .04, .3, 1.1, 'metal', at=at)
    for side in (1, -1): s.face([at(-.18, 1.1 * side, .25), at(0, 1.1 * side, .25), at(.05, .35 * side, 1.05), at(-.25, .35 * side, 1.05)][::side], 'metal'); s.face([at(-.18, 1.1 * side, .25), at(0, 1.1 * side, .25), at(.05, .35 * side, 1.05), at(-.25, .35 * side, 1.05)][::-side], 'metal')
    return s


def hull(s, L, B, draught, side, name='hull', bow=.22, low='red', deck='deck', stern=.92, rise=.06):
    """A ship's body from below the water (z 0) up to its deck."""
    h = L / 2; plan = lambda k: [(-h, -B / 2 * stern * k), (h * (1 - 2 * bow), -B / 2 * k), (h * (1 - bow * .75), -B / 2 * .74 * k), (h * (1 - bow * .2), -B / 2 * .3 * k), (h, 0), (h * (1 - bow * .2), B / 2 * .3 * k), (h * (1 - bow * .75), B / 2 * .74 * k), (h * (1 - 2 * bow), B / 2 * k), (-h, B / 2 * stern * k)]
    a, b, c = [(u * .965, v * .9) for u, v in plan(1)], plan(.99), plan(1); up = lambda u: side * (1 + rise * max(0, (u / h - .45) / .55) ** 1.5 * 3)
    for r0, z0, r1, z1, m in ((a, lambda u: -draught, b, lambda u: draught * .12, low), (b, lambda u: draught * .12, c, up, name)):
        for i in range(len(r0)): j = (i + 1) % len(r0); s.face([NORTH(*r0[i], z0(r0[i][0])), NORTH(*r0[j], z0(r0[j][0])), NORTH(*r1[j], z1(r1[j][0])), NORTH(*r1[i], z1(r1[i][0]))], m)
    s.face([NORTH(u, v, up(u) - .02 * side) for u, v in c], deck); return up


def ship_cargo():
    s, at = Shape(), NORTH; hull(s, 100, 16, 5, 6.2)
    names = ['box1', 'box2', 'box3', 'box4', 'steel']
    for i in range(7):
        for j in range(3):
            tall = (2, 3, 3, 2, 3, 2, 1)[i] + (1 if (i + j) % 3 == 0 else 0)
            for k in range(tall): s.box(-24 + i * 9, -24 + i * 9 + 8.5, -7.2 + j * 4.85, -7.2 + j * 4.85 + 4.65, 6.2 + k * 2.55, 6.2 + k * 2.55 + 2.45, names[(i * 3 + j * 2 + k) % 5], at=at)
    s.box(-46, -35, -7.2, 7.2, 6.2, 20, 'white', at=at); s.box(-45, -34.4, -8.2, 8.2, 20, 23, 'white', at=at, floor=True); s.box(-34.38, -34.3, -7.8, 7.8, 21, 22.4, 'glass', at=at); s.box(-44, -40, -2, 2, 23, 27, 'paint', at=at); s.turned([(.25, 23), (.15, 31)], *at(-36, 0)[:2], 'steel', 5)
    for z in (9, 12, 15, 18): s.box(-34.98, -34.92, -6.4, 6.4, z, z + .9, 'glass', at=at)
    return s


def ship_tanker():
    s, at = Shape(), NORTH; hull(s, 100, 17, 6, 4.6, 'dark', deck='red'); s.box(-30, 40, -.9, .9, 5.4, 6.3, 'steel', at=at, floor=True)
    for v in (-4.5, 4.5): s.box(-30, 38, v - .2, v + .2, 5.0, 5.4, 'steel', at=at, floor=True)
    for u in (-22, -8, 6, 20, 33): s.box(u, u + .6, -7, 7, 4.6, 5.8, 'steel', at=at); s.turned([(.9, 4.6), (.9, 5.6)], *at(u + 4, 3)[:2], 'steel', 8); s.turned([(.9, 4.6), (.9, 5.6)], *at(u + 4, -3)[:2], 'steel', 8)
    s.box(2, 3, -5.5, 5.5, 6, 6.8, 'steel', at=at, floor=True); s.turned([(.45, 4.6), (.35, 12)], *at(2.5, 0)[:2], 'steel', 6)
    s.box(-45, -35, -7, 7, 4.6, 16, 'white', at=at); s.box(-44, -34.4, -8.4, 8.4, 16, 18.8, 'white', at=at, floor=True); s.box(-34.38, -34.3, -8, 8, 16.9, 18.2, 'glass', at=at); s.box(-44.5, -41, -1.8, 1.8, 16, 22, 'paint', at=at)
    return s


def ship_passenger():
    s, at = Shape(), NORTH; hull(s, 100, 16, 4.5, 7, 'white', deck='deck', bow=.2)
    for k, (a, b) in enumerate(((-46, 33), (-44, 30), (-41, 27), (-37, 22))):
        z = 7 + k * 2.9; s.box(a, b, -7.6 + k * .3, 7.6 - k * .3, z, z + 2.7, 'white', 'deck', at)
        for side in (1, -1): x = (7.6 - k * .3 + .03) * side; s.face([at(a + 2, x, z + .9), at(b - 1.5, x, z + .9), at(b - 1.5, x, z + 1.9), at(a + 2, x, z + 1.9)][::side], 'glass')
        s.face([at(b + .03, 7 - k * .3, z + .9), at(b + .03, -7 + k * .3, z + .9), at(b + .03, -7 + k * .3, z + 2), at(b + .03, 7 - k * .3, z + 2)], 'glass')
    s.prism([(-30, -2.6), (-22, -2.6), (-22, 2.6), (-30, 2.6)], 18.5, 25, 'paint', at=at, shrink=.5); s.turned([(.3, 18.5), (.12, 27)], *at(14, 0)[:2], 'steel', 5)
    for u in range(-34, 24, 11):
        for side in (1, -1): s.box(u, u + 6, *sorted((7.75 * side, 8.6 * side)), 10.2, 11.8, 'sign', at=at, floor=True)
    return s


def ship_small():
    s, at = Shape(), NORTH; hull(s, 20, 5.6, 1.4, 1.9, 'paint', bow=.3, rise=.16, deck='deck'); s.box(-5.5, 1.5, -1.9, 1.9, 1.9, 4.3, 'white', at=at); s.box(-4.5, 1.0, -1.5, 1.5, 4.3, 6.1, 'white', at=at)
    for side in (1, -1): s.face([at(-4.2, 1.53 * side, 4.9), at(.7, 1.53 * side, 4.9), at(.7, 1.53 * side, 5.7), at(-4.2, 1.53 * side, 5.7)][::side], 'glass')
    s.face([at(1.03, 1.3, 4.9), at(1.03, -1.3, 4.9), at(1.03, -1.3, 5.7), at(1.03, 1.3, 5.7)], 'glass'); s.turned([(.1, 6.1), (.05, 9.6)], *at(-2, 0)[:2], 'steel', 5); s.turned([(.09, 1.9), (.06, 5.4)], *at(-8, 0)[:2], 'steel', 5)
    return s


def ship_sail():
    s, at = Shape(), NORTH; hull(s, 12, 3.8, .9, 1.1, 'white', low='hull', bow=.36, rise=.08, stern=.7); s.box(-1.8, 1.8, -.95, .95, 1.05, 1.6, 'white', at=at); s.turned([(.09, 1.1), (.05, 16)], *at(.9, 0)[:2], 'steel', 6); s.box(-4.6, .9, -.06, .06, 2.1, 2.25, 'steel', at=at, floor=True)
    for side in (1, -1): s.face([at(.75, .02 * side, 2.4), at(-4.5, .35 + .02 * side, 2.4), at(-2.6, .5 + .02 * side, 8.4), at(.7, .02 * side, 15.6)][::side], 'sail'); s.face([at(5.6, .02 * side, 1.5), at(1.3, .5 + .02 * side, 2.0), at(1.0, .02 * side, 13.6)][::side], 'sail')
    return s


VEHICLES = {'bus': bus, 'car': car, 'airliner': airliner, 'light-plane': light_plane, 'ship-cargo': ship_cargo, 'ship-tanker': ship_tanker, 'ship-passenger': ship_passenger, 'ship-small': ship_small, 'ship-sail': ship_sail}


def main():
    wanted = [a for a in sys.argv[1:] if a in VEHICLES] or list(VEHICLES); pictures = Path(sys.argv[sys.argv.index('--pictures') + 1]) if '--pictures' in sys.argv else None
    out = ROOT / '3d/models'; out.mkdir(parents=True, exist_ok=True)
    for name in wanted:
        s = VEHICLES[name](); groups = {}
        for f, m in zip(s.faces, s.names):
            p = [s.points[i] for i in f]
            for k in range(1, len(p) - 1): groups.setdefault(m, []).extend((*q, 0, 0) for q in (p[0], p[k], p[k + 1]))
        size, count = glb(out / f'{name}.glb', groups, looks=LOOKS); print(f'{name:16} {count:6,} triangles {size / 1024:6.0f} KB', flush=True)
        if pictures:
            import bpy
            fresh(); pictures.mkdir(parents=True, exist_ok=True); me = bpy.data.meshes.new(name); me.from_pydata(s.points, [], s.faces); names = sorted(set(s.names))
            for x in names:
                m = bpy.data.materials.new(x); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = rgb(LOOKS[x][0]); b.inputs['Roughness'].default_value = LOOKS[x][1]; b.inputs['Metallic'].default_value = LOOKS[x][2]; me.materials.append(m)
            for f, x in zip(me.polygons, s.names): f.material_index = names.index(x)
            bpy.context.scene.collection.objects.link(o := bpy.data.objects.new(name, me)); sea = name.startswith('ship'); r = 3000
            g = bpy.data.meshes.new('g'); g.from_pydata([(-r, -r, 0), (r, -r, 0), (r, r, 0), (-r, r, 0)], [], [(0, 1, 2, 3)]); m = bpy.data.materials.new('g'); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = rgb('#3f8fa6' if sea else '#8f9088'); g.materials.append(m); bpy.context.scene.collection.objects.link(bpy.data.objects.new('g', g))
            d = max(max(abs(p[0]), abs(p[1])) for p in s.points) * 2.1; photograph([o], pictures / f'{name}.jpg', (-d * .8, d * .75, d * .5), (0, 0, max(p[2] for p in s.points) * .35), (640, 420), 10)


if __name__ == '__main__':
    main()
