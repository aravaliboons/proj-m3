"""Generate Hindi/Hinglish voice-over for a video script using Microsoft Edge TTS (free).

Usage (from the studio folder):
    python tools/tts.py public/videos/<VIDEO_ID>/script.json

script.json format:
{
  "id": "DEMO-SHORT",
  "format": "short" | "long",
  "voice": "hi-IN-MadhurNeural",      (optional)
  "rate": "+5%",                       (optional; speed)
  "scenes": [
    {"type": "hook", "lines": [{"say": "<text spoken, Devanagari + English terms>",
                                "show": "<caption shown on screen, Roman Hinglish>",
                                "tone": "key"}], ...}     (optional: normal|key|emph|question|quick)
  ]
}

For every line it writes public/videos/<id>/audio/sNN_lMM.mp3 and stores the audio file
and its length (seconds) back into the line, saving the result as timeline.json.
Remotion reads timeline.json to size each scene to its voice-over.
"""
import asyncio
import json
import re
import subprocess
import sys
from pathlib import Path

import edge_tts

DEFAULT_VOICE = "hi-IN-MadhurNeural"

# Optional per-line "tone": small changes around the normal voice ("home base"), always coming back to it.
# Rules (from classroom voice-coaching guidance; see README "Voice tones"):
#   key      - definitions, formulas, laws, main points: a little slower so they sink in
#   emph     - "important / exam me aata hai / common mistake": slower, slightly higher and louder
#   question - the hook question or a "socho, kyun?" question: slightly higher pitch
#   quick    - side examples, quick recaps, transitions ("chaliye aage badhte hain"): a little faster
# A line with no tone (or "normal") uses the script's rate/pitch exactly as before.
TONES = {
    "normal":   {"rate": 0,   "pitch": 0, "volume": 0},
    "key":      {"rate": -10, "pitch": 0, "volume": 0},
    "emph":     {"rate": -6,  "pitch": 4, "volume": 10},
    "question": {"rate": 0,   "pitch": 6, "volume": 0},
    "quick":    {"rate": 8,   "pitch": 0, "volume": 0},
}


# Chemistry pronunciation: formulas stay on screen ("show"), but the voice says the name,
# the way chemistry teachers read them aloud. Add new formulas here as chapters need them.
SPOKEN = {
    "CO2": "carbon dioxide", "CO": "carbon monoxide", "O2": "oxygen", "N2": "nitrogen", "H2": "hydrogen",
    "He": "helium", "Ar": "argon", "H2O": "water", "H2S": "hydrogen sulphide", "NH3": "ammonia",
    "NaCl": "sodium chloride", "KCl": "potassium chloride", "NaOH": "sodium hydroxide", "KI": "potassium iodide",
    "HCl": "hydrochloric acid", "HNO3": "nitric acid", "H2SO4": "sulphuric acid", "CS2": "carbon disulphide",
    "CHCl3": "chloroform", "CH2Cl2": "dichloromethane", "CCl4": "carbon tetrachloride", "CH4": "methane",
    "C6H6": "benzene", "CaCl2": "calcium chloride", "K2SO4": "potassium sulphate", "MgSO4": "magnesium sulphate",
    "C6H12O6": "glucose", "C6H5COOH": "benzoic acid", "C7H16": "heptane", "C8H18": "octane", "C2H6": "ethane", "CH3COOH": "acetic acid", "C2H5OH": "ethanol", "C2H6O2": "ethylene glycol",
}
# Letter words that are meant to be read as letters (not chemistry)
LETTER_WORDS = {"NCERT", "CBSE", "MCQ", "MCQs", "PYQ", "PYQs", "SQP", "CollegeLancer", "OK", "RO", "IUPAC", "AC", "DC", "SI", "EDTA", "DMG", "DNA", "VBT", "CFT", "LFT", "MOT", "BM", "DDT", "CFC", "CFCs", "UV", "RNA", "RBC", "RBCs", "ZSM", "CE", "BCE", "LDP", "HDP", "BHA", "BHT", "VIBGYOR", "LCR", "RL", "RC", "RLC", "EMF", "EM", "TV", "AM", "FM", "LASIK", "UHF", "LED", "LEDs", "CD", "CDs", "LH", "FSH", "hCG", "IVF", "ZIFT", "IUT", "IUI", "ICSI", "STI", "STIs", "MTP", "HIV", "AIDS"}
_FORMULA = re.compile(r"\b(?=[A-Za-z0-9]*\d|[A-Z][a-z]?[A-Z])[A-Z][A-Za-z0-9]*\b")


def spoken(text: str) -> str:
    """Replace chemical formulas with their names; stop if an unknown formula is found."""
    out = re.sub(r"\b[A-Z][A-Za-z0-9]*\b", lambda m: SPOKEN.get(m.group(0), m.group(0)), text)
    unknown = [w for w in _FORMULA.findall(out) if w not in LETTER_WORDS]
    if unknown:
        raise SystemExit(f"Unknown formula(s) {unknown} in: {text}\nAdd them to SPOKEN in tools/tts.py "
                         "or write the chemical name in the 'say' text.")
    return out


def _num(v: str) -> int:
    return int(v.replace("%", "").replace("Hz", "").replace("+", ""))


def tone_settings(base_rate: str, base_pitch: str, tone):
    t = TONES.get(tone or "normal")
    if t is None:
        raise SystemExit(f"Unknown tone '{tone}'. Use one of: {', '.join(TONES)}")
    return f"{_num(base_rate) + t['rate']:+d}%", f"{_num(base_pitch) + t['pitch']:+d}Hz", f"{t['volume']:+d}%"


def duration_of(path: Path) -> float:
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration",
         "-of", "default=nw=1:nk=1", str(path)],
        capture_output=True, text=True, check=True,
    )
    return float(out.stdout.strip())


async def synth(text: str, voice: str, rate: str, pitch: str, volume: str, out: Path, tries: int = 6) -> None:
    # The free Edge service sometimes drops a request; wait and retry instead of failing the video.
    for attempt in range(1, tries + 1):
        try:
            await edge_tts.Communicate(text, voice, rate=rate, pitch=pitch, volume=volume).save(str(out))
            if out.stat().st_size > 0:
                await asyncio.sleep(0.5)  # gentle pacing between requests
                return
        except Exception as e:  # noqa: BLE001
            if attempt == tries:
                raise
            wait = 3 * attempt
            print(f"    retry {attempt}/{tries - 1} in {wait}s ({type(e).__name__})")
            await asyncio.sleep(wait)


async def main(script_path: Path, force: bool) -> None:
    script = json.loads(script_path.read_text(encoding="utf-8-sig"))  # -sig: also accepts files saved by Windows PowerShell
    base = script_path.parent
    audio_dir = base / "audio"
    audio_dir.mkdir(exist_ok=True)
    voice = script.get("voice", DEFAULT_VOICE)
    rate = script.get("rate", "+0%")
    pitch = script.get("pitch", "+0Hz")

    for si, scene in enumerate(script["scenes"]):
        for li, line in enumerate(scene["lines"]):
            name = f"s{si:02d}_l{li:02d}.mp3"
            out = audio_dir / name
            cache = audio_dir / (name + ".txt")
            tone = line.get("tone") or "normal"
            l_rate, l_pitch, l_vol = tone_settings(rate, pitch, tone)
            text = spoken(line["say"])
            # Lines with no tone keep the old cache key, so existing videos are not re-voiced.
            key = f"{voice}|{rate}|{pitch}|{text}" if tone == "normal" \
                else f"{voice}|{l_rate}|{l_pitch}|{l_vol}|{text}"
            if force or not out.exists() or not cache.exists() or cache.read_text(encoding="utf-8") != key:
                print(f"  voice: scene {si} line {li}" + ("" if tone == "normal" else f" [{tone}]"))
                await synth(text, voice, l_rate, l_pitch, l_vol, out)
                cache.write_text(key, encoding="utf-8")
            line["audio"] = f"videos/{script['id']}/audio/{name}"
            line["seconds"] = round(duration_of(out), 3)

    total = sum(l["seconds"] for s in script["scenes"] for l in s["lines"])
    (base / "timeline.json").write_text(json.dumps(script, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Done: {base / 'timeline.json'}  (voice-over {total:.1f}s)")


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    asyncio.run(main(Path(sys.argv[1]), "--force" in sys.argv))
