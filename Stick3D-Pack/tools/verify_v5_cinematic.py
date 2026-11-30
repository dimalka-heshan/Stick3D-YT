"""Decode the Phase 4 reel and build ordered sequence strips using FFmpeg and Pillow."""
import json
from pathlib import Path
import subprocess
import sys

from PIL import Image, ImageDraw

video = Path(sys.argv[1]).resolve()
output = video.parent / "qa"
output.mkdir(exist_ok=True)

probe = json.loads(subprocess.check_output([
    "ffprobe", "-v", "error", "-count_frames", "-show_streams", "-show_format",
    "-of", "json", str(video),
], text=True))
assert len(probe["streams"]) == 1, "Expected a silent video"
stream = probe["streams"][0]
assert (stream["width"], stream["height"]) == (1080, 1920)
assert (stream["codec_name"], stream["pix_fmt"], stream["r_frame_rate"]) == ("h264", "yuv420p", "30/1")
assert (int(stream["nb_read_frames"]), float(stream["duration"])) == (480, 16)
(output / "probe.json").write_text(json.dumps(probe, indent=2), encoding="utf-8")

subprocess.run([
    "ffmpeg", "-v", "error", "-i", str(video), "-vf", "fps=6,scale=180:320",
    "-frames:v", "96", "-y", str(output / "sample-%03d.png"),
], check=True)
for shot, (start, end) in enumerate([(0, 24), (24, 42), (42, 63), (63, 96)]):
    sheet = Image.new("RGB", (1080, 340 * ((end - start + 5) // 6)), "#12212e")
    pen = ImageDraw.Draw(sheet)
    for index in range(start, end):
        x = (index - start) % 6 * 180
        y = (index - start) // 6 * 340
        with Image.open(output / f"sample-{index+1:03d}.png") as still:
            sheet.paste(still, (x, y))
        pen.text((x + 5, y + 321), f"{index / 6:.2f}s", fill="white")
    sheet.save(output / f"sequence-{shot}.jpg", quality=93)

overview = Image.new("RGB", (1440, 680), "#12212e")
pen = ImageDraw.Draw(overview)
for second in range(16):
    x = second % 8 * 180
    y = second // 8 * 340
    with Image.open(output / f"sample-{second * 6 + 1:03d}.png") as still:
        overview.paste(still, (x, y))
    pen.text((x + 5, y + 321), f"{second}s", fill="white")
overview.save(output / "overview.jpg", quality=92)
print(f"{video.name}: 480 decoded frames, 16 s, 1080x1920 at 30 fps, 96 sampled frames")
