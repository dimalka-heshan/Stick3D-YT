"""Assemble verified frame ranges without re-rendering unchanged scenes.
Run from the repository root: python tools/assemble_v5_phase3.py library|showcase|libraryfix
Requires ffmpeg/ffprobe. Source exports and their manifests are retained.
"""
import json
import subprocess
import sys
from pathlib import Path

root=Path(__file__).resolve().parents[1]
folder=root/'99-exports/v5/phase3'
mode=sys.argv[1]
def run(args):
    subprocess.run(args,check=True)
if mode=='library':
    target=folder/'AnimationV5Library.mp4'
    parts=['library-part1.mp4','library-part2.mp4']
    listing=folder/'library-concat.txt'
    listing.write_text(''.join(f"file '{name}'\n" for name in parts))
    run(['ffmpeg','-v','error','-y','-f','concat','-safe','0','-i',str(listing),'-c','copy',str(target)])
    expected=1650
    method='Lossless concat: original frames 0-839 and 840-1649.'
elif mode=='showcase':
    target=folder/'AnimationV5Showcase.mp4'
    archived=folder/'AnimationV5Showcase-pre-visual-fix.mp4'
    source=archived if archived.exists() else target
    parts=['patch-walk.mp4','patch-sprint.mp4','patch-sit.mp4','patch-door.mp4']
    temporary=folder/'AnimationV5Showcase-assembled.mp4'
    args=['ffmpeg','-v','error','-y','-i',str(source)]
    for name in parts: args+=['-i',str(folder/name)]
    ranges=[(0,120),(240,360),(480,600),(720,1080),(1200,1560)]
    filters=['[0:v]split=5[o0][o1][o2][o3][o4]']
    for i,(start,end) in enumerate(ranges):
        filters.append(f'[o{i}]trim=start_frame={start}:end_frame={end},setpts=PTS-STARTPTS[a{i}]')
    for i in range(4): filters.append(f'[{i+1}:v]setpts=PTS-STARTPTS[b{i}]')
    filters.append('[a0][b0][a1][b1][a2][b2][a3][b3][a4]concat=n=9:v=1:a=0[v]')
    args+=['-filter_complex_threads','1','-filter_complex',';'.join(filters),'-map','[v]',
           '-c:v','libx264','-crf','18','-pix_fmt','yuv420p','-threads','2',str(temporary)]
    run(args)
    target_to_probe=temporary
    expected=1560
    method='Exact frame trims plus four corrected 120-frame shots; H.264 CRF18 re-encode.'
elif mode=='libraryfix':
    target=folder/'AnimationV5Library.mp4'
    archived=folder/'AnimationV5Library-pre-visual-fix.mp4'
    source=archived if archived.exists() else target
    temporary=folder/'AnimationV5Library-assembled.mp4'
    parts=['patch-celebration.mp4']
    filters='[0:v]split=2[a][b];[a]trim=end_frame=1380,setpts=PTS-STARTPTS[x];[1:v]setpts=PTS-STARTPTS[y];[b]trim=start_frame=1470:end_frame=1650,setpts=PTS-STARTPTS[z];[x][y][z]concat=n=3:v=1:a=0[v]'
    run(['ffmpeg','-v','error','-y','-i',str(source),'-i',str(folder/parts[0]),
         '-filter_complex_threads','1','-filter_complex',filters,'-map','[v]',
         '-c:v','libx264','-crf','18','-pix_fmt','yuv420p','-threads','2',str(temporary)])
    target_to_probe=temporary
    expected=1650
    method='Two original ranges plus corrected celebration frames 1380-1469; H.264 CRF18 re-encode.'
else:
    raise ValueError('Expected library, showcase or libraryfix')
probe_path=target_to_probe if mode!='library' else target
probe=json.loads(subprocess.check_output(['ffprobe','-v','error','-count_frames','-show_streams','-of','json',str(probe_path)],text=True))
video=next(s for s in probe['streams'] if s['codec_type']=='video')
assert int(video['nb_read_frames'])==expected
assert (video['width'],video['height'],video['r_frame_rate'])==(1080,1920,'30/1')
if mode!='library':
    if not archived.exists():
        target.rename(archived)
        manifest=Path(str(target)+'.json')
        if manifest.exists(): manifest.rename(Path(str(archived)+'.json'))
    temporary.replace(target)
manifest={'output':str(target),'frames':expected,'fps':30,'width':1080,'height':1920,
          'method':method,'parts':parts,'muted':True,'verifiedDecodedFrames':int(video['nb_read_frames'])}
Path(str(target)+'.json').write_text(json.dumps(manifest,indent=2))
print(json.dumps(manifest))
