import fs from 'node:fs';
import path from 'node:path';
export function renderOptions(engineDir,env=process.env){
 const flag=path.resolve(engineDir,'../.gl-flag');
 const gl=env.STICK3D_GL || (fs.existsSync(flag)?fs.readFileSync(flag,'utf8').trim():'swangle');
 if(!['swangle','angle','swiftshader','egl','vulkan','angle-egl'].includes(gl)) throw new Error(`Unsupported STICK3D_GL: ${gl}`);
 let browserExecutable=env.REMOTION_BROWSER;
 if(browserExecutable && !fs.existsSync(browserExecutable)) throw new Error(`REMOTION_BROWSER does not exist: ${browserExecutable}`);
 if(!browserExecutable && fs.existsSync('/opt/pw-browsers')){
  for(const dir of fs.readdirSync('/opt/pw-browsers').filter(d=>d.startsWith('chromium_headless_shell'))){
   const base=path.join('/opt/pw-browsers',dir);
   for(const sub of fs.readdirSync(base)){const candidate=path.join(base,sub,'chrome-headless-shell');if(fs.existsSync(candidate)) browserExecutable=candidate;}
  }
 }
 return {chromiumOptions:{gl},...(browserExecutable?{browserExecutable}:{})};
}
