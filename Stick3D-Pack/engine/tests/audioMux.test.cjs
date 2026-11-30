const {test}=require('node:test');
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');

function fixture(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'stick3d-audio-tail-'));
 const video=path.join(dir,'video.mp4'),audio=path.join(dir,'pulse.wav');
 execFileSync('ffmpeg',['-v','error','-f','lavfi','-i','color=c=gray:s=64x64:r=30','-frames:v','31','-c:v','libx264','-pix_fmt','yuv420p','-y',video]);
 // Explicit diagnostic pulse; no narration or alignment is simulated.
 execFileSync('ffmpeg',['-v','error','-f','lavfi','-i',"aevalsrc=if(between(t\\,0.2\\,0.24)\\,0.8*sin(2*PI*1000*t)\\,0):s=48000:d=1.01",'-c:a','pcm_s16le','-y',audio]);
 return {dir,video,audio};
}
const probe=file=>JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-show_format','-of','json',file],{encoding:'utf8'}));
function onset(file){
 const pcm=execFileSync('ffmpeg',['-v','error','-i',file,'-map','0:a:0','-f','f32le','-acodec','pcm_f32le','-ar','48000','-ac','1','pipe:1']);
 for(let i=0;i<pcm.length/4;i++)if(Math.abs(pcm.readFloatLE(i*4))>.1)return i/48000;
 throw new Error('Diagnostic pulse missing');
}

test('one-frame tail padding is explicit, duration-bounded and preserves diagnostic pulse onset',async()=>{
 const {finalizeAudio}=await import('../scripts/finalize-audio.mjs');
 const f=fixture();
 try{
  const original=fs.readFileSync(f.video);
  assert.throws(()=>finalizeAudio(f.video,f.audio,0,31/30),/shorter/);
  assert.deepEqual(fs.readFileSync(f.video),original);
  const before=onset(f.audio),report=finalizeAudio(f.video,f.audio,0,31/30,1/30);
  assert.ok(Math.abs(report.tailPaddingSeconds-(31/30-1.01))<1e-6);
  const metadata=probe(f.video),audio=metadata.streams.find(s=>s.codec_type==='audio'),video=metadata.streams.find(s=>s.codec_type==='video');
  assert.equal(video.nb_frames,'31');
  assert.ok(Math.abs(Number(audio.duration)-31/30)<.0011,audio.duration);
  assert.ok(Math.abs(Number(metadata.format.duration)-31/30)<.0011,metadata.format.duration);
  assert.ok(Math.abs(onset(f.video)-before)<.002,'AAC mux must preserve pulse onset');
 }finally{fs.rmSync(f.dir,{recursive:true,force:true});}
});

test('larger missing tails and invalid frame durations fail before replacing the video',async()=>{
 const {finalizeAudio}=await import('../scripts/finalize-audio.mjs');
 const f=fixture();
 try{
  const original=fs.readFileSync(f.video);
  assert.throws(()=>finalizeAudio(f.video,f.audio,0,33/30,1/30),/shorter/);
  assert.throws(()=>finalizeAudio(f.video,f.audio,0,1.01+1/30+.0001,1/30),/shorter/);
  assert.throws(()=>finalizeAudio(f.video,f.audio,1.01,.01,1/30),/shorter/);
  for(const frame of [0,-1,Infinity,NaN])assert.throws(()=>finalizeAudio(f.video,f.audio,0,1,frame),/frame duration/i);
  assert.deepEqual(fs.readFileSync(f.video),original);
 }finally{fs.rmSync(f.dir,{recursive:true,force:true});}
});

test('partial audio offsets retain absolute pulse timing with no unnecessary padding',async()=>{
 const {finalizeAudio}=await import('../scripts/finalize-audio.mjs');
 const f=fixture();
 try{
  const report=finalizeAudio(f.video,f.audio,.1,.8,1/30);
  assert.equal(report.tailPaddingSeconds,0);
  assert.ok(Math.abs(onset(f.video)-.1)<.002);
 }finally{fs.rmSync(f.dir,{recursive:true,force:true});}
});
