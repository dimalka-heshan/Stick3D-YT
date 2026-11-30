"""Replace the two revised ranges in the verified Phase 4 baseline export."""
import json
from pathlib import Path
import subprocess

folder = Path(__file__).resolve().parents[1] / "99-exports/v5/phase4"
final = folder / "CinematicV5Showcase.mp4"
base = folder / "CinematicV5Showcase-base.mp4"
temporary = folder / "CinematicV5Showcase-assembled.mp4"
patches = ["patch-lightning.mp4", "patch-lab.mp4"]

def decoded_frames(video):
    return int(subprocess.check_output([
        "ffprobe", "-v", "error", "-count_frames", "-select_streams", "v:0",
        "-show_entries", "stream=nb_read_frames", "-of", "csv=p=0", str(video),
    ], text=True).strip())

source = base if base.exists() else final
assert decoded_frames(source) == 480
assert [decoded_frames(folder / name) for name in patches] == [13, 168]
filters = (
    "[0:v]split=2[a][b];"
    "[a]trim=end_frame=60,setpts=PTS-STARTPTS[x];"
    "[1:v]setpts=PTS-STARTPTS[y];"
    "[b]trim=start_frame=73:end_frame=312,setpts=PTS-STARTPTS[z];"
    "[2:v]setpts=PTS-STARTPTS[w];"
    "[x][y][z][w]concat=n=4:v=1:a=0[v]"
)
command = ["ffmpeg", "-v", "error", "-y", "-i", str(source)]
for patch in patches:
    command.extend(["-i", str(folder / patch)])
subprocess.run(command + [
    "-filter_complex_threads", "1", "-filter_complex", filters, "-map", "[v]",
    "-c:v", "libx264", "-crf", "18", "-pix_fmt", "yuv420p", "-threads", "2", str(temporary),
], check=True)
assert decoded_frames(temporary) == 480
if not base.exists():
    final.rename(base)
    Path(str(final) + ".json").rename(Path(str(base) + ".json"))
temporary.replace(final)
manifest = {
    "output": str(final), "base": base.name, "ranges": {"60-72": patches[0], "312-479": patches[1]},
    "method": "Exact decoded frame ranges, H.264 CRF18 re-encode", "decodedFrames": 480,
}
Path(str(final) + ".json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
print(json.dumps(manifest))
