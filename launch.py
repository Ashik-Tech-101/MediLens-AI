"""Set up private dependencies and start the analyzer."""
import sys
import subprocess
from pathlib import Path
import runpy

root = Path(__file__).resolve().parent
target = root / ".runtime" / sys.implementation.cache_tag
marker = target / "ready"
if not marker.exists():
    print("Preparing MEDILENS AI for first use...",flush=True)
    args = [sys.executable,"-m","pip","install","--disable-pip-version-check",
            "--no-compile","--upgrade","--target",str(target),
            "--find-links",str(root/"wheels"),"-r",str(root/"requirements.txt")]
    if sys.version_info[:2] == (3,14) and sys.platform == "win32" and sys.maxsize > 2**32:
        args.append("--no-index")
    subprocess.run(args,check=True)
    marker.touch()
sys.path.insert(0,str(target))
runpy.run_path(str(root / ("evaluate.py" if "--evaluate" in sys.argv else "app.py")),run_name="__main__")

