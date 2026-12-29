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
node tests/cyprus-3d/test.js
"$WORK/venv/bin/python" collector/tests/test_cyprus3d.py
