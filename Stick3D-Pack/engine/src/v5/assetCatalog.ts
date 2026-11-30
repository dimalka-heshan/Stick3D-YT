import {transformMatrix} from './rig';
import type {Transform, Vec3} from './rig';
import type {SurfaceKind} from './surfaceDefs';

export type AssetCategory = 'furniture'|'architecture'|'infrastructure'|'nature'|'transport'|'historical'|'science'|'medical'|'workplace'|'industrial'|'handheld'|'decor';
export type AssetPart = {shape:'box'|'round'|'sphere'|'cylinder'|'cone'|'ring'|'gable'|'rock'; position:Vec3; size:Vec3; material:string; rotation?:Vec3};
export type AssetDefinition = {category:AssetCategory; dimensions:Vec3; parts:AssetPart[]; sockets:Record<string,Transform>};
export const part = (shape:AssetPart['shape'], position:Vec3, size:Vec3, material:string, rotation?:Vec3):AssetPart =>
  ({shape,position,size,material,rotation});
export const box = (p:Vec3,s:Vec3,m:string,r?:Vec3) => part('box',p,s,m,r);
export const round = (p:Vec3,s:Vec3,m:string,r?:Vec3) => part('round',p,s,m,r);
export const sphere = (p:Vec3,s:Vec3,m:string) => part('sphere',p,s,m);
export const cylinder = (p:Vec3,s:Vec3,m:string,r?:Vec3) => part('cylinder',p,s,m,r);
export const cone = (p:Vec3,s:Vec3,m:string,r?:Vec3) => part('cone',p,s,m,r);
export const ring = (p:Vec3,s:Vec3,m:string,r?:Vec3) => part('ring',p,s,m,r);
const xy = [Math.PI/2,0,0] as Vec3;
const wheel = [0,0,Math.PI/2] as Vec3;
const feet = (w:number,d:number,h:number,m='frame') => [-1,1].flatMap(x => [-1,1].map(z =>
  round([x*w/2,h/2,z*d/2],[0.12,h,0.12],m)));
const asset = (category:AssetCategory, dimensions:Vec3, parts:AssetPart[], sockets:Record<string,Transform> = {}):AssetDefinition =>
  ({category,dimensions,parts,sockets:{base:{},...sockets}});
export const ASSETS = {
  settee:asset('furniture',[3.3,1.75,1.38],[
    ...feet(2.72,0.93,0.28,'wood'),round([0,.49,0],[3.2,.48,1.28],'frame'),
    round([0,1.13,-.49],[3.22,1.16,.32],'frame'),
    ...[-1,1].flatMap(s=>[
      round([s*.7,.83,.0],[1.34,.37,1],'cloth'), round([s*.68,1.34,-.24],[1.3,.71,.3],'cloth'),
      round([s*1.46,.99,.03],[.35,.58,1.16],'frame')]),
    round([.88,1.22,-.08],[.44,.46,.23],'accent',[0,0,-.18]),
  ],{seat:{position:[0,1.02,0]}}),
  desk:asset('workplace',[2.65,1.24,1.22],[
    ...feet(2.3,.94,1.07),round([0,1.15,0],[2.65,.18,1.22],'wood'),
    round([.78,.88,.03],[.77,.38,1.03],'wood'),round([.78,.89,.56],[.33,.046,.08],'metal'),
    box([0,.74,-.49],[2.25,.13,.07],'frame'),
  ],{top:{position:[0,1.24,0]}}),
  townhouse:asset('architecture',[4.4,7.2,2.65],[
    box([0,3.3,0],[4.4,6.6,2.65],'wall'),
    ...[.32,3.52,6.57,6.91].map(y=>box([0,y,0],[4.62,.16,2.78],'trim')),
    ...[1.88,4.42,5.69].flatMap(y=>[-1.46,0,1.46].filter(x=>y!==1.88||x!==0).flatMap(x=>[
      round([x,y,1.345],[1.08,1.13,.09],'frame'),box([x,y,1.401],[.83,.91,.032],'window'),
      box([x,y,1.43],[.045,.97,.05],'trim'),box([x,y-.56,1.44],[1.14,.11,.25],'trim')])),
    round([0,1.12,1.4],[1.17,2.21,.13],'frame'),round([0,1.08,1.48],[.91,1.95,.07],'wood'),
    box([0,6.97,0],[4.31,.44,2.58],'wall')
  ],{sign:{position:[0,2.79,1.44]}}),
  cottage:asset('architecture',[4.6,4.9,3.2],[
    box([0,1.47,0],[4.25,2.94,2.95],'wall'),box([0,.12,0],[4.4,.24,3.08],'stone'),
    part('gable',[0,3.64,0],[4.22,1.39,2.94],'wall'),
    ...[-1,1].map(s=>box([s*1.14,3.72,0],[2.85,.19,3.28],'roof',[0,0,-s*.59])),
    round([0,4.52,0],[.21,.20,3.33],'roof'),
    box([1.1,3.93,-.61],[.46,1.55,.52],'stone'),box([1.1,4.73,-.61],[.59,.17,.64],'trim'),
    ...[-1.9,-.88,.88,1.9].map(x=>box([x,1.55,1.5],[.15,2.74,.11],'wood')),
    box([0,2.82,1.5],[4.2,.15,.13],'wood'),
    ...[-1.37,1.37].flatMap(x=>[round([x,1.66,1.53],[.79,.89,.14],'wood'),box([x,1.66,1.62],[.62,.68,.05],'window')]),
    round([0,1.01,1.51],[1.16,2,.13],'wood'),round([.32,1,1.615],[.14,.1,.09],'metal')
  ]),
  arch:asset('historical',[3.26,4.87,1.22],[
    ...[-1,1].flatMap(s=>[
      box([s*1.22,.19,0],[.82,.38,1.22],'stone'),
      cylinder([s*1.22,1.81,0],[.58,3.1,.65],'stone'),
      box([s*1.22,3.36,0],[.87,.29,1.03],'trim'),
    ]),
    ...Array.from({length:11},(_,i)=>{
      const a=i*Math.PI/10;
      return round([Math.cos(a)*1.22,3.4+Math.sin(a)*1.22,0],[.46,.53,.95],i===5?'trim':'stone',[0,0,a-Math.PI/2]);
    })
  ]),
  road:asset('infrastructure',[6.3,.14,8],[
    box([0,.025,0],[5.1,.05,8],'asphalt'),
    ...[-1,1].flatMap(s=>Array.from({length:8},(_,i)=>box([s*2.82,.07,3.5-i],[.56,.14,.975],'stone'))),
    ...[-3,-1,1,3].map(z=>box([0,.055,z],[.085,.01,.88],'trim')),
  ]),
  streetLamp:asset('infrastructure',[1.54,4.5,.55],[
    cylinder([0,.14,0],[.54,.28,.54],'frame'),cylinder([0,2.19,0],[.16,4.1,.16],'frame'),
    cylinder([.51,4.23,0],[.13,1.02,.13],'frame',wheel),
    round([1.06,4.22,0],[.56,.17,.4],'frame'),round([1.06,4.103,0],[.46,.065,.31],'glow'),
  ]),
  cedar:asset('nature',[2.38,5.05,2.38],[
    cylinder([0,1.79,0],[.25,3.58,.26],'wood'),
    ...[0,1,2,3].map(i=>cone([i*.035,1.91+i*.72,0],[2.35-i*.38,2.14-i*.21,2.3-i*.38],i%2?'leaf':'foliage',[0,i*.47,.04])),
  ]),
  boulder:asset('nature',[1.8,1.1,1.5],[
    part('rock',[0,.41,0],[1.78,1.01,1.29],'stone',[.19,.37,-.16]),
    part('rock',[.55,.24,.15],[.71,.62,.73],'trim',[-.26,.5,-.35]),
  ]),
  rover:asset('transport',[1.83,1.72,3.2],[
    round([0,.53,0],[1.68,.43,3.16],'accent'),round([0,.8,-.23],[1.53,.21,2.91],'frame'),
    round([0,1.09,-.42],[1.35,.51,1.37],'window',[.03,0,0]),
    round([0,1.39,-.49],[1.4,.14,1.17],'accent'),
    ...[-1,1].flatMap(s=>[-1.07,1.05].flatMap(z=>[
      cylinder([s*.76,.368,z],[.73,.27,.73],'rubber',wheel),
      cylinder([s*.908,.368,z],[.38,.05,.38],'metal',wheel),
    ])),
    ...[-1,1].map(s=>round([s*.57,.6,1.59],[.31,.17,.061],'glow')),
    round([0,.34,1.58],[1.23,.15,.14],'trim')
  ],{cargo:{position:[0,.94,-1.19]}}),
  lantern:asset('handheld',[.47,.77,.45],[
    ring([0,.68,0],[.26,.26,.11],'metal'),cylinder([0,.16,0],[.3,.26,.3],'glow'),
    cylinder([0,.057,0],[.44,.11,.44],'frame'),cone([0,.46,0],[.46,.22,.46],'frame'),
    cylinder([0,.375,0],[.39,.055,.39],'metal'),
    ...[0,1,2,3].map(i=>cylinder([Math.cos(i*Math.PI/2)*.175,.22,Math.sin(i*Math.PI/2)*.175],[.027,.32,.027],'metal')),
  ],{grip:{position:[0,.75,0]}}),
  amphora:asset('historical',[.8,1.22,.76],[
    sphere([0,.47,0],[.75,.94,.73],'clay'),cylinder([0,.86,0],[.3,.34,.3],'clay'),
    cylinder([0,1.048,0],[.45,.075,.45],'trim'),cylinder([0,1.088,0],[.28,.014,.28],'frame'),
    ...[-1,1].map(s=>ring([s*.32,.78,0],[.31,.49,.15],'clay')),
    ring([0,.53,0],[.749,.74,.29],'trim',xy)
  ],{opening:{position:[0,1.1,0]}}),
  microscope:asset('science',[.88,1.47,1.16],[
    round([0,.09,0],[.88,.18,1.16],'frame'),round([0,.62,-.29],[.2,1,.24],'metal',[.19,0,0]),
    round([0,.58,.11],[.67,.091,.59],'frame'),box([0,.637,.14],[.31,.018,.19],'glass'),
    cylinder([0,1.04,.11],[.25,.51,.25],'trim',[-.43,0,0]),cylinder([0,1.32,.02],[.33,.108,.33],'frame',[-.43,0,0]),
    cylinder([0,.79,.229],[.125,.22,.125],'metal'),cylinder([0,.93,-.31],[.29,.36,.29],'accent',wheel),
  ],{sample:{position:[0,.648,.14]}}),
  patientBed:asset('medical',[1.63,2.11,3.55],[
    ...feet(1.12,2.82,.86),
    round([0,.77,0],[1.55,.28,3.53],'frame'),round([0,1.01,0],[1.49,.34,3.37],'trim'),
    round([0,1.23,-1.06],[1.13,.19,.73],'cloth'),round([0,1.18,.71],[1.45,.14,1.92],'accent'),
    ...[-1,1].flatMap(s=>[
      cylinder([s*.79,1.05,.35],[.08,1,.08],'metal'),round([s*.79,1.51,.35],[.085,.12,1.68],'frame'),
      ...[-1.37,1.37].map(z=>cylinder([s*.54,.139,z],[.277,.12,.277],'rubber',wheel)),
    ]),
    round([0,1.45,-1.73],[1.52,.72,.1],'frame'),
  ],{mattress:{position:[0,1.18,0]}}),
  terminal:asset('workplace',[1.24,.96,.61],[
    round([0,.05,0],[.78,.1,.58],'frame'),round([0,.28,-.15],[.16,.5,.17],'metal'),
    round([0,.65,-.11],[1.24,.7,.16],'frame'),round([0,.65,-.018],[1.1,.55,.04],'window'),
    ...[0,1,2].map(i=>box([-.26+i*.1,.548+i*.082,.01],[.38,.025,.014],'glow')),
  ],{screen:{position:[0,.65,.018]}}),
  pump:asset('industrial',[1.83,2.47,1.46],[
    round([0,.19,0],[1.81,.38,1.43],'frame'),round([0,1.04,0],[1.5,1.47,1.28],'metal'),
    round([0,.96,.66],[1.26,1.02,.15],'accent'),round([0,.97,.76],[.95,.65,.055],'frame'),
    ring([0,1.02,.803],[.49,.49,.26],'trim'),
    cylinder([.46,1.93,-.18],[.22,.93,.22],'metal'),cylinder([.46,2.32,.21],[.22,.8,.22],'metal',xy),
    round([-.43,1.82,0],[.32,.24,.51],'glow'),
  ],{pipe:{position:[.46,2.32,.61]}}),
  crate:asset('industrial',[1.32,.92,1.19],[
    round([0,.45,0],[1.29,.89,1.16],'wood'),
    ...[-1,1].flatMap(s=>[box([s*.525,.45,.59],[.14,.87,.075],'frame'),box([0,.45+s*.32,.59],[1.18,.12,.075],'frame')]),
    box([0,.47,.602],[.91,.13,.059],'frame',[0,0,.48]),
  ],{top:{position:[0,.9,0]}}),
  planter:asset('decor',[1.08,2.35,1.05],[
   cylinder([0,.3,0],[.63,.6,.63],'clay'),cylinder([0,.61,0],[.71,.15,.71],'trim'),
   cylinder([0,.69,0],[.59,.034,.59],'ground'),
   ...Array.from({length:7},(_,i)=>{
      const a=i*2.4,r=.15+(i%3)*.11,y=1.12+(i%4)*.2;
      return part('sphere',[Math.sin(a)*r,y,Math.cos(a)*r],[.32,.82,.26],i%2?'leaf':'foliage',[Math.cos(a)*.54,0,-Math.sin(a)*.54]);
   }),
  ]),
  folio:asset('handheld',[.62,.81,.16],[
    round([0,.395,0],[.61,.79,.15],'accent'),
    round([.01,.395,.005],[.555,.735,.126],'trim'),box([0,.395,.082],[.59,.77,.023],'accent'),
    box([-.265,.39,.093],[.042,.76,.018],'wood'),
    box([.04,.51,.099],[.27,.08,.014],'trim'),
  ],{grip:{position:[0,.73,.04]}}),
  mug:asset('furniture',[.57,.43,.39],[
    cylinder([0,.182,0],[.36,.36,.36],'clay'),
    ring([0,.365,0],[.36,.36,.14],'trim',xy),
    cylinder([0,.365,0],[.29,.012,.29],'wood'),
    ring([.203,.205,0],[.23,.249,.18],'clay'),
  ],{grip:{position:[.239,.205,0]}}),
} satisfies Record<string,AssetDefinition>;

export type AssetId = keyof typeof ASSETS;
export const MATERIAL_SLOTS = {
  wall:'concrete', trim:'stone', frame:'plastic', accent:'fabric', cloth:'fabric', metal:'metal',
  wood:'wood', stone:'stone', window:'metal', glass:'glass', ground:'ground', asphalt:'concrete', concrete:'concrete',
  glow:'emissive', foliage:'foliage', leaf:'foliage', roof:'wood', rubber:'plastic', clay:'stone',
} satisfies Record<string,SurfaceKind>;
export function assetMatrix(definition:AssetDefinition, transform:Transform = {}, anchor='base') {
  const socket = Object.hasOwn(definition.sockets,anchor) ? definition.sockets[anchor] : undefined;
  if (!socket) throw new Error('Unknown asset socket: '+anchor);
  return transformMatrix(transform).multiply(transformMatrix(socket).invert());
}
