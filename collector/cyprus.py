"""Open data about everyday Cyprus: weather stations, air quality, traffic cameras and road reports.

Every source is an official or open one, needs no key and may be shown on a public page:

  Weather   Department of Meteorology, ~55 automatic stations, every 10 minutes. CC BY 4.0
            https://www.data.gov.cy/el/dataset/trehoyses-katagrafes-meteorologikon-stathmon-api
  Air       Department of Labour Inspection, 11 stations, every hour. CC BY-SA 4.0
            https://www.data.gov.cy/el/dataset/trehoyses-metriseis-atmosfairikon-rypon-api
  Cameras   National Access Point (CyNAP): speed and red-light cameras, CCTV cameras. CC BY 4.0
            https://www.traffic4cyprus.org.cy/dataset/traffic_enforcement_cameras
            Only the places are public. No source publishes the pictures.
  Roads     National Access Point: what Waze drivers report (jams, crashes, closures). CC BY 4.0

Web pages may read the National Access Point themselves (cyprus-3d.html does), but not the first two: those servers do not allow it,
so this module is the only way to them. Every reading keeps its own time, because GitHub may run the collector hours apart.
All of these cover the government-controlled area only.
"""
from __future__ import annotations

import json
import re
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo

import requests

from extra import UA, _due, _mark, _short

BOX = (34.4, 35.8, 32.1, 34.7)  # lat_min, lat_max, lon_min, lon_max
MAX_BYTES = 8_000_000
WEATHER_URL = "https://dom.org.cy/AWS/OpenData/CyDoM.xml"
AIR_URL = "https://www.airquality.dli.mlsi.gov.cy/all_stations_data_PM"
NAP = "https://fixcyprus.cy/gnosis/open/api/nap/datasets/"
KEEP_H = 24  # a source that does not answer: its last readings stay this long, with their own times

OBSERVATIONS = {"Air Temperature (1.2m)": "t", "Extreme Day Max. Temp.": "tmax", "Extreme Day Min. Temp.": "tmin", "Relative Humidity (1.2m)": "rh",
                "Wind Speed (10m)": "wind", "Wind Direction (10m)": "dir", "Accumulated Rainfall (10 min.)": "rain", "Accumulated Rainfall (24 hours)": "rain24",
                "Atmospheric Pressure (Mean Sea Level)": "hpa", "Atmospheric Pressure (QNH)": "hpa", "Snow Depth": "snow"}
STATIONS = {"LCLK": "Larnaca Airport", "LCPH": "Paphos Airport", "LEFKOSIA": "Nicosia", "KPYRGOS": "Kato Pyrgos", "CAVO_GRECO": "Cape Greco"}
POLLUTANTS = {"5": "pm10", "6001": "pm25", "8": "no2", "7": "o3", "1": "so2", "10": "co"}  # EEA pollutant codes, all in µg/m³
REPORT_HOURS = {"JAM": 3, "ACCIDENT": 3, "HAZARD": 3, "ROAD_CLOSED": 24}  # the list keeps reports for months: older ones are left out


def _get(url: str) -> bytes:
    r = requests.get(url, headers=UA, timeout=30)
    r.raise_for_status()
    if len(r.content) > MAX_BYTES:
        raise ValueError("answer too large")
    return r.content


def _num(x):
    try:
        v = float(str(x).strip())
    except (TypeError, ValueError):
        return None
    return v if v == v and abs(v) < 1e6 else None


def _place(lat, lon):
    lat, lon = _num(lat), _num(lon)
    return (round(lat, 5), round(lon, 5)) if lat is not None and lon is not None and BOX[0] <= lat <= BOX[1] and BOX[2] <= lon <= BOX[3] else None


def _utc(local: str, zone=None) -> str | None:
    """'2026-12-26 20:40 (Local Time)' -> '2026-12-26T18:40:00Z'"""
    m = re.match(r"(\d{4}-\d\d-\d\d)[ T](\d\d:\d\d)(:\d\d)?", str(local or "").strip())
    if not m:
        return None
    return datetime.fromisoformat(f"{m[1]}T{m[2]}{m[3] or ':00'}").replace(tzinfo=zone or ZoneInfo("Asia/Nicosia")).astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def _tag(e) -> str:
    return e.tag.rsplit("}", 1)[-1]


def _parts(e, name: str) -> list:
    return [x for x in e.iter() if _tag(x) == name]


def _word(e, name: str) -> str:
    x = next(iter(_parts(e, name)), None)
    return (x.text or "").strip() if x is not None else ""


def _fresh(items: list[dict], hours: float) -> list[dict]:
    limit = (datetime.now(timezone.utc) - timedelta(hours=hours)).strftime("%Y-%m-%dT%H:%M:%SZ")
    return [x for x in items if (x.get("at") or "") >= limit]


# ------------------------------------------------------------------ weather
def parse_weather(raw: bytes) -> list[dict]:
    root, places, out = ET.fromstring(raw), {}, []
    for s in _parts(root, "station"):
        p = _place(_word(s, "station_latitude"), _word(s, "station_longitude"))
        if p:
            places[_word(s, "station_code")] = p
    for o in _parts(root, "observations"):
        code = _word(o, "station_code")
        if code not in places:
            continue
        lat, lon = places[code]
        row = {"code": code, "name": STATIONS.get(code, code.replace("_", " ").title()), "lat": lat, "lon": lon, "at": _utc(_word(o, "date_time"))}
        for x in _parts(o, "observation"):
            name, value = _word(x, "observation_name"), _num(_word(x, "observation_value"))
            key = OBSERVATIONS.get(name) or OBSERVATIONS.get(re.sub(r" at .*$", "", name))  # the airports name the runway: "Wind Speed (10m) at Runway 22"
            if key and value is not None and (key not in row or name in OBSERVATIONS):
                row[key] = value
        if row["at"] and len(row) > 5:
            out.append(row)
    return out


def fetch_weather(state: dict):
    name, credit = "Weather stations", {"credit": "Department of Meteorology, Cyprus", "licence": "CC BY 4.0", "url": "https://www.data.gov.cy/el/dataset/trehoyses-katagrafes-meteorologikon-stathmon-api"}
    return _readings(state, "weather", name, WEATHER_URL, parse_weather, credit)


# ------------------------------------------------------------------ air quality
def parse_air(raw: bytes) -> list[dict]:
    out = []
    for s in (json.loads(raw).get("data") or {}).values():
        p, values = _place(s.get("latitude"), s.get("longitude")), s.get("pollutants") or {}
        if not p:
            continue
        row = {"name": str(s.get("name_en") or "").strip(), "kind": str(s.get("type_en") or "").strip(), "lat": p[0], "lon": p[1], "at": _utc(values.get("date_time"))}
        for v in values.values():
            if isinstance(v, dict) and str(v.get("code")) in POLLUTANTS:
                x = _num(v.get("value"))
                if x is not None and x >= 0:
                    row[POLLUTANTS[str(v["code"])]] = round(x, 1)
        if row["name"] and row["at"] and len(row) > 5:
            out.append(row)
    return out


def fetch_air(state: dict):
    credit = {"credit": "Department of Labour Inspection, Cyprus", "licence": "CC BY-SA 4.0", "url": "https://www.airquality.dli.mlsi.gov.cy/"}
    return _readings(state, "air", "Air quality stations", AIR_URL, parse_air, credit)


def _readings(state: dict, key: str, name: str, url: str, parse, credit: dict):
    """Stations with their newest reading; the last known ones, for up to a day, when the source does not answer."""
    note = ""
    try:
        rows = parse(_get(url))
        if not rows:
            raise ValueError("no stations in the answer")
        state[key] = rows
    except Exception as e:
        rows, note = _fresh(state.get(key) or [], KEEP_H), f"; not answering now ({_short(e)})"
        if not rows:
            return None, {"name": name, "note": f"no readings{note}", "ok": False, "live": True}
    newest = max(r["at"] for r in rows)
    return {**credit, "stations": rows}, {"name": name, "note": f"{len(rows)} stations, newest reading {newest[11:16]} UTC, {credit['credit']} ({credit['licence']}){note}", "ok": not note, "live": True}


# ------------------------------------------------------------------ traffic cameras and road reports (DATEX II)
def parse_cameras(speed: bytes, cctv: bytes) -> list[dict]:
    out = []
    for e in _parts(ET.fromstring(speed), "trafficEquipment"):
        names = _parts(e, "equipmentName")
        text = _word(next((n for n in names if _word(n, "lang") == "en"), names[0] if names else e), "value")
        m, p, town = re.match(r"(\d+)\s*[-\u2013]\s*(.*)", text), _place(_word(e, "latitude"), _word(e, "longitude")), next(iter(_parts(e, "addressLineText")), None)
        if p:
            out.append({"kind": "speed", "name": (m[2] if m else text).strip(), "number": m[1] if m else None, "town": _word(town, "value") if town is not None else None, "lat": p[0], "lon": p[1]})
            greek = next((_word(n, "value") for n in names if _word(n, "lang") == "el"), "")
            greek = re.sub(r"^\d+\s*[-–]\s*", "", greek).strip()
            if greek != out[-1]["name"] and any(c.isalpha() for c in greek):
                out[-1]["el"] = greek
    for e in _parts(ET.fromstring(cctv), "measurementSiteRecord"):
        p = _place(_word(e, "latitude"), _word(e, "longitude"))
        if p:
            out.append({"kind": "cctv", "name": _word(e, "value"), "lat": p[0], "lon": p[1]})
    return out


def fetch_cameras(state: dict):
    name, old, note = "Traffic cameras", state.get("cameras"), ""
    if not old or _due(state, "cameras", 86400):  # new cameras are rare: one look a day
        try:
            rows = parse_cameras(_get(NAP + "traffic_enforcement_cameras/"), _get(NAP + "its_sensors/CCTV/"))
            if not rows:
                raise ValueError("no cameras in the answer")
            state["cameras"] = old = rows
            _mark(state, "cameras")
        except Exception as e:
            note = f"; not answering now ({_short(e)})"
    if not old:
        return None, {"name": name, "note": f"no list{note}", "ok": False, "live": True}
    n = sum(c["kind"] == "cctv" for c in old)
    return old, {"name": name, "note": f"{len(old) - n} speed and red-light cameras, {n} CCTV cameras (places only), National Access Point (CC BY 4.0){note}", "ok": not note, "live": True}


def parse_roads(raw: bytes) -> list[dict]:
    root = ET.fromstring(raw)
    m, out = re.search(r"([+-])(\d\d):(\d\d)$", _word(root, "publicationTime")), []
    zone = timezone((-1 if m[1] == "-" else 1) * timedelta(hours=int(m[2]), minutes=int(m[3]))) if m else None  # the reports have no zone: the file's own time names it
    for e in _parts(root, "trafficElement"):
        said = {_word(c, "commentType"): _word(c, "value") for c in _parts(e, "comment")}
        kind, sub, p, at = said.get("type"), said.get("subtype") or "", _place(_word(e, "latitude"), _word(e, "longitude")), _utc(said.get("report_time"), zone)
        if kind in REPORT_HOURS and "POT_HOLE" not in sub and p and at:
            out += _fresh([{"type": kind, "sub": sub, "name": (said.get("street") or "").strip(), "lat": p[0], "lon": p[1], "at": at}], REPORT_HOURS[kind])
    return sorted(out, key=lambda r: r["at"])


def fetch_roads(state: dict):
    try:
        rows = parse_roads(_get(NAP + "waze_alerts/"))
    except Exception as e:
        return None, {"name": "Road reports", "note": f"none this time ({_short(e)})", "ok": False, "live": True}
    n = {k: sum(r["type"] == k for r in rows) for k in REPORT_HOURS}
    return rows, {"name": "Road reports", "note": f"{n['JAM']} jams, {n['ACCIDENT']} crashes, {n['ROAD_CLOSED']} closures, {n['HAZARD']} hazards, from Waze drivers through the National Access Point (CC BY 4.0)", "ok": True, "live": True}
