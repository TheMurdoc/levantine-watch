#!/usr/bin/env python3
"""tools/nature.py on a made-up island, and the two files that it made for the real one. Nothing reaches the internet: python3 tests/cyprus-3d/nature-test.py"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools"))
import nature  # noqa: E402


def node(i, lon, lat, **tags):
    return {"type": "node", "id": i, "lon": lon, "lat": lat, "tags": tags}


def way(i, ring, **tags):
    lons, lats = [p[0] for p in ring], [p[1] for p in ring]
    return {"type": "way", "id": i, "bounds": {"minlon": min(lons), "maxlon": max(lons), "minlat": min(lats), "maxlat": max(lats)}, "geometry": [{"lon": x, "lat": y} for x, y in ring], "tags": tags}


def square(lon, lat, half):
    return [(lon - half, lat - half), (lon + half, lat - half), (lon + half, lat + half), (lon - half, lat + half), (lon - half, lat - half)]


WIND = {"power": "generator", "generator:source": "wind"}
ANSWER = {"osm3s": {"timestamp_osm_base": "made up"}, "elements": [
    node(1, 33.0, 34.9, **WIND, name="T1", **{"height:hub": "85 m", "rotor:diameter": "82,3", "generator:output:electricity": "1.5 MW", "manufacturer": "Maker", "model": "M", "start_date": "2012"}),
    node(2, 33.01, 34.9, **WIND, **{"generator:output:electricity": "2000 kW"}),
    node(3, 33.02, 34.9, **WIND, name="In the camp", **{"generator:output:electricity": "4MW"}),               # on military land
    node(4, 33.5, 34.9, **{"power": "generator", "generator:source": "solar"}),                                # not wind
    node(5, 31.0, 34.9, **WIND),                                                                                # not on the island
    {"type": "relation", "id": 50, "tags": {"type": "site", "site": "wind_farm", "name": "Made-up farm"}, "members": [{"type": "node", "ref": 1, "role": ""}, {"type": "node", "ref": 2, "role": ""}, {"type": "node", "ref": 3, "role": ""}]},
    {"type": "relation", "id": 51, "tags": {"type": "site", "power": "plant", "plant:source": "wind", "name": "Made-up wind farm"}, "members": [{"type": "node", "ref": 1, "role": ""}]},
    way(60, square(33.02, 34.9, .002), landuse="military", name="Camp Secret"),
    node(61, 33.3, 34.6, military="checkpoint", name="Post Nine"),
    node(10, 33.1, 34.6, man_made="lighthouse", name="Ákra", **{"name:en": "Cape Made-up", "name:el": "Ακρωτήρι", "name:tr": "Burun", "height": "23", "wikidata": "Q1", "seamark:light:character": "Fl", "seamark:light:group": "3",
         "seamark:light:period": "15", "seamark:light:sequence": "0.5+(1.5)+0.5+(1.5)+0.5+(10.5)", "seamark:light:colour": "white", "seamark:light:height": "20", "seamark:light:range": "13"}),
    node(11, 33.2, 34.6, man_made="lighthouse", **{"seamark:name": "West Mole", "seamark:light:1:character": "Fl", "seamark:light:1:group": "2", "seamark:light:1:period": "15", "seamark:light:1:colour": "red"}),
    node(12, 33.3002, 34.6001, man_made="lighthouse", name="Post Nine Light", wikidata="Q2", **{"seamark:light:character": "Q", "seamark:light:colour": "green"}),      # 21 m from a military point
    way(13, square(33.4, 34.6, .0001), man_made="lighthouse", building="yes", name="Marina"),                   # an outline, and no light in OpenStreetMap
    way(14, square(33.02, 34.901, .0001), man_made="lighthouse", name="Camp Light", **{"seamark:light:character": "Iso", "seamark:light:period": "4"}),      # inside the camp
    node(15, 33.45, 34.6, man_made="lighthouse", fixme="FL.R.4s6m5M"),                                           # a note of a mapper is not a rhythm
    node(16, 33.46, 34.6, man_made="lighthouse", **{"seamark:light:character": "F"}),                           # a fixed light
]}


def main():
    # A partial Overpass answer can contain every light but omit the land that must hide its name.
    try:
        nature.make({**ANSWER, "remark": "runtime error: Query timed out"})
    except ValueError:
        pass
    else:
        raise AssertionError("accepted partial Overpass results")
    edge = way(99, square(33, 35, .01), landuse="military")
    for x, y in square(33, 35, .01):
        assert nature.bare_ground([edge])(x, y), "unprotected boundary"
    assert nature.kilowatts("1500000 W") == 1500, "watts treated as kW"
    assert nature.rhythm({"seamark:light:sequence": "1+(4)"})[1] == [1, 4], "lost explicit sequence"
    for group in ("0", "99999999999999999999"):
        assert nature.rhythm({"seamark:light:character": "Fl", "seamark:light:group": group, "seamark:light:period": "5"})[1] is None
    turbines, lights = nature.make(ANSWER)
    by = {x.get("osm"): x for x in turbines + lights}
    assert len(turbines) == 3 and len(lights) == 7, (len(turbines), len(lights))
    assert by["node/1"] == {"c": [33.0, 34.9], "n": "T1", "farm": "Made-up wind farm", "hub": 85, "rotor": 82.3, "kw": 1500, "make": "Maker", "model": "M", "since": "2012", "osm": "node/1"}, by["node/1"]      # the relation that is a power plant names the farm
    assert by["node/2"] == {"c": [33.01, 34.9], "n": "", "farm": "Made-up farm", "kw": 2000, "osm": "node/2"}, by["node/2"]                # no size: none is made up
    camp = [x for x in turbines if x.get("bare")]
    assert camp == [{"c": [33.02, 34.9], "n": "", "kw": 4000, "bare": 1}], camp                                  # on military land: its place and its power, nothing else
    cape = by["node/10"]
    assert cape["n"] == "Cape Made-up" and cape["names"] == {"el": "Ακρωτήρι", "tr": "Burun"} and cape["h"] == 23 and cape["lh"] == 20 and cape["range"] == 13 and cape["wikidata"] == "Q1", cape
    assert cape["ch"] == "Fl(3) 15s" and cape["s"] == [0.5, 1.5, 0.5, 1.5, 0.5, 10.5] and "sg" not in cape and "b" not in cape, cape
    mole = by["node/11"]
    assert mole["n"] == "West Mole" and mole["col"] == "red" and mole["ch"] == "Fl(2) 15s" and mole["s"] == [1, 2, 1, 11] and mole["sg"] == 1, mole      # two flashes in 15 seconds are OpenStreetMap's, their length is ours
    assert by["way/13"] == {"c": [33.4, 34.6], "n": "Marina", "b": 1, "osm": "way/13"}, by["way/13"]
    assert by["node/15"] == {"c": [33.45, 34.6], "n": "", "osm": "node/15"} and by["node/16"]["ch"] == "F" and "s" not in by["node/16"]
    bare = sorted((x for x in lights if x.get("bare")), key=lambda x: x["c"])
    assert bare == [{"c": [33.02, 34.901], "n": "", "ch": "Iso 4s", "s": [2, 2], "sg": 1, "b": 1, "bare": 1}, {"c": [33.3002, 34.6001], "n": "", "col": "green", "ch": "Q", "s": [0.3, 0.7], "sg": 1, "bare": 1}], bare
    text = json.dumps([turbines, lights], ensure_ascii=False)
    assert not any(w in text for w in ("Camp", "Secret", "Post Nine", "Q2", "military", "way/14", "node/12", "node/3")), "a word about a military place"
    for sequence, want in (("0.5+(4.5)", [0.5, 4.5]), ("1.5+(13.5)", [1.5, 13.5]), ("(2)+1+(2)", [0, 2, 1, 2]), ("0.3+0.2+(1)", [0.5, 1])):
        got = nature.rhythm({"seamark:light:character": "Fl", "seamark:light:sequence": sequence})
        assert got[1] == want and got[2] is False, (sequence, got)
    assert nature.rhythm({"seamark:light:character": "Fl", "seamark:light:period": "3"}) == ("Fl 3s", [0.75, 2.25], True)
    assert nature.rhythm({}) == (None, None, False) and nature.kilowatts("0.8 MW") == 800 and nature.kilowatts("about") is None and nature.number("82.3 m") == 82.3

    # the files in the repository: what the page and the task ask of them
    T = json.loads((ROOT / "3d/turbines.json").read_text(encoding="utf-8"))
    L = json.loads((ROOT / "3d/lighthouses.json").read_text(encoding="utf-8"))
    assert len(T) >= 50 and len(L) >= 4, (len(T), len(L))
    for x in T + L:
        assert 32.2 < x["c"][0] < 34.7 and 34.5 < x["c"][1] < 35.75 and isinstance(x["n"], str), x
        assert not x.get("bare") or not (x["n"] or x.get("osm") or x.get("wikidata") or x.get("names") or x.get("farm")), x
        if "s" in x:
            assert len(x["s"]) % 2 == 0 and all(v >= 0 for v in x["s"]) and 1 <= sum(x["s"]) <= 60, x
    assert len({tuple(x["c"]) for x in T}) == len(T), "a turbine twice"
    print(f"nature: {len(turbines)} made-up turbines and {len(lights)} made-up lighthouses as expected; the files hold {len(T)} turbines and {len(L)} lighthouses")


if __name__ == "__main__":
    main()
