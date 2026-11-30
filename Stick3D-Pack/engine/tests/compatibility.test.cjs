const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
test('archived V4 production and all reusable components remain byte-identical',()=>{
 const root=path.resolve(__dirname,'../..');
 const manifest=JSON.parse(fs.readFileSync(path.join(root,'docs/evidence/v4-source-hashes.json'),'utf8'));
 for(const file of manifest.filter(f=>!f.path.endsWith('/Root.tsx'))){
  const actual=crypto.createHash('sha256').update(fs.readFileSync(path.join(root,file.path))).digest('hex');
  assert.equal(actual,file.sha256,file.path);
 }
});
test('portable renderer validates backend and explicit browser failures',async()=>{
 const {renderOptions}=await import('../scripts/render-options.mjs');
 assert.deepEqual(renderOptions(__dirname,{}),{chromiumOptions:{gl:'swangle'}});
 assert.equal(renderOptions(__dirname,{STICK3D_GL:'angle'}).chromiumOptions.gl,'angle');
 assert.throws(()=>renderOptions(__dirname,{STICK3D_GL:'unknown'}));
 assert.throws(()=>renderOptions(__dirname,{REMOTION_BROWSER:path.join(__dirname,'no-browser.exe')}));
});
