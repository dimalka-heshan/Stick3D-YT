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
  key:[string,number],fill:[string,number],rim:[string,number],keyOffset:Vec3=[-4,7,5],
  fillOffset:Vec3=[5,3,3],rimOffset:Vec3=[2,5,-5]):LightRig {
  return {background,fog:{color:background,near:fogRange[0],far:fogRange[1]},sky,ground,ambient,
    key:{color:key[0],intensity:key[1],offset:keyOffset},fill:{color:fill[0],intensity:fill[1],offset:fillOffset},
    rim:{color:rim[0],intensity:rim[1],offset:rimOffset}};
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
  goldenHour:rig('#e2a878',[14,48],'#ffe0b5','#785549',.92,['#ffbd73',2.95],['#9ec4ff',.72],['#ffe5a3',2.8],[-8,3.1,2.4]),
  moonlight:rig('#142238',[10,40],'#6b8ec9','#1b2538',.72,['#9bc2ff',1.65],['#4c6fa8',.46],['#a7d8ff',2.15],[-5,8,-3]),
  neonCity:rig('#0b1728',[12,48],'#2c5878','#1b172c',.78,['#7ce8ff',1.85],['#ff62ba',.75],['#5ff2ff',2.45],[-4,6,4]),
  emergency:rig('#1d171c',[8,32],'#48353b','#241717',.66,['#ff5d47',2.2],['#5ba8d6',.52],['#ff9d5c',1.9],[-4,5,4]),
  firelight:rig('#231815',[8,30],'#593829','#2a1a12',.70,['#ff9742',2.5],['#627da8',.42],['#ffc478',1.95],[3,3.5,3.5]),
  underwater:rig('#0f4558',[6,28],'#45b5c8','#0c2938',.96,['#7bf3ff',2.25],['#24748f',.78],['#94fff3',1.95],[-2,9,3]),
  storm:rig('#2a3644',[9,38],'#6c8299','#27303b',.82,['#bad1eb',1.75],['#5a728a',.68],['#cde3ff',2.1],[-4,8,-2]),
  overcast:rig('#9fb0bd',[14,44],'#d4e0e8','#6a7178',1.15,['#edf4fa',1.85],['#bfd0de',.88],['#ffffff',1.15],[-3,9,4]),
  space:rig('#03060e',[30,110],'#2a4168','#080b14',.35,['#fff8eb',3.1],['#4f7cd6',.45],['#9cc5ff',2.4],[-9,6,3]),
  luxuryInterior:rig('#968879',[14,38],'#fff1dc','#7a6657',.95,['#ffe1ba',2.35],['#c2dbf2',.85],['#fff0d4',1.45],[-4,6,5]),
  tropicalDay:rig('#8ad0e0',[16,56],'#d9f7ff','#6b7a54',1.10,['#fff3d1',2.85],['#9be6f5',.75],['#fff6cc',1.9],[-5,8.5,4.5]),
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
