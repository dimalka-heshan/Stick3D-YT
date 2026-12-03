import {ease,seconds} from './motionCore';
import {finite} from './rig';

export type TransitionKind='cut'|'match'|'dissolve'|'camera'|'occlusion'|'zoom'|'fade';
export type TransitionSpec={kind:TransitionKind;start:number;duration:number;direction?:-1|1};
export function transitionAt(spec:TransitionSpec,frame:number,fps:number) {
  const t=seconds(frame,fps);
  finite([spec.start,spec.duration],'Transition timing');
  if(spec.duration<0)throw new Error('Transition duration must be nonnegative');
  const delta=t-spec.start;
  const instantaneous=spec.kind==='cut'||spec.kind==='match'||spec.duration===0;
  const progress=instantaneous?Number(delta>=0):Math.min(1,Math.max(0,delta/spec.duration));
  const blend=ease(progress);
  const midpoint=Number(progress>=.5);
  const cover=ease(1-Math.abs(progress*2-1));
  const direction=spec.direction??1;
  switch(spec.kind){
    case 'fade': return {incoming:midpoint,cover,scale:1,wipe:0,slide:0,progress};
    case 'occlusion': return {incoming:midpoint,cover:0,scale:1,wipe:progress,slide:0,progress};
    case 'zoom': return {incoming:midpoint,cover:cover*.28,scale:1+.18*cover,wipe:0,slide:0,progress};
    case 'camera': return {incoming:blend,cover:0,scale:1,wipe:0,slide:direction*blend,progress};
    default: return {incoming:blend,cover:0,scale:1,wipe:0,slide:0,progress};
  }
}

export type Quality='preview'|'low'|'medium'|'standard'|'cinema'|'high'|'cinematic'|'hero'|'ultra';
export type QualityBudget = {
  postScale:number; samples:number; shadowSize:number; particles:number;
  depth:boolean; bloom:boolean; motion:boolean; ssao?:number; fxaa?:boolean; godRays?:boolean; maxTextureRes?:1024|2048|4096;
};
const legacyQuality = {
  preview:{postScale:0,samples:0,shadowSize:0,particles:.45,depth:false,bloom:false,motion:false},
  cinema:{postScale:1,samples:2,shadowSize:1024,particles:.75,depth:false,bloom:true,motion:false},
  hero:{postScale:1,samples:4,shadowSize:1536,particles:1,depth:true,bloom:true,motion:true},
} as const;
export const CINEMA_QUALITY: Record<Quality, QualityBudget> = {
  ...legacyQuality,
  low:{postScale:1,samples:0,shadowSize:512,particles:.5,depth:false,bloom:false,motion:false,ssao:0,fxaa:true,godRays:false,maxTextureRes:1024},
  medium:{postScale:1,samples:2,shadowSize:1024,particles:.8,depth:true,bloom:true,motion:false,ssao:.22,fxaa:true,godRays:false,maxTextureRes:1024},
  standard:legacyQuality.cinema,
  high:{postScale:1,samples:4,shadowSize:1536,particles:1,depth:true,bloom:true,motion:true,ssao:.34,fxaa:true,godRays:true,maxTextureRes:2048},
  cinematic:legacyQuality.hero,
  ultra:{postScale:1,samples:8,shadowSize:2048,particles:1,depth:true,bloom:true,motion:true,ssao:.42,fxaa:true,godRays:true,maxTextureRes:4096},
};
