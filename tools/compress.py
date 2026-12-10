"""Make small copies (under 10 MB) of finished videos, for uploading through the browser and for collegelancer.com.

The heavy encoding runs online (GitHub Actions: compress.yml and the last step of render.yml), not on the laptop.

    python tools/compress.py --file IN.mp4 OUT.mp4 [--height 720]   encode one file (used by the workflows)

Videos already under the limit are copied as they are. Longer ones are re-encoded with two-pass H.264
at the bit rate that lands just under the limit, with mono AAC voice audio.
"""
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

LIMIT = 9.6e6          # bytes; stays under 10 MB whichever way "MB" is counted
AUDIO_BPS = 48_000
LONG_AUDIO_BPS = 32_000
MIN_VBPS = 40_000     # below this the picture breaks down at 30 fps


def duration(p: Path) -> float:
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                          "-of", "default=nw=1:nk=1", str(p)], capture_output=True, text=True, check=True)
    return float(out.stdout)


def compress(src: Path, out: Path, height: int | None = None) -> None:
    if src.stat().st_size <= LIMIT:
        shutil.copy2(src, out)
        print(f"copied  {src.name}  {src.stat().st_size / 1e6:.2f} MB (already small)")
        return
    dur = duration(src)
    audio, fps = AUDIO_BPS, []
    vbps = int(LIMIT * 8 * 0.97 / dur - audio)  # 3% margin for the container
    if vbps < MIN_VBPS:
        # Long lesson (about 15 min or more): at 48 kbps audio the picture gets so few bits that x264 gives a grey
        # screen. Mostly-static slides survive half the frame rate, and the voice is fine at 32 kbps mono.
        audio, fps = LONG_AUDIO_BPS, ["-r", "15"]
        vbps = int(LIMIT * 8 * 0.97 / dur - audio)
    vf = ["-vf", f"scale=-2:{height}:flags=lanczos"] if height else []
    for _ in range(3):  # two-pass can overshoot at very low rates: retry a little lower
        common = ["-c:v", "libx264", "-preset", "slow", "-tune", "animation", "-b:v", str(vbps),
                  "-g", "300", "-pix_fmt", "yuv420p", *fps]
        with tempfile.TemporaryDirectory() as tmp:
            log = str(Path(tmp) / "pass")
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(src), *vf, *common, "-pass", "1",
                            "-passlogfile", log, "-an", "-f", "mp4", "/dev/null"], check=True)
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(src), *vf, *common, "-pass", "2",
                            "-passlogfile", log, "-c:a", "aac", "-b:a", str(audio), "-ac", "1",
                            "-movflags", "+faststart", str(out)], check=True)
        size = out.stat().st_size
        if size <= LIMIT:
            break
        vbps = int(vbps * LIMIT / size * 0.95)
    print(f"done    {src.name}  {out.stat().st_size / 1e6:.2f} MB  (video {vbps // 1000} kbps, audio {audio // 1000} kbps, "
          f"{height or 'full'}p{', 15 fps' if fps else ''})")


def main() -> None:
    args = sys.argv[1:]
    height = None
    if "--height" in args:
        i = args.index("--height")
        h = args[i + 1]
        height = int(h) if h not in ("", "0") else None
        del args[i:i + 2]
    if len(args) == 3 and args[0] == "--file":
        compress(Path(args[1]), Path(args[2]), height)
    else:
        sys.exit(__doc__)


if __name__ == "__main__":
    main()
