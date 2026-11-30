import {box,round,cone,cylinder,sphere} from './assetCatalog';
import type {AssetId,AssetPart} from './assetCatalog';
import type {Transform,Vec3} from './rig';
import type {ThemeId} from './themes';
import type {SurfaceSpec} from './surfaceDefs';
export type Layer = 'background'|'world'|'foreground';
type Placement = Transform & {id:AssetId;layer:Layer;materials?:Record<string,Partial<SurfaceSpec>>};
type SetPart = AssetPart & {layer:Layer};
export type EnvironmentDefinition = {
  label:string; theme:ThemeId; parts:SetPart[]; assets:Placement[];
  camera:Vec3; pair:[Vec3,Vec3]; fogRange:[number,number];
};
const place = (id:AssetId,position:Vec3,scale=1,yaw=0,layer:Layer='world',materials?:Placement['materials']):Placement =>
  ({id,position,scale,rotation:[0,yaw,0],layer,materials});
const layer = (kind:Layer, parts:AssetPart[]):SetPart[] => parts.map(part => ({...part,layer:kind}));
const floor = (slot='ground') => layer('world',[box([0,-.09,-10],[75,.18,75],slot)]);
const room = (slot='wall', z=-5) => layer('background',[
  box([0,3.5,z],[18,7,.24],slot),box([0,.18,z+.2],[18,.36,.2],'frame'),
  box([0,4.52,z+.2],[18,.12,.15],'trim'),
  ...[-5,-1.7,1.7,5].map(x=>box([x,3.45,z+.17],[.12,6.85,.12],'trim')),
]);
const planks = () => layer('world',Array.from({length:34},(_,i)=>{
  const z=5-i*.47;
  return box([0,.006,z],[28,.011,.447],i%4===0?'wood':'ground');
}));
const windowAt = (x:number,y:number,w:number,h:number,z:number) => [
  round([x,y,z],[w+.21,h+.2,.19],'frame'),
  box([x,y,z+.12],[w,h,.08],'window'),
  box([x,y,z+.181],[.075,h,.04],'trim'),box([x,y-.15,z+.18],[w,.078,.04],'trim'),
  box([x,y-h/2-.1,z+.13],[w+.33,.13,.32],'trim'),
];
const skyline = (base:number,z:number) => Array.from({length:13},(_,i)=> {
  const h=2.7+(i*17%11)*.49;
  return box([-19+i*3,base+h/2,z-(i%3)*2],[2.6+i%2,h,2.8],i%2?'concrete':'wall');
});
const terrain = (z:number,slot='stone') => Array.from({length:12},(_,i)=>{
  const h=3+(i*13%7)*.83;
  return cone([-22+i*4,h/2-0.38,z-(i%3)*3],[7.5+(i%3),h,6.8],i%2?slot:'wall',[0,i*.31,0]);
});
export const ENVIRONMENTS = {
  city:{
    label:'Modern city street', theme:'business',camera:[2.45,2.42,9.2],pair:[[-.9,0,0],[.98,0,-.35]],fogRange:[9,33],
    parts:[...floor(),...layer('world',[
      box([0,.025,-.55],[11,.05,5.8],'stone'),box([0,.08,2.09],[13,.16,.39],'trim'),
      ...[-4,-2,0,2,4].map(x=>box([x,.055,.4],[.023,.012,3],'frame')),
    ]),...layer('background',skyline(0,-21))],
    assets:[place('road',[0,0,-5.8],1,Math.PI/2),place('road',[8,0,-5.8],1,Math.PI/2),
      place('townhouse',[-3.45,0,-10],1,-.05,'background'),place('townhouse',[1.34,0,-10.7],1.22,.06,'background'),
      place('townhouse',[6,0,-12.5],1.05,0,'background'),place('rover',[2.7,0,-4.3],1,-1.05),
      place('streetLamp',[-3.12,.06,-1.77],1,.3),place('planter',[3.1,.06,.35],.85,0,'foreground')],
  },
  residence:{
    label:'Residential interior',theme:'comedy',camera:[-1.76,2.63,8.8],pair:[[-1.03,0,.44],[.84,0,-.25]],fogRange:[11,25],
    parts:[...floor(),...planks(),...room('wall',-4.7),...layer('background',[
      ...windowAt(-2,3.4,2.6,2.67,-4.55),round([1.3,3.46,-4.5],[1.5,1.7,.15],'wood'),
      box([1.3,3.46,-4.395],[1.25,1.44,.05],'trim'),
      sphere([1.2,3.52,-4.36],[.7,.8,.04],'accent'),box([2.34,1.0,-4.38],[1.34,.12,.5],'wood')
    ]),...layer('world',[round([.35,.028,-.36],[5.6,.035,4.3],'cloth')])],
    assets:[place('settee',[.39,0,-3.11],1.05),place('desk',[-2.39,0,-1.82],.51,.13),place('mug',[-2.41,.633,-1.82],.64),place('planter',[2.95,0,-2.8],1.02),place('planter',[-3.05,0,1.1],.66,0,'foreground')],
  },
  office:{
    label:'Office and workplace',theme:'business',camera:[1.75,2.75,8.7],pair:[[-.9,0,.15],[.94,0,-.31]],fogRange:[12,30],
    parts:[...floor(),...room('wall',-5.4),...layer('background',[
      ...windowAt(.86,3.43,5.3,2.7,-5.24),
      ...[-3.8,-2.65,-1.5].map(x=>round([x,1.22,-5.03],[1.06,2.39,.75],'frame')),
      box([0,4.68,-3.4],[5,.071,.17],'glow'),
    ]),...layer('world',[round([0,.012,-.45],[6,.022,6],'cloth')])],
    assets:[place('desk',[-.74,0,-2.7],1,.12),place('terminal',[-.08,1.24,-2.77],1,.12),place('mug',[-.68,1.24,-2.48],.66),place('settee',[2.45,0,-4.1],.78,-.34),place('planter',[-3.15,0,-1.18],1.1)],
  },
  forest:{
    label:'Cedar forest',theme:'horror',camera:[-1.2,2.18,9.25],pair:[[-.85,0,0],[.96,0,-.25]],fogRange:[6.5,29],
    parts:[...floor(),...layer('background',terrain(-28,'foliage')),
      ...layer('world',[round([0,.013,0],[3.7,.018,22],'wood',[0,.24,0])])],
    assets:[...[-17,-13,-8].flatMap((z,row)=>[-8,-5,-2.4,2.2,4.8,8].filter((_,i)=>row!==2||i!==3).map((x,i)=>
      place('cedar',[x+Math.sin(i+row)*.9,0,z+Math.cos(i*2)*1.15],.76+(i+row)%4*.25,i*.97,'background'))),
      place('cedar',[-3.25,0,-1.73],1.15,.4),place('boulder',[2.02,0,-2.72],1.14,1),
      place('boulder',[-2.34,0,1.6],.68,.5,'foreground'),place('planter',[3.38,0,-.76],.55)],
  },
  desert:{
    label:'Desert mountain pass',theme:'historical',camera:[-1.88,2.51,9.28],pair:[[-1.0,0,.54],[.94,0,-.16]],fogRange:[10,39],
    parts:[...floor(),...layer('background',terrain(-23)),...layer('background',[
      sphere([5.6,7.3,-29],[3.15,3.15,3.15],'glow'),
      ...[-6,0,5].map((x,i)=>sphere([x,-.46,-9-i*.3],[9.4,1.8,5.2],'stone')),
    ])],
    assets:[place('arch',[2.4,0,-7],.85,.26,'background'),place('boulder',[-2.12,0,-2.1],1.13,.28),
      place('boulder',[2.45,0,1.22],.8,.75,'foreground'),place('amphora',[-1.86,0,-.55],.8),
      place('crate',[3.19,0,-2.71],.7,-.36),place('boulder',[-4,0,-4.2],1.6,-.62)],
  },
  village:{
    label:'Medieval village',theme:'historical',camera:[1.97,2.68,9.4],pair:[[-.9,0,.36],[1.05,0,-.16]],fogRange:[9,34],
    parts:[...floor(),...layer('background',terrain(-26,'foliage')),...layer('world',[
      ...Array.from({length:28},(_,i)=>round([((i%4)-1.5)*.68,.014,3-Math.floor(i/4)*1.33],[.60,.027,1.17],i%3?'stone':'ground',[0,Math.sin(i)*.1,0]))
    ])],
    assets:[place('cottage',[-3.05,0,-5.2],1.11,.24,'background'),place('cottage',[2.35,0,-8.95],1.02,-.21,'background'),
      place('cottage',[6.94,0,-11.24],1.05,-.26,'background'),place('cedar',[-5,0,-7.1],.99,0,'background'),
      place('crate',[-2.1,0,-1.15],.73,.29),place('amphora',[2.25,0,-2.07],.83),place('planter',[2.8,0,1.6],.55,0,'foreground')],
  },
  palace:{
    label:'Ancient palace courtyard',theme:'historical',camera:[-2,2.6,9.22],pair:[[-.96,0,.4],[.97,0,-.38]],fogRange:[11,34],
    parts:[...floor(),...layer('world',[
      ...Array.from({length:48},(_,i)=>box([((i%6)-2.5)*1.96,.011,4-Math.floor(i/6)*1.85],[1.94,.021,1.83],i%3?'trim':'stone')),
      box([0,.044,-5.67],[15,.087,1.87],'stone'),box([0,.129,-6.2],[15,.085,1.11],'trim'),
    ]),...layer('background',[
      box([0,2.45,-11.2],[18,4.9,1],'wall'),box([0,5.15,-11.2],[18.5,.58,1.35],'trim'),
      ...[-4.45,0,4.45].map(x=>round([x,2.25,-10.64],[.96,2.8,.13],'wood')),
      ...[-4.4,4.4].map(x=>box([x,3.73,-5.63],[.65,2.17,.09],'accent')),
    ])],
    assets:[...[-4.5,0,4.5].map(x=>place('arch',[x,.15,-6.8],1.1,0,'background')),
      place('amphora',[-2.43,0,-.9],1.27),place('amphora',[2.53,0,-3.2],.88),place('planter',[3.27,0,.57],.72,0,'foreground')],
  },
  laboratory:{
    label:'Hospital research laboratory',theme:'educational',camera:[.54,2.74,8.82],pair:[[-.98,0,.47],[1.09,0,.04]],fogRange:[11,25],
    parts:[...floor(),...room('wall',-5.1),...layer('world',[
      ...Array.from({length:21},(_,i)=>box([((i%3)-1)*2.7,.01,4-Math.floor(i/3)*1.61],[2.66,.019,1.57],i%4===0?'stone':'trim')),
    ]),...layer('background',[
      ...windowAt(1.3,3.56,3.7,1.81,-4.91),
      round([-2.55,2.91,-4.84],[1.18,1.22,.13],'frame'),
      box([-2.55,2.91,-4.76],[.17,.67,.033],'glow'),box([-2.55,2.91,-4.76],[.66,.17,.034],'glow'),
      ...[-4.5,3.8].map(x=>round([x,1.3,-4.56],[.85,2.6,.84],'trim')),
    ])],
    assets:[place('desk',[-.73,0,-2.37],1.02,.1),place('microscope',[.11,1.265,-2.25],1.13,.18),
      place('patientBed',[2.36,0,-3.26],.91,Math.PI/2.7),place('terminal',[-.96,1.265,-2.47],.69,.04),
      place('planter',[3.4,0,.9],.56,0,'foreground')],
  },
  underground:{
    label:'Underground archive',theme:'mystery',camera:[-1.6,2.26,8.52],pair:[[-.97,0,.36],[.97,0,-.31]],fogRange:[6.5,21],
    parts:[...floor(),...room('stone',-8.95),...layer('background',[
      ...[-3.17,3.17].flatMap(s=>[-7.8,-5.5,-3.2,-.9].map(z=>box([s,2,z],[.48,4,.79],'stone'))),
      box([0,4.03,-4.57],[6.8,.3,10.5],'frame'),box([0,1.45,-8.72],[1.9,2.9,.15],'frame'),
    ]),...layer('world',[round([0,.009,-3],[3.15,.017,13],'trim')])],
    assets:[...[-3.3,-6.3].map(z=>place('arch',[0,0,z],1.37,0,'background')),
      place('crate',[-2.34,0,-1.39],.9,.22),place('crate',[2.52,0,-4.72],.86,-.2),place('lantern',[-2.35,.81,-1.38],.87),place('amphora',[2.17,0,-2.3],.76)],
  },
  industrial:{
    label:'Industrial works',theme:'educational',camera:[2.12,2.68,9.14],pair:[[-1,0,.22],[1.06,0,-.17]],fogRange:[9,31],
    parts:[...floor(),...room('concrete',-6.26),...layer('world',[
      ...Array.from({length:12},(_,i)=>box([-4+i*.72,.014,1.46],[.39,.026,.31],'accent',[0,.55,0])),
    ]),...layer('background',[
      ...[-4.44,-2.06,2.06,4.44].map(x=>box([x,3.12,-5.74],[.24,6.2,.46],'frame')),
      ...[3.52,4.27].map(y=>cylinder([0,y,-5.44],[.29,12,.29],'metal',[0,0,Math.PI/2])),
      ...[-3.8,-2.3,-.72,1.1,3.78].map((x,i)=>box([x,4.95,-5.82],[.8,.22,.1],i%2?'trim':'glow')),
    ])],
    assets:[place('pump',[-2.18,0,-2.71],1.02,.23),place('pump',[2.66,0,-4.3],1.27,-.43,'background'),
      place('crate',[2.23,0,-2],.82,-.21),place('crate',[-3.08,0,-.15],.71,.13,'foreground'),
      place('terminal',[-2.98,.64,-.15],.47,.13,'foreground'),place('rover',[4.2,0,-3.08],.85,-.36,'background')],
  },
} satisfies Record<string,EnvironmentDefinition>;
export type EnvironmentId = keyof typeof ENVIRONMENTS;
