"""Inspect an encoded V5 production. Numeric heuristics never certify storytelling quality."""
import argparse
import hashlib
import json
import math
import subprocess
from fractions import Fraction
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageStat


def image_metrics(image):
    gray = image.convert("L")
    hsv = image.convert("HSV")
    sat = hsv.getchannel("S")
    edges = gray.filter(ImageFilter.FIND_EDGES)
    histogram = gray.histogram()
    total = image.width * image.height
    return {"mean_luma": ImageStat.Stat(gray).mean[0] / 255,
            "contrast_std": ImageStat.Stat(gray).stddev[0] / 255,
            "mean_saturation": ImageStat.Stat(sat).mean[0] / 255,
            "edge_sharpness": ImageStat.Stat(edges).mean[0] / 255,
            "dark_fraction": sum(histogram[:12]) / total,
            "bright_fraction": sum(histogram[244:]) / total}


def validate_metadata(probe, spec):
    streams = probe["streams"]
    videos = [s for s in streams if s["codec_type"] == "video"]
    if len(videos) != 1:
        raise ValueError("Expected exactly one video stream")
    s = videos[0]
    expected = round(spec["duration"] * spec["fps"])
    aspect_ok = s["width"] * 16 == s["height"] * 9 and s["width"] >= 1080
    checks = [
        (aspect_ok, f"Incorrect dimensions or 9:16 aspect ratio: {s['width']}x{s['height']}"),
        (s["codec_name"] == "h264" and s["pix_fmt"] == "yuv420p", "Incorrect codec/pixel format"),
        (Fraction(s["avg_frame_rate"]) == spec["fps"], "Incorrect FPS"),
        (int(s["nb_read_frames"]) == expected, "Incomplete decoded frame count"),
        (abs(float(s["duration"]) - spec["duration"]) <= .5 / spec["fps"], "Incorrect duration"),
    ]
    for passed, message in checks:
        if not passed:
            raise ValueError(message)
    return {"width": s["width"], "height": s["height"], "frames": expected, "fps": spec["fps"], "seconds": spec["duration"],
            "audio_streams": sum(s["codec_type"] == "audio" for s in streams)}


def inspect_video(video, spec_path, output):
    video, output = Path(video).resolve(), Path(output).resolve()
    spec = json.loads(Path(spec_path).read_text(encoding="utf-8-sig"))
    output.mkdir(parents=True, exist_ok=True)
    probe = json.loads(subprocess.check_output(["ffprobe", "-v", "error", "-count_frames",
        "-show_streams", "-show_format", "-of", "json", str(video)], text=True))
    metadata = validate_metadata(probe, spec)
    (output / "probe.json").write_text(json.dumps(probe, indent=2), encoding="utf-8")
    # Decode ALL frames, fail on any decode error, and retain checksums for repeat comparisons.
    subprocess.run(["ffmpeg", "-v", "error", "-xerror", "-i", str(video), "-map", "0:v:0",
                    "-f", "framemd5", "-y", str(output / "frames.md5")], check=True)
    rate = 6
    subprocess.run(["ffmpeg", "-v", "error", "-i", str(video), "-vf",
        f"fps={rate},scale=180:320", "-y", str(output / "sample-%04d.png")], check=True)
    count = round(spec["duration"] * rate)
    samples, warnings, previous, static_streak = [], [], None, 0
    cuts = [s["start"] for scene in spec["scenes"] for s in scene["shots"]][1:]
    for index in range(count):
        with Image.open(output / f"sample-{index+1:04d}.png") as frame:
            frame = frame.convert("RGB")
            metrics = image_metrics(frame)
            delta = sum(ImageStat.Stat(ImageChops.difference(frame, previous)).mean) / (3 * 255) if previous else 0
            metrics.update(time=index/rate, difference=delta)
            if metrics["dark_fraction"] > .80 or metrics["bright_fraction"] > .65:
                warnings.append({"time": index/rate, "code": "exposure", "metrics": metrics})
            if metrics["contrast_std"] < .08:
                warnings.append({"time": index/rate, "code": "low-contrast", "value": metrics["contrast_std"]})
            if metrics["edge_sharpness"] < .025:
                warnings.append({"time": index/rate, "code": "low-detail-or-blur", "value": metrics["edge_sharpness"]})
            if previous and delta < 1e-4:
                static_streak += 1
                if static_streak == rate * 2:
                    warnings.append({"time": index/rate, "code": "frozen-frames", "streakSamples": static_streak})
            else:
                static_streak = 0
            is_cut = any(abs(index/rate-c) <= 1/rate for c in cuts)
            if delta > .28 and not is_cut:
                warnings.append({"time": index/rate, "code": "large-frame-change", "value": delta})
            previous = frame.copy()
            samples.append(metrics)
    # One ordered strip per shot. Include both boundary neighbors in each strip.
    sheets = []
    for scene_index, scene in enumerate(spec["scenes"]):
        for shot_index, shot in enumerate(scene["shots"]):
            start, end = max(0, math.floor(shot["start"]*rate)-1), min(count, math.ceil(shot["end"]*rate)+1)
            sheet = Image.new("RGB", (1080, math.ceil((end-start)/6)*340), "#12212e")
            pen = ImageDraw.Draw(sheet)
            for i in range(start, end):
                x, y = (i-start)%6*180, (i-start)//6*340
                with Image.open(output / f"sample-{i+1:04d}.png") as frame:
                    sheet.paste(frame, (x,y))
                pen.text((x+4,y+321), f"{i/rate:.2f}s", fill="white")
            name = f"scene-{scene_index:02d}-shot-{shot_index:02d}.jpg"
            sheet.save(output / name, quality=92)
            sheets.append({"file":name,"scene":scene["id"],"shot":shot["id"]})
    overview = Image.new("RGB", (1080, math.ceil(spec["duration"]/6)*340), "#12212e")
    pen = ImageDraw.Draw(overview)
    for second in range(math.ceil(spec["duration"])):
        x,y = second%6*180, second//6*340
        with Image.open(output / f"sample-{second*rate+1:04d}.png") as frame:
            overview.paste(frame,(x,y))
        pen.text((x+4,y+321),f"{second}s",fill="white")
    overview.save(output / "overview.jpg",quality=94)
    report = {"video":str(video),"sha256":hashlib.sha256(video.read_bytes()).hexdigest(),
        "metadata":metadata, "decoded_all_frames":True,"sample_rate":rate,"samples":samples,"warnings":warnings,"sheets":sheets,
        "visual_review":"pending: inspect the strips and full-size contact frames; these metrics are not semantic vision",
        "limitations":["Conservative luma/change heuristics", "No audio listening or caption intelligibility test",
                       "No vision model is configured", "Framing/geometry/motion evidence comes from scene preflight"]}
    (output / "inspection.json").write_text(json.dumps(report,indent=2),encoding="utf-8")
    print(json.dumps({**metadata,"samples":count,"warnings":len(warnings),"output":str(output)}))
    return report


if __name__ == "__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("video")
    parser.add_argument("spec")
    parser.add_argument("output")
    args=parser.parse_args()
    inspect_video(args.video,args.spec,args.output)

