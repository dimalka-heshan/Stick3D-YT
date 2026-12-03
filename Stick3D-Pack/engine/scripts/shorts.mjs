import {bundle} from '@remotion/bundler';
import {openBrowser,renderMedia,renderFrames,selectComposition} from '@remotion/renderer';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import {finalizeAudio} from './finalize-audio.mjs';
import {renderOptions} from './render-options.mjs';
import {fileDigest,fingerprint,pictureChunks,readCache,safePublicFile} from './shorts-cache.mjs';

const require=createRequire(import.meta.url);
const engine=fileURLToPath(new URL('../',import.meta.url));
const root=path.dirname(engine), publicDir=path.join(engine,'public');
const cache=path.join(engine,'.shorts-cache');
const [mode, input, output, limit]=process.argv.slice(2);
const started=performance.now();
const elapsed=()=>Number(((performance.now()-started)/1000).toFixed(3));
const read=file=>JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''));
const write=(file,data)=>fs.writeFileSync(file,JSON.stringify(data,null,2)+'\n');
const processText=(exe,args)=>execFileSync(exe,args,{encoding:'utf8',stdio:['ignore','pipe','pipe'],maxBuffer:8*1024*1024});
const fail=message=>{throw new Error(message);};
const python=process.env.STICK3D_PYTHON??'python';
const audioTool=path.join(root,'tools/shorts_audio.py');
const pathsIn=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(entry=>{
  const file=path.join(dir,entry.name);
  return entry.isDirectory()?pathsIn(file):[file];
});

function evaluateCode() {
  const inputs=[...pathsIn(path.join(engine,'src/v5')).filter(f=>f.endsWith('.ts')),
    path.join(engine,'tsconfig.test.json'),path.join(engine,'package-lock.json')];
  const key=fingerprint([process.version,inputs.sort().map(file=>[path.basename(file),fileDigest(file)])]);
  const build=path.join(cache,'evaluators',key);
  if (fs.existsSync(path.join(build,'ready'))) return build;
  fs.mkdirSync(path.dirname(build),{recursive:true});
  const temp=fs.mkdtempSync(path.join(path.dirname(build),'build-'));
  try {
    processText(process.execPath,[require.resolve('typescript/bin/tsc'),'-p',path.join(engine,'tsconfig.test.json'),'--outDir',temp]);
    fs.writeFileSync(path.join(temp,'ready'),'');
    publishCache(temp,build,()=>fs.existsSync(path.join(build,'ready')));
    return build;
  } catch (error) {
    throw new Error(`Evaluator build failed: ${error.stdout || error.stderr || error.message}`,{cause:error});
  } finally { fs.rmSync(temp,{recursive:true,force:true}); }
}

function publishCache(temp,destination,validExisting) {
  try { fs.renameSync(temp,destination); }
  catch(error) { if(!validExisting()) throw error; }
}

const builtWorldAssets={
  historical:['ph_cobblestone_01'],
  'mountain-forest':['ph_brown_mud_leaves_01','ph_aerial_rocks_04'],
  'tropical-island':['ph_aerial_rocks_04'], 'snow-landscape':['ph_aerial_rocks_04'],
  'residential-interior':['ph_american_walnut_veneer'], 'luxury-interior':['ph_marble_01'],
  'school-office':['ph_american_walnut_veneer'], 'airport-station':['ph_american_walnut_veneer'],
  'natural-disaster':['ph_aerial_rocks_04'],
};

function resolveSceneAssets(spec,registry,lookup,biomes) {
  const all=new Map();
  const scenes=Object.fromEntries(spec.scenes.map(scene=>{
    const chosen=[];
    const add=(id,type)=>{
      const asset=lookup(registry,id,type);
      chosen.push(asset);
      for(const file of Object.values(asset.files)){
        if(all.has(file.path)) continue;
        const src=safePublicFile(publicDir,file.path);
        if(fs.statSync(src).size!==file.bytes||fileDigest(src)!==file.sha256) fail(`Asset hash mismatch: ${file.path}`);
        all.set(file.path,src);
      }
    };
    if(scene.customWorld){
      if(!biomes.includes(scene.customWorld)) fail(`Unknown JSON biome: ${scene.customWorld}`);
      if(scene.hybrid?.hdri) fail(`Scene ${scene.id} already has biome HDR lighting`);
      add('ph_venice_sunset','hdri');
      for(const id of builtWorldAssets[scene.customWorld]??[]) add(id,'texture');
    }
    if(scene.hybrid?.hdri) add(scene.hybrid.hdri,'hdri');
    if(scene.hybrid?.floor) add(scene.hybrid.floor.texture,'texture');
    for(const model of scene.hybrid?.models??[]) add(model.asset,'model');
    return [scene.id,chosen];
  }));
  return {scenes,all};
}

function probe(video,profile,count,audio) {
  const data=JSON.parse(processText('ffprobe',['-v','error','-show_streams','-of','json',video]));
  const videoStreams=data.streams.filter(s=>s.codec_type==='video'), v=videoStreams[0];
  const tracks=data.streams.filter(s=>s.codec_type==='audio');
  const validRate=v?.avg_frame_rate===`${profile.fps}/1`;
  if (videoStreams.length!==1 || v.codec_name!=='h264' || v.pix_fmt!=='yuv420p' || !validRate ||
      v.width!==profile.width || v.height!==profile.height || Number(v.nb_frames)!==count ||
      Math.abs(Number(v.duration)-count/profile.fps)>.5/profile.fps || tracks.length!==Number(audio) ||
      (audio && (tracks[0].codec_name!=='aac' || Math.abs(Number(tracks[0].duration)-count/profile.fps)>2/profile.fps))) {
    fail(`Unexpected stream metadata for ${video}`);
  }
  return {width:v.width,height:v.height,fps:profile.fps,frames:count,duration:Number(v.duration),audioStreams:tracks.length};
}

function reviewFrames(chunks) {
  return [...new Set(chunks.flatMap(chunk=>[chunk.start,Math.floor((chunk.start+chunk.end)/2),chunk.end]))];
}

function backendFingerprint(page) {
  return page.evaluate(()=>{
    const ctx=document.createElement('canvas').getContext('webgl2');
    if(!ctx) throw new Error('WebGL2 is unavailable');
    const ext=ctx.getExtension('WEBGL_debug_renderer_info');
    return {browser:navigator.userAgent,renderer:ctx.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:ctx.RENDERER)};
  });
}

function prepareSoundtrack(specPath,job,modules){
  const spec=read(specPath), directory=path.dirname(specPath);
  const narration=path.join(directory,'narration.txt');
  if(spec.media?.audio) return {spec};
  const plan=path.join(directory,'audio.json'), cues=path.join(directory,'sfx.json');
  fs.mkdirSync(job,{recursive:true});
  const work=fs.mkdtempSync(path.join(job,'audio-'));
  try {
    const ready=path.join(work,'ready.json');
    const args=[audioTool,specPath,...(fs.existsSync(narration)?[narration]:[]),ready,
      '--director',path.join(modules,'director.js')];
    if(fs.existsSync(plan)) args.push('--plan',plan);
    if(fs.existsSync(cues)) args.push('--sfx',cues);
    const lines=processText(python,args).trim().split(/\r?\n/);
    const audioReport=JSON.parse(lines.at(-1));
    if(audioReport) console.log(JSON.stringify({audio:audioReport.engine,cacheHit:audioReport.cacheHit,words:audioReport.wordCount,
      mood:audioReport.mood,music:audioReport.music.title,
      ...(audioReport.music.licenseStatus==='unverified'?{warning:'Selected music terms are unverified'}:{})}));
    return {spec:read(ready),audioReport};
  } finally { fs.rmSync(work,{recursive:true,force:true}); }
}

async function main(){
  if (mode==='catalog') {
    const {catalog,search}=require('./shorts-catalog.cjs');
    console.log(JSON.stringify(search(catalog(engine,evaluateCode()).entries,input??'',Number(output??12),limit),null,2));
    return;
  }
  if (!['check','preview','final'].includes(mode)||!input||!output) {
    fail('Use shorts.mjs catalog "query" [limit] [kind] or check|preview|final SPEC.json JOB_DIR');
  }
  const specPath=path.resolve(input), job=path.resolve(output), stage=path.join(job,mode);
  process.chdir(engine); // The installed Chromium cache is relative to Remotion's working directory.
  if(fs.existsSync(stage)) fail(`Output already exists: ${stage}. Choose a new job directory.`);
  const modules=evaluateCode();
  const {compileProduction}=require(path.join(modules,'director'));
  const {preflightProduction}=require(path.join(modules,'sceneValidation'));
  const {parseHybridRegistry,hybridAsset}=require(path.join(modules,'hybridRegistry'));
  const {WORLD_BIOMES}=require(path.join(modules,'worldBuilder'));
  const {captionAt}=require(path.join(modules,'media'));
  const prepared=prepareSoundtrack(specPath,job,modules);
  const compiled=compileProduction(prepared.spec), {spec}=compiled;
  const registry=parseHybridRegistry(read(path.join(publicDir,'hybrid/registry.json')));
  const assets=resolveSceneAssets(spec,registry,hybridAsset,WORLD_BIOMES);
  const audio=spec.media?.audio?safePublicFile(publicDir,spec.media.audio):undefined;
  const report=preflightProduction(compiled);
  const sourceFiles=[...pathsIn(path.join(engine,'src')),path.join(engine,'package-lock.json'),
    ...['shorts.mjs','shorts-cache.mjs','render-options.mjs'].map(f=>path.join(engine,'scripts',f))];
  const source=fingerprint(sourceFiles.sort().map(f=>[path.relative(engine,f),fileDigest(f)]));
  const revision=fingerprint({spec,source,selected:assets.scenes});
  const {audio:unusedAudio,...pictureMedia}=spec.media??{};
  const inputProps={spec:{...spec,media:pictureMedia}};
  const ffmpeg=processText('ffmpeg',['-version']).split(/\r?\n/)[0];
  if (mode==='final') {
    if(!report.ok) fail(JSON.stringify(report.issues.slice(0,12)));
    let preview;
    try { preview=read(path.join(job,'preview','report.json')); }
    catch { fail('Render and inspect a preview in this job directory first'); }
    if (preview.revision!==revision) fail('Production data or renderer changed after preview. Use a new job directory.');
  }
  fs.mkdirSync(job,{recursive:true});
  fs.mkdirSync(stage);
  write(path.join(stage,'preflight.json'),report);
  write(path.join(stage,'spec.json'),spec);
  if(prepared.audioReport) write(path.join(stage,'audio.json'),prepared.audioReport);
  if(!report.ok) fail(JSON.stringify(report.issues.filter(i=>i.severity==='error').slice(0,12)));
  if(mode==='check') { console.log(JSON.stringify({frames:report.frames,warnings:report.issues.length,assets:assets.all.size,seconds:elapsed()}));return; }
  const options=renderOptions(engine,{...process.env,STICK3D_GL:process.env.STICK3D_GL??'angle'});
  const concurrency=Number(process.env.STICK3D_CONCURRENCY??2);
  if(!Number.isInteger(concurrency)||concurrency<1||concurrency>8) fail('Concurrency must be 1–8');
  const scale=mode==='preview'?.3:1;
  const profile={width:Math.round(1080*scale),height:Math.round(1920*scale),fps:spec.fps};
  const result={mode,revision,profile,backend:options.chromiumOptions.gl,source,selectedAssets:[...assets.all.keys()],hits:0,misses:0};
  const browser=await openBrowser('chrome',options);
  try {
    const page=await browser.newPage(()=>null,'error',false);
    result.webGL=await backendFingerprint(page);
    await page.close();
    const signature=fingerprint({source,options,ffmpeg,webGL:result.webGL,profile,concurrency,node:process.version});
    const chunks=pictureChunks(spec,signature,assets.scenes,captionAt);
    const plan=chunks.map(chunk=>{
      const dir=path.join(cache,'pictures',chunk.key);
      const video=path.join(dir,'picture.mp4'),marker=path.join(dir,'report.json');
      return {...chunk,dir,video,marker,cached:mode==='final'&&readCache(video,marker,chunk,profile)};
    });
    const frames=mode==='preview'?chunks.flatMap(chunk=>[...new Set([chunk.start,Math.floor((chunk.start+chunk.end)/2)])]):reviewFrames(chunks);
    const renderProps=mode==='preview'?{...inputProps,previewFrames:frames}:inputProps;
    let serveUrl,composition;
    if(mode==='preview'||plan.some(p=>!p.cached)){
      const selectedPublic=path.join(stage,'render-public');
      fs.mkdirSync(selectedPublic);
      for(const [relative,actual] of assets.all){
        const local=path.join(selectedPublic,relative);
        fs.mkdirSync(path.dirname(local),{recursive:true});fs.copyFileSync(actual,local);
      }
      const bundleStarted=elapsed();
      serveUrl=await bundle({entryPoint:path.join(engine,'src/index.ts'),publicDir:selectedPublic});
      composition=await selectComposition({serveUrl,id:'Stick3DShort',inputProps:renderProps,...options,puppeteerInstance:browser,logLevel:'error'});
      if(composition.fps!==spec.fps||composition.durationInFrames!==report.frames) fail('Composition metadata mismatch');
      result.bundleSeconds=elapsed()-bundleStarted;
    }
    const images=path.join(stage,'frames');fs.mkdirSync(images);
    const renderStarted=elapsed();
    if(mode==='preview'){
      await renderFrames({serveUrl,composition,inputProps:renderProps,frameRange:[0,frames.length-1],outputDir:images,
        imageFormat:'png',scale,concurrency,muted:true,...options,puppeteerInstance:browser,logLevel:'error',onStart:()=>{},onFrameUpdate:()=>{}});
    }else{
      for(const chunk of plan){
        if(chunk.cached){result.hits++;continue;}
        result.misses++;
        const base=path.dirname(chunk.dir);fs.mkdirSync(base,{recursive:true});
        const temp=fs.mkdtempSync(path.join(base,'render-'));
        try{
          const film=path.join(temp,'picture.mp4');
          await renderMedia({serveUrl,composition,inputProps,codec:'h264',outputLocation:film,crf:18,pixelFormat:'yuv420p',
            imageFormat:'png',concurrency,frameRange:[chunk.start,chunk.end],scale,muted:true,...options,puppeteerInstance:browser,logLevel:'error'});
          write(path.join(temp,'report.json'),{key:chunk.key,...probe(film,profile,chunk.end-chunk.start+1,false),sha256:fileDigest(film)});
          if (fs.existsSync(chunk.dir) && !readCache(chunk.video,chunk.marker,chunk,profile)) {
            const quarantine=fs.mkdtempSync(path.join(base,'invalid-'));
            fs.renameSync(chunk.dir,path.join(quarantine,'entry'));
          }
          publishCache(temp,chunk.dir,()=>readCache(chunk.video,chunk.marker,chunk,profile));
          console.log(JSON.stringify({scene:chunk.scene,shot:chunk.shot,endFrame:chunk.end,seconds:elapsed()}));
        } finally { fs.rmSync(temp,{recursive:true,force:true}); }
      }
      result.pictureSeconds=elapsed()-renderStarted;
      const list=path.join(stage,'concat.txt');
      fs.writeFileSync(list,plan.map(p=>`file '${p.video.replaceAll('\\','/').replaceAll("'","'\\''")}'\nduration ${((p.end-p.start+1)/spec.fps).toFixed(9)}`).join('\n')+'\n');
      const video=path.join(stage,'assembling.mp4');
      processText('ffmpeg',['-nostdin','-v','error','-f','concat','-safe','0','-i',list,'-c','copy','-movflags','+faststart',video]);
      if(audio) result.audio=finalizeAudio(video,audio,0,spec.duration,1/spec.fps);
      if(prepared.audioReport) result.mastering=JSON.parse(processText(python,[audioTool,'measure',video]));
      result.metadata=probe(video,profile,report.frames,Boolean(audio));
      result.sha256=fileDigest(video);
      processText('ffmpeg',['-nostdin','-v','error','-xerror','-i',video,'-vf',
        `select=${frames.map(frame=>`eq(n\\,${frame})`).join('+')},scale=324:576`,'-fps_mode','passthrough',path.join(images,'sample-%03d.png')]);
      fs.renameSync(video,path.join(stage,'short.mp4'));
    }
    result.renderSeconds=elapsed()-renderStarted;
    result.reviewFrames=frames;
    result.timingsSeconds=elapsed();
    console.log(processText('python',[path.join(root,'tools/shorts_sheet.py'),images,path.join(stage,'contact.jpg'),String(spec.fps),frames.join(',')]).trim());
    result.timingsSeconds=elapsed();
    write(path.join(stage,'report.json'),result);
    if(mode==='final'&&prepared.audioReport?.music.digest) {
      processText(python,[audioTool,'remember',spec.id,prepared.audioReport.music.digest]);
    }
    console.log(JSON.stringify({mode,seconds:result.timingsSeconds,renderSeconds:result.renderSeconds,hits:result.hits,misses:result.misses}));
  } finally { await browser.close(true,'error',false); }
}

main().catch(error=>{
  console.error(error.message);
  if(error.stderr) console.error(String(error.stderr).slice(-3000));
  process.exitCode=1;
});
