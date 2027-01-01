#!/usr/bin/env python3
"""Levantine Watch live collector.

Runs on a schedule (GitHub Actions) and writes:
  <out>/live.json   what the dashboard loads (aircraft, vessels, GNSS hexes, headlines, source status)
  <out>/state.json  rolling state carried between runs (GNSS window, vessel details)
  <out>/buses/      bus timetables for the 3D map, made by buses.py from the operators' zips once a week

Every source is optional and fails soft: a broken source is reported in `sources`
and the rest of the file is still written.

Environment
  OPENWATERS_TOKEN    optional Open Waters AIS token (vessels). Ships work without it.
  AIS_SKIP_SOURCES    leave out ships from these suppliers, e.g. "aishub" (default: none)
  NEWSAPI_KEY         optional NewsAPI.org key (adds to the RSS headlines).
  PAGES_BASE_URL      e.g. https://themurdoc.github.io/levantine-watch/ (to read the previous state.json)
  GNSS_WINDOW_HOURS   rolling window for GNSS hexes (default 6)
  HAPI_APP_IDENTIFIER HDX HAPI app identifier (humanitarian context); GDACS needs no key
  NMS_CLIENT_ID / NMS_CLIENT_SECRET / NMS_ENV   FAA NMS-API (airspace NOTAMs), see collector/nms.py
  AIRNAV_API_TOKEN    AirNav Radar On Demand API (routes; AIRNAV_MODE=area adds aircraft), see collector/extra.py
  NAVTEX_INBOX_FILE   NAVTEX inbox issues fetched by the workflow, see collector/navtex.py
  SEALAGOM_API_TOKEN  SeaLagom warnings feed (NAVAREA / coastal / NAVTEX text), see collector/navtex.py
  (see README.md for the other optional keys)

ACLED is never collected here. This script feeds the PUBLIC site; ACLED data is licensed for
internal research use only and is handled by the private local build (private/acled_private.py).
"""
from __future__ import annotations

import argparse
import json
import os
import re
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

import requests

sys.path.insert(0, str(Path(__file__).resolve().parent))
import buses  # noqa: E402
import cyprus  # noqa: E402
import dams  # noqa: E402
import extra  # noqa: E402
import navtex  # noqa: E402
import nms  # noqa: E402
import spoof  # noqa: E402

# Map extent of the dashboard (matches the page's linear lat/lon grid).
LAT_MIN, LAT_MAX = 29.0, 37.3
LON_MIN, LON_MAX = 32.0, 40.2
# AIS only: the Crete-Cyprus cable corridor west of the old map edge, where the GSI survey ships work.
# Set AIS_CORRIDOR=0 to ask for the main box only.
AIS_CORRIDOR = (33.3, 36.2, 23.5, 32.0)  # lat_min, lat_max, lon_min, lon_max
# Aircraft and GNSS hexagons cover the wide extent: west to Crete, Rhodes and the Turkish south-west coast
# (the page already draws that area). AIS keeps the boxes above.
AIR_BOX = (29.0, 37.3, 23.0, 40.2)  # lat_min, lat_max, lon_min, lon_max (same as navtex.REGION / nms.REGION)
# Five 250 nm circles: four over the Levant box, one centred south-east of Crete that reaches Kythira,
# Rhodes, Bodrum and Fethiye, and overlaps the Cyprus circles at 29 E.
AIR_POINTS = [(35.3, 33.8), (35.3, 38.4), (31.2, 33.8), (31.2, 38.4), (34.8, 27.4)]
AIR_RADIUS_NM = 250
AIR_PROVIDERS = [
    ("airplanes.live", "https://api.airplanes.live/v2/point/{lat}/{lon}/{r}"),
    ("adsb.lol", "https://api.adsb.lol/v2/point/{lat}/{lon}/{r}"),
    ("adsb.fi", "https://opendata.adsb.fi/api/v2/lat/{lat}/lon/{lon}/dist/{r}"),
]
H3_RES = 4
UA = {"User-Agent": "levantine-watch/1.0 (+https://github.com/TheMurdoc/levantine-watch)"}

NEWS_EXCLUDE = re.compile(r"\b(football|basketball|tennis|horoscope|recipe|fashion|celebrity|lifestyle|travel deals)\b|/sport", re.I)
RSS_FEEDS = [
    ("Cyprus Mail", "https://cyprus-mail.com/feed/"),
    ("in-cyprus", "https://in-cyprus.philenews.com/feed/"),
    ("BBC Middle East", "https://feeds.bbci.co.uk/news/world/middle_east/rss.xml"),
    ("Al Jazeera", "https://www.aljazeera.com/xml/rss/all.xml"),
]
NEWS_KEYWORDS = re.compile(
    r"\b(cyprus|cypriot|nicosia|limassol|larnaca|famagusta|kyrenia|lebanon|lebanese|beirut|hezbollah|israel|israeli|gaza|"
    r"west bank|syria|syrian|damascus|jordan|egypt|sinai|suez|turkey|t[uü]rkiye|turkish|eastern mediterranean|"
    r"east med|levant|red sea|houthi|navy|frigate|warship|gnss|gps jamming|spoofing)\b", re.I)

# AIS ship type code -> text understood by the page's vessel classifier.
def ais_type_text(code) -> str | None:
    try:
        c = int(code)
    except (TypeError, ValueError):
        return None
    named = {30: "Fishing", 31: "Towing", 32: "Towing (large)", 33: "Dredging", 34: "Diving ops", 35: "Military Ops",
             36: "Sailing Vessel", 37: "Pleasure Craft", 50: "Pilot Vessel", 51: "Search and Rescue", 52: "Tug",
             53: "Port Tender", 54: "Anti-pollution", 55: "Law Enforcement", 58: "Medical Transport"}
    if c in named:
        return named[c]
    if 20 <= c <= 29: return "Wing in Ground"
    if 40 <= c <= 49: return "High Speed Craft"
    if 60 <= c <= 69: return "Passenger"
    if 70 <= c <= 79: return "Cargo"
    if 80 <= c <= 89: return "Tanker"
    return "Other"

# Maritime Identification Digits -> flag (ISO 3166 alpha-3), regional + common flags of convenience.
MID = {
    **{m: "CYP" for m in (209, 210, 212)}, **{m: "GRC" for m in (237, 239, 240, 241)}, 271: "TUR", 450: "LBN",
    428: "ISR", 468: "SYR", 438: "JOR", 622: "EGY", **{m: "MLT" for m in (215, 229, 248, 249, 256)},
    636: "LBR", 637: "LBR", 538: "MHL", **{m: "PAN" for m in (351, 352, 353, 354, 355, 356, 357, 370, 371, 372, 373, 374)},
    **{m: "BHS" for m in (308, 309, 311)}, 477: "HKG", **{m: "SGP" for m in (563, 564, 565, 566)},
    **{m: "GBR" for m in (232, 233, 234, 235)}, **{m: "DEU" for m in (211, 218)}, **{m: "FRA" for m in (226, 227, 228)},
    247: "ITA", **{m: "ESP" for m in (224, 225)}, 273: "RUS", **{m: "CHN" for m in (412, 413, 414)},
    **{m: "USA" for m in (338, 366, 367, 368, 369)}, 403: "SAU", 470: "ARE", 466: "QAT", 572: "TUV", 667: "SLE",
    613: "CMR", 341: "KNA", 312: "BLZ", 518: "COK", 620: "COM", 671: "TGO", 244: "NLD", 245: "NLD", 246: "NLD",
    219: "DNK", 220: "DNK", 257: "NOR", 258: "NOR", 259: "NOR", 230: "FIN", 265: "SWE", 266: "SWE", 272: "UKR",
    214: "MDA", 267: "SVK", 273: "RUS", 422: "IRN", 425: "IRQ", 419: "IND", 533: "MYS", 574: "VNM", 440: "KOR", 441: "KOR",
    431: "JPN", 432: "JPN", 725: "CHL", 710: "BRA",
}

def flag_of(mmsi: str) -> str | None:
    return MID.get(int(mmsi[:3])) if mmsi and mmsi[:3].isdigit() and len(mmsi) == 9 else None

def now_utc() -> datetime:
    return datetime.now(timezone.utc)

def iso(dt: datetime) -> str:
    return dt.strftime("%Y-%m-%dT%H:%M:%SZ")

def in_box(lat, lon) -> bool:
    return lat is not None and lon is not None and LAT_MIN <= lat <= LAT_MAX and LON_MIN <= lon <= LON_MAX


def ais_boxes() -> list[tuple[float, float, float, float]]:
    boxes = [(LAT_MIN, LAT_MAX, LON_MIN, LON_MAX)]
    if os.environ.get("AIS_CORRIDOR", "1") != "0":
        boxes.append(AIS_CORRIDOR)
    return boxes


def in_air_box(lat, lon) -> bool:
    a, b, c, d = AIR_BOX
    return lat is not None and lon is not None and a <= lat <= b and c <= lon <= d


def in_ais_area(lat, lon) -> bool:
    return lat is not None and lon is not None and any(a <= lat <= b and c <= lon <= d for a, b, c, d in ais_boxes())

def log(*a):
    print("[collect]", *a, file=sys.stderr, flush=True)


# ------------------------------------------------------------------ previous state
def load_previous_state(out: Path) -> dict:
    local = out / "state.json"
    if local.exists():
        try:
            return json.loads(local.read_text(encoding="utf-8"))
        except Exception:
            pass
    base = os.environ.get("PAGES_BASE_URL", "").strip()
    if base:
        url = base.rstrip("/") + "/data/state.json"
        try:
            r = requests.get(url, headers=UA, timeout=15, params={"t": int(time.time())})
            if r.ok:
                log("loaded previous state from", url)
                return r.json()
            log("no previous state at", url, r.status_code)
        except Exception as e:
            log("previous state fetch failed:", e)
    return {}


# ------------------------------------------------------------------ aircraft
def fetch_aircraft() -> tuple[list[dict], dict, list[dict]]:
    """Returns (flights, source_status, raw readsb records for GNSS)."""
    last_err = None
    for name, tpl in AIR_PROVIDERS:
        seen: dict[str, dict] = {}
        try:
            for i, (lat, lon) in enumerate(AIR_POINTS):
                if i:
                    time.sleep(1.5)  # public APIs allow ~1 request/second
                r = requests.get(tpl.format(lat=lat, lon=lon, r=AIR_RADIUS_NM), headers=UA, timeout=25)
                r.raise_for_status()
                for a in (r.json().get("ac") or r.json().get("aircraft") or []):
                    if a.get("hex"):
                        seen[a["hex"]] = a
            raw = [a for a in seen.values() if in_air_box(a.get("lat"), a.get("lon"))]
            flights = []
            for a in raw:
                alt = a.get("alt_baro")
                on_ground = alt == "ground"
                flights.append({
                    "lat": round(a["lat"], 4), "lon": round(a["lon"], 4), "hex": a.get("hex"),
                    "callsign": (a.get("flight") or "").strip() or None, "reg": a.get("r"), "type": a.get("t"),
                    "alt": 0 if on_ground else (alt if isinstance(alt, (int, float)) else a.get("alt_geom")),
                    "spd": round(a["gs"]) if isinstance(a.get("gs"), (int, float)) else None,
                    "trk": round(a["track"]) if isinstance(a.get("track"), (int, float)) else (round(a["true_heading"]) if isinstance(a.get("true_heading"), (int, float)) else None),
                    "mil": bool((a.get("dbFlags") or 0) & 1), "cat": a.get("category"), "sq": a.get("squawk"),
                    "gnd": on_ground or None, "nacp": a.get("nac_p"), "src": name + " ADS-B",
                })
            flights.sort(key=lambda f: (not f["mil"], f["callsign"] or "zzz"))
            log(f"aircraft: {len(flights)} from {name}")
            return flights, {"name": name, "note": f"live aircraft positions ({len(flights)} in area)", "ok": True, "live": True}, raw
        except Exception as e:
            last_err = f"{name}: {str(e)[:120]}"
            log("aircraft provider failed:", last_err)
    return [], {"name": "ADS-B aggregators", "note": f"no aircraft this run ({last_err})", "ok": False, "live": True}, []


# ------------------------------------------------------------------ GNSS (from ADS-B NACp)
def update_gnss(raw: list[dict], state: dict, window_h: float, t_now: datetime) -> tuple[dict, dict]:
    import h3
    runs = [r for r in state.get("gnss_runs", []) if (t_now.timestamp() - r["t"]) <= window_h * 3600]
    cells: dict[str, list] = {}
    for a in raw:
        np_ = a.get("nac_p")
        if not isinstance(np_, (int, float)) or not str(a.get("type", "adsb")).startswith("adsb"):
            continue
        c = h3.latlng_to_cell(a["lat"], a["lon"], H3_RES)
        e = cells.setdefault(c, [0.0, 0, []])
        e[0] += np_; e[1] += 1; e[2].append(a["hex"])
    if cells:
        runs.append({"t": int(t_now.timestamp()), "cells": cells})
    agg: dict[str, list] = {}
    for r in runs:
        for c, (s, n, ids) in r["cells"].items():
            e = agg.setdefault(c, [0.0, 0, set()])
            e[0] += s; e[1] += n; e[2].update(ids)
    hexes = []
    for c, (s, n, ids) in agg.items():
        npm = s / n
        b = [[round(la, 4), round(lo, 4)] for la, lo in h3.cell_to_boundary(c)]
        hexes.append({"b": b, "np": round(npm, 2), "samples": n, "aircraft": len(ids), "sev": round(max(0.0, min(1.0, (9 - npm) / 9)), 3)})
    state["gnss_runs"] = runs
    status = {"name": "GNSS (ADS-B NACp)", "note": f"accuracy per H3 hexagon, rolling {window_h:g} h window, {len(runs)} runs", "ok": bool(hexes), "live": True}
    return {"window_h": window_h, "updated": iso(t_now), "hexes": hexes}, status


def cross_check_gnss(wb_hexes: list[dict], state: dict) -> int:
    """Adds the independent ADS-B aggregator NACp (our rolling window) to each Wingbits hexagon as x_np / x_ac.
    Both grids are H3; they are compared at the coarser of the two resolutions. Returns how many hexagons matched."""
    import h3
    if not wb_hexes or not wb_hexes[0].get("h3"):
        return 0
    res = min(H3_RES, h3.get_resolution(wb_hexes[0]["h3"]))
    agg: dict[str, list] = {}
    for r in state.get("gnss_runs", []):
        for c, (s, n, ids) in r["cells"].items():
            e = agg.setdefault(h3.cell_to_parent(c, res) if h3.get_resolution(c) > res else c, [0.0, 0, set()])
            e[0] += s; e[1] += n; e[2].update(ids)
    n_x = 0
    for x in wb_hexes:
        x["h3"] = h3.int_to_str(h3.str_to_int(x["h3"]))  # canonical form (Wingbits zero-pads, older cached grids too)
        k = h3.cell_to_parent(x["h3"], res) if h3.get_resolution(x["h3"]) > res else x["h3"]
        if k in agg:
            s, n, ids = agg[k]
            x["x_np"], x["x_ac"] = round(s / n, 2), len(ids)
            n_x += 1
    return n_x


# ------------------------------------------------------------------ vessels (Open Waters AIS)
OPENWATERS_URL = "https://ais.openwaters.io/v1/vessels"
AIS_MAX_AGE_MIN = 60
AIS_NOTICE = "Ship positions are for display on this page only. AISHub does not allow them to be passed on: https://www.aishub.net/terms"
VOLUNTEERS = ("station", "udp", "mmsi", "peer")


def _ais_credit(source: str, attribution: dict) -> dict:
    """The credit a supplier asks for, shown next to the ships on the page."""
    if source == "aishub":
        return {"text": "Data: AISHub contributors", "url": "https://www.aishub.net"}
    if source in VOLUNTEERS:
        return {"text": "Contains information from the Open Waters AIS volunteer database, ODbL 1.0", "url": "https://openwaters.io/ais/faq/license/"}
    return {"text": str(attribution.get(source) or source), "url": "https://openwaters.io/ais/faq/license/"}


def _openwaters(box: tuple[float, float, float, float]) -> dict:
    """Ships heard in one box in the last hour, as GeoJSON. Needs no key for a box of up to 100 square degrees."""
    a, b, c, d = box
    age = f"{AIS_MAX_AGE_MIN}m"
    token = os.environ.get("OPENWATERS_TOKEN", "").strip()
    for wait in (3, 10, None):
        try:
            r = requests.get(OPENWATERS_URL, timeout=40, headers={**UA, **({"Authorization": "Bearer " + token} if token else {})},
                             params={"bbox": f"{a},{c},{b},{d}", "kind": "vessel", "max_age": age, "max_age_moving": age})
            if r.ok:
                return r.json()
            why = f"HTTP {r.status_code} {r.text.strip()[:120]}"
            if r.status_code != 429 and r.status_code < 500:
                break                                     # our request is wrong: asking again will not help
        except (requests.RequestException, ValueError) as e:
            why = e.__class__.__name__
        if wait is None:
            break
        time.sleep(wait)
    raise RuntimeError(why)


def fetch_vessels() -> tuple[list[dict] | None, dict, list[dict]]:
    """Ships in the AIS boxes, the status line, and the credits to show with them."""
    skip = {s.strip() for s in os.environ.get("AIS_SKIP_SOURCES", "").split(",") if s.strip()}
    ships: dict[str, dict] = {}
    attribution: dict[str, str] = {}
    problems = []
    now = time.time()
    for box in ais_boxes():
        try:
            answer = _openwaters(box)
        except Exception as e:
            problems.append(str(e))
            log("Open Waters AIS failed:", e)
            continue
        attribution.update(answer.get("attribution") or {})
        if answer.get("truncated"):
            problems.append("the source cut its list")
        for f in answer.get("features") or []:
            p = f.get("properties") or {}
            lon, lat = ((f.get("geometry") or {}).get("coordinates") or [None, None])[:2]
            mmsi, source = str(p.get("mmsi") or ""), str(p.get("source") or "unknown").split(":")[0]
            try:
                age = max(0.0, (now - datetime.fromisoformat(str(p.get("seen")).replace("Z", "+00:00")).timestamp()) / 60)
            except ValueError:
                continue
            if not mmsi or p.get("kind", "vessel") != "vessel" or source in skip or age > AIS_MAX_AGE_MIN or not in_ais_area(lat, lon):
                continue
            if mmsi in ships and ships[mmsi]["age_min"] <= age:
                continue
            kind = ais_type_text(p.get("type"))
            ships[mmsi] = {
                "lat": round(lat, 5), "lon": round(lon, 5), "mmsi": mmsi, "name": p.get("name") or None,
                "imo": str(p["imo"]) if p.get("imo") else None, "callsign": p.get("callsign") or None,
                "type_specific": kind, "type": kind, "length": p.get("length") or None,
                "sog": p.get("sog"), "cog": p.get("cog"), "hdg": p.get("heading"), "status": p.get("nav_status"),
                "dest": p.get("destination") or None, "flag": flag_of(mmsi), "age_min": round(age, 1), "_by": source,
            }
    out = sorted(ships.values(), key=lambda v: (v["age_min"], v["name"] or "~"))
    count: dict[str, int] = {}
    for v in out:
        by = v.pop("_by")
        count[by] = count.get(by, 0) + 1
        v["src"] = "Open Waters AIS. " + _ais_credit(by, attribution)["text"]
    credits = [{"text": "Ships: Open Waters AIS", "url": "https://openwaters.io/ais/"}] if out else []
    for by in sorted(count, key=lambda k: -count[k]):
        credit = _ais_credit(by, attribution)
        if credit not in credits:
            credits.append(credit)
    note = f"{len(out)} ships heard in the last {AIS_MAX_AGE_MIN} min" + (" (" + ", ".join(f"{k} {n}" for k, n in count.items()) + ")" if count else "")
    if problems:
        note += "; " + "; ".join(dict.fromkeys(problems))
    status = {"name": "Open Waters AIS", "note": note, "ok": bool(out), "live": True}
    return (out if out or not problems else None), status, credits



# ------------------------------------------------------------------ news
def fetch_news(limit: int = 20, extra: list[dict] | None = None):
    items = list(extra or [])
    errors = []
    try:
        import feedparser
    except ImportError:
        feedparser = None
    for src, url in RSS_FEEDS if feedparser else []:
        try:
            r = requests.get(url, headers=UA, timeout=20)
            r.raise_for_status()
            feed = feedparser.parse(r.content)
            regional = src in ("Cyprus Mail", "in-cyprus")
            for e in feed.entries[:40]:
                title = (e.get("title") or "").strip()
                if not title or not (regional or NEWS_KEYWORDS.search(title + " " + (e.get("summary") or ""))):
                    continue
                if NEWS_EXCLUDE.search(title + " " + (e.get("link") or "")):
                    continue
                t = e.get("published_parsed") or e.get("updated_parsed")
                pub = datetime(*t[:6], tzinfo=timezone.utc) if t else now_utc()
                items.append({"title": title, "source": src, "url": e.get("link"), "publishedAt": iso(pub), "via": "rss"})
        except Exception as ex:
            errors.append(f"{src}: {ex.__class__.__name__}")
    key = os.environ.get("NEWSAPI_KEY", "").strip()
    if key:
        try:
            r = requests.get("https://newsapi.org/v2/everything", headers=UA, timeout=20, params={
                "q": "Cyprus OR Lebanon OR Syria OR Israel OR \"Eastern Mediterranean\"", "language": "en",
                "sortBy": "publishedAt", "pageSize": 20, "apiKey": key})
            r.raise_for_status()
            for a in r.json().get("articles", []):
                items.append({"title": a.get("title"), "source": (a.get("source") or {}).get("name"), "url": a.get("url"), "publishedAt": a.get("publishedAt")})
        except Exception as ex:
            errors.append(f"NewsAPI: {ex.__class__.__name__}")
    seen, out = set(), []
    for it in sorted(items, key=lambda x: x["publishedAt"] or "", reverse=True):
        k = re.sub(r"\W+", "", (it["title"] or "").lower())[:80]
        if k and k not in seen and it.get("url"):
            seen.add(k); out.append(it)
    allitems = out
    out = out[:limit]
    note = f"{len(out)} regional headlines (RSS{' + GDELT' if extra else ''}{' + NewsAPI' if key else ''})" + (f"; failed: {', '.join(errors)}" if errors else "")
    return (out or None), {"name": "Headlines", "note": note, "ok": bool(out), "live": True}, allitems


# ------------------------------------------------------------------ public-site guard
# Keys that only the private, local build may contain (ACLED events, ACLED-derived HAPI conflict counts).
PRIVATE_KEYS = ("conflict", "hapi_conflict", "acled", "private")


def scrub_private(live: dict, state: dict) -> None:
    """Make sure nothing licensed for private use can reach live.json / state.json on the public site."""
    for k in PRIVATE_KEYS:
        live.pop(k, None)
        state.pop(k, None)
    for k in ("acled", "hapi_conflict"):
        state.get("_t", {}).pop(k, None)
    live["sources"] = [s_ for s_ in live.get("sources", []) if not str(s_.get("name", "")).upper().startswith("ACLED")]


# ------------------------------------------------------------------ main
def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default="data", help="output directory (live.json, state.json)")
    args = ap.parse_args()
    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    t_now = now_utc()
    state = load_previous_state(out)
    scrub_private({}, state)
    if any(os.environ.get(k) for k in ("ACLED_EMAIL", "ACLED_PASSWORD", "ACLED_API_KEY")):
        log("WARNING: ACLED credentials are set but ignored. ACLED runs only in the private local build, never on the public site.")
    window_h = float(os.environ.get("GNSS_WINDOW_HOURS", "6"))
    state.pop("ais", None)  # ship positions used to be kept here; state.json is public, so they no longer are

    live: dict = {"generated": iso(t_now), "sources": []}

    flights, st, raw = fetch_aircraft()
    if flights:
        state["last_flights"] = {"t": int(t_now.timestamp()), "flights": flights}
    elif (state.get("last_flights") or {}).get("t", 0) > t_now.timestamp() - 1800:
        flights = state["last_flights"]["flights"]  # keep the previous run's aircraft (< 30 min) rather than an empty sky
        st["note"] += f"; showing previous run's {len(flights)} aircraft"
    live["sources"].append(st)
    an_fl, an_st = extra.fetch_airnav_area(state, have_adsb=bool(raw))
    if an_st:
        n_add = extra.merge_airnav(flights, an_fl)
        an_st["note"] += f"; {n_add} not seen by ADS-B added to the map"
        live["sources"].append(an_st)
    if not (extra._env("AIRNAV_API_TOKEN") or extra._env("AIRNAV_API_KEY")):
        live["sources"].append({"name": "AirNav Radar", "note": "not configured (AIRNAV_API_TOKEN)", "ok": False, "live": True})
    live["flights"] = flights
    try:
        gnss, st = update_gnss(raw, state, window_h, t_now)
        live["gnss"] = gnss
    except Exception as e:
        st = {"name": "GNSS (ADS-B NACp)", "note": f"failed: {e}", "ok": False, "live": True}
    wb, wst = extra.fetch_wingbits_gnss(state)
    if wb and wb.get("hexes"):
        live["gnss"] = wb  # Wingbits grid preferred; the ADS-B NACp window keeps accumulating as a fallback
        n_x = cross_check_gnss(wb["hexes"], state)
        st["note"] += f" (fallback; Wingbits in use, {n_x} Wingbits hexagons cross-checked against it)"
    live["sources"].append(st)
    if wst:
        live["sources"].append(wst)
    if raw and os.environ.get("SPOOF_INDICATORS", "1") != "0":
        try:
            net2, raw2, err2 = spoof.fetch_second_network(live["sources"][0]["name"], AIR_PROVIDERS, AIR_POINTS, AIR_RADIUS_NM, UA, in_air_box)
            flagged = spoof.analyse(raw, raw2)
            live["spoof"], sst = spoof.update(state, flagged, window_h, t_now, net2)
            if err2:
                sst["note"] += f" ({err2})"
            marks = {f["hex"]: f for f in flagged}
            for fl in flights:
                if fl.get("hex") in marks:
                    m = marks[fl["hex"]]
                    fl["spoof"] = {k: m[k] for k in ("methods", "offset_km", "alt_diff") if m.get(k) is not None}
        except Exception as e:
            sst = {"name": "GNSS spoofing indicators", "note": f"failed: {e.__class__.__name__}: {str(e)[:100]}", "ok": False, "live": True}
        live["sources"].append(sst)
    for s_ in extra.enrich_flights(flights, state):
        live["sources"].append(s_)

    vessels, st, credits = fetch_vessels()
    if vessels is not None:
        live["vessels"] = vessels
    if credits:
        live["ais_credits"], live["ais_notice"] = credits, AIS_NOTICE
    live["sources"].append(st)
    dd, ddst = extra.fetch_datadocked_area(state)
    if dd:
        have = {v["mmsi"] for v in (vessels or [])}
        extra_v = [dict(v, flag=flag_of(v["mmsi"])) for v in dd if v["mmsi"] not in have]  # the Open Waters position wins when both have the ship
        vessels = (vessels or []) + extra_v
        live["vessels"] = vessels
    if ddst:
        live["sources"].append(ddst)
    for s_ in extra.enrich_vessels(vessels or [], state):
        live["sources"].append(s_)

    gdelt, gst = extra.fetch_gdelt()
    news, st, allnews = fetch_news(extra=gdelt)
    if news:
        live["news"] = news
    live["sources"].append(st)
    live["sources"].append(gst)
    live["events"] = extra.events_from_headlines(allnews)

    for key, fn in (("hotspots", extra.fetch_firms), ("outages", extra.fetch_outages),
                    ("hazards", extra.fetch_gdacs), ("humanitarian", extra.fetch_hapi_context), ("navtex", navtex.fetch_navtex),
                    ("notams", nms.fetch_notams), ("weather", cyprus.fetch_weather), ("air", cyprus.fetch_air),
                    ("cameras", cyprus.fetch_cameras), ("roads", cyprus.fetch_roads), ("dams", dams.fetch_dams)):
        try:
            data_, st_ = fn(state)
        except Exception as e:  # never let one source break the run
            data_, st_ = None, {"name": key, "note": f"failed: {e}", "ok": False, "live": True}
        if data_ is not None:
            live[key] = data_
        live["sources"].extend(st_ if isinstance(st_, list) else [st_])

    # Bus timetables for the 3D map: files of their own in <out>/buses. Nothing goes into live.json. The zips come once a week at most, see buses.py
    try:
        _, st_ = buses.fetch_buses(state, out)
    except Exception as e:
        st_ = {"name": "Bus timetables", "note": f"failed: {e}", "ok": False, "live": False}
    live["sources"].append(st_)

    state["updated"] = iso(t_now)
    scrub_private(live, state)
    (out / "live.json").write_text(json.dumps(live, separators=(",", ":"), ensure_ascii=False), encoding="utf-8")
    (out / "state.json").write_text(json.dumps(state, separators=(",", ":"), ensure_ascii=False), encoding="utf-8")
    log("wrote", out / "live.json", f"flights={len(flights)} vessels={len(vessels or [])} hexes={len((live.get('gnss') or {}).get('hexes', []))} news={len(news or [])} "
        f"events={len(live.get('events', []))} hotspots={len(live.get('hotspots') or [])} outages={len(live.get('outages') or [])} "
        f"hazards={len(live.get('hazards') or [])} humanitarian={len((live.get('humanitarian') or {}).get('countries', []))} navtex={len(live.get('navtex') or [])} notams={len(live.get('notams') or [])} "
        f"weather={len((live.get('weather') or {}).get('stations', []))} air={len((live.get('air') or {}).get('stations', []))} cameras={len(live.get('cameras') or [])} roads={len(live.get('roads') or [])} dams={len((live.get('dams') or {}).get('list', []))}")
    for s_ in live["sources"]:
        log(f"  {'OK ' if s_.get('ok') else '-- '} {s_['name']}: {s_['note']}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
