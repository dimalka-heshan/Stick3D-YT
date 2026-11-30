import {openBrowser} from '@remotion/renderer';
import os from 'node:os';
import fs from 'node:fs';
import path from 'node:path';
const report={node:process.version,platform:process.platform,arch:process.arch,cpu:os.cpus()[0]?.model,logicalCores:os.cpus().length,memoryGiB:os.totalmem()/2**30,backends:{}};
for(const gl of ['swangle','angle']){
 const browser=await openBrowser('chrome',{chromiumOptions:{gl},...(process.env.REMOTION_BROWSER?{browserExecutable:process.env.REMOTION_BROWSER}:{})});
 try{
  const page=await browser.newPage(()=>null,'info',false);
  report.backends[gl]=await page.evaluate(()=>{
   const canvas=document.createElement('canvas'),ctx=canvas.getContext('webgl2');
   if(!ctx) throw new Error('WebGL2 unavailable');
   const debug=ctx.getExtension('WEBGL_debug_renderer_info');
   const result={userAgent:navigator.userAgent,version:ctx.getParameter(ctx.VERSION),vendor:ctx.getParameter(debug?debug.UNMASKED_VENDOR_WEBGL:ctx.VENDOR),renderer:ctx.getParameter(debug?debug.UNMASKED_RENDERER_WEBGL:ctx.RENDERER)};
   ctx.getExtension('WEBGL_lose_context')?.loseContext();return result;
  });
 }finally{await browser.close(true,'info',false);}
}
const out=path.resolve('../docs/evidence/graphics-environment.json');
fs.writeFileSync(out,JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
