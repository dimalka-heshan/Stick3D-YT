import type {Vec3} from './rig';

export type Seed = string | number;
export type TerrainParams = {
  seed: Seed; width: number; depth: number; segmentsX?: number; segmentsZ?: number;
  amplitude?: number; frequency?: number; octaves?: number; baseHeight?: number;
};
export type TerrainBuffers = {positions: Float32Array; normals: Float32Array; uvs: Float32Array; indices: Uint32Array};
export type ExclusionPath = {points: readonly (readonly [number,number])[]; radius: number};
export type ScatterParams = {
  seed: Seed; count: number; width: number; depth: number; minSpacing?: number;
  exclusionPaths?: readonly ExclusionPath[]; density?: (x:number,z:number)=>number;
  heightAt?: (x:number,z:number)=>number; scale?: readonly [number,number]; maxAttempts?: number;
};
export type ScatterPoint = {position: Vec3; rotation: number; scale: number; variation: number};
export type WindParams = {seed?: Seed; strength?: number; speed?: number; direction?: readonly [number,number]; spatialFrequency?: number};
export type WaveParams = {amplitude?: number; wavelength?: number; speed?: number; direction?: readonly [number,number]; phase?: number};
const valid=(v:number,label:string,min=-Infinity,max=Infinity)=>{
  if(!Number.isFinite(v)||v<min||v>max) throw new Error(`${label} must be finite in [${min}, ${max}]`);
  return v;
};
const integer=(v:number,label:string,min:number,max:number)=>{
  valid(v,label,min,max);if(!Number.isInteger(v)) throw new Error(`${label} must be an integer`);return v;
};
function seedNumber(seed:Seed):number {
  if(typeof seed!=='string'&&!(typeof seed==='number'&&Number.isFinite(seed))) throw new Error('seed must be a string or finite number');
  let h=2166136261;for(const c of String(seed)) h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;
}
/** Local generator: never mutates Math.random or shared state. */
export function seededRandom(seed:Seed):()=>number {
  let state=seedNumber(seed);return ()=>{state=(state+0x6D2B79F5)|0;let n=Math.imul(state^(state>>>15),1|state);n^=n+Math.imul(n^(n>>>7),61|n);return ((n^(n>>>14))>>>0)/4294967296;};
}
function lattice(x:number,z:number,seed:number):number {
  let h=Math.imul(x,374761393)^Math.imul(z,668265263)^seed;
  h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295*2-1;
}
function noise(x:number,z:number,seed:number):number {
  const ix=Math.floor(x),iz=Math.floor(z),fx=x-ix,fz=z-iz;
  const u=fx*fx*(3-2*fx),v=fz*fz*(3-2*fz);
  const a=lattice(ix,iz,seed),b=lattice(ix+1,iz,seed),c=lattice(ix,iz+1,seed),d=lattice(ix+1,iz+1,seed);
  return (a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v;
}
function heightSampler(params:TerrainParams) {
  const seed=seedNumber(params.seed),amplitude=valid(params.amplitude??2,'amplitude',0),frequency=valid(params.frequency??.1,'frequency',0),
    octaves=integer(params.octaves??4,'octaves',1,12),base=valid(params.baseHeight??0,'baseHeight');
  valid(params.width,'width',Number.MIN_VALUE);valid(params.depth,'depth',Number.MIN_VALUE);
  return (x:number,z:number)=>{
    valid(x,'x');valid(z,'z');let value=0,weight=1,total=0,f=frequency;
    for(let i=0;i<octaves;i++){value+=noise(x*f+19.17,z*f-7.31,seed+i*1013)*weight;total+=weight;weight*=.5;f*=2;}
    return base+amplitude*value/total;
  };
}
/** Continuous world-space height. Terrain geometry is centered on the X/Z origin. */
export function terrainHeightAt(params:TerrainParams,x:number,z:number):number{return heightSampler(params)(x,z);}
export function generateTerrain(params:TerrainParams):TerrainBuffers {
  const height=heightSampler(params),sx=integer(params.segmentsX??64,'segmentsX',1,512),sz=integer(params.segmentsZ??64,'segmentsZ',1,512);
  const count=(sx+1)*(sz+1),positions=new Float32Array(count*3),normals=new Float32Array(count*3),uvs=new Float32Array(count*2),indices=new Uint32Array(sx*sz*6);
  const epsilon=Math.min(params.width/sx,params.depth/sz)*.1;
  for(let z=0;z<=sz;z++)for(let x=0;x<=sx;x++){
    const i=z*(sx+1)+x,px=(x/sx-.5)*params.width,pz=(z/sz-.5)*params.depth;
    positions.set([px,height(px,pz),pz],i*3);uvs.set([x/sx,z/sz],i*2);
    const dx=(height(px+epsilon,pz)-height(px-epsilon,pz))/(2*epsilon),dz=(height(px,pz+epsilon)-height(px,pz-epsilon))/(2*epsilon),len=Math.hypot(dx,1,dz);
    normals.set([dx===0?0:-dx/len,1/len,dz===0?0:-dz/len],i*3);
    if(x<sx&&z<sz){const a=i,b=i+sx+1;indices.set([a,b,a+1,a+1,b,b+1],(z*sx+x)*6);}
  }
  return {positions,normals,uvs,indices};
}
export function distanceToPath(x:number,z:number,points:ExclusionPath['points']):number {
  let best=Infinity;
  for(let i=0;i<points.length;i++){
    const [ax,az]=points[i], [bx,bz]=points[Math.min(i+1,points.length-1)],dx=bx-ax,dz=bz-az;
    const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)));
    best=Math.min(best,Math.hypot(x-ax-t*dx,z-az-t*dz));
  }return best;
}
/** Seeded rejection sampling. Dense/blocked requests can return fewer than count. */
export function scatterPoints(params:ScatterParams):ScatterPoint[] {
  const random=seededRandom(params.seed),count=integer(params.count,'count',0,100000),width=valid(params.width,'width',Number.MIN_VALUE),depth=valid(params.depth,'depth',Number.MIN_VALUE),
    spacing=valid(params.minSpacing??0,'minSpacing',0),range=params.scale??[.8,1.2],paths=params.exclusionPaths??[],points:ScatterPoint[]=[];
  valid(range[0],'scale minimum',Number.MIN_VALUE);valid(range[1],'scale maximum',range[0]);
  const attempts=integer(params.maxAttempts??Math.max(100,count*50),'maxAttempts',0,10000000),cells=new Map<string,ScatterPoint[]>(),cellSize=spacing||1;
  for(const path of paths){valid(path.radius,'path radius',0);for(const p of path.points){valid(p[0],'path x');valid(p[1],'path z');}}
  for(let i=0;i<attempts&&points.length<count;i++){
    const x=(random()-.5)*width,z=(random()-.5)*depth,density=valid(params.density?.(x,z)??1,'density',0,1);
    if(random()>=density||paths.some(path=>distanceToPath(x,z,path.points)<path.radius)) continue;
    const cx=Math.floor(x/cellSize),cz=Math.floor(z/cellSize);let blocked=false;
    if(spacing>0)for(let gx=cx-1;gx<=cx+1;gx++)for(let gz=cz-1;gz<=cz+1;gz++)
      if(cells.get(`${gx},${gz}`)?.some(p=>Math.hypot(x-p.position[0],z-p.position[2])<spacing)) blocked=true;
    if(blocked)continue;
    const point:ScatterPoint={position:[x,valid(params.heightAt?.(x,z)??0,'sampled height'),z],rotation:random()*Math.PI*2,scale:range[0]+random()*(range[1]-range[0]),variation:random()};
    points.push(point);const key=`${cx},${cz}`,cell=cells.get(key)??[];cell.push(point);cells.set(key,cell);
  }return points;
}
function direction(value:readonly[number,number]|undefined):[number,number] {
  const [x,z]=value??[1,.3];valid(x,'direction x');valid(z,'direction z');const length=Math.hypot(x,z);if(length===0)throw new Error('direction cannot be zero');return [x/length,z/length];
}
/** Displacement sample in world units; caller passes absolute timeline seconds. */
export function windAt(position:readonly[number,number,number],time:number,params:WindParams={}):Vec3 {
  position.forEach(v=>valid(v,'position'));valid(time,'time');
  const strength=valid(params.strength??.16,'strength',0),speed=valid(params.speed??1,'speed',0),f=valid(params.spatialFrequency??.45,'spatialFrequency',0),[dx,dz]=direction(params.direction),phase=seedNumber(params.seed??0)/4294967296*Math.PI*2;
  const t=time*speed,s=(Math.sin(t*1.7+position[0]*f+phase)*.65+Math.sin(t*3.1+position[2]*f*.7+phase)*.35)*strength;
  return s===0?[0,0,0]:[dx*s,0,dz*s];
}
/** Analytic surface displacement shared with FlowWater's shader. No fluid solver. */
export function waveAt(x:number,z:number,time:number,params:WaveParams={}):number {
  valid(x,'x');valid(z,'z');valid(time,'time');
  const amplitude=valid(params.amplitude??.1,'amplitude',0),wavelength=valid(params.wavelength??3,'wavelength',Number.MIN_VALUE),speed=valid(params.speed??1,'speed'),phase=valid(params.phase??0,'phase'),[dx,dz]=direction(params.direction),k=Math.PI*2/wavelength;
  return amplitude===0?0:amplitude*(Math.sin((x*dx+z*dz)*k-time*speed+phase)*.7+Math.sin((x*-dz+z*dx)*k*1.73-time*speed*1.31+phase)*.3);
}
