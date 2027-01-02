#!/usr/bin/env bash
# All checks of the 3D page. WORK is the folder that setup-wsl.sh made (~/cyprus3d).
set -euo pipefail
cd "$(dirname "$0")/../.."
WORK=${WORK:-$HOME/cyprus3d}
export NODE_PATH="$WORK/node/node_modules${NODE_PATH:+:$NODE_PATH}"
if [ -d 3d ]; then
  while IFS= read -r f; do node --check "$f"; done < <(find 3d -name '*.js')
  while IFS= read -r f; do node -e 'JSON.parse(require("fs").readFileSync(process.argv[1], "utf8"))' "$f"; done < <(find 3d -name '*.json')
fi
node tests/cyprus-3d/bus-review.js
node tests/cyprus-3d/journey-test.js
node tests/cyprus-3d/words-test.js      # the words in four languages (3d/i18n/): same keys, none empty, nothing English left in Greek
python3 tests/cyprus-3d/places-test.py
python3 tests/cyprus-3d/life-test.py
python3 tests/cyprus-3d/nature-test.py
# The kinds of building (tools/landmarks/kinds.py) are made with Blender. Without it no landmark can be built or checked.
BLENDER="$WORK/blender/bin/python"
[ -x "$BLENDER" ] || { echo "No Blender at $WORK/blender. Run: bash ~/cyprus-3d-agent-kit/setup-blender.sh"; exit 1; }
"$BLENDER" tests/cyprus-3d/kinds-test.py | { grep -v '^Info: \|^$' || true; }
node tests/cyprus-3d/test.js
"$WORK/venv/bin/python" collector/tests/test_cyprus3d.py
