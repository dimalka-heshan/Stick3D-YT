const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
test('production-owned JSON runs the real preflight without changing built-in production IDs',()=>{
 const {runFile}=require('../scripts/preflight-director.cjs');
 const folder=fs.mkdtempSync(path.join(os.tmpdir(),'v5-custom-spec-'));
 const spec={version:1,id:'CustomTest',title:'Custom',context:'A character checks a lamp.',duration:1,fps:30,
 actors:[{id:'a',profile:'engineer',position:[0,.025,0]}],scenes:[{id:'room',start:0,end:1,objective:'Show the subject',environment:'laboratory',lighting:'laboratory',actors:['a'],shots:[{id:'view',start:0,end:1,intent:'establish',motivation:'Establish position',subject:{actor:'a',point:'body'},protect:[{actor:'a',point:'head'}]}]}]};
 try{
  const file=path.join(folder,'story.json'),output=path.join(folder,'report.json');fs.writeFileSync(file,JSON.stringify(spec));
  const report=runFile('CustomTest',file,output);assert.equal(report.ok,true);assert.equal(report.frames,30);
  assert.equal(JSON.parse(fs.readFileSync(output.replace('.json','.spec.json'),'utf8')).id,'CustomTest');
  assert.throws(()=>runFile('WrongIdentity',file,output),/id must match/);
 }finally{assert.ok(folder.startsWith(path.join(os.tmpdir(),'v5-custom-spec-')));fs.rmSync(folder,{recursive:true,force:true});}
});
