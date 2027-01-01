#!/usr/bin/env python3
"""Makes 3d/districts.json for 3d/districts.js (task M17): the ground on which a house keeps the plain look.

    python3 tools/districts.py [folder]      # with a folder, the answer of Overpass is kept there and read from there the next time

One request to Overpass (OpenStreetMap, ODbL): everything with landuse=military or a military=* tag. That is the UN buffer zone (OpenStreetMap draws it
as one such area) and military land on both sides of it. The file holds outlines only and does not say which is which: no name, no kind, no number.
On that ground the page gives a house no style and draws nothing of its own.

- plain: areas. Each is a list of rings, a point is on it if it lies in an odd number of them (so a hole stays a hole). A ring is whole numbers:
  the first point from `origin` in steps of `unit` degrees, every further point from the one before. A point of OpenStreetMap is a square of 120 m.
"""
from __future__ import annotations

import json
import sys
import urllib.parse
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from life import BOX, KX, KY, OVERPASS, checked, m, rings, simplify_ring  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "3d/districts.json"
QUERY = f"[out:json][timeout:180];(nwr[landuse=military]{BOX};nwr[military]{BOX};);out geom;"
ORIGIN, UNIT = (32.0, 34.4), 1e-5                       # a step is about a metre
POINT = 60.0                                            # half the side of the square round a point, in metres
ROUGH, SMALL = 8.0, 2.0                                 # how far an outline may be moved, in metres: a large one, and one under 4,000 square metres


def answer() -> dict:
    file = Path(sys.argv[1]) / "districts.json" if len(sys.argv) > 1 else None
    if file and file.exists():
        return checked(json.loads(file.read_text(encoding="utf-8")))
    r = urllib.request.Request(OVERPASS, data=urllib.parse.urlencode({"data": QUERY}).encode(), headers={"User-Agent": "levantine-watch tools/districts.py (github.com/TheMurdoc/levantine-watch)"})
    with urllib.request.urlopen(r, timeout=400) as f:
        reply = checked(json.load(f))
    if file:
        file.parent.mkdir(parents=True, exist_ok=True)
        file.write_text(json.dumps(reply), encoding="utf-8")
    return reply


def build(reply: dict) -> dict:
    ground = lambda r: abs(sum(r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1] for i in range(len(r) - 1))) / 2      # square metres
    areas = []
    for e in reply["elements"]:
        if e["type"] == "node":
            x, y = m(e["lon"], e["lat"])
            areas.append([[(x - POINT, y - POINT), (x + POINT, y - POINT), (x + POINT, y + POINT), (x - POINT, y + POINT)]])
            continue
        area = [simplify_ring(r, ROUGH if ground(r) > 4000 else SMALL)[:-1] for r in rings(e)]
        area = [r for r in area if len(r) > 2]
        if area:
            areas.append(area)
    whole = lambda p: (round((p[0] / KX - ORIGIN[0]) / UNIT), round((p[1] / KY - ORIGIN[1]) / UNIT))

    def packed(ring):
        pts = [whole(p) for p in ring]
        row = [*pts[0]]
        for a, b in zip(pts, pts[1:]):
            row += [b[0] - a[0], b[1] - a[1]]
        return row
    areas = sorted(([packed(r) for r in a] for a in areas), key=lambda a: (a[0][1] // 2000, a[0][0]))      # no order that says anything
    return {"credit": "© OpenStreetMap contributors, ODbL 1.0", "made": "tools/districts.py", "osm": reply.get("osm3s", {}).get("timestamp_osm_base", ""),
            "origin": list(ORIGIN), "unit": UNIT, "plain": areas}


def main() -> int:
    data = build(answer())
    text = "{\n" + ",\n".join(f"{json.dumps(k)}:{json.dumps(v, ensure_ascii=False, separators=(',', ':'))}" for k, v in data.items()) + "\n}\n"
    OUT.write_text(text, encoding="utf-8")
    print(f"{OUT.relative_to(ROOT)}: {len(data['plain'])} areas, {sum(len(r) // 2 for a in data['plain'] for r in a)} points, {len(text.encode()) // 1024} kB, OpenStreetMap as of {data['osm'] or '?'}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
