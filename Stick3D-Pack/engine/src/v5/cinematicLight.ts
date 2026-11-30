import {Color} from 'three';
import {mixVector} from './motionCore';
import type {Vec3} from './rig';

type Lamp={color:string;intensity:number;offset:Vec3};
export type LightRig={
  sky:string; ground:string; ambient:number;
  key:Lamp; fill:Lamp; rim:Lamp;
  background:string; fog:{color:string;near:number;far:number};
};
function rig(background:string, fogRange:[number,number],sky:string,ground:string,ambient:number,
  key:[string,number],fill:[string,number],rim:[string,number],keyOffset:Vec3=[-4,7,5]):LightRig {
  return {background,fog:{color:background,near:fogRange[0],far:fogRange[1]},sky,ground,ambient,
    key:{color:key[0],intensity:key[1],offset:keyOffset},fill:{color:fill[0],intensity:fill[1],offset:[5,3,3]},
    rim:{color:rim[0],intensity:rim[1],offset:[2,5,-5]}};
}
export const LIGHT_RIGS={
  daylight:rig('#a2cad2',[12,36],'#daefff','#8a7657',1.05,['#fff0ce',2.5],['#c3e6ff',.56],['#fff0d6',1.6]),
  sunset:rig('#d6a37f',[10,35],'#ffd6b8','#64515c',.82,['#ffc38b',2.6],['#b9c7ff',.8],['#ffe09a',2.7],[-7,3.7,1]),
  night:rig('#23384f',[7,29],'#9cbdff','#2f4569',.91,['#aacfff',1.5],['#a3b8ef',.48],['#82cbff',1.65]),
  horror:rig('#1d383b',[5.5,26],'#b1e0db','#4e5865',.90,['#a0e6d5',1.45],['#b6bdf2',.55],['#78dfcf',2.2],[-3,6,-5]),
  interior:rig('#87878f',[12,30],'#ffebd0','#89746a',.88,['#ffdaaf',2.2],['#bfdbf6',.72],['#e8d7c4',1.25]),
  laboratory:rig('#a2bcc7',[10,27],'#f0fcff','#637d87',1.06,['#eefcff',2.35],['#b1dfff',.72],['#88dfe8',1.95]),
  historical:rig('#c7b18f',[10,34],'#fff1cc','#917666',.94,['#ffda9e',2.4],['#c8cce9',.62],['#fff1bf',1.8],[-6,4,4]),
  dramatic:rig('#483e57',[8,27],'#c7c4ee','#584956',.74,['#ffd2a1',2.25],['#b3caff',.65],['#9bbcf7',2.5],[-5,4,1]),
} satisfies Record<string,LightRig>;
export type LightPreset=keyof typeof LIGHT_RIGS;
export function blendLightRigs(a:LightRig,b:LightRig,weight:number):LightRig {
  if(!Number.isFinite(weight)) throw new Error('Invalid lighting blend');
  const w=Math.min(1,Math.max(0,weight));
  if(w===0)return a;
  if(w===1)return b;
  const mix=(x:number,y:number)=>x+(y-x)*w;
  const color=(x:string,y:string)=>'#'+new Color(x).lerp(new Color(y),w).getHexString();
  const lamp=(x:Lamp,y:Lamp)=>({color:color(x.color,y.color),intensity:mix(x.intensity,y.intensity),offset:mixVector(x.offset,y.offset,w)});
  return {background:color(a.background,b.background),sky:color(a.sky,b.sky),ground:color(a.ground,b.ground),
    ambient:mix(a.ambient,b.ambient),key:lamp(a.key,b.key),fill:lamp(a.fill,b.fill),rim:lamp(a.rim,b.rim),
    fog:{color:color(a.fog.color,b.fog.color),near:mix(a.fog.near,b.fog.near),far:mix(a.fog.far,b.fog.far)}};
}
