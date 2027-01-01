#!/usr/bin/env python3
"""Makes 3d/turbines.json and 3d/lighthouses.json for the 3D map (3d/nature.js, task M9), from OpenStreetMap.

    python3 tools/nature.py              # one request to the Overpass API
    python3 tools/nature.py answer.json  # keeps the answer in that file, and reads it from there the next time

Only Python itself is needed. The data is (c) OpenStreetMap contributors, under the ODbL 1.0: https://www.openstreetmap.org/copyright
The answer is not kept in the repository, only the two small files made from it.

3d/turbines.json, one entry for every `power=generator` with `generator:source=wind`:
    c      [longitude, latitude], six decimals
    n      its name in OpenStreetMap, or ""
    farm   the name of the wind farm (a relation with `site=wind_farm` or `plant:source=wind`) that it is a member of, if any
           (of two relations the one with `power=plant` gives the name; a second name with the same words in another order is the same farm)
    hub    `height:hub` in metres, rotor `rotor:diameter` in metres, h `height` in metres: only where OpenStreetMap has them
    kw     `generator:output:electricity` in kilowatts
    make, model, since (`manufacturer`, `model`, `start_date`), osm ("node/123")
  Nothing is filled in: a turbine without a size has none here, and the page says on its card that it drew a usual one.

3d/lighthouses.json, one entry for every `man_made=lighthouse`:
    c, n, osm as above. The name is `name:en`, else `name`, else `seamark:name`; `names` holds `name:el` and `name:tr` where there are any
    h      `height` of the tower in metres; lh `seamark:light:height`, the light above the sea in metres; range `seamark:light:range` in sea miles
    col    `seamark:light:colour` (white, red, green)
    ch     the light's character as a chart writes it, from `seamark:light:character`, `group` and `period`: "Fl(2) 15s"
    s      its rhythm in seconds: lit, dark, lit, dark ... for one period. From `seamark:light:sequence` where OpenStreetMap has one ("0.5+(4.5)": the
           time in brackets is dark). Where it has only character and period, the period and the number of flashes are OpenStreetMap's and the length
           of a flash is OUR GUESS: then `sg` is 1. No `s` at all: the page shows a steady light
    b      1 if OpenStreetMap draws it as a building (an outline): the basemap draws that building, so the page draws no tower of its own there
    bare   1 if it stands on ground about which the page says nothing (see below): then there is no name, no number and no link, only the light

Nothing military: a lighthouse or a turbine on land that OpenStreetMap marks as military (`landuse=military`, `military=*`), or within 80 m of such a
point, keeps its place and its light and loses everything that says where it is: name, names, osm, wikidata, farm. The file does not say why.
A light with several sectors (`seamark:light:1:...`) gives the first one. Only the island: 32.2 to 34.65 E, 34.5 to 35.75 N.
"""
import json
import math
import re
import sys
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TURBINES, LIGHTHOUSES = ROOT / "3d/turbines.json", ROOT / "3d/lighthouses.json"
OVERPASS = "https://overpass-api.de/api/interpreter"
BOX = "(34.5,32.2,35.75,34.65)"
QUERY = f"""[out:json][timeout:180];(nwr["generator:source"="wind"]{BOX};relation["plant:source"="wind"]{BOX};relation[site=wind_farm]{BOX};
nwr[man_made=lighthouse]{BOX};nwr[landuse=military]{BOX};nwr[military]{BOX};);out geom;"""
KY = 111320.0
MILITARY_POINT = 80.0                                   # metres round a military point
FLASH, QUICK = 1.0, 0.3                                 # our guess for the length of a flash, and of a quick one, in seconds


def ask() -> dict:
    r = urllib.request.Request(OVERPASS, data=urllib.parse.urlencode({"data": QUERY}).encode(), headers={"User-Agent": "levantine-watch tools/nature.py (github.com/TheMurdoc/levantine-watch)"})
    with urllib.request.urlopen(r, timeout=300) as f:
        return json.load(f)


def number(text):
    """'85 m' -> 85.0, '82,3' -> 82.3, nothing or words -> None."""
    m = re.match(r"\s*(-?\d+(?:[.,]\d+)?)", text or "")
    return float(m.group(1).replace(",", ".")) if m else None


def kilowatts(text):
    m = re.match(r"\s*(\d+(?:[.,]\d+)?)\s*([kKmMgG])?[wW]", text or "")
    if not m:
        return None
    return tidy(float(m.group(1).replace(",", ".")) * {"": .001, "k": 1, "m": 1000, "g": 1e6}[(m.group(2) or "").lower()])


def tidy(x):
    return int(x) if x is not None and float(x).is_integer() else x


def middle(e):
    """Where a thing is: a point, or the middle of the box round an outline."""
    if e["type"] == "node":
        return e["lon"], e["lat"]
    b = e.get("bounds")
    return ((b["minlon"] + b["maxlon"]) / 2, (b["minlat"] + b["maxlat"]) / 2) if b else None


def rings(e):
    """The closed outlines of a way or of a relation's outer members."""
    out = []
    lines = [e.get("geometry")] if e["type"] == "way" else [m.get("geometry") for m in e.get("members", []) if m.get("type") == "way" and m.get("role") != "inner"]
    lines = [[(p["lon"], p["lat"]) for p in g] for g in lines if g]
    closed = [l for l in lines if len(l) > 3 and l[0] == l[-1]]
    rest = [l for l in lines if l not in closed]
    while rest:                                         # the pieces of a relation's outline, put end to end
        ring = rest.pop()
        grown = True
        while ring[0] != ring[-1] and grown:
            grown = False
            for l in rest:
                if l[0] == ring[-1] or l[-1] == ring[-1]:
                    ring += (l if l[0] == ring[-1] else l[::-1])[1:]
                    rest.remove(l)
                    grown = True
                    break
        if len(ring) > 3 and ring[0] == ring[-1]:
            closed.append(ring)
    return out + closed


def inside(x, y, ring):
    is_in = False
    for (a, b), (c, d) in zip(ring, ring[1:]):
        # Treat the boundary as inside, including a point shared with the outline.
        if min(a, c) <= x <= max(a, c) and min(b, d) <= y <= max(b, d) and abs((x-a)*(d-b) - (y-b)*(c-a)) <= 1e-14:
            return True
        if (b > y) != (d > y) and x < (c - a) * (y - b) / (d - b) + a:
            is_in = not is_in
    return is_in


def bare_ground(elements):
    """A function that says whether a place is on military land or within 80 m of a military point."""
    areas, points = [], []
    for e in elements:
        t = e.get("tags", {})
        if not ("military" in t or t.get("landuse") == "military"):
            continue
        if e["type"] == "node":
            points.append((e["lon"], e["lat"]))
        else:
            areas += rings(e)

    def bare(lon, lat):
        kx = KY * math.cos(math.radians(lat))
        return any(inside(lon, lat, r) for r in areas) or any(math.hypot((lon - x) * kx, (lat - y) * KY) < MILITARY_POINT for x, y in points)
    return bare


def rhythm(t):
    """(character as a chart writes it, seconds lit and dark in turn, whether the length of a flash is our guess) of a light's tags."""
    def tag(k):
        return t.get(f"seamark:light:{k}") or t.get(f"seamark:light:1:{k}")
    char, period, group, sequence = tag("character"), number(tag("period")), tag("group"), tag("sequence")
    if not char and not sequence:
        return None, None, False
    text = char + (f"({group})" if group else "") + (f" {tidy(period)}s" if period else "") if char else None
    if sequence:
        parts = re.findall(r"(\()?\s*(\d+(?:\.\d+)?)\s*\)?", sequence)
        s = []
        for dark, n in parts:                           # lit and dark in turn, starting with lit; two of a kind in a row are one
            if bool(dark) == (len(s) % 2 == 1):
                s.append(float(n))
            elif s:
                s[-1] += float(n)
            else:
                s += [0.0, float(n)]
        if len(s) % 2:
            s.append(0.0)
        if s and sum(s) > 0 and any(x > 0 for x in s[::2]) and any(x > 0 for x in s[1::2]):
            return text, [tidy(round(x, 2)) for x in s], False
    if char == "Fl" and period:
        if period <= 0 or group and not re.fullmatch(r"[1-9][0-9]?", group):
            return text, None, False
        n = int(group or "1")
        flash = min(FLASH, period / (4 * n))
        s = [flash, 2 * flash] * n
        s[-1] = period - sum(s[:-1])
        return text, [tidy(round(x, 2)) for x in s], True
    if char in ("Q", "VQ"):
        every = 1.0 if char == "Q" else 0.5
        return text, [tidy(round(min(QUICK, every / 2), 2)), tidy(round(every - min(QUICK, every / 2), 2))], True
    if char in ("Iso", "Oc", "LFl") and period:         # as long lit as dark; lit but for a short dark; one long flash
        lit = period / 2 if char == "Iso" else period * .75 if char == "Oc" else min(2.0, period / 2)
        return text, [tidy(round(lit, 2)), tidy(round(period - lit, 2))], True
    return text, None, False                            # a fixed light, or a character that this does not know: steady


def make(answer):
    if answer.get("remark"):
        raise ValueError("Incomplete Overpass answer: cannot verify the exclusion areas")
    elements = answer["elements"]
    bare = bare_ground(elements)
    farms, plants = {}, {}
    sites = [e for e in elements if e["type"] == "relation" and (e.get("tags", {}).get("plant:source") == "wind" or e.get("tags", {}).get("site") == "wind_farm") and e["tags"].get("name")]
    words = lambda name: frozenset(name.lower().split())
    for e in sites:                                     # a farm can have two relations: the one that is a power plant names it
        if e["tags"].get("power") == "plant":
            plants[words(e["tags"]["name"])] = e["tags"]["name"]
    for e in sorted(sites, key=lambda e: e["tags"].get("power") == "plant"):
        name = plants.get(words(e["tags"]["name"]), e["tags"]["name"])      # "wind farm Alexigros" and "Alexigros wind farm" are one farm
        for m in e.get("members", []):
            if m["type"] == "node":
                farms[m["ref"]] = name
    turbines, lighthouses = [], []
    for e in sorted(elements, key=lambda e: (e["type"], e["id"])):
        t, at = e.get("tags", {}), middle(e)
        if at is None or not (32.2 < at[0] < 34.65 and 34.5 < at[1] < 35.75):
            continue
        c, hidden = [round(at[0], 6), round(at[1], 6)], bare(*at)
        if t.get("generator:source") == "wind" and t.get("power") == "generator":
            x = {"c": c, "n": "" if hidden else t.get("name", "")}
            more = {"farm": None if hidden else farms.get(e["id"]) if e["type"] == "node" else None, "hub": tidy(number(t.get("height:hub"))), "rotor": tidy(number(t.get("rotor:diameter"))), "h": tidy(number(t.get("height"))),
                    "kw": kilowatts(t.get("generator:output:electricity")), "make": t.get("manufacturer"), "model": t.get("model"), "since": t.get("start_date"),
                    "osm": None if hidden else f"{e['type']}/{e['id']}", "bare": 1 if hidden else None}
            turbines.append({**x, **{k: v for k, v in more.items() if v not in (None, "")}})
        elif t.get("man_made") == "lighthouse":
            text, s, guessed = rhythm(t)
            name = t.get("name:en") or t.get("name") or t.get("seamark:name") or ""
            names = {k: t[f"name:{k}"] for k in ("el", "tr") if t.get(f"name:{k}")}
            more = {"names": names or None, "h": tidy(number(t.get("height"))), "lh": tidy(number(t.get("seamark:light:height") or t.get("seamark:light:1:height"))),
                    "range": tidy(number(t.get("seamark:light:range") or t.get("seamark:light:1:range"))), "col": t.get("seamark:light:colour") or t.get("seamark:light:1:colour"),
                    "ch": text, "s": s, "sg": 1 if s and guessed else None, "b": 1 if e["type"] != "node" else None, "osm": f"{e['type']}/{e['id']}", "wikidata": t.get("wikidata")}
            if hidden:
                name = ""
                more.update(names=None, osm=None, wikidata=None, bare=1)
            lighthouses.append({"c": c, "n": name, **{k: v for k, v in more.items() if v not in (None, "")}})
    return turbines, lighthouses


def main():
    saved = Path(sys.argv[1]) if len(sys.argv) > 1 else None
    if saved and saved.exists():
        answer = json.loads(saved.read_text(encoding="utf-8"))
    else:
        answer = ask()
    turbines, lighthouses = make(answer)
    if len(turbines) < 50 or len(lighthouses) < 4:
        sys.exit(f"Only {len(turbines)} turbines and {len(lighthouses)} lighthouses: the answer looks broken, nothing written.")
    if saved and not saved.exists():
        saved.write_text(json.dumps(answer), encoding="utf-8")
    for path, data in ((TURBINES, turbines), (LIGHTHOUSES, lighthouses)):
        path.write_text("[\n" + ",\n".join(json.dumps(x, ensure_ascii=False, separators=(",", ":")) for x in data) + "\n]\n", encoding="utf-8")
    sized = sum(1 for x in turbines if "hub" in x or "rotor" in x)
    print(f"{len(turbines)} wind turbines ({sized} with a size, {sum(1 for x in turbines if 'farm' in x)} in a named farm), {len(lighthouses)} lighthouses "
          f"({sum(1 for x in lighthouses if 's' in x)} with a rhythm, {sum(1 for x in lighthouses if x.get('sg'))} of them with a guessed flash, {sum(1 for x in lighthouses if x.get('b'))} drawn as buildings by OpenStreetMap), "
          f"{sum(1 for x in turbines + lighthouses if x.get('bare'))} shown without a word about the place. OpenStreetMap as of {answer.get('osm3s', {}).get('timestamp_osm_base', 'unknown')}.")


if __name__ == "__main__":
    main()
