const fs=require('node:fs'),assert=require('node:assert/strict');
const {performance}=require('node:perf_hooks');
const {PRODUCTIONS}=require('../.test-build/productions');
const {compileProduction}=require('../.test-build/director');
const optimized=require('../.test-build/sceneValidation');
// Generated baseline differs only in rebuilding per-object local bounds on every frame.
const source=fs.readFileSync('.test-build/sceneValidation.js','utf8')
 .replace('localBounds.get(id).clone()', 'assetBounds(def.asset, {}, def.anchor)')
 .replace('localBounds.get(def.supportObject).clone()', 'assetBounds(parent.definition.asset, {}, parent.definition.anchor)');
fs.writeFileSync('.test-build/sceneValidation-baseline.js',source);
const baseline=require('../.test-build/sceneValidation-baseline');
const compiled=compileProduction(PRODUCTIONS.ScienceV5),runs=[];
for(let round=0;round<3;round++)for(const [name,validator] of [['baseline',baseline],['cachedBounds',optimized]]){
 const start=performance.now(),report=validator.preflightProduction(compiled),ms=performance.now()-start;
 assert.equal(report.ok,true);assert.deepEqual(report,optimized.preflightProduction(compiled));runs.push({round,name,ms});
}
global.gc?.();const before=process.memoryUsage();
const start=performance.now();
for(let i=0;i<2700;i++)compiled.evaluate((i*137)%900);
global.gc?.();const after=process.memoryUsage();
const report={node:process.version,platform:process.platform,arch:process.arch,framesPerRun:900,runs,
 randomSeeks:2700,seekMs:performance.now()-start,before,after,
 limits:'Single process CPU benchmark; GC snapshots are not GPU or long-session leak certification. Reports asserted identical.'};
fs.writeFileSync('../docs/evidence/phase6-benchmark.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
