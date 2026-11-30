import {bundle} from '@remotion/bundler';
import {renderMedia,selectComposition,openBrowser} from '@remotion/renderer';
import fs from 'node:fs';
import path from 'node:path';
import {renderOptions} from './render-options.mjs';
import {validateAssets} from './assets.mjs';
import {finalizeAudio} from './finalize-audio.mjs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const [id='CharacterV5Demo',output='../99-exports/v5/CharacterV5Demo.mp4',range]=process.argv.slice(2);
validateAssets(process.cwd(),id);
const customSpec=process.env.STICK3D_SPEC;
const directed=Boolean(customSpec)||['ScienceV5','ScienceV560','HistoryV5','MysteryV5','ReleaseV5Preview','ReleaseV5Standard','ReleaseV5Cinematic','HybridShort','HybridShort60'].includes(id);
const preflight=customSpec?require('./preflight-director.cjs').runFile(id,customSpec,`${output}.preflight.json`):directed?require('./preflight-director.cjs').run(id,`${output}.preflight.json`):undefined;
if(preflight?.media?.audio)validateAssets(process.cwd(),id,[preflight.media.audio]);
const frameRange=range?range.split('-').map(Number):undefined;
if(frameRange && (frameRange.length!==2 || frameRange.some(x=>!Number.isInteger(x)||x<0) || frameRange[0]>frameRange[1])) throw new Error('Frame range must be start-end');
const options=renderOptions(process.cwd()),concurrency=Number(process.env.STICK3D_CONCURRENCY??2);
const scale=Number(process.env.STICK3D_SCALE??1);
if(!Number.isFinite(scale)||scale<=0||scale>2)throw new Error('STICK3D_SCALE must be in (0,2]');
const muted=(directed&&!preflight?.media?.audio)||['CharacterV5Demo','CharacterV5Demo60','PremiumV5Showcase','AnimationV5Showcase','AnimationV5Showcase60','AnimationV5Library','CinematicV5Showcase','CinematicV5Showcase60','HybridMotion'].includes(id);
if(!Number.isInteger(concurrency)||concurrency<1) throw new Error('Concurrency must be a positive integer');
fs.mkdirSync(path.dirname(output),{recursive:true});
const started=performance.now();
console.log(JSON.stringify({id,output,frameRange,concurrency,scale,...options}));
const serveUrl=await bundle({entryPoint:path.resolve('src/index.ts'),publicDir:path.resolve('public')});
const browser=await openBrowser('chrome',options);
try{
 const composition=await selectComposition({serveUrl,id,...options,puppeteerInstance:browser});
 if(preflight&&(preflight.fps!==composition.fps||preflight.frames!==composition.durationInFrames))throw new Error('Composition fps/duration differs from validated specification');
 if(frameRange && frameRange[1]>=composition.durationInFrames) throw new Error('Range exceeds composition');
 let last=-1;
 await renderMedia({serveUrl,composition,codec:'h264',outputLocation:output,crf:18,pixelFormat:'yuv420p',imageFormat:'png',concurrency,frameRange,scale,muted:muted||Boolean(preflight?.media?.audio),...options,puppeteerInstance:browser,
  onProgress:({renderedFrames,encodedFrames})=>{const bucket=Math.floor(renderedFrames/30);if(bucket!==last){last=bucket;console.log(JSON.stringify({renderedFrames,encodedFrames,elapsedSeconds:Math.round((performance.now()-started)/1000)}));}}
 });
 const audio=preflight?.media?.audio?finalizeAudio(output,path.resolve('public',preflight.media.audio),(frameRange?.[0]??0)/composition.fps,
   (frameRange?frameRange[1]-frameRange[0]+1:composition.durationInFrames)/composition.fps,1/composition.fps):undefined;
 const report={id,output,width:Math.round(composition.width*scale),height:Math.round(composition.height*scale),scale,fps:composition.fps,frames:frameRange?frameRange[1]-frameRange[0]+1:composition.durationInFrames,concurrency,options,muted,audioPipeline:preflight?.media?.audio?'single-source-ffmpeg-mux':'remotion',audio,elapsedSeconds:(performance.now()-started)/1000};
 fs.writeFileSync(`${output}.json`,JSON.stringify(report,null,2));console.log(JSON.stringify(report));
}finally{await browser.close(true,'info',false);}
