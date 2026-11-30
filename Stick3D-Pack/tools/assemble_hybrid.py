"""Apply the inspected final6s correction, preserving source exports and provenance."""
import hashlib,json,subprocess
from pathlib import Path
folder=Path(__file__).resolve().parents[1]/'99-exports/v5/hybrid'
final=folder/'HybridShort.mp4';base=folder/'HybridShort-base.mp4';patch=folder/'patch-renewal.mp4';temp=folder/'HybridShort-assembled.mp4'
def frames(path):
 return int(subprocess.check_output(['ffprobe','-v','error','-count_frames','-select_streams','v:0','-show_entries','stream=nb_read_frames','-of','csv=p=0',str(path)],text=True).strip())
source=base if base.exists() else final
assert frames(source)==1080 and frames(patch)==180
subprocess.run(['ffmpeg','-v','error','-y','-i',str(source),'-i',str(patch),'-filter_complex_threads','1','-filter_complex',
 '[0:v]trim=end_frame=900,setpts=PTS-STARTPTS[a];[1:v]setpts=PTS-STARTPTS[b];[a][b]concat=n=2:v=1:a=0[v]',
 '-map','[v]','-c:v','libx264','-crf','18','-pix_fmt','yuv420p','-threads','2',str(temp)],check=True)
assert frames(temp)==1080
if not base.exists():
 final.rename(base);Path(str(final)+'.json').rename(Path(str(base)+'.json'))
temp.replace(final)
report={'method':'Exact decoded first900frames + corrected180frames, CRF18 re-encode','frames':1080,'base':base.name,'patch':patch.name,
 'sha256':hashlib.sha256(final.read_bytes()).hexdigest(),'sourceSha256':hashlib.sha256(base.read_bytes()).hexdigest(),'patchSha256':hashlib.sha256(patch.read_bytes()).hexdigest()}
Path(str(final)+'.json').write_text(json.dumps(report,indent=2));print(json.dumps(report))
