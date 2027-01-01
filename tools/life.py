#!/usr/bin/env python3
"""Makes 3d/life.json for the layer "Life on the island" of the 3D map (3d/life.js, task M14), from OpenStreetMap.

    python3 tools/life.py              # three requests to the Overpass API
    python3 tools/life.py folder       # keeps the three answers in that folder, and reads them from there the next time

Only Python itself is needed. The data is (c) OpenStreetMap contributors, under the ODbL 1.0: https://www.openstreetmap.org/copyright

What goes into the file, and what the rule for each is:

- pools: the outline of every `leisure=swimming_pool` that has one. A pool that is only a point is left out (the page would have to invent its shape),
  and so is one that is marked as indoors.
- trees: three numbers each, its place (two) and its kind. Every single tree (`natural=tree`, a point) that does not stand in a wood, a forest or an orchard: those are another layer's.
  Its kind: 3 a palm, because OpenStreetMap says so; 2 a conifer, because OpenStreetMap says so; 1 a palm by our own rule: any tree within 150 m of the
  sea in Larnaca, Limassol or Paphos that OpenStreetMap says nothing else about; 0 anything else.
- rows: the number of its beach, then a line. Lines along the sandy beaches (`natural=beach` with `surface=sand`) within 300 m of a hotel, 9, 15 and 21 m from the water's edge where the
  beach is that wide. The page puts umbrellas and sunbeds along them from May to October. OpenStreetMap has the beach and the hotel; the rows are ours.
  The sea is on the right of each line.
- boats: a berth for a boat at the piers (`man_made=pier`) of each marina and boat harbour: alongside a short pier, stern to a long one, eight in ten
  taken. Five numbers each: its place (two), where its bow points in degrees from north, 1 for a sailing boat or 0 for a motor boat, its length in decimetres. OpenStreetMap has the piers; every boat is ours, and none is a real one. A harbour without a mapped pier gets none.
- lakes: the salt lakes of Larnaca. The first is the large one, where the page lets flamingos stand.
- bare: ground where nothing of home life is drawn, and the file does not say which is which: military land, industry, quarries, landfills, airfields,
  power stations, cemeteries. The page puts no water heater on a roof there, or within 25 m of it. Military land is there to the last small piece, with its
  outline good to 10 m; the rest only from 10,000 square metres, and roughly.

Nothing military: no pool, tree, row or boat within 30 m of land that OpenStreetMap marks as military (80 m of such a point), and no name of anything.
Every number is a whole number of millionths of a degree (11 cm), east of 32 E and north of 34.4 N. Inside a list, each first point is counted from
the first point of the thing before it, and each further point from the point before it: that keeps the file small.
"""
import json
import math
import random
import sys
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "3d/life.json"
OVERPASS = "https://overpass-api.de/api/interpreter"
BOX = "(34.5,32.2,35.75,34.65)"
LARNACA = "(34.85,33.55,34.93,33.66)"                   # the salt lakes
QUERIES = [
    f"""[out:json][timeout:180];(nwr[leisure=swimming_pool]{BOX};node[natural=tree]{BOX};nwr[natural=beach]{BOX};nwr[leisure=marina]{BOX};nwr[harbour=yes]{BOX};
nwr[landuse=harbour]{BOX};nwr[tourism=hotel]{BOX};nwr[man_made=pier]{BOX};nwr[man_made=breakwater]{BOX};nwr[landuse=military]{BOX};nwr[military]{BOX};
way[natural=coastline]{BOX};nwr[natural=water][salt=yes]{LARNACA};);out geom;""",
    f"""[out:json][timeout:240];(way[natural=wood]{BOX};relation[natural=wood]{BOX};way[landuse=forest]{BOX};relation[landuse=forest]{BOX};
way[landuse=orchard]{BOX};relation[landuse=orchard]{BOX};);out geom;""",
    f"""[out:json][timeout:180];(way[landuse~"^(industrial|quarry|landfill|cemetery)$"]{BOX};relation[landuse~"^(industrial|quarry|landfill|cemetery)$"]{BOX};
way[aeroway=aerodrome]{BOX};relation[aeroway=aerodrome]{BOX};way[power~"^(plant|substation)$"]{BOX};relation[power~"^(plant|substation)$"]{BOX};
way[amenity=grave_yard]{BOX};way[man_made=wastewater_plant]{BOX};);out geom;""",
]
ORIGIN, UNIT = (32.0, 34.4), 1e-6
KY = 111320.0
KX = KY * math.cos(math.radians(35.0))                  # one degree of longitude in metres, in the middle of the island; good to 1 % everywhere on it
SEA_TOWNS = [(33.60, 34.88, 33.66, 34.96), (32.98, 34.64, 33.13, 34.72), (32.38, 34.73, 32.45, 34.80)]      # Larnaca, Limassol, Paphos: west, south, east, north
SEA_ROAD = 150.0                                        # a tree this near the sea in those towns is drawn as a palm
HOTEL, ROWS, ROW_FIRST, ROW_STEP = 300.0, 3, 9.0, 6.0   # umbrellas: how near a hotel, how many rows, the first one's distance from the water, and from row to row
MILITARY, MILITARY_POINT = 30.0, 80.0
HARBOUR = 450.0                                         # a pier this near the point of a marina belongs to it
FINGER = 18.0                                           # a pier shorter than this is a finger: boats lie alongside
BARE_ROUGH, BARE_LEAST, BARE_EDGE = 40.0, 10000.0, 25.0 # the bare ground that is not military: how rough its outline may be in metres, and its smallest piece in square metres. BARE_EDGE: the page adds so many metres all round
BERTH, TAKEN = 5.2, .8                                  # metres from boat to boat along a long pier, and the share of berths that have a boat
CONIFERS = ("cupressus", "pinus", "cedrus", "juniperus")
PALMS = ("arecaceae", "phoenix", "washingtonia", "palm")


def ask(n: int) -> dict:
    r = urllib.request.Request(OVERPASS, data=urllib.parse.urlencode({"data": QUERIES[n]}).encode(), headers={"User-Agent": "levantine-watch tools/life.py (github.com/TheMurdoc/levantine-watch)"})
    with urllib.request.urlopen(r, timeout=400) as f:
        return json.load(f)


def checked(reply):
    # Overpass can return HTTP 200 with a partial result and a timeout remark.
    if reply.get("remark") or not reply.get("elements"):
        raise ValueError("Incomplete Overpass answer; keeping the previous life file")
    return reply


def answers() -> list:
    folder = Path(sys.argv[1]) if len(sys.argv) > 1 else None
    out = []
    for n in range(len(QUERIES)):
        file = folder / f"life-{n + 1}.json" if folder else None
        if file and file.exists():
            out.append(checked(json.loads(file.read_text(encoding="utf-8"))))
            continue
        out.append(checked(ask(n)))
        if file:
            folder.mkdir(parents=True, exist_ok=True)
            file.write_text(json.dumps(out[-1]), encoding="utf-8")
    return out


# ---------- shapes, in metres: x to the east, y to the north ----------
def m(lon, lat):
    return (lon * KX, lat * KY)


def line(e):
    return [m(g["lon"], g["lat"]) for g in e.get("geometry") or [] if g]


def join(lines):
    """Joins pieces into closed rings. What does not close is left out."""
    lines, out = [list(x) for x in lines if len(x) > 1], []
    while lines:
        ring = lines.pop(0)
        while ring[0] != ring[-1]:
            for i, x in enumerate(lines):
                if x[0] == ring[-1]:
                    ring += x[1:]
                elif x[-1] == ring[-1]:
                    ring += x[-2::-1]
                else:
                    continue
                lines.pop(i)
                break
            else:
                break
        if ring[0] == ring[-1] and len(ring) > 3:
            out.append(ring)
    return out


def rings(e):
    """The rings of a closed way or of a relation: the outer ones and the holes together. A point is inside if it is inside an odd number of them."""
    if e["type"] == "way":
        r = line(e)
        return [r] if len(r) > 3 and r[0] == r[-1] else []
    if e["type"] == "relation":
        return join(line(x) for x in e.get("members", []) if x["type"] == "way" and x.get("geometry"))
    return []


def in_ring(p, ring):
    hit = False
    for i in range(len(ring) - 1):
        (x1, y1), (x2, y2) = ring[i], ring[i + 1]
        if (y1 > p[1]) != (y2 > p[1]) and p[0] < (x2 - x1) * (p[1] - y1) / (y2 - y1) + x1:
            hit = not hit
    return hit


def inside(p, area):
    return sum(in_ring(p, r) for r in area) % 2 == 1


def to_segment(p, a, b):
    dx, dy = b[0] - a[0], b[1] - a[1]
    l2 = dx * dx + dy * dy
    t = 0 if not l2 else max(0, min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2))
    return math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy)


def box(points):
    xs, ys = [p[0] for p in points], [p[1] for p in points]
    return (min(xs), min(ys), max(xs), max(ys))


def simplify(pts, tolerance):
    if len(pts) < 3:
        return list(pts)
    keep = [False] * len(pts)
    keep[0] = keep[-1] = True
    todo = [(0, len(pts) - 1)]
    while todo:
        a, b = todo.pop()
        far, at = 0, None
        for i in range(a + 1, b):
            d = to_segment(pts[i], pts[a], pts[b])
            if d > far:
                far, at = d, i
        if at is not None and far > tolerance:
            keep[at] = True
            todo += [(a, at), (at, b)]
    return [p for p, k in zip(pts, keep) if k]


def simplify_ring(ring, tolerance):
    """A closed ring, cut at the point farthest from its first one, so that both halves keep their shape."""
    far = max(range(len(ring)), key=lambda i: math.hypot(ring[i][0] - ring[0][0], ring[i][1] - ring[0][1]))
    if far in (0, len(ring) - 1):
        return list(ring)
    return simplify(ring[:far + 1], tolerance)[:-1] + simplify(ring[far:], tolerance)


def length(pts):
    return sum(math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]) for i in range(len(pts) - 1))


def every(pts, step, first=0.0):
    """Points along a line, `step` metres apart: (x, y, direction x, direction y, metres along)."""
    out, s, want = [], 0.0, first
    for i in range(len(pts) - 1):
        (ax, ay), (bx, by) = pts[i], pts[i + 1]
        d = math.hypot(bx - ax, by - ay)
        while d > 0 and want <= s + d:
            t = (want - s) / d
            out.append((ax + (bx - ax) * t, ay + (by - ay) * t, (bx - ax) / d, (by - ay) / d, want))
            want += step
        s += d
    return out


class Grid:
    """Things in squares of `cell` metres, found by the place they are at."""
    def __init__(self, cell):
        self.cell, self.cells = cell, {}

    def add(self, thing, b):
        for i in range(int(b[0] // self.cell), int(b[2] // self.cell) + 1):
            for j in range(int(b[1] // self.cell), int(b[3] // self.cell) + 1):
                self.cells.setdefault((i, j), []).append(thing)

    def near(self, p, r=0.0):
        seen, out = set(), []
        for i in range(int((p[0] - r) // self.cell), int((p[0] + r) // self.cell) + 1):
            for j in range(int((p[1] - r) // self.cell), int((p[1] + r) // self.cell) + 1):
                for t in self.cells.get((i, j), ()):
                    if id(t) not in seen:
                        seen.add(id(t))
                        out.append(t)
        return out


class Areas:
    """Many areas: is a point in one of them, or within `r` metres of its edge?"""
    def __init__(self, areas, cell=500.0):
        self.grid = Grid(cell)
        for a in areas:
            if a:
                self.grid.add(a, box([p for r in a for p in r]))

    def holds(self, p, r=0.0):
        for a in self.grid.near(p, r):
            if inside(p, a):
                return True
            if r and any(to_segment(p, ring[i], ring[i + 1]) < r for ring in a for i in range(len(ring) - 1)):
                return True
        return False


class Land:
    """The land inside the coast: is a point on it? The lines of the coast lie in bands from west to east, so that a point is held against a few of them only."""
    def __init__(self, rings, band=200.0):
        self.band, self.bands = band, {}
        for ring in rings:
            for i in range(len(ring) - 1):
                a, b = ring[i], ring[i + 1]
                for j in range(int(min(a[1], b[1]) // band), int(max(a[1], b[1]) // band) + 1):
                    self.bands.setdefault(j, []).append((a, b))

    def holds(self, p):
        hit = False
        for (x1, y1), (x2, y2) in self.bands.get(int(p[1] // self.band), ()):
            if (y1 > p[1]) != (y2 > p[1]) and p[0] < (x2 - x1) * (p[1] - y1) / (y2 - y1) + x1:
                hit = not hit
        return hit


class Lines:
    """Many lines: how far is a point from the nearest one, up to `r` metres?"""
    def __init__(self, lines, cell=200.0):
        self.grid = Grid(cell)
        for n, l in enumerate(lines):
            for i in range(len(l) - 1):
                self.grid.add((l[i], l[i + 1], n), box(l[i:i + 2]))

    def away(self, p, r, but=None):
        return min((to_segment(p, a, b) for a, b, n in self.grid.near(p, r) if n != but), default=math.inf)


def build(first: dict, woods: dict, plain: dict) -> dict:
    """The file, from the three answers of the Overpass API. tests/cyprus-3d/life-test.py calls this with a made-up island."""
    for reply in (first, woods, plain):
        checked(reply)
    E = first["elements"]
    tag = lambda e, k: (e.get("tags") or {}).get(k)
    is_military = lambda e: tag(e, "landuse") == "military" or "military" in (e.get("tags") or {})
    military = Areas([rings(e) for e in E if is_military(e)])
    posts = Grid(200.0)
    for e in E:
        if is_military(e) and e["type"] == "node":
            p = m(e["lon"], e["lat"])
            posts.add(p, (*p, *p))
    quiet = lambda p: military.holds(p, MILITARY) or any(math.hypot(p[0] - q[0], p[1] - q[1]) < MILITARY_POINT for q in posts.near(p, MILITARY_POINT))      # nothing is drawn here
    coast_lines = [line(e) for e in E if tag(e, "natural") == "coastline"]
    coast = Lines(coast_lines)
    land = Land(join(coast_lines))
    left = {}

    # ---------- pools ----------
    pools = []
    for e in E:
        if tag(e, "leisure") != "swimming_pool":
            continue
        if e["type"] == "node":
            left["pools that are only a point"] = left.get("pools that are only a point", 0) + 1
            continue
        if tag(e, "indoor") == "yes" or tag(e, "location") in ("indoor", "underground"):
            left["pools indoors"] = left.get("pools indoors", 0) + 1
            continue
        for r in rings(e)[:1] if e["type"] == "way" else rings(e):
            # Cover the whole pool, even when a boundary runs between its corners.
            w, s, east, north = box(r)
            centre = ((w + east) / 2, (s + north) / 2)
            radius = math.hypot(east - w, north - s) / 2
            if military.holds(centre, MILITARY + radius) or any(math.dist(centre, q) < MILITARY_POINT + radius for q in posts.near(centre, MILITARY_POINT + radius)):
                left["pools on military land"] = left.get("pools on military land", 0) + 1
                continue
            r = simplify_ring(r, .6)
            if len(r) > 3:
                pools.append(r[:-1])

    # ---------- trees ----------
    groves = Areas([rings(e) for e in woods["elements"]])
    trees = []
    for e in E:
        if tag(e, "natural") != "tree" or e["type"] != "node":
            continue
        p = m(e["lon"], e["lat"])
        if quiet(p):
            left["trees on military land"] = left.get("trees on military land", 0) + 1
            continue
        if groves.holds(p):
            left["trees in a wood, a forest or an orchard"] = left.get("trees in a wood, a forest or an orchard", 0) + 1
            continue
        said = " ".join(str(tag(e, k) or "") for k in ("leaf_type", "genus", "species", "taxon", "genus:en", "species:en")).lower()
        if any(w in said for w in PALMS):
            kind = 3
        elif tag(e, "leaf_type") == "needleleaved" or any(w in said for w in CONIFERS):
            kind = 2
        elif not said.strip() and any(w <= e["lon"] <= ea and s <= e["lat"] <= n for w, s, ea, n in SEA_TOWNS) and coast.away(p, SEA_ROAD) < SEA_ROAD:
            kind = 1
        else:
            kind = 0
        trees.append((p, kind))

    # ---------- rows of umbrellas ----------
    hotels = Grid(HOTEL)
    for e in E:
        if tag(e, "tourism") == "hotel":
            for p in [m(e["lon"], e["lat"])] if e["type"] == "node" else [q for x in ([e] if e["type"] == "way" else e.get("members", [])) for q in line(x)]:
                hotels.add(p, (*p, *p))
    by_hotel = lambda p: any(math.hypot(p[0] - q[0], p[1] - q[1]) < HOTEL for q in hotels.near(p, HOTEL))
    rows, sandy, with_rows = [], 0, 0
    for e in E:
        if tag(e, "natural") != "beach" or e["type"] == "node" or tag(e, "surface") != "sand":
            continue
        sandy += 1
        area, had = rings(e), False
        for ring in area:
            pts = [(x, y) for x, y, *_ in every(ring, 4.0)]
            sea = [coast.away(p, 12.0) < 12.0 for p in pts]
            if sum(sea) < 6 or all(sea):
                continue
            start = next(i for i in range(len(pts)) if not sea[i])                 # begin on the land side, so that no run of sea is cut in two
            order, run, runs, gap = [(start + i) % len(pts) for i in range(len(pts))], [], [], 0
            for i in order:                                                         # the stretches of the outline that lie at the water
                if sea[i]:
                    run.append(pts[i])
                    gap = 0
                elif run:
                    gap += 1
                    if gap > 3:
                        runs.append(run)
                        run = []
            if run:
                runs.append(run)
            for edge in runs:
                if length(edge) < 25:
                    continue
                n = len(edge)
                ways = []
                for i in range(n):
                    a, b = edge[max(0, i - 3)], edge[min(n - 1, i + 3)]
                    d = math.hypot(b[0] - a[0], b[1] - a[1]) or 1
                    ways.append(((b[0] - a[0]) / d, (b[1] - a[1]) / d))
                inland = sum(inside((edge[i][0] - ways[i][1] * 6, edge[i][1] + ways[i][0] * 6), area) for i in range(n)) * 2 > n      # is the beach on the left of the way we walk?
                if not inland:
                    edge.reverse()
                    ways = [(-x, -y) for x, y in reversed(ways)]
                for k in range(ROWS):
                    off, row = ROW_FIRST + ROW_STEP * k, []
                    for i in range(n + 1):
                        p = (edge[i][0] - ways[i][1] * off, edge[i][1] + ways[i][0] * off) if i < n else None
                        good = p and inside(p, area) and min(to_segment(p, r[j], r[j + 1]) for r in area for j in range(len(r) - 1)) > 2.5 and by_hotel(p) and not quiet(p)
                        if good:
                            row.append(p)
                        else:
                            if length(row) >= 12:
                                rows.append((with_rows, simplify(row, .8)))
                                had = True
                            row = []
        with_rows += had                                                            # the rows of one beach carry its number, and share a colour

    # ---------- boats at the piers ----------
    harbours = [e for e in E if tag(e, "leisure") == "marina" or tag(e, "harbour") == "yes" or tag(e, "landuse") == "harbour"]
    points = [m(e["lon"], e["lat"]) for e in harbours if e["type"] == "node"]
    boxes = [box([p for r in rings(e) for p in r]) for e in harbours if e["type"] != "node" and rings(e)]
    belongs = lambda l: any(math.hypot(p[0] - q[0], p[1] - q[1]) < HARBOUR for p in l for q in points) or any(b[0] - 100 < p[0] < b[2] + 100 and b[1] - 100 < p[1] < b[3] + 100 for p in l for b in boxes)
    piers, solid, walls = [], [], []
    for e in E:
        if tag(e, "man_made") not in ("pier", "breakwater"):
            continue
        for l in [line(e)] if e["type"] == "way" else [line(x) for x in e.get("members", []) if x["type"] == "way"]:
            if len(l) < 2:
                continue
            closed = l[0] == l[-1] and len(l) > 3
            if closed:
                solid.append([l])
            if tag(e, "man_made") == "breakwater":
                walls.append(l)
            elif belongs(l) and not quiet(l[0]):
                piers.append((e["id"], l, closed))
    pier_lines, wall_lines, solids = Lines([l for _, l, _ in piers], 50.0), Lines(walls, 50.0), Areas(solid, 200.0)
    placed, boats = Grid(30.0), []

    def berth(n, x, y, hx, hy, long, kind):
        """A boat with its middle at x, y and its bow towards hx, hy, if it lies in water, clear of every other pier and of every boat before it."""
        hull = [(x + hx * long * t, y + hy * long * t) for t in (-.5, -.25, 0, .25, .5)]
        for p in hull:
            if land.holds(p) or solids.holds(p, 1.0) or pier_lines.away(p, 2.2, but=n) < 2.2 or wall_lines.away(p, 3.0) < 3.0 or quiet(p):
                return False
        for other in placed.near((x, y), 20.0):
            if min(math.hypot(p[0] - q[0], p[1] - q[1]) for p in hull for q in other) < 3.3:
                return False
        placed.add(hull, box(hull))
        boats.append(((x, y), round(math.degrees(math.atan2(hx, hy))) % 360, kind, round(long * 10)))
        return True

    for fingers in (True, False):                       # the short piers first: their boats lie alongside, and the long piers' boats keep clear of them
        for n, (pid, l, closed) in enumerate(piers):
            long = length(l)
            if long < 6 or (not closed and long < FINGER) != fingers:
                continue
            rnd = random.Random(pid)
            if fingers:
                ends = sorted((l[0], l[-1]), key=lambda p: pier_lines.away(p, 6.0, but=n))      # the end at the longer pier comes first: the bow looks away from it
                hx, hy = ends[1][0] - ends[0][0], ends[1][1] - ends[0][1]
                d = math.hypot(hx, hy) or 1
                hx, hy = hx / d, hy / d
                for side in (1, -1):
                    if rnd.random() < TAKEN:
                        kind = 1 if rnd.random() < .45 else 0
                        size = min(long * 1.5, rnd.uniform(10, 13.5) if kind else rnd.uniform(7.5, 11))
                        berth(n, ends[0][0] + hx * (2.6 + size / 2) + side * hy * 2.6, ends[0][1] + hy * (2.6 + size / 2) - side * hx * 2.6, hx, hy, size, kind)
            else:
                for x, y, tx, ty, s in every(l, BERTH, 4.0):
                    if s > long - 3:
                        break
                    for side in (1, -1):
                        if rnd.random() < TAKEN:
                            kind = 1 if rnd.random() < .45 else 0
                            size = rnd.uniform(10, 13.5) if kind else rnd.uniform(7.5, 11)
                            nx, ny = -ty * side, tx * side
                            berth(n, x + nx * (1.6 + size / 2), y + ny * (1.6 + size / 2), nx, ny, size, kind)
    with_boats = sum(any(math.hypot(b[0][0] - q[0], b[0][1] - q[1]) < HARBOUR for b in boats) for q in points) \
        + sum(any(x[0] - 100 < b[0][0] < x[2] + 100 and x[1] - 100 < b[0][1] < x[3] + 100 for b in boats) for x in boxes)

    # ---------- the salt lakes, and the ground where nothing of home life is drawn ----------
    lakes = sorted((r for e in E if tag(e, "natural") == "water" and tag(e, "salt") == "yes" and tag(e, "water") == "lake" for r in rings(e)), key=lambda r: -length(r))
    lakes = [simplify_ring(r, 4.0)[:-1] for r in lakes]
    ground = lambda r: abs(sum(r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1] for i in range(len(r) - 1))) / 2      # square metres
    square = lambda p, half: [(p[0] - half, p[1] - half), (p[0] + half, p[1] - half), (p[0] + half, p[1] + half), (p[0] - half, p[1] + half)]
    bare = [simplify_ring(r, 10.0 if ground(r) > 4000 else 2.0)[:-1] for e in E if is_military(e) for r in rings(e)]       # every one of them, also the smallest
    bare += [square(m(e["lon"], e["lat"]), MILITARY_POINT - BARE_EDGE) for e in E if is_military(e) and e["type"] == "node"]
    bare += [simplify_ring(r, BARE_ROUGH)[:-1] for e in plain["elements"] for r in rings(e) if ground(r) >= BARE_LEAST]
    bare = [r for r in bare if len(r) > 2]

    # ---------- the file ----------
    whole = lambda p: (round((p[0] / KX - ORIGIN[0]) / UNIT), round((p[1] / KY - ORIGIN[1]) / UNIT))
    # Different OSM objects can yield identical geometry at the file's precision.
    pools = list({tuple(map(whole, ring)): ring for ring in pools}.values())
    trees = list({(whole(p), kind): (p, kind) for p, kind in trees}.values())
    order = lambda p: (int(p[1] // 2000), p[0])        # in bands from south to north, from west to east in each: neighbours in the file are neighbours on the ground

    def packed(shapes, lead=lambda s: [], sort=True):
        out, last = [], (0, 0)
        for s in sorted(shapes, key=lambda s: order(points_of(s)[0])) if sort else shapes:
            pts = [whole(p) for p in points_of(s)]
            row = [*lead(s), pts[0][0] - last[0], pts[0][1] - last[1]]
            for a, b in zip(pts, pts[1:]):
                row += [b[0] - a[0], b[1] - a[1]]
            out.append(row)
            last = pts[0]
        return out
    points_of = lambda s: s[1] if isinstance(s, tuple) else s
    flat, last = [], (0, 0)
    for p, kind in sorted(trees, key=lambda t: order(t[0])):
        w = whole(p)
        flat += [w[0] - last[0], w[1] - last[1], kind]
        last = w
    fleet, last = [], (0, 0)
    for p, way, kind, long in sorted(boats, key=lambda b: order(b[0])):
        w = whole(p)
        fleet += [w[0] - last[0], w[1] - last[1], way, kind, long]
        last = w
    counts = {"pools": len(pools), "trees": len(trees), "palms": sum(k in (1, 3) for _, k in trees), "palms that OpenStreetMap names": sum(k == 3 for _, k in trees), "conifers": sum(k == 2 for _, k in trees),
              "sandy beaches": sandy, "beaches with rows": with_rows, "rows": len(rows), "metres of rows": round(sum(length(r) for _, r in rows)),
              "harbours": len(harbours), "harbours with boats": with_boats, "piers": len(piers), "boats": len(boats), "sailing boats": sum(b[2] for b in boats), "lakes": len(lakes), "bare": len(bare), "left out": left}
    data = {"credit": "© OpenStreetMap contributors, ODbL 1.0", "made": "tools/life.py", "osm": first.get("osm3s", {}).get("timestamp_osm_base", ""), "origin": list(ORIGIN), "unit": UNIT, "counts": counts,
            "pools": packed(pools), "trees": flat, "rows": packed(rows, lambda s: [s[0]]), "boats": fleet, "lakes": packed(lakes, sort=False), "bare": packed(bare)}
    return data


def main() -> int:
    data = build(*answers())
    text = "{\n" + ",\n".join(f"{json.dumps(k)}:{json.dumps(v, ensure_ascii=False, separators=(',', ':'))}" for k, v in data.items()) + "\n}\n"
    OUT.write_text(text, encoding="utf-8")
    for k, v in data["counts"].items():
        print(f"{k}: {v}")
    print(f"{OUT.relative_to(ROOT)}: {len(text.encode()) // 1024} kB, OpenStreetMap as of {data['osm'] or '?'}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
