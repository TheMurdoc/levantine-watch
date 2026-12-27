"""Run: python collector/tests/test_buses.py   Bus timetables from made-up GTFS zips: a normal trip, one after midnight, a Sunday, exceptions, the
change of the clocks, broken zips, and a week of runs of the collector without the network.

The finished files of the made-up timetables are also what the page is tested on: tests/cyprus-3d/buses.json. This test fails when the collector
no longer makes exactly that file. After a wanted change, write it anew:  python collector/tests/test_buses.py --write
"""
import io
import json
import sys
import tempfile
import zipfile
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import buses  # noqa: E402

buses.log = lambda *a: None

ROOT = Path(__file__).resolve().parents[2]
SAMPLE = ROOT / "tests/cyprus-3d/buses.json"
CY = ZoneInfo("Asia/Nicosia")


def at(text):
    return datetime.fromisoformat(text).replace(tzinfo=CY)


def table(head, *rows):
    return "\ufeff" + head + "\r\n" + "".join(",".join(f'"{v}"' if "," in str(v) else str(v) for v in r) + "\r\n" for r in rows)


def pack(files, path=""):
    raw = io.BytesIO()
    with zipfile.ZipFile(raw, "w", zipfile.ZIP_DEFLATED) as z:
        for name, text in files.items():
            z.writestr(path + name, text)
    return raw.getvalue()


# March 2027. The clocks of Cyprus go forward on Sunday 28 March 2027 at 03:00. Thursday 25 March is a public holiday.
STOPS = [("A", "101", "Alpha Square", "35.17", "33.36"), ("B", "102", "Beta <b>Street</b>\u202e", "35.17", "33.37"), ("C", "103", "Gamma Avenue", "35.17", "33.38"), ("D", "104", "Delta Station", "35.18", "33.38"),
         ("Z", "999", "Munich", "48.1", "11.5"), ("U", "105", "Unused", "35.2", "33.4")]
DEMO = {
    "agency.txt": table("agency_id,agency_name,agency_url,agency_timezone", (1, "Demo Buses", "https://buses.example/", "Asia/Nicosia")),
    "feed_info.txt": table("feed_publisher_name,feed_publisher_url,feed_lang,feed_start_date,feed_end_date,feed_version", ("Somebody", "https://x.example", "en", "20270301", "20270331", "DEMO1")),
    "routes.txt": table("route_id,agency_id,route_short_name,route_long_name,route_desc,route_type,route_color,route_text_color",
                        ("R1", 1, "7", "Alpha - Delta", "", 3, "0000FF", "FFFFFF"), ("R2", 1, "7", "Delta - Alpha", "", 3, "0000FF", "FFFFFF"), ("R3", 1, "N1", "Night line", "", 3, "red", ""), ("R4", 1, "99", "Never runs", "", 3, "", "")),
    "stops.txt": table("stop_id,stop_code,stop_name,stop_desc,stop_lat,stop_lon", *[(i, c, n, "", lat, lon) for i, c, n, lat, lon in STOPS]),
    "translations.txt": table("table_name,field_name,language,translation,record_id", ("stops", "stop_name", "el", "Πλατεία Άλφα", "A"), ("stops", "stop_name", "el", "Gamma Avenue", "C"), ("routes", "route_long_name", "el", "Άλφα", "R1")),
    "calendar.txt": table("service_id,monday,tuesday,wednesday,thursday,friday,saturday,sunday,start_date,end_date",
                          ("WK", 1, 1, 1, 1, 1, 0, 0, "20270301", "20270331"), ("SAT", 0, 0, 0, 0, 0, 1, 0, "20270301", "20270331"), ("SUN", 0, 0, 0, 0, 0, 0, 1, "20270301", "20270331")),
    "calendar_dates.txt": table("service_id,date,exception_type", ("WK", "20270325", 2), ("SUN", "20270325", 1), ("GONE", "20270310", 2), ("WK", "nonsense", 1)),
    "trips.txt": table("route_id,service_id,trip_id,trip_headsign,shape_id",
                       ("R1", "WK", "T1", "Delta", "S1"), ("R1", "WK", "T2", "Delta", "S1"), ("R3", "SAT", "T3", "Delta Station Nor", "S1"), ("R2", "SUN", "T4", "Alpha", ""),
                       ("R1", "NOSUCH", "T5", "x", "S1"), ("R1", "WK", "T6", "one stop", "S1"), ("R1", "WK", "T7", "backwards", "S1"), ("R9", "WK", "T8", "no route", "S1")),
    # written out of order on purpose; B and C share a minute, as in the real feeds
    "stop_times.txt": table("trip_id,arrival_time,departure_time,stop_id,stop_sequence",
                            ("T1", "08:10:00", "08:10:00", "D", 4), ("T1", "08:00:00", "08:00:00", "A", 1), ("T1", "08:05:00", "08:05:00", "B", 2), ("T1", "08:05:00", "08:05:00", "C", 3),
                            ("T2", "09:01:00", "09:01:00", "A", 1), ("T2", "09:06:00", "09:06:00", "B", 2), ("T2", "09:06:00", "09:06:00", "C", 3), ("T2", "09:11:00", "09:11:00", "D", 4), ("T2", "09:31:00", "09:31:00", "Z", 5),
                            ("T3", "23:50:00", "23:50:00", "A", 1), ("T3", "24:10:00", "24:10:00", "C", 2), ("T3", "24:20:00", "24:20:00", "D", 3),
                            ("T4", "10:00:00", "10:00:00", "D", 1), ("T4", "10:10:00", "10:10:00", "A", 2),
                            ("T5", "08:00:00", "08:00:00", "A", 1), ("T5", "08:10:00", "08:10:00", "D", 2), ("T6", "08:00:00", "08:00:00", "A", 1),
                            ("T7", "08:00:00", "08:00:00", "A", 1), ("T7", "07:00:00", "07:00:00", "D", 2), ("T8", "08:00:00", "08:00:00", "A", 1), ("T8", "08:10:00", "08:10:00", "D", 2)),
    # along the street from A to C, then north to D, with points that a simplified shape does not need
    "shapes.txt": table("shape_id,shape_pt_lat,shape_pt_lon,shape_pt_sequence", *[("S1", lat, lon, n) for n, (lat, lon) in enumerate(
        [(35.17, 33.36), (35.170001, 33.362), (35.17, 33.365), (35.17, 33.37), (35.169999, 33.375), (35.17, 33.38), (35.175, 33.380001), (35.18, 33.38)])]),
}
# a second operator at stop B, and one whose timetable has run out
OTHER = {**DEMO, "agency.txt": table("agency_id,agency_name,agency_url,agency_timezone", (2, "Other Buses", "javascript:alert(1)", "Mars/Nowhere")),
         "routes.txt": table("route_id,route_short_name,route_long_name,route_type,route_color,route_text_color", ("X", "20", "Beta - Delta", 3, "00AA00", "000000")),
         "calendar.txt": table("service_id,monday,tuesday,wednesday,thursday,friday,saturday,sunday,start_date,end_date", ("ALL", 1, 1, 1, 1, 1, 1, 1, "20270301", "20270331")),
         "calendar_dates.txt": table("service_id,date,exception_type"),
         "trips.txt": table("route_id,service_id,trip_id,trip_headsign,shape_id", ("X", "ALL", "O1", "Delta Station, the long way round", ""), ("X", "ALL", "O2", "Delta Station, the long way round", "")),
         "stop_times.txt": table("trip_id,arrival_time,departure_time,stop_id,stop_sequence", ("O1", "08:03:00", "08:03:00", "B", 1), ("O1", "08:20:00", "08:20:00", "D", 2), ("O2", "8:07:30", "8:07:30", "B", 1), ("O2", "08:24:30", "08:24:30", "D", 2))}
OLD = {k: v.replace("20270331", "20270228").replace("202703", "202702") for k, v in DEMO.items()}

# ---- what the collector makes of it
body, entry = buses.build(pack(DEMO), "demo")
d = json.loads(body)
assert (d["zone"], d["from"], d["to"], d["unit"]) == ("Asia/Nicosia", "2027-03-01", "2027-03-31", 60)
assert d["stops"] == [["A", "101", "Alpha Square", 33.36, 35.17, "Πλατεία Άλφα"], ["B", "102", "Beta <b>Street</b>", 33.37, 35.17], ["C", "103", "Gamma Avenue", 33.38, 35.17], ["D", "104", "Delta Station", 33.38, 35.18]], d["stops"]
assert d["routes"] == [["7", "Alpha - Delta", "0000FF", "FFFFFF"], ["N1", "Night line", "8899AA", "FFFFFF"], ["7", "Delta - Alpha", "0000FF", "FFFFFF"]], d["routes"]
assert [buses.decode(s) for s in d["shapes"]] == [[(3336000, 3517000), (3338000, 3517000), (3338000, 3518000)], [(3338000, 3518000), (3336000, 3517000)]], "a shape keeps its corners only; a trip without one goes straight"
week = lambda days: "".join("1" if n in days else "0" for n in range(1, 32))
weekdays = {n for n in range(1, 32) if n % 7 not in (6, 0)}                     # 1 March 2027 is a Monday
assert d["services"] == [week(weekdays - {25}), week({6, 13, 20, 27}), week({7, 14, 21, 28, 25})], "Monday to Friday without the holiday; Saturdays; Sundays and the holiday"
assert d["patterns"] == [[0, 0, "Delta", [0, 1, 2, 3], [0, 912, 1824, 2937]], [1, 0, "", [0, 2, 3], [0, 1824, 2937]], [2, 1, "Alpha", [3, 0], [0, 2137]]], d["patterns"]
assert d["patterns"][1][2] == "", "a headsign of 17 characters was cut by the publisher: the last stop says where the bus goes"
assert d["times"] == [[0, [5, 0, 5]], [1, [20, 10]], [2, [10]]] and d["trips"] == [[0, 0, [480, 541]], [1, 1, [1430]], [2, 2, [600]]], "T2 lost its stop in Munich and is T1 an hour and a minute later"
assert entry["lines"] == [{"n": "7", "names": ["Alpha - Delta", "Delta - Alpha"], "c": "0000FF", "t": "FFFFFF", "box": [33.36, 35.17, 33.38, 35.18]}, {"n": "N1", "names": ["Night line"], "c": "8899AA", "t": "FFFFFF", "box": [33.36, 35.17, 33.38, 35.18]}]
assert (entry["own"], entry["url"], entry["version"], entry["stops"], entry["trips"], entry["bytes"], entry["box"]) == ("Demo Buses", "https://buses.example/", "DEMO1", 4, 4, len(body), [33.36, 35.17, 33.38, 35.18])

lines = lambda when: [(b["line"], b["to"], b["next"], b["at"]) for b in buses.running(d, at(when))]
# a normal trip
assert lines("2027-03-01 08:02:30") == [("7", "Delta", "Beta <b>Street</b>", "08:05")] and lines("2027-03-01 08:05:00") == [("7", "Delta", "Beta <b>Street</b>", "08:05")]
assert lines("2027-03-01 08:07") == [("7", "Delta", "Delta Station", "08:10")] and lines("2027-03-01 08:10:01") == [] and lines("2027-03-01 07:59:59") == []
assert lines("2027-03-06 08:02") == [], "not on a Saturday"
# after midnight: 24:10 belongs to the day before
assert lines("2027-03-06 23:55") == [("N1", "Delta Station", "Gamma Avenue", "00:10")]
assert lines("2027-03-07 00:15") == [("N1", "Delta Station", "Delta Station", "00:20")], "ten past midnight on Sunday is Saturday's bus"
assert lines("2027-03-06 00:15") == [] and lines("2027-03-08 00:15") == [], "Friday and Sunday have no night bus"
assert buses.departures(d, "C", at("2027-03-07 00:05")) == [("2027-03-07 00:10", "N1", "Delta Station"), ("2027-03-08 08:05", "7", "Delta"), ("2027-03-08 09:06", "7", "Delta"), ("2027-03-09 08:05", "7", "Delta"), ("2027-03-09 09:06", "7", "Delta")]
assert buses.departures(d, "D", at("2027-03-06 12:00")) == [(f"2027-03-{day:02} 10:00", "7", "Alpha") for day in (7, 14, 21, 25, 28)], "five departures, never terminal arrivals"
# a Sunday
assert lines("2027-03-07 10:05") == [("7", "Alpha", "Alpha Square", "10:10")] and lines("2027-03-08 10:05") == [] and lines("2027-03-07 08:02") == []
# exceptions: the holiday runs as a Sunday
assert lines("2027-03-25 08:02") == [] and lines("2027-03-25 10:05") == [("7", "Alpha", "Alpha Square", "10:10")] and lines("2027-03-24 08:02") != [] and lines("2027-03-26 08:02") != []
assert buses.departures(d, "A", at("2027-03-24 09:01:01")) == [("2027-03-26 08:00", "7", "Delta"), ("2027-03-26 09:01", "7", "Delta"), ("2027-03-27 23:50", "N1", "Delta Station"), ("2027-03-29 08:00", "7", "Delta"), ("2027-03-29 09:01", "7", "Delta")], "over the holiday and the weekend"
assert buses.departures(d, "A", at("2027-03-24 09:01"))[0] == ("2027-03-24 09:01", "7", "Delta") and buses.departures(d, "A", at("2027-03-30 09:02"), 9) == [("2027-03-31 08:00", "7", "Delta"), ("2027-03-31 09:01", "7", "Delta")]
# local time, also when the clocks change: 08:00 is 06:00 UTC in winter and 05:00 UTC in summer
utc = lambda text: datetime.fromisoformat(text + "+00:00")
assert len(buses.running(d, utc("2027-03-26 06:02"))) == 1 and buses.running(d, utc("2027-03-29 05:02"))[0]["start"] == "08:00" and buses.running(d, utc("2027-03-26 05:02")) == []
assert lines("2027-03-28 00:15") == [("N1", "Delta Station", "Delta Station", "00:20")] and len(buses.running(d, utc("2027-03-27 22:15"))) == 1, "the night bus before the change"
assert len(buses.running(d, utc("2027-03-28 07:05"))) == 1 and buses.running(d, utc("2027-03-28 08:05")) == [], "Sunday's bus at 10:00 summer time"
assert lines("2027-04-01 08:02") == [] and lines("2027-02-26 08:02") == [], "outside the dates covered"
spring = {**d, "trips": [[2, 2, [30]]]}
assert buses.running(spring, at("2027-03-27 23:35")), "Sunday 00:30 GTFS is Saturday 23:30 on the spring change"
s = buses.summary(d)
assert (s["lines"], s["routes"], s["stops"], s["trips_in_file"], s["busiest"], s["on_the_road_then"]) == (2, 3, 4, 4, "Mon 01 Mar 2027, 08:00 to 09:00", 1), s

# ---- seconds, another operator, a zone that does not exist
o = json.loads(buses.build(pack(OTHER), "other")[0])
assert o["unit"] == 30 and o["trips"] == [[0, 0, [966, 975]]] and o["zone"] == "Asia/Nicosia" and buses.build(pack(OTHER), "other")[1]["url"] == ""
assert buses.departures(o, "B", at("2027-03-01 08:04"), 2) == [("2027-03-01 08:07", "20", "Delta Station, the long way round"), ("2027-03-02 08:03", "20", "Delta Station, the long way round")] and o["times"] == [[0, [34]]]

# ---- stops along a shape that passes the same place twice
out_and_back = [(0, 0), (1000, 0), (1000, 10), (0, 10)]
assert buses.along(out_and_back, [(100, 5), (900, 5), (500, 5), (100, 5)]) == [100, 900, 1510, 1910], "the second visit lies on the way back"
assert buses.along([(0, 0), (1000, 0)], [(500, 3), (200, 3), (800, 3)]) == [500, 500, 800], "never backwards"
assert buses.decode(buses.encode([(-12020000, 3850000), (-12095000, 4070000), (-12645300, 4325200)])) == [(-12020000, 3850000), (-12095000, 4070000), (-12645300, 4325200)]
assert buses.encode([(-12020000, 3850000), (-12095000, 4070000), (-12645300, 4325200)]) == "_p~iF~ps|U_ulLnnqC_mqNvxq`@", "Google's own example"

# ---- zips that are broken or mean harm
for label in ("Example Military Camp", "Στρατόπεδο Δοκιμή", "Örnek Askeri Üs", "Example Air Base", "Örnek Askeri Üssü"):
    masked = json.loads(buses.build(pack({**DEMO, "stops.txt": DEMO["stops.txt"].replace("Alpha Square", label)}), "demo")[0])
    assert masked["stops"][0] == ["A", "101", "Stop 101", 33.36, 35.17], "no military site names in labels or translations"
translated = {**DEMO, "translations.txt": DEMO["translations.txt"].replace("Πλατεία Άλφα", "Στρατόπεδο Δοκιμή")}
assert json.loads(buses.build(pack(translated), "demo")[0])["stops"][0][2] == "Stop 101"

def fails(raw, word):
    try:
        buses.build(raw, "x")
    except Exception as e:
        assert word in f"{e.__class__.__name__} {e}", f"{e.__class__.__name__} {e}"
        return True
    raise AssertionError("this zip should have failed: " + word)

good = pack(DEMO)
fails(b"<html>Service unavailable</html>", "BadZipFile")
fails(good[:len(good) // 2], "BadZipFile")
fails(b"", "BadZipFile")
fails(pack({k: v for k, v in DEMO.items() if k != "stop_times.txt"}), "no stop_times.txt")
fails(pack({k: v for k, v in DEMO.items() if not k.startswith("calendar")}), "no calendar")
fails(pack({**DEMO, "trips.txt": table("route_id,service_id,trip_id")}), "no trip")
fails(pack({**DEMO, "stop_times.txt": "trip_id,departure_time\n\"T1,08:00:00\n" + "x" * 200_000}), "Error")
fails(b"PK" + b"\0" * (buses.MAX_ZIP + 1), "too large")
small, buses.MAX_UNPACKED = buses.MAX_UNPACKED, 2_000                          # a zip says in its list how large each file is when unpacked, and zipfile reads no more than that
fails(good, "too large when unpacked")
buses.MAX_UNPACKED = small
rows, buses.MAX_ROWS = buses.MAX_ROWS, 5
fails(good, "too many rows")
buses.MAX_ROWS = rows
# names with paths in them: only the last part counts, and nothing is written anywhere
with tempfile.TemporaryDirectory() as tmp:
    import os
    here = os.getcwd()
    os.chdir(tmp)
    try:
        for path in ("../../../", "/etc/", "C:\\evil\\", "deep/er/"):
            assert json.loads(buses.build(pack(DEMO, path), "demo")[0]) == d, path
        assert os.listdir(tmp) == [] and not (Path(tmp).parent / "stops.txt").exists()
    finally:
        os.chdir(here)
other_names = pack({**DEMO, "evil.exe": "x", "STOPS.TXT.bak": "x", "x/": ""})
assert json.loads(buses.build(other_names, "demo")[0]) == d
assert buses._plain("a\x00b\r\n c\u202e\u2066d " + "e" * 200) == "a b c d " + "e" * 82 and buses._colour("#12ab3F", "x") == "12AB3F" and buses._colour("url(x)", "8899AA") == "8899AA"
# a file that would be too large gives up detail first, then fails
assert buses.build(pack(DEMO), "demo", len(body) - 1)[1]["greek"] is False
fails_small = False
try:
    buses.build(pack(DEMO), "demo", 300)
except ValueError as e:
    fails_small = "does not fit" in str(e)
assert fails_small

# ---- runs of the collector: a week, the site, failures. Nothing here reaches the network.
ZIPS = {9: pack(DEMO), 5: pack(OTHER), 11: pack(OLD)}                          # NPT, Intercity and Pame Express answer; the others do not
T0 = at("2027-03-01 03:00").timestamp()


class World:
    def __init__(self):
        self.site, self.asked, self.zips = {}, [], dict(ZIPS)

    def get(self, url, most, timeout=0):
        self.asked.append(url)
        if url.startswith("https://site.example/data/buses/"):
            if url.rsplit("/", 1)[1] not in self.site:
                raise ValueError("404")
            return self.site[url.rsplit("/", 1)[1]]
        number = int(url.split("%5C")[1].split("_")[0])
        assert url == buses.ZIP.format(number) and most == buses.MAX_ZIP
        if number not in self.zips:
            raise TimeoutError("timed out")
        return self.zips[number]

    def run(self, state, now, publish=True):
        """One run from an empty folder, as on GitHub. What it wrote becomes the site."""
        self.asked = []
        with tempfile.TemporaryDirectory() as out:
            _, status = buses.fetch_buses(state, Path(out), "https://site.example/", self.get, now)
            files = {f.name: f.read_bytes() for f in (Path(out) / "buses").iterdir()}
        if publish:
            self.site = files
        return status, files, [u for u in self.asked if "motionbuscard" in u]


w, state = World(), {}
def outage():
    world, memory = World(), {}
    world.zips = {n: good for _, n, _, _ in buses.OPERATORS}
    _, original, _ = world.run(memory, T0)
    world.site = {**original, "npt.json": original["npt.json"].replace(b"Alpha Square", b"RAF Example1")}
    _, sanitized, _ = world.run({}, T0 + 600, publish=False)
    assert json.loads(sanitized["npt.json"])["stops"][0][2] == "Stop 101", "also scrub retained labels"
    world.site = {k: v.replace(b"Alpha - Delta", b"Military Camp").replace(b'"Delta"', b'"RAF X"') for k, v in original.items()}
    _, sanitized, _ = world.run({}, T0 + 600, publish=False)
    assert b"Military Camp" not in sanitized["index.json"], "also scrub retained search aliases"
    assert b"Military Camp" not in sanitized["npt.json"] and b"RAF X" not in sanitized["npt.json"], "also scrub retained routes and headsigns"
    broken = json.loads(original["index.json"])
    broken["operators"][0].pop("got")
    world.site = {**original, "index.json": buses.dumps(broken)}
    assert world.run(memory, T0 + 1200, publish=False)[1]["npt.json"] == original["npt.json"]
    world.site = original
    _, _, requests = world.run({}, T0 + 7200, publish=False)
    assert not requests, "lost state: use the dates in the published index"
    world.site, world.zips = {}, {}
    status, recovered, requests = world.run(json.loads(json.dumps(memory)), T0 + 7200)
    assert not requests and not status["ok"]
    assert all(recovered.get(k) == v for k, v in original.items() if k != "index.json")
    assert world.run(memory, T0 + 7800)[0]["ok"]

outage()
def silent_publisher():
    world, memory, waits = World(), {}, []
    world.zips = {n: good for _, n, _, _ in buses.OPERATORS}
    _, original, _ = world.run(memory, T0)
    def silent(url, most, timeout):
        waits.append(timeout)
        raise TimeoutError("no answer")
    world.get = silent
    _, recovered, _ = world.run(memory, T0 + buses.WEEK)
    assert recovered["npt.json"] == original["npt.json"]
    assert sum(waits) < 600, f"sequential waits alone exceed live.yml timeout: {sum(waits)} seconds"

silent_publisher()
status, first, zips = w.run(state, T0)
assert sorted(first) == ["index.json", "intercity.json", "npt.json", "pame.json"] and len(zips) == 7 and not status["ok"]
assert status["note"].startswith("3 of 7 operators, 5 lines, 0.0 MB, valid to 2027-03-31; new today: NPT, Intercity Buses, Pame Express; RUN OUT: Pame Express; EMEL: new timetable failed (TimeoutError"), status["note"]
index = json.loads(first["index.json"])
assert [(e["key"], e["name"], e["area"], e["to"], e["got"], e["bytes"]) for e in index["operators"]] == [("npt", "NPT", "Nicosia", "2027-03-31", "2027-03-01T01:00:00Z", len(first["npt.json"])),
    ("intercity", "Intercity Buses", "between the towns", "2027-03-31", "2027-03-01T01:00:00Z", len(first["intercity.json"])), ("pame", "Pame Express", "Nicosia, park and ride", "2027-02-28", "2027-03-01T01:00:00Z", len(first["pame.json"]))]
assert index["licence"] == "CC BY 4.0" and index["made"] == "2027-03-01T01:00:00Z" and json.loads(first["npt.json"]) == {**d, "key": "npt"}
json.dumps(state)
# ten minutes later, from an empty folder: everything comes from the site
status, again, zips = w.run(state, T0 + 600)
assert zips == [] and {k: v for k, v in again.items() if k != "index.json"} == {k: v for k, v in first.items() if k != "index.json"} and json.loads(again["index.json"])["operators"] == index["operators"]
status, _, zips = w.run(state, T0 + 3700)
assert not zips, "even a failed request waits a week"
# six days later: still no download. After a week: one download each, and a new timetable replaces the old one
assert not w.run(state, T0 + 6 * 86400 + 80000)[2]
w.zips[9] = pack({**DEMO, "feed_info.txt": DEMO["feed_info.txt"].replace("DEMO1", "DEMO2")})
status, later, zips = w.run(state, T0 + 7 * 86400)
assert len(zips) == 7 and json.loads(later["index.json"])["operators"][0]["version"] == "DEMO2" and json.loads(later["index.json"])["operators"][0]["got"] == "2027-03-08T01:00:00Z"
# a week later every download fails or brings rubbish: the buses that were there stay
w.zips = {9: b"<html>Sorry</html>", 5: good[:500]}
status, kept, zips = w.run(state, T0 + 14 * 86400)
assert len(zips) == 7 and {k: v for k, v in kept.items() if k != "index.json"} == {k: v for k, v in later.items() if k != "index.json"} and not status["ok"], "a failed download removed buses"
assert "NPT: new timetable failed (BadZipFile" in status["note"] and "Intercity Buses: new timetable failed (BadZipFile" in status["note"] and "Pame Express: new timetable failed (TimeoutError" in status["note"]
assert json.loads(kept["index.json"])["operators"][0]["got"] == "2027-03-08T01:00:00Z", "the age of what is shown is the age of the last good download"
assert w.run(state, T0 + 14 * 86400 + 600)[2] == [] and not w.run(state, T0 + 15 * 86400 + 600)[2]
assert not w.run({}, T0 + 15 * 86400 + 600, publish=False)[2], "losing state after an outage must not retry all seven ZIPs"
# the site is gone for one run: publish the state backup
site, w.site = w.site, {}
status, none, zips = w.run(state, T0 + 15 * 86400 + 1200, publish=False)
assert json.loads(none["index.json"])["operators"] == json.loads(kept["index.json"])["operators"]
assert not status["ok"] and not zips
w.site = site
assert sorted(w.run(state, T0 + 15 * 86400 + 1800)[1]) == sorted(kept)
# the site holds rubbish: not passed on
w.site = {**site, "npt.json": b"{\"key\":\"emel\"}", "intercity.json": b"x" * (buses.MAX_OPERATOR + 1)}
status, cleaned, _ = w.run(state, T0 + 15 * 86400 + 2400, publish=False)
assert all(cleaned[k] == v for k, v in kept.items() if k != "index.json") and "NPT: file of the last run failed" in status["note"]
# a folder that was kept (a run by hand): no site is needed
with tempfile.TemporaryDirectory() as out:
    w.zips, state2 = dict(ZIPS), {}
    buses.fetch_buses(state2, Path(out), "", w.get, T0)
    w.zips, w.asked = {}, []
    _, status = buses.fetch_buses(state2, Path(out), "", w.get, T0 + 600)
    assert w.asked == [] and status["note"].startswith("3 of 7 operators")
# all seven together stay under 5 MB: an operator gets what the others leave
w, state, all_max = World(), {}, buses.MAX_ALL
w.zips = {n: pack(DEMO) for _, n, _, _ in buses.OPERATORS}
_, full, _ = w.run({}, T0, publish=False)
buses.MAX_ALL = sum(map(len, full.values())) - 1
status, tight, _ = w.run(state, T0)
assert len(tight) == 7 and "pame.json" not in tight and "Pame Express: new timetable failed (ValueError: does not fit" in status["note"] and sum(map(len, tight.values())) <= buses.MAX_ALL, status["note"]
buses.MAX_ALL = all_max
single = World()
single.zips = {9: good}
_, one, _ = single.run({}, T0, publish=False)
buses.MAX_ALL = sum(map(len, one.values())) - 1
_, small, _ = single.run({}, T0, publish=False)
assert sum(map(len, small.values())) <= buses.MAX_ALL, "leave room for failed requests later in the run"
buses.MAX_ALL = all_max

# ---- the collector calls it and survives it
import re
main = (ROOT / "collector/collect.py").read_text(encoding="utf-8")
assert re.search(r"buses\.fetch_buses\(state, out\)", main) and "import buses" in main
assert not re.search(r"^\s*(import|from)\s+(requests|extra|cyprus)\b", (ROOT / "collector/buses.py").read_text(encoding="utf-8"), re.M), "standard library only"

# ---- what the page is tested on
w, state = World(), {}
_, files, _ = w.run(state, T0)
sample = json.dumps({k[:-5]: json.loads(v) for k, v in sorted(files.items())}, ensure_ascii=False, indent=1, sort_keys=True) + "\n"
if "--write" in sys.argv:
    SAMPLE.write_text(sample, encoding="utf-8")
    print("wrote", SAMPLE)
assert SAMPLE.exists() and SAMPLE.read_text(encoding="utf-8") == sample, "tests/cyprus-3d/buses.json is not what the collector makes now. If the change is wanted: python collector/tests/test_buses.py --write"
print("test_buses: ok")
