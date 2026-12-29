"""Bus timetables of Cyprus for the 3D map (cyprus-3d.html, 3d/buses.js). By timetable, not GPS.

Seven operators publish their timetables as GTFS zips on the National Access Point, under CC BY 4.0:
  https://www.traffic4cyprus.org.cy/en/dataset/publictransportstatic
The page is static and cannot read a zip, so this module turns each one into a small file:

  <out>/buses/index.json    operators, their lines with colours, the dates covered
  <out>/buses/<key>.json    one operator: stops, simplified shapes, trips

A run of the collector starts from an empty folder. So the finished files are taken back from the published site, and the
zips are downloaded once a week at most (WEEK). A download or a zip that fails never removes buses that were there: the
file from the site stays. Standard library only. The positions of the buses are not
collected here: the page asks for them itself, see 3d/buses.js.

What an operator's file holds (all times in `unit` seconds, counted from "noon minus 12 hours" of the service day in `zone`,
which is midnight on every day without a change of the clocks; 24:10 is ten past midnight of the NEXT day and belongs to
the service day before):
  stops     [id, code, name, lon, lat, Greek name]     the Greek name only where the feed has one
  shapes    encoded polylines (the usual algorithm, 5 decimals, latitude first)
  routes    [short name, long name, colour, text colour]
  services  one string per service, one character per day from `from`: "1" where it runs. calendar.txt and
            calendar_dates.txt are already worked into it
  patterns  [route, shape, headsign, [stops], [metres of each stop along the shape]]     no headsign: the bus goes to its last stop
  times     [pattern, [units from each stop to the next]]
  trips     [times, service, [start, start, ...]]

Run by hand:  python collector/buses.py --out data [--zips folder-with-<key>.zip] [--summary]
"""
from __future__ import annotations

import base64
import csv
import gzip
import io
import json
import math
import os
import re
import sys
import time
import urllib.request
import zipfile
from datetime import date, datetime, timedelta, timezone
from functools import reduce
from pathlib import Path
from zoneinfo import ZoneInfo

PAGE = "https://www.traffic4cyprus.org.cy/en/dataset/publictransportstatic"
ZIP = "https://motionbuscard.org.cy/opendata/downloadfile?file=GTFS%5C{}_google_transit.zip&rel=True"
# key, the publisher's number, name and area in English as on the publisher's page
OPERATORS = [("npt", 9, "NPT", "Nicosia"), ("emel", 6, "EMEL", "Limassol"), ("lpt", 10, "LPT", "Larnaca"), ("osypa", 2, "OSYPA", "Paphos"),
             ("osea", 4, "OSEA", "Famagusta district"), ("intercity", 5, "Intercity Buses", "between the towns"), ("pame", 11, "Pame Express", "Nicosia, park and ride")]
UA = {"User-Agent": "levantine-watch/1.0 (+https://github.com/TheMurdoc/levantine-watch)", "Accept-Encoding": "gzip"}
BOX = (34.4, 35.8, 32.1, 34.7)            # lat_min, lat_max, lon_min, lon_max: a stop outside is a mistake in the feed
WEEK = 7 * 86400
MAX_ZIP = 40_000_000                      # the largest zip was 7.5 MB in December 2026
MAX_UNPACKED = 300_000_000                # all files that are read, unpacked. The largest feed was 43 MB
MAX_ROWS = 3_000_000                      # in one file. The largest had 882,339
MAX_OPERATOR, MAX_ALL = 1_500_000, 5_000_000   # bytes of the finished files, before compression
MAX_DAYS = 400                            # a timetable longer than this is cut
FILES = ("agency.txt", "feed_info.txt", "routes.txt", "trips.txt", "stops.txt", "stop_times.txt", "shapes.txt", "calendar.txt", "calendar_dates.txt", "translations.txt")
MX, MY = 91188.0, 111320.0                # metres in a degree of longitude and of latitude at 35 N. 3d/buses.js uses the same two numbers
# How much detail a file keeps: metres that a shape may be off, and whether the Greek names of stops stay. The first that fits is used.
LEVELS = [(3, True), (6, True), (12, True), (12, False), (25, False), (50, False)]
CUT = 17                                  # the publisher cuts a headsign after 17 characters. One of that length is left out: the page then names the last stop
NOT_PLAIN = re.compile("[\x00-\x1f\x7f-\x9f\u200b-\u200f\u2028-\u202e\u2066-\u2069\ufeff]")


def log(*a):
    print("[buses]", *a, flush=True)


def _plain(s, most: int = 90) -> str:
    """Text from a feed stays text: no control characters, no characters that turn the writing direction, one line, not too long."""
    return re.sub(r"\s+", " ", NOT_PLAIN.sub(" ", str(s or ""))).strip()[:most]


MILITARY = re.compile(r"\b(military|garrison|barracks|RAF|ELDYK|SBA|British Base|Air Base|Naval Base|Army Camp|ΕΛΔΥΚ|Βάσεις|Asker[iî] Üs(sü)?|Kışla)\b|στρατ[οό]πεδ|στρατιωτικ", re.I)


def _stop_label(stop):
    # Keep the public stop and its times, but never show the site's name, even as a search alias.
    if MILITARY.search(stop[2]) or (len(stop) > 5 and MILITARY.search(stop[5])):
        stop[2] = "Stop " + (stop[1] or stop[0])
        del stop[5:]
    return stop


def _route_labels(short, long):
    if MILITARY.search(short):
        return "Bus", ""
    return short, "" if MILITARY.search(long) else long


def _colour(s, default: str) -> str:
    s = str(s or "").strip().lstrip("#").upper()
    return s if re.fullmatch(r"[0-9A-F]{6}", s) else default


def _day(s) -> date | None:
    try:
        return datetime.strptime(str(s).strip(), "%Y%m%d").date()
    except ValueError:
        return None


def _seconds(s) -> int | None:
    """'24:10:00' is 87000: ten past midnight of the next day."""
    m = re.fullmatch(r"\s*(\d{1,2}):(\d\d):(\d\d)\s*", str(s or ""))
    if not m or int(m[2]) > 59 or int(m[3]) > 59 or int(m[1]) > 47:
        return None
    return int(m[1]) * 3600 + int(m[2]) * 60 + int(m[3])


# ------------------------------------------------------------------ the zip
class Feed:
    """A GTFS zip that nobody trusts. Nothing is written to disk and the paths in its file names are ignored: only the last part of
    a name counts, and only the names in FILES. What a file claims to hold when unpacked is checked before it is read."""

    def __init__(self, raw: bytes):
        if len(raw) > MAX_ZIP:
            raise ValueError(f"zip too large: {len(raw)} bytes")
        self.zip = zipfile.ZipFile(io.BytesIO(raw))
        self.found = {}
        for info in self.zip.infolist():
            name = re.split(r"[\\/]", info.filename)[-1].lower()
            if name in FILES and name not in self.found and not info.is_dir():
                self.found[name] = info
        if sum(i.file_size for i in self.found.values()) > MAX_UNPACKED:
            raise ValueError("zip too large when unpacked")
        for need in ("routes.txt", "trips.txt", "stops.txt", "stop_times.txt"):
            if need not in self.found:
                raise ValueError(f"no {need} in the zip")
        if "calendar.txt" not in self.found and "calendar_dates.txt" not in self.found:
            raise ValueError("no calendar in the zip")

    def rows(self, name: str, *columns: str):
        """Each row of a file as a tuple of the columns asked for, '' where a column is missing."""
        if name not in self.found:
            return
        with self.zip.open(self.found[name]) as h:
            reader = csv.reader(io.TextIOWrapper(h, "utf-8-sig", errors="replace", newline=""))
            head = [c.strip() for c in next(reader, [])]
            at = [head.index(c) if c in head else -1 for c in columns]
            for n, row in enumerate(reader):
                if n >= MAX_ROWS:
                    raise ValueError(f"too many rows in {name}")
                yield tuple(row[i].strip() if 0 <= i < len(row) else "" for i in at)


def service_days(feed: Feed) -> dict[str, set[date]]:
    """The days on which each service runs: the weekdays of calendar.txt between its two dates, then calendar_dates.txt, which adds a
    day (1) or takes one away (2)."""
    days: dict[str, set[date]] = {}
    for sid, start, end, *week in feed.rows("calendar.txt", "service_id", "start_date", "end_date", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"):
        a, b = _day(start), _day(end)
        if not sid or not a or not b:
            continue
        b = min(b, a + timedelta(days=MAX_DAYS))
        mine = days.setdefault(sid, set())
        for n in range((b - a).days + 1):
            d = a + timedelta(days=n)
            if week[d.weekday()] == "1":             # Monday is 0, Sunday is 6, in Python as in the order of the columns
                mine.add(d)
    for sid, day, kind in feed.rows("calendar_dates.txt", "service_id", "date", "exception_type"):
        d = _day(day)
        if not sid or not d:
            continue
        if kind == "1":
            days.setdefault(sid, set()).add(d)
        elif kind == "2":
            days.setdefault(sid, set()).discard(d)
    return {k: v for k, v in days.items() if v}


def parse(raw: bytes) -> dict:
    """Everything of a zip that the map needs, checked. Raises when the zip is broken or holds no trip."""
    feed = Feed(raw)
    agency = next(feed.rows("agency.txt", "agency_name", "agency_url", "agency_timezone"), ("", "", ""))
    info = next(feed.rows("feed_info.txt", "feed_start_date", "feed_end_date", "feed_version"), ("", "", ""))
    zone = agency[2] if re.fullmatch(r"[A-Za-z_]+(/[A-Za-z_+-]+){1,2}", agency[2]) else "Asia/Nicosia"
    try:
        ZoneInfo(zone)
    except Exception:
        zone = "Asia/Nicosia"
    days = service_days(feed)
    routes = {rid: (_plain(short, 12) or _plain(long, 12), _plain(long), _colour(colour, "8899AA"), _colour(text, "FFFFFF"))
              for rid, short, long, colour, text in feed.rows("routes.txt", "route_id", "route_short_name", "route_long_name", "route_color", "route_text_color") if rid}
    stops = {}
    for sid, code, name, lat, lon in feed.rows("stops.txt", "stop_id", "stop_code", "stop_name", "stop_lat", "stop_lon"):
        try:
            y, x = float(lat), float(lon)
        except ValueError:
            continue
        if sid and BOX[0] < y < BOX[1] and BOX[2] < x < BOX[3]:
            stops[sid] = [_plain(sid, 20), _plain(code, 12), _plain(name), round(x, 5), round(y, 5)]
    for table, field, lang, text, record in feed.rows("translations.txt", "table_name", "field_name", "language", "translation", "record_id"):
        if table == "stops" and field == "stop_name" and lang == "el" and record in stops and len(stops[record]) == 5 and _plain(text) not in ("", stops[record][2]):
            stops[record].append(_plain(text))
    for stop in stops.values():
        _stop_label(stop)
    for rid, (short, long, colour, text) in routes.items():
        routes[rid] = (*_route_labels(short, long), colour, text)
    trips = {tid: (rid, sid, "" if len(head) == CUT or MILITARY.search(head) else _plain(head, 60), shape) for rid, sid, tid, head, shape in feed.rows("trips.txt", "route_id", "service_id", "trip_id", "trip_headsign", "shape_id")
             if tid and rid in routes and sid in days}
    calls: dict[str, list] = {}
    for tid, dep, arr, sid, seq in feed.rows("stop_times.txt", "trip_id", "departure_time", "arrival_time", "stop_id", "stop_sequence"):
        t = _seconds(dep)
        if t is None:
            t = _seconds(arr)
        if tid in trips and sid in stops and t is not None and seq.lstrip("-").isdigit():     # a stop without a time, or outside the map, is passed by
            calls.setdefault(tid, []).append((int(seq), t, sid))
    shapes: dict[str, list] = {}
    for sid, lat, lon, seq in feed.rows("shapes.txt", "shape_id", "shape_pt_lat", "shape_pt_lon", "shape_pt_sequence"):
        try:
            shapes.setdefault(sid, []).append((int(seq), float(lon), float(lat)))
        except ValueError:
            continue
    runs = []                                    # route, service, headsign, shape, stops, start, the seconds from each stop to the next
    for tid, (rid, sid, head, shape) in trips.items():
        c = sorted(calls.get(tid, ()))
        if len(c) < 2 or any(b[1] < a[1] for a, b in zip(c, c[1:])):                         # a trip needs two stops, and time does not run backwards
            continue
        runs.append((rid, sid, head, shape if len(shapes.get(shape, ())) > 1 else "", tuple(x[2] for x in c), c[0][1], tuple(b[1] - a[1] for a, b in zip(c, c[1:]))))
    if not runs:
        raise ValueError("no trip that can be drawn")
    used = set().union(*(days[r[1]] for r in runs))
    first, last = min(used), max(used)
    a, b = _day(info[0]), _day(info[1])           # what the publisher says about the dates, where it is narrower
    first, last = max(first, a) if a and a <= last else first, min(last, b) if b and b >= first else last
    last = min(last, first + timedelta(days=MAX_DAYS))
    return {"own": _plain(agency[0], 40), "url": agency[1] if re.fullmatch(r"https?://[\w.-]+(/[\w./-]*)?", agency[1]) else "", "zone": zone, "version": _plain(info[2], 40),
            "first": first, "last": last, "days": days, "routes": routes, "stops": stops, "shapes": {k: [p[1:] for p in sorted(v)] for k, v in shapes.items()}, "runs": runs}


# ------------------------------------------------------------------ shapes
def _xy(p):
    return (p[0] * MX, p[1] * MY)


def simplify(points: list, metres: float) -> list:
    """Douglas and Peucker: drops the points that lie less than `metres` off the line between those that stay."""
    if len(points) < 3:
        return list(points)
    xy, keep, stack = [_xy(p) for p in points], {0, len(points) - 1}, [(0, len(points) - 1)]
    while stack:
        a, b = stack.pop()
        (ax, ay), (bx, by) = xy[a], xy[b]
        dx, dy, far, at = bx - ax, by - ay, -1.0, -1
        length = dx * dx + dy * dy
        for i in range(a + 1, b):
            px, py = xy[i][0] - ax, xy[i][1] - ay
            t = max(0.0, min(1.0, (px * dx + py * dy) / length)) if length else 0.0
            d = (px - t * dx) ** 2 + (py - t * dy) ** 2
            if d > far:
                far, at = d, i
        if far > metres * metres:
            keep.add(at)
            stack += [(a, at), (at, b)]
    return [points[i] for i in sorted(keep)]


def encode(points: list) -> str:
    """Google's encoded polyline, 5 decimals, latitude first. `points` are (lon, lat) in units of 0.00001 degrees."""
    out, last = [], (0, 0)
    for lon, lat in points:
        for v in (lat - last[1], lon - last[0]):
            v = ~(v << 1) if v < 0 else v << 1
            while v >= 0x20:
                out.append(chr((0x20 | (v & 0x1f)) + 63))
                v >>= 5
            out.append(chr(v + 63))
        last = (lon, lat)
    return "".join(out)


def decode(text: str) -> list:
    out, i, lat, lon = [], 0, 0, 0
    while i < len(text):
        for which in (0, 1):
            shift = value = 0
            while True:
                b = ord(text[i]) - 63
                i += 1
                value |= (b & 0x1f) << shift
                shift += 5
                if b < 0x20:
                    break
            d = ~(value >> 1) if value & 1 else value >> 1
            if which:
                lon += d
            else:
                lat += d
        out.append((lon, lat))
    return out


def along(shape: list, stops: list) -> list[int]:
    """Metres of each stop along the shape, never going back. `shape` and `stops` are (x, y) in metres.

    A bus may pass the same place twice, out and back, so the nearest point of the shape is not always the right one. For each stop
    the places where the shape comes close are found, and of all the ways to pick one for each stop in order, the one with the
    smallest sum of squared distances wins."""
    cum = [0.0]
    for (ax, ay), (bx, by) in zip(shape, shape[1:]):
        cum.append(cum[-1] + math.hypot(bx - ax, by - ay))
    choices = []
    for px, py in stops:
        seen = []                                # for each piece of the shape: squared distance, metres along
        for k, ((ax, ay), (bx, by)) in enumerate(zip(shape, shape[1:])):
            dx, dy = bx - ax, by - ay
            length = dx * dx + dy * dy
            t = max(0.0, min(1.0, ((px - ax) * dx + (py - ay) * dy) / length)) if length else 0.0
            seen.append(((px - ax - t * dx) ** 2 + (py - ay - t * dy) ** 2, cum[k] + t * (cum[k + 1] - cum[k])))
        nearest = min(d for d, _ in seen)
        limit = max(40.0, 2 * math.sqrt(nearest)) ** 2
        close = [s for k, s in enumerate(seen) if s[0] <= limit and (k == 0 or seen[k - 1][0] >= s[0]) and (k == len(seen) - 1 or seen[k + 1][0] > s[0])]
        choices.append(sorted(close or [min(seen)], key=lambda s: s[1])[:12])
    best = [[(d, None) for d, _ in choices[0]]]  # for each choice: the smallest sum up to here, and the choice before it
    for j in range(1, len(choices)):
        row = []
        for d, a in choices[j]:
            before = [(best[-1][i][0] + (0 if b <= a + 1 else 1e9 + (b - a) ** 2), i) for i, (_, b) in enumerate(choices[j - 1])]      # going back costs more than anything else
            total, i = min(before)
            row.append((total + d, i))
        best.append(row)
    i = min(range(len(best[-1])), key=lambda n: best[-1][n][0])
    picked = []
    for j in range(len(choices) - 1, -1, -1):
        picked.append(choices[j][i][1])
        i = best[j][i][1]
    out, far = [], 0.0
    for a in reversed(picked):
        far = max(far, a)
        out.append(round(far))
    return out


# ------------------------------------------------------------------ the finished file
def pack(p: dict, key: str, metres: float = 3, greek: bool = True) -> tuple[dict, dict]:
    """An operator's file and its entry in the index, from what parse() found."""
    first, n_days = p["first"], (p["last"] - p["first"]).days + 1
    unit = reduce(math.gcd, (v for r in p["runs"] for v in (r[5], *r[6])), 0) or 60
    stop_ids, route_ids, service_ids, shape_keys = {}, {}, {}, {}
    shapes, shape_xy, patterns, pattern_ids, times, time_ids, groups = [], [], [], {}, [], {}, {}
    seat = lambda ids, k: ids.setdefault(k, len(ids))                                        # the place of a thing in its list
    spots = {}
    for route, service, head, shape, stops, start, gaps in p["runs"]:
        if not any(first <= d <= p["last"] for d in p["days"][service]):
            continue
        pk = (route, shape or stops, head, stops)
        if pk not in pattern_ids:
            sk = shape or stops                  # no shape in the feed: straight lines from stop to stop
            if sk not in shape_keys:
                raw = p["shapes"][shape] if shape else [tuple(p["stops"][s][3:5]) for s in stops]
                pts = [(round(x * 1e5), round(y * 1e5)) for x, y in simplify(raw, metres)]
                pts = [q for i, q in enumerate(pts) if i == 0 or q != pts[i - 1]]
                pts = pts if len(pts) > 1 else pts * 2
                shape_keys[sk] = len(shapes)
                shapes.append(encode(pts))
                shape_xy.append([(x * MX / 1e5, y * MY / 1e5) for x, y in pts])
            si = shape_keys[sk]
            if (si, stops) not in spots:
                spots[(si, stops)] = along(shape_xy[si], [_xy(p["stops"][s][3:5]) for s in stops])
            pattern_ids[pk] = len(patterns)
            patterns.append([seat(route_ids, route), si, head, [seat(stop_ids, s) for s in stops], spots[(si, stops)]])
        tk = (pattern_ids[pk], gaps)
        if tk not in time_ids:
            time_ids[tk] = len(times)
            times.append([tk[0], [g // unit for g in gaps]])
        groups.setdefault((time_ids[tk], seat(service_ids, service)), []).append(start // unit)
    data = {"key": key, "zone": p["zone"], "from": first.isoformat(), "to": p["last"].isoformat(), "unit": unit,
            "stops": [p["stops"][s][:6 if greek else 5] for s in stop_ids],
            "shapes": shapes,
            "routes": [list(p["routes"][r]) for r in route_ids],
            "services": ["".join("1" if first + timedelta(days=n) in p["days"][s] else "0" for n in range(n_days)) for s in service_ids],
            "patterns": patterns, "times": times,
            "trips": [[t, s, sorted(starts)] for (t, s), starts in sorted(groups.items())]}
    lines = {}                                   # a line is all routes with the same short name: there is one route for each direction and each variant
    for route, shape, _, _, _ in patterns:
        short, long, colour, text = data["routes"][route]
        line = lines.setdefault(short, {"n": short, "names": [], "c": colour, "t": text, "box": [99.0, 99.0, -99.0, -99.0]})
        if long and long not in line["names"] and len(line["names"]) < 6:
            line["names"].append(long)
        xs, ys = zip(*((x / MX, y / MY) for x, y in shape_xy[shape]))
        line["box"] = [round(v, 4) for v in (min(line["box"][0], *xs), min(line["box"][1], *ys), max(line["box"][2], *xs), max(line["box"][3], *ys))]
    boxes = [l["box"] for l in lines.values()]
    entry = {"key": key, "own": p["own"], "url": p["url"], "file": key + ".json", "from": data["from"], "to": data["to"], "version": p["version"], "shapes_within_m": metres,
             "stops": len(data["stops"]), "trips": sum(len(t[2]) for t in data["trips"]),
             "box": [min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes)],
             "lines": sorted(lines.values(), key=lambda l: (not l["n"][:1].isdigit(), int(re.match(r"\d+", l["n"])[0]) if l["n"][:1].isdigit() else 0, l["n"]))}
    return data, entry


def dumps(x) -> bytes:
    return json.dumps(x, separators=(",", ":"), ensure_ascii=False).encode("utf-8")


def build(raw: bytes, key: str, most: int = MAX_OPERATOR) -> tuple[bytes, dict]:
    """The finished file of one operator as bytes, and its entry in the index. Detail goes down until the file fits into `most` bytes."""
    p = parse(raw)
    for metres, greek in LEVELS:
        data, entry = pack(p, key, metres, greek)
        body = dumps(data)
        if len(body) <= most:
            entry.update(bytes=len(body), greek=greek)
            return body, entry
    raise ValueError(f"does not fit into {most} bytes, even with shapes {LEVELS[-1][0]} m off")


# ------------------------------------------------------------------ reading a finished file (tests, the report, and a check of 3d/buses.js)
def _base(data: dict, n: int) -> datetime:
    """When day `n` of the timetable starts: noon minus twelve hours, as GTFS says. That is midnight unless the clocks change that day."""
    d = date.fromisoformat(data["from"]) + timedelta(days=n)
    return datetime(d.year, d.month, d.day, 12, tzinfo=ZoneInfo(data["zone"])).astimezone(timezone.utc) - timedelta(hours=12)


def _trips_on(data: dict, when: datetime, back: int = 2, ahead: int = 1):
    """Every trip of the service days around `when`: its start as a moment, and its place in `times`."""
    today = (when.astimezone(ZoneInfo(data["zone"])).date() - date.fromisoformat(data["from"])).days
    # Noon minus 12 hours can fall on the previous wall date. A 47:xx
    # trip after the autumn change can also reach the second following date.
    for n in range(today - back, today + ahead + 1):
        if 0 <= n < len(data["services"][0]):
            base = _base(data, n)
            for t, s, starts in data["trips"]:
                if data["services"][s][n] == "1":
                    for start in starts:
                        yield base + timedelta(seconds=start * data["unit"]), t


def _clock(data: dict, t: datetime) -> str:
    return t.astimezone(ZoneInfo(data["zone"])).strftime("%H:%M")


def running(data: dict, when: datetime) -> list[dict]:
    """The trips on the road at `when`, each with its line, where it goes, and the stop it comes to next."""
    out = []
    for start, t in _trips_on(data, when):
        pattern, gaps = data["times"][t]
        route, _, head, stops, _ = data["patterns"][pattern]
        at = [start]
        for g in gaps:
            at.append(at[-1] + timedelta(seconds=g * data["unit"]))
        if start <= when <= at[-1]:
            nxt = next(i for i, x in enumerate(at) if x >= when)
            out.append({"line": data["routes"][route][0], "to": head or data["stops"][stops[-1]][2], "start": _clock(data, start), "next": data["stops"][stops[nxt]][2], "at": _clock(data, at[nxt])})
    return sorted(out, key=lambda b: (b["start"], b["line"]))


def departures(data: dict, stop_id: str, when: datetime, most: int = 5) -> list[tuple[str, str, str]]:
    """Next departures through the last service day. The last stop of a trip is an arrival and does not count."""
    out = []
    ahead = (date.fromisoformat(data["to"]) - when.astimezone(ZoneInfo(data["zone"])).date()).days
    for start, t in _trips_on(data, when, ahead=ahead):
        pattern, gaps = data["times"][t]
        route, _, head, stops, _ = data["patterns"][pattern]
        for i, s in enumerate(stops[:-1]):
            if data["stops"][s][0] == stop_id:
                at = start + timedelta(seconds=sum(gaps[:i]) * data["unit"])
                if at >= when:
                    out.append((at, data["routes"][route][0], head or data["stops"][stops[-1]][2]))
    return [(at.astimezone(ZoneInfo(data["zone"])).strftime("%Y-%m-%d %H:%M"), line, to) for at, line, to in sorted(out)[:most]]


def summary(data: dict) -> dict:
    """For the report: the dates, the numbers, and the hour of a day with the most trips on the road."""
    busy, zone = {}, ZoneInfo(data["zone"])
    for n in range(len(data["services"][0])):
        base = _base(data, n)
        for t, s, starts in data["trips"]:
            if data["services"][s][n] == "1":
                long = sum(data["times"][t][1]) * data["unit"]
                for start in starts:
                    a = base + timedelta(seconds=start * data["unit"])
                    h = a.astimezone(zone).replace(minute=0, second=0)
                    while h <= a + timedelta(seconds=long):
                        busy[h] = busy.get(h, 0) + 1
                        h += timedelta(hours=1)
    hour, most = max(busy.items(), key=lambda x: (x[1], -x[0].timestamp()))
    return {"from": data["from"], "to": data["to"], "lines": len({r[0] for r in data["routes"]}), "routes": len(data["routes"]), "stops": len(data["stops"]),
            "trips_in_file": sum(len(t[2]) for t in data["trips"]), "busiest": f"{hour:%a %d %b %Y, %H:00} to {hour + timedelta(hours=1):%H:00}", "on_the_road_then": most}


# ------------------------------------------------------------------ the run
def _get(url: str, most: int, timeout: int = 60) -> bytes:
    if not url.startswith(("https://", "http://")):
        raise ValueError("not a web address")
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=timeout) as r:
        raw = r.read(most + 1)
        if len(raw) > most:
            raise ValueError("answer too large")
        if r.headers.get("Content-Encoding") == "gzip":
            with gzip.GzipFile(fileobj=io.BytesIO(raw)) as g:
                raw = g.read(most + 1)
            if len(raw) > most:
                raise ValueError("answer too large")
        return raw


def _short(e) -> str:
    return f"{e.__class__.__name__}: {str(e)[:40]}"


def _entry_ok(e, key: str) -> bool:
    if not isinstance(e, dict) or e.get("key") != key or e.get("file") != key + ".json":
        return False
    try:
        datetime.strptime(e["got"], "%Y-%m-%dT%H:%M:%SZ")
        return (isinstance(e["lines"], list) and isinstance(e["name"], str) and isinstance(e["bytes"], int)
                and 0 < e["bytes"] <= MAX_OPERATOR and date.fromisoformat(e["from"]) <= date.fromisoformat(e["to"]))
    except (KeyError, TypeError, ValueError):
        return False


def fetch_buses(state: dict, out: Path, site: str | None = None, get=_get, now: float | None = None, zips: Path | None = None):
    """Writes <out>/buses/. Returns (None, status): the page reads the files itself, nothing goes into live.json.

    For each operator: its zip if the last one is a week old, otherwise the finished file of the last run. That file is in <out>
    already when the folder was kept, and on the published site (`site`, or PAGES_BASE_URL) when the run started from nothing.
    A compressed copy in state protects against a missing file on Pages. Even failed zip requests wait a week."""
    now = time.time() if now is None else now
    site = (site if site is not None else os.environ.get("PAGES_BASE_URL", "")).strip()
    folder = Path(out) / "buses"
    folder.mkdir(parents=True, exist_ok=True)
    memory = state.setdefault("buses", {})

    def kept(name: str, most: int) -> bytes:
        if (folder / name).is_file():
            return (folder / name).read_bytes()[:most + 1]
        if not site:
            raise ValueError("no finished file here and no site to ask")
        return get(site.rstrip("/") + "/data/buses/" + name, most, 10)

    try:
        previous = json.loads(kept("index.json", MAX_ALL))
        old = {e["key"]: e for e in previous.get("operators", []) if isinstance(e, dict) and isinstance(e.get("key"), str)}
        attempts = previous.get("tried", {})
    except Exception as e:
        old, attempts = {}, {}
        log("no index of the last run:", _short(e))
    entries, sizes, fresh, notes = [], {}, [], []
    index = {"made": datetime.fromtimestamp(now, timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"), "what": "Bus timetables of Cyprus. By timetable, not GPS.",
             "credit": "Ministry of Transport, Communications and Works of Cyprus, through the National Access Point", "licence": "CC BY 4.0", "page": PAGE, "operators": entries}
    for key, *_ in OPERATORS:
        m = memory.setdefault(key, {})
        tried = attempts.get(key) if isinstance(attempts, dict) else None
        if isinstance(tried, int) and 0 < tried <= now:
            m["tried"] = max(m.get("tried", 0), tried)
        if not _entry_ok(old.get(key), key) and _entry_ok(m.get("entry"), key):
            old[key] = m["entry"]
            notes.append(f"{key}: index missing, using state")
        if _entry_ok(old.get(key), key):
            m["got"] = max(m.get("got", 0), int(datetime.fromisoformat(old[key]["got"].replace("Z", "+00:00")).timestamp()))

    # Reserve space for the retry clock even if all seven downloads fail.
    # Never advance the displayed age of the last good file on failure.
    index["tried"] = {}
    for key, *_ in OPERATORS:
        last = max(memory[key].get("tried", 0), memory[key].get("got", 0))
        index["tried"][key] = int(now if now - last >= WEEK else last)
    for key, number, name, area in OPERATORS:
        m = memory.setdefault(key, {})
        entry = None
        later = [e for k, e in old.items() if k not in sizes and k != key and _entry_ok(e, k)]
        room = MAX_ALL - sum(sizes.values()) - sum(e["bytes"] for e in later)

        def save(body, e):
            if len(body) + len(dumps({**index, "operators": entries + [e] + later})) > room:
                raise ValueError("does not fit with the index")
            (folder / e["file"]).write_bytes(body)
            m.update(entry=e, backup=base64.b64encode(gzip.compress(body, compresslevel=3, mtime=0)).decode("ascii"))
            return e

        def from_zip():
            m["tried"] = int(now)
            raw = (Path(zips) / f"{key}.zip").read_bytes() if zips else get(ZIP.format(number), MAX_ZIP, 25)
            body, e = build(raw, key, min(MAX_OPERATOR, room))
            e.update(name=name, area=area, got=index["made"])
            save(body, e)
            m["got"] = int(now)
            fresh.append(name)
            return e

        def restore(body, e):
            data = json.loads(body)
            if len(body) > MAX_OPERATOR or len(body) != e["bytes"] or data.get("key") != key:
                raise ValueError("not this operator's file")
            for stop in data["stops"]:
                _stop_label(stop)
            for route in data["routes"]:
                route[:2] = _route_labels(*route[:2])
            for pattern in data["patterns"]:
                if MILITARY.search(pattern[2]):
                    pattern[2] = ""
            lines = []
            for line in e["lines"]:
                short, _ = _route_labels(line["n"], "")
                names = [name for name in line["names"] if not MILITARY.search(name)]
                lines.append({**line, "n": short, "names": names if short == line["n"] else []})
            body = dumps(data)
            return save(body, {**e, "lines": lines, "bytes": len(body)})

        if now - max(m.get("got", 0), m.get("tried", 0)) >= WEEK:
            try:
                entry = from_zip()
            except Exception as e:
                notes.append(f"{name}: new timetable failed ({_short(e)})")
        if entry is None and _entry_ok(old.get(key), key):
            try:
                entry = restore(kept(key + ".json", MAX_OPERATOR), old[key])
            except Exception as e:
                notes.append(f"{name}: file of the last run failed ({_short(e)})")
        if entry is None and m.get("backup"):
            try:
                with gzip.GzipFile(fileobj=io.BytesIO(base64.b64decode(m["backup"]))) as g:
                    entry = restore(g.read(MAX_OPERATOR + 1), m["entry"])
            except Exception as e:
                notes.append(f"{name}: state backup failed ({_short(e)})")
        if entry is None:
            (folder / (key + ".json")).unlink(missing_ok=True)
            continue
        entries.append(entry)
        sizes[key] = entry["bytes"]
    (folder / "index.json").write_bytes(dumps(index))
    if not entries:
        return None, {"name": "Bus timetables", "note": "; ".join(["no timetable"] + notes)[:300], "ok": False, "live": False}
    today = datetime.fromtimestamp(now, ZoneInfo("Asia/Nicosia")).date().isoformat()
    over = [e["name"] for e in entries if e["to"] < today]
    note = f"{len(entries)} of {len(OPERATORS)} operators, {sum(len(e['lines']) for e in entries)} lines, {sum(sizes.values()) / 1e6:.1f} MB, valid to {max(e['to'] for e in entries)}"
    note += (f"; new today: {', '.join(fresh)}" if fresh else "") + (f"; RUN OUT: {', '.join(over)}" if over else "") + "".join("; " + n for n in notes)
    return None, {"name": "Bus timetables", "note": note[:800], "ok": len(entries) == len(OPERATORS) and not over and not notes, "live": False}


if __name__ == "__main__":
    import argparse
    ap = argparse.ArgumentParser(description="Bus timetables for the 3D map")
    ap.add_argument("--out", default="data")
    ap.add_argument("--zips", help="a folder with <key>.zip for each operator, instead of downloading")
    ap.add_argument("--summary", action="store_true", help="print the numbers of each finished file")
    a = ap.parse_args()
    state_file = Path(a.out) / "buses-state.json"       # only for runs by hand; the collector keeps this in state.json
    st = json.loads(state_file.read_text()) if state_file.exists() and not a.zips else {}
    _, status = fetch_buses(st, Path(a.out), zips=Path(a.zips) if a.zips else None)
    if not a.zips:
        state_file.write_text(json.dumps(st))
    log(status["note"])
    if a.summary:
        for f in sorted((Path(a.out) / "buses").glob("*.json")):
            if f.name != "index.json":
                log(f.name, f.stat().st_size, "bytes", json.dumps(summary(json.loads(f.read_bytes())), ensure_ascii=False))
    sys.exit(0 if status["ok"] else 1)
