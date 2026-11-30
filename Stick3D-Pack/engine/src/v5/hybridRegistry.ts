import {z} from 'zod';
const path=z.string().min(1).refine(p=>!p.includes('\\')&&!p.includes(':')&&!p.startsWith('/')&&!p.split('/').includes('..'),'Expected a cached relative public path');
const file=z.object({path,sha256:z.string().regex(/^[a-fA-F0-9]{64}$/),bytes:z.number().int().positive(),extension:z.string().min(1),sourceUrl:z.string().optional(),sourceMd5:z.string().optional()});
export const HybridRegistrySchema=z.object({schemaVersion:z.literal(1),assets:z.array(z.object({
 id:z.string().min(1),type:z.enum(['texture','model','hdri']),name:z.string(),description:z.string(),author:z.string(),
 source:z.object({provider:z.string(),url:z.string(),apiUrl:z.string().optional(),licenseUrl:z.string()}),
 license:z.string().min(1),permission:z.string().min(1),commercialUse:z.literal(true),modificationAllowed:z.literal(true),attribution:z.string(),
 dimensionsMeters:z.tuple([z.number().finite().nonnegative(),z.number().finite().nonnegative(),z.number().finite().nonnegative()]).refine(v=>v.some(n=>n>0)).nullable(),
 normalization:z.object({metersPerUnit:z.number().positive(),upAxis:z.literal('Y'),note:z.string()}),files:z.record(file),
}))});
export type HybridAssetRecord=z.infer<typeof HybridRegistrySchema>['assets'][number];
export function parseHybridRegistry(input:unknown){
 const registry=HybridRegistrySchema.parse(input),seen=new Set<string>();
 for(const a of registry.assets){
  if(seen.has(a.id))throw new Error('Duplicate hybrid asset '+a.id);seen.add(a.id);
  if(!a.files[a.type==='model'?'model':a.type==='hdri'?'hdri':'color'])throw new Error('Missing primary file '+a.id);
 }
 return registry;
}
export function hybridAsset(registry:ReturnType<typeof parseHybridRegistry>,id:string,type?:HybridAssetRecord['type']){
 const a=registry.assets.find(a=>a.id===id);if(!a||type&&a.type!==type)throw new Error('Missing or incompatible hybrid asset '+id);return a;
}
export const PBR_CHANNELS=['color','normal','roughness','metalness','ao','displacement','emissive','alpha'] as const;
export function texturePlan(asset:{files:Record<string,{path:string}>}){
 return PBR_CHANNELS.filter(c=>asset.files[c]).map(channel=>({channel,path:asset.files[channel].path,color:channel==='color'||channel==='emissive'}));
}
/** Choose among real cached variants at shot-authoring time; never invent a missing resolution. */
export function selectTextureVariant<T extends {resolution:number;bytes:number}>(variants:readonly T[],projectedPixels:number,budgetBytes:number):T{
 if(!Number.isFinite(projectedPixels)||projectedPixels<=0||!Number.isFinite(budgetBytes)||budgetBytes<=0)throw new Error('Invalid texture coverage/budget');
 const available=variants.filter(v=>v.bytes>0&&v.bytes<=budgetBytes&&v.resolution>0).sort((a,b)=>a.resolution-b.resolution);
 if(!available.length)throw new Error('No cached texture variant fits the budget');
 return available.find(v=>v.resolution>=projectedPixels)??available[available.length-1];
}
