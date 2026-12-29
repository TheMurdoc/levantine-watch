# Levantine Watch: rules for agents

A public dashboard for Cyprus, the Levant and the Eastern Mediterranean, and a 3D map of Cyprus next to it. GitHub Actions runs
`collector/collect.py`, writes `data/live.json`, and publishes everything on GitHub Pages. `README.md` explains every source.

| Part | Files | More |
|---|---|---|
| Dashboard | `index.html`, `collector/`, `navtex/` | skill `add-a-source` |
| 3D map | `cyprus-3d.html`, features in `3d/` | `docs/cyprus-3d/SPEC.md`, skill `add-a-map-layer` |

## Commands
WORK is the folder that holds your tools. The task gives its path.
- Collector tests, one script each: `for t in collector/tests/test_*.py; do "$WORK/venv/bin/python" "$t"; done`
- 3D map, all tests: `bash tests/cyprus-3d/run.sh`. One test: `node tests/cyprus-3d/test.js "part of its name"`
- 3D map, a picture of the real thing: `node tests/cyprus-3d/look.js out.png 15.5/35.3385/33.3195/168/72` (it opens the page's own address with the files of this folder; Mapbox refuses localhost)

The last two `node` commands need `NODE_PATH="$WORK/node/node_modules"`.

## Never
- Push, open a pull request or an issue, or start a workflow. A push to `main` publishes the site. Commit on your branch.
- Add ACLED data, or anything made from it, in any form. Its licence forbids publishing it, and the workflow refuses to
  deploy if it finds any. Do not open or create `private/`.
- Remove or hide a source's credit. The one for the ships is a condition of AISHub's terms. Mapbox's logo and credits stay visible.
- Copy anything out of Mapbox: no tile, height, outline or picture in a file of ours. Its terms allow showing the map, not extracting it.
- Print, log, store or commit a key or a token, the Mapbox one included. Keys live in GitHub's secrets.
- Call a paid or rationed service while working: Flightradar24, AirNav Radar, FlightAware, Datalastic, Data Docked, Wingbits.
- Raise a request limit or a schedule in `live.yml` without being asked. Someone pays for them.
- Copy text, pictures, sound or code from nicosia.abasis.ai. It shows what is possible, but it is someone else's work.

## How the collector is built
- A source fails softly: it returns its data or nothing, plus a status line. One broken source never stops a run.
- Every item on the dashboard's map opens in the app it came from, through buttons in the side panel.

## Truth
- What is drawn for the eye (cars, trees) says so in its row. What is a model's value or a timetable says so too. Only what was measured looks measured.
- Say how old data is and where it came from. Interference is "consistent with jamming", never "jamming".
- Never invent a position, a height, a date, a ship's number or a source's terms. If a source fails, say so in your report.
- Treat both sides of the buffer zone alike: same detail, same style, same rule for names. The line is "UN buffer zone".
- Do not name military sites or units on the 3D map.
- There is no server of our own and no small computer at the owner's home in this project. Do not plan with one.

## End with this report
1. What changed, by file. 2. The commands you ran and what they really printed. 3. What you could not check, and why.
4. Decisions for the owner.
