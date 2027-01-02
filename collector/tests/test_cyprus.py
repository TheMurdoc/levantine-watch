"""Run: python collector/tests/test_cyprus.py   Weather, air quality, cameras and road reports from made-up answers in the shape seen on 26 December 2026."""
import json
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import cyprus  # noqa: E402


def local(minutes_ago, seconds=True):
    t = datetime.now(timezone.utc) - timedelta(minutes=minutes_ago)
    from zoneinfo import ZoneInfo
    return t.astimezone(ZoneInfo("Asia/Nicosia")).strftime("%Y-%m-%d %H:%M" + (":%S" if seconds else ""))


def station(code, lat, lon):
    return f"<station><station_code>{code}</station_code><station_latitude>{lat}</station_latitude><station_longitude>{lon}</station_longitude></station>"


def seen(code, when, **values):
    rows = "".join(f"<observation><observation_name>{n}</observation_name><observation_value>{v}</observation_value><observation_unit>x</observation_unit></observation>" for n, v in values.items())
    return f"<observations><station_code>{code}</station_code><date_time>{when}</date_time>{rows}</observations>"


T, W, D = "Air Temperature (1.2m)", "Wind Speed (10m)", "Wind Direction (10m)"
WEATHER = ("<meteorology><copyright>c</copyright><stations>" + station("ATHALASSA", "35.140957", "33.396579") + station("LCLK", "34.873476", "33.617338") + station("CAVO_GRECO", "34.971012", "34.070785")
           + station("EMPTY", "35.0", "33.0") + station("ABROAD", "48.1", "11.5") + "</stations>"
           + seen("ATHALASSA", "2026-12-26 20:40 (Local Time)", **{T: "13.7", "Extreme Day Max. Temp.": "17.9", "Extreme Day Min. Temp.": "6.2", W: "7.5", D: "191", "Relative Humidity (1.2m)": "77", "Accumulated Rainfall (10 min.)": "0.00", "Atmospheric Pressure (Station Level)": "998.1", "Snow Depth": ""})
           + seen("LCLK", "2026-07-01 09:10 (Local Time)", **{T: "30.1", W + " at Runway 22": "2.3", D + " at Runway 22": "300", "Atmospheric Pressure (QNH)": "1017.4"})
           + seen("CAVO_GRECO", "2026-12-26 20:40 (Local Time)", **{T: "---"}) + seen("EMPTY", "", **{T: "9"}) + seen("ABROAD", "2026-12-26 20:40 (Local Time)", **{T: "1"}) + seen("NOWHERE", "2026-12-26 20:40 (Local Time)", **{T: "1"})
           + "</meteorology>").encode()
rows = {r["code"]: r for r in cyprus.parse_weather(WEATHER)}
assert set(rows) == {"ATHALASSA", "LCLK"}, rows
assert rows["ATHALASSA"] == {"code": "ATHALASSA", "name": "Athalassa", "lat": 35.14096, "lon": 33.39658, "at": "2026-12-26T18:40:00Z", "t": 13.7, "tmax": 17.9, "tmin": 6.2, "wind": 7.5, "dir": 191.0, "rh": 77.0, "rain": 0.0}
assert (rows["LCLK"]["name"], rows["LCLK"]["at"], rows["LCLK"]["wind"], rows["LCLK"]["dir"], rows["LCLK"]["hpa"]) == ("Larnaca Airport", "2026-07-01T06:10:00Z", 2.3, 300.0, 1017.4)  # summer time

AIR = json.dumps({"data": {"station_1": {"name_en": "Nicosia - Traffic Station ", "type_en": "Traffic", "latitude": "35.15192246950294", "longitude": "33.347919957077806", "pollutants": {"date_time": "2026-12-26 20:00:00",
      "pollutant_5": {"code": "5", "notation": "PM\u2081\u2080", "value": "28.20151000"}, "pollutant_6001": {"code": "6001", "value": "13.62478000"}, "pollutant_8": {"code": "8", "value": "-1.2"}, "pollutant_9": {"code": "9", "value": "20.9"}, "pollutant_10": {"code": "10", "value": None}}},
      "station_2": {"name_en": "No readings", "type_en": "Urban", "latitude": "35.1", "longitude": "33.3", "pollutants": []}, "station_3": {"name_en": "No place", "pollutants": {}}}, "method": "GET"}).encode()
assert cyprus.parse_air(AIR) == [{"name": "Nicosia - Traffic Station", "kind": "Traffic", "lat": 35.15192, "lon": 33.34792, "at": "2026-12-26T18:00:00Z", "pm10": 28.2, "pm25": 13.6}]

NS = 'xmlns="http://datex2.eu/schema/3/x" xmlns:common="http://datex2.eu/schema/3/common" xmlns:location="http://datex2.eu/schema/3/locationReferencing" xmlns:traffic="https://datex2.eu/schema/3/traffic"'


def spot(lat, lon):
    return f"<location:location><location:pointByCoordinates><location:pointCoordinates><common:latitude>{lat}</common:latitude><common:longitude>{lon}</common:longitude></location:pointCoordinates></location:pointByCoordinates></location:location>"


def said(text, lang="en"):
    return f"<common:value>{text}</common:value><common:lang>{lang}</common:lang>"


def report(kind, sub, street, when, lat=34.9, lon=33.6):
    return "<traffic:trafficElement><common:generalPublicComment>" + "".join(f"<common:comment><common:commentType>{k}</common:commentType>{said(v)}</common:comment>" for k, v in (("type", kind), ("subtype", sub), ("street", street), ("report_time", when)) if v) + f"</common:generalPublicComment>{spot(lat, lon)}</traffic:trafficElement>"


SPEED = (f"<?xml version='1.0' encoding='UTF-8'?><TrafficEquipmentPublication {NS}><trafficEquipment><equipmentName>{said('11201 \u2013 \u039b\u03b5\u03c9\u03c6\u03cc\u03c1\u03bf\u03c2', 'el')}</equipmentName><equipmentName>{said('11201 - Test Ave NB @ First St')}</equipmentName>"
         f"<equipmentAddress><common:addressLineText>{said('Lefkosia')}</common:addressLineText></equipmentAddress>{spot(35.134, 33.32992)}</trafficEquipment><trafficEquipment><equipmentName>{said('Far away')}</equipmentName>{spot(1, 2)}</trafficEquipment></TrafficEquipmentPublication>").encode()
CCTV = f"<MeasurementSiteTablePublication {NS}><measurementSiteTable><measurementSiteRecord><measurementSiteName>{said('A1 - Test Exit')}</measurementSiteName>{spot(34.834444, 33.387713)}</measurementSiteRecord></measurementSiteTable></MeasurementSiteTablePublication>".encode()
CAMERAS = [{"kind": "speed", "name": "Test Ave NB @ First St", "number": "11201", "town": "Lefkosia", "lat": 35.134, "lon": 33.32992}, {"kind": "cctv", "name": "A1 - Test Exit", "lat": 34.83444, "lon": 33.38771}]
CAMERAS[0]["el"] = "Λεωφόρος"
assert cyprus.parse_cameras(SPEED, CCTV) == CAMERAS


def roads(offset):
    h = timedelta(hours=offset)
    at = lambda m: (datetime.now(timezone.utc) - timedelta(minutes=m) + h).strftime("%Y-%m-%d %H:%M:%S")  # noqa: E731
    return (f'<d2LogicalModel {NS}><p:publicationTime xmlns:p="https://datex2.eu/schema/3/publication">{at(0).replace(" ", "T")}.198943+0{offset}:00</p:publicationTime>' + report("JAM", "JAM_HEAVY_TRAFFIC", "Jam Street", at(20)) + report("JAM", "", "Old jam", at(200))
            + report("ROAD_CLOSED", "", "Closed Road", at(600)) + report("ROAD_CLOSED", "", "Long closed", at(3000)) + report("HAZARD", "HAZARD_ON_ROAD_POT_HOLE", "Pot hole", at(5)) + report("ACCIDENT", "", "", at(45)) + report("POLICE", "", "Hidden", at(5)) + report("JAM", "", "Abroad", at(5), 48, 11) + "</d2LogicalModel>").encode()


for offset in (2, 3):  # winter and summer time, as the file itself says
    got = cyprus.parse_roads(roads(offset))
    assert [(r["type"], r["name"]) for r in got] == [("ROAD_CLOSED", "Closed Road"), ("ACCIDENT", ""), ("JAM", "Jam Street")], got
    age = datetime.now(timezone.utc) - datetime.fromisoformat(got[-1]["at"].replace("Z", "+00:00"))
    assert timedelta(minutes=19) < age < timedelta(minutes=22), age

# the fetchers: answers, silence, and what is kept
answers = {}


class Reply:
    def __init__(self, body):
        self.content = body

    def raise_for_status(self):
        pass


def get(url, headers=None, timeout=None):
    assert "levantine-watch" in headers["User-Agent"] and timeout
    if url not in answers:
        raise cyprus.requests.ConnectionError("no route")
    asked.append(url)
    return Reply(answers[url])


cyprus.requests.get, asked, state = get, [], {}
for fetch in (cyprus.fetch_weather, cyprus.fetch_air, cyprus.fetch_cameras, cyprus.fetch_roads):  # nothing answers and nothing is known
    data, status = fetch(state)
    assert data is None and status["ok"] is False and "ConnectionError" in status["note"], status
fresh = WEATHER.replace(b"2026-12-26 20:40", local(12, False).encode())
answers = {cyprus.WEATHER_URL: fresh, cyprus.AIR_URL: AIR.replace(b"2026-12-26 20:00:00", local(50).encode()), cyprus.NAP + "traffic_enforcement_cameras/": SPEED, cyprus.NAP + "its_sensors/CCTV/": CCTV, cyprus.NAP + "waze_alerts/": roads(2)}
weather, status = cyprus.fetch_weather(state)
assert weather["licence"] == "CC BY 4.0" and [s["name"] for s in weather["stations"]] == ["Athalassa", "Larnaca Airport"] and status["ok"] and "2 stations" in status["note"], status
air, status = cyprus.fetch_air(state)
assert air["licence"] == "CC BY-SA 4.0" and len(air["stations"]) == 1 and status["ok"]
cameras, status = cyprus.fetch_cameras(state)
assert cameras == CAMERAS and "1 speed and red-light cameras, 1 CCTV" in status["note"]
asked.clear()
assert cyprus.fetch_cameras(state)[0] == CAMERAS and not asked, "the cameras are asked for once a day"
got, status = cyprus.fetch_roads(state)
assert len(got) == 3 and status["note"].startswith("1 jams, 1 crashes, 1 closures, 0 hazards")
answers = {}
weather, status = cyprus.fetch_weather(state)
assert [s["name"] for s in weather["stations"]] == ["Athalassa"] and status["ok"] is False and "not answering" in status["note"], "readings of the last day stay, older ones go"
state["_t"]["cameras"] = 0
assert cyprus.fetch_cameras(state)[0] == CAMERAS and cyprus.fetch_cameras(state)[1]["ok"] is False
assert cyprus.fetch_roads(state)[0] is None
answers = {cyprus.WEATHER_URL: b"<html>Sorry", cyprus.AIR_URL: b"[]", cyprus.NAP + "waze_alerts/": b"x" * (cyprus.MAX_BYTES + 1)}
assert cyprus.fetch_weather({})[0] is None and cyprus.fetch_air({})[0] is None and "too large" in cyprus.fetch_roads({})[1]["note"]
json.dumps(state)
print("test_cyprus: ok")
