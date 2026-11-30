"""Verify the labeled four-second synthetic fixture, not spoken-word alignment quality."""
import array,json,math,subprocess,sys
from pathlib import Path
from PIL import Image
video=Path(sys.argv[1]);out=video.parent/'sync-qa';out.mkdir(exist_ok=True)
pcm=subprocess.check_output(['ffmpeg','-v','error','-i',str(video),'-map','0:a:0','-ac','1','-ar','48000','-f','f32le','-'])
samples=array.array('f');samples.frombytes(pcm)
active=[]
for index in range(0,len(samples),480):
 chunk=samples[index:index+480];rms=math.sqrt(sum(v*v for v in chunk)/len(chunk))
 if rms>.02:active.append(index/48000)
onsets=[t for i,t in enumerate(active) if i==0 or t-active[i-1]>.02]
assert len(onsets)==2 and all(abs(a-b)<=1/30 for a,b in zip(onsets,[1,3])),onsets
frames=[29,30,40,41,89,90,100,101];counts={};sheet=Image.new('RGB',(540*4,960*2))
for i,frame in enumerate(frames):
 path=out/f'f{frame:04d}.png'
 subprocess.run(['ffmpeg','-v','error','-i',str(video),'-vf',f'select=eq(n\\,{frame})','-frames:v','1','-y',str(path)],check=True)
 image=Image.open(path).convert('RGB');crop=image.crop((54,1320,1026,1470))
 counts[frame]=sum(1 for r,g,b in crop.getdata() if min(r,g,b)>225 and max(r,g,b)-min(r,g,b)<22)
 sheet.paste(image.resize((540,960)),((i%4)*540,(i//4)*960))
for start,end in [(30,41),(90,101)]:
 assert counts[start]>counts[start-1]+500,counts
 assert counts[end]<counts[end-1]-500,counts
sheet.save(out/'caption-boundaries.jpg',quality=92)
report={'synthetic':True,'expectedOnsets':[1,3],'decodedAudioOnsets':onsets,'toleranceSeconds':1/30,'captionWhitePixels':counts,'passed':True,
 'limits':'Synthetic pulses only; not narration intelligibility, forced alignment or subjective audio review.'}
(out/'sync.json').write_text(json.dumps(report,indent=2));print(json.dumps(report))
