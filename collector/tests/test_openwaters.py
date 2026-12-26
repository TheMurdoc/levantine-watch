"""Run: python collector/tests/test_openwaters.py   (no pytest needed). Made-up ships, no network."""
import os
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import collect  # noqa: E402

for k in ("AIS_CORRIDOR", "AIS_SKIP_SOURCES", "OPENWATERS_TOKEN"):
    os.environ.pop(k, None)
naps = []
collect.time.sleep = naps.append


def ship(mmsi, lat, lon, minutes=5, source="aishub", **more):
    seen = (datetime.now(timezone.utc) - timedelta(minutes=minutes)).strftime("%Y-%m-%dT%H:%M:%SZ")
    return {"type": "Feature", "id": mmsi, "geometry": {"type": "Point", "coordinates": [lon, lat]},
            "properties": {"mmsi": mmsi, "kind": "vessel", "seen": seen, "source": source, "station": source, "msg_type": "PositionReport", **more}}


class Reply:
    def __init__(self, features=(), code=200, text="", **more):
        self.status_code, self.ok, self.text = code, code < 400, text
        self.body = {"attribution": {"aishub": "Open Waters AIS (https://openwaters.io/ais/). AISHub (https://www.aishub.net)"}, "features": list(features),
                     "type": "FeatureCollection", **more}

    def json(self):
        return self.body


asked = []


def serve(*replies):
    """Answer the next requests with these replies, in order; the last one repeats."""
    asked.clear(), naps.clear()
    todo = list(replies)

    def get(url, params=None, headers=None, timeout=None):
        asked.append((url, params, headers))
        r = todo.pop(0) if len(todo) > 1 else todo[0]
        if isinstance(r, Exception):
            raise r
        return r
    collect.requests.get = get


# ---- a normal run
main = Reply([
    ship(209111000, 34.61, 33.02, 3, name="CYPRUS TRADER", type=71, imo=9123456, callsign="5BAA1", length=180, sog=0.1, cog=94.7, heading=95, nav_status=1, destination="LIMASSOL"),
    ship(271222000, 36.70, 34.60, 40, type=30),                       # few details
    ship(209333000, 34.90, 33.60, 75, name="TOO OLD"),
    ship(209444000, 38.50, 33.00, 2, name="OUTSIDE THE BOX"),
    ship(992093001, 34.65, 33.00, 2, name="A BUOY") | {"properties": ship(992093001, 34.65, 33.0)["properties"] | {"kind": "aton"}},
    {"type": "Feature", "geometry": None, "properties": {"mmsi": 209555000, "seen": "yesterday"}},
    ship(209666000, 34.0, 32.0, 30, name="ON THE EDGE", sog=9.0),
])
corridor = Reply([ship(209666000, 34.0, 31.99, 1, name="ON THE EDGE", sog=11.5), ship(228777000, 35.35, 25.90, 58, name="CABLE SHIP", type=33)])
serve(main, corridor)
vessels, status, credits = collect.fetch_vessels()
by = {v["name"]: v for v in vessels}
assert len(asked) == 2 and all(u == "https://ais.openwaters.io/v1/vessels" for u, _, _ in asked)
assert asked[0][1] == {"bbox": "29.0,32.0,37.3,40.2", "kind": "vessel", "max_age": "60m", "max_age_moving": "60m"}, asked[0][1]
assert asked[1][1]["bbox"] == "33.3,23.5,36.2,32.0"
for _, p, _ in asked:                                                 # without a token one request may cover 100 square degrees
    s, w, n, e = map(float, p["bbox"].split(","))
    assert s < n and w < e and (n - s) * (e - w) <= 100
assert "levantine-watch" in asked[0][2]["User-Agent"] and "https://" in asked[0][2]["User-Agent"] and "Authorization" not in asked[0][2]
assert set(by) == {"CYPRUS TRADER", None, "ON THE EDGE", "CABLE SHIP"}, sorted(map(str, by))
t = by["CYPRUS TRADER"]
assert {k: t[k] for k in ("lat", "lon", "mmsi", "imo", "callsign", "type", "type_specific", "length", "sog", "cog", "hdg", "status", "dest", "flag")} == {
    "lat": 34.61, "lon": 33.02, "mmsi": "209111000", "imo": "9123456", "callsign": "5BAA1", "type": "Cargo", "type_specific": "Cargo", "length": 180,
    "sog": 0.1, "cog": 94.7, "hdg": 95, "status": 1, "dest": "LIMASSOL", "flag": "CYP"}, t
assert 2.9 <= t["age_min"] <= 3.2 and t["src"] == "Open Waters AIS. Data: AISHub contributors"
assert by[None]["type"] == "Fishing" and by[None]["flag"] == "TUR" and by[None]["imo"] is None and by[None]["hdg"] is None
assert by["ON THE EDGE"]["sog"] == 11.5                               # in both boxes: the newer report wins
assert not any("_by" in v for v in vessels) and [v["age_min"] for v in vessels] == sorted(v["age_min"] for v in vessels)
assert status == {"name": "Open Waters AIS", "note": "4 ships heard in the last 60 min (aishub 4)", "ok": True, "live": True}, status
assert credits == [{"text": "Ships: Open Waters AIS", "url": "https://openwaters.io/ais/"}, {"text": "Data: AISHub contributors", "url": "https://www.aishub.net"}]

# ---- other suppliers, and leaving one out
mixed = Reply([ship(1, 34.6, 33.0), ship(2, 34.6, 33.1, source="station:ed25519:abc"), ship(3, 34.6, 33.2, source="udp:84a3"),
               ship(4, 34.6, 33.3, source="newfeed")], attribution={"newfeed": "New feed, CC BY"})
serve(mixed, Reply())
vessels, status, credits = collect.fetch_vessels()
assert len(vessels) == 4 and [c["text"] for c in credits].count("Contains information from the Open Waters AIS volunteer database, ODbL 1.0") == 1
assert {"Data: AISHub contributors", "New feed, CC BY"} < {c["text"] for c in credits}
os.environ["AIS_SKIP_SOURCES"] = " aishub , newfeed"
serve(mixed, Reply())
vessels, status, credits = collect.fetch_vessels()
assert {v["mmsi"] for v in vessels} == {"2", "3"} and not any("AISHub" in c["text"] for c in credits)
os.environ.pop("AIS_SKIP_SOURCES")

# ---- trouble
serve(Reply(code=503, text="busy"), Reply(code=503), main, corridor)   # recovers on the third try
vessels, status, _ = collect.fetch_vessels()
assert len(vessels) == 4 and status["ok"] and naps == [3, 10] and len(asked) == 4
serve(collect.requests.ConnectionError("x"))
vessels, status, credits = collect.fetch_vessels()
assert vessels is None and not status["ok"] and credits == [] and "ConnectionError" in status["note"] and len(asked) == 6, (status, len(asked))
serve(Reply(code=401, text="unknown token"))
os.environ["OPENWATERS_TOKEN"] = "made-up-token"
vessels, status, _ = collect.fetch_vessels()
assert vessels is None and naps == [] and len(asked) == 2 and "HTTP 401 unknown token" in status["note"]   # no point in asking again
assert asked[0][2]["Authorization"] == "Bearer made-up-token" and "made-up-token" not in str(status)
os.environ.pop("OPENWATERS_TOKEN")
serve(main, Reply(code=400, text="bbox=..."))                          # one box fails, the other is still shown
vessels, status, _ = collect.fetch_vessels()
assert len(vessels) == 3 and status["ok"] and "HTTP 400" in status["note"]
serve(Reply([ship(209111000, 34.6, 33.0)], truncated=True), Reply())
assert "cut its list" in collect.fetch_vessels()[1]["note"]
serve(Reply(), Reply())
assert collect.fetch_vessels()[0] == []                                # an empty sea is an answer, not an error

# ---- the credit reaches the page
page = (Path(__file__).resolve().parents[2] / "index.html").read_text(encoding="utf-8")
assert page.count('id="map-credit"') == 1 and page.count('id="vs-credit"') == 1 and "data.ais_credits = j.ais_credits" in page
print("open waters ok")
