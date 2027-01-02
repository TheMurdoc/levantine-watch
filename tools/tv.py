#!/usr/bin/env python3
"""Makes 3d/tv.json for 3d/tv.js (task M15): the places that the TV view shows besides the landmarks.

    python3 tools/tv.py [folder]      # with a folder, the answers are kept there and read from there the next time

It reads 3d/places.json (OpenStreetMap, made by tools/places.py) and asks two services once:
- Overpass (OpenStreetMap, ODbL) for relation 3263909, "United Nations Buffer Zone";
- Open-Meteo's elevation service (Copernicus DEM GLO-90, about 90 m to a point) for the height of every town, village and hamlet, 100 places to a request
  and 20 seconds between two requests: about 670 of its calls, and it allows 600 a minute.
  Mapbox's ground is not asked: its terms do not allow a height of its own in a file of ours.

The file holds:
- line: the middle of the UN buffer zone from west to east, as [longitude, latitude]. The page needs it for one thing only: to show as many places north of it
  as south of it. Where the zone has a gap (the base area of Dhekelia lies between two parts of it) the line goes straight across, so near that gap it is a guess.
  The small ring round Kokkina is left out: the line is the long one. West of its western end everything counts as south; east of its eastern end, what lies
  north of that end counts as north.
- harbours: every harbour and marina of 3d/places.json, {n: names, c: [longitude, latitude]}.
- villages: every town, village and hamlet whose ground is at HILLS metres or more, {n, c, high}. The same height for the whole island.
- coast: every beach, cape and harbour from which the sea is open towards the setting sun, {n, c, sea: [from, to]}: the widest run of directions between
  230 and 310 degrees (where the sun sets in Cyprus, December to June) in which 3d/places.json knows no settlement and no peak within REACH metres and
  CONE degrees to either side. That is a guess at "no land that way": the file has no coastline. The page takes a place only while the sun's direction is
  inside that run.
Names are the ones of 3d/places.json: English first, then Greek, then Turkish, for every place on the island.
Nothing military: a place on the ground of 3d/districts.json (the UN buffer zone and military land on both sides, which that file does not tell apart), or within
CLEAR metres of it, is left out of all three lists, and so is never shown or named by the TV view. A place whose only name is the word for "beach" is left out too.
"""
from __future__ import annotations

import json
import math
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from life import KX, KY, OVERPASS, checked, simplify  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
OUT, PLACES = ROOT / "3d/tv.json", ROOT / "3d/places.json"
ZONE = 3263909                                          # OpenStreetMap: relation "United Nations Buffer Zone", wikidata Q116970
QUERY = f"[out:json][timeout:120];relation({ZONE});out geom;"
HEIGHTS = "https://api.open-meteo.com/v1/elevation"
AGENT = {"User-Agent": "levantine-watch tools/tv.py (github.com/TheMurdoc/levantine-watch)"}
HILLS = 300.0                                           # metres above the sea from which a village is "in the hills"
STEP, SMOOTH, LONG = 0.0005, 25.0, 0.08                 # the line: one point every 45 m, moved by at most 25 m; a part of the zone counts from 0.08 degrees of width
REACH, CONE, WEST = 30000.0, 12.0, (230, 310)           # the sunset: how far and how wide no land may be known, and between which directions the sun sets here
CLEAR = 400.0                                           # metres between a place and the ground of 3d/districts.json
PLAIN = {"beach", "plaj", "plajı", "παραλία"}           # a name that says nothing
LAND = {"city", "town", "village", "hamlet", "suburb", "quarter", "peak", "monastery", "castle", "ancient", "airport"}


def kept(name: str, make):
    file = Path(sys.argv[1]) / name if len(sys.argv) > 1 else None
    if file and file.exists():
        return json.loads(file.read_text(encoding="utf-8"))
    reply = make()
    if file:
        file.parent.mkdir(parents=True, exist_ok=True)
        file.write_text(json.dumps(reply), encoding="utf-8")
    return reply


def fetch(url: str, data: bytes | None = None):
    with urllib.request.urlopen(urllib.request.Request(url, data=data, headers=AGENT), timeout=300) as f:
        return json.load(f)


def zone_line(reply: dict) -> list:
    """The middle of the zone: at every STEP of longitude, half way between its northernmost and its southernmost edge there."""
    ways = [[(g["lon"], g["lat"]) for g in x["geometry"]] for e in reply["elements"] for x in e.get("members", []) if x["type"] == "way" and x.get("geometry")]
    if not ways:
        raise ValueError("The buffer zone came without its outline; keeping the previous file")
    # the ways join into parts: two ways belong together if they share an end
    parts: list[list] = []
    for w in ways:
        ends, home = {w[0], w[-1]}, None
        for p in parts:
            if ends & p[0]:
                if home is None:
                    home = p
                    p[0] |= ends
                    p[1].append(w)
                else:                                    # this way joins two parts
                    home[0] |= p[0]
                    home[1] += p[1]
                    p[0], p[1] = set(), []
        if home is None:
            parts.append([ends, [w]])
    long = [p[1] for p in parts if p[1] and max(x for w in p[1] for x, _ in w) - min(x for w in p[1] for x, _ in w) >= LONG]
    edges = [(a, b) for p in long for w in p for a, b in zip(w, w[1:])]
    west, east = min(min(a[0], b[0]) for a, b in edges), max(max(a[0], b[0]) for a, b in edges)
    out, x = [], west + STEP / 2
    while x < east:
        ys = [a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]) for a, b in edges if (a[0] <= x < b[0]) or (b[0] <= x < a[0])]
        if len(ys) >= 2:
            out.append((x, (min(ys) + max(ys)) / 2))
        x += STEP
    flat = simplify([(lon * KX, lat * KY) for lon, lat in out], SMOOTH)
    return [[round(px / KX, 5), round(py / KY, 5)] for px, py in flat]


def heights(places: list) -> list:
    out = []
    for i in range(0, len(places), 100):
        if i:
            time.sleep(20)                              # Open-Meteo counts every place as a call and allows 600 a minute without an account
        part = places[i:i + 100]
        q = urllib.parse.urlencode({"latitude": ",".join(f"{p['c'][1]:.5f}" for p in part), "longitude": ",".join(f"{p['c'][0]:.5f}" for p in part)})
        got = fetch(f"{HEIGHTS}?{q}").get("elevation")
        if not isinstance(got, list) or len(got) != len(part):
            raise ValueError("Open-Meteo gave no heights; keeping the previous file")
        out += got
    return out


def bare_ground() -> list:
    """The rings of 3d/districts.json in metres, each with its box."""
    d = json.loads((ROOT / "3d/districts.json").read_text(encoding="utf-8"))
    out = []
    for area in d["plain"]:
        for ring in area:
            x, y, pts = 0, 0, []
            for i in range(0, len(ring), 2):
                x, y = x + ring[i], y + ring[i + 1]
                pts.append(((d["origin"][0] + x * d["unit"]) * KX, (d["origin"][1] + y * d["unit"]) * KY))
            out.append((min(p[0] for p in pts), min(p[1] for p in pts), max(p[0] for p in pts), max(p[1] for p in pts), pts))
    return out


def clear(p: dict, ground: list) -> bool:
    """Not on that ground and not within CLEAR metres of its edge."""
    x, y = p["c"][0] * KX, p["c"][1] * KY
    for w, s, e, n, pts in ground:
        if x < w - CLEAR or x > e + CLEAR or y < s - CLEAR or y > n + CLEAR:
            continue
        odd = False
        for (ax, ay), (bx, by) in zip(pts, pts[1:] + pts[:1]):
            if (ay > y) != (by > y) and x < ax + (bx - ax) * (y - ay) / (by - ay):
                odd = not odd
            dx, dy = bx - ax, by - ay
            t = max(0.0, min(1.0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))) if dx or dy else 0.0
            if math.hypot(x - ax - t * dx, y - ay - t * dy) < CLEAR:
                return False
        if odd:
            return False
    return True


def named(p: dict) -> bool:
    return any(v.strip().lower() not in PLAIN for v in p["n"].values() if v.strip())


def open_sea(p: dict, land: list) -> list | None:
    """The widest run of directions towards the sunset in which no known land lies within REACH."""
    x0, y0 = p["c"][0] * KX, p["c"][1] * KY
    seen = []
    for q in land:
        dx, dy = q[0] - x0, q[1] - y0
        d = math.hypot(dx, dy)
        if 400 < d < REACH:
            seen.append(math.degrees(math.atan2(dx, dy)) % 360)
    free = [a for a in range(WEST[0], WEST[1] + 1, 5) if all(abs((b - a + 180) % 360 - 180) > CONE for b in seen)]
    best, run = [], []
    for a in free:
        run = run + [a] if run and a - run[-1] == 5 else [a]
        if len(run) > len(best):
            best = run
    return [best[0], best[-1]] if len(best) >= 4 else None         # at least 15 degrees, so that the sun stays in it for weeks


def main() -> int:
    ground = bare_ground()
    everything = json.loads(PLACES.read_text(encoding="utf-8"))
    places = [p for p in everything if p["k"] in LAND or (named(p) and clear(p, ground))]       # what only says where land is stays: it is not shown
    reply = checked(kept("tv-zone.json", lambda: fetch(OVERPASS, urllib.parse.urlencode({"data": QUERY}).encode())))
    settled = [p for p in everything if p["k"] in ("town", "village", "hamlet")]
    high = kept("tv-heights.json", lambda: heights(settled))
    if len(high) != len(settled):
        raise ValueError("The kept heights belong to another list of places: delete tv-heights.json")
    land = [(p["c"][0] * KX, p["c"][1] * KY) for p in places if p["k"] in LAND]
    coast = []
    for p in places:
        if p["k"] in ("beach", "cape", "harbour"):
            sea = open_sea(p, land)
            if sea:
                coast.append({"n": p["n"], "c": p["c"], "sea": sea})
    data = {"credit": "© OpenStreetMap contributors, ODbL 1.0. Heights: Copernicus DEM GLO-90 through Open-Meteo", "made": "tools/tv.py",
            "osm": reply.get("osm3s", {}).get("timestamp_osm_base", ""), "hills": HILLS,
            "line": zone_line(reply),
            "harbours": [{"n": p["n"], "c": p["c"]} for p in places if p["k"] == "harbour"],
            "villages": [{"n": p["n"], "c": p["c"], "high": round(h)} for p, h in zip(settled, high) if isinstance(h, (int, float)) and h >= HILLS and named(p) and clear(p, ground)],
            "coast": coast}
    text = "{\n" + ",\n".join(f"{json.dumps(k)}:{json.dumps(v, ensure_ascii=False, separators=(',', ':'))}" for k, v in data.items()) + "\n}\n"
    OUT.write_text(text, encoding="utf-8")
    print(f"line: {len(data['line'])} points from {data['line'][0]} to {data['line'][-1]}")
    for k in ("harbours", "villages", "coast"):
        print(f"{k}: {len(data[k])}")
    print("left out, on or beside the ground of 3d/districts.json or without a name:", sum(1 for p in everything if p["k"] in ("harbour", "beach", "cape") and p not in places),
          "harbours, beaches and capes;", sum(1 for p, h in zip(settled, high) if isinstance(h, (int, float)) and h >= HILLS and not (named(p) and clear(p, ground))), "hill villages")
    print(f"{OUT.relative_to(ROOT)}: {len(text.encode()) / 1024:.1f} kB, buffer zone of OpenStreetMap as of {data['osm'] or '?'}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
