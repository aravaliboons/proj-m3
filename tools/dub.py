"""Make a dubbed copy of a video: same scenes and on-screen text, new narration.

Usage (from the studio folder):
    python -X utf8 tools/dub.py extract <ID> <out.json>          # list the say lines to translate
    python -X utf8 tools/dub.py build <ID> <lines.json> [LANG]    # write public/videos/<ID>-<LANG>/script.json
                                                              # (English master GS-01-EN + HI -> GS-01-HI)

lines.json maps "sNN_lMM" -> translated say text, plus optional "title" (the dub's video title).
On-screen text: every string in the scenes (captions, titles, table cells...) that appears as a key in
01_Video_Plan/dubs/<LANG>/_screen.json is replaced by its value, so old Hinglish captions become English.
Every say line of the original must have a translation; build stops otherwise.
Then voice it as usual: python -X utf8 tools/tts.py public/videos/<ID>-<LANG>/script.json
"""
import json
import sys
from pathlib import Path

VOICES = {"EN": ("en-US-AndrewNeural", "+0%"), "HI": ("hi-IN-MadhurNeural", "+5%"), "ES": ("es-ES-AlvaroNeural", "+0%"),
          "BN": ("bn-IN-BashkarNeural", "+0%"), "MR": ("mr-IN-ManoharNeural", "+0%"), "TE": ("te-IN-MohanNeural", "+0%"),
          "GU": ("gu-IN-NiranjanNeural", "+0%"), "TA": ("ta-IN-ValluvarNeural", "+0%")}
SUBSCRIBE = {"ES": "SUSCRÍBETE"}  # outro button text for languages with translated on-screen text
ROOT = Path(__file__).resolve().parent.parent / "public" / "videos"
DUBS = Path(__file__).resolve().parents[2] / "01_Video_Plan" / "dubs"


def screen_map(lang):
    p = DUBS / lang / "_screen.json"
    return json.loads(p.read_text(encoding="utf-8-sig")) if p.exists() else {}


def remap(o, m):
    """Replace on-screen strings (never the narration) using map m."""
    if isinstance(o, dict):
        return {k: (v if k == "say" else remap(v, m)) for k, v in o.items()}
    if isinstance(o, list):
        return [remap(v, m) for v in o]
    if isinstance(o, str):
        return m.get(o, o)
    return o


def load(vid):
    return json.loads((ROOT / vid / "script.json").read_text(encoding="utf-8-sig"))


def keys(script):
    for si, scene in enumerate(script["scenes"]):
        for li, line in enumerate(scene["lines"]):
            yield f"s{si:02d}_l{li:02d}", scene, line


def extract(vid, out):
    s = load(vid)
    rows = {"title": s.get("title", "")}
    for k, scene, line in keys(s):
        rows[k] = {"scene": scene.get("type"), "say": line["say"], "show": line.get("show", "")}
    Path(out).write_text(json.dumps(rows, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{vid}: {len(rows) - 1} lines -> {out}")


def build(vid, lines_path, lang="EN"):
    s = load(vid)
    tr = json.loads(Path(lines_path).read_text(encoding="utf-8-sig"))
    missing = [k for k, _, _ in keys(s) if not str(tr.get(k, "")).strip()]
    if missing:
        raise SystemExit(f"{vid}: no translation for {missing}")
    for k, _, line in keys(s):
        line["say"] = tr[k].strip()
    s["scenes"] = remap(s["scenes"], screen_map(lang))
    if lang in SUBSCRIBE:
        for sc in s["scenes"]:
            if sc.get("type") == "outro":
                sc.setdefault("data", {})["subscribe"] = SUBSCRIBE[lang]
    # An English master (<base>-EN) dubs to <base>-<LANG>; a Hindi master <ID> dubs to <ID>-<LANG>.
    base = vid[:-3] if vid.endswith("-EN") and lang != "EN" else vid
    new_id = f"{base}-{lang}"
    s["id"] = new_id
    s["dub_of"] = vid
    s["language"] = lang
    s["voice"], s["rate"] = VOICES[lang]
    if tr.get("title"):
        s["title"] = tr["title"]
    out = ROOT / new_id
    out.mkdir(exist_ok=True)
    (out / "script.json").write_text(json.dumps(s, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"wrote {out / 'script.json'}")


if __name__ == "__main__":
    if len(sys.argv) < 4:
        sys.exit(__doc__)
    cmd, vid, path = sys.argv[1:4]
    if cmd == "extract":
        extract(vid, path)
    elif cmd == "build":
        build(vid, path, *(sys.argv[4:5] or ["EN"]))
    else:
        sys.exit(__doc__)
