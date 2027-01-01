#!/usr/bin/env python3
"""Makes 3d/dams.json: the outline of the full lake behind each dam of the Water Development Department's daily list, from OpenStreetMap.

    python3 tools/dams.py              # one request to the Overpass API
    python3 tools/dams.py answer.json  # or reads an answer that was saved before

Only Python itself is needed. The data is (c) OpenStreetMap contributors, under the ODbL 1.0: https://www.openstreetmap.org/copyright

- Which lake: LAKES below names the OpenStreetMap object for each dam. Each was looked up by hand on 31 December 2026, because the
  Department's own coordinates are up to 3.4 km off (Solea, Tamasou) and two lakes have no `water=reservoir` (Lefkara is `water=lake`).
  The key is the name as the Department writes it in its answer: the page joins the readings to the lakes by it.
- The outline is the lake as OpenStreetMap draws it, which mappers take as the full lake. Islands stay holes. Points nearer than 4 m
  to the line between their neighbours go (Douglas-Peucker), and five decimals are kept, which is one metre.
- The wall: the `waterway=dam` line nearest to the lake, if one lies within 60 m of it. The page takes the lake to be deepest there.
- Names: the Department's English name first. name:en, name:el and name:tr of the lake are kept as they are, for the search box;
  a plain `name` in Greek letters counts as Greek. No name is translated or made up.
"""
import json
import math
import re
import sys
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "3d/dams.json"
OVERPASS = "https://overpass-api.de/api/interpreter"
LAKES = {"Kouris": "way/4742267", "Asprokremmos": "relation/13709007", "Evretou": "relation/10046308", "Kannaviou": "relation/10852787", "Kalavasos": "relation/9226122",
         "Dipotamos": "way/26207451", "Lefkara": "relation/9226120", "Germasogeia": "way/184673890", "Achna": "way/203111818", "Arminou": "way/26618561",
         "Polemidia": "way/152462488", "Mavrokolympos": "way/5444680", "Vyzakia": "way/246190294", "Xyliatos": "way/7974691", "Argaka": "way/180753047",
         "Pomos": "way/101821014", "Kalopanayiotis": "way/165682795", "Solea": "way/98877745", "Tamasou": "way/105327979", "Klirou": "way/32141270",
         "Agia Marina": "way/314976702"}
TOLERANCE, NEAR = 4.0, 60.0                             # metres
GREEK = re.compile("[\u0370-\u03ff\u1f00-\u1fff]")
KY = 111320.0


def ask() -> dict:
    ways = ",".join(v.split("/")[1] for v in LAKES.values() if v.startswith("way/"))
    relations = ",".join(v.split("/")[1] for v in LAKES.values() if v.startswith("relation/"))
    q = f"[out:json][timeout:90];(way(id:{ways});relation(id:{relations});)->.lakes;(.lakes;way[waterway=dam](34.5,32.2,35.3,34.0););out geom;"
    r = urllib.request.Request(OVERPASS, data=urllib.parse.urlencode({"data": q}).encode(), headers={"User-Agent": "levantine-watch tools/dams.py (github.com/TheMurdoc/levantine-watch)"})
    with urllib.request.urlopen(r, timeout=120) as f:
        return json.load(f)


def metres(p, lat0):
    return (p[0] * KY * math.cos(math.radians(lat0)), p[1] * KY)


def to_segment(p, a, b):
    dx, dy = b[0] - a[0], b[1] - a[1]
    l2 = dx * dx + dy * dy
    t = 0 if not l2 else max(0, min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2))
    return math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy)


def simplify(line, lat0):
    pts = [metres(p, lat0) for p in line]
    keep = [False] * len(line)
    keep[0] = keep[-1] = True
    todo = [(0, len(line) - 1)]
    while todo:
        a, b = todo.pop()
        far, at = 0, None
        for i in range(a + 1, b):
            d = to_segment(pts[i], pts[a], pts[b])
            if d > far:
                far, at = d, i
        if at is not None and far > TOLERANCE:
            keep[at] = True
            todo += [(a, at), (at, b)]
    return [p for p, k in zip(line, keep) if k]


def rings(lines):
    """Joins the pieces of a relation into closed rings."""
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
                raise ValueError("a ring that does not close")
        out.append(ring)
    return out


def area(ring, lat0):
    p = [metres(q, lat0) for q in ring]
    return abs(sum(p[i][0] * p[i + 1][1] - p[i + 1][0] * p[i][1] for i in range(len(p) - 1))) / 2


def inside(p, ring):
    n, hit = len(ring), False
    for i in range(n - 1):
        (x1, y1), (x2, y2) = ring[i], ring[i + 1]
        if (y1 > p[1]) != (y2 > p[1]) and p[0] < (x2 - x1) * (p[1] - y1) / (y2 - y1) + x1:
            hit = not hit
    return hit


def main() -> int:
    answer = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8")) if len(sys.argv) > 1 else ask()
    found = {f"{e['type']}/{e['id']}": e for e in answer["elements"]}
    line = lambda e: [(g["lon"], g["lat"]) for g in e.get("geometry") or []]
    walls = [(e["id"], line(e)) for e in answer["elements"] if e["type"] == "way" and (e.get("tags") or {}).get("waterway") == "dam"]
    out = []
    for name, osm in LAKES.items():
        e = found.get(osm)
        if not e:
            print(f"{name}: {osm} is not in the answer", file=sys.stderr)
            return 1
        tags = e.get("tags") or {}
        if e["type"] == "way":
            outer, inner = [line(e)], []
        else:
            outer = rings(line(m) for m in e["members"] if m["type"] == "way" and m["role"] in ("outer", ""))
            inner = rings(line(m) for m in e["members"] if m["type"] == "way" and m["role"] == "inner")
        lat0 = outer[0][0][1]
        outer.sort(key=lambda r: -area(r, lat0))
        polys = [[r] for r in outer]
        for h in inner:                                 # an island belongs to the water round it
            for p in polys:
                if inside(h[0], p[0]):
                    p.append(h)
                    break
        shore = [metres(q, lat0) for p in polys for r in p for q in r]
        best = None
        for wid, w in walls:
            if len(w) < 2:
                continue
            d = min(math.hypot(a[0] - b[0], a[1] - b[1]) for a in (metres(q, lat0) for q in w) for b in shore)
            if d <= NEAR and (best is None or d < best[0]):
                best = (d, wid, w)
        round5 = lambda r: [[round(x, 5), round(y, 5)] for x, y in r]
        names = {k: tags[f"name:{k}"] for k in ("en", "el", "tr") if tags.get(f"name:{k}")}
        if "el" not in names and GREEK.search(tags.get("name", "")):
            names["el"] = tags["name"]
        row = {"name": name, **names, "osm": osm, "km2": round(sum(area(p[0], lat0) - sum(area(h, lat0) for h in p[1:]) for p in polys) / 1e6, 3),
               "polys": [[round5(simplify(r, lat0)) for r in p] for p in polys]}
        if best:
            row["wall"], row["wall_osm"] = round5(simplify(best[2], lat0)), f"way/{best[1]}"
        out.append(row)
        print(f"{name:15} {osm:19} {row['km2']:6.3f} km2, {sum(len(r) for p in row['polys'] for r in p):4} points in {len(row['polys'])} piece(s), {sum(len(p) - 1 for p in row['polys'])} island(s), "
              f"wall {row.get('wall_osm', 'none')}, names {names}")
    text = "[\n" + ",\n".join(json.dumps(r, ensure_ascii=False, separators=(",", ":")) for r in out) + "\n]\n"
    OUT.write_text(text, encoding="utf-8")
    print(f"{OUT.relative_to(ROOT)}: {len(out)} lakes, {len(text.encode()) // 1024} kB, OpenStreetMap as of {answer.get('osm3s', {}).get('timestamp_osm_base', '?')}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
