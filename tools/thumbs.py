"""Render YouTube thumbnails (1280x720 JPEG) for lessons listed in 01_Video_Plan/thumbnails.json.

python -X utf8 tools/thumbs.py [--scale 0.6667] <IDs...>     (run from studio/; IDs with language suffix, e.g. P12-01-02-HI)
python -X utf8 tools/thumbs.py --all P12                      (every language version of every listed lesson with that prefix)
Entries are per base ID; an entry keyed by a full ID (e.g. C11-01-02-HI) gives that language its own hook and scene.
Output: 09_Thumbnails/<class>/<subject>/<language>/<ID>.jpg  (same folders as 06_Upload). Existing files are skipped unless --force.
"""
import json, os, re, subprocess, sys, tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from make_upload import lang_dir, SUBJECTS  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
STUDIO = ROOT / "studio"
SPEC = json.loads((ROOT / "01_Video_Plan" / "thumbnails.json").read_text(encoding="utf-8"))
OUT = ROOT / "09_Thumbnails"
LANG_TAG = {"EN": "IN ENGLISH", "HI": "IN HINDI"}


def base(vid):
    m = re.match(r"^(.*?)(?:-(EN|HI|ES|FR))?$", vid)
    return m.group(1), m.group(2) or "HI"


def tag(vid):
    b, lang = base(vid)
    m = re.match(r"^([A-Z]+)(11|12)-", b)
    subj = SUBJECTS.get(m.group(1), "SCIENCE") if m else "SCIENCE"
    return f"{subj.upper()} · {LANG_TAG.get(lang, lang)}"


def main(argv):
    force = "--force" in argv
    argv = [a for a in argv if a != "--force"]
    if argv[:1] == ["--all"]:
        pre = argv[1]
        ids = []
        for b in SPEC:
            if not b.startswith(pre) or base(b)[1] != "HI" or b.endswith("-HI"):   # language entries override, they aren't lessons
                continue
            for suf in ("-HI", "-EN", ""):
                if (STUDIO / "public" / "videos" / (b + suf) / "timeline.json").exists():
                    ids.append(b + suf)
    else:
        ids = argv
    todo = []
    for vid in ids:
        b, _ = base(vid)
        if b not in SPEC and vid not in SPEC:
            print("no thumbnails.json entry:", vid); continue
        dst = OUT / lang_dir(vid) / f"{vid}.jpg"
        if dst.exists() and not force:
            continue
        todo.append((vid, dst))
    print(len(todo), "to render")
    if not todo:
        return
    npx = "npx.cmd" if os.name == "nt" else "npx"
    subprocess.run([npx, "remotion", "bundle", "--out-dir", "out/bundle", "--log=error"], cwd=STUDIO, check=True)
    tmp = Path(tempfile.mkdtemp())
    for vid, dst in todo:
        b, _ = base(vid)
        # the picture comes from the English version when there is one (its on-screen text is English)
        shot = b + "-EN" if (STUDIO / "public" / "videos" / (b + "-EN") / "timeline.json").exists() else vid
        sp = SPEC.get(vid) or SPEC[b]   # "<ID>-HI" entry: own hook for that language (rule 8, no shared hooks)
        props = {"videoId": shot, "text": sp["text"], "scene": sp["scene"], "tag": tag(vid)}
        pf = tmp / f"{vid}.json"
        pf.write_text(json.dumps(props, ensure_ascii=False), encoding="utf-8")
        dst.parent.mkdir(parents=True, exist_ok=True)
        r = subprocess.run([npx, "remotion", "still", "out/bundle", "Thumb", str(dst), f"--props={pf}",
                            "--scale=0.6667", "--image-format=jpeg", "--jpeg-quality=90", "--log=error"], cwd=STUDIO)
        print(("ok  " if r.returncode == 0 and dst.exists() else "FAIL"), vid, flush=True)


if __name__ == "__main__":
    main(sys.argv[1:])
