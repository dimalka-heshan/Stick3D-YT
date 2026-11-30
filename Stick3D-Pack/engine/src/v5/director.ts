import {Matrix4,Vector3} from 'three';
import {parseProduction} from './sceneSpec';
import type {Production,StoryScene,StoryShot,TargetRef} from './sceneSpec';
import {CHARACTERS} from './characterPresets';
import {createRig,evaluateRig,localToWorld,socketMatrix,transformMatrix} from './rig';
import type {Rig,Vec3} from './rig';
import {createLocomotion,evaluateLocomotion,pathAt} from './locomotion';
import {evaluateMotion,plantFeet} from './motions';
import {evaluateActing} from './acting';
import {curve,ease,mixLayers,mixVector} from './motionCore';
import type {MotionSample} from './motionCore';
import {createAttachmentTrack,evaluateAttachment,reachHand} from './interactions';
import type {HandContact} from './interactions';
import {evaluateShot,inspectShot,SHOT_SIZES} from './camera';
import type {Shot} from './camera';
import {blendLightRigs,LIGHT_RIGS} from './cinematicLight';
import {circuitState} from './concepts';

export type DirectedActor={rig:Rig;sample:MotionSample;expression:ReturnType<typeof evaluateActing>['expression'];contacts:HandContact[]};
export const vectorTrack=(keys:readonly {time:number;value:Vec3}[],t:number):Vec3=>
  [0,1,2].map(axis=>curve(keys.map(k=>({time:k.time,value:k.value[axis]})),t)) as Vec3;
const intents:Record<StoryShot['intent'],Pick<Shot,'size'|'keys'>>={
  establish:{size:'wide',keys:[{time:0,distance:12,pitch:.12,fov:42}]},
  action:{size:'wide',keys:[{time:0,distance:10,pitch:.05}]},
  detail:{size:'close',keys:[{time:0,distance:5.4,fov:36}]},
  reaction:{size:'close',keys:[{time:0,distance:5.6,fov:36}]},
  suspense:{size:'medium',keys:[{time:0,distance:9.5,pitch:.06}]},
  reveal:{size:'wide',keys:[{time:0,distance:11.5,pitch:.12,fov:42}]},
};

/** Compile only serializable, validated data. All evaluations use absolute production seconds. */
export function compileProduction(input:unknown) {
  const result=parseProduction(input);
  if(!result.ok)throw new Error(result.issues.map(i=>i.path+': '+i.message).join('\n'));
  const spec:Production=result.spec;
  const actorSpecs=new Map(spec.actors.map(a=>[a.id,a]));
  const rigs=Object.fromEntries(spec.actors.map(a=>[a.id,createRig({...CHARACTERS[a.profile].proportions,
    height:CHARACTERS[a.profile].proportions.height*a.scale})])) as Record<string,Rig>;
  const plans=Object.fromEntries(spec.actors.map(a=>{
    let origin=a.position,yaw=a.yaw;
    return [a.id,a.travel.map(window=>{
      const plan=createLocomotion(rigs[a.id],{gait:window.gait,duration:window.end-window.start,speed:window.speed,
        turn:window.turn,origin,yaw});
      const end=pathAt(plan,plan.distance);origin=end.position;yaw=end.yaw;
      return {window,plan};
    })];
  }));
  function computeActor(id:string,time:number):DirectedActor {
    if(!Number.isFinite(time))throw new Error('Actor time must be finite');
    const a=actorSpecs.get(id);if(!a)throw new Error('Unknown actor '+id);
    const rig=rigs[id],travel=plans[id];
    let sample:MotionSample;
    if(travel.length){
      const clip=[...travel].reverse().find(v=>time>=v.window.start)??travel[0];
      sample=evaluateLocomotion(rig,clip.plan,Math.max(0,time-clip.window.start),1);
    }else{
      sample=evaluateMotion(rig,'idle',time,1);
      sample.transform={position:a.position,rotation:[0,a.yaw,0]};
      const base=transformMatrix(sample.transform);
      for(const side of ['L','R'] as const)sample.contacts[side]={...sample.contacts[side],
        position:localToWorld(base,sample.contacts[side].position),yaw:a.yaw};
    }
    const gesture=a.gestures.find(g=>time>=g.start&&time<g.end);
    const acting=evaluateActing(gesture?.id??'idle',time,1,gesture?{
      start:gesture.start,duration:gesture.end-gesture.start,intensity:gesture.intensity,look:gesture.look,
    }:{duration:spec.duration+1});
    // Gesture envelope also controls facial mood; avoid emotional pops at window boundaries.
    if(gesture){
      const envelope=ease((time-gesture.start)/.45)*(1-ease((time-gesture.end+.65)/.65));
      if(envelope<.25)acting.expression.mood='neutral';
    }
    sample.pose=mixLayers(rig,sample.pose,acting.layers);
    sample.pose=plantFeet(rig,sample.pose,sample.contacts,sample.transform);
    const contacts:HandContact[]=[];
    for(const r of a.reaches){
      if(time<r.start||time>r.end)continue;
      const u=ease((time-r.start)/r.ramp)*ease((r.end-time)/r.ramp);
      const concept=r.concept?spec.scenes.flatMap(s=>s.concepts).find(c=>c.id===r.concept):undefined;
      const desired=concept?localToWorld(transformMatrix({position:concept.position,scale:concept.scale}),circuitState(concept.switch,time).handle):vectorTrack(r.keys!,time);
      const target=concept||r.space==='world'?desired:localToWorld(transformMatrix(sample.transform),desired);
      // Blend into the solved pose so a nearly straight resting arm does not cross an IK pole singularity.
      const reached=reachHand(rig,sample.pose,sample.transform,r.side,target,u);
      // This contact is positional. A neutral local wrist avoids Euler branch flips from
      // forcing an unreachable world orientation; hanging props explicitly opt into upright mode.
      reached.pose.rotations![`wrist${r.side}`]=[0,0,0];
      sample.pose=reached.pose;contacts.push({...reached,weight:u});
    }
    return {rig,sample,expression:acting.expression,contacts};
  }
  // One sample per actor, not an accumulating timeline cache. Public samples are copied
  // so a caller cannot corrupt subsequent seeks by editing a previously returned pose.
  const actorCache=new Map<string,{time:number;value:DirectedActor}>();
  function cachedActor(id:string,time:number){
    const entry=actorCache.get(id);
    if(entry?.time===time)return entry.value;
    const value=computeActor(id,time);actorCache.set(id,{time,value});return value;
  }
  function actorAt(id:string,time:number):DirectedActor {
    const {rig,...state}=cachedActor(id,time);return {rig,...structuredClone(state)};
  }
  const actors=Object.fromEntries(spec.actors.map(a=>[a.id,{rig:rigs[a.id],sample:(t:number)=>actorAt(a.id,t).sample}]));
  const tracks=Object.fromEntries(spec.objects.map(o=>{
    let initial=transformMatrix({position:o.position,rotation:o.rotation,scale:o.scale});
    if(o.heldBy){
      const a=actorAt(o.heldBy.actor,0);
      initial=socketMatrix(a.rig,evaluateRig(a.rig,a.sample.pose,a.sample.transform),o.heldBy.socket).multiply(initial);
    }
    const events=[...(o.heldBy?[{time:0,owner:o.heldBy}]:[]),...o.ownership];
    return [o.id,createAttachmentTrack(initial,events,actors)];
  }));
  function objectAt(id:string,time:number){
    const definition=spec.objects.find(o=>o.id===id);if(!definition)throw new Error('Unknown object '+id);
    let matrix=evaluateAttachment(tracks[id],time);
    if(definition.orientation==='upright')matrix=transformMatrix({position:new Vector3().setFromMatrixPosition(matrix).toArray(),rotation:definition.rotation,scale:definition.scale});
    const latest=[...definition.ownership].reverse().find(e=>e.time<=time);
    const owner=latest?latest.owner:definition.heldBy;
    return {definition,matrix,position:new Vector3().setFromMatrixPosition(matrix).toArray(),owner};
  }
  function targetAt(ref:TargetRef,time:number):Vec3 {
    if('position'in ref)return [...ref.position];
    if('object'in ref)return localToWorld(objectAt(ref.object,time).matrix,ref.offset??[0,0,0]);
    const a=cachedActor(ref.actor,time),e=evaluateRig(a.rig,a.sample.pose,a.sample.transform);
    if(ref.point==='handL'||ref.point==='handR')return new Vector3().setFromMatrixPosition(socketMatrix(a.rig,e,ref.point)).toArray();
    if(ref.point==='body')return e.positions.spine;
    if(ref.point==='head')return [e.positions.head[0],e.positions.head[1]+a.rig.proportions.headRadius,e.positions.head[2]];
    return e.positions.root;
  }
  const allShots=spec.scenes.flatMap(scene=>scene.shots.map(shot=>({scene,shot})));
  function lightingAt(scene:StoryScene,time:number){
    const base=scene.lightingTo?blendLightRigs(LIGHT_RIGS[scene.lighting],LIGHT_RIGS[scene.lightingTo],ease((time-scene.start)/(scene.end-scene.start))):LIGHT_RIGS[scene.lighting];
    const a=scene.lightAdjustment;
    return {...base,ambient:a?.ambient??base.ambient,key:{...base.key,offset:a?.keyOffset??base.key.offset},fill:{...base.fill,intensity:a?.fillIntensity??base.fill.intensity}};
  }
  const plannedCameras=new Map<StoryShot,Shot>();
  const cameraAdjustments:{shot:string;distanceFactor:number;headingOffset:number}[]=[];
  function buildShot(scene:StoryScene,shot:StoryShot):Shot{
    const config=shot.camera??{},base=intents[shot.intent];
    const camera:Shot={...base,...config,eye:config.eye?t=>targetAt(config.eye!,t+shot.start):undefined,
      size:config.size??base.size,anchor:config.anchor??[.48,.44],
      subject:t=>targetAt(shot.subject,t+shot.start),focus:shot.focus?t=>targetAt(shot.focus!,t+shot.start):undefined,
      obstacles:scene.obstacles.filter(b=>b.camera),alternateYaws:[]};
    return camera;
  }
  function shotAt(scene:StoryScene,shot:StoryShot,time:number,aspect=9/16){
    const camera=plannedCameras.get(shot)??buildShot(scene,shot);
    // Lens/path keys hold at the end of the take. Subject, eye and focus continue in
    // production time while this outgoing world remains visible through an overlap.
    return evaluateShot({...camera,subject:()=>targetAt(shot.subject,time),
      eye:shot.camera?.eye?()=>targetAt(shot.camera!.eye!,time):undefined,
      focus:shot.focus?()=>targetAt(shot.focus!,time):undefined},
      Math.max(0,Math.min(shot.end-shot.start,time-shot.start)),1,aspect);
  }
  for(const {scene,shot} of allShots){
    if(shot.camera&&!shot.camera.autoFrame)continue;
    const base=buildShot(scene,shot),safe=spec.captions?{left:.06,right:.85,top:.06,bottom:.66}:{left:.04,right:.96,top:.04,bottom:.96};
    let found=false;
    for(const factor of [1,1.25,1.6,2,2.6]){
      for(const heading of [0,-.35,.35]){
        const candidate:Shot={...base,heading:(base.heading??0)+heading,
          keys:(base.keys??[{time:0,distance:SHOT_SIZES[base.size][0]}]).map(k=>({...k,distance:(k.distance??SHOT_SIZES[base.size][0])*factor}))};
        let clear=true;
        for(let f=Math.round(shot.start*spec.fps);f<shot.end*spec.fps&&clear;f++){
          const t=f/spec.fps;
          try{
            const view=evaluateShot(candidate,t-shot.start,1,9/16);
            clear=inspectShot(view,shot.protect.map(r=>targetAt(r,t)),9/16,base.obstacles,safe).length===0;
          }catch{clear=false;} // Leave invalid geometry for frame-indexed preflight reporting.
        }
        if(clear){plannedCameras.set(shot,candidate);found=true;
          if(factor!==1||heading!==0)cameraAdjustments.push({shot:shot.id,distanceFactor:factor,headingOffset:heading});break;}
      }
      if(found)break;
    }
    // Failed planning is left unchanged so preflight reports the uncorrectable defect.
  }
  function evaluate(frame:number,fps:number=spec.fps,aspect=9/16){
    if(!Number.isFinite(frame)||!Number.isFinite(fps)||fps<=0)throw new Error('Invalid production frame/fps');
    const time=Math.max(0,Math.min(spec.duration-1e-8,frame/fps));
    const scene=spec.scenes.find(s=>time>=s.start&&time<s.end)!;
    const shot=scene.shots.find(s=>time>=s.start&&time<s.end)!;
    const lighting=lightingAt(scene,time);
    return {time,scene,shot,lighting,camera:shotAt(scene,shot,time,aspect),
      actors:Object.fromEntries(scene.actors.map(id=>[id,actorAt(id,time)])),
      objects:Object.fromEntries(scene.objects.map(id=>[id,objectAt(id,time)]))};
  }
  return {spec,rigs,actorAt,objectAt,targetAt,shotAt,lightingAt,allShots,cameraAdjustments,evaluate};
}
export type DirectedProduction=ReturnType<typeof compileProduction>;

