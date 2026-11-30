"""Decode actual encoded animation into ordered 10fps sequence strips and metadata.
Usage: python tools/verify_v5_animation.py path/to/video.mp4 [library]
Requires the existing ffmpeg/ffprobe and Pillow installations.
"""
import json
import subprocess
import sys
from pathlib import Path
from PIL import Image, ImageDraw

video = Path(sys.argv[1]).resolve()
library = len(sys.argv) > 2 and sys.argv[2] == 'library'
output = video.parent / (video.stem + '-qa')
output.mkdir(exist_ok=True)
probe = json.loads(subprocess.check_output(['ffprobe', '-v', 'error', '-count_frames',
    '-show_streams', '-show_format', '-of', 'json', str(video)], text=True))
stream = next(s for s in probe['streams'] if s['codec_type'] == 'video')
assert (stream['width'], stream['height']) == (1080, 1920)
assert stream['codec_name'] == 'h264' and stream['pix_fmt'] == 'yuv420p'
assert not any(s['codec_type'] == 'audio' for s in probe['streams'])
duration = float(stream['duration'])
assert int(stream['nb_read_frames']) == round(duration * 30)
(output/'probe.json').write_text(json.dumps(probe, indent=2))
subprocess.run(['ffmpeg', '-v', 'error', '-i', str(video), '-vf',
    'fps=10,scale=180:320', '-y', str(output/'sample-%04d.png')], check=True)
shots = [(i*4,4) for i in range(7 if library else 13)]
if library:
    shots += [(28+i*3,3) for i in range(9)]
overview = Image.new('RGB', (5*270, ((len(shots)+4)//5)*500), '#192c3b')
draw = ImageDraw.Draw(overview)
for index,(start,length) in enumerate(shots):
    sheet = Image.new('RGB', (10*180,length*340), '#192c3b')
    pen = ImageDraw.Draw(sheet)
    for i in range(length*10):
        source = output/f'sample-{start*10+i+1:04d}.png'
        with Image.open(source) as image:
            sheet.paste(image, ((i%10)*180,(i//10)*340))
        pen.text(((i%10)*180+6,(i//10)*340+321),f'{start+i/10:.1f}s',fill='white')
    sheet.save(output/f'sequence-{index:02d}.jpg',quality=92)
    with Image.open(output/f'sample-{(start+1)*10+1:04d}.png') as image:
        overview.paste(image.resize((270,480)), ((index%5)*270,(index//5)*500))
    draw.text(((index%5)*270+8,(index//5)*500+481),f'{start}–{start+length}s',fill='white')
overview.save(output/'overview.jpg',quality=94)
print(json.dumps({'video':str(video),'seconds':duration,'frames':stream['nb_read_frames'],
    'ordered_sequence_strips':len(shots),'sampled_fps':10,'output':str(output)}))
