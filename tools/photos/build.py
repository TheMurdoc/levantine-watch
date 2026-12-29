"""Your own photos of a building become a 3D model in its place on the map. No special graphics card is needed.

    python tools/photos/build.py PHOTOS --id my-chapel --name "My chapel" --outline way/83759314

COLMAP finds out where each photo was taken from, OpenMVS builds the surface and paints it. The GPS in the photos says how big the building is, where it stands and
which way it faces. Its outline in OpenStreetMap makes that exact and cuts away the street around it. README.md in this folder says how to install both
programs and how to take the photos. A second run with the same --id only repeats what is missing, so options at the end of the chain can be tried quickly.
"""
import argparse, json, math, os, shutil, struct, subprocess, sys, time, urllib.parse, urllib.request
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[2]
METRE = 111319.49                                                        # of a degree of latitude, as on the page


def stop(text):
    sys.exit('\nStopped. ' + text)


# ---------- the two programs ----------
def program(name):
    places = [Path(sys.executable).parent, Path(sys.executable).parent / 'OpenMVS', Path('/usr/local/bin/OpenMVS')]
    return next((str(p / name) for p in places if (p / name).is_file()), None) or shutil.which(name) or stop(f'{name} is not installed. See tools/photos/README.md.')


def run(work, name, *args):
    exe = program(name)
    t = time.time(); print(f'  {name} {args[0] if name == "colmap" else ""}'.ljust(34), end='', flush=True)
    with open(work / 'log.txt', 'a') as log:
        code = subprocess.run([exe, *map(str, args)], cwd=work, env={**os.environ, 'QT_QPA_PLATFORM': 'offscreen'}, stdout=log, stderr=subprocess.STDOUT).returncode
    print(f'{(time.time() - t) / 60:5.1f} min', flush=True)
    if code: stop(f'{name} ended with an error. The last lines of {work / "log.txt"} say why.')


def reconstruct(photos, work, width):
    """Photos to a surface, step by step. What is there already is not made again."""
    if not (work / 'sparse').exists():
        shutil.rmtree(work / 'new', ignore_errors=True); (work / 'db').unlink(missing_ok=True); (work / 'new').mkdir()
        run(work, 'colmap', 'feature_extractor', '--database_path', 'db', '--image_path', photos, '--ImageReader.single_camera_per_folder', 1, '--ImageReader.camera_model', 'SIMPLE_RADIAL', '--FeatureExtraction.use_gpu', 0)
        run(work, 'colmap', 'exhaustive_matcher', '--database_path', 'db', '--FeatureMatching.use_gpu', 0)
        run(work, 'colmap', 'mapper', '--database_path', 'db', '--image_path', photos, '--output_path', 'new'); (work / 'new').rename(work / 'sparse')
    parts = [p for p in (work / 'sparse').iterdir() if p.is_dir()]
    if not parts: stop('No two photos could be matched. Take many more, each showing most of what the one before shows.')
    for p in parts: (p / 'images.txt').exists() or run(work, 'colmap', 'model_converter', '--input_path', p, '--output_path', p, '--output_type', 'TXT')
    best = max(parts, key=lambda p: len(cameras(p))); return best


def surface(photos, work, best, width):
    if not (work / 'scene_dense_mesh.ply').exists():
        shutil.rmtree(work / 'dense', ignore_errors=True)
        run(work, 'colmap', 'image_undistorter', '--image_path', photos, '--input_path', best, '--output_path', 'dense', '--output_type', 'COLMAP', '--max_image_size', 2400)
        run(work, 'InterfaceCOLMAP', '-i', work / 'dense', '-o', work / 'scene.mvs', '--image-folder', work / 'dense/images', '-w', work)
        run(work, 'DensifyPointCloud', work / 'scene.mvs', '-w', work, '--resolution-level', 1, '--max-resolution', width)
        run(work, 'ReconstructMesh', work / 'scene_dense.mvs', '-p', work / 'scene_dense.ply', '-w', work)
        for f in work.glob('*.dmap'): f.unlink()
    return read_ply(work / 'scene_dense_mesh.ply')


def read_ply(path):
    data = path.read_bytes(); end = data.index(b'end_header\n') + 11; head = data[:end].decode().split('\n')
    count = {w[1]: int(w[2]) for w in (l.split() for l in head) if w[:1] == ['element']}; kinds = {'float': 'f4', 'float32': 'f4', 'double': 'f8', 'uchar': 'u1', 'uint8': 'u1', 'int': 'i4', 'uint': 'u4'}
    fields, now = {}, None
    for w in (l.split() for l in head):
        if w[:1] == ['element']: now = w[1]
        elif w[:1] == ['property'] and w[1] != 'list': fields.setdefault(now, []).append((w[2], '<' + kinds[w[1]]))
    v = np.frombuffer(data, fields['vertex'], count['vertex'], end); f = np.frombuffer(data, [('n', 'u1'), ('v', '<u4', 3)], count['face'], end + v.nbytes)
    return np.stack([v['x'], v['y'], v['z']], 1).astype(float), f['v'].astype(np.int64)


def write_ply(path, v, f):
    rows = np.empty(len(f), [('n', 'u1'), ('v', '<u4', 3)]); rows['n'] = 3; rows['v'] = f
    path.write_bytes(f'ply\nformat binary_little_endian 1.0\nelement vertex {len(v)}\nproperty float x\nproperty float y\nproperty float z\nelement face {len(f)}\nproperty list uchar uint vertex_indices\nend_header\n'.encode()
                     + v.astype('<f4').tobytes() + rows.tobytes())


# ---------- where the photos were taken ----------
def cameras(folder):
    """name -> (its place, the direction to the right, the direction up), all in COLMAP's own space."""
    out = {}
    for line in [l for l in open(folder / 'images.txt', encoding='utf-8') if l.strip() and l[0] != '#'][::2]:
        w = line.split(maxsplit=9); q0, q1, q2, q3, *t = map(float, w[1:8])
        R = np.array([[1 - 2 * (q2 * q2 + q3 * q3), 2 * (q1 * q2 - q0 * q3), 2 * (q1 * q3 + q0 * q2)], [2 * (q1 * q2 + q0 * q3), 1 - 2 * (q1 * q1 + q3 * q3), 2 * (q2 * q3 - q0 * q1)], [2 * (q1 * q3 - q0 * q2), 2 * (q2 * q3 + q0 * q1), 1 - 2 * (q1 * q1 + q2 * q2)]])
        out[w[9].strip()] = (-R.T @ np.array(t), R[0], -R[1], R[2])
    return out


def told(path):
    """(latitude, longitude) or None, and how the phone was held, from the photo itself."""
    from PIL import Image
    with Image.open(path) as im: e = im.getexif()
    g = e.get_ifd(0x8825)
    try: lat, lon = (sum(float(x) / 60 ** i for i, x in enumerate(g[k])) * (-1 if g[k - 1] in ('S', 'W') else 1) for k in (2, 4))
    except (KeyError, TypeError, ZeroDivisionError): lat = None
    return (lat, lon) if lat else None, e.get(274, 1)


def upright(cams, held):
    """Which way is up: people hold a camera level, so what is to the right in a photo is level too, whether it looks up or down."""
    turn = {1: (1, 0), 6: (0, 1), 3: (-1, 0), 8: (0, -1)}                # portrait photos lie on their side in the file
    right, up = [], []
    for name, (_, r, u, _) in cams.items(): c, s = turn.get(held[name], (1, 0)); right.append(c * r + s * u); up.append(c * u - s * r)
    right, up = np.array(right), np.array(up); level, w = np.linalg.eigh(right.T @ right)[::-1][0], np.linalg.eigh(right.T @ right)[0]
    best = level[:, 0] if w[1] > .02 * len(right) else up.mean(0)          # all photos from one side: only the mean is left
    best = best / np.linalg.norm(best); return best * np.sign(best @ up.mean(0))


def similar(p, g, w=None):
    """The best size, turn and shift that take the points p to g, both as complex numbers: g = a p + b."""
    w = np.ones(len(p)) if w is None else w; mp, mg = np.average(p, weights=w), np.average(g, weights=w)
    a = (w * np.conj(p - mp) * (g - mg)).sum() / (w * abs(p - mp) ** 2).sum(); return a, mg - a * mp


def by_gps(p, g):
    """The same with wrong positions among them: every pair of photos makes a guess, the guess that most photos agree with wins."""
    best, seed = (0, None), np.random.default_rng(1)
    for _ in range(3000):
        i, j = seed.choice(len(p), 2, replace=False)
        if abs(g[i] - g[j]) < 8 or abs(p[i] - p[j]) < 1e-9: continue
        a, b = similar(p[[i, j]], g[[i, j]]); near = abs(a * p + b - g) < 7
        if near.sum() > best[0]: best = (near.sum(), near)
    if best[0] < 4: stop('The GPS positions in the photos do not fit together. Give --at, --height and --looks instead.')
    return *similar(p[best[1]], g[best[1]]), int(best[0])


# ---------- the building's outline ----------
def outline(text):
    """`way/123` from OpenStreetMap, or a file with a list of [longitude, latitude]."""
    if Path(text).is_file(): return [tuple(p) for p in json.loads(Path(text).read_text())]
    kind, _, number = text.rpartition('/')
    if kind not in ('way', '') or not number.isdigit(): stop('--outline takes way/NUMBER from openstreetmap.org, or a file.')
    ask = urllib.request.Request('https://overpass-api.de/api/interpreter', urllib.parse.urlencode({'data': f'[out:json];way({number});out geom;'}).encode(), {'User-Agent': 'levantine-watch tools/photos'})
    found = json.load(urllib.request.urlopen(ask, timeout=60))['elements']
    if not found: stop(f'OpenStreetMap has no way {number}.')
    return [(p['lon'], p['lat']) for p in found[0]['geometry']]


def edges(ring):
    a = np.array(ring, float); b = np.roll(a, -1, 0); keep = np.linalg.norm(b - a, axis=1) > 1e-6; return a[keep], b[keep]


def away(p, a, b):
    """How far points are from the nearest edge."""
    d = b - a; t = np.clip(((p[:, None] - a) * d).sum(2) / (d * d).sum(1), 0, 1); return np.linalg.norm(p[:, None] - a - t[..., None] * d, axis=2).min(1)


def onto(ring, p):
    """The small size, turn and shift that put the walls onto the outline. Walls that are not in the outline hardly count."""
    from scipy.optimize import least_squares
    a, b = edges(ring); c = p.mean(0); z = (p - c) @ [1, 1j]; best = None
    for turn in (0, -.12, .12):
        for reach in (4, 1.5, .4):
            start = [0, turn, 0, 0] if reach == 4 else r.x
            f = lambda x: away(np.stack([(q := z * np.exp(x[0] + 1j * x[1])).real + c[0] + x[2], q.imag + c[1] + x[3]], 1), a, b)
            r = least_squares(f, start, loss='cauchy', f_scale=reach, x_scale=[.05, .05, 1, 1], max_nfev=60)
        if best is None or r.cost < best.cost: best = r
    x = best.x; k = np.exp(x[0] + 1j * x[1]); return k, complex(*c) - k * complex(*c) + complex(x[2], x[3]), float(np.median(best.fun))


# ---------- the surface, cut and painted ----------
def normals(v, f):
    n = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); area = np.linalg.norm(n, axis=1); return n / np.maximum(area, 1e-12)[:, None], area / 2


def ground(v, f):
    """The height of the ground: the level with the largest flat area in the lower part."""
    n, area = normals(v, f); z = v[f].mean(1)[:, 2]; low, high = np.percentile(v[:, 2], [.5, 99.5]); flat = (abs(n[:, 2]) > .93) & (z < low + (high - low) * .4)
    if not flat.any(): return low
    h, at = np.histogram(z[flat], np.arange(low, low + (high - low) * .4 + .2, .1), weights=area[flat]); k = int(h.argmax()); return float(at[k] + .05)


def joined(f, count):
    """Without the crumbs: only pieces with at least a fiftieth of all triangles."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    i = np.concatenate([f[:, 0], f[:, 1]]); j = np.concatenate([f[:, 1], f[:, 2]]); part = connected_components(coo_matrix((np.ones(len(i)), (i, j)), (count, count)), directed=False)[1][f[:, 0]]
    size = np.bincount(part); return size[part] >= len(f) / 50


def read_glb(path):
    """What TextureMesh wrote: triangles with their place in the picture. Several pictures are put side by side."""
    from PIL import Image
    data = path.read_bytes(); n = struct.unpack('<I', data[12:16])[0]; g = json.loads(data[20:20 + n]); blob = data[28 + n:]
    def of(i):
        a = g['accessors'][i]; v = g['bufferViews'][a['bufferView']]; t = {5126: '<f4', 5125: '<u4', 5123: '<u2'}[a['componentType']]; wide = {'VEC3': 3, 'VEC2': 2, 'SCALAR': 1}[a['type']]
        return np.frombuffer(blob, t, a['count'] * wide, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, wide)
    pictures = [Image.open(path.parent / i['uri']).convert('RGB') for i in g['images']]; W, H = max(p.width for p in pictures), max(p.height for p in pictures)
    whole = Image.new('RGB', (W * len(pictures), H)); [whole.paste(p, (W * k, 0)) for k, p in enumerate(pictures)]; corners = []
    for p in (p for m in g['meshes'] for p in m['primitives']):
        k = g['textures'][g['materials'][p['material']]['pbrMetallicRoughness']['baseColorTexture']['index']]['source']; i = of(p['indices']).ravel(); uv = of(p['attributes']['TEXCOORD_0'])[i].astype(float)
        corners.append(np.column_stack([of(p['attributes']['POSITION'])[i], (uv[:, 0] * pictures[k].width + W * k) / whole.width, uv[:, 1] * pictures[k].height / H]))
    return np.concatenate(corners), whole


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); add = ap.add_argument
    add('photos', type=Path); add('--id', required=True); add('--name', required=True); add('--el', default=''); add('--tr', default=''); add('--kind', default='Building'); add('--by', default='', help='who took the photos')
    add('--outline', help='way/NUMBER of the building at openstreetmap.org, or a file with [[lon, lat], ...]'); add('--margin', type=float, default=2.5, help='metres kept around the outline')
    add('--keep', type=float, default=15, help='without an outline: metres kept around the middle')
    add('--at', help='without GPS: LAT,LON of the middle of the building'); add('--height', type=float, help='its real height in metres: sets the size where there is no outline'); add('--looks', type=float, help='without GPS: the compass direction the first photo looks to')
    add('--triangles', type=int, default=12000); add('--picture', type=int, default=1024, help='pixels, the skin of the model'); add('--width', type=int, default=1000, help='pixels of a photo used for the surface: more is finer and slower')
    add('--work', type=Path); add('--out', type=Path, default=ROOT, help='the repository'); o = ap.parse_args()
    if not o.id.replace('-', '').isalnum() or o.id != o.id.lower(): stop('--id takes small letters, digits and hyphens.')
    files = sorted(p.name for p in o.photos.iterdir() if p.suffix.lower() in ('.jpg', '.jpeg', '.png')); work = (o.work or Path.home() / 'photos-3d' / o.id).resolve(); work.mkdir(parents=True, exist_ok=True)
    if len(files) < 8: stop(f'{o.photos} holds {len(files)} photos (jpg or png). A building needs 40 to 80, from all sides.')
    print(f'{len(files)} photos. The work is in {work}', flush=True)
    says = subprocess.run([program('colmap'), '-h'], capture_output=True, text=True).stdout; program('DensifyPointCloud')
    if not says.startswith('COLMAP') or int(says.split()[1].split('.')[0]) < 4: stop(f'COLMAP 4 or newer is needed, this is {says[:14]!r}. See tools/photos/README.md.')

    best = reconstruct(o.photos.resolve(), work, o.width); cams = cameras(best); print(f'  {len(cams)} of {len(files)} photos could be placed')
    if len(cams) < max(6, .6 * len(files)):
        stop('That is too few: the model would have holes. Walk around the building again and take a photo every few steps, each showing most of what the one before shows. '
             'Photos taken 15 degrees apart are often too far from each other; 5 to 8 degrees work.')
    facts = {n: told(o.photos / n) for n in cams}; up = upright(cams, {n: h for n, (_, h) in facts.items()})
    side = np.cross([0, 1, 0] if abs(up[1]) < .9 else [1, 0, 0], up); side /= np.linalg.norm(side); T = np.stack([side, np.cross(up, side), up])        # a level frame: two directions along the ground, and up
    V, F = surface(o.photos.resolve(), work, best, o.width); v = V @ T.T; names = sorted(cams); eye = np.array([T @ cams[n][0] for n in names]); p = eye[:, :2] @ [1, 1j]; look = np.array([T @ cams[n][3] for n in names])
    ring = outline(o.outline) if o.outline else None; known = [i for i, n in enumerate(names) if facts[n][0]]
    # the point that all photos look at
    d = look / np.linalg.norm(look, axis=1)[:, None]; M = np.eye(3) - d[:, :, None] * d[:, None]; focus = np.linalg.lstsq(M.sum(0), (M @ eye[..., None]).sum(0)[:, 0], rcond=None)[0]
    if ring: lon, lat = np.mean(ring[:-1] if ring[0] == ring[-1] else ring, 0)
    elif o.at: lat, lon = map(float, o.at.split(','))
    elif len(known) >= 4: lat, lon = np.mean([facts[names[i]][0] for i in known], 0)
    else: stop('Without GPS in the photos I need --at, --height and --looks, or --outline, --height and --looks.')
    east = METRE * math.cos(math.radians(lat)); ring = ring and [((x - lon) * east, (y - lat) * METRE) for x, y in ring]
    if len(known) >= 4 and not (o.at and o.looks is not None):
        a, b, agree = by_gps(p[known], np.array([complex((facts[names[i]][0][1] - lon) * east, (facts[names[i]][0][0] - lat) * METRE) for i in known])); how = f'GPS of {agree} photos'
    else:
        if o.height is None or o.looks is None: stop('Without GPS in the photos I need --height and --looks as well.')
        a = np.exp(1j * (math.radians(90 - o.looks) - np.angle(look[0, :2] @ [1, 1j]))); b = 0; how = 'your numbers'
        near = np.linalg.norm(v[:, :2] - focus[:2], axis=1) < np.median(abs(p - focus[:2] @ [1, 1j])) * .8; z0 = ground(v, F); a *= o.height / (np.percentile(v[near, 2], 99.7) - z0)
    world = lambda q, z0=0: np.column_stack([(w := a * (q[:, :2] @ [1, 1j]) + b).real, w.imag, (q[:, 2] - z0) * abs(a)])
    if how == 'your numbers': b = -(a * (focus[:2] @ [1, 1j]))
    if ring:                                                             # the walls onto the outline
        m = world(v); m[:, 2] -= ground(m, F); n, area = normals(m, F); c = m[F].mean(1); top = np.percentile(c[away(c[:, :2], *edges(ring)) < 3][:, 2], 99)
        wall = (abs(n[:, 2]) < .25) & (c[:, 2] > max(1.2, .12 * top)) & (away(c[:, :2], *edges(ring)) < 6); seed = np.random.default_rng(1)
        if wall.sum() < 50: stop('No walls were found near the outline. Is it the right building?')
        pick = seed.choice(np.flatnonzero(wall), 2500, p=area[wall] / area[wall].sum()); k, s, off = onto(ring, c[pick, :2]); heart = complex(*np.mean(ring, 0))
        print(f'  fitted to its outline: size x {abs(k):.3f}, turned by {math.degrees(np.angle(k)):+.1f} degrees, moved by {abs(k * heart + s - heart):.1f} m; the walls lie {off * 100:.0f} cm from it'); a, b = a * k, b * k + s
    elif o.height and how != 'your numbers':                             # the size from the height, around the middle
        m = world(v); m[:, 2] -= ground(m, F); mid = a * (focus[:2] @ [1, 1j]) + b; k = o.height / np.percentile(m[abs(m[:, :2] @ [1, 1j] - mid) < o.keep, 2], 99.7); a, b = a * k, mid + (b - mid) * k
    m = world(v); z0 = ground(m, F); m[:, 2] -= z0; c = m[F].mean(1)

    if ring:
        from shapely import contains_xy
        from shapely.geometry import Polygon
        shape = Polygon(ring).buffer(0); keep = contains_xy(shape.buffer(o.margin, join_style='mitre'), c[:, 0], c[:, 1]) & ~((c[:, 2] < .5) & ~contains_xy(shape.buffer(.4), c[:, 0], c[:, 1]))      # the street goes, the foot of the wall stays
    else: keep = abs(c[:, :2] @ [1, 1j] - (a * (focus[:2] @ [1, 1j]) + b)) < o.keep
    keep &= c[:, 2] > -.4; keep[keep] = joined(F[keep], len(V)); cut = F[keep]
    if len(cut) < 500: stop('Hardly anything is left after the cut. Check --outline or --keep.')
    used, cut = np.unique(cut, return_inverse=True); write_ply(work / 'cut.ply', V[used], cut.reshape(-1, 3))
    for f in work.glob('model*'): f.unlink()
    run(work, 'TextureMesh', work / 'scene_dense.mvs', '-m', work / 'cut.ply', '-o', work / 'model.glb', '-w', work, '--export-type', 'glb', '--decimate', min(1, o.triangles / len(cut)), '--close-holes', 60, '--empty-color', 0x9A8A6C,
        '--global-seam-leveling', 0, '--local-seam-leveling', 0)                                # OpenMVS 2.4 spoils the colours with these two on
    corners, skin = read_glb(work / 'model.glb'); q = world(corners[:, :3] @ T.T); q[:, 2] -= z0; rows = np.column_stack([q, corners[:, 3], 1 - corners[:, 4]])
    skin = np.asarray(skin.resize((o.picture, max(256, round(o.picture * skin.height / skin.width))), 1))

    # a foot in the ground: the map's ground is never quite level
    from shapely.geometry import MultiPoint, Polygon
    base = Polygon(ring).buffer(-.05) if ring else MultiPoint(q[q[:, 2] < 1.5][:, :2] if (q[:, 2] < 1.5).any() else q[:, :2]).convex_hull; base = max(getattr(base, 'geoms', [base]), key=lambda g: g.area); xy = list(base.exterior.coords)
    if base.exterior.is_ccw: xy.reverse()
    foot = [(*p, z, 0, 0) for (x0, y0), (x1, y1) in zip(xy, xy[1:]) for tri in ((((x1, y1), -4), ((x0, y0), -4), ((x0, y0), .3)), (((x1, y1), -4), ((x0, y0), .3), ((x1, y1), .3))) for p, z in tri]
    low = rows[(q[:, 2] > .3) & (q[:, 2] < 2.5)]; low = low if len(low) else rows; tone = skin[np.clip(((1 - low[:, 4]) * skin.shape[0]).astype(int), 0, skin.shape[0] - 1), np.clip((low[:, 3] * skin.shape[1]).astype(int), 0, skin.shape[1] - 1)].mean(0)
    sys.path.insert(0, str(ROOT / 'tools/landmarks')); from shapes import glb
    (o.out / '3d/models').mkdir(parents=True, exist_ok=True); high = float(np.percentile(q[:, 2], 99.8))
    size, count = glb(o.out / f'3d/models/{o.id}.glb', {'body': rows.tolist(), 'foot': foot}, skin, 82, {'foot': ('#%02x%02x%02x' % tuple(int(x) for x in tone), .95, 0, 0)})
    back = lambda x, y: [round(lon + x / east, 6), round(lat + y / METRE, 6)]
    entry = {'id': o.id, 'name': o.name, 'el': o.el or o.name, 'tr': o.tr or o.name, 'kind': o.kind, 'at': back(0, 0), 'high': round(high), 'known': f'Size and place from {how}' + (', fitted to its outline' if ring else ''), 'guessed': 'what no photo shows',
             'more': '', 'osm': 'https://www.openstreetmap.org/' + o.outline if o.outline and not Path(o.outline).is_file() else '', 'photos': len(cams), 'by': o.by, 'kb': round(size / 1024), 'hide': [[back(*p) for p in (ring or xy)]]}
    book = o.out / 'tools/photos/models.json'; book.parent.mkdir(parents=True, exist_ok=True); all_ = [e for e in (json.loads(book.read_text(encoding='utf-8')) if book.exists() else []) if e['id'] != o.id] + [entry]; book.write_text(json.dumps(all_, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    json.dump({'a': [a.real, a.imag], 'b': [complex(b).real, complex(b).imag], 'z0': z0, 'T': T.tolist(), 'at': [lon, lat]}, open(work / 'place.json', 'w'))
    print(f'  3d/models/{o.id}.glb: {count:,} triangles, {size / 1024:,.0f} KB, {high:.1f} m high. Size, place and direction from {how}')
    if o.out == ROOT: subprocess.run([sys.executable, ROOT / 'tools/landmarks/build.py', '--index'], check=True)
    print('Now look at it. A picture: node tests/cyprus-3d/look.js out.png 17.5/%.5f/%.5f/20/62' % (lat, lon))
    print('Or publish it, then open https://themurdoc.github.io/levantine-watch/cyprus3d#17.5/%.5f/%.5f/20/62' % (lat, lon))


if __name__ == '__main__':
    main()
