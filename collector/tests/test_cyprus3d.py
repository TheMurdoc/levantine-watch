"""Run: python collector/tests/test_cyprus3d.py   Runs the "Assemble site" step of live.yml on made-up tokens. Skipped on Windows (needs bash and sed)."""
import os
import subprocess
import sys
import tempfile
import textwrap
from pathlib import Path

root = Path(__file__).resolve().parents[2]
if os.name == "nt":
    print("test_cyprus3d: skipped on Windows")
    sys.exit()
step = (root / ".github/workflows/live.yml").read_text(encoding="utf-8").split("- name: Assemble site", 1)[1].split("\n      - ", 1)[0]
script = textwrap.dedent(step.split("run: |\n", 1)[1])
page = (root / "cyprus-3d.html").read_text(encoding="utf-8")


def publish(token):
    with tempfile.TemporaryDirectory() as d:
        for name in ("index.html", "README.md", "cyprus-3d.html"):
            (Path(d) / name).write_bytes((root / name).read_bytes())
        (Path(d) / "_site").mkdir()
        r = subprocess.run(["bash", "-e", "-c", script], cwd=d, env={**os.environ, "MAPBOX_TOKEN": token}, capture_output=True, text=True)
        out = Path(d) / "_site/cyprus-3d.html"
        assert (Path(d) / "_site/index.html").exists() == (r.returncode == 0)
        return r.returncode, r.stdout + r.stderr, out.read_text(encoding="utf-8") if out.exists() else ""


assert page.count("const MAPBOX_TOKEN = '';") == 1, "the page in the repository must hold no token"
assert publish("") == (0, "", page)                                        # no secret: the page asks for a token
code, said, out = publish("pk.eyJ1IjoieCJ9.a-b_C")
assert (code, said) == (0, "") and out == page.replace("const MAPBOX_TOKEN = '';", "const MAPBOX_TOKEN = 'pk.eyJ1IjoieCJ9.a-b_C';")
for wrong in ("sk.eyJ1IjoieCJ9.secret", "pk.a.b'; alert(1); '", "pk.a b", "pk.a|b", "pk.a\npk.b"):
    code, said, out = publish(wrong)
    assert code == 1 and not out and "must be a public Mapbox token" in said and wrong not in said, wrong
print("test_cyprus3d: ok")
