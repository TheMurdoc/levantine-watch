#!/usr/bin/env python3
"""Makes 3d/places.json, the names that the search box of the 3D map knows, from OpenStreetMap.

    python3 tools/places.py            # downloads Geofabrik's extract of Cyprus once (38 MB), to tools/cyprus-latest.osm.pbf
    python3 tools/places.py file.pbf   # or reads an extract that is already there

Only Python itself is needed. The download stays out of the repository (.gitignore); the result goes in.
The data is (c) OpenStreetMap contributors, under the ODbL 1.0: https://www.openstreetmap.org/copyright

One rule for the whole island:
- What: see kind() below, from the object's own tags. It needs a name. A quarter is place=quarter or place=neighbourhood: the
  parts of Nicosia are tagged the first way south of the buffer zone and the second way north of it.
- Left out: anything that OpenStreetMap marks as military or whose name says so (the 3D map does not name military sites), and
  airports and harbours that are out of use. An abandoned village is still a place and stays.
- Names: name:en, name:el and name:tr as they are. The plain `name` fills a gap by its letters: Greek letters make it Greek, Turkish
  letters (c, g, i, o, s, u with their marks) make it Turkish. A plain name in Latin letters is used only if the place has no other
  name; it is filed under "en", although it may be Turkish or Greek written in Latin letters. No name is translated or made up.
- Where: a point as it is, an outline or a group of outlines at the middle of the box around it.
- Twice: two settlements, or two things of one kind, that share a name within 4 km are one place. The larger kind and the point
  win over the smaller kind and the outline, and take the names that only the other one had.
"""
import json
import re
import struct
import sys
import unicodedata
import urllib.request
import zlib
from pathlib import Path

URL = "https://download.geofabrik.de/europe/cyprus-latest.osm.pbf"
ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "3d/places.json"
ISLAND = (32.2, 34.5, 34.7, 35.75)                      # west, south, east, north
ORDER = ["city", "town", "village", "hamlet", "suburb", "quarter", "airport", "harbour", "castle", "monastery", "ancient", "beach", "cape", "peak"]
GREEK, TURKISH = re.compile("[\u0370-\u03ff\u1f00-\u1fff]"), re.compile("[çğıöşüÇĞİÖŞÜ]")
SETTLED = {"city": "city", "town": "town", "village": "village", "hamlet": "hamlet", "suburb": "suburb", "quarter": "quarter", "neighbourhood": "quarter"}
MILITARY = re.compile(r"\b(cantonment|garrison|barracks|air ?base|army|military (camp|base)|στρατόπεδο|kışla(sı)?)\b", re.I)


def kind(t):
    """The kind of a thing by its tags, or None."""
    if "military" in t or t.get("landuse") == "military" or t.get("aerodrome:type") == "military" or t.get("aerodrome") == "military" or t.get("access") == "military":
        return None
    if any(MILITARY.search(v) for k, v in t.items() if k == "name" or k.startswith("name:")):
        return None
    if t.get("place") in SETTLED:
        return SETTLED[t["place"]]
    if t.get("abandoned") == "yes" or t.get("disused") == "yes":
        return None
    if t.get("aeroway") == "aerodrome":
        return "airport"
    if t.get("harbour") == "yes" or t.get("leisure") == "marina" or t.get("landuse") in ("harbour", "port") or t.get("seamark:type") == "harbour" or t.get("industrial") == "port":
        return "harbour"
    if t.get("historic") == "castle":
        return "castle"
    if "monastery" in (t.get("amenity"), t.get("building"), t.get("historic")):
        return "monastery"
    if t.get("historic") == "archaeological_site":
        return "ancient"
    if t.get("natural") in ("beach", "cape", "peak"):
        return t["natural"]
    return None


def fold(s):
    """Without accents and capitals, as the search box compares names."""
    return "".join(c for c in unicodedata.normalize("NFD", s.replace("ı", "i")) if not unicodedata.combining(c)).casefold().replace("ς", "σ")


def names(t):
    clean = lambda s: " ".join(s.replace("_", " ").split())
    n = {lang: clean(t["name:" + lang]) for lang in ("en", "el", "tr") if clean(t.get("name:" + lang, ""))}
    plain = [p for p in (clean(p) for p in re.split(r"\s+[-–/]\s+", t.get("name", ""))) if p and p not in n.values()]
    for p in plain:
        if GREEK.search(p):
            n.setdefault("el", p)
        elif TURKISH.search(p):
            n.setdefault("tr", p)
    if not n and plain:
        n["en"] = plain[0]
    return {lang: n[lang] for lang in ("en", "el", "tr") if lang in n}


# ---------- the file format: https://wiki.openstreetmap.org/wiki/PBF_Format ----------
def fields(buf):
    """The fields of a protocol buffer message: (number, value). A value is a number or the bytes of a nested part."""
    i, end = 0, len(buf)
    while i < end:
        key = shift = 0
        while True:
            b = buf[i]; i += 1
            key |= (b & 127) << shift; shift += 7
            if b < 128:
                break
        wire = key & 7
        if wire == 0:
            v = shift = 0
            while True:
                b = buf[i]; i += 1
                v |= (b & 127) << shift; shift += 7
                if b < 128:
                    break
        elif wire == 2:
            size = shift = 0
            while True:
                b = buf[i]; i += 1
                size |= (b & 127) << shift; shift += 7
                if b < 128:
                    break
            v = buf[i:i + size]; i += size
        else:
            size = 8 if wire == 1 else 4
            v = buf[i:i + size]; i += size
        yield key >> 3, v


def packed(buf, signed=False, running=False):
    """A packed list of numbers. signed: zigzag. running: each number is the difference to the one before."""
    out, x, shift, total = [], 0, 0, 0
    for b in buf:
        if b > 127:
            x |= (b & 127) << shift; shift += 7
            continue
        x |= b << shift
        if signed:
            x = (x >> 1) ^ -(x & 1)
        if running:
            total += x; x = total
        out.append(x); x = shift = 0
    return out


def blocks(path):
    """Every block of data in the file: its texts, and its groups as (type, bytes). Types: 2 points, 3 outlines, 4 groups."""
    with open(path, "rb") as f:
        while head := f.read(4):
            header = dict(fields(f.read(struct.unpack(">I", head)[0])))
            blob = dict(fields(f.read(header[3])))
            if bytes(header[1]) != b"OSMData":
                continue
            block = {"scale": 100, "lat0": 0, "lon0": 0, "groups": []}
            for n, v in fields(blob[1] if 1 in blob else zlib.decompress(blob[3])):
                if n == 1:
                    block["texts"] = [bytes(s).decode("utf-8", "replace") for k, s in fields(v) if k == 1]
                elif n == 2:
                    block["groups"] += list(fields(v))
                elif n in (17, 19, 20):
                    block[{17: "scale", 19: "lat0", 20: "lon0"}[n]] = v
            yield block


def read(path):
    found, want_ways, want_nodes = [], {}, {}             # found: [kind, names, rank, the ids of its points or outlines]
    data = list(blocks(path))

    def tags(texts, keys, vals):
        return {texts[k]: texts[v] for k, v in zip(keys, vals)}

    def keep(t, rank):
        k = kind(t)
        n = names(t) if k else None
        if n:
            found.append({"k": k, "n": n, "rank": rank, "box": [180, 90, -180, -90]})
            return found[-1]

    for block in data:                                    # groups of outlines, such as a castle with a courtyard
        for n, v in block["groups"]:
            if n != 4:
                continue
            f = {}
            for k, x in fields(v):
                f[k] = x
            p = keep(tags(block["texts"], packed(f.get(2, b"")), packed(f.get(3, b""))), 2)
            if p:
                for member, what in zip(packed(f.get(9, b""), True, True), packed(f.get(10, b""))):
                    if what < 2:
                        (want_ways if what else want_nodes).setdefault(member, []).append(p)
    for block in data:                                    # outlines
        for n, v in block["groups"]:
            if n != 3:
                continue
            f = {}
            for k, x in fields(v):
                f[k] = x
            users = list(want_ways.get(f[1], ()))
            if 2 in f:
                p = keep(tags(block["texts"], packed(f[2]), packed(f.get(3, b""))), 1)
                if p:
                    users.append(p)
            if users:
                for node in packed(f.get(8, b""), True, True):
                    want_nodes.setdefault(node, []).extend(users)
    for block in data:                                    # points
        scale, lat0, lon0, texts = block["scale"] * 1e-9, block["lat0"] * 1e-9, block["lon0"] * 1e-9, block.get("texts", [])
        for n, v in block["groups"]:
            if n == 1:
                sys.exit("This file keeps its points one by one. Geofabrik's extracts do not; this tool reads only theirs.")
            if n != 2:
                continue
            f = dict(fields(v))
            ids, lats, lons, kv = packed(f[1], True, True), packed(f[8], True, True), packed(f[9], True, True), packed(f.get(10, b""))
            at = 0
            for i, node in enumerate(ids):
                t = {}
                while kv and kv[at]:
                    t[texts[kv[at]]] = texts[kv[at + 1]]; at += 2
                at += 1
                users = want_nodes.get(node, ())
                if not t and not users:
                    continue
                lon, lat = lon0 + lons[i] * scale, lat0 + lats[i] * scale
                p = keep(t, 0) if t else None
                for u in [*users, *([p] if p else [])]:
                    b = u["box"]
                    b[0], b[1], b[2], b[3] = min(b[0], lon), min(b[1], lat), max(b[2], lon), max(b[3], lat)
    return found


def main():
    path = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).with_name("cyprus-latest.osm.pbf")
    if not path.exists():
        print("downloading", URL)
        urllib.request.urlretrieve(URL, path)
    out, seen = [], {}
    for p in sorted(read(path), key=lambda p: (ORDER.index(p["k"]), p["rank"], json.dumps(p["n"], sort_keys=True), p["box"])):
        w, s, e, n = p["box"]
        lon, lat = round((w + e) / 2, 5), round((s + n) / 2, 5)
        if not (ISLAND[0] < lon < ISLAND[2] and ISLAND[1] < lat < ISLAND[3]):
            continue
        group = "settled" if p["k"] in SETTLED else p["k"]
        twin = next((q for name in p["n"].values() for q in seen.get((group, fold(name)), ()) if abs(lon - q["c"][0]) * 91 < 4 and abs(lat - q["c"][1]) * 111 < 4), None)
        if twin:
            twin["n"] = {lang: {**p["n"], **twin["n"]}[lang] for lang in ("en", "el", "tr") if lang in p["n"] or lang in twin["n"]}
        else:
            out.append({"n": p["n"], "k": p["k"], "c": [lon, lat]})
        for name in p["n"].values():
            seen.setdefault((group, fold(name)), []).append(twin or out[-1])
    text = "[\n" + ",\n".join(json.dumps(p, ensure_ascii=False, separators=(",", ":")) for p in out) + "\n]\n"
    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text(text, encoding="utf-8")
    count = {k: sum(p["k"] == k for p in out) for k in ORDER}
    print(f"{OUT.relative_to(ROOT)}: {len(out)} places, {len(text.encode()) / 1000:.0f} KB")
    print(", ".join(f"{v} {k}" for k, v in count.items()))
    print(sum(p["c"][1] > 35.23 for p in out), "of them north of 35.23 N;", ", ".join(f"{sum(lang in p['n'] for p in out)} with a name in {lang}" for lang in ("en", "el", "tr")))


if __name__ == "__main__":
    main()
