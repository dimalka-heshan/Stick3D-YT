"""Reproducible source/example ZIP; no dependencies, browser caches or private env files."""
import argparse,hashlib,json,os,zipfile
from pathlib import Path
EXCLUDED={'node_modules','.test-build','.git','__pycache__','.cache','.remotion','dist','build',
          '.audio-cache','.shorts-cache','shorts-work','shorts-media'}
EXAMPLES={'ScienceV5.mp4','HistoryV5.mp4','MysteryV5.mp4','ReleaseV5Standard.mp4','ReleaseV5Preview.mp4','ReleaseV5Cinematic.mp4','HybridShort.mp4','HybridMotion.mp4','HybridShort60-sample.mp4','Rainforest.mp4','HistoricalCity.mp4','NeonCity.mp4','Interior.mp4','Storm.mp4'}
def build(root,output):
 root,output=Path(root).resolve(),Path(output).resolve();files=[]
 paths=[]
 for directory,subdirectories,names in os.walk(root):
  subdirectories[:]=[name for name in subdirectories if name not in EXCLUDED]
  paths.extend(Path(directory)/name for name in names)
 for path in sorted(paths):
  rel=path.relative_to(root)
  if not path.is_file() or path==output or any(p in EXCLUDED for p in rel.parts):continue
  if path.name.startswith('.env') or path.suffix in {'.zip','.pyc'} or path.name in {'.gl-flag','RELEASE-MANIFEST.json'}:continue
  selected_qa=len(rel.parts)>3 and rel.parts[2]=='hybrid' and (rel.parts[3] in {'short-qa','HybridMotion-qa','software','software60','clean-install','demos'} or path.name=='hybrid-comparison.jpg') and path.suffix in {'.jpg','.json','.png','.md5'} and not path.name.startswith('sample-')
  final_sidecar=path.suffix=='.json' and any(path.name.startswith(name+'.') for name in EXAMPLES)
  if rel.parts[0]=='99-exports' and path.name not in EXAMPLES and not final_sidecar and not selected_qa and not (len(rel.parts)>3 and rel.parts[2]=='phase6' and path.suffix in {'.jpg','.png','.json'}):continue
  data=path.read_bytes();files.append((rel.as_posix(),data))
 manifest={'format':1,'files':[{'path':n,'bytes':len(d),'sha256':hashlib.sha256(d).hexdigest()} for n,d in files]}
 output.parent.mkdir(parents=True,exist_ok=True)
 with zipfile.ZipFile(output,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as archive:
  for name,data in files+[('RELEASE-MANIFEST.json',json.dumps(manifest,indent=2).encode())]:
   info=zipfile.ZipInfo('Stick3D-V5/'+name,date_time=(2026,11,28,0,0,0));info.compress_type=zipfile.ZIP_DEFLATED
   info.external_attr=0o100644<<16;archive.writestr(info,data)
 with zipfile.ZipFile(output) as archive:
  if archive.testzip():raise ValueError('ZIP CRC validation failed')
  for entry in manifest['files']:
   if hashlib.sha256(archive.read('Stick3D-V5/'+entry['path'])).hexdigest()!=entry['sha256']:raise ValueError('ZIP hash mismatch')
 return {'path':str(output),'bytes':output.stat().st_size,'sha256':hashlib.sha256(output.read_bytes()).hexdigest(),'members':len(files)+1,'verified':True}
if __name__=='__main__':
 parser=argparse.ArgumentParser();parser.add_argument('root');parser.add_argument('output');args=parser.parse_args()
 print(json.dumps(build(args.root,args.output),indent=2))
