"""Verify delivered videos and saved render evidence; build exact-frame contact sheet.

Run from project root: python tools/verify_v5.py
Requires ffmpeg/ffprobe and Pillow; core rig tests do not require Python.
"""
import hashlib
import json
import subprocess
import tempfile
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
EXPORTS = ROOT / '99-exports'
EVIDENCE = ROOT / 'docs/evidence'


def probe(path):
    data = json.loads(subprocess.check_output([
        'ffprobe', '-v', 'error', '-count_frames', '-show_streams',
        '-show_format', '-of', 'json', str(path)], text=True))
    return data, next(s for s in data['streams'] if s['codec_type'] == 'video')


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


report = {}
for name, rate, frames in [('CharacterV5Demo.mp4', 30, 240), ('CharacterV5Demo60.mp4', 60, 480), ('60fps-smoke.mp4', 60, 12)]:
    data, video = probe(EXPORTS / 'v5' / name)
    assert (video['width'], video['height']) == (1080, 1920)
    assert video['r_frame_rate'] == f'{rate}/1'
    assert video['codec_name'] == 'h264' and video['pix_fmt'] == 'yuv420p'
    assert all(s['codec_type'] != 'audio' for s in data['streams']), 'Showcase must be intentionally silent'
    assert int(video['nb_read_frames']) == frames
    assert abs(float(video['duration']) - frames/rate) < 0.001
    report[name] = {'width': 1080, 'height': 1920, 'fps': rate, 'frames': frames,
                    'video_seconds': float(video['duration']), 'sha256': digest(EXPORTS/'v5'/name)}
    (EVIDENCE / f'{name}.probe.json').write_text(json.dumps(data, indent=2))

repeat = json.loads((EXPORTS/'v5/repeat/manifest.json').read_text())['frames']
assert repeat[0]['frame'] == repeat[-1]['frame'] == 30
assert repeat[0]['sha256'] == repeat[-1]['sha256']
equivalent = []
for frame in [30, 90, 150]:
    a = EXPORTS / f'v5/repeat/f{frame:04d}.png'
    b = EXPORTS / f'v5/fps60-stills/f{frame*2:04d}.png'
    assert digest(a) == digest(b), f'30/60 frame mismatch at {frame/30}s'
    equivalent.append({'seconds': frame/30, 'sha256': digest(a)})
report['equivalent_fps_frames'] = equivalent
report['random_access_repeat_exact'] = True

legacy = []
for frame in [45, 210, 330, 480, 630]:
    name = f'f{frame:04d}.png'
    with Image.open(EXPORTS/'baseline/v4'/name) as a, Image.open(EXPORTS/'compatibility/v4'/name) as b:
        diff = ImageChops.difference(a.convert('RGB'), b.convert('RGB'))
        maximum = max(x[1] for x in diff.getextrema())
        changed = sum(any(p) for p in getattr(diff, 'get_flattened_data', diff.getdata)())
        # Permit only tiny software rasterization rounding, never a shifted joint/text pixel.
        assert maximum <= 1 and changed <= 4, f'V4 regression frame {frame}'
        legacy.append({'frame': frame, 'changed_pixels': changed, 'maximum_channel_difference': maximum})
report['v4_comparison'] = legacy

for video_name, rate, sheet_name in [('CharacterV5Demo.mp4', 30, 'contact-sheet.png'),
                                    ('CharacterV5Demo60.mp4', 60, 'contact-sheet-60fps.png')]:
    with tempfile.TemporaryDirectory(prefix='stick3d-qa-') as temp:
        subprocess.run(['ffmpeg', '-v', 'error', '-i', str(EXPORTS/'v5'/video_name),
                        '-vf', f'select=not(mod(n\\,{rate})),scale=270:-1', '-fps_mode', 'vfr',
                        str(Path(temp)/'frame%02d.png')], check=True)
        paths = sorted(Path(temp).glob('frame*.png'))
        assert len(paths) == 8
        sheet = Image.new('RGB', (1080, 960), '#101b28')
        draw = ImageDraw.Draw(sheet)
        for i, path in enumerate(paths):
            with Image.open(path) as im:
                x, y = (i%4)*270, (i//4)*480
                sheet.paste(im, (x, y))
                draw.rectangle((x+4,y+4,x+105,y+23),fill='#101b28')
                draw.text((x+8,y+7),f'{i}.00s / f{i*rate}',fill='#f6d28f')
        sheet.save(EXPORTS/'v5'/sheet_name)

(EVIDENCE/'verification.json').write_text(json.dumps(report, indent=2))
print(json.dumps(report, indent=2))
