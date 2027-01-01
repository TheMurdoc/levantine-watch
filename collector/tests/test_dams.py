"""Run: python collector/tests/test_dams.py   The dams from a trimmed copy of the Water Development Department's answer of 31 December 2026 (four of its 21 dams, three of its twelve months of daily readings)."""
import copy
import json
import sys
import time
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import dams  # noqa: E402

RAW = (Path(__file__).parent / "wdd_dams_sample.json").read_bytes()
DAY = date(2026, 12, 31)
rows = {r["name"]: r for r in dams.parse_dams(RAW, DAY)}
assert set(rows) == {"Kouris", "Lefkara", "Solea", "Kalopanayiotis"}, rows.keys()
k = rows["Kouris"]
assert (k["capacity"], k["mcm"], k["at"], k["lat"], k["lon"]) == (115, 45.34, "2026-12-31", 34.7278, 32.9181), k
assert k["before"] == {"mcm": 9.663, "at": "2025-12"}, k["before"]                      # no daily reading of December 2025 in the answer: the last reading of that month, and it says so by naming only the month
assert len(k["months"]) == 13 and k["months"][0] == ["2025-12", 9.663] and k["months"][-1] == ["2026-12", 45.34], k["months"]
assert rows["Kalopanayiotis"]["mcm"] == rows["Kalopanayiotis"]["capacity"] == 0.363     # a full lake
assert rows["Solea"]["mcm"] <= rows["Solea"]["capacity"] * dams.OVER

# a daily reading a year before is taken when the answer has one, from the day itself or the week before it
more = json.loads(RAW)
more["daily"]["2025-12"] = {"Kouris": {"22": 9.5, "29": 9.61}}
assert dams.parse_dams(json.dumps(more).encode(), DAY)[0]["before"] == {"mcm": 9.61, "at": "2025-12-29"}
more["daily"]["2025-12"] = {"Kouris": {"20": 9.5}}                                       # eleven days before: too far, the month's last reading again
assert dams.parse_dams(json.dumps(more).encode(), DAY)[0]["before"] == {"mcm": 9.663, "at": "2025-12"}

# a week later without a new reading: the row keeps the day of its reading
assert dams.parse_dams(RAW, DAY + timedelta(days=7))[0]["at"] == "2026-12-31"
# a reading dated after today, a reading far over the capacity, a dam without capacity and one without a daily reading are left out
odd = json.loads(RAW)
odd["daily"]["2027-02"] = {"Kouris": {"1": 50}}
odd["daily"]["2026-12"]["Lefkara"]["31"] = 99
odd["dams"] += [{"name": "No size", "lat": 35, "lng": 33}, {"name": "No readings", "capacity": 3, "lat": 35, "lng": 33}, {"name": "Abroad", "capacity": 3, "lat": 48.1, "lng": 11.5}]
odd["daily"]["2026-12"]["Abroad"] = {"30": 1.5}
got = {r["name"]: r for r in dams.parse_dams(json.dumps(odd).encode(), DAY)}
assert got["Kouris"]["at"] == "2026-12-31" and got["Lefkara"]["at"] == "2026-12-30" and "No size" not in got and "No readings" not in got, got.keys()
assert "lat" not in got["Abroad"] and got["Abroad"]["mcm"] == 1.5                        # a place outside the map box is not passed on; the page takes the lake from OpenStreetMap

# an empty answer and one that is no JSON
assert dams.parse_dams(b"{}", DAY) == [] and dams.parse_dams(b'{"dams":[],"monthly":{},"daily":{}}', DAY) == []
calls = []


def answer(body):
    def get(url):
        calls.append(url)
        if isinstance(body, Exception):
            raise body
        return body
    dams._get = get


state = {}
answer(RAW)
data, st = dams.fetch_dams(state)
assert st["ok"] and len(data["list"]) == 4 and data["credit"] == "Water Development Department, Cyprus" and "newest reading 2026-12-31" in st["note"], st
assert calls == [dams.URL]
data2, st = dams.fetch_dams(state)                                                       # ten minutes later: nothing is asked
assert data2 == data and st["ok"] and len(calls) == 1 and "asked" in st["note"], st
state["_t"]["dams"] -= dams.EVERY_S + 1                                                  # three hours later, and the Department does not answer: the last readings stay, and the status says so
answer(ConnectionError("down"))
data3, st = dams.fetch_dams(state)
assert data3 == data and not st["ok"] and "not answering now" in st["note"] and len(calls) == 2, st
_, st = dams.fetch_dams(state)                                                           # the next run does not ask again at once
assert len(calls) == 2 and time.time() - state["_t"]["dams"] >= dams.EVERY_S - dams.RETRY_S - 5
state["_t"]["dams"] -= dams.RETRY_S + 1                                                  # an hour later it does; an empty answer is a failure too
answer(b"{}")
data4, st = dams.fetch_dams(state)
assert data4 == data and not st["ok"] and "no dams in the answer" in st["note"] and len(calls) == 3, st
old = copy.deepcopy(state)                                                               # after a month without an answer the old readings go
old["dams"]["asked"] = (datetime.now(timezone.utc) - timedelta(days=dams.KEEP_DAYS + 1)).strftime("%Y-%m-%dT%H:%M:%SZ")
old["_t"]["dams"] = 0
answer(b"not json")
none, st = dams.fetch_dams(old)
assert none is None and "dams" not in old and not st["ok"] and st["note"].startswith("no readings"), st
none, st = dams.fetch_dams({})                                                           # the very first run fails: nothing, said plainly
assert none is None and not st["ok"], st
cold = {}
none, st = dams.fetch_dams(cold)
attempts = len(calls)
none, st = dams.fetch_dams(cold)
assert len(calls) == attempts and none is None and not st["ok"], "cold failure retried inside an hour"
cold["_t"]["dams"] -= dams.RETRY_S + 1
answer(RAW)
assert dams.fetch_dams(cold)[1]["ok"] and len(calls) == attempts + 1
print("test_dams: ok")
