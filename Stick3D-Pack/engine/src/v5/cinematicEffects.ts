import {ease,seconds} from './motionCore';
import {finite} from './rig';
import type {Vec3} from './rig';

export type EffectKind='rain'|'snow'|'mist'|'dust'|'fire'|'smoke'|'sparks'|'electricity'|'lightning'|'splash'|'debris'|'wind'|'impact'|'motes'|'embers'|'magic'|'shockwave'|'wake'|'caustics'|'lensGlint';
export type EffectSpec = {
  kind:EffectKind; origin?:Vec3; extent?:Vec3; wind?:Vec3; seed?:number; count?:number;
  start?:number; duration?:number; strength?:number; color?:string;
};
export type Particle={position:Vec3;size:number;opacity:number;velocity:Vec3};
const LOOK = {
  rain:[7.5,.011,'#c5e0f5'],snow:[.85,.04,'#faf5e9'],mist:[.25,.75,'#bad8d5'],
  dust:[.25,.038,'#f6c790'],fire:[1.5,.16,'#ff962b'],smoke:[.65,.46,'#748192'],
  sparks:[2.8,.03,'#ffd983'],electricity:[0,.05,'#a3d5ff'],lightning:[0,.065,'#c6e2ff'],
  splash:[2.9,.042,'#9feeff'],debris:[2.5,.072,'#af8c70'],wind:[2.5,.024,'#ccdbe0'],
  impact:[2,.045,'#e6ccad'],motes:[.2,.028,'#ffeab2'],
  embers:[1.1,.036,'#ff8a3b'],magic:[.45,.048,'#8be9ff'],shockwave:[3.8,.08,'#ffe4b5'],
  wake:[1.4,.14,'#d8f6ff'],caustics:[.3,.055,'#9af9ff'],lensGlint:[.1,.06,'#fff4cf'],
} as const;
export const effectColor=(kind:EffectKind)=>LOOK[kind][2];
const fract=(n:number)=>n-Math.floor(n);
function noise(seed:number,index:number,lane:number) {
  let n=(seed+Math.imul(index+1,0x9e3779b9)+Math.imul(lane+1,0x85ebca6b))|0;
  n=Math.imul(n^(n>>>16),0x7feb352d);
  n=Math.imul(n^(n>>>15),0x846ca68b);
  return ((n^(n>>>16))>>>0)/4294967296;
}
function timing(spec:EffectSpec,frame:number,fps:number) {
  const start=spec.start??0;
  const duration=spec.duration??(spec.kind==='electricity'||spec.kind==='lightning'?.35:
    ['splash','debris','impact','sparks','shockwave'].includes(spec.kind)?1:Infinity);
  const time=seconds(frame,fps)-start;
  finite([start,spec.seed??0,spec.count??64,spec.strength??1,...(spec.origin??[]),...(spec.extent??[]),...(spec.wind??[])],'Effect inputs');
  if(duration<=0||Number.isNaN(duration)||(spec.extent??[]).some(n=>n<=0))throw new Error('Invalid effect bounds or duration');
  return {time,duration,active:time>=0&&time<duration};
}

export function sampleParticles(spec:EffectSpec,frame:number,fps:number):Particle[] {
  const {time,duration,active}=timing(spec,frame,fps);
  if(!active||spec.kind==='lightning'||spec.kind==='electricity')return [];
  const {kind,origin=[0,0,0],extent=[8,5,10],wind=[0,0,0],seed=19}=spec;
  const count=Math.max(0,Math.min(1200,Math.floor(spec.count??64)));
  const strength=Math.max(0,Math.min(1,spec.strength??1));
  if(strength===0)return [];
  const [speed,baseSize]=LOOK[kind];
  const burst=kind==='splash'||kind==='impact'||kind==='debris'||kind==='sparks';
  const plume=kind==='fire'||kind==='smoke'||kind==='embers';
  return Array.from({length:count},(_,i)=>{
    const r=(lane:number)=>noise(seed,i,lane);
    const size=baseSize*(.65+.7*r(5));
    if(kind==='shockwave'){
      const angle=r(0)*Math.PI*2;
      const radius=time*speed*(.75+.4*r(1));
      return {position:[origin[0]+Math.cos(angle)*radius,origin[1]+.08,origin[2]+Math.sin(angle)*radius] as Vec3,
        size:size*(1+time*2.2),opacity:strength*(1-ease(time/Math.min(1,duration))),velocity:[Math.cos(angle)*speed,0,Math.sin(angle)*speed] as Vec3};
    }
    if(kind==='magic'){
      const angle=r(0)*Math.PI*2+time*(1.4+r(1)*1.2);
      const radius=(.4+r(2)*extent[0]*.45)*(1-.15*Math.sin(time*2+i));
      const y=fract(r(3)+time*.28)*extent[1];
      return {position:[origin[0]+Math.cos(angle)*radius,origin[1]+y,origin[2]+Math.sin(angle)*radius] as Vec3,
        size,opacity:strength*(.45+.55*Math.sin(time*4+i)),velocity:[-Math.sin(angle),speed,Math.cos(angle)] as Vec3};
    }
    if(burst){
      const angle=r(0)*Math.PI*2;
      const vy=speed*(.55+r(1)*.65), vx=Math.cos(angle)*speed*r(2), vz=Math.sin(angle)*speed*r(2);
      const y=vy*time-4.905*time*time;
      if(y<0)return null;
      return {position:[origin[0]+vx*time,origin[1]+y,origin[2]+vz*time] as Vec3,
        size,opacity:strength*(1-ease(time/Math.min(1.4,duration))),velocity:[vx,vy-9.81*time,vz] as Vec3};
    }
    if(plume){
      const age=fract(time*speed+r(0)),angle=r(1)*Math.PI*2;
      const spread=(kind==='smoke'?.48:kind==='embers'?.65:.16)*(1+age)*r(2);
      const swirl=kind==='embers'?Math.sin(time*4+i)*.22:0;
      return {position:[origin[0]+Math.cos(angle)*spread+wind[0]*age+swirl,
        origin[1]+age*extent[1],origin[2]+Math.sin(angle)*spread+wind[2]*age] as Vec3,
        size:size*(kind==='smoke'?1+1.5*age:1-.45*age),
        opacity:strength*Math.sin(age*Math.PI)*(kind==='smoke'?.42:.85),velocity:[wind[0],speed,wind[2]] as Vec3};
    }
    const falling=kind==='rain'||kind==='snow';
    const drift=kind==='wind'?speed:kind==='mist'?.28:.06;
    const wobble=kind==='rain'?0:Math.sin(time*1.7+i)*.18;
    const velocity:Vec3=[wind[0]+drift,wind[1]+(falling?-speed:.04),wind[2]];
    const x=(fract(r(0)+(time*velocity[0]+wobble)/extent[0])-.5)*extent[0];
    const y=fract(r(1)+time*velocity[1]/extent[1])*extent[1];
    const z=(fract(r(2)+time*velocity[2]/extent[2])-.5)*extent[2];
    const edges=kind==='rain'?1:Math.min(1,(.5-Math.abs(x/extent[0]))*14,(.5-Math.abs(z/extent[2]))*14,
      y/extent[1]*12,(1-y/extent[1])*12);
    const density=kind==='mist'?.18:kind==='rain'?.50:.65;
    return {position:[origin[0]+x,origin[1]+y,origin[2]+z] as Vec3,size,opacity:strength*density*edges,velocity};
  }).filter((p):p is Particle=>p!==null);
}

export type ArcSpec=EffectSpec & {kind:'electricity'|'lightning';end:Vec3;segments?:number;branches?:number};
export function sampleArc(spec:ArcSpec,frame:number,fps:number):{lines:Vec3[][];opacity:number} {
  const {time,duration,active}=timing(spec,frame,fps);
  finite([...spec.end,spec.segments??12,spec.branches??2],'Arc settings');
  if(!active)return {lines:[],opacity:0};
  const from=spec.origin??[0,0,0];
  const steps=Math.min(32,Math.max(2,Math.floor(spec.segments??12)));
  const phase=Math.floor(time*14);
  const seed=(spec.seed??73)+phase*91;
  const lines:Vec3[][]=[];
  const main:Vec3[]=Array.from({length:steps+1},(_,i)=>{
    const u=i/steps,spread=i===0||i===steps?0:Math.sin(u*Math.PI)*(spec.kind==='lightning'?.59:.18);
    return from.map((v,k)=>v+(spec.end[k]-v)*u+(noise(seed,i,k)-.5)*spread) as Vec3;
  });
  lines.push(main);
  const branches=Math.min(4,Math.max(0,Math.floor(spec.branches??2)));
  for(let i=0;i<branches;i++){
    const p=main[Math.floor((i+1)*steps/(branches+1))];
    const side=i%2?1:-1;
    lines.push([p,[p[0]+side*.28,p[1]-.28,p[2]+.07],[p[0]+side*.57,p[1]-.58,p[2]+.12]]);
  }
  const strength=Math.max(0,Math.min(1,spec.strength??1));
  return {lines,opacity:strength*(.78+.22*noise(seed,0,8))*(1-ease(time/duration))};
}

/** Blend weather/light onset over a cue without restarting the emitter. */
export function atmosphereAt(frame:number,fps:number,start:number,duration:number) {
  finite([start,duration],'Atmosphere cue');
  if(duration<=0)throw new Error('Atmosphere duration must be positive');
  return ease((seconds(frame,fps)-start)/duration);
}
