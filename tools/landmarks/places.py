#!/usr/bin/env python3
"""Checks the place of every landmark in 3d/landmarks.json, and of every tour stop in 3d/tours.json that is not a landmark.

    python3 tools/landmarks/places.py            # asks OpenStreetMap (Overpass) and Wikidata, prints a table for docs/cyprus-3d/tours-report.md
    python3 tools/landmarks/places.py --offline  # only what needs no network: the fields, the island, the length of the texts, the tours

Only Python itself is needed. It changes no file. Three requests in all, with a pause between them.

A landmark names its own evidence: `osm` is the OpenStreetMap object whose middle is `c`, `wikidata` is the item of the same thing, and
`source` is the page that the text was written from. For each landmark the check asks:
- Is `c` still the middle of that OpenStreetMap object (within 25 m)?  (c) OpenStreetMap contributors, ODbL: https://www.openstreetmap.org/copyright
- How far is that from the coordinate that Wikidata gives (P625, the nearest if there are several)? A building should be within 150 m.
  A large site (a ruined city, a village) may be farther: the table says how far, and a person decides.
- Does the OpenStreetMap object carry the same Wikidata number in its own `wikidata` tag? Then two projects agree that it is the same thing.
- Is `source` the English Wikipedia page that Wikidata links to that item?
It ends with an error if a coordinate has moved, if Wikidata is more than 1 km away, or if a field is wrong.
It also reads 3d/models.json: a landmark that stands there as a 3D model must have the same id, and its pin must be within 5 m of the model.
No pin may lie inside the outline of a model with another id: that would be the same place under two ids. (Up to task L0 the rule was 60 m between them. In old
Nicosia two landmarks stand closer than that.)
A landmark without a Wikidata item is allowed when its `source` is no Wikipedia page: then nothing is asked of Wikidata for it, and the table says so.
A landmark that OpenStreetMap does not draw has no `osm`; then `placed` says who gave its place, the page shows that in place of the credit, and nothing can be compared.
"""
import json
import math
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
ISLAND = (32.2, 34.5, 34.7, 35.75)                      # west, south, east, north
AGENT = {"User-Agent": "LevantineWatch-landmarks/1.0 (https://github.com/TheMurdoc/levantine-watch)"}
WORDS = (30, 80)


def ask(url, data=None):
    with urllib.request.urlopen(urllib.request.Request(url, data=data, headers=AGENT), timeout=90) as r:
        return json.load(r)


def metres(a, b):
    x = (a[0] - b[0]) * math.cos(math.radians((a[1] + b[1]) / 2)) * 111320
    return math.hypot(x, (a[1] - b[1]) * 111320)


def inside(c, ring):
    """Is the place within this outline of longitudes and latitudes?"""
    x, y, is_in = c[0], c[1], False
    for i in range(len(ring)):
        (a, b), (p, q) = ring[i], ring[i - 1]
        if (b > y) != (q > y) and x < (p - a) * (y - b) / (q - b) + a:
            is_in = not is_in
    return is_in


def host(url):
    try:
        return (urllib.parse.urlparse(url).hostname or "").rstrip(".")
    except ValueError:
        return ""


def wikipedia(url):
    name = host(url)
    return name == "wikipedia.org" or name.endswith(".wikipedia.org")


def fields(x):
    """What is wrong with a landmark or a stop, as a list of words."""
    bad = []
    if not all(isinstance(x.get(k), str) and x[k].strip() for k in ("name", "text", "source")):
        return ["a field is missing"]
    c, view = x.get("c"), x.get("view")
    if not (isinstance(c, list) and len(c) == 2 and ISLAND[0] < c[0] < ISLAND[2] and ISLAND[1] < c[1] < ISLAND[3]):
        bad.append("not on the island")
    if not (isinstance(view, list) and len(view) == 3 and 8 <= view[0] <= 18 and 0 <= view[1] <= 80 and -180 <= view[2] <= 360):
        bad.append("view")
    if not x["source"].startswith("https://") or not host(x["source"]):
        bad.append("source")
    if not WORDS[0] <= len(x["text"].split()) <= WORDS[1]:
        bad.append(f"{len(x['text'].split())} words")
    return bad


def main():
    landmarks = json.loads((ROOT / "3d/landmarks.json").read_text(encoding="utf-8"))
    tours = json.loads((ROOT / "3d/tours.json").read_text(encoding="utf-8")) if (ROOT / "3d/tours.json").exists() else []
    by = {x.get("id"): x for x in landmarks}
    errors = []
    if len(by) != len(landmarks) or None in by:
        errors.append("every landmark needs its own id")
    extra = []
    for t in tours:
        stops = t.get("stops", [])
        if not t.get("title") or not 8 <= len(stops) <= 12:
            errors.append(f"tour {t.get('title')!r}: {len(stops)} stops")
        for s in stops:
            if isinstance(s, str):
                if s not in by:
                    errors.append(f"tour {t['title']!r}: no landmark {s!r}")
            else:
                extra.append(s)
    everything = landmarks + extra
    for x in everything:
        for b in fields(x):
            errors.append(f"{x.get('name') or x.get('id')}: {b}")
        if not x.get("wikidata") and isinstance(x.get("source"), str) and x["source"].startswith("https://") and wikipedia(x["source"]):
            errors.append(f"{x.get('name')}: no Wikidata item, although its source is a Wikipedia page")
    # A place that also stands on the map as a 3D model (3d/models.json) has the same id in both files, so that the page gives it one pin and one card
    models_file = ROOT / "3d/models.json"
    models = json.loads(models_file.read_text(encoding="utf-8")) if models_file.exists() else {}
    shared = 0
    for m in models.get("models", []) + models.get("walls", []):
        twin = by.get(m["id"])
        if twin:
            shared += 1
            if metres(twin["c"], m["at"]) > 5:
                errors.append(f"{twin['name']}: the pin is {metres(twin['c'], m['at']):.0f} m from the model with the same id")
        for x in landmarks:
            if x is not twin and any(inside(x["c"], ring) for ring in m.get("hide", [])):
                errors.append(f"{x['name']} ({x.get('id')}): its pin lies inside the outline of the model {m['id']}. The same place under two ids?")
    print(f"{len(landmarks)} landmarks, {len(tours)} tours, {len(extra)} stops that are not landmarks, {shared} landmarks with a model", file=sys.stderr)
    if "--offline" in sys.argv:
        return finish(errors)

    osm, wd = {}, {}
    ids = {}
    for x in everything:
        if x.get("osm"):
            kind, n = x["osm"].split("/")
            ids.setdefault(kind, []).append(n)
    query = "[out:json][timeout:60];(" + "".join(f"{kind}(id:{','.join(n)});" for kind, n in ids.items()) + ");out center tags;"
    for e in ask("https://overpass-api.de/api/interpreter", urllib.parse.urlencode({"data": query}).encode())["elements"]:
        at = e if "lon" in e else e["center"]
        osm[f"{e['type']}/{e['id']}"] = {"c": [at["lon"], at["lat"]], "tags": e.get("tags", {})}
    time.sleep(2)
    items = sorted({x["wikidata"] for x in everything if x.get("wikidata")})
    for i in range(0, len(items), 50):
        q = {"action": "wbgetentities", "format": "json", "ids": "|".join(items[i:i + 50]), "props": "claims|sitelinks/urls", "sitefilter": "enwiki"}
        for k, e in ask("https://www.wikidata.org/w/api.php?" + urllib.parse.urlencode(q))["entities"].items():
            at = [s["mainsnak"]["datavalue"]["value"] for s in e.get("claims", {}).get("P625", []) if "datavalue" in s["mainsnak"]]
            wd[k] = {"c": [[v["longitude"], v["latitude"]] for v in at], "page": e.get("sitelinks", {}).get("enwiki", {}).get("url")}
        time.sleep(2)

    print("| Landmark | Place (lon, lat) | OpenStreetMap | Wikidata | Apart | Same thing by | Source is the item's page |")
    print("|---|---|---|---|---|---|---|")
    for x in everything:
        o, w = osm.get(x.get("osm")), wd.get(x.get("wikidata"))
        if not x.get("osm") and not x.get("wikidata") and x.get("placed"):   # a thing that OpenStreetMap does not draw: `placed` says who gave its place
            print(f"| {x['name']} | {x['c'][0]}, {x['c'][1]} | not drawn in OpenStreetMap | no item | – | – | place: {x['placed']} |")
            continue
        if o and not x.get("wikidata"):                            # allowed when the source is no Wikipedia page: checked above
            moved = metres(x["c"], o["c"])
            if moved > 25:
                errors.append(f"{x['name']}: {moved:.0f} m from the middle of {x['osm']}")
            name = o["tags"].get("name:en") or o["tags"].get("name") or "no name"
            print(f"| {x['name']} | {x['c'][0]}, {x['c'][1]} | [{x['osm']}](https://www.openstreetmap.org/{x['osm']}) \"{name}\" | no item | – | – | its source is not Wikipedia |")
            continue
        if not o or not w:
            errors.append(f"{x['name']}: " + ("OpenStreetMap object not found" if not o else "Wikidata item not found"))
            continue
        moved = metres(x["c"], o["c"])
        if moved > 25:
            errors.append(f"{x['name']}: {moved:.0f} m from the middle of {x['osm']}")
        apart = min((metres(o["c"], c) for c in w["c"]), default=None)
        if apart is None or apart > 1000:
            errors.append(f"{x['name']}: Wikidata " + ("has no coordinate" if apart is None else f"is {apart:.0f} m away"))
        tag = o["tags"].get("wikidata")
        same = "the tag in OpenStreetMap" if tag == x["wikidata"] else f"name and place (OpenStreetMap's tag says {tag})" if tag else "name and place (no tag in OpenStreetMap)"
        page = urllib.parse.unquote(w["page"] or "") == urllib.parse.unquote(x["source"])
        name = o["tags"].get("name:en") or o["tags"].get("name") or "no name"
        print(f"| {x['name']} | {x['c'][0]}, {x['c'][1]} | [{x['osm']}](https://www.openstreetmap.org/{x['osm']}) \"{name}\" | [{x['wikidata']}](https://www.wikidata.org/wiki/{x['wikidata']}) | "
              f"{'no coordinate' if apart is None else f'{apart:.0f} m'} | {same} | {'yes' if page else 'no: ' + str(w['page'])} |")
    finish(errors)


def finish(errors):
    for e in errors:
        print("WRONG:", e, file=sys.stderr)
    sys.exit(1 if errors else 0)


if __name__ == "__main__":
    main()
