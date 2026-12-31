"""Buildings of the kinds that Cyprus has many of, for build.py: a function takes the outline of a building and a few measures, and gives a `Shape`.

    church      one aisle or three; vault, gable or domes on drums; apse; porch with arches on any side; belfry on the front or at a corner
    gothic      Gothic church: buttresses, tall pointed windows, an apse with several sides; whole, or a ruin with broken walls and no roof; a minaret if it became a mosque
    mosque      hall with one dome, several, or a tiled roof; porch with arches; a minaret with one or two balconies at any corner, or none
    yard        wings round a yard with arcades on one or two floors, for inns and monasteries; gate and chimneys
    mansion     mansion of the Ottoman time on any outline: stone to the street, a closed wooden balcony over the door, arches and plaster towards the yard
    house       town house: two floors, stone below and plaster above, shutters, a closed wooden balcony on brackets over the street, tiles with wide eaves, a yard wall
    office      office of the British time: dressed stone, arcade, cornice, flags of no country
    civic       office, court or school of the British time on any outline, also round a yard: arcades with a verandah above on chosen sides, tiles over wide eaves
    tower       tower block: floors as slabs, balconies in a pattern, glass between them, a lower building at its foot, plant room or garden on top; any outline, also curved
    stack       the floors of a tower that is no straight box: each floor has its own outline and its own balconies (with `podium`, `rounded`, `out`, `moved`)
    watchtower  sloping foot, corbels, parapet or battlements, a door high up
    ruins       rooms (`room`) and round towers (`round_tower`) of a castle on a rock, whole or broken, as a group that stands at a place of its own
    theatre     the half bowl of an ancient theatre or odeon: orchestra, seats in steps, stairways, the walk above them, the walls at both ends, the foot of the stage
    shelter     a light roof on posts over the floors of a dig, on any outline
    (ancient sites, task L7: `pillars` is a row of columns of which some stand and some are stumps, `footings` are the low walls of a dig, `steps` a flight of stairs)
    block       a plain building on any outline with a flat roof behind a low wall and rows of small windows: the wings of a manor, a bath house (task L9)

How an outline is laid out (`Lay`): its frame comes from its longest side. `u` runs along that side and `v` to the left of it; length and width are the box round the outline in
that frame, and the middle of the box is the origin. Sides and corners are named by the compass ('n', 'se', ...): the nearest side or corner of the box is taken.

Each building is under 1,500 triangles and, with its skin of 512 pixels, under 100 KB. The colours are the stone, plaster and tiles of Cyprus: warm, not grey.
Two buildings of one kind do not look like copies: `Look` draws colour, stains and proportions from the name of the building, so they are always the same for the same building.
A window is `window` (the page lights it at night) or `pane` (it stays dark), so that a tower has an uneven pattern of lit windows.
What these functions draw is a kind of building, not this building: say in `INFO` what was measured and what was estimated."""
import colorsys, math, random, zlib

from shapes import Frame, Shape, STONE, anticlockwise, arc, area, inset, opening

FOOT = -4.0                                          # every wall starts this far below the ground: the ground of the map is not level
HERE = Frame()
COMPASS = {'e': 0, 'ne': 45, 'n': 90, 'nw': 135, 'w': 180, 'sw': 225, 's': 270, 'se': 315}
WEATHERED = ('rock', 'roofing', 'stone', 'old', 'ochre', 'cream', 'pale', 'plaster', 'lime', 'rubble', 'white', 'slabs', 'terrace', 'tiles', 'concrete')       # surfaces that the rain stains
LATER = ('roofing', 'rust', 'rock', 'mosaic')                    # surfaces of task L7
row = lambda a, b, n: [a + (b - a) * (i + .5) / n for i in range(n)]                    # n places evenly along a wall
grow = lambda ring, by: inset(ring, -by)


# ---------- what makes one building differ from the next of its kind ----------
class Look:
    """Numbers drawn from the name of a building: always the same for the same name, different for another."""
    def __init__(self, name):
        self.name, self.r = name, random.Random(zlib.crc32(name.encode('utf-8')))

    def near(self, x, by=.07):
        return x * (1 + self.r.uniform(-by, by))

    def pick(self, *choices):
        return choices[int(self.r.random() * len(choices))]

    def lit(self, share):
        """The name of a window: `share` of them are lit at night."""
        return 'window' if self.r.random() < share else 'pane'


def tint(code, hue, light, sat):
    h, l, s = colorsys.rgb_to_hls(*(int(code[i:i + 2], 16) / 255 for i in (1, 3, 5)))
    return '#' + ''.join(f'{round(255 * c):02x}' for c in colorsys.hls_to_rgb((h + hue) % 1, min(.97, max(.03, l * (1 + light))), min(1, max(0, s * (1 + sat)))))


def start(name, skin=512, stone=None, **own):
    """A new shape and its `Look`. Every surface gets this building's own shade and stains. own: plaster='#e8cfa0' paints a surface in a colour of your choice.
    stone='salamis': the shade and the stains are drawn from that name and not from the building's: the buildings of one ancient city are of the same stone."""
    s, look = Shape(), Look(name); s.look, s.skin = {}, skin; tone = Look(stone) if stone else look
    for key, (a, b, stones) in STONE.items():
        if key in own: a, b = own[key], tint(own[key], 0, -.07, 0)
        r = Look((stone or name) + key).r if key in LATER else tone.r              # a surface that came later draws its own numbers: the buildings that stood before stay as they were
        shift = (r.uniform(-.012, .012), r.uniform(-.045, .045), r.uniform(-.12, .12))
        s.look[key] = (tint(a, *shift), tint(b, *shift), stones, .12, {'seed': r.uniform(1, 90), 'stain': r.uniform(.3, .65) if key in WEATHERED else 0.0})
    return s, look


def write(path, o, picture, shape, most=98e3):
    """The file of a building: the mesh `o` of `shape` with its skin `picture`. A building of a kind must stay under 100 KB, and most of a file is its picture:
    so the picture is saved a little coarser, step by step, until the file fits. Gives (bytes, triangles)."""
    from shapes import PLAIN, glb, triangles
    looks = {k: (getattr(shape, 'glass', {}).get(k, v), .25, 0, 0) for k, v in PLAIN.items()}; groups = triangles(o)
    for quality in (80, 74, 68, 62) if getattr(shape, 'skin', 0) == 512 else (80,):
        size, count = glb(path, groups, picture, quality=quality, looks=looks)
        if size < most: break
    return size, count


# ---------- the outline ----------
class Lay:
    """An outline laid along its longest side. at: its frame; long, wide: the box round it; ring: the outline in that frame; turn: the direction of u in degrees.
    u='e' turns the frame so that u points to the compass side nearest east (four choices, a quarter turn apart); with along=True only the two along the longest side.
    front='s' turns it so that the side v = -wide / 2 looks south: the front of a house or an office, with u running along the street."""
    def __init__(self, ring, u=None, front=None, along=False):
        ring = anticlockwise(ring); i = max(range(len(ring)), key=lambda i: math.dist(ring[i - 1], ring[i])); (x0, y0), (x1, y1) = ring[i - 1], ring[i]
        base = math.degrees(math.atan2(y1 - y0, x1 - x0)); want = COMPASS[u] if u else COMPASS[front] + 90 if front else None
        if want is None: turn = (base + 90) % 180 - 90                                       # no wish: u looks into the eastern half
        else: turn = max((base + k * 90 for k in ((0, 2) if along else range(4))), key=lambda d: math.cos(math.radians(d - want)))
        c, n = math.cos(math.radians(turn)), math.sin(math.radians(turn)); us, vs = [x * c + y * n for x, y in ring], [y * c - x * n for x, y in ring]
        um, vm = (min(us) + max(us)) / 2, (min(vs) + max(vs)) / 2
        self.turn, self.long, self.wide = turn, max(us) - min(us), max(vs) - min(vs); self.at = Frame(um * c - vm * n, um * n + vm * c, turn)
        self.ring = [(a - um, b - vm) for a, b in zip(us, vs)]; self.map = ring

    def side(self, name):
        """Which side of the box looks that way: 'e' (u = +long / 2), 'n' (v = +wide / 2), 'w' or 's', in the frame's own terms."""
        return 'enws'[round((COMPASS[name] - self.turn) / 90) % 4]

    def corner(self, name):
        """The corner of the box nearest that compass corner, as two signs for u and v."""
        a = math.radians(COMPASS[name] - self.turn)
        return (1 if math.cos(a) > 0 else -1), (1 if math.sin(a) > 0 else -1)


def edge(side, u0, u1, v0, v1):
    """The wall on that side of a box, from its left end to its right end as seen from outside."""
    return {'s': ((u0, v0), (u1, v0)), 'e': ((u1, v0), (u1, v1)), 'n': ((u1, v1), (u0, v1)), 'w': ((u0, v1), (u0, v0))}[side]


def simpler(ring, most):
    """The outline with at most `most` corners: the corner that matters least goes first."""
    ring = list(ring)
    while len(ring) > most:
        i = min(range(len(ring)), key=lambda i: abs(area([ring[i - 1], ring[i], ring[(i + 1) % len(ring)]])))
        ring.pop(i)
    return ring


# ---------- parts ----------
def face(s, p, q, outline, holes=(), at=HERE, side='stone', deep=0.0, back=None):
    """One side of a wall from p to q (its outside is on the right of that way), of any outline given as (along, height), with holes.
    deep: how far the sides of the holes go in. back: what closes them there, as a name, or nothing: then something else must stand behind."""
    (x0, y0), (x1, y1) = p, q; n = math.dist(p, q); ux, uy = (x1 - x0) / n, (y1 - y0) / n
    layer = lambda d: (lambda a, z: at(x0 + ux * a - uy * d, y0 + uy * a + ux * d, z)); front, far = layer(0), layer(deep); holes = [anticlockwise(h) for h in holes]
    s.filled(anticlockwise(outline), holes, front, side)
    for h in holes if deep else ():
        for i in range(len(h)): a, b = h[i], h[(i + 1) % len(h)]; s.face([front(*a), front(*b), far(*b), far(*a)], side)
        if back: s.filled(h, [], far, back)


def panes(s, p, q, holes, at=HERE, name='window', out=.04):
    """Windows or doors laid flat on the wall from p to q, a few centimetres in front of it. They cost a tenth of a real opening. name: one, or one for each."""
    (x0, y0), (x1, y1) = p, q; n = math.dist(p, q); ux, uy = (x1 - x0) / n, (y1 - y0) / n
    for k, h in enumerate(holes): s.filled(anticlockwise(h), [], lambda a, z: at(x0 + ux * a + uy * out, y0 + uy * a - ux * out, z), name if isinstance(name, str) else name[k])


def shuttered(s, p, q, places, z, wide, high, at, look, shut=.3, lit=.6):
    """Windows with wooden shutters: open ones stand beside the glass, closed ones cover it."""
    for m in places:
        if look.r.random() < shut: panes(s, p, q, [opening(m, z, wide, high, 'flat')], at, 'shutter')
        else: panes(s, p, q, [opening(m, z, wide * .56, high, 'flat'), opening(m - wide * .53, z, wide * .46, high, 'flat'), opening(m + wide * .53, z, wide * .46, high, 'flat')], at, [look.lit(lit), 'shutter', 'shutter'])


def base(s, ring, at=HERE, name='old', holes=()):
    """The foot under the whole outline, down into the ground."""
    s.prism(ring, FOOT, .02, name, holes=holes, at=at)


def minaret(s, x, y, z, high, r, at, balcony=.62, balconies=1, cap='lead', corners=14, side='stone'):
    """A minaret on (x, y) from z up to `high`, r thick: a foot, a shaft, one or two balconies and a pointed cap of lead, or of stone (cap='stone') as on a few in Cyprus."""
    b = z + (high - z) * balcony; tip = high - (high - z) * .16; foot = min(3.4, (high - z) * .12)
    line = [(r * 1.45, z), (r * 1.45, z + foot * .65), (r, z + foot), (r * .96, b - 1.2), (r * 1.75, b), (r * 1.75, b + 1.05), (r * .92, b + 1.05)]
    if balconies > 1: c = b + (tip - b) * .52; line += [(r * .9, c - 1.0), (r * 1.55, c), (r * 1.55, c + .95), (r * .88, c + .95)]
    line += [(r * .86, tip), (r * 1.12, tip), (.06, high - 1.0), (.05, high)]
    s.turned(line, x, y, 'white', corners, at, names=[side] * (len(line) - 3) + [cap if cap != 'stone' else side] * 2)
    a = math.radians(200); w = r * .42                                             # the door to the balcony
    s.face([at(x + r * .97 * math.cos(a) + w * i * math.sin(a), y + r * .97 * math.sin(a) - w * i * math.cos(a), h) for i, h in ((-1, b + 1.05), (1, b + 1.05), (1, b + 2.6), (-1, b + 2.6))], 'shade')


def bell_tower(s, x, y, half, foot, stages, side, at, cap='lead', lantern=True):
    """A bell tower on (x, y): a closed foot up to `foot`, then open storeys of the given heights, each a little narrower, an eight-sided lantern and a small dome. Returns its height."""
    s.box(x - half, x + half, y - half, y + half, FOOT, foot, side, at=at); z = foot
    for k, h in enumerate(stages):
        r = half - .18 * (k + 1); s.box(x - r - .2, x + r + .2, y - r - .2, y + r + .2, z - .3, z - .04, side, at=at, floor=True); s.belfry(x, y, r, z, z + h, side, at, wide=r * .95, thick=.45, sill=.7); z += h
    r = half - .18 * len(stages) - .3
    if lantern:
        s.turned([(r, z), (r, z + 2.2), (r + .15, z + 2.2), (r + .15, z + 2.4)], x, y, side, 8, at, start=22.5)
        for k in range(8): p = Frame(*at(x, y)[:2], math.degrees(math.atan2(at(1, 0)[1] - at(0, 0)[1], at(1, 0)[0] - at(0, 0)[0])) + 45 * k); s.filled(opening(0, z + .4, r * .42, 1.5, 'round', 2), [], lambda a, b, p=p, r=r: p(r * math.cos(math.radians(22.5)) + .03, a, b), 'shade')
        z += 2.4
    s.dome(x, y, r + .1, z, r * 1.0, cap, 10, 3, at); s.cross(x, y, z + r, .9, 'white', at)
    return z + r + .9


def oval(x, z, wide, high, n=10):
    return [(x + wide / 2 * math.cos(math.tau * k / n), z + high / 2 * math.sin(math.tau * k / n)) for k in range(n)]


def arcade(s, p, q, z0, z1, n, at, side, kind='round', thick=.6, rim=None):
    """A wall that stands free from p to q with n arches right through it: the front of a porch. The arches are as high as the wall allows."""
    length = math.dist(p, q); bay = length / n; wide = bay * .74
    s.slab(p, q, [(0, z0), (length, z0), (length, z1), (0, z1)], side, thick, [opening(m, z0, wide, z1 - z0 - .75, kind, 2) for m in row(0, length, n)], at=at, rim=rim)


def porch(s, side, n, depth, high, box, at, wall, roof, kind='round', ends=True):
    """A porch along one side of a box (u0, u1, v0, v1), `depth` in front of it: n arches at the front, one at each end, and a roof that leans against the wall (tiles) or lies flat."""
    p, q = edge(side, *box); ux, uy = (q[0] - p[0]) / math.dist(p, q), (q[1] - p[1]) / math.dist(p, q); out = (uy * depth, -ux * depth)
    a, b = (p[0] + out[0], p[1] + out[1]), (q[0] + out[0], q[1] + out[1])
    arcade(s, a, b, 0, high, n, at, wall, kind)
    if ends: arcade(s, p, (a[0] + ux * .6, a[1] + uy * .6), 0, high, 1, at, wall, kind, thick=.5); arcade(s, (b[0] - ux * .6, b[1] - uy * .6), q, 0, high, 1, at, wall, kind, thick=.5)
    lift = .9 if roof == 'tiles' else 0; o = .35 if roof == 'tiles' else 0
    s.face([at(a[0] + out[0] / depth * o, a[1] + out[1] / depth * o, high + .05 - o * lift / depth), at(b[0] + out[0] / depth * o, b[1] + out[1] / depth * o, high + .05 - o * lift / depth), at(*q, high + .05 + lift), at(*p, high + .05 + lift)], roof)
    for c, d, turned in ((p, a, False), (b, q, True)) if lift else ():                           # the two ends under a leaning roof
        tri = [at(*c, high), at(*d, high), at(*(c if not turned else d), high + .05 + lift)]; s.face(tri if turned else tri[::-1], wall)
    s.prism([p, q, b, a], FOOT, .12, 'old', at=at)                                          # its floor


# ---------- the kinds ----------
def church(ring, name, aisles=1, roof='vault', domes=1, apse='e', porch_at=None, arches=5, belfry='front', high=None, bays=None, wall=None, cap='tiles', buttresses=0, rise=None, stages=None, cover='terrace', depth=None, tower_at=None, lean='tiles', porch_roof='tiles', lantern=False, drum=None, dome=.85, arch='round'):
    """An Orthodox church. roof: 'vault', 'gable', or 'domes' (how many: `domes`) on drums. apse: the compass side it looks to. porch_at: 'n', 's' or 'w' side by the compass, with
    `arches` (`depth`: how deep it is). belfry: 'front' (an open gable with bells over the door), a compass corner such as 'nw' (a tower), or None. stages: the heights of the open storeys of a
    taller tower at that corner, such as (3.2, 2.8), with an eight-sided `lantern` on top or without; tower_at: its place (u, v) in the church's own frame, if it stands beside the church and not in its corner.
    buttresses: how many stand along each long side, inside the outline (the walls move in). rise: the height of the roof as a share of its half width, for a low one.
    cover: what a vault is covered with ('terrace', 'tiles', 'lead'). lean: what covers the aisles of a church with three ('tiles', or 'terrace' for a flat pale roof).
    arch: the arches of the porch, 'round' or 'pointed'. drum: the height of the drum under a dome, for a high one; dome: the height of a dome as a share of its radius (.85; .5 for a flat one).

        church(OSM['agios-x']['o'][0], 'agios-x', aisles=3, roof='domes', domes=2, porch_at='s', belfry='sw')"""
    lay = Lay(ring, u=apse, along=True); at0, L, W = lay.at, lay.long, lay.wide; s, look = start(name); wall = wall or look.pick('stone', 'stone', 'rubble', 'lime')
    base(s, lay.ring, at0); w, v0, v1 = -L / 2, -W / 2, W / 2; d0 = look.near(3.1); depth = depth or d0; where = porch_at and lay.side(porch_at); out = .9 if buttresses else 0; v0 += out; v1 -= out
    if where == 's': v0 += depth
    if where == 'n': v1 -= depth
    if where == 'w': w += depth
    c, b = (v0 + v1) / 2, (v1 - v0) / 2; at = lambda u, v, z=0.0: at0(u, v + c, z)                 # the body of the church, with v = 0 along its middle
    h = high or look.near(b * (1.15 if aisles == 1 else .95) + 2.4); ra = b * (.62 if aisles == 1 else .4); e = L / 2 - ra; n = b if aisles == 1 else b * .46
    bays = bays or max(2, round((e - w) / look.near(4.4))); ww = look.near(.85); r0 = look.near(.5); rise = n * (rise or r0)
    lights = lambda z, tall: [opening(m, z, ww, tall, 'round', 2) for m in row(0, e - w, bays)]
    if aisles == 3:
        low = h * .66
        for sign in (-1, 1):
            a0, a1 = sorted((sign * (n - .06), sign * b)); s.box(w, e, a0, a1, 0, low, wall, at=at)
            s.face([at(w - .2, sign * (b + .3), low - .12), at(e + .2, sign * (b + .3), low - .12), at(e + .2, sign * n, low + (b - n) * .34), at(w - .2, sign * n, low + (b - n) * .34)][::sign], lean)
            for u, turn in ((w, sign > 0), (e, sign < 0)): tri = [at(u, sign * b, low), at(u, sign * n, low), at(u, sign * n, low + (b - n) * .34)]; s.face(tri if turn else tri[::-1], wall)
            panes(s, *edge('s' if sign < 0 else 'n', w, e, -b, b), lights(low * .34, low * .4), at)
        s.box(w, e, -n, n, low - .4, h, wall, 'terrace', at)
        for side in 'sn': panes(s, *edge(side, w, e, -n, n), lights(low + (b - n) * .34 + .5, max(.8, h - low - (b - n) * .34 - 1.1)), at)
    else:
        s.box(w, e, -b, b, 0, h, wall, 'terrace', at)
        for side in 'sn': panes(s, *edge(side, w, e, -b, b), lights(h * .42, h * .3), at)
    top = h
    for k in range(buttresses + 1) if buttresses else ():                                   # buttresses: one at each end of every bay, with a sloping head
        for sign in (-1, 1):
            u = w + .6 + (e - w - 1.2) * k / buttresses; a0, a1 = sorted((sign * (b - .05), sign * (b + out)))
            s.box(u - .6, u + .6, a0, a1, FOOT, h * .78, wall, at=at); s.face([at(u - .6, sign * (b + out), h * .78), at(u + .6, sign * (b + out), h * .78), at(u + .6, sign * b, h * .97), at(u - .6, sign * b, h * .97)][::sign], wall)
            for x, turn in ((u - .6, sign > 0), (u + .6, sign < 0)): tri = [at(x, sign * (b + out), h * .78), at(x, sign * b, h * .78), at(x, sign * b, h * .97)]; s.face(tri if turn else tri[::-1], wall)
    if roof == 'vault': s.vault(w, e, -n, n, h, rise, (cover if cover != 'terrace' or wall != 'rubble' else 'tiles'), wall, at); top = h + rise
    elif roof == 'gable': s.gable(w, e, -n, n, h, rise * .9, 'tiles', wall, at); top = h + rise * .9
    else:                                                                                    # domes on drums, in a row along the church
        r = min(n * .78, (e - w) / domes * .4); d0 = look.near(r * .75); drum = drum or d0
        for u in row(w, e, domes):
            s.turned([(r, h - .05), (r, h + drum), (r + .2, h + drum), (r + .2, h + drum + .2)], u, 0, wall, 10, at); s.dome(u, 0, r + .05, h + drum + .2, r * dome, cap, 10, 3, at)
            for k in range(0, 10, 2): p = Frame(*at(u, 0)[:2], lay.turn + 36 * k + 18); s.filled(opening(0, h + drum * .2, r * .3, drum * .62, 'round', 2), [], lambda x, y, p=p, r=r: p(r * math.cos(math.radians(18)) + .04, x, y), 'window')
            s.cross(u, 0, h + drum + .2 + r * dome, .9, 'white', at)
    # the apse, with a half dome
    ha = (h if aisles == 1 else h * .66) * .8
    s.turned([(ra, FOOT), (ra, ha)], e, 0, wall, 5, at, start=-90, sweep=180); s.turned([(ra + .15, ha), (ra * .66, ha + ra * .4), (0, ha + ra * .52)], e, 0, cap if roof == 'domes' else 'terrace', 5, at, start=-90, sweep=180)
    p = Frame(*at(e, 0)[:2], lay.turn); s.filled(opening(0, ha * .36, .7, ha * .3, 'round', 2), [], lambda x, y: p(ra * math.cos(math.radians(18)) + .04, x, y), 'window')
    # the west front: the door, a round window over it, and the bells
    panes(s, *edge('w', w, e, -n, n), [opening(n, 0, 1.5, 2.9, 'round', 2), oval(n, max(4.4, h * .7), 1.0, 1.0, 8)], at, ['door', 'window'])
    if belfry == 'front':
        z = top - .15 if roof != 'domes' else h; half = look.near(1.7)
        s.slab((w, half), (w, -half), [(0, z - .4), (2 * half, z - .4), (2 * half, z + 2.3), (half, z + 3.0), (0, z + 2.3)], wall, .55, [opening(m, z + .3, half * .62, 1.7, 'round', 2) for m in row(0, 2 * half, 2)], at=at); s.cross(w + .28, 0, z + 3.0, .8, 'white', at)
    elif belfry:
        su, sv = lay.corner(belfry); half = look.near(1.6); x, y = (w + half - .07 if su < 0 else e - half), sv * (b - half + .07); z = h + 1.0
        if tower_at: x, y = tower_at[0], tower_at[1] - c
        if stages: bell_tower(s, x, y, half, z, stages, wall, at, cap=wall, lantern=lantern)
        else:
            s.box(x - half, x + half, y - half, y + half, FOOT, z, wall, at=at); s.belfry(x, y, half - .15, z, z + 2.9, wall, at, wide=half * .9, thick=.4, sill=.6, roof='terrace')
            s.turned([(half * 1.1, z + 2.9), (0, z + 2.9 + half * 1.2)], x, y, 'tiles', 4, at, start=45); s.cross(x, y, z + 2.9 + half * 1.2, .8, 'white', at)
    elif roof != 'domes': s.cross(w + .3, 0, top, .9, 'white', at)
    if where: porch(s, where, arches, depth, min(h * .62, look.near(4.3)), (w, e, -b, b) if where != 'w' else (w, e, -n, n), at, wall, porch_roof, arch)
    return s


def gothic(ring, name, bays=3, high=None, apse='e', sides=5, ruin=False, minaret_at=None, tall=None, doors='w', roof='terrace', cap='lead', turret=None, thick=None):
    """A Gothic church of the Lusignan time: buttresses, a tall pointed window in each bay, an apse with `sides` sides. ruin=True: broken walls, no roof, the sky in the windows.
    minaret_at: a compass corner, for a church that became a mosque (`tall`: how high, `thick`: its radius). doors: compass sides with a door, such as 'ws'.
    turret: a compass corner where a square room stands beside the apse and rises above the roof, such as a sacristy with a chamber over it.
    roof: what lies on the flat roof ('terrace', 'lead'), or 'tiles' for a roof of tiles with two slopes.

        gothic(OSM['saint-george-of-the-latins']['o'][0], 'saint-george-of-the-latins', bays=4, ruin=True)"""
    lay = Lay(ring, u=apse, along=True); at, L, W = lay.at, lay.long, lay.wide; s, look = start(name); b = W / 2; depth = b * look.near(.8); w, e = -L / 2, L / 2 - depth
    h = high or look.near(W * 1.02); step = (e - w) / bays; out = look.near(1.35); ww, sill, lift = look.near(1.45), h * look.near(.3), h * look.near(.5)
    base(s, lay.ring, at); tip = [(e - .06 + (x - e) * depth / b, y) for x, y in arc(e, 0, b, -90, 90, sides)]; doors = [lay.side(d) for d in doors]
    broken = lambda: h * look.r.uniform(.28, 1.0) if ruin else h
    corner = {k: broken() for k in ('sw', 'se', 'ne', 'nw')}
    if not ruin:
        tiled = roof == 'tiles'                                                              # a roof of tiles with two slopes over the vaults, as some got in a later time
        s.hall(w, e, -b, b, 0, h, 'stone', 'terrace' if tiled else roof, at, parapet=0 if tiled else .6); s.prism(tip, 0, h - .9, 'stone', roof, at=at)
        if tiled: s.gable(w, e, -b, b, h, b * .42, 'tiles', 'stone', at, over=.3)
    for side in 'snw':                                                                     # the walls and their windows
        p, q = edge(side, w, e, -b, b); n = math.dist(p, q); k = bays if side != 'w' else 1
        holes = [opening(m, sill, ww, lift) for m in row(0, n, k)] if side != 'w' else [opening(n / 2, h * .5, ww * 1.5, h * .3)]
        door = [opening(n / 2 if side == 'w' else step * .5, 0, 2.0, min(4.2, sill + .6))] if side in doors else []
        if ruin:
            ends = {'s': ('sw', 'se'), 'n': ('ne', 'nw'), 'w': ('nw', 'sw')}[side]; m = max(2, round(n / 2.6)); tops = [corner[ends[0]]] + [broken() for _ in range(m - 1)] + [corner[ends[1]]]
            line = [(n * i / m, tops[i]) for i in range(m + 1)]; under = lambda x: min(z for a, z in line if abs(a - x) < n / m + ww)
            s.slab(p, q, [(0, FOOT), (n, FOOT)] + line[::-1], 'stone', .85, [o for o in holes + door if max(z for _, z in o) < under(sum(a for a, _ in o) / len(o)) - .5], at=at)
        else:
            if door and side != 'w': holes = holes[1:] + [opening(step * .5, sill + lift * .45, ww, lift * .55)]
            panes(s, p, q, holes + door, at, ['window'] * len(holes) + ['door'] * len(door))
    for i in range(sides):                                                                  # the apse: a window in each side
        p, q = tip[i], tip[i + 1]; n = math.dist(p, q); o = [opening(n / 2, sill, min(ww, n * .4), lift)]
        if ruin: a, c = broken() * .8, broken() * .8; s.slab(p, q, [(0, FOOT), (n, FOOT), (n, c), (0, a)], 'stone', .8, [x for x in o if max(z for _, z in x) < min(a, c) - .5], at=at)
        else: panes(s, p, q, o, at)
    if ruin: s.filled([(w, -b), (e, -b)] + tip[1:-1] + [(e, b), (w, b)], [], lambda x, y: at(x, y, .06), 'earth')
    # buttresses: one at each end of every bay, at the corners of the front and of the apse
    def buttress(m, high):
        s.box(-.25, out, -.55, .55, FOOT, high * .52, 'stone', at=m); s.box(-.25, out * .55, -.5, .5, high * .52, high * .9, 'stone', at=m)
    for k in range(bays + 1):
        for sign in (-1, 1): buttress(Frame(*at(w + k * step - (.55 if k == bays else 0) + (.55 if k == 0 else 0), sign * b)[:2], lay.turn + 90 * sign), broken())
    for sign in (-1, 1): buttress(Frame(*at(w, sign * (b - .55))[:2], lay.turn + 180), corner['nw' if sign > 0 else 'sw'])
    for i in range(1, sides):
        x, y = tip[i]; buttress(Frame(*at(x, y)[:2], lay.turn + math.degrees(math.atan2(y, (x - e) * b / depth))), broken() * (.8 if ruin else .95))
    if minaret_at:
        su, sv = lay.corner(minaret_at); r = thick or look.near(1.45); x, y = su * (L / 2 - (depth if su > 0 else 0) - r * .7), sv * (b + r * .55)
        s.box(x - r * 1.2, x + r * 1.2, y - r * 1.2, y + r * 1.2, FOOT, h * .16, 'stone', at=at); minaret(s, x, y, h * .16 - .2, tall or h * 2.05, r, at, .7, 1, cap, 10)
    if turret:
        su, sv = lay.corner(turret); a = look.near(4.2); x0, x1 = sorted((su * (L / 2 - (depth if su > 0 else 0)) + su * .07, su * (L / 2 - (depth if su > 0 else 0)) - su * a)); y0, y1 = sorted((sv * (b - .3), sv * (b + a * .75)))
        top = (broken() if ruin else h) + (0 if ruin else 1.3); s.box(x0, x1, y0, y1, FOOT, top, 'stone', roof if not ruin else 'stone', at); panes(s, *edge('n' if sv > 0 else 's', x0, x1, y0, y1), [opening((x1 - x0) / 2, top * .55, .8, top * .2)], at) if not ruin else None
    return s


def mosque(ring, name, roof='dome', domes=(2, 1), porch_at=None, arches=3, minaret_at='nw', balconies=1, cap='lead', high=None, tall=None, wall=None, front=None, porch_wall=None, thick=None,
           dome=None, corner_domes=False, depth=None, arch='round', outside=False, porch_roof=None, upper=True, windows='flat'):
    """A mosque of the Ottoman time. roof: 'dome' (one, on a drum), 'domes' (a grid, `domes` = how many along and across) or 'tiles'. porch_at: the compass side of its porch,
    with `arches` (porch_wall: its stone, if it differs from the hall's). minaret_at: a compass corner of the hall, or None; `balconies` 1 or 2; cap 'lead' or 'stone'; `tall`: its height; `thick`: its radius.
    dome: what the domes are covered with, if it is not what the minaret's cap is made of ('lime' for whitewash). corner_domes: a small dome at each corner of the hall, round the large one.
    depth: how deep the porch is; arch: 'round' or 'pointed'; outside=True: the outline is the hall alone, and the porch stands in front of it. porch_roof: 'terrace' for a flat one under a tiled hall.
    upper=False: one row of windows, not two. windows: their kind ('flat', 'round', 'pointed').

        mosque(OSM['arabahmet-mosque']['o'][0], 'arabahmet-mosque', roof='dome', porch_at='n', arches=3, minaret_at='nw')"""
    lay = Lay(ring, front=front) if front else Lay(ring); at, L, W = lay.at, lay.long, lay.wide; s, look = start(name); wall = wall or look.pick('stone', 'stone', 'rubble', 'lime')
    base(s, lay.ring, at); u0, u1, v0, v1 = -L / 2, L / 2, -W / 2, W / 2; where = porch_at and lay.side(porch_at); d0 = min(look.near(3.4), (L if where in ('e', 'w') else W) * .3); depth = depth or d0
    if where == 's' and not outside: v0 += depth
    if where == 'n' and not outside: v1 -= depth
    if where == 'w' and not outside: u0 += depth
    if where == 'e' and not outside: u1 -= depth
    du, dv = u1 - u0, v1 - v0; h = high or look.near(min(du, dv) * .55 + 2.6)
    s.box(u0, u1, v0, v1, 0, h, wall, 'terrace', at)
    for side in 'senw':
        p, q = edge(side, u0, u1, v0, v1); n = math.dist(p, q); k = max(2, round(n / look.near(3.6)))
        if side == where: panes(s, p, q, [opening(n / 2, 0, 1.5, 2.8, 'round', 2)] + [opening(m, 1.3, .95, 1.8, windows, 2) for m in row(0, n, k) if abs(m - n / 2) > 1.6], at, ['door'] + ['window'] * k)
        else: panes(s, p, q, [opening(m, 1.3, .95, 1.8, windows, 2) for m in row(0, n, k)] + ([opening(m, h - 2.5, .8, 1.45, 'round', 2) for m in row(0, n, k)] if upper else []), at)
    um, vm = (u0 + u1) / 2, (v0 + v1) / 2; dome = dome or cap
    if roof == 'dome':
        r = min(du, dv) * .5 * look.near(.86, .04) * (.86 if corner_domes else 1); drum = r * look.near(.34)
        s.turned([(r, h - .05), (r, h + drum), (r + .2, h + drum), (r + .2, h + drum + .25)], um, vm, wall, 8, at, start=22.5); s.dome(um, vm, r * .96, h + drum + .25, r * .82, dome, 12, 4, at)
        for su in (-1, 1) if corner_domes else ():                                           # the small domes that sit in the corners of the hall, round the large one
            for sv in (-1, 1): c = min(du, dv) * .145; s.dome(um + su * (du / 2 - c - .25), vm + sv * (dv / 2 - c - .25), c, h - .02, c * .8, dome, 8, 3, at)
        s.turned([(.12, h + drum + r * .82), (.1, h + drum + r * .82 + 1.2), (0, h + drum + r * .82 + 1.4)], um, vm, 'bronze', 4, at)
        for k in range(8): p = Frame(*at(um, vm)[:2], lay.turn + 45 * k); s.filled(opening(0, h + drum * .25, .6, drum * .6, 'round', 2), [], lambda x, y, p=p, r=r: p(r * math.cos(math.radians(22.5)) + .04, x, y), 'window')
    elif roof == 'domes':
        r = min(du / domes[0], dv / domes[1]) * .43
        for u in row(u0, u1, domes[0]):
            for v in row(v0, v1, domes[1]): s.turned([(r, h - .05), (r, h + .5)], u, v, wall, 8, at, start=22.5); s.dome(u, v, r, h + .5, r * .75, dome, 8, 3, at)
    else: s.hip(u0, u1, v0, v1, h, min(du, dv) * look.near(.24), 'tiles', at, over=look.near(.45))
    if where:
        ph = min(h * .7, look.near(4.4)); porch(s, where, arches, depth, ph, (u0, u1, v0, v1), at, porch_wall or wall, porch_roof or ('tiles' if roof == 'tiles' else 'terrace'), arch)
        if roof != 'tiles':                                                                # a small dome over each arch
            p, q = edge(where, u0, u1, v0, v1); n = math.dist(p, q); ux, uy = (q[0] - p[0]) / n, (q[1] - p[1]) / n; r = min(n / arches, depth) * .4
            for m in row(0, n, arches): s.dome(p[0] + ux * m + uy * depth / 2, p[1] + uy * m - ux * depth / 2, r, ph + .05, r * .7, dome, 8, 3, at)
    if minaret_at:
        su, sv = lay.corner(minaret_at); r = thick or look.near(.95); minaret(s, (u1 if su > 0 else u0) - su * r * .4, (v1 if sv > 0 else v0) + sv * r * .9, 0, tall or h * look.near(2.5), r, at, .64, balconies, cap, 8)       # it stands against the hall, beside the porch
    return s


def yard(ring, hole, name, floors=2, upper='arches', top='flat', gate='s', chimneys=True, high=None, room=4.4, walk=2.3, kind='pointed', wall='stone'):
    """Wings round a yard: an inn, a monastery. ring and hole: the outline and its yard, in metres on the map. The yard has arches on the ground floor; on the upper floor
    upper='arches' again, or 'posts': a wooden gallery under a leaning roof of tiles. top: 'flat' (a terrace), 'tiles', or 'vaults': each room shows its vault as a round
    gable on the outside, with a chimney between two rooms. gate: the compass side of the gate ('s': the middle of the longest wall that looks south), or the place of
    the gate itself in metres east and north of the anchor, if OpenStreetMap marks the entrance.

        yard(OSM['misirlizade-han']['o'][0], OSM['misirlizade-han']['i'][0], 'misirlizade-han', upper='posts', top='tiles', gate='s')"""
    ring, hole = anticlockwise(ring), anticlockwise(hole); s, look = start(name); f = look.near(3.7); h = high or (floors * f + (.5 if top != 'vaults' else .2)); room = look.near(room)
    back = grow(hole, walk); base(s, ring, holes=[hole]); s.filled(hole, [], lambda x, y: (x, y, .03), 'terrace')
    way = lambda p, q: math.degrees(math.atan2(-(q[0] - p[0]), q[1] - p[1]))                 # the direction that a wall looks to
    sides = [(ring[i], ring[(i + 1) % len(ring)]) for i in range(len(ring))]; along = lambda p, q, c: ((c[0] - p[0]) * (q[0] - p[0]) + (c[1] - p[1]) * (q[1] - p[1])) / math.dist(p, q)
    if isinstance(gate, str):                                                               # the longest wall that looks that way, and the middle of it
        front = max(range(len(sides)), key=lambda i: math.dist(*sides[i]) * (math.cos(math.radians(way(*sides[i]) - COMPASS[gate])) > .7)); door = math.dist(*sides[front]) / 2
    else:                                                                                   # the wall nearest to that place, and the room nearest to it
        off = lambda i: (lambda p, q: math.dist(gate, [p[k] + (q[k] - p[k]) * min(1, max(0, along(p, q, gate) / math.dist(p, q))) for k in (0, 1)]))(*sides[i])
        front = min(range(len(sides)), key=off); door = along(*sides[front], gate)
    for i in range(len(ring)):                                                              # the outside: plain below, small windows above, the gate
        p, q = ring[i], ring[(i + 1) % len(ring)]; n = math.dist(p, q); k = max(1, round(n / room)); bay = n / k; g = min(k - 1, max(0, int(door / bay))) if i == front else None
        gate_hole = [opening((g + .5) * bay, 0, min(2.9, bay * .66), f * .98, kind, 2)] if g is not None else []
        lights = [opening(m, f + 1.2, .8, 1.0, 'flat') for j, m in enumerate(row(0, n, k)) if j != g] if floors > 1 else []
        if top == 'vaults':
            ux, uy = (q[0] - p[0]) / n, (q[1] - p[1]) / n; deep = max(2.5, min(abs((c[0] - p[0]) * uy - (c[1] - p[1]) * ux) for c in back) - .05)
            end = n - .04; line = [(0, FOOT), (end, FOOT)]; lobes = []
            for j in reversed(range(k)):
                lift = 1.0 if j == g else 0; r = bay / 2 - (.02 if j < k - 1 else .04)
                lobes.append([((j + .5) * bay + r * math.cos(a), h + lift * (0 if t in (0, 4) else 1) + (bay * .36 + lift * .3) * math.sin(a)) for t, a in ((t, math.pi * t / 4) for t in range(5))]); line += lobes[-1]
            layer = lambda d: (lambda a, z: (p[0] + ux * a - uy * d, p[1] + uy * a + ux * d, z)); near, far = layer(0), layer(deep)
            face(s, p, q, line, gate_hole, HERE, wall, 1.6, 'shade')
            for lobe in lobes:                                                              # the vault of each room, and its round end towards the yard
                for a, b in zip(lobe, lobe[1:]): s.face([near(*b), near(*a), far(*a), far(*b)], 'terrace')
                s.filled(lobe, [], far, wall, back=True)
            panes(s, p, q, lights, HERE, [look.lit(.7) for _ in lights], out=.05)
            for j in range(1, k) if chimneys else ():                                       # a chimney where two rooms meet
                if k > 5 and j % 2: continue
                x, y = p[0] + ux * j * bay - uy * 1.0, p[1] + uy * j * bay + ux * 1.0; m = Frame(x, y, math.degrees(math.atan2(uy, ux)))
                s.box(-.3, .3, -.3, .3, h - .3, h + bay * .36 + 1.3, wall, 'white', at=m)
        else:
            face(s, p, q, [(0, 0), (n, 0), (n, h), (0, h)], gate_hole, HERE, wall, 1.6, 'shade'); panes(s, p, q, lights, HERE, [look.lit(.7) for _ in lights])
    tiled = upper == 'posts' and floors > 1; cover = back if tiled else hole                 # a wooden gallery has a roof of its own
    if top == 'vaults': s.filled(ring, [cover], lambda x, y: (x, y, h - .06), 'terrace')
    else:
        lip, ridge = inset(ring, .4), inset(ring, min(2.6, walk + 1))
        if top == 'tiles':
            eave = grow(ring, .45)
            for i in range(len(ring)): j = (i + 1) % len(ring); s.face([(*eave[i], h - .15), (*eave[j], h - .15), (*ridge[j], h + 1.2), (*ridge[i], h + 1.2)], 'tiles'); s.face([(*ring[j], h), (*ring[i], h), (*eave[i], h - .15), (*eave[j], h - .15)], wall)
            inner = grow(cover, min(2.6, walk + 1) if not tiled else .05); s.filled(ridge, [inner], lambda x, y: (x, y, h + 1.2), 'tiles')
            for i in range(len(cover)): j = (i + 1) % len(cover); s.face([(*cover[j], h - .15 if not tiled else h + .3), (*cover[i], h - .15 if not tiled else h + .3), (*inner[i], h + 1.2), (*inner[j], h + 1.2)], 'tiles')
        else:
            s.filled(ring, [cover], lambda x, y: (x, y, h), 'terrace')
            for i in range(len(ring)): j = (i + 1) % len(ring); z = h + .5; s.face([(*ring[i], h), (*ring[j], h), (*ring[j], z), (*ring[i], z)], wall); s.face([(*ring[i], z), (*ring[j], z), (*lip[j], z), (*lip[i], z)], wall); s.face([(*lip[j], h), (*lip[i], h), (*lip[i], z), (*lip[j], z)], wall)
            if chimneys:
                line = inset(ring, 1.5)
                for i in range(len(line)):
                    p, q = line[i], line[(i + 1) % len(line)]; n = math.dist(p, q)
                    for m in row(0, n, max(1, round(n / (room * 1.6)))): x, y = p[0] + (q[0] - p[0]) * m / n, p[1] + (q[1] - p[1]) * m / n; s.box(x - .3, x + .3, y - .3, y + .3, h, h + 1.9, wall, 'white')
    # the yard: arches below, arches or a wooden gallery above
    edge_z = f + 2.55; under, over = inset(hole, .45), back
    for i in range(len(hole)):
        j = (i + 1) % len(hole); p, q = hole[j], hole[i]; n = math.dist(p, q); k = max(2, round(n / look.near(3.9))); bay = n / k
        holes = [opening(m, 0, bay * .76, f - .45, kind, 2) for m in row(0, n, k)]
        if floors > 1 and not tiled: holes += [opening(m, f + .25, bay * .7, min(2.9, h - f - .9), 'round', 2) for m in row(0, n, k)]
        face(s, p, q, [(0, 0), (n, 0), (n, f if tiled else h), (0, f if tiled else h)], holes, HERE, wall, .6)
        s.face([(*back[j], 0), (*back[i], 0), (*back[i], f), (*back[j], f)], 'shade')         # the wall behind the arches
        if floors > 1:
            doors = [opening(m, f + .05, 1.0, 2.0, 'flat') for m in row(0, math.dist(back[i], back[j]), k)]
            s.face([(*back[j], f), (*back[i], f), (*back[i], h), (*back[j], h)], wall if tiled else 'shade')
            if tiled:
                panes(s, back[j], back[i], doors, HERE, 'door'); ux, uy = (q[0] - p[0]) / n, (q[1] - p[1]) / n
                for t in range(k + 1):                                                      # a post at the end of each bay, and the rail between them
                    if t == k: continue
                    m = Frame(p[0] + ux * (t * bay + (.2 if t == 0 else 0)), p[1] + uy * (t * bay + (.2 if t == 0 else 0)), math.degrees(math.atan2(uy, ux))); s.prism([(-.17, -.34), (.17, -.34), (.17, 0), (-.17, 0)], f, edge_z, wall, at=m)
                s.face([(*p, f), (*q, f), (*q, f + .95), (*p, f + .95)], 'wood'); s.face([(*q, f), (*p, f), (*p, f + .95), (*q, f + .95)], 'wood')
                s.face([(*under[j], edge_z - .1), (*under[i], edge_z - .1), (*over[i], min(h - .25, edge_z + .95)), (*over[j], min(h - .25, edge_z + .95))], 'tiles')
    if floors > 1: s.filled(back, [hole], lambda x, y: (x, y, f), 'terrace')                # the floor of the gallery
    return s


def house(ring, name, street='s', floors=2, balcony=True, yard=.35, bays=None, plaster=None, shutters=None):
    """A town house of old Nicosia: stone below, plaster above, shutters, a closed wooden balcony on brackets over the street, a tiled roof with wide eaves, and a wall
    round the yard behind. street: the compass side of the street. yard: the share of the plot behind the house (0 for none).

        house(OSM['eaved-house']['o'][0], 'eaved-house', street='n', yard=.4)"""
    lay = Lay(ring, front=street); at, A, D = lay.at, lay.long, lay.wide
    s, look = start(name, plaster=plaster or look_colour(name, ('#ead8b4', '#e9c98e', '#f0e6d2', '#e2b98a', '#d9d2c0')), shutter=shutters or look_colour(name + '.', ('#56705f', '#4f6f8c', '#7a4f33', '#3f5a4a', '#8a3b2e')))
    base(s, lay.ring, at); u0, u1, v0 = -A / 2, A / 2, -D / 2; v1 = v0 + D * (1 - yard) if yard else D / 2; g = look.near(3.3); h = g + (floors - 1) * look.near(3.1)
    s.box(u0, u1, v0, v1, 0, g, 'stone', at=at); s.box(u0 + .03, u1 - .03, v0 + .03, v1 - .03, g, h, 'plaster', at=at)
    bays = bays or max(2, round(A / look.near(3.2))); places = row(0, A, bays); door = look.pick(*range(bays)) if bays > 2 else 0; south = edge('s', u0, u1, v0, v1)
    panes(s, *south, [opening(places[door], 0, 1.3, 2.5, 'round', 2)], at, 'door'); shuttered(s, *south, [m for i, m in enumerate(places) if i != door], 1.0, 1.05, 1.5, at, look, .45)
    if floors > 1:
        c = u0 + places[door]; wide = min(look.near(3.0), A / bays * .95)
        shuttered(s, *south, [m for i, m in enumerate(places) if i != door or not balcony], g + .75, 1.1, 1.75, at, look, .2)
        if balcony:                                                                          # the closed balcony: a wooden box with windows, on brackets
            z0, z1, far = g + .12, h - .35, v0 - look.near(1.05)
            s.box(c - wide / 2, c + wide / 2, far, v0 + .1, z0, z1, 'wood', at=at, floor=True)
            panes(s, (c - wide / 2, far), (c + wide / 2, far), [opening(m, z0 + .85, wide / 3 * .7, z1 - z0 - 1.25, 'flat') for m in row(0, wide, 3)], at, [look.lit(.6) for _ in range(3)])
            for p, q in (((c - wide / 2, v0), (c - wide / 2, far)), ((c + wide / 2, far), (c + wide / 2, v0))): panes(s, p, q, [opening((v0 - far) / 2, z0 + .85, (v0 - far) * .55, z1 - z0 - 1.25, 'flat')], at, look.lit(.6))
            s.face([at(c - wide / 2 - .2, far - .25, z1 - .05), at(c + wide / 2 + .2, far - .25, z1 - .05), at(c + wide / 2 + .2, v0, z1 + .45), at(c - wide / 2 - .2, v0, z1 + .45)], 'tiles')
            for u in (c - wide / 2 + .1, c, c + wide / 2 - .26): s.prism([(far + .1, z0), (v0, z0 - .95), (v0, z0)], u, u + .16, 'wood', at=lambda y, z, x: at(x, y, z), floor=True)
        for side in 'ewn':
            p, q = edge(side, u0, u1, v0, v1); n = math.dist(p, q); shuttered(s, p, q, row(0, n, max(1, round(n / 4.2))), g + .75, 1.0, 1.6, at, look, .4)
    s.hip(u0, u1, v0, v1, h, min(A, v1 - v0) * look.near(.2), 'tiles', at, over=look.near(.85, .12)); x = look.near(u0 + A * .25); s.box(x - .3, x + .3, v1 - 1.4, v1 - .8, h, h + min(A, v1 - v0) * .2 + .9, 'plaster', at=at)
    if yard:                                                                                 # the wall round the yard, with its door
        t, z = .3, look.near(2.5); far = D / 2
        for a, b, c, d in ((u0, u0 + t, v1 - .02, far), (u1 - t, u1, v1 - .02, far), (u0 + t, u1 - t, far - t, far)): s.box(a, b, c, d, 0, z, 'stone', at=at)
        panes(s, (u1, v1 + 1.0), (u1, v1 + 2.4), [opening(.7, 0, 1.1, 2.1, 'flat')], at, 'door')
    return s


def mansion(ring, name, street='n', floors=2, yard=None, balcony=True, upper='stone', top='tiles', high=None, door=.5, reach=14.0, wall='stone', flat=()):
    """A mansion of the Ottoman time on any outline, such as the Greek letter Π: dressed stone to the street with small barred windows below and tall shuttered ones above, a
    closed wooden balcony on brackets over the door; towards the yard arches below and white plaster with shutters above; tiles with wide eaves, or a flat roof behind a parapet.
    street: the compass side of the street front (the longest wall that looks that way); door: where along that wall the door is, from its left end as seen from the street (0 to 1).
    yard: a place in the yard or garden, in metres east and north of the anchor: the walls that look at it from less than `reach` away get the arches.
    upper: 'stone' or 'plaster' for the upper floor of the other walls.

        mansion(OSM['a-mansion']['o'][0], 'a-mansion', street='n', yard=(0, -6), door=.3)"""
    ring = anticlockwise(ring); n = len(ring); s, look = start(name, shutter=look_colour(name + '.', ('#56705f', '#3f5a4a', '#4f6f8c', '#7a4f33')))
    base(s, ring); g = look.near(3.6); h = high or g + (floors - 1) * look.near(3.5); sides = [(ring[i], ring[(i + 1) % n]) for i in range(n)]
    way = lambda p, q: math.degrees(math.atan2(-(q[0] - p[0]), q[1] - p[1]))                # the direction that a wall looks to
    front = max(range(n), key=lambda i: math.dist(*sides[i]) * (math.cos(math.radians(way(*sides[i]) - COMPASS[street])) > .7))
    def to_yard(p, q):
        if not yard: return False
        L = math.dist(p, q); ux, uy = (q[0] - p[0]) / L, (q[1] - p[1]) / L; a = (yard[0] - p[0]) * ux + (yard[1] - p[1]) * uy; d = (yard[0] - p[0]) * uy - (yard[1] - p[1]) * ux
        return L > 2.5 and -1 < a < L + 1 and 0 < d < reach
    for i, (p, q) in enumerate(sides):
        L = math.dist(p, q); k = max(1, round(L / look.near(3.4))); places = row(0, L, k)
        if i != front and to_yard(p, q):                                                    # arches below, plaster and shutters above
            ar = max(1, round(L / look.near(3.3))); holes = [opening(m, 0, L / ar * .74, g - .5, 'pointed', 2) for m in row(0, L, ar)]
            face(s, p, q, [(0, 0), (L, 0), (L, g), (0, g)], holes, HERE, wall, 1.4, 'shade')
            if floors > 1: s.face([(*p, g), (*q, g), (*q, h), (*p, h)], 'lime'); shuttered(s, p, q, places, g + .8, 1.0, 1.6, HERE, look, .25)
            continue
        s.face([(*p, 0), (*q, 0), (*q, g), (*p, g)], wall)
        if floors > 1: s.face([(*p, g), (*q, g), (*q, h), (*p, h)], wall if upper == 'stone' or i == front else 'plaster')
        if L < 2.2: continue
        d = L * door if i == front else None; clear = lambda m: d is None or abs(m - d) > 1.7
        panes(s, p, q, [opening(m, 1.55, .7, .95, 'flat') for m in places if clear(m)], HERE, 'pane')              # small barred windows below
        if floors > 1: shuttered(s, p, q, [m for m in places if clear(m) or not balcony], g + .9, 1.05, 1.7, HERE, look, .3)
        if d is None: continue
        panes(s, p, q, [opening(d, 0, 1.5, 2.9, 'pointed', 2)], HERE, 'door')
        if balcony and floors > 1:                                                          # the balcony over the door, on brackets: a closed wooden box with windows, or (balcony='open') a floor with posts and a rail
            m = Frame(p[0] + (q[0] - p[0]) * d / L, p[1] + (q[1] - p[1]) * d / L, math.degrees(math.atan2(q[1] - p[1], q[0] - p[0]))); wide = look.near(3.0); far = -look.near(1.15); z0, z1 = g + .15, h - .3
            if balcony == 'open':
                s.box(-wide / 2, wide / 2, far, .05, z0 - .15, z0, 'wood', at=m, floor=True); panes(s, p, q, [opening(d, g + .2, 1.1, 2.2, 'flat')], HERE, 'door')
                for x in (-wide / 2 + .09, wide / 2 - .09): s.box(x - .09, x + .09, far, far + .18, z0, z1, 'wood', at=m)
                for a, b in (((-wide / 2, far), (wide / 2, far)), ((-wide / 2, 0), (-wide / 2, far)), ((wide / 2, far), (wide / 2, 0))):
                    rail = [m(*a, z0), m(*b, z0), m(*b, z0 + .95), m(*a, z0 + .95)]; s.face(rail, 'wood'); s.face(rail[::-1], 'wood')
            else:
                s.box(-wide / 2, wide / 2, far, .1, z0, z1, 'wood', at=m, floor=True)
                panes(s, (-wide / 2, far), (wide / 2, far), [opening(x, z0 + .8, wide / 3 * .7, z1 - z0 - 1.2, 'flat') for x in row(0, wide, 3)], m, [look.lit(.6) for _ in range(3)])
                for a, b in (((-wide / 2, 0), (-wide / 2, far)), ((wide / 2, far), (wide / 2, 0))): panes(s, a, b, [opening(-far / 2, z0 + .8, -far * .55, z1 - z0 - 1.2, 'flat')], m, look.lit(.6))
            s.face([m(-wide / 2 - .25, far - .3, z1 - .05), m(wide / 2 + .25, far - .3, z1 - .05), m(wide / 2 + .25, 0, z1 + .5), m(-wide / 2 - .25, 0, z1 + .5)], 'tiles')
            for x in (-wide / 2 + .1, -.08, wide / 2 - .26): s.prism([(far + .1, z0), (0, z0 - 1.0), (0, z0)], x, x + .16, 'wood', at=lambda y, z, x, m=m: m(x, y, z), floor=True)
    if top == 'tiles':                                                                      # tiles that slope to every side, with wide eaves
        rr = list(ring)                                                                     # the roof passes over the small steps of the outline
        while len(rr) > 4:
            i = min(range(len(rr)), key=lambda i: abs(area([rr[i - 1], rr[i], rr[(i + 1) % len(rr)]])))
            if abs(area([rr[i - 1], rr[i], rr[(i + 1) % len(rr)]])) > 3.0: break
            rr.pop(i)
        eave, ridge, zr = grow(rr, .55), inset(rr, 2.7), h + 1.25
        for i in range(len(rr)): j = (i + 1) % len(rr); s.face([(*eave[i], h - .12), (*eave[j], h - .12), (*ridge[j], zr), (*ridge[i], zr)], 'tiles'); s.face([(*rr[j], h - .02), (*rr[i], h - .02), (*eave[i], h - .12), (*eave[j], h - .12)], 'wood')
        s.filled(ridge, [], lambda x, y: (x, y, zr), 'tiles')
        x, y = ridge[0]; s.box(x - .35, x + .35, y - .35, y + .35, zr - .3, zr + 1.1, wall, 'white')
    else:
        lip = inset(ring, .4); s.filled(ring, [], lambda x, y: (x, y, h), 'terrace')
        for i in range(n): j = (i + 1) % n; z = h + .55; s.face([(*ring[i], h), (*ring[j], h), (*ring[j], z), (*ring[i], z)], wall); s.face([(*ring[i], z), (*ring[j], z), (*lip[j], z), (*lip[i], z)], wall); s.face([(*lip[j], h), (*lip[i], h), (*lip[i], z), (*lip[j], z)], wall)
    return s


def look_colour(name, choices):
    return Look(name + ':colour').pick(*choices)


def office(ring, name, front='s', floors=2, arcade=True, flags=2, bays=None, roof='hip', wall='ochre', porch_bays=3):
    """An office of the British time (1878 to 1960): dressed yellow stone, an arcade along the front, a cornice, a low tiled roof behind a parapet, and flagpoles over the
    door. The flags are plain: they are the flags of no country. front: the compass side of the front.

        office(OSM['post-office-sarayonu']['o'][0], 'post-office-sarayonu', front='e', flags=2)"""
    lay = Lay(ring, front=front); at, A, D = lay.at, lay.long, lay.wide; s, look = start(name); base(s, lay.ring, at); u0, u1, v0, v1 = -A / 2, A / 2, -D / 2, D / 2
    fh = look.near(4.3); h = floors * fh; bays = bays or max(3, round(A / look.near(3.5))); bay = A / bays; ww = look.near(1.15)
    p, q = edge('s', u0, u1, v0, v1); arches = [opening(m, 0, bay * .72, fh - .7, 'round', 2) for m in row(0, A, bays)] if arcade else []
    face(s, p, q, [(0, 0), (A, 0), (A, fh), (0, fh)], arches, at, wall, 1.9, 'shade')
    if not arcade: panes(s, p, q, [opening(A / 2, 0, 1.6, 3.0, 'round', 2)] + [opening(m, 1.2, ww, 2.0, 'flat') for m in row(0, A, bays) if abs(m - A / 2) > 1.5], at, ['door'] + [look.lit(.5) for _ in range(bays)])
    if floors > 1: s.face([at(u0, v0, fh), at(u1, v0, fh), at(u1, v0, h), at(u0, v0, h)], wall); panes(s, p, q, [opening(m, fh * z + 1.0, ww, fh - 2.0, 'round', 2) for z in range(1, floors) for m in row(0, A, bays)], at, [look.lit(.5) for _ in range(bays * (floors - 1))])
    for side in 'enw':
        p, q = edge(side, u0, u1, v0, v1); n = math.dist(p, q); k = max(2, round(n / bay)); s.face([at(*p, 0), at(*q, 0), at(*q, h), at(*p, h)], wall)
        panes(s, p, q, [opening(m, fh * z + 1.1, ww, fh - 2.2, 'flat') for z in range(floors) for m in row(0, n, k)], at, [look.lit(.5) for _ in range(k * floors)])
    for z, o, t in ((fh - .12, .14, .26), (h, .4, .36)): s.box(u0 - o, u1 + o, v0 - o, v1 + o, z, z + t, 'white', at=at, floor=True)       # the band between the floors, and the cornice
    top = h + .36; ins = .25
    s.hall(u0 + ins, u1 - ins, v0 + ins, v1 - ins, top - .02, top + .95, wall, 'terrace', at, parapet=.95)
    if roof == 'hip': s.hip(u0 + 1.3, u1 - 1.3, v0 + 1.3, v1 - 1.3, top + .1, min(A, D) * .16, 'tiles', at, over=.3)
    if arcade and porch_bays:                                                                # the middle of the front stands a little higher
        half = bay * porch_bays / 2; s.box(-half, half, v0 - .12, v0 + .5, h, top + 1.7, wall, 'white', at); s.box(-half - .15, half + .15, v0 - .3, v0 + .6, top + 1.7, top + 1.95, 'white', at=at, floor=True)
    s.box(-bay * .8, bay * .8, v0 - 1.5, v0, FOOT, .18, 'white', at=at)                      # the steps
    for k in range(flags):                                                                   # flagpoles with plain flags
        x = (k - (flags - 1) / 2) * bay * 1.2; y = v0 + .2; z = top + (1.95 if arcade and porch_bays else .95); high = look.near(5.2)
        s.turned([(.07, z), (.05, z + high), (0, z + high + .1)], x, y, 'steel', 4, at); a, b, c, d = at(x + .06, y, z + high - 1.0), at(x + 1.6, y, z + high - 1.0), at(x + 1.6, y, z + high), at(x + .06, y, z + high)
        s.face([a, b, c, d], 'flag'); s.face([d, c, b, a], 'flag')
    return s


def civic(ring, name, hole=None, floors=2, high=None, arcade=(), gallery='posts', inner=None, wall='ochre', top='tiles', bay=3.4, lit=.5, eaves=.7, ridge=3.6, rise=None, doors=(), shutters=False, ground='grass', smooth=4.0, skin=512, **own):
    """An office, a court or a school of the British time on any outline, also round a yard (`hole`): dressed yellow stone or plaster, a band between the floors, a cornice,
    tiles that slope to all sides over wide eaves (top='flat': a terrace behind a parapet). arcade: the compass sides whose walls open in round arches on the ground floor,
    such as ('s', 'e'). gallery: what stands over such an arcade: 'posts' (a verandah with a white rail between posts), 'arches', or None (windows). inner: 'arcade' gives
    the walls round the yard the same. doors: (compass side, where along the longest wall that looks that way from 0 to 1, 'round' or 'pointed'). shutters: wooden shutters
    beside every window. ridge: how far the ridge of the roof lies inside the walls (less than half the narrowest wing); rise: how high the roof is (left out, the name chooses about 1.8 m); smooth: steps of the outline smaller than this
    many square metres do not show in the roof.

        civic(OSM['law-courts']['o'][0], 'law-courts', arcade=('s', 'e'), gallery='posts')
        civic(OSM['a-court']['o'][0], 'a-court', hole=OSM['a-court']['i'][0], arcade=('s',), inner='arcade', ridge=4.5)"""
    ring = anticlockwise(ring); hole = anticlockwise(hole) if hole else None; s, look = start(name, skin, **own); base(s, ring, holes=[hole] if hole else ())
    h = high or floors * look.near(4.3, .03); fh = h / floors; ww = look.near(1.1, .05); n = len(ring)
    way = lambda p, q: math.degrees(math.atan2(-(q[0] - p[0]), q[1] - p[1]))                 # the direction that a wall looks to
    to = lambda p, q, sides: any(math.cos(math.radians(way(p, q) - COMPASS[c])) > .72 for c in sides)
    sides = [(ring[i], ring[(i + 1) % n]) for i in range(n)]
    door = {max(range(n), key=lambda i: math.dist(*sides[i]) * to(*sides[i], c)): (share, kind) for c, share, kind in doors}

    def side(p, q, opened, style, d=None):
        L = math.dist(p, q); k = max(1, round(L / bay)); places = row(0, L, k); w = L / k
        if opened and L > 4.5:
            holes = [opening(m, 0, w * .72, fh - .7, 'round', 2) for m in places]; ups = [(fh * z, m) for z in range(1, floors) for m in places]
            if style == 'posts': holes += [opening(m, z + .12, w - .34, fh - .95, 'flat') for z, m in ups]
            elif style == 'arches': holes += [opening(m, z + .3, w * .66, fh - 1.3, 'round', 2) for z, m in ups]
            face(s, p, q, [(0, 0), (L, 0), (L, h), (0, h)], holes, HERE, wall, 2.0, 'shade')
            if style == 'posts': panes(s, p, q, [[(m - w / 2 + .17, z + .12), (m + w / 2 - .17, z + .12), (m + w / 2 - .17, z + 1.0), (m - w / 2 + .17, z + 1.0)] for z, m in ups], HERE, 'white')
            elif not style: panes(s, p, q, [opening(m, z + 1.05, ww, fh - 2.0, 'flat') for z, m in ups], HERE, [look.lit(lit) for _ in ups])
        else:
            s.face([(*p, 0), (*q, 0), (*q, h), (*p, h)], wall)
            if L < 2.2: return
            at_door = lambda m, z: d is not None and z == 0 and abs(m - L * d[0]) < 1.9
            spots = [(m, z) for z in range(floors) for m in places if not at_door(m, z)]
            panes(s, p, q, [opening(m, fh * z + 1.05, ww, fh - 2.0, 'flat') for m, z in spots], HERE, [look.lit(lit) for _ in spots])
            if shutters: panes(s, p, q, [opening(m + e * ww * .78, fh * z + 1.05, ww * .46, fh - 2.0, 'flat') for m, z in spots for e in (-1, 1)], HERE, 'shutter')
            if d is not None: panes(s, p, q, [opening(L * d[0], 0, 2.3, 3.5, d[1], 3)], HERE, 'stone', out=.05); panes(s, p, q, [opening(L * d[0], 0, 1.6, 3.0, d[1], 3)], HERE, 'door', out=.09)
        if L > 2.2: panes(s, p, q, [[(0, z0), (L, z0), (L, z1), (0, z1)] for z0, z1 in ([(fh * z - .1, fh * z + .1) for z in range(1, floors)] + [(h - .32, h - .04)])], HERE, 'white', out=.06)

    for i, (p, q) in enumerate(sides): side(p, q, to(p, q, arcade), gallery, door.get(i))
    for i in range(len(hole)) if hole else (): side(hole[(i + 1) % len(hole)], hole[i], inner == 'arcade', gallery)
    if hole: s.filled(hole, [], lambda x, y: (x, y, .03), ground)
    rr = list(ring)                                                                         # the roof passes over the small steps of the outline
    while len(rr) > 4:
        i = min(range(len(rr)), key=lambda i: abs(area([rr[i - 1], rr[i], rr[(i + 1) % len(rr)]])))
        if abs(area([rr[i - 1], rr[i], rr[(i + 1) % len(rr)]])) > smooth: break
        rr.pop(i)
    if top == 'tiles':
        eave, crest, zr = grow(rr, eaves), inset(rr, ridge), h + (rise or look.near(1.8, .12)); m = len(rr)
        for i in range(m): j = (i + 1) % m; s.face([(*eave[i], h - .12), (*eave[j], h - .12), (*crest[j], zr), (*crest[i], zr)], 'tiles'); s.face([(*rr[j], h - .02), (*rr[i], h - .02), (*eave[i], h - .12), (*eave[j], h - .12)], 'wood')
        if hole:
            low, up = inset(hole, eaves), grow(hole, ridge)
            for i in range(len(hole)): j = (i + 1) % len(hole); s.face([(*low[j], h - .12), (*low[i], h - .12), (*up[i], zr), (*up[j], zr)], 'tiles'); s.face([(*hole[i], h - .02), (*hole[j], h - .02), (*low[j], h - .12), (*low[i], h - .12)], 'wood')
        s.filled(crest, [up] if hole else [], lambda x, y: (x, y, zr), 'tiles')
        if rr != ring: s.filled(ring, [hole] if hole else [], lambda x, y: (x, y, h - .03), 'terrace')        # under the eaves, where a step of the outline was passed over
    else:
        lip = inset(ring, .4); s.filled(ring, [hole] if hole else [], lambda x, y: (x, y, h), 'terrace')
        for i in range(n): j = (i + 1) % n; z = h + .7; s.face([(*ring[i], h), (*ring[j], h), (*ring[j], z), (*ring[i], z)], wall); s.face([(*ring[i], z), (*ring[j], z), (*lip[j], z), (*lip[i], z)], wall); s.face([(*lip[j], h), (*lip[i], h), (*lip[i], z), (*lip[j], z)], wall)
    return s


def tower(ring, name, floors, high, foot=(2, 3.0), top='plant', pattern='bands', depth=1.1, lit=.45, belly=None, curved=0, slant=0.0, corners=12, most=1380, glass=None, slabs=None):
    """A tower block: every floor is a slab with a white edge, glass between the slabs, balconies in a pattern, a lower building at its foot and something on the roof.
    floors, high: with the lower building. foot: (its floors, how far it stands out), or None. top: 'plant' (a plant room), 'garden', or None.
    pattern: 'bands' (a balcony all round every floor), 'alternate' (every second floor), 'stagger' (every second side, the other ones on the next floor), 'none'.
    The outline may have any shape. curved=2 rounds the box round it into an oval, curved=4 into a box with round corners, for a tower that OpenStreetMap drew as a box.
    belly: a function of the height (0 at the foot, 1 at the top) that gives the size of a floor, for a tower that swells or tapers. slant: metres by which the roof rises along u.
    glass, slabs: their colours, if the tower is not blue-grey glass between white slabs. At night an uneven share (`lit`) of the glass is lit. With many corners and floors the glass is one piece for two or more floors, to stay under `most` triangles.

        tower(OSM['trilogy-west']['o'][0], 'trilogy-west', 39, 170, pattern='stagger', top='garden')"""
    lay = Lay(ring); at, L, W = lay.at, lay.long, lay.wide; s, look = start(name, slabs=slabs or look_colour(name, ('#f0ebe0', '#ece4d2', '#e9e6de', '#efe0c6')))
    if glass: s.glass = {'window': glass, 'pane': tint(glass, 0, -.12, 0)}                      # by day; at night the page lights the one and leaves the other dark
    if curved: line = [(L / 2 * abs(math.cos(a)) ** (2 / curved) * (1 if math.cos(a) >= 0 else -1), W / 2 * abs(math.sin(a)) ** (2 / curved) * (1 if math.sin(a) >= 0 else -1)) for a in (math.tau * (k + .5) / corners for k in range(corners))]
    else: line = simpler(lay.ring, corners)
    low, out = foot or (0, 0); out, depth = look.near(out, .12), look.near(depth, .12)     # how far the foot and the balconies stand out is this tower's own; floors and height are facts
    F = floors - low; ph = low * look.near(4.4, .05); crown = 3.6 if top else .5; fh = (high - ph - crown - abs(slant)) / F
    n = len(line); chunk = 1                                                                 # how many floors one piece of glass stands for
    while 2 * n * F + 2 * n * math.ceil(F / chunk) + 6 * n + 60 > most and (chunk < 4 or n > 6):
        if chunk < 4: chunk += 1
        else: n -= 2; line = simpler(line, n); chunk = 1
    size = belly or (lambda t: 1.0); floor = lambda k: [(x * size(k / F), y * size(k / F)) for x, y in line]; z = lambda k: ph + k * fh
    base(s, grow(line, out) if low else floor(0), at)
    if low:                                                                                  # the lower building: glass between a white foot and a white edge
        wide = grow(floor(0), out)
        for i in range(n): j = (i + 1) % n; panes(s, wide[i], wide[j], [[(0, .7), (math.dist(wide[i], wide[j]), .7), (math.dist(wide[i], wide[j]), ph - .9), (0, ph - .9)]], at, look.lit(.8), out=0)
        for a, b in ((0, .7), (ph - .9, ph)): s.prism(grow(wide, .12), a, b, 'slabs', 'terrace', at=at)
    balcony = {'bands': lambda k, i: True, 'alternate': lambda k, i: k % 2 == 0, 'stagger': lambda k, i: (k + i) % 2 == 0, 'none': lambda k, i: False}[pattern]
    def edge_of(k):                                                                          # the edge of a floor: farther out where it has a balcony
        r = floor(k); far, near = grow(r, depth), grow(r, .14); deep = [balcony(k, i) for i in range(n)]
        if pattern == 'stagger':
            # At a shared corner, extend along the shallow side, not out from both walls.
            def corner(i):
                if deep[i] == deep[i - 1]: return far[i] if deep[i] else near[i]
                j = i - 1 if deep[i] else (i + 1) % n
                dx, dy = (r[i][a] - r[j][a] for a in (0, 1))
                scale = (depth - .14) / math.hypot(dx, dy)
                return near[i][0] + dx * scale, near[i][1] + dy * scale
            return [corner(i) for i in range(n)]
        return [far[i] if deep[i] or deep[i - 1] else near[i] for i in range(n)]
    for k in range(F + 1):
        e = edge_of(min(k, F - 1)); a, b = z(k) - .25, z(k) + (.85 if k < F else .5)
        for i in range(n): j = (i + 1) % n; s.face([at(*e[i], a), at(*e[j], a), at(*e[j], b), at(*e[i], b)], 'slabs')
    for k in range(0, F, chunk):                                                             # the glass leans from the edge of its floor to the foot of the next slab, so that no gap shows from above
        m = min(F, k + chunk); e, r = edge_of(k), grow(floor(m), -.05 if m < F else .0)
        for i in range(n): j = (i + 1) % n; s.face([at(*e[i], z(k) + .85), at(*e[j], z(k) + .85), at(*r[j], z(m) - .25), at(*r[i], z(m) - .25)], look.lit(lit))
    roof = z(F) + .5; last = edge_of(F - 1)
    # The roof spans the last slab, not the box at ground level. Either end can be the high end.
    left, right = min(x for x, _ in last), max(x for x, _ in last)
    lid = lambda x, y: at(x, y, roof + slant * (x - (left if slant > 0 else right)) / (right - left) if slant else roof)
    if slant:
        for i in range(n): j = (i + 1) % n; s.face([at(*last[i], roof), at(*last[j], roof), lid(*last[j]), lid(*last[i])], 'slabs')
    s.filled(last, [], lid, 'terrace' if top != 'garden' else 'grass')
    if top == 'plant': s.prism([(x * .5, y * .5) for x, y in floor(F)], roof + (slant / 2 if slant else 0) - .1 - abs(slant) / 4, roof + crown + (slant / 2 if slant else 0), 'concrete', at=at)
    if top == 'garden':
        inner = inset(last, .5)
        for i in range(n): j = (i + 1) % n; s.face([at(*last[i], roof), at(*last[j], roof), at(*last[j], roof + 1.1), at(*last[i], roof + 1.1)], 'slabs'); s.face([at(*inner[j], roof + .02), at(*inner[i], roof + .02), at(*last[i], roof + 1.1), at(*last[j], roof + 1.1)], 'slabs')
        s.box(-L * .18, L * .18, -W * .16, W * .16, roof, roof + 2.9, 'wood', 'slabs', at)
    return s


# ---------- towers whose floors differ: each floor has its own outline ----------
def moved(ring, by):
    """The outline moved by (east, north) metres: for a part of a landmark that has its own anchor in outlines.txt."""
    return [(x + by[0], y + by[1]) for x, y in ring]


def out(ring, depths):
    """The outline with each side moved out by its own depth: side i runs from corner i to the next. For the balconies of a box: out(box, (2.2, .14, 2.2, .14)).
    Where two sides are nearly in line, their corner moves out by the mean of both."""
    ring = list(ring); n = len(ring); lines = []
    for i in range(n):
        (x0, y0), (x1, y1) = ring[i], ring[(i + 1) % n]; d = math.hypot(x1 - x0, y1 - y0) or 1e-9; nx, ny = (y1 - y0) / d, -(x1 - x0) / d
        lines.append((x0 + nx * depths[i], y0 + ny * depths[i], (x1 - x0) / d, (y1 - y0) / d, nx, ny))
    got = []
    for i in range(n):
        ax, ay, adx, ady, anx, any_ = lines[i - 1]; bx, by, bdx, bdy, bnx, bny = lines[i]; cross = adx * bdy - ady * bdx
        if abs(cross) < .2:
            m = (depths[i - 1] + depths[i]) / 2; kx, ky = anx + bnx, any_ + bny; k = math.hypot(kx, ky) or 1; got.append((ring[i][0] + kx / k * m, ring[i][1] + ky / k * m))
        else:
            t = ((bx - ax) * bdy - (by - ay) * bdx) / cross; got.append((ax + adx * t, ay + ady * t))
    return got


def even(ring, n, soft=1):
    """The outline as n corners at even distances along it, with its sharp corners cut `soft` times before: for balconies that run round a curved tower."""
    ring = anticlockwise(ring)
    for _ in range(soft): ring = [q for i in range(len(ring)) for a, b in [(ring[i], ring[(i + 1) % len(ring)])] for q in ((a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25), (a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75))]
    lengths = [math.dist(ring[i], ring[(i + 1) % len(ring)]) for i in range(len(ring))]; whole = sum(lengths); got, i, done = [], 0, 0.0
    for k in range(n):
        want = whole * k / n
        while done + lengths[i] < want: done += lengths[i]; i += 1
        f = (want - done) / lengths[i]; a, b = ring[i], ring[(i + 1) % len(ring)]; got.append((a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f))
    return got


def rounded(long, wide, corners=12, power=2.0, turn=0.0):
    """An oval (power=2) or a box with round corners (power=4 and more) of that size round the middle, anticlockwise, the first corner just past +u."""
    e = 2 / power; sign = lambda v: 1 if v >= 0 else -1
    return [(long / 2 * abs(math.cos(a)) ** e * sign(math.cos(a)), wide / 2 * abs(math.sin(a)) ** e * sign(math.sin(a))) for a in (math.tau * (k + .5) / corners + turn for k in range(corners))]


def stack(s, look, at, plan, floors, z0, fh, edge=None, lit=.25, solid=None, chunk=1, open=(), roof='terrace', rail=.85, under=.25, slab='slabs', lid=None):
    """The floors of a tower, one above the other, for a tower that is no straight box: plan(k) is the outline of the glass of floor k (0 is the lowest; always the same
    number of corners, anticlockwise), edge(k) the outline of its slab with the balconies (left out: the plan and 14 cm). The slab shows as a white edge as high as its
    rail; the glass leans from that edge to the foot of the next slab, so that no gap shows from above. open: the floors (a set, or a function of k) that have a real
    terrace instead: there the glass stands upright on the plan and the slab is a floor. solid(k, i): the name of a surface where side i of floor k is a wall and no
    glass. slab: the surface of the edges, or a function of k. chunk: how many floors one piece of glass stands for, to save triangles. lid(x, y): the height of the roof
    there, for a roof that slopes. lit: the share of the panes that are lit at night; a pane is one side of a floor, so keep it near a quarter.
    Gives the height of the roof and its outline, for what stands on top.

        stack(s, look, lay.at, lambda k: rounded(30 - k * .2, 18, 10), 24, 8.0, 3.6, edge=lambda k: grow(rounded(30 - k * .2, 18, 10), 1.6 if k % 2 else .14))"""
    n = len(plan(0)); edge = edge or (lambda k: grow(plan(k), .14)); z = lambda k: z0 + k * fh; is_open = open if callable(open) else (lambda k: k in open)
    name = slab if callable(slab) else (lambda k: slab)
    for k in range(floors + 1):
        e = edge(min(k, floors - 1)); a, b = z(k) - under, z(k) + (rail if k < floors else .5)
        for i in range(n): j = (i + 1) % n; s.face([at(*e[i], a), at(*e[j], a), at(*e[j], b), at(*e[i], b)], name(min(k, floors - 1)))
    k = 0
    while k < floors:
        if is_open(k):
            m = k + 1; r = plan(k); s.filled(edge(k), [], lambda x, y: at(x, y, z(k) + .02), 'terrace'); low, high, a = r, r, z(k)
        else:
            m = k + 1
            while m < floors and m - k < chunk and not is_open(m): m += 1
            low, high, a = edge(k), grow(plan(m), -.05) if m < floors else plan(m - 1), z(k) + rail
        for i in range(n):
            j = (i + 1) % n; wall = solid(k, i) if solid else None
            s.face([at(*low[i], a), at(*low[j], a), at(*high[j], z(m) - under), at(*high[i], z(m) - under)], wall or look.lit(lit))
        k = m
    top = z(floors) + .5; last = edge(floors - 1)
    if roof: s.filled(last, [], (lambda x, y: at(x, y, lid(x, y))) if lid else (lambda x, y: at(x, y, top)), roof)
    return top, last


def podium(s, look, at, ring, high, lit=.8, top='terrace', slab='slabs', foot=.7):
    """The lower building at the foot of a tower: glass between a foot and an edge of its own colour, and a flat roof. It stands down into the ground."""
    ring = anticlockwise(ring); n = len(ring); base(s, ring, at)
    for i in range(n):
        j = (i + 1) % n; d = math.dist(ring[i], ring[j])
        if d > .3: panes(s, ring[i], ring[j], [[(0, foot), (d, foot), (d, high - .9), (0, high - .9)]], at, look.lit(lit), out=0)
    s.prism(grow(ring, .12), 0, foot, slab, at=at); s.prism(grow(ring, .12), high - .9, high, slab, top, at=at)


def watchtower(ring, name, high, top='parapet', door='s', door_high=None, floors=3, wall='stone', foot=None, every=1.3, cordon=False, rim=None, door_kind='round', door_size=(1.0, 2.0), slits=True, arms=.6):
    """A watchtower of the Venetian or the Lusignan time: a sloping foot, a plain shaft, corbels that carry a parapet or battlements, and a door high up, out of reach.
    door: the compass side it is on; door_high: the height of its sill; door_kind, door_size: its shape ('round', 'flat') and (width, height).
    foot: how much of the height the sloping foot takes (.28 or so); cordon=True: a round moulding where the slope ends. every: the distance between two corbels.
    rim: the height of what is left of the parapet above the walk. slits=False: no window in the other three sides. arms: how far above the door the slab with the coats of arms begins.

        watchtower(OSM['rigaina-tower']['o'][0], 'rigaina-tower', 8, top='parapet', door='s')"""
    lay = Lay(ring, front=door); at, A, D = lay.at, lay.long, lay.wide; s, look = start(name); r = anticlockwise(lay.ring); s0 = look.near(.28); slope = high * (foot or s0); lean = look.near(.75) * (1 if foot is None else foot / .28 * .8)
    s.prism(grow(r, lean), FOOT, 0, 'old', at=at); s.prism(grow(r, lean), 0, slope, wall, at=at, shrink=lean); s.prism(r, slope - .02, high, wall, at=at)
    walk = grow(r, .42); z = high - .25; inner = inset(r, .25)
    if cordon: s.prism(grow(r, .14), slope - .16, slope + .16, wall, at=at, floor=True)
    s.prism(walk, z, z + (rim or (1.15 if top == 'parapet' else .6)), wall, holes=[inner], at=at, floor=True); s.filled(inner, [], lambda x, y: at(x, y, z + .32), 'terrace')
    if top == 'battlements': s.merlons(walk, z + .6, wall, .8, .85, .4, .7, at)
    for i in range(len(r)):                                                                 # corbels under the walk
        p, q = r[i], r[(i + 1) % len(r)]; n = math.dist(p, q); m = Frame(*at(*p)[:2], lay.turn + math.degrees(math.atan2(q[1] - p[1], q[0] - p[0])))
        for a in row(0, n, max(2, round(n / every))): s.prism([(-.42, z), (0, z - .85), (0, z)], a - .17, a + .17, wall, at=lambda y, zz, x, m=m: m(x, y, zz), floor=True)
    p, q = edge('s', -A / 2, A / 2, -D / 2, D / 2); sill = door_high or max(slope + .8, high * .45)
    panes(s, p, q, [opening(A / 2, sill, door_size[0], door_size[1], door_kind, 2)], at, 'door'); s.box(-.75, .75, -D / 2 - .6, -D / 2, sill - .3, sill, wall, at=at, floor=True) if door_kind == 'round' else None
    s.box(-.55, .55, -D / 2 - .1, -D / 2, sill + door_size[1] + arms, sill + door_size[1] + arms + .7, 'white', at=at)             # the place of a coat of arms over the door
    for side in 'enw' if slits else '':                                                      # a narrow window for each floor above the foot
        p, q = edge(side, -A / 2, A / 2, -D / 2, D / 2); n = math.dist(p, q)
        panes(s, p, q, [opening(n / 2, slope + (high - slope) * (k + .45) / floors, .4, 1.1, 'flat') for k in range(1, floors)], at)
    return s


# ---------- ruins of churches (task L6): a wall that broke off, and an apse ----------
def broken(s, look, p, q, lo, hi, holes=(), thick=.8, wall='stone', at=HERE, ends=None, every=2.2, foot=FOOT):
    """A wall of a ruin from p to q (its outside is on the right of that way): its upper edge runs unevenly between `lo` and `hi`, the name of the building decides how.
    ends: its height at p and at q, where it meets another wall. holes go right through; one that would reach the broken edge is left out. Gives the heights along it."""
    length = math.dist(p, q); m = max(2, round(length / every)); line = [(length * i / m, look.r.uniform(lo, hi)) for i in range(m + 1)]
    if ends: line[0] = (0, ends[0]); line[-1] = (length, ends[1])
    under = lambda o: min(z for a, z in line if min(x for x, _ in o) - length / m <= a <= max(x for x, _ in o) + length / m)
    s.slab(p, q, [(0, foot), (length, foot)] + line[::-1], wall, thick, [o for o in holes if max(z for _, z in o) < under(o) - .3], at=at)
    return line


def apse(s, x, y, r, high, at=HERE, wall='stone', cap='stone', turn=0.0, corners=6, windows=(), dome=True, foot=FOOT, lit='window'):
    """A round apse that looks along u (turn=0), with its half dome, or open to the sky. windows: (sill, width, height), one in the middle of every second side."""
    s.turned([(r, foot), (r, high)], x, y, wall, corners, at, start=turn - 90, sweep=180)
    if dome: s.turned([(r + .12, high), (r * .72, high + r * .42), (0, high + r * .55)], x, y, cap, corners, at, start=turn - 90, sweep=180)
    else: s.turned([(r, high), (r - .7, high), (r - .7, high - 1.2)], x, y, wall, corners, at, start=turn - 90, sweep=180)
    for sill, wide, tall in windows:
        for k in range(1 if corners % 2 else 0, corners, 2):
            a = math.radians(turn - 90 + 180 * (k + .5) / corners); c = r * math.cos(math.radians(90 / corners)) + .04
            px, py = x + c * math.cos(a), y + c * math.sin(a)
            s.filled(opening(0, sill, wide, tall), [], lambda d, z, px=px, py=py, a=a: at(px - d * math.sin(a), py + d * math.cos(a), z), lit)


KINDS = {'civic': civic, 'mansion': mansion, 'church': church, 'gothic': gothic, 'mosque': mosque, 'yard': yard, 'house': house, 'office': office, 'tower': tower, 'watchtower': watchtower}


# ---------- castles on a rock (task L5): rooms and towers, each in a frame of its own, to be put together into a few files that each stand at their own place ----------
def room(s, look, at, long, wide, high, roof=None, broken=.35, holes=None, wall='old', thick=.8, teeth=False, foot=-8.0, kind='pointed'):
    """One room of a castle or an abbey, in its own frame `at`: u along its length, the origin in its middle. Its walls start `foot` below, because a rock is steep.
    roof=None: a ruin. The walls break off between high * (1 - broken) and `high`, and earth lies inside. roof='terrace' (teeth=True: battlements round it), 'vault' or 'tiles': a room that kept its roof.
    holes: for a side of the frame ('s' is v = -wide / 2, then 'e', 'n', 'w') a list of (place along the wall from 0 to 1, seen from outside; sill; width; height), and as a fifth the kind
    ('pointed', 'round', 'flat') if it is not `kind`. A hole higher than the broken wall beside it is left out.

        room(s, look, Frame(12, -4, 30), 14, 7, 6, holes={'s': [(.5, 0, 1.6, 2.8)]})"""
    u0, u1, v0, v1 = -long / 2, long / 2, -wide / 2, wide / 2; holes = holes or {}
    cut = lambda side, n: [(o[0] * n, o[1], o[2], o[3], o[4] if len(o) > 4 else kind) for o in holes.get(side, ())]
    if roof:
        s.hall(u0, u1, v0, v1, foot, high, wall, 'terrace', at, south=cut('s', long), east=cut('e', wide), north=cut('n', long), west=cut('w', wide), deep=.5, inside='shade', parapet=.6 if roof == 'terrace' and not teeth else 0)
        if roof == 'vault': s.vault(u0 + .02, u1 - .02, v0 + .02, v1 - .02, high + .02, wide * .28, 'terrace', wall, at)
        if roof == 'tiles': s.gable(u0, u1, v0, v1, high, wide * .3, 'tiles', wall, at)
        if teeth: s.merlons([(u0, v0), (u1, v0), (u1, v1), (u0, v1)], high, wall, 1.2, 1.0, .5, 1.1, at)
        return
    top = lambda: high * (1 - broken * look.r.random()); corner = {c: top() for c in ('sw', 'se', 'ne', 'nw')}
    for side, ends in (('s', ('sw', 'se')), ('e', ('se', 'ne')), ('n', ('ne', 'nw')), ('w', ('nw', 'sw'))):
        p, q = edge(side, u0, u1, v0, v1); n = math.dist(p, q); m = max(2, round(n / 3.2)); gap = .02 if side in 'sn' else 0      # two walls must not end in the same place
        line = [(gap, corner[ends[0]])] + [(n * i / m, top()) for i in range(1, m)] + [(n - gap, corner[ends[1]])]
        under = lambda x: min(z for a, z in line if abs(a - x) < n / m + 1)
        fit = [opening(*o) for o in cut(side, n) if o[1] + o[3] < under(o[0]) - .4]
        s.slab(p, q, [(gap, foot), (n - gap, foot)] + line[::-1], wall, thick, fit, at=at)
    s.filled([(u0 + thick, v0 + thick), (u1 - thick, v0 + thick), (u1 - thick, v1 - thick), (u0 + thick, v1 - thick)], [], lambda x, y: at(x, y, .05), 'earth')


def round_tower(s, x, y, r, high, at=HERE, wall='old', teeth=True, foot=-8.0, corners=12, start=0.0, sweep=360.0):
    """A round tower of a castle on (x, y), or with sweep=180 the half of one that stands out of a wall: a foot that widens, a walk on top, battlements."""
    s.turned([(r * 1.12, foot), (r * 1.05, 1.2), (r, 3.0), (r, high), (r - .7, high), (r - .7, high - .8), (0, high - .8)], x, y, wall, corners, at, start, sweep)
    if abs(sweep) < 360:                                                                      # the flat back of half a tower
        a, b = math.radians(start), math.radians(start + sweep)
        s.face([at(x + r * 1.12 * math.cos(b), y + r * 1.12 * math.sin(b), foot), at(x + r * 1.12 * math.cos(a), y + r * 1.12 * math.sin(a), foot), at(x + r * math.cos(a), y + r * math.sin(a), high), at(x + r * math.cos(b), y + r * math.sin(b), high)], wall)
    side = 2 * r * math.sin(math.radians(abs(sweep) / corners / 2))                          # one tooth on each side of the many-sided tower
    if teeth: s.merlons(arc(x, y, r, start, start + sweep, corners)[:-1 if abs(sweep) >= 360 else None], high, wall, min(1.2, side * .55), 1.0, .5, side * .4, at, closed=abs(sweep) >= 360)


def ruins(name, origin, rooms=(), towers=(), skin=512, foot=-8.0):
    """A group of rooms and towers of a castle as one file, which stands at `origin` (metres east and north of the landmark's anchor). rooms: (east, north, turn in degrees, length,
    width, height) and, as a seventh, what `room` takes besides. towers: (east, north, radius, height) and, as a fifth, what `round_tower` takes besides.
    Few groups, each on ground that is nearly level: a castle on a rock is several of them, because one stiff model cannot follow the ground."""
    s, look = start(name, skin); ox, oy = origin
    for x, y, turn, long, wide, high, *more in rooms: room(s, look, Frame(x - ox, y - oy, turn), long, wide, high, **{'foot': foot, **(more[0] if more else {})})
    for x, y, r, high, *more in towers: round_tower(s, x - ox, y - oy, r, high, **{'foot': foot, **(more[0] if more else {})})
    return s


def wing(s, look, at, long, wide, high, arches=0, walk=3.2, roof='terrace', wall='stone', kind='round', lit=.5, doors=True, foot=FOOT):
    """One wing of a monastery or a guest house, in its own frame `at` (u along it, the origin in the middle of its rooms): a row of rooms on one floor, and along its side
    v = -wide / 2 a walk behind `arches` arches, under the same roof ('terrace', or 'tiles' with a ridge along the wing). Windows look out on the other side; a door and a window
    look into the walk for every two arches. arches=0: no walk."""
    u0, u1, v0, v1 = -long / 2, long / 2, -wide / 2, wide / 2; front = v0 - (walk if arches else 0)
    s.box(u0, u1, v0, v1, foot, high, wall, 'terrace', at); n = max(2, round(long / 4.2))
    panes(s, *edge('n', u0, u1, v0, v1), [opening(m, 1.1, .95, 1.6, 'flat') for m in row(0, long, n)], at, [look.lit(lit) for _ in range(n)])
    if doors: k = max(1, (arches or n) // 2); panes(s, *edge('s', u0, u1, v0, v1), [opening(m, 0, 1.1, 2.3, 'flat') for m in row(0, long, k)], at, 'door')
    if arches:
        arcade(s, (u0, front), (u1, front), 0, high, arches, at, wall, kind, thick=.55); s.prism([(u0, front), (u1, front), (u1, v0), (u0, v0)], foot, .1, 'old', at=at)
        for u, turn in ((u0, True), (u1, False)): p, q = ((u, v0), (u, front)) if turn else ((u, front), (u, v0)); arcade(s, p, q, 0, high, 1, at, wall, kind, thick=.5)
    if roof == 'tiles': s.gable(u0, u1, front, v1, high + .04, (v1 - front) * .22, 'tiles', wall, at, over=.4)
    elif arches: s.face([at(u0, front, high + .04), at(u1, front, high + .04), at(u1, v0, high + .04), at(u0, v0, high + .04)], 'terrace')


# ---------- ancient sites (task L7): what stands of a city that fell down ----------
def pillars(s, look, p, q, n, r, high, stand=1.0, name='marble', at=HERE, corners=6, ends=True, low=(.4, 1.6), gone=0.0, foot=-2.0, beam=0.0):
    """A row of n columns of a ruin from p to q. A share `stand` of them stands to its full height with its head; the others are stumps between low[0] and low[1] m,
    and a share `gone` is missing. The name of the building decides which. beam: how thick a beam lies on two neighbours that both stand (0: none). Gives the places of those that stand."""
    up, last = [], None
    for i in range(n):
        t = (i / (n - 1) if n > 1 else .5) if ends else (i + .5) / n; x, y = p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t; lot = look.r.random()
        if lot < gone: last = None; continue
        if lot < gone + (1 - gone) * stand:
            s.turned([(r * 1.08, foot), (r * .9, high * .92), (r * 1.4, high * .97), (r * 1.4, high)], x, y, name, corners, at); up.append((x, y))
            if beam and last: s.prism([(last[0], last[1] - r), (x, y - r), (x, y + r), (last[0], last[1] + r)] if abs(x - last[0]) > abs(y - last[1]) else [(last[0] - r, last[1]), (last[0] + r, last[1]), (x + r, y), (x - r, y)], high, high + beam, name, at=at, floor=True)
            last = (x, y)
        else: s.turned([(r * 1.1, foot), (r, look.r.uniform(*low))], x, y, name, corners, at); last = None
    return up


def footings(s, look, lines, high=(.5, 1.2), thick=.7, wall='rubble', at=HERE, foot=-2.0):
    """The low walls of a dig: each line is ((x, y), (x, y)) and gets a height of its own between high[0] and high[1], and may have a third part: its own height."""
    for p, q, *own in lines:
        n = math.dist(p, q); h = own[0] if own else look.r.uniform(*high); ux, uy = (q[0] - p[0]) / n, (q[1] - p[1]) / n; t = thick / 2 * (1 + look.r.uniform(-.2, .2))
        s.prism([(p[0] + uy * t, p[1] - ux * t), (q[0] + uy * t, q[1] - ux * t), (q[0] - uy * t, q[1] + ux * t), (p[0] - uy * t, p[1] + ux * t)], foot, h, wall, at=at)


def steps(s, p, q, deep, high, n, name='pale', at=HERE, foot=FOOT):
    """A flight of n steps as wide as the line from p to q: it climbs `high` over `deep` metres, to the left of that way."""
    d = math.dist(p, q); ux, uy = (q[0] - p[0]) / d, (q[1] - p[1]) / d
    for k in range(n):
        a = deep * k / n; s.prism([(p[0] - uy * a, p[1] + ux * a), (q[0] - uy * a, q[1] + ux * a), (q[0] - uy * deep, q[1] + ux * deep), (p[0] - uy * deep, p[1] + ux * deep)], foot if k == 0 else high * k / n, high * (k + 1) / n, name, at=at)


def theatre(name, centre, turn, orchestra, rows, outer, run=2.1, rise=1.2, sweep=180.0, stairs=(), walk=2.0, rim=.9, edge=None, stage=None, corners=30, stone=None, seats='pale', wall='old', floor='terrace',
            z=0.0, deep=2 * FOOT, skin=512, rough=0, back=None, bank=None):
    """The half bowl of an ancient theatre round `centre` (metres from the anchor). turn: the way in which the seats rise, in degrees; sweep: how far round they go.
    orchestra: its radius. rows: the steps that are drawn, each `run` deep and `rise` high: every third row of the real seats, the skin shows the others. stairs: the pieces of the
    ring (0 to corners - 1) that are stairways. Above the seats a walk, `walk` wide, and a wall `rim` high; from there the back runs out to the radius `outer`, where it is `edge` high
    (None: as high as the rim; lower: a bank of rubble that falls outwards). rough: so many of the upper rows have lost their seats and show the rubble (`back`) under them. stage: (depth, half its width, height) of what is left of the stage building.
    bank='earth': a bank of that surface falls from the outer edge to the ground, for a theatre in a hill that the ground of the map does not show.
    z: lifts or sinks all of it, for a theatre in a slope. deep: how far the walls reach down. Gives the shape, its look and its frame, to add what this theatre has besides."""
    s, look = start(name, skin, stone=stone); at = Frame(*centre, turn, z); half = sweep / 2; r0 = orchestra + .8
    s.filled(([] if sweep == 180 else [(0, 0)]) + arc(0, 0, orchestra, -half, half, corners), [], lambda x, y: at(x, y, .05), floor)
    s.turned([(orchestra, .05), (orchestra, .5), (r0, .5)], 0, 0, seats, corners, at, start=-half, sweep=sweep)                         # the low wall round the orchestra
    r, high = s.tiers(0, 0, r0, run, rise, rows - rough, seats, at, .5, start=-half, sweep=sweep, steps=corners, stairs=set(stairs), stair=wall)
    if rough: r, high = s.tiers(0, 0, r, run, rise, rough, back or wall, at, high, start=-half, sweep=sweep, steps=corners)      # the upper rows that lost their seats: the rubble under them
    rim *= look.r.uniform(.8, 1.25); top = high + rim; far = top if edge is None else edge                                           # no two rims are worn alike: the measure is a middle value
    s.turned([(r, high), (r + walk, high), (r + walk, top), (r + walk + .7, top)] + ([(outer, far)] if outer > r + walk + .7 else []) + [(max(outer, r + walk + .7), deep)], 0, 0, back or wall, corners, at, start=-half, sweep=sweep)
    side = [(r0, deep), (r0, .5)] + [(r0 + k * run, .5 + (k + (1 if j else 0)) * rise) for k in range(rows) for j in (0, 1)] + [(r, high), (r + walk, high), (r + walk, top), (r + walk + .7, top)] + ([(outer, far)] if outer > r + walk + .7 else []) + [(max(outer, r + walk + .7), deep)]
    for sign in (-1, 1):                                                                                                               # the two walls that hold the seats at the ends
        a = math.radians(sign * half); s.filled(side, [], lambda d, h, a=a: at(d * math.cos(a), d * math.sin(a), h), wall, back=sign > 0)
    if bank:
        out = max(outer, r + walk + .7); wide = (far - deep) * 1.5
        s.turned([(out, far), (out + wide, deep)], 0, 0, bank, corners, at, start=-half, sweep=sweep)
        for sign in (-1, 1):
            a = math.radians(sign * half); s.filled([(out, deep), (out + wide, deep), (out, far)], [], lambda d, h, a=a: at(d * math.cos(a), d * math.sin(a), h), bank, back=sign > 0)
    if stage: d, w, h = stage; s.box(-d - .6, -.6, -w, w, deep, h * look.r.uniform(.85, 1.15), wall, floor, at)
    return s, look, at


def shelter(ring, name, high, posts=3.0, roof='roofing', frame='wood', pitch=.12, thick=.35, stone=None, skin=512, ridge=None):
    """A light roof over the floors of a dig, on any outline: a deck that rises from `high` at its edge by `pitch` of the way to the middle line, on posts along the edge every
    `posts` metres. Nothing closes its sides. ridge: the two ends of the middle line in metres from the anchor; else the long axis of the outline. Gives the shape, its look and the frame of the outline."""
    lay = Lay(ring); s, look = start(name, skin, stone=stone); ring = anticlockwise(lay.map)
    inset, post = look.r.uniform(.35, .85), look.r.uniform(.11, .17)             # how far the posts stand in from the edge and how thick they are: not given, so each roof has its own
    (ax, ay), (bx, by) = ridge or (lay.at(-lay.long / 2, 0)[:2], lay.at(lay.long / 2, 0)[:2]); n = math.dist((ax, ay), (bx, by)); ux, uy = (bx - ax) / n, (by - ay) / n
    def up(x, y):                                                                # how high the deck is over this place: highest over the middle line
        t = max(0.0, min(n, (x - ax) * ux + (y - ay) * uy)); return high + pitch * (lay.wide / 2 - min(lay.wide / 2, math.hypot(x - ax - ux * t, y - ay - uy * t)))
    from shapely.geometry import LineString, Polygon
    shape = Polygon(ring); line = LineString([(ax - ux * 200, ay - uy * 200), (bx + ux * 200, by + uy * 200)]).buffer(.01, cap_style='flat')
    for half in getattr(shape.difference(line), 'geoms', [shape]):               # two slopes, one on each side of the middle line
        r = anticlockwise(list(half.exterior.coords)[:-1])
        s.filled(r, [], lambda x, y: (x, y, up(x, y)), roof); s.filled(r, [], lambda x, y: (x, y, up(x, y) - thick), frame, back=True)
    for i in range(len(ring)):
        p, q = ring[i], ring[(i + 1) % len(ring)]; s.face([(*p, up(*p) - thick), (*q, up(*q) - thick), (*q, up(*q)), (*p, up(*p))], frame)
        d = math.dist(p, q); m = max(1, round(d / posts))
        for k in range(m):
            x, y = p[0] + (q[0] - p[0]) * k / m, p[1] + (q[1] - p[1]) * k / m; cx, cy = shape.centroid.x, shape.centroid.y; f = inset / max(1, math.hypot(cx - x, cy - y)); x, y = x + (cx - x) * f, y + (cy - y) * f
            s.box(x - post, x + post, y - post, y + post, FOOT, up(x, y) - thick + .02, frame)
    return s, look, lay


# ---------- task L9: plain blocks of any outline, for manors and baths ----------
def looks_to(p, q):
    """The compass direction, in degrees, that the wall from p to q looks to (its outside is on the right of that way)."""
    return math.degrees(math.atan2(-(q[0] - p[0]), q[1] - p[1]))


def block(s, look, ring, high, wall='stone', top='terrace', parapet=.5, rows=(), sides=None, lit=.5, at=HERE, foot=FOOT, doors=()):
    """A plain building on any outline: walls up to `high`, a flat roof behind a low wall (parapet=0: none), and rows of small windows.
    rows: (sill, width, height, one every so many metres) and, as a fifth, the kind ('flat', 'round', 'pointed'). sides: the compass sides that have windows ('ew'), or all.
    doors: (compass side, place along that wall from 0 to 1 seen from outside, width, height) and, as a fifth, the kind. A manor of several wings is several blocks of different heights."""
    ring = anticlockwise(ring)
    if parapet: s.prism(ring, foot, high + parapet, wall, holes=[inset(ring, .45)], at=at); s.filled(inset(ring, .45), [], lambda x, y: at(x, y, high), top)
    else: s.prism(ring, foot, high, wall, top, at=at)
    faces = lambda c, p, q: math.cos(math.radians(looks_to(p, q) - COMPASS[c])) > .64
    for i in range(len(ring)):
        p, q = ring[i], ring[(i + 1) % len(ring)]; n = math.dist(p, q)
        if sides is None or any(faces(c, p, q) for c in sides):
            for sill, wide, tall, every, *kind in rows:
                k = max(1, round(n / every)); panes(s, p, q, [opening(m, sill, wide, tall, kind[0] if kind else 'flat') for m in row(0, n, k)], at, [look.lit(lit) for _ in range(k)])
        for c, where, wide, tall, *kind in doors:
            if faces(c, p, q) and n > wide * 2: panes(s, p, q, [opening(n * where, 0, wide, tall, kind[0] if kind else 'flat')], at, 'door', out=.06)
