#!/usr/bin/env python3
"""Brings the outlines of landmarks from OpenStreetMap into outlines.txt, for build.py.

    python3 tools/landmarks/outline.py L1                                 a task's landmarks in wanted.json that have no outline yet
    python3 tools/landmarks/outline.py kamares=way/8053618 bridge=node/1  these
    python3 tools/landmarks/outline.py --near 35.17861,33.36267 30        what stands within 30 m of a place, for a building whose number is not known
    python3 tools/landmarks/outline.py --show laleli-mosque               size, corners and direction of outlines that are there

Only Python itself is needed. It asks one Overpass server, then another, one request for all. If both are busy: OpenStreetMap's own API, a handful of requests.
A block that is there already stays as it is.
Outlines (c) OpenStreetMap contributors, ODbL 1.0: https://www.openstreetmap.org/copyright. Nothing here comes from Mapbox."""
import json
import math
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUTLINES, WANTED = HERE / "outlines.txt", HERE / "wanted.json"
SERVERS = ("https://overpass-api.de/api/interpreter", "https://overpass.private.coffee/api/interpreter")
OWN = "https://api.openstreetmap.org/api/0.6/"
AGENT = {"User-Agent": "LevantineWatch-landmarks/1.0 (https://github.com/TheMurdoc/levantine-watch)"}
DEGREE = 111319.49


def get(url, data=None):
    with urllib.request.urlopen(urllib.request.Request(url, data, AGENT), timeout=45) as r:
        return json.load(r)


def overpass(query):
    """The elements, or None when both servers are busy."""
    for server in SERVERS:
        try:
            got = get(server, urllib.parse.urlencode({"data": query}).encode())
            if "error" not in str(got.get("remark", "")):        # half an answer comes with a remark, not with an error number
                return got["elements"]
            problem = got["remark"]
        except (OSError, ValueError) as e:
            problem = e
        print(f"  {server.split('/')[2]}: {problem}", file=sys.stderr)


def own(kind, ids):
    """The same elements from OpenStreetMap's own API, many at a time."""
    out, ids = {}, sorted(ids)
    for i in range(0, len(ids), 400):
        out.update({str(e["id"]): e for e in get(f"{OWN}{kind}s.json?{kind}s=" + ",".join(ids[i:i + 400]))["elements"]})
        time.sleep(1)
    return out


def drawn(ways, relations, points):
    """Ways and relations of that API with their places, as Overpass gives them."""
    line = lambda w: [{"lat": points[str(n)]["lat"], "lon": points[str(n)]["lon"]} for n in w["nodes"] if str(n) in points]
    box = lambda g: {"minlat": min(p["lat"] for p in g), "maxlat": max(p["lat"] for p in g), "minlon": min(p["lon"] for p in g), "maxlon": max(p["lon"] for p in g)}
    out = []
    for w in ways.values():
        if g := line(w):
            out.append({**w, "geometry": g, "bounds": box(g)})
    for r in relations.values():
        members = [{**m, "geometry": line(ways[str(m["ref"])])} for m in r["members"] if m["type"] == "way" and str(m["ref"]) in ways]
        if all_of_it := [p for m in members for p in m["geometry"]]:
            out.append({**r, "members": members, "bounds": box(all_of_it)})
    return out


def fetch(ids):
    """{'way/1': element} for {'way': ['1'], 'relation': [...], 'node': [...]}."""
    got = overpass("[out:json][timeout:40];(" + "".join(f"{k}(id:{','.join(v)});" for k, v in ids.items()) + ");out geom;")
    if got is None:
        relations = own("relation", ids.get("relation", []))
        ways = own("way", {*ids.get("way", []), *(str(m["ref"]) for r in relations.values() for m in r["members"] if m["type"] == "way")})
        points = own("node", {*ids.get("node", []), *(str(n) for w in ways.values() for n in w["nodes"])})
        got = drawn(ways, relations, points) + [points[i] for i in ids.get("node", []) if i in points]
    return {f"{e['type']}/{e['id']}": e for e in got}


def near(lat, lon, reach):
    got = overpass(f'[out:json][timeout:40];nwr["building"](around:{reach},{lat},{lon});out geom;')
    if got is None:
        up, side = reach / DEGREE, reach / DEGREE / math.cos(math.radians(lat))
        got = get(f"{OWN}map.json?bbox={lon - side:.6f},{lat - up:.6f},{lon + side:.6f},{lat + up:.6f}")["elements"]
        of = lambda kind: {str(e["id"]): e for e in got if e["type"] == kind}
        got = [e for e in drawn(of("way"), of("relation"), of("node")) if "building" in e.get("tags", {})]
    return got


def rings(ways):
    """Ways that belong together, joined into closed rings. What does not close comes back as it is."""
    left, out = [list(w) for w in ways if len(w) > 1], []
    while left:
        ring = left.pop(0)
        while ring[0] != ring[-1]:
            for i, w in enumerate(left):
                if w[0] == ring[-1] or w[-1] == ring[-1]:
                    ring += (left.pop(i) if w[0] == ring[-1] else left.pop(i)[::-1])[1:]
                    break
            else:
                break
        out.append(ring)
    return out


def simpler(line, by):
    """Douglas and Peucker: leaves out corners that are less than `by` metres off the line."""
    if len(line) < 3:
        return line
    (x0, y0), (x1, y1) = line[0], line[-1]
    length = math.hypot(x1 - x0, y1 - y0)
    off = [abs((x1 - x0) * (y0 - y) - (x0 - x) * (y1 - y0)) / length if length else math.hypot(x - x0, y - y0) for x, y in line[1:-1]]
    far = max(range(len(off)), key=off.__getitem__)
    if off[far] <= by:
        return [line[0], line[-1]]
    return simpler(line[:far + 2], by)[:-1] + simpler(line[far + 1:], by)


def area(ring):
    return sum(ring[i - 1][0] * ring[i][1] - ring[i][0] * ring[i - 1][1] for i in range(len(ring))) / 2


def block(name, e):
    """The lines for outlines.txt: the anchor in the middle of the box around it, then every ring in metres east,north of the anchor."""
    osm = f"{e['type']}/{e['id']}"
    if e["type"] == "node":
        return [f"@{name} {e['lat']:.6f},{e['lon']:.6f} {osm}"]
    b = e["bounds"]
    lat, lon = (b["minlat"] + b["maxlat"]) / 2, (b["minlon"] + b["maxlon"]) / 2
    metres = lambda g: [((p["lon"] - lon) * DEGREE * math.cos(math.radians(lat)), (p["lat"] - lat) * DEGREE) for p in g if p]
    wide = max((b["maxlon"] - b["minlon"]) * DEGREE * math.cos(math.radians(lat)), (b["maxlat"] - b["minlat"]) * DEGREE)
    by, lines = .12 if wide < 150 else .7, [f"@{name} {lat:.6f},{lon:.6f} {osm}"]
    members = [("i" if m.get("role") == "inner" else "o", metres(m["geometry"])) for m in e.get("members", []) if m.get("geometry") and m.get("role") != "outline"]
    for kind, ways in (("o", [w for k, w in members if k == "o"] or [metres(e.get("geometry", []))]), ("i", [w for k, w in members if k == "i"])):
        for ring in sorted(rings(ways), key=lambda r: -abs(area(r))):
            closed = ring[0] == ring[-1]
            if closed:                                          # start at the corner farthest from the middle, so that it is a real corner
                k = max(range(len(ring) - 1), key=lambda i: math.hypot(*ring[i]))
                ring = simpler(ring[k:-1] + ring[:k + 1], by)[:-1]
                if len(ring) < 3 or abs(area(ring)) < 1:
                    continue
            else:                                               # an aqueduct or a wall drawn as a line: `l`, which build.py skips
                ring = simpler(ring, by)
            lines.append(("l" if not closed else kind) + " " + " ".join(f"{x:.1f},{y:.1f}" for x, y in ring))
    return lines


def there():
    out, name = {}, None
    for line in OUTLINES.read_text(encoding="utf-8").splitlines():
        if line.startswith("@"):
            name = line[1:].split()[0]
            out[name] = [line]
        elif name and line[:2] in ("o ", "i ", "l "):
            out[name].append(line)
    return out


def show(lines):
    name, place, osm = lines[0][1:].split()
    said = f"{name:26} {place:20} {osm:19}"
    for line in lines[1:]:
        p = [tuple(map(float, c.split(","))) for c in line[2:].split()]
        long = max(range(len(p)), key=lambda i: math.dist(p[i - 1], p[i]) if line[0] != "l" or i else 0)
        (x0, y0), (x1, y1) = p[long - 1], p[long]
        turn = math.degrees(math.atan2(y1 - y0, x1 - x0)) % 180
        along = [x * math.cos(math.radians(turn)) + y * math.sin(math.radians(turn)) for x, y in p]
        across = [y * math.cos(math.radians(turn)) - x * math.sin(math.radians(turn)) for x, y in p]
        said += f"  {line[0]}: {max(along) - min(along):.1f} x {max(across) - min(across):.1f} m, {turn:.0f} degrees, {len(p)} corners" + ("" if line[0] == "l" else f", {abs(area(p)):.0f} m2")
    print(said if len(lines) > 1 else said + "  a point, no outline")


def main(args):
    if args[0] == "--near":
        for e in near(*map(float, args[1].split(",")), float(args[2]) if len(args) > 2 else 30):
            t = e.get("tags", {})
            show(block((t.get("name") or t["building"]).replace(" ", "_")[:26], e))
        return
    have = there()
    if args[0] == "--show":
        return [show(have[n]) if n in have else print(f"{n}: not in outlines.txt") for n in args[1:] or have]
    wanted = {}
    for a in args:
        if "=" in a:
            wanted.update([a.split("=", 1)])
        else:
            for w in json.loads(WANTED.read_text(encoding="utf-8"))[a]:      # `more`: other parts of the same landmark
                wanted.update({**({w["id"]: w["osm"]} if w.get("osm") else {}), **w.get("more", {})})
    known = {lines[0].split()[2] for lines in have.values()}
    wanted = {n: o for n, o in wanted.items() if n not in have and o not in known}
    if not wanted:
        return print("Every outline is there already.")
    ids = {}
    for o in wanted.values():
        ids.setdefault(o.split("/")[0], []).append(o.split("/")[1])
    found = fetch(ids)
    new = []
    for name, osm in wanted.items():
        if osm not in found:
            print(f"{name}: OpenStreetMap has no {osm} any more")
            continue
        new += block(name, found[osm])
        show(block(name, found[osm]))
    if new:
        text = OUTLINES.read_text(encoding="utf-8")
        OUTLINES.write_text(text.rstrip("\n") + "\n" + "\n".join(new) + "\n", encoding="utf-8")
    print(f"{sum(n.startswith('@') for n in new)} added to {OUTLINES.name}")


if __name__ == "__main__":
    try:
        main(sys.argv[1:] or sys.exit(__doc__))
    except OSError as e:
        sys.exit(f"OpenStreetMap does not answer: {e}. Nothing was changed. Try again in some minutes.")
