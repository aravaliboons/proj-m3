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
    vbps = int(LIMIT * 8 * 0.97 / dur - AUDIO_BPS)  # 3% margin for the container
    vf = ["-vf", f"scale=-2:{height}:flags=lanczos"] if height else []
    common = ["-c:v", "libx264", "-preset", "slow", "-tune", "animation", "-b:v", str(vbps),
              "-g", "300", "-pix_fmt", "yuv420p"]
    with tempfile.TemporaryDirectory() as tmp:
        log = str(Path(tmp) / "pass")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(src), *vf, *common, "-pass", "1",
                        "-passlogfile", log, "-an", "-f", "mp4", "/dev/null"], check=True)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(src), *vf, *common, "-pass", "2",
                        "-passlogfile", log, "-c:a", "aac", "-b:a", str(AUDIO_BPS), "-ac", "1",
                        "-movflags", "+faststart", str(out)], check=True)
    print(f"done    {src.name}  {out.stat().st_size / 1e6:.2f} MB  (video {vbps // 1000} kbps, {height or 'full'}p)")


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
