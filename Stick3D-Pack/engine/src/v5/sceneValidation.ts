import {Box3,Vector3} from 'three';
import {ASSETS,assetMatrix} from './assetCatalog';
import {ENVIRONMENTS} from './environments';
import {evaluateRig,localToWorld,socketMatrix,transformMatrix} from './rig';
import type {Vec3,Transform} from './rig';
import {inspectMotion} from './motionDiagnostics';
import {inspectShot,projectPoint} from './camera';
import type {CameraBox} from './camera';
import type {DirectedProduction} from './director';
import type {StoryScene} from './sceneSpec';
import {transitionAt} from './cinematicTimeline';

export type QualityIssue={severity:'error'|'warning';code:string;path:string;message:string;firstFrame:number;lastFrame:number;count:number;maximum?:number};
const point=(p:Vec3)=>new Vector3(...p);
const corners=(min:Vec3,max:Vec3):Vec3[]=>[0,1].flatMap(x=>[0,1].flatMap(y=>[0,1].map(z=>[x?max[0]:min[0],y?max[1]:min[1],z?max[2]:min[2]] as Vec3)));
export function assetBounds(asset:keyof typeof ASSETS,transform:Transform={},anchor='base'){
  const matrix=assetMatrix(ASSETS[asset],transform,anchor),bounds=new Box3();
  for(const p of ASSETS[asset].parts){
    const local=transformMatrix({position:p.position,rotation:p.rotation});
    const half=p.size.map(v=>v/2) as Vec3;
    for(const c of corners(half.map(v=>-v) as Vec3,half))
      bounds.expandByPoint(point(localToWorld(matrix,localToWorld(local,c))));
  }
  return bounds;
}
/** Conservative set proxies, separate from authored precise collision volumes. */
function environmentBoxes(scene:StoryScene) {
  if(scene.customWorld)return []; // Production-authored obstacle proxies remain authoritative.
  const set=ENVIRONMENTS[scene.environment];
  return set.assets.filter(a=>a.id!=='arch'&&a.id!=='road').map((a,i)=>({
    id:'environment.asset.'+i,box:assetBounds(a.id,a),
  }));
}
export function preflightProduction(compiled:DirectedProduction) {
  const {spec}=compiled,issues=new Map<string,QualityIssue>(),frames=Math.round(spec.duration*spec.fps);
  const add=(severity:QualityIssue['severity'],code:string,path:string,frame:number,message:string,value?:number)=>{
    const key=severity+':'+code+':'+path,old=issues.get(key);
    if(old){old.lastFrame=frame;old.count++;if(value!==undefined)old.maximum=Math.max(old.maximum??0,value);}
    else issues.set(key,{severity,code,path,firstFrame:frame,lastFrame:frame,count:1,message,...(value===undefined?{}:{maximum:value})});
  };
  const scenery=new Map(spec.scenes.map(s=>[s.id,environmentBoxes(s)]));
  const localBounds=new Map(spec.objects.map(o=>[o.id,assetBounds(o.asset,{},o.anchor)]));
  let previous:ReturnType<DirectedProduction['evaluate']>|undefined;
  for(let frame=0;frame<frames;frame++){
    let state:ReturnType<DirectedProduction['evaluate']>;
    try{state=compiled.evaluate(frame);}catch(error){
      const time=frame/spec.fps,shot=compiled.allShots.find(s=>time>=s.shot.start&&time<s.shot.end)?.shot;
      add('error','evaluation','shots.'+(shot?.id??'unknown'),frame,error instanceof Error?error.message:String(error));
      previous=undefined;continue;
    }
    const {scene,shot,time}=state;
    const protectedPoints=shot.protect.map(r=>compiled.targetAt(r,time));
    const obstacles:CameraBox[]=scene.obstacles.filter(b=>b.camera);
    const safe=spec.captions?{left:.06,right:.85,top:.06,bottom:.66}:{left:.04,right:.96,top:.04,bottom:.96};
    for(const i of inspectShot(state.camera,protectedPoints,9/16,obstacles,safe))
      add('error',i.code,'shots.'+shot.id+'.protect.'+i.index,frame,'Protected action is '+i.code);
    const subject=projectPoint(state.camera,compiled.targetAt(shot.subject,time),9/16);
    if(subject.depth<=0)add('error','camera','shots.'+shot.id,frame,'Subject is behind camera');
    const actors=Object.entries(state.actors);
    for(const [id,a] of actors){
      const prior=previous?.actors[id];
      for(const i of inspectMotion(a.rig,a.sample,{previous:prior?.sample,dt:1/spec.fps,
        ground:()=>compiled.spec.actors.find(x=>x.id===id)!.position[1],maxRootSpeed:spec.continuity.maxRootSpeed}))
        add('error',i.code,'actors.'+id+(i.joint?'.'+i.joint:''),frame,'Motion diagnostic '+i.code,i.value);
      for(const c of a.contacts)if(c.weight>.995&&c.error>.025*a.rig.proportions.height/3.6)
        add('error','unreachable','actors.'+id+'.hand'+c.side,frame,'Hand target cannot be reached without stretching',c.error);
      const e=evaluateRig(a.rig,a.sample.pose,a.sample.transform),root=e.positions.root;
      const torso=point(e.positions.spine),radius=.22*a.rig.proportions.height/3.6;
      for(const b of scene.obstacles){
        const box=new Box3(point(b.min),point(b.max));
        if(box.distanceToPoint(torso)<radius||box.distanceToPoint(point([root[0],root[1]+.6,root[2]]))<.16)
          add('error','collision','actors.'+id+'.obstacles.'+b.id,frame,'Actor enters an authored solid proxy');
      }
      for(const b of scenery.get(scene.id)!)if(b.box.distanceToPoint(torso)<radius)
        add('warning','set-proxy-overlap','actors.'+id+'.'+b.id,frame,'Conservative set envelope overlaps torso; inspect actual geometry');
      for(const [otherId,b] of actors)if(id<otherId){
        const q=b.sample.transform.position??[0,0,0],p=a.sample.transform.position??[0,0,0];
        if(Math.hypot(p[0]-q[0],p[2]-q[2])<.52*Math.min(a.rig.proportions.height,b.rig.proportions.height)/3.6)
          add('error','collision','actors.'+id+'.'+otherId,frame,'Actor body envelopes overlap');
      }
    }
    for(const [id,o] of Object.entries(state.objects)){
      const def=o.definition,old=previous?.objects[id];
      if(o.owner&&!scene.actors.includes(o.owner.actor))add('error','ownership','objects.'+id,frame,'Owner is absent from scene');
      if(o.owner&&o.owner.socket.startsWith('hand')){
        const a=compiled.actorAt(o.owner.actor,time),e=evaluateRig(a.rig,a.sample.pose,a.sample.transform);
        const hand=new Vector3().setFromMatrixPosition(socketMatrix(a.rig,e,o.owner.socket));
        const error=hand.distanceTo(point(o.position));
        if(error>.22*a.rig.proportions.height/3.6)add('error','attachment-contact','objects.'+id,frame,'Owned prop anchor is too far from its hand socket',error);
      }
      if(old){
        const speed=point(o.position).distanceTo(point(old.position))*spec.fps;
        if(speed>spec.continuity.maxPropSpeed)add('error','prop-displacement','objects.'+id,frame,'Prop displacement exceeds speed limit',speed);
      }
      const box=localBounds.get(id)!.clone().applyMatrix4(o.matrix);
      if(!o.owner){
        let support=def.supportY??0;
        if(def.supportObject){
          const parent=state.objects[def.supportObject];
          if(!parent){add('error','support','objects.'+id,frame,'Supporting object is absent');continue;}
          const parentBox=localBounds.get(def.supportObject)!.clone().applyMatrix4(parent.matrix);
          support=parentBox.max.y;
          if(box.max.x<parentBox.min.x||box.min.x>parentBox.max.x||box.max.z<parentBox.min.z||box.min.z>parentBox.max.z)
            add('error','unsupported','objects.'+id,frame,'Prop misses its supporting surface');
        }
        if(Math.abs(box.min.y-support)>.07)
          add('error',box.min.y>support?'unsupported':'prop-penetration','objects.'+id,frame,'Free prop bottom must meet declared support',Math.abs(box.min.y-support));
      }
      if(def.solid)for(const [actor,a] of actors){
        if(o.owner?.actor===actor)continue;
        const p=evaluateRig(a.rig,a.sample.pose,a.sample.transform).positions.spine;
        if(box.distanceToPoint(point(p))<.20)add('error','collision','objects.'+id+'.'+actor,frame,'Actor torso enters solid prop envelope');
      }
    }
    if(previous&&previous.shot!==shot){
      if(spec.continuity.axis&&!shot.axisBreakReason){
        const [a,b]=spec.continuity.axis,side=(p:Vec3)=>(b[0]-a[0])*(p[2]-a[2])-(b[2]-a[2])*(p[0]-a[0]);
        if(side(previous.camera.position)*side(state.camera.position)<-.01)
          add('error','screen-direction','shots.'+shot.id,frame,'Camera crosses story axis without a motivated crossing');
      }
      if(shot.transition.kind==='match'){
        const before=projectPoint(previous.camera,compiled.targetAt(previous.shot.subject,previous.time),9/16);
        if(Math.hypot(before.x-subject.x,before.y-subject.y)>.12)
          add('error','match-cut','shots.'+shot.id,frame,'Match-cut focal points differ by more than 12% of frame');
      }
    }
    // During a dissolve/slide the outgoing camera also needs a clear view of the continuing world.
    const index=compiled.allShots.findIndex(v=>v.shot===shot);
    if(index>0&&transitionAt({...shot.transition,start:shot.start},frame,spec.fps).incoming<1){
      const out=compiled.allShots[index-1];
      for(const i of inspectShot(compiled.shotAt(out.scene,out.shot,time),out.shot.protect.map(r=>compiled.targetAt(r,time)),9/16,out.scene.obstacles.filter(b=>b.camera),safe))
        add('error','transition-'+i.code,'shots.'+shot.id,frame,'Outgoing view fails during transition overlap');
    }
    previous=state;
  }
  const list=[...issues.values()];
  return {ok:!list.some(i=>i.severity==='error'),production:spec.id,frames,fps:spec.fps,
    issues:list,coverage:{motion:'every output frame',framing:'authored protected points',collision:'actor envelopes, solid props and authored AABBs; set asset envelopes warn',
      semantics:'requires visual review',audio:'not inspected'},defaults:compiled.allShots.filter(s=>!s.shot.camera).map(s=>s.shot.id),cameraAdjustments:compiled.cameraAdjustments};
}

