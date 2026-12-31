"""Each kind of building in tools/landmarks/kinds.py, built once from a made-up outline: it is a building, small enough, warm, and its own.
   usage: "$WORK/blender/bin/python" tests/cyprus-3d/kinds-test.py [kind ...] [--pictures folder]     (Blender's Python: the models are made with it)
   --pictures: also a picture of each, as Blender sees it, for a report.
The outlines are made up and stand nowhere. Nothing is written into the repository: the files go into a folder that is thrown away."""
import math, sys, tempfile
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]; sys.path.insert(0, str(ROOT / 'tools/landmarks'))
try: import bpy  # noqa: F401
except ImportError: sys.exit('kinds-test.py needs Blender. Run it with "$WORK/blender/bin/python"; if that is not there: bash ~/cyprus-3d-agent-kit/setup-blender.sh')
import kinds  # noqa: E402
from shapes import PLAIN, bake, fresh, mesh  # noqa: E402

def box(a, b, turn=0):                               # a by b metres, turned on the map
    c, s = math.cos(math.radians(turn)), math.sin(math.radians(turn))
    return [(x * c - y * s, x * s + y * c) for x, y in ((-a / 2, -b / 2), (a / 2, -b / 2), (a / 2, b / 2), (-a / 2, b / 2))]
def bent(a, b, turn=0):                              # the same with a corner cut off and a kink in one wall: real outlines are never boxes
    r = box(a, b, turn); p, q = r[0], r[1]; mid = ((p[0] + q[0]) / 2 + .4, (p[1] + q[1]) / 2 - .3)
    return [p, mid, q, *r[2:]]

def manor(name):                                     # two blocks of different heights side by side, as the wings of a manor are built (task L9). block() takes its heights from whoever calls it: here the name gives them
    s, look = kinds.start(name); kinds.block(s, look, bent(30, 12, 8), look.near(7.5), rows=((1.8, .7, .9, 6.0), (4.9, .8, 1.0, 3.6)), doors=(('s', .5, 1.3, 2.4, 'pointed'),))
    kinds.block(s, look, [(x + 21, y + 3) for x, y in box(9, 9, 8)], look.near(10.6), rows=((2.2, .7, .9, 4.0), (5.4, .8, 1.0, 4.0), (8.2, .8, 1.0, 4.0)), sides='es'); return s

# kind -> (what it must be at least: metres high, metres wide), and how to build it for a name
MADE = {
    'church': ((7, 18), lambda name: kinds.church(bent(22, 11, 8), name, aisles=3, roof='domes', domes=2, porch_at='s', belfry='front')),
    'gothic': ((11, 18), lambda name: kinds.gothic(bent(21, 13, -11), name, bays=3, minaret_at='sw', doors='ws', turret='ne')),
    'ruin': ((6, 20), lambda name: kinds.gothic(box(24, 12, 20), name, bays=4, ruin=True)),
    'mosque': ((12, 14), lambda name: kinds.mosque(bent(17, 15, 12), name, roof='dome', porch_at='n', arches=3, minaret_at='nw', balconies=2)),
    'yard': ((6, 30), lambda name: kinds.yard(bent(36, 30, 5), box(22, 16, 5), name, upper='posts', top='vaults', gate='s')),
    'house': ((6, 12), lambda name: kinds.house(box(13, 17, 15), name, street='s')),
    'mansion': ((6, 18), lambda name: kinds.mansion([(-11, -8), (11, -8), (11, 8), (5, 8), (5, -2), (-5, -2.4), (-5, 8), (-11, 8)], name, street='s', yard=(0, 4), door=.4)),
    'office': ((8, 25), lambda name: kinds.office(bent(30, 18, -4), name, front='s')),
    'civic': ((8, 30), lambda name: kinds.civic(bent(36, 30, 5), name, hole=box(18, 12, 5), arcade=('s',), inner='arcade', ridge=4.0, doors=(('n', .5, 'round'),))),
    'tower': ((160, 20), lambda name: kinds.tower(box(25, 21, 30), name, 37, 170, curved=2, belly=lambda t: .82 + .5 * t - .78 * t * t, slant=6, top=None)),
    'block': ((95, 30), lambda name: kinds.tower(bent(34, 20, -12), name, 24, 100, pattern='stagger', top='garden')),
    'watchtower': ((11, 5), lambda name: kinds.watchtower(box(7, 6, 10), name, 12, top='battlements')),
    'theatre': ((7, 50), lambda name: kinds.theatre(name, (0, 0), 30, 9, 5, 28, stairs=(7, 15, 22), stage=(5, 12, .8), rough=1)[0]),
    'shelter': ((5, 30), lambda name: kinds.shelter(bent(40, 24, 12), name, 5.0, posts=6.0)[0]),
    'manor': ((9, 28), lambda name: manor(name)),
    'castle': ((8, 20), lambda name: kinds.ruins(name, (0, 0), [(0, 0, 10, 16, 8, 6.5, {'holes': {'s': [(.5, 0, 1.5, 2.6)]}}), (12, 7, 10, 7, 7, 9, {'roof': 'terrace', 'teeth': True})], towers=[(-11, 2, 3.5, 9)])),
}
EYE = {'house': (.55, -.85), 'office': (.3, -.95)}                              # where the picture is taken from, if the south-west does not show the front
WARM = ('stone', 'plaster', 'lime', 'rubble', 'tiles', 'terrace', 'wood')       # stone, plaster and tiles of Cyprus

def colour(code): return [int(code[i:i + 2], 16) for i in (1, 3, 5)]
def same(a, b): return a.points == b.points and a.faces == b.faces and a.names == b.names and a.look == b.look
def size(s): return (max(p[2] for p in s.points), max(max(p[0] for p in s.points) - min(p[0] for p in s.points), max(p[1] for p in s.points) - min(p[1] for p in s.points)))

def check(kind, out, pictures=None):
    (high, wide), make = MADE[kind]; wrong = []
    a, again, other = make('made-up ' + kind), make('made-up ' + kind), make('another ' + kind)
    if kind == 'yard':
        one = kinds.yard(box(30, 24), box(16, 10), 'one floor', floors=1, high=4.2, chimneys=False)
        if any(one.points[i][2] > 4.2 for face, material in zip(one.faces, one.names) if material in PLAIN for i in face):
            wrong.append('a single-storey inn has windows floating above the roof')
    if kind == 'block':
        build = lambda pattern: kinds.tower(box(24, 16), 'same tower', 12, 50, pattern=pattern)
        if build('stagger').points == build('bands').points:
            wrong.append('staggered balconies are identical to continuous bands on a rectangular tower')
    if not same(a, again): wrong.append('built twice for the same name, it is not the same building')
    if same(a, other): wrong.append('two buildings of this kind are copies of each other')
    used = sorted(set(a.names) & set(a.look))
    if not any(a.look[k][0] != other.look[k][0] for k in used): wrong.append('two buildings of this kind have the same colours')
    if all(abs(x - y) < .05 for x, y in zip(size(a), size(other))) and len(a.points) == len(other.points) and all(math.dist(p, q) < .05 for p, q in zip(a.points, other.points)):
        wrong.append('two buildings of this kind have the same proportions')
    top, across = size(a)
    if kind == 'tower' and abs(top - 170) > .01:
        wrong.append(f'tapered tower requested at 170 m ends at {top:.3f} m')
    if top < high or across < wide: wrong.append(f'{top:.1f} m high and {across:.1f} m wide: that is no {kind}')
    if min(p[2] for p in a.points) > -1: wrong.append('it does not reach under the ground, and would float on a slope')
    for k in used:
        if k in WARM:
            r, g, b = colour(a.look[k][0])
            if r - b < 10 or r < g: wrong.append(f'{k} is {a.look[k][0]}: grey or cold, not the warm stone, plaster and tiles of Cyprus')
    if a.look[used[0]][4]['seed'] == other.look[used[0]][4]['seed']: wrong.append('two buildings of this kind have the same stains')
    fresh(); o = mesh(a, kind); picture = bake(o, getattr(a, 'skin', 1024)); file = out / f'{kind}.glb'
    bytes_, count = kinds.write(file, o, picture, a)
    if getattr(a, 'skin', 0) != 512: wrong.append('its skin is not 512 pixels')
    if count >= 1500: wrong.append(f'{count} triangles: under 1,500')
    if bytes_ >= 100e3: wrong.append(f'{bytes_ / 1e3:.0f} KB: under 100')
    if kind in ('tower', 'block'):                   # at night some windows are lit and some are not, and not in rows
        lit = [n for n in a.names if n in PLAIN]
        if not (.15 < lit.count('window') / len(lit) < .85) or len({(x, y) for x, y in zip(lit, lit[1:])}) < 4: wrong.append('no uneven pattern of lit windows: ' + str({n: lit.count(n) for n in set(lit)}))
    if pictures:
        import bpy
        from shapes import material, photograph
        g = bpy.data.meshes.new('ground'); g.from_pydata([(-3000, -3000, 0), (3000, -3000, 0), (3000, 3000, 0), (-3000, 3000, 0)], [], [(0, 1, 2, 3)]); g.materials.append(material('soil', '#c9b48a', '#b7a377'))
        bpy.context.scene.collection.objects.link(bpy.data.objects.new('ground', g)); far = max(across * 1.25, top * 2.1); pictures.mkdir(parents=True, exist_ok=True)
        x, y = EYE.get(kind, (-.62, -.8)); photograph([o], pictures / f'kind-{kind}.jpg', (far * x, far * y, far * .5 + top * .3), (0, 0, top * .4), size=(600, 400), samples=24)
    print(('FAIL ' if wrong else 'ok   ') + f'kind of building: {kind}, {count:,} triangles, {bytes_ / 1e3:.0f} KB' + ''.join('\n     ' + w for w in wrong), flush=True)
    return not wrong

if __name__ == '__main__':
    want = [a for a in sys.argv[1:] if a in MADE] or list(MADE); pictures = Path(sys.argv[sys.argv.index('--pictures') + 1]) if '--pictures' in sys.argv else None
    with tempfile.TemporaryDirectory() as folder: good = [check(k, Path(folder), pictures) for k in want]
    print(f'{sum(good)} of {len(good)} kinds passed'); sys.exit(0 if all(good) else 1)
