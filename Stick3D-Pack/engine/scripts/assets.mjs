import fs from 'node:fs';
import path from 'node:path';

/** Required production media are explicit; absence is never replaced by silence. */
export function validateAssets(engineDir,id,required=[]){
 const file=path.resolve(engineDir,'render-assets.json');
 const manifest=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):{};
 const assets=[...(manifest[id]??[]),...required];
 if(!Array.isArray(assets) || assets.some(p=>typeof p!=='string')) throw new Error(`Invalid asset manifest for ${id}`);
 const root=path.resolve(engineDir,'public');
 for(const asset of assets){
  const full=path.resolve(root,asset);
  if(!full.startsWith(root+path.sep)) throw new Error(`Asset must be inside public/: ${asset}`);
  if(!fs.existsSync(full) || !fs.statSync(full).isFile()) throw new Error(`Missing required asset for ${id}: public/${asset}. Restore the real production asset before rendering; no fallback audio is generated.`);
 }
}
