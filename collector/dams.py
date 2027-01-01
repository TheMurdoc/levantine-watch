"""Water in the dams of Cyprus: how many million cubic metres each reservoir of the Water Development Department's daily bulletin holds.

  Source    The Department's own monitor, https://dams.wdd.moa.gov.cy/ ("Cyprus Dams Monitor", linked from its page
            https://www.gov.cy/moa-wdd/en/documents/dams-and-off-stream-ponds/reservoir-storage/). One address, /api/data, has all of it:
            the dams with capacity and place, the last reading of each month, and every daily reading of the last twelve months.
  Terms     The monitor states none. The Department publishes the same figures as open data in the national catalogue under CC BY 4.0
            (https://www.data.gov.cy/en/dataset/467, a file that was last renewed in November 2024). The credit names the Department.
  Why here  The monitor sends no permission for other web pages (no Access-Control-Allow-Origin, Cross-Origin-Resource-Policy: same-origin),
            so the 3D map cannot ask it. Its answer says 100 requests are allowed in its window; this module asks once in three hours,
            and once an hour after an answer that failed. The Department reads its dams on working days, in the morning.

The 3D map (3d/dams.js) draws each lake at its level and shows the numbers on a card. Every reading keeps its own day.
All of these dams are in the government-controlled area: the Department lists no other.
"""
from __future__ import annotations

import json
import re
import time
from datetime import date, datetime, timezone

from cyprus import _get, _num, _place
from extra import _due, _short

URL = "https://dams.wdd.moa.gov.cy/api/data"
EVERY_S, RETRY_S = 3 * 3600, 3600
KEEP_DAYS = 30          # the Department does not answer: its last readings stay this long, each with its day
MOST = 60               # dams in an answer; the bulletin has 21
OVER = 1.05             # a lake that spills is a little over its capacity; more than that is a mistake in the file
CREDIT = {"credit": "Water Development Department, Cyprus", "url": "https://dams.wdd.moa.gov.cy/"}
MONTH = re.compile(r"^\d{4}-\d\d$")


def _day(month: str, day) -> str | None:
    try:
        return date(int(month[:4]), int(month[5:7]), int(day)).isoformat()
    except (TypeError, ValueError):
        return None


def parse_dams(raw: bytes, today: date | None = None) -> list[dict]:
    """One row for each dam that has a reading with a day: name, capacity, place, the newest reading, the one a year before, and the last reading of each of the last 13 months."""
    today = today or datetime.now(timezone.utc).date()
    d = json.loads(raw)
    monthly, daily = d.get("monthly") or {}, d.get("daily") or {}
    out = []
    for dam in (d.get("dams") or [])[:MOST]:
        name, cap = str(dam.get("name") or "").strip(), _num(dam.get("capacity"))
        if not name or not cap or cap <= 0:
            continue
        ok = lambda v: v is not None and 0 <= v <= cap * OVER
        readings = sorted((day, v) for month, dams in daily.items() if MONTH.match(month) and isinstance(dams, dict) and isinstance(dams.get(name), dict)
                          for day, v in ((_day(month, k), _num(x)) for k, x in dams[name].items()) if day and day <= today.isoformat() and ok(v))
        if not readings:
            continue
        at, mcm = readings[-1]
        months = [[m, round(v, 3)] for m, v in sorted((m, _num(x.get(name))) for m, x in monthly.items() if MONTH.match(m) and isinstance(x, dict)) if m <= at[:7] and ok(v)][-13:]
        row = {"name": name, "capacity": round(cap, 3), "mcm": round(mcm, 3), "at": at, "months": months}
        p = _place(dam.get("lat"), dam.get("lng"))
        if p:
            row["lat"], row["lon"] = p
        # a year before: the reading of that day or of the week before it, else the last reading of that month
        y, m, dd = int(at[:4]) - 1, at[5:7], int(at[8:])
        then = _day(f"{y}-{m}", dd) or _day(f"{y}-{m}", dd - 1)
        near = [r for r in readings if then and r[0] <= then and (date.fromisoformat(then) - date.fromisoformat(r[0])).days <= 7]
        end = _num((monthly.get(f"{y}-{m}") or {}).get(name))
        if near:
            row["before"] = {"mcm": round(near[-1][1], 3), "at": near[-1][0]}
        elif ok(end):
            row["before"] = {"mcm": round(end, 3), "at": f"{y}-{m}"}
        out.append(row)
    return out


def fetch_dams(state: dict):
    name, kept = "Dams", state.get("dams")
    said = lambda data: f"{len(data['list'])} dams, newest reading {max(r['at'] for r in data['list'])}, {CREDIT['credit']}"
    if not _due(state, "dams", EVERY_S):
        if not kept:
            return None, {"name": name, "note": "no readings; waiting to retry", "ok": False, "live": False}
        return kept, {"name": name, "note": f"{said(kept)} (asked {kept['asked'][11:16]} UTC)", "ok": True, "live": False}
    try:
        rows = parse_dams(_get(URL))
        if not rows:
            raise ValueError("no dams in the answer")
        data = {**CREDIT, "asked": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"), "list": rows}
        state["dams"] = data
        state.setdefault("_t", {})["dams"] = int(time.time())
        return data, {"name": name, "note": said(data), "ok": True, "live": False}
    except Exception as e:
        state.setdefault("_t", {})["dams"] = int(time.time()) - EVERY_S + RETRY_S
        old = kept and (datetime.now(timezone.utc) - datetime.strptime(kept["asked"], "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=timezone.utc)).days
        if kept and old <= KEEP_DAYS:
            return kept, {"name": name, "note": f"{said(kept)}; not answering now ({_short(e)})", "ok": False, "live": False}
        state.pop("dams", None)
        return None, {"name": name, "note": f"no readings; not answering now ({_short(e)})", "ok": False, "live": False}
