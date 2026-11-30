// node scripts/stills.mjs <engineDir> <compId> <outDir> <scale> <frame,frame,...>
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition, openBrowser} from '@remotion/renderer';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {renderOptions} from './render-options.mjs';
const [eng, id, out, rawScale, list] = process.argv.slice(2);
const scale=Number(rawScale), frames=list?.split(',').map(Number);
if(!eng || !id || !out || !Number.isFinite(scale) || scale<=0 || !frames?.length || frames.some(f=>!Number.isInteger(f)||f<0)) throw new Error('Usage: stills.mjs engineDir compId outDir positiveScale frame,frame,...');
fs.mkdirSync(out,{recursive:true});
const options=renderOptions(eng);
console.log('Render options:',JSON.stringify(options));
const serveUrl=await bundle({entryPoint:path.resolve(eng,'src/index.ts'),publicDir:path.resolve(eng,'public')});
const browser=await openBrowser('chrome',options);
const manifest={composition:id,scale,options,frames:[]};
try{
 const composition=await selectComposition({serveUrl,id,...options,puppeteerInstance:browser});
 manifest.width=composition.width;manifest.height=composition.height;manifest.fps=composition.fps;
 for(const frame of frames){
  if(frame>=composition.durationInFrames) throw new Error(`Frame ${frame} outside composition`);
  const output=path.join(out,`f${String(frame).padStart(4,'0')}.png`), start=performance.now();
  await renderStill({serveUrl,composition,frame,output,scale,...options,puppeteerInstance:browser});
  const sha256=createHash('sha256').update(fs.readFileSync(output)).digest('hex');
  const result={frame,output,sha256,seconds:(performance.now()-start)/1000};manifest.frames.push(result);console.log(JSON.stringify(result));
 }
}finally{await browser.close(true,'info',false);fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(manifest,null,2));}
