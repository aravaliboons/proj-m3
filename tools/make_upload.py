"""Make YouTube upload copies of finished videos.

Usage (from the studio folder):
    python tools/make_upload.py C12-02-01 [C12-02-S01 ...]     (no ids = every video waiting in 06_Upload/_incoming)

For each video it copies 06_Upload/_incoming/<id>.mp4 (a fresh render) to 06_Upload/<language>/<id> - <title>.mp4 (<class>/<subject>/<language>: Class 12/Chemistry/Hindi, Class 12/Physics/English for <id>-EN, ...)
without re-encoding, then deletes the raw file, so 06_Upload keeps exactly one copy of every video
(no quality loss) and moves the index to the front of the file (faststart), so YouTube can start
processing while the upload is still running. The title comes from public/videos/<id>/script.json.
Our renders are already far below YouTube's recommended bitrate, so they are not compressed further.
"""
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DST = ROOT / "06_Upload"
SRC = DST / "_incoming"
SCRIPTS = ROOT / "studio" / "public" / "videos"


def safe(name: str) -> str:
    name = name.replace("|", "-").replace(":", " -").replace("?", "").replace("/", "-")
    name = re.sub(r'[<>"\\*]', "", name)
    return re.sub(r"\s+", " ", name).strip(" .")[:150]


# Videos go into <class>/<subject>/<language> folders: 06_Upload/Class 12/Chemistry/Hindi,
# 06_Upload/Class 12/Physics/English (<id>-EN), 06_Upload/Class 11/..., and 06_Upload/General Science/<language>
# for IDs without a class (GS-...). Shorts (IDs with -Snn) go under Shorts/ first: 06_Upload/Shorts/Class 12/Chemistry/Hindi.
LANG_DIRS = {"EN": "English", "ES": "Spanish", "BN": "Bengali", "MR": "Marathi", "TE": "Telugu", "GU": "Gujarati", "TA": "Tamil"}  # anything else is an original Hindi video
SUBJECTS = {"C": "Chemistry", "P": "Physics", "M": "Maths", "B": "Biology"}


def lang_dir(vid: str) -> str:
    m = re.match(r"^([A-Z]+)(11|12)-", vid)
    cls = f"Class {m.group(2)}/{SUBJECTS.get(m.group(1), m.group(1))}" if m else "General Science"
    short = "Shorts/" if re.search(r"-S\d\d(-|$)", vid) else ""   # Shorts get their own top folder (user, 2026-12-18)
    return f"{short}{cls}/{LANG_DIRS.get(vid.rsplit('-', 1)[-1], 'Hindi')}"


def make(vid: str) -> None:
    src = SRC / f"{vid}.mp4"
    if not src.exists():
        print(f"skip {vid}: no {src.name}")
        return
    script = SCRIPTS / vid / "script.json"
    title = json.loads(script.read_text(encoding="utf-8-sig")).get("title", "") if script.exists() else ""
    dst = DST / lang_dir(vid)
    dst.mkdir(parents=True, exist_ok=True)
    for old in dst.glob(f"{vid} - *.mp4"):
        old.unlink()
    out = dst / (f"{vid} - {safe(title)}.mp4" if title else f"{vid}.mp4")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(src), "-c", "copy", "-movflags", "+faststart", str(out)], check=True)
    src.unlink()
    print(f"upload copy: {out.name}  ({out.stat().st_size / 1e6:.1f} MB)")


if __name__ == "__main__":
    ids = sys.argv[1:] or sorted(p.stem for p in SRC.glob("*.mp4"))
    for v in ids:
        make(v)
