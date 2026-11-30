import {PRODUCTIONS} from './productions';
import type {ProductionInput} from './sceneSpec';
/** Explicit diagnostic fixture: synthetic sync pulses, not a narrated production. */
export function releaseProduction(id:string):ProductionInput{
 const quality=id==='ReleaseV5Preview'?'preview':id==='ReleaseV5Cinematic'?'cinematic':'standard';
 const source=structuredClone(PRODUCTIONS.ScienceV5) as ProductionInput;
 return {...source,id,title:'V5 integration and synthetic sync check',duration:4,quality,captions:true,
  media:{audio:'v5-release-sync.wav',words:[{text:'SYNC ONE',start:1,end:1.35},{text:'SYNC THREE',start:3,end:3.35}]},
  actors:source.actors.map(a=>({...a,travel:[],reaches:[],gestures:[]})),
  scenes:[{...source.scenes[0],end:4,effects:[{kind:'motes',start:0,duration:4,count:48,strength:.3}],
   concepts:source.scenes[0].concepts?.map(c=>({...c,switch:[{time:0,value:0},{time:2,value:1},{time:4,value:1}]})),
   shots:[{...source.scenes[0].shots[0],id:'release-view',start:0,end:4,
    camera:{size:'wide',anchor:[.48,.30],autoFrame:true,keys:[{time:0,distance:16,pitch:.08},{time:4,distance:15.5,pitch:.08}]}}]}]};
}
