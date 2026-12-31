"""Shapes for the landmarks, in metres: x east, y north, z up. Blender turns them into meshes, bakes their stone and shadows into one picture, and this file
writes the GLB. Used by build.py and tools/vehicles/build.py. Needs Blender 5 as a Python module (`pip install bpy`) or Blender itself."""
import io, json, math, struct

TAU = math.tau


class Frame:
    """A place and a direction: local metres (along, left of it, up) to metres on the map."""
    def __init__(self, x=0.0, y=0.0, degrees=0.0, z=0.0):
        self.x, self.y, self.z, self.c, self.s = x, y, z, math.cos(math.radians(degrees)), math.sin(math.radians(degrees))

    def __call__(self, u, v, w=0.0):
        return (self.x + u * self.c - v * self.s, self.y + u * self.s + v * self.c, self.z + w)


HERE = Frame()


def arc(cx, cy, r, a0, a1, n):
    return [(cx + r * math.cos(math.radians(a0 + (a1 - a0) * i / n)), cy + r * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]


def opening(x, z, wide, high, kind='pointed', n=4):
    """The outline of a window or a door in a wall: x is its middle, z its sill, `high` its whole height."""
    h = wide / 2
    if kind == 'flat':
        return [(x - h, z), (x + h, z), (x + h, z + high), (x - h, z + high)]
    if kind == 'round':
        spring = z + high - h
        return [(x - h, z), (x + h, z)] + arc(x, spring, h, 0, 180, 2 * n)
    rise = wide * .866                                          # pointed: two arcs as wide as the opening
    if rise > high * .75:
        rise = high * .75
    r = (h * h + rise * rise) / (2 * h)                         # each arc runs from the springing to the tip
    spring, sweep = z + high - rise, math.degrees(math.asin(min(1, rise / r)))
    right = arc(x + h - r, spring, r, 0, sweep, n)
    left = [(2 * x - px, pz) for px, pz in reversed(right[:-1])]
    return [(x - h, z), (x + h, z)] + right + left


class Shape:
    """Corners and faces with the name of a material."""
    def __init__(self):
        self.points, self.faces, self.names = [], [], []

    def face(self, points, name):
        i = len(self.points)
        self.points += [tuple(map(float, p)) for p in points]
        self.faces.append(list(range(i, i + len(points)))); self.names.append(name)

    def filled(self, ring, holes, place, name, back=False):
        """A flat area with holes. `place` turns its two numbers into a point."""
        import bpy  # noqa: F401  (Blender brings mathutils with it)
        from mathutils import Vector
        from mathutils.geometry import tessellate_polygon
        rings = [ring, *holes]
        flat = [p for r in rings for p in r]
        if not holes and len(ring) == 4:
            return self.face([place(*p) for p in (reversed(ring) if back else ring)], name)
        for t in tessellate_polygon([[Vector((*p, 0)) for p in r] for r in rings]):
            a, b, c = (flat[i] for i in t)
            turn = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
            if abs(turn) < 1e-9:
                continue
            self.face([place(*p) for p in ((a, b, c) if (turn > 0) != back else (a, c, b))], name)

    def prism(self, ring, z0, z1, side, top=None, holes=(), at=HERE, shrink=0.0, floor=False):
        """An outline pulled up. `shrink` moves the upper edge inwards: a wall that leans. The outline may run either way round."""
        ring = anticlockwise(ring); holes = [anticlockwise(h) for h in holes]
        upper = inset(ring, shrink) if shrink else ring
        for low, high in [(ring, upper)] + [(h[::-1], h[::-1]) for h in holes]:
            for i in range(len(low)):
                j = (i + 1) % len(low)
                self.face([at(*low[i], z0), at(*low[j], z0), at(*high[j], z1), at(*high[i], z1)], side)
        self.filled(upper, holes, lambda x, y: at(x, y, z1), top or side)
        if floor:
            self.filled(ring, holes, lambda x, y: at(x, y, z0), side, back=True)

    def box(self, u0, u1, v0, v1, z0, z1, side, top=None, at=HERE, **more):
        self.prism([(u0, v0), (u1, v0), (u1, v1), (u0, v1)], z0, z1, side, top, at=at, **more)

    def wall(self, p, q, z0, z1, side, openings=(), deep=.45, inside='window', at=HERE):
        """The outer face of a wall from p to q (its outside is on the right of that way), with openings that really go in."""
        (x0, y0), (x1, y1) = p, q
        length = math.hypot(x1 - x0, y1 - y0); ux, uy = (x1 - x0) / length, (y1 - y0) / length
        front = lambda a, z: at(x0 + ux * a, y0 + uy * a, z)
        behind = lambda a, z: at(x0 + ux * a - uy * deep, y0 + uy * a + ux * deep, z)
        rings = [anticlockwise(o) for o in openings]
        self.filled([(0, z0), (length, z0), (length, z1), (0, z1)], rings, front, side)
        for r in rings:
            for i in range(len(r)):
                a, b = r[i], r[(i + 1) % len(r)]
                self.face([front(*b), front(*a), behind(*a), behind(*b)], side)
            self.filled(r, [], behind, inside)

    def hall(self, u0, u1, v0, v1, z0, z1, side, roof, at=HERE, south=(), east=(), north=(), west=(), deep=.45, inside='window', parapet=.0):
        """A block with openings in its four sides: (middle along that side seen from outside, sill, width, height, kind)."""
        for (p, q), wanted in zip((((u0, v0), (u1, v0)), ((u1, v0), (u1, v1)), ((u1, v1), (u0, v1)), ((u0, v1), (u0, v0))), (south, east, north, west)):
            self.wall(p, q, z0, z1, side, [opening(*o) for o in wanted], deep, inside, at)
        if parapet:
            t = .45
            inner = [(u0 + t, v0 + t), (u1 - t, v0 + t), (u1 - t, v1 - t), (u0 + t, v1 - t)]
            outer = [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]
            self.filled(outer, [inner], lambda x, y: at(x, y, z1), side)
            for i in range(4):
                a, b = inner[i], inner[(i + 1) % 4]
                self.face([at(*b, z1 - parapet), at(*a, z1 - parapet), at(*a, z1), at(*b, z1)], side)
            self.filled(inner, [], lambda x, y: at(x, y, z1 - parapet), roof)
        else:
            self.filled([(u0, v0), (u1, v0), (u1, v1), (u0, v1)], [], lambda x, y: at(x, y, z1), roof)

    def turned(self, profile, x, y, name, corners=16, at=HERE, start=0.0, sweep=360.0, names=None):
        """A shape from the lathe: (radius, height) from the bottom up. Towers, domes, minarets, columns."""
        whole = abs(sweep) >= 360
        steps = corners if whole else corners + 1
        angles = [math.radians(start + sweep * i / corners) for i in range(steps)]
        for k in range(len(profile) - 1):
            (r0, z0), (r1, z1) = profile[k], profile[k + 1]
            what = names[k] if names else name
            for i in range(corners):
                a, b = angles[i], angles[(i + 1) % steps]
                p = [at(x + r0 * math.cos(a), y + r0 * math.sin(a), z0), at(x + r0 * math.cos(b), y + r0 * math.sin(b), z0),
                     at(x + r1 * math.cos(b), y + r1 * math.sin(b), z1), at(x + r1 * math.cos(a), y + r1 * math.sin(a), z1)]
                if r0 < 1e-6: p = p[1:]
                elif r1 < 1e-6: p = p[:3]
                self.face(p, what)
        r, z = profile[-1]
        if r > 1e-6 and whole:
            self.face([at(x + r * math.cos(a), y + r * math.sin(a), z) for a in angles], names[-1] if names else name)

    def dome(self, x, y, r, z, high, name, corners=20, rings=5, at=HERE):
        self.turned([(r * math.cos(math.pi / 2 * k / rings), z + high * math.sin(math.pi / 2 * k / rings)) for k in range(rings)] + [(0, z + high)], x, y, name, corners, at)

    def merlons(self, path, z, name, wide=1.1, high=1.2, thick=.6, gap=1.0, at=HERE, closed=True, inside=0.0):
        """The teeth on a wall. `inside` moves them in from the edge (the outline runs anticlockwise)."""
        path = list(path)
        for i in range(len(path) if closed else len(path) - 1):
            (x0, y0), (x1, y1) = path[i], path[(i + 1) % len(path)]
            length = math.hypot(x1 - x0, y1 - y0); n = int(length // (wide + gap))                     # the corners stay free, so that no two teeth overlap
            if not n: continue
            ux, uy = (x1 - x0) / length, (y1 - y0) / length; first = (length - n * wide - (n - 1) * gap) / 2
            for k in range(n):
                a, b = first + k * (wide + gap), first + k * (wide + gap) + wide
                c = [(x0 + ux * s - uy * t, y0 + uy * s + ux * t) for s, t in ((a, inside), (b, inside), (b, inside + thick), (a, inside + thick))]
                self.prism(c, z, z + high, name, at=at)

    def gable(self, u0, u1, v0, v1, z, high, tiles, wall, at=HERE, over=.35):
        """A roof with its ridge along u."""
        m = (v0 + v1) / 2; e = over; d = high * e / ((v1 - v0) / 2)
        a, b, c, f = (u0 - e, v0 - e, z - d), (u1 + e, v0 - e, z - d), (u1 + e, m, z + high), (u0 - e, m, z + high)
        g, h = (u1 + e, v1 + e, z - d), (u0 - e, v1 + e, z - d)
        self.face([at(*p) for p in (a, b, c, f)], tiles); self.face([at(*p) for p in (g, h, f, c)], tiles)
        self.face([at(*p) for p in ((u1, v0, z), (u1, v1, z), (u1, m, z + high))], wall)
        self.face([at(*p) for p in ((u0, v1, z), (u0, v0, z), (u0, m, z + high))], wall)

    def flyer(self, u, inner, outer, z_in, z_out, name, at=HERE, thick=.8, deep=1.5, n=5):
        """A flying buttress across the roof of an aisle: from the high wall at v = inner down to the pier at v = outer."""
        top = [(inner + (outer - inner) * t, z_in + (z_out - z_in) * t) for t in (0, 1)]
        under = []
        for i in range(n + 1):
            t = i / n
            under.append((inner + (outer - inner) * t, z_in - deep + (z_out - z_in + deep * .2) * (1 - math.cos(t * math.pi / 2)) ** 1.0 - deep * .6 * t))
        ring = under + [top[1], top[0]]
        for side, back in ((u - thick / 2, outer > inner), (u + thick / 2, outer < inner)):
            self.filled(anticlockwise(ring), [], lambda v, z, s=side: at(s, v, z), name, back=not back)
        for i in range(len(ring)):
            (v0, z0), (v1, z1) = ring[i], ring[(i + 1) % len(ring)]
            quad = [at(u - thick / 2, v0, z0), at(u + thick / 2, v0, z0), at(u + thick / 2, v1, z1), at(u - thick / 2, v1, z1)]
            self.face(quad if outer > inner else quad[::-1], name)

    # ---------- shapes for more than one landmark (task M6) ----------
    def slab(self, p, q, ring, side, thick=.8, openings=(), through=True, deep=.45, inside='window', at=HERE, rim=None):
        """A wall that stands free on the line from p to q (its outside is on the right of that way) and is `thick` behind it. `ring` is its outline as (along, height):
        a gable, a pediment, a row of piers. Its openings go right through (an arcade, an aqueduct, a belfry), or with through=False only `deep` into it,
        where `inside` is what is seen there: one name, or one for each opening."""
        (x0, y0), (x1, y1) = p, q
        length = math.hypot(x1 - x0, y1 - y0); ux, uy = (x1 - x0) / length, (y1 - y0) / length
        layer = lambda d: (lambda a, z: at(x0 + ux * a - uy * d, y0 + uy * a + ux * d, z))
        front, back = layer(0), layer(thick); ring = anticlockwise(ring); holes = [anticlockwise(o) for o in openings]
        self.filled(ring, holes, front, side); self.filled(ring, holes if through else [], back, side, back=True)
        for i in range(len(ring)):                                  # the edge all the way round
            a, b = ring[i], ring[(i + 1) % len(ring)]; self.face([front(*b), front(*a), back(*a), back(*b)], rim or side)
        far = back if through else layer(deep); panes = inside if isinstance(inside, (list, tuple)) else [inside] * len(holes)
        for h, pane in zip(holes, panes):                           # the sides of each opening look into it
            for i in range(len(h)):
                a, b = h[i], h[(i + 1) % len(h)]; self.face([front(*a), front(*b), far(*b), far(*a)], side)
            if not through: self.filled(h, [], far, pane)

    def columns(self, p, q, n, r, z0, z1, name, at=HERE, corners=8, ends=True):
        """A colonnade: n columns in a row from p to q, each with a foot and a head. ends=False keeps half a gap free at both ends."""
        for i in range(n):
            t = (i / (n - 1) if n > 1 else .5) if ends else (i + .5) / n; h = z1 - z0
            self.turned([(r * 1.35, z0), (r * 1.35, z0 + h * .05), (r, z0 + h * .08), (r * .88, z1 - h * .08), (r * 1.4, z1 - h * .03), (r * 1.4, z1)], p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, name, corners, at)

    def hip(self, u0, u1, v0, v1, z, high, tiles, at=HERE, over=.4):
        """A tiled roof that slopes to all four sides, its ridge along the longer side."""
        if v1 - v0 > u1 - u0:
            return self.hip(v0, v1, -u1, -u0, z, high, tiles, lambda a, b, c=0.0: at(-b, a, c), over)
        half = (v1 - v0) / 2; m = (v0 + v1) / 2; low = z - high * over / half; top = z + high
        a, b, c, d = (u0 - over, v0 - over, low), (u1 + over, v0 - over, low), (u1 + over, v1 + over, low), (u0 - over, v1 + over, low); e, f = (u0 + half, m, top), (u1 - half, m, top)
        for face in ((a, b, f, e), (b, c, f), (c, d, e, f), (d, a, e)): self.face([at(*p) for p in face], tiles)
        self.face([at(*p) for p in (d, c, b, a)], tiles)                 # closed from below, where the eaves stand out

    def vault(self, u0, u1, v0, v1, z, high, name, wall, at=HERE, n=6):
        """A round roof over a barrel vault, its crown along u, with both round ends walled up. Byzantine churches wear one over each arm."""
        m, w = (v0 + v1) / 2, (v1 - v0) / 2
        line = [(m - w * math.cos(math.pi * k / n), z + high * math.sin(math.pi * k / n)) for k in range(n + 1)]
        for (va, za), (vb, zb) in zip(line, line[1:]): self.face([at(u0, va, za), at(u1, va, za), at(u1, vb, zb), at(u0, vb, zb)], name)
        self.face([at(u0, v, zz) for v, zz in line], wall); self.face([at(u1, v, zz) for v, zz in reversed(line)], wall)

    def belfry(self, x, y, half, z0, z1, side, at=HERE, wide=None, thick=.5, sill=.9, kind='round', roof='terrace'):
        """One storey of a bell tower, open on all four sides: a wall with an arch on each side, a floor to stand on and a lid."""
        w = wide or half * .9; a = half - thick; arch = lambda mid: [opening(mid, z0 + sill, w, z1 - z0 - sill - .5, kind)]; box = lambda n: [(0, z0), (n, z0), (n, z1), (0, z1)]
        self.slab((x - half, y - half), (x + half, y - half), box(2 * half), side, thick, arch(half), at=at); self.slab((x + half, y + half), (x - half, y + half), box(2 * half), side, thick, arch(half), at=at)
        self.slab((x + half, y - a), (x + half, y + a), box(2 * a), side, thick, arch(a), at=at); self.slab((x - half, y + a), (x - half, y - a), box(2 * a), side, thick, arch(a), at=at)
        inner = [(x - a, y - a), (x + a, y - a), (x + a, y + a), (x - a, y + a)]
        self.face([at(*p, z0 + sill) for p in inner], roof); self.face([at(*p, z1 - .02) for p in reversed(inner)], side); self.face([at(*p, z1) for p in inner], roof)      # the walls bring their own upper edge

    def tiers(self, x, y, r0, run, rise, rows, name, at=HERE, z=0.0, start=-90.0, sweep=180.0, steps=30, stairs=(), stair=None):
        """The seats of a theatre: `rows` steps in rings around (x, y), from the radius r0 outwards and upwards. `stairs` are the pieces of the ring (0 to steps - 1)
        that are a stairway, drawn in the colour `stair`. Returns the radius and the height where the seats end."""
        angles = [math.radians(start + sweep * i / steps) for i in range(steps + 1)]
        P = lambda a, r, h: at(x + r * math.cos(a), y + r * math.sin(a), h)
        for k in range(rows):
            ra, rb, low, high = r0 + k * run, r0 + (k + 1) * run, z + k * rise, z + (k + 1) * rise
            for i in range(steps):
                a, b = angles[i], angles[i + 1]; what = stair if stair and i in stairs else name
                self.face([P(a, ra, low), P(a, ra, high), P(b, ra, high), P(b, ra, low)], what); self.face([P(a, ra, high), P(a, rb, high), P(b, rb, high), P(b, ra, high)], what)
        return r0 + rows * run, z + rows * rise

    def cross(self, x, y, z, high, name, at=HERE, thick=.09):
        """The cross on a dome or a gable, its arms along u."""
        self.box(x - thick, x + thick, y - thick, y + thick, z, z + high, name, at=at); self.box(x - high * .3, x + high * .3, y - thick, y + thick, z + high * .6, z + high * .6 + 2 * thick, name, at=at, floor=True)


def area(ring):
    return sum(ring[i - 1][0] * ring[i][1] - ring[i][0] * ring[i - 1][1] for i in range(len(ring))) / 2


def anticlockwise(ring):
    ring = list(ring)
    return ring if area(ring) > 0 else ring[::-1]


def inset(ring, by):
    """The outline moved inwards by some metres (outwards if negative), corner by corner. For gentle outlines and small amounts."""
    out, n = [], len(ring)
    for i in range(n):
        (x0, y0), (x1, y1), (x2, y2) = ring[i - 1], ring[i], ring[(i + 1) % n]
        a, b = math.hypot(x1 - x0, y1 - y0), math.hypot(x2 - x1, y2 - y1)
        nx0, ny0, nx1, ny1 = -(y1 - y0) / a, (x1 - x0) / a, -(y2 - y1) / b, (x2 - x1) / b
        k = max(.35, 1 + nx0 * nx1 + ny0 * ny1)
        out.append((x1 + by * (nx0 + nx1) / k, y1 + by * (ny0 + ny1) / k))
    return out


# ---------- Blender: colours, stone, shadows ----------
def rgb(code):
    """'#d9bc8a' as Blender wants it: linear light."""
    return tuple((c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4) for c in (int(code[i:i + 2], 16) / 255 for i in (1, 3, 5))) + (1,)


def material(name, colour, second=None, stones=None, mottled=.12, seed=0.0, stain=0.0):
    """A surface as nodes: two colours mixed by noise and, with `stones` = (length, height), the joints between blocks of that size.
    `seed` moves the noise, so that two buildings of one colour are not mottled alike. `stain` (0 to 1) adds what weather does: dark streaks that run down the wall,
    and damp near the ground. kinds.py gives every building its own."""
    import bpy
    m = bpy.data.materials.new(name); m.use_nodes = True
    t = m.node_tree; n, link = t.nodes, t.links.new; n.clear()
    out, sh = n.new('ShaderNodeOutputMaterial'), n.new('ShaderNodeBsdfPrincipled'); sh.inputs['Roughness'].default_value = .9; link(sh.outputs[0], out.inputs[0])
    geo, noise, mix = n.new('ShaderNodeNewGeometry'), n.new('ShaderNodeTexNoise'), n.new('ShaderNodeMix')
    mix.data_type = 'RGBA'; noise.inputs['Scale'].default_value = .22; noise.inputs['Detail'].default_value = 6; link(geo.outputs['Position'], noise.inputs['Vector'])
    ramp = n.new('ShaderNodeMapRange'); ramp.inputs['From Min'].default_value, ramp.inputs['From Max'].default_value = .5 - mottled * 2, .5 + mottled * 2; link(noise.outputs[0], ramp.inputs['Value'])
    link(ramp.outputs[0], mix.inputs['Factor']); mix.inputs['A'].default_value = rgb(colour); mix.inputs['B'].default_value = rgb(second or colour)
    colour_out = mix.outputs['Result']
    if stones:                                                  # blocks run along every wall, whichever way it faces: across = normal x up
        up = n.new('ShaderNodeCombineXYZ'); up.inputs[2].default_value = 1
        cross, unit, dot, xyz, both = (n.new(x) for x in ('ShaderNodeVectorMath', 'ShaderNodeVectorMath', 'ShaderNodeVectorMath', 'ShaderNodeSeparateXYZ', 'ShaderNodeCombineXYZ'))
        cross.operation, unit.operation, dot.operation = 'CROSS_PRODUCT', 'NORMALIZE', 'DOT_PRODUCT'
        link(geo.outputs['True Normal'], cross.inputs[0]); link(up.outputs[0], cross.inputs[1]); link(cross.outputs[0], unit.inputs[0])
        link(unit.outputs[0], dot.inputs[0]); link(geo.outputs['Position'], dot.inputs[1]); link(geo.outputs['Position'], xyz.inputs[0])
        link(dot.outputs['Value'], both.inputs[0]); link(xyz.outputs[2], both.inputs[1])
        brick = n.new('ShaderNodeTexBrick'); brick.inputs['Scale'].default_value = 1; brick.inputs['Brick Width'].default_value, brick.inputs['Row Height'].default_value = stones
        brick.inputs['Mortar Size'].default_value = stones[1] * .09; brick.inputs['Mortar Smooth'].default_value = .5; brick.inputs['Bias'].default_value = 0
        brick.inputs['Color1'].default_value, brick.inputs['Color2'].default_value, brick.inputs['Mortar'].default_value = (1, 1, 1, 1), (.78, .78, .78, 1), (.5, .5, .5, 1)
        link(both.outputs[0], brick.inputs['Vector'])
        times = n.new('ShaderNodeMix'); times.data_type = 'RGBA'; times.blend_type = 'MULTIPLY'; times.inputs['Factor'].default_value = 1
        link(colour_out, times.inputs['A']); link(brick.outputs[0], times.inputs['B']); colour_out = times.outputs['Result']
    if seed:
        move = n.new('ShaderNodeVectorMath'); move.operation = 'ADD'; move.inputs[1].default_value = (seed * 37.1, seed * 17.3, seed * 5.9)
        link(geo.outputs['Position'], move.inputs[0]); link(move.outputs[0], noise.inputs['Vector'])
    if stain:
        place = n.new('ShaderNodeMapping'); place.inputs['Location'].default_value = (seed * 11.7, seed * 23.9, 0); place.inputs['Scale'].default_value = (.55, .55, .07)       # stretched: streaks that run down
        streaks, cut, wet, damp, both, dark = (n.new(x) for x in ('ShaderNodeTexNoise', 'ShaderNodeMapRange', 'ShaderNodeSeparateXYZ', 'ShaderNodeMapRange', 'ShaderNodeMath', 'ShaderNodeMix'))
        streaks.inputs['Scale'].default_value = 1; streaks.inputs['Detail'].default_value = 3; link(geo.outputs['Position'], place.inputs['Vector']); link(place.outputs[0], streaks.inputs['Vector'])
        cut.inputs['From Min'].default_value, cut.inputs['From Max'].default_value, cut.inputs['To Min'].default_value, cut.inputs['To Max'].default_value = .42, .68, 1, 1 - .5 * stain; link(streaks.outputs[0], cut.inputs['Value'])
        damp.inputs['From Min'].default_value, damp.inputs['From Max'].default_value, damp.inputs['To Min'].default_value, damp.inputs['To Max'].default_value = -.2, 1.5, 1 - .45 * stain, 1
        link(geo.outputs['Position'], wet.inputs[0]); link(wet.outputs[2], damp.inputs['Value']); both.operation = 'MULTIPLY'; link(cut.outputs[0], both.inputs[0]); link(damp.outputs[0], both.inputs[1])
        dark.data_type = 'RGBA'; dark.blend_type = 'MULTIPLY'; dark.inputs['Factor'].default_value = 1; grey = n.new('ShaderNodeCombineColor')
        for i in range(3): link(both.outputs[0], grey.inputs[i])
        link(colour_out, dark.inputs['A']); link(grey.outputs[0], dark.inputs['B']); colour_out = dark.outputs['Result']
    link(colour_out, sh.inputs['Base Color'])
    return m


STONE = {'stone': ('#dcc08d', '#c5a370', (1.1, .5)), 'old': ('#cdb284', '#a98e63', (1.3, .55)), 'terrace': ('#cbbd9f', '#b5a686', None), 'tiles': ('#b9603c', '#a14f30', (.5, .35)), 'lead': ('#8f9aa3', '#7b868f', None),
         'white': ('#f1ece0', '#e3dccb', None), 'shade': ('#8d7752', '#75623f', None), 'door': ('#6d4a2f', '#573822', None), 'grass': ('#6fa04a', '#629140', None), 'line': ('#eef2ea', '#eef2ea', None),
         'seats': ('#d9d9d6', '#c4c6c6', (1.6, .9)), 'orange': ('#e88a2c', '#df7f22', (1.6, .9)), 'steel': ('#c7ccd1', '#b6bcc2', None), 'concrete': ('#bdbab2', '#aaa79f', None), 'green': ('#5d7a68', '#4e6a59', None),
         'ochre': ('#dcb67c', '#cba266', (.9, .45)), 'cream': ('#efe6d3', '#e1d5bc', (1.0, .5)), 'pale': ('#ddd0b2', '#cbbd9c', (1.3, .45)), 'granite': ('#8d9194', '#75797c', None), 'marble': ('#eeebe4', '#dedad0', None),
         'bronze': ('#7a6238', '#63502c', None), 'earth': ('#b9ad82', '#a99d74', None),
         # task L0, for kinds.py: plaster and limewash, wood, shutters, the slabs of a tower block, a plain flag
         'plaster': ('#ead8b4', '#dcc69c', None), 'lime': ('#f3ecdc', '#e6dcc6', None), 'wood': ('#7d5636', '#614027', None), 'shutter': ('#56705f', '#4a6252', None), 'slabs': ('#f0ebe0', '#e2dccd', None),
         'flag': ('#efe9da', '#e6dfcd', None), 'rubble': ('#d2b98c', '#b99c6c', (.6, .32)),
         # task L7, for the ancient sites: the deck of a shelter over a dig, the red-brown steel of its frame, bare rock, a mosaic floor
         'roofing': ('#d8d6cf', '#c6c4bc', (1.2, 30)), 'rust': ('#8e4a36', '#7c3f2e', None), 'rock': ('#d6b983', '#bfa06a', None), 'mosaic': ('#cdbfa6', '#a89074', (.5, .5))}
PLAIN = {'window': '#33414c', 'pane': '#2a343d'}                  # each stays a material of its own: the page lights `window` at night, and `pane` is a window that stays dark


def mesh(shape, name='model'):
    import bpy, bmesh
    me = bpy.data.meshes.new(name); me.from_pydata(shape.points, [], shape.faces); names = sorted(set(shape.names)); own = getattr(shape, 'look', {})       # kinds.py: this building's own colours and stains
    for x in names:
        if x in own: me.materials.append(material(x, *own[x][:4], **own[x][4]))
        elif x in STONE: me.materials.append(material(x, *STONE[x]))
        else:
            m = bpy.data.materials.new(x); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = rgb(getattr(shape, 'glass', {}).get(x, PLAIN[x])); m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .25; me.materials.append(m)
    for f, x in zip(me.polygons, shape.names): f.material_index = names.index(x)
    b = bmesh.new(); b.from_mesh(me); bmesh.ops.remove_doubles(b, verts=b.verts, dist=.002)
    bmesh.ops.dissolve_degenerate(b, dist=.002, edges=b.edges); b.to_mesh(me); b.free(); me.validate()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    return o


def bake(o, size=1024, reach=7.0, samples=48):
    """Lays the surface out flat and paints its colours and its shadows into one picture. Returns that as an array."""
    import bpy, numpy as np
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = samples
    s.world = s.world or bpy.data.worlds.new('w'); s.world.light_settings.distance = reach
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    if not o.data.uv_layers: o.data.uv_layers.new(name='uv')
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(50), island_margin=.0015, area_weight=0, correct_aspect=True, scale_to_bounds=False)
    bpy.ops.object.mode_set(mode='OBJECT')
    g = bpy.data.meshes.new('ground'); r = 400; g.from_pydata([(-r, -r, -.06), (r, -r, -.06), (r, r, -.06), (-r, r, -.06)], [], [(0, 1, 2, 3)]); ground = bpy.data.objects.new('ground', g); s.collection.objects.link(ground)
    pictures = []
    for kind in ('DIFFUSE', 'AO'):
        im = bpy.data.images.new(kind, size, size, float_buffer=True); im.colorspace_settings.name = 'Non-Color' if kind == 'AO' else 'sRGB'
        for m in o.data.materials:
            node = m.node_tree.nodes.new('ShaderNodeTexImage'); node.image = im; m.node_tree.nodes.active = node
        s.render.bake.margin = 3; s.render.bake.use_pass_direct = s.render.bake.use_pass_indirect = False; s.render.bake.use_pass_color = True
        s.cycles.samples = 1 if kind == 'DIFFUSE' else samples
        bpy.ops.object.bake(type=kind)
        a = np.empty(size * size * 4, dtype=np.float32); im.pixels.foreach_get(a); pictures.append(a.reshape(size, size, 4)[::-1, :, :3])
        for m in o.data.materials: m.node_tree.nodes.remove(m.node_tree.nodes.active)
    bpy.data.objects.remove(ground)
    colour, shadow = pictures
    linear = np.clip(colour, 0, 1) * (.28 + .72 * np.clip(shadow, 0, 1) ** 1.15)                 # both are linear light
    return (np.where(linear <= .0031308, linear * 12.92, 1.055 * np.clip(linear, 1e-9, None) ** (1 / 2.4) - .055) * 255 + .5).clip(0, 255).astype('uint8')


# ---------- the file ----------
def triangles(o):
    """name of the material -> corners (x, y, z, u, v), three for each triangle"""
    me = o.data; me.calc_loop_triangles(); uv = me.uv_layers.active.data if me.uv_layers else None; out = {}
    for t in me.loop_triangles:
        rows = out.setdefault(me.materials[t.material_index].name.split('.')[0], [])
        for v, l in zip(t.vertices, t.loops):
            c = me.vertices[v].co; rows.append((c.x, c.y, c.z, *(uv[l].uv if uv else (0, 0))))
    return out


def glb(path, groups, picture=None, quality=80, looks=None):
    """groups: name -> corners. Names in `looks` get (colour, roughness, metal, glow); all others wear the picture. Faces are flat: the file holds no normals."""
    import numpy as np
    blob, views, accessors, prims, mats, images = b'', [], [], [], [], []

    def put(data, target=None):
        nonlocal blob
        blob += b'\0' * (-len(blob) % 4); views.append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(data), **({'target': target} if target else {})}); blob += data
        return len(views) - 1
    merged = {}
    for name, rows in groups.items(): merged.setdefault(name if looks and name in looks else 'body', []).extend(rows)
    for name in sorted(merged):
        a = np.array(merged[name], dtype=np.float64); key = np.column_stack([np.round(a[:, :3], 3), np.round(a[:, 3:5], 5)]) if name == 'body' else np.round(a[:, :3], 3)
        unique, index = np.unique(key, axis=0, return_inverse=True); index = index.reshape(-1)
        p = np.column_stack([unique[:, 0], unique[:, 2], -unique[:, 1]]).astype('<f4')              # glTF has y up, and z to the south
        accessors.append({'bufferView': put(p.tobytes(), 34962), 'componentType': 5126, 'count': len(p), 'type': 'VEC3', 'min': p.min(0).tolist(), 'max': p.max(0).tolist()})
        attributes = {'POSITION': len(accessors) - 1}
        if name == 'body' and picture is not None:
            t = np.column_stack([unique[:, 3], 1 - unique[:, 4]]); t = (np.clip(t, 0, 1) * 65535 + .5).astype('<u2')
            accessors.append({'bufferView': put(t.tobytes(), 34962), 'componentType': 5123, 'normalized': True, 'count': len(t), 'type': 'VEC2'}); attributes['TEXCOORD_0'] = len(accessors) - 1
        big = len(p) > 65535
        accessors.append({'bufferView': put(index.astype('<u4' if big else '<u2').tobytes(), 34963), 'componentType': 5125 if big else 5123, 'count': len(index), 'type': 'SCALAR'})
        prims.append({'attributes': attributes, 'indices': len(accessors) - 1, 'material': len(mats)})
        colour, rough, metal, glow = (looks or {}).get(name, ('#ffffff', .95, 0, 0)); f = list(rgb(colour))
        mats.append({'name': name, 'pbrMetallicRoughness': {'baseColorFactor': f, 'metallicFactor': metal, 'roughnessFactor': rough, **({'baseColorTexture': {'index': 0}} if 'TEXCOORD_0' in attributes else {})},
                     **({'emissiveFactor': [c * glow for c in f[:3]]} if glow else {})})
    g = {'asset': {'version': '2.0', 'generator': 'levantine-watch tools/landmarks, made in Blender'}, 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'mesh': 0}], 'meshes': [{'primitives': prims}], 'materials': mats,
         'accessors': accessors, 'bufferViews': views}
    if picture is not None:
        from PIL import Image
        f = io.BytesIO(); Image.fromarray(picture).save(f, 'JPEG', quality=quality, subsampling=0); v = put(f.getvalue())
        g.update(images=[{'bufferView': v, 'mimeType': 'image/jpeg'}], samplers=[{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 33071, 'wrapT': 33071}], textures=[{'source': 0, 'sampler': 0}])
    blob += b'\0' * (-len(blob) % 4); g['buffers'] = [{'byteLength': len(blob)}]
    head = json.dumps(g, separators=(',', ':')).encode(); head += b' ' * (-len(head) % 4)
    data = b'glTF' + struct.pack('<II', 2, 28 + len(head) + len(blob)) + struct.pack('<II', len(head), 0x4E4F534A) + head + struct.pack('<II', len(blob), 0x004E4942) + blob
    with open(path, 'wb') as f: f.write(data)
    return len(data), sum(a['count'] for a in accessors if a['type'] == 'SCALAR') // 3


def fresh():
    import bpy
    bpy.ops.wm.read_factory_settings(use_empty=True)


def photograph(objects, path, eye, target, size=(960, 640), samples=24, sun=(38, 215), lens=35):
    """A picture of the model in Blender, for whoever builds it."""
    import bpy
    from mathutils import Vector
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = samples; s.cycles.use_denoising = True
    s.render.resolution_x, s.render.resolution_y = size; s.render.filepath = str(path); s.render.image_settings.file_format = 'JPEG' if str(path).endswith('jpg') else 'PNG'
    s.view_settings.view_transform = 'AgX'
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); s.collection.objects.link(cam); s.camera = cam; cam.data.lens = lens; cam.data.clip_end = 5000
    cam.location = eye; cam.rotation_euler = (Vector(target) - Vector(eye)).to_track_quat('-Z', 'Y').to_euler()
    light = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); s.collection.objects.link(light); light.data.energy = 3.6; light.data.angle = .01; light.data.color = (1, .95, .86)
    high, way = map(math.radians, sun); light.rotation_euler = (math.pi / 2 - high, 0, math.pi - way)
    s.world = s.world or bpy.data.worlds.new('w'); s.world.use_nodes = True; bg = s.world.node_tree.nodes.get('Background') or s.world.node_tree.nodes.new('ShaderNodeBackground'); bg.inputs[0].default_value = (.55, .7, .92, 1); bg.inputs[1].default_value = .75
    bpy.ops.render.render(write_still=True)
    for o in (cam, light): bpy.data.objects.remove(o)
