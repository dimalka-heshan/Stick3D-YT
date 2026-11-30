const fs=require('node:fs'),path=require('node:path');
const {execFileSync}=require('node:child_process');
function run(id,output){
  // Always rebuild: never approve stale .test-build code.
  execFileSync(process.execPath,[require.resolve('typescript/bin/tsc'),'-p','tsconfig.test.json'],{stdio:'pipe'});
  const {PRODUCTIONS}=require('../.test-build/productions');
  const {compileProduction}=require('../.test-build/director');
  const {preflightProduction}=require('../.test-build/sceneValidation');
  const {releaseProduction}=require('../.test-build/releaseProduction');
  const {HYBRID_SHORT}=require('../.test-build/hybridProduction');
  const hybrid=id==='HybridShort'||id==='HybridShort60';
  if(hybrid)execFileSync('python',[path.resolve('../tools/hybrid_assets.py'),'validate'],{stdio:'pipe'});
  const source=hybrid?HYBRID_SHORT:/^ReleaseV5(Preview|Standard|Cinematic)$/.test(id)?releaseProduction(id):PRODUCTIONS[id.replace(/60$/,'')];
  if(!source)throw new Error('Unknown directed production '+id);
  const spec={...source,fps:id.endsWith('60')?60:source.fps};
  const compiled=compileProduction(spec),report=preflightProduction(compiled);
  fs.mkdirSync(path.dirname(output),{recursive:true});
  fs.writeFileSync(output,JSON.stringify(report,null,2));
  fs.writeFileSync(output.replace(/\.json$/,'.spec.json'),JSON.stringify(compiled.spec,null,2));
  console.log(JSON.stringify({id,ok:report.ok,frames:report.frames,issues:report.issues.length,report:output}));
  if(!report.ok)throw new Error('Scene preflight failed: '+report.issues.filter(i=>i.severity==='error').map(i=>i.code+' '+i.path).join('; '));
  return {...report,media:compiled.spec.media};
}
module.exports={run};
/** New production JSON can be supplied without changing the engine's built-in ID list. */
function runFile(id,file,output){
  execFileSync(process.execPath,[require.resolve('typescript/bin/tsc'),'-p','tsconfig.test.json'],{stdio:'pipe'});
  const source=JSON.parse(fs.readFileSync(path.resolve(file),'utf8').replace(/^\uFEFF/,''));
  if(source.id!==id)throw new Error('Custom specification id must match composition id');
  if(source.scenes?.some(s=>s.customWorld))execFileSync('python',[path.resolve('../tools/hybrid_assets.py'),'validate'],{stdio:'pipe'});
  const compiled=require('../.test-build/director').compileProduction(source);
  const report=require('../.test-build/sceneValidation').preflightProduction(compiled);
  fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,JSON.stringify(report,null,2));
  fs.writeFileSync(output.replace(/\.json$/,'.spec.json'),JSON.stringify(compiled.spec,null,2));
  if(!report.ok)throw new Error('Custom production preflight failed: '+JSON.stringify(report.issues));
  return {...report,media:compiled.spec.media};
}
module.exports.runFile=runFile;
if(require.main===module){
  const id=process.argv[2]??'ScienceV5';
  run(id,process.argv[3]??'../docs/evidence/phase5-'+id+'-preflight.json');
}

