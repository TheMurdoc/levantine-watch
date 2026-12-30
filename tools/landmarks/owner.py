#!/usr/bin/env python3
"""The owner's list, name by name: what stands on the map, and what is still missing. He wants all of it, not a part.

    python3 tools/landmarks/owner.py            every name in his text, in its order
    python3 tools/landmarks/owner.py L3         what task L3 has to build. Ends with an error as long as something is missing
    python3 tools/landmarks/owner.py all        the same for his whole list

Run it from the top of the checkout. wanted.json beside this file holds the list. A landmark stands when it has a model, a pin and a text."""
import json
import struct
import sys
from pathlib import Path

LIST = json.loads((Path(__file__).resolve().parent / "wanted.json").read_text(encoding="utf-8"))
NAMES = LIST.pop("names")                                        # [his words, [id, id]]
TASKS = {}                                                       # id: the tasks that have it on their list
for _task in LIST:
    for _w in LIST[_task]:
        TASKS.setdefault(_w["id"], []).append(_task)
PLACES = {w["id"]: w for places in LIST.values() for w in places}
MISSING = "STILL MISSING, all the rest is fine:"                 # run.py looks for these words


def number(x):
    return str(x.get("osm", "")).replace("https://www.openstreetmap.org/", "")


class Stands:
    """What the files of one version of the map hold. `read` gives the text of a file, or None."""

    def __init__(self, read):
        self.models = json.loads(read("3d/models.json") or '{"models": []}')["models"]
        self.pins = json.loads(read("3d/landmarks.json") or "[]")
        self.of = [{x["id"] for x in L} | {number(x) for x in L if number(x)} for L in (self.models, self.pins)]

    def lacks(self, i):
        """[] when it stands, or what it has not got."""
        keys = {i, PLACES.get(i, {}).get("osm") or i}
        return [what for what, have in zip(("a model", "a pin with its text"), self.of) if not keys & have]


def here(folder="."):
    def read(name):
        f = Path(folder) / name
        return f.read_text(encoding="utf-8") if f.exists() else None
    return read


def triangles(file):
    b = file.read_bytes()
    j = json.loads(b[20:20 + struct.unpack("<I", b[12:16])[0]])
    return sum(j["accessors"][p["indices"]]["count"] // 3 for m in j["meshes"] for p in m["primitives"] if "indices" in p)


def table(now, online=None, finished=()):
    """One line for each of his names, and how many of them stand. `online`: the version on the site. `finished`: tasks that are over."""
    lines, count = [], {"online": 0, "here": 0, "open": 0}
    for n, (name, ids) in enumerate(NAMES, 1):
        left = [i for i in ids if now.lacks(i)]
        if left:
            tasks = sorted({next((t for t in TASKS.get(i, []) if t not in finished), "L10") for i in left}, key=lambda t: int(t[1:]))
            alone = "to do in " if "a model" in now.lacks(left[0]) else "the model stands, pin and text in "
            said = (f"{len(ids) - len(left)} of {len(ids)} stand, the rest in " if len(ids) > 1 else alone) + ", ".join(tasks)
        else:
            said = "stands" if online is None else "online" if not any(online.lacks(i) for i in ids) else "ready on this PC, not online yet"
        count["open" if left else "online" if said == "online" else "here"] += 1
        lines.append(f"{n:3}  {name[:46]:48}{said}")
    return lines, count


def stop(why):
    print(why, flush=True)
    sys.exit(1)


def check(task):
    """What a task owes. The landmarks of his text, and all others of the task that are not marked as extra or to settle."""
    now, whole = Stands(here()), task in ("all", "L10")          # L10 fills the gaps that all others have left
    if whole:
        mine, must = list(PLACES.values()), list(dict.fromkeys(i for _, ids in NAMES for i in ids))
    else:
        mine = LIST.get(task, [])
        must = [w["id"] for w in mine if not w.get("open") and not w.get("extra")]
    small = {w["id"] for w in mine if not w.get("big")}
    wrong = []
    for m in now.models:
        file = Path("3d/models") / f"{m['id']}.glb"
        if m["id"] not in PLACES and m["id"] not in must:
            continue
        if not all(m.get(k) for k in ("name", "el", "tr", "guessed")):
            wrong.append(f"{m['id']}: a name, or what is estimated, is missing in models.json")
        if not file.exists():
            wrong.append(f"{m['id']}: {file} is missing")
        elif m["id"] in small and not PLACES[m["id"]].get("built") and file.stat().st_size > 130e3:
            wrong.append(f"{m['id']}: {file.stat().st_size / 1e3:.0f} KB, a small one may have 130")
        elif triangles(file) < 100:
            wrong.append(f"{m['id']}: only {triangles(file)} triangles. A plain box is no landmark")
    if wrong:
        stop("\n".join(wrong))
    lacks = {i: now.lacks(i) for i in must}
    print(f"{task}: {sum(not v for v in lacks.values())} of {len(must)} stand")
    for i, v in lacks.items():
        if v:
            print(f"  {i}: {' and '.join(v)} missing")
    left = [i for i, v in lacks.items() if v]
    report = Path(f"docs/cyprus-3d/landmarks-{task}-report.md")
    if not report.exists() and task != "all":
        left.append(str(report))
    said = report.read_text(encoding="utf-8") if report.exists() else ""
    left += [f"{w['id']} (build it, or say in the report why not)" for w in mine if w.get("open") and not whole and now.lacks(w["id"]) and w["id"] not in said]
    extra = [w["id"] for w in mine if w.get("extra") and now.lacks(w["id"])]
    if extra and not whole:
        print("  extras that do not stand, if time is left:", ", ".join(extra))
    if left:
        stop(f"{MISSING} {', '.join(left)}")
    print("  nothing is missing")


if __name__ == "__main__":
    if len(sys.argv) > 1:
        check(sys.argv[1])
    else:
        lines, count = table(Stands(here()))
        print("\n".join(lines) + f"\n\n{count['here']} of {len(NAMES)} names stand, {count['open']} are not finished.")
