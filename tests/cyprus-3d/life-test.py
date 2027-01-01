"""tools/life.py on a made-up island: what goes into 3d/life.json, what is left out, and that nothing is drawn on military land. No request is made.
Then the file in the repository: it has the shape the page expects, and no name or tag of anything."""
import json
import math
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools"))
import life  # noqa: E402

E, N = 1 / (111320 * math.cos(math.radians(35))), 1 / 111320     # one metre in degrees
W, S, EAST, NORTH = 33.00, 34.65, 33.10, 34.74                     # the island: a box, inside the town box of Limassol up to 34.72 N
ids = iter(range(1, 10_000))


def node(lon, lat, **tags):
    return {"type": "node", "id": next(ids), "lon": lon, "lat": lat, "tags": tags}


def way(points, **tags):
    return {"type": "way", "id": next(ids), "geometry": [{"lon": x, "lat": y} for x, y in points], "tags": tags}


def box(lon, lat, wide, high):                                     # a ring: its south-west corner, and its sides in metres
    return [(lon, lat), (lon + wide * E, lat), (lon + wide * E, lat + high * N), (lon, lat + high * N), (lon, lat)]


def beach(lat, **tags):                                            # 45 m of sand along 600 m of the east coast
    return way([(EAST - 45 * E, lat), (EAST, lat), (EAST, lat + 600 * N), (EAST - 45 * E, lat + 600 * N), (EAST - 45 * E, lat)], natural="beach", **tags)


camp = box(33.02, 34.66, 400, 400)                                 # military land, in the south-west
range_at_sea = box(EAST - 100 * E, 34.655, 400, 800)               # and a piece of the east coast with the sea in front of it
first = {"osm3s": {"timestamp_osm_base": "2027-01-01T00:00:00Z"}, "elements": [
    way([(W, S), (EAST, S), (EAST, NORTH), (W, NORTH), (W, S)][::-1], natural="coastline"),
    way(camp, landuse="military", name="Camp Example"), way(range_at_sea, landuse="military", military="danger_area", name="Range Example"), node(33.06, 34.73, military="checkpoint", name="Post Example"),
    # pools: one that stays, a point, one indoors, one in the camp
    way(box(33.05, 34.70, 5, 10), leisure="swimming_pool", name="Pool Example"), node(33.051, 34.70, leisure="swimming_pool"), way(box(33.052, 34.70, 5, 10), leisure="swimming_pool", indoor="yes"),
    way(box(33.021, 34.661, 5, 10), leisure="swimming_pool"),
    # trees: plain, a palm, a conifer, one in a wood, one in the camp, one 40 m from the post, one by the sea in the town, one by the sea north of the town
    node(33.05, 34.705, natural="tree"), node(33.0502, 34.705, natural="tree", leaf_type="palm"), node(33.0504, 34.705, natural="tree", leaf_type="needleleaved"), node(33.0801, 34.7001, natural="tree"),
    node(33.0205, 34.6605, natural="tree"), node(33.06 + 40 * E, 34.73, natural="tree"), node(EAST - 100 * E, 34.715, natural="tree"), node(EAST - 100 * E, 34.735, natural="tree"), node(EAST - 100 * E, 34.7151, natural="tree", leaf_type="broadleaved"),
    # beaches: sand with a hotel; pebbles with a hotel; sand without a hotel; sand with a hotel on the range
    beach(34.70, surface="sand", name="Beach Example"), node(EAST - 120 * E, 34.7027, tourism="hotel", name="Hotel Example"),
    beach(34.71, surface="pebblestone"), node(EAST - 120 * E, 34.7127, tourism="hotel"),
    beach(34.725, surface="sand"),
    beach(34.6555, surface="sand"), node(EAST - 120 * E, 34.657, tourism="hotel"),
    # harbours: a long pier and a finger at a marina; a pier on the range; a pier without a harbour
    node(EAST, 34.69, leisure="marina", name="Marina Example"), way([(EAST, 34.69), (EAST + 80 * E, 34.69)], man_made="pier"), way([(EAST + 40 * E, 34.69), (EAST + 40 * E, 34.69 + 12 * N)], man_made="pier"),
    node(EAST, 34.657, leisure="marina"), way([(EAST, 34.657), (EAST + 80 * E, 34.657)], man_made="pier"),
    way([(EAST, 34.735), (EAST + 80 * E, 34.735)], man_made="pier"),
    way(box(33.04, 34.72, 300, 300), natural="water", salt="yes", water="lake", name="Lake Example"),
]}
woods = {"elements": [way(box(33.08, 34.70, 50, 50), natural="wood")]}
plain = {"elements": [way(box(33.03, 34.71, 200, 200), landuse="industrial", name="Works Example"), way(box(33.07, 34.71, 30, 30), landuse="industrial")]}

data = life.build(first, woods, plain)
# A long pool starts in the clear but crosses the boundary. Its name must not matter.
crossing = way(box(33.02 - 40 * E, 34.661, 50, 10), leisure="swimming_pool", name="Πισίνα <b>Havuz</b>")
assert life.build({"elements": first["elements"] + [crossing]}, woods, plain)["pools"] == data["pools"], "pool crosses excluded land"
for incomplete in ({"elements": []}, {**first, "remark": "runtime error: Query timed out"}):
    try:
        life.build(incomplete, woods, plain)
    except ValueError:
        continue
    raise AssertionError("partial Overpass reply accepted")
text = json.dumps(data, ensure_ascii=False)
c, lon0, lat0, u = data["counts"], *data["origin"], data["unit"]


def shapes(rows, lead=0):
    out, fx, fy = [], 0, 0
    for a in rows:
        x = fx = fx + a[lead]
        y = fy = fy + a[lead + 1]
        pts = [(lon0 + x * u, lat0 + y * u)]
        for i in range(lead + 2, len(a), 2):
            x, y = x + a[i], y + a[i + 1]
            pts.append((lon0 + x * u, lat0 + y * u))
        out.append(pts)
    return out


def run(flat, n):
    out, x, y = [], 0, 0
    for i in range(0, len(flat), n):
        x, y = x + flat[i], y + flat[i + 1]
        out.append((lon0 + x * u, lat0 + y * u, *flat[i + 2:i + n]))
    return out


inside = lambda p, ring: life.in_ring(life.m(*p[:2]), [life.m(*q) for q in ring])
near = lambda a, b, metres: math.hypot((a[0] - b[0]) / E, (a[1] - b[1]) / N) < metres

pools = shapes(data["pools"])
assert len(pools) == 1 and c["pools"] == 1 and near(pools[0][0], (33.05, 34.70), 12), "one pool, at its place"
assert c["left out"] == {"pools that are only a point": 1, "pools indoors": 1, "pools on military land": 1, "trees in a wood, a forest or an orchard": 1, "trees on military land": 2}, c["left out"]

trees = run(data["trees"], 3)
kinds = sorted(t[2] for t in trees)
assert kinds == [0, 0, 0, 1, 2, 3], f"a palm and a conifer that OpenStreetMap names, one palm by the sea in the town, and nothing else: {kinds}"
guessed = [t for t in trees if t[2] == 1]
assert near(guessed[0], (EAST - 100 * E, 34.715), 2), "the palm by our own rule is the tree by the sea in the town that OpenStreetMap says nothing about"

rows = shapes(data["rows"], 1)
assert c["sandy beaches"] == 3 and c["beaches with rows"] == 1 and len(rows) == 3, f"three rows on the one sandy beach with a hotel: {c}"
for r in rows:
    assert all(EAST - 24 * E < x < EAST - 7 * E and 34.70 <= y <= 34.70 + 600 * N for x, y in r), "a row lies on its beach, 9 to 21 m from the water"
    assert all(near(p, (EAST - 120 * E, 34.7027), 300 + 1) for p in r), "and within 300 m of the hotel"
    assert r[-1][1] > r[0][1], "the sea is on the right of the line: here it runs north"
assert sorted(round((EAST - r[0][0]) / E) for r in rows) == [9, 15, 21]

boats = run(data["boats"], 5)
assert len(boats) >= 12 and c["harbours"] == 2 and c["harbours with boats"] == 1, f"boats at the piers of the one harbour that may have them: {len(boats)}, {c}"
for b in boats:
    assert b[0] > EAST + 2 * E and near(b, (EAST + 40 * E, 34.69), 80), "every boat lies in the water, at the marina's piers"
    assert b[3] in (0, 1) and 75 <= b[4] <= 135 and 0 <= b[2] < 360
assert not any(inside(b, range_at_sea) for b in boats), "no boat on the range"
assert {b[2] for b in boats} >= {0, 180}, "stern to the long pier, on both sides of it"
for i, a in enumerate(boats):
    assert all(not near(a, b, 3.3) for b in boats[i + 1:]), "no two boats in the same place"

lakes, bare = shapes(data["lakes"]), shapes(data["bare"])
assert len(lakes) == 1 and len(lakes[0]) == 4
assert len(bare) == 4, f"the camp, the range, the post and the works; not the small yard: {len(bare)}"
for what, ring in [("a pool", p) for p in pools] + [("a tree", [t]) for t in trees] + [("a row", r) for r in rows] + [("a boat", [b]) for b in boats]:
    for p in ring:
        assert not inside(p, camp) and not inside(p, range_at_sea) and not near(p, (33.06, 34.73), 80), f"{what} on military land"
assert "Example" not in text, "no name of anything"
assert all(isinstance(v, int) for k in ("pools", "rows", "lakes", "bare") for a in data[k] for v in a) and all(isinstance(v, int) for k in ("trees", "boats") for v in data[k]), "only numbers: no word for what anything is"
assert life.build(first, woods, plain) == data, "the same answers make the same file"

# ---------- the file in the repository ----------
real = json.loads((ROOT / "3d/life.json").read_text(encoding="utf-8"))
assert set(real) == {"credit", "made", "osm", "origin", "unit", "counts", "pools", "trees", "rows", "boats", "lakes", "bare"}, sorted(real)
assert "OpenStreetMap" in real["credit"] and "ODbL" in real["credit"]
whole = lambda x: all(isinstance(v, int) for v in x)
assert all(whole(a) and len(a) >= 6 and len(a) % 2 == 0 for k in ("pools", "lakes", "bare") for a in real[k]) and all(whole(a) and len(a) >= 5 and len(a) % 2 == 1 for a in real["rows"])
assert whole(real["trees"]) and len(real["trees"]) % 3 == 0 and whole(real["boats"]) and len(real["boats"]) % 5 == 0
n = real["counts"]
for file in (real, life.build({"elements": first["elements"] + first["elements"][4:5] + [node(33.05, 34.705, natural="tree", name="Δέντρο <b>Ağaç</b>")]}, woods, plain)):
    outlines = list(map(tuple, shapes(file["pools"])))
    points = run(file["trees"], 3)
    assert (len(outlines), len(points)) == (len(set(outlines)), len(set(points))), "duplicate pools or trees"
assert (len(real["pools"]), len(real["trees"]) // 3, len(real["rows"]), len(real["boats"]) // 5, len(real["lakes"]), len(real["bare"])) == (n["pools"], n["trees"], n["rows"], n["boats"], n["lakes"], n["bare"])
assert n["pools"] > 3000 and n["trees"] > 3000 and n["rows"] > 100 and n["boats"] > 500 and n["lakes"] >= 1
assert (ROOT / "3d/life.json").stat().st_size < 450_000, "the file has grown: it is loaded by everybody who comes near a town"
assert not any(isinstance(v, str) for k in ("pools", "trees", "rows", "boats", "lakes", "bare") for a in real[k] for v in (a if isinstance(a, list) else [a])), "only numbers: no name of anything"
print(f"life: {len(pools)} pool, {len(trees)} trees, {len(rows)} rows, {len(boats)} boats on the made-up island; the real file has {n['pools']} pools, {n['trees']} trees, {n['rows']} rows, {n['boats']} boats: ok")
