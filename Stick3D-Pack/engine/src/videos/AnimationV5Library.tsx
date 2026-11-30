import React from 'react';
import {Vector3} from 'three';
import {AbsoluteFill,useCurrentFrame,useVideoConfig} from 'remotion';
import {WorldScene} from '../v5/scene';
import {evaluateMotion} from '../v5/motions';
import {createStairPlan,evaluateStairs} from '../v5/stairs';
import {evaluateInteraction} from '../v5/interactions';
import {evaluateActing,GESTURES} from '../v5/acting';
import type {GestureId} from '../v5/acting';
import {mixLayers} from '../v5/motionCore';
import type {Vec3} from '../v5/rig';
import {motionRig as rig,motionOtherRig as otherRig,MotionBlock as Block,MotionActor as Actor,MotionStage as Stage} from './AnimationV5Showcase';
const up=createStairPlan(rig,{direction:'up',count:4,duration:4}),down=createStairPlan(rig,{direction:'down',count:4,duration:4});
const names=['Bear crawl · four support contacts','Ladder · alternating reaches','Upstairs · tread clearance','Downstairs · controlled lowering','Carry · read a book','Push · pull','Desk · equipment'];
const gestures=Object.keys(GESTURES) as GestureId[];
export const LIBRARY_SECONDS=names.length*4+Math.ceil(gestures.length/2)*3;
export const AnimationV5Library:React.FC=()=>{
  const frame=useCurrentFrame(),{fps,width}=useVideoConfig(),time=frame/fps;
  const shot=Math.floor(time/4),local=(time-shot*4)*fps;
  let a=evaluateMotion(rig,'idle',local,fps),b:ReturnType<typeof evaluateMotion>|undefined,props:React.ReactNode=null;
  let label=names[shot],expression:ReturnType<typeof evaluateActing>['expression']|undefined,expressionB:typeof expression;
  const L=rig.proportions.upperLeg+rig.proportions.lowerLeg;
  if(shot<2){
    a=evaluateMotion(rig,shot===0?'crawl':'climb',local,fps);
    if(shot===1)props=<>
      {[-1,1].map(s=><Block key={s} position={[s*.7,2.1,L*.5]} size={[.08,4.2,.09]} color='#e1bd79'/>)}
      {Array.from({length:16},(_,i)=><Block key={i} position={[0,(.12+i*.22)*L-.04,L*.5]} size={[1.4,.08,.09]} color='#e1bd79'/>)}
    </>;
  }else if(shot<4){
    const plan=shot===2?up:down;a=evaluateStairs(rig,plan,local,fps);
    props=<>{Array.from({length:5},(_,i)=>{const h=plan.ground(0,i*plan.tread);return <Block key={i} position={[0,h/2-.015,i*plan.tread]} size={[2,h+.03,plan.tread]} color={i%2?'#527b80':'#6c9999'}/>;})}</>;
  }else if(shot<7){
    const id=shot===4?'book':shot===5?'push':'equipment';
    const s=evaluateInteraction(rig,id,local,fps);a=s;
    const standHeight=new Vector3().setFromMatrixPosition(s.object).y;
    props=<group matrix={s.object} matrixAutoUpdate={false}>
      {id==='book'?<Block position={[0,0,0]} size={[.58,.5,.12]} color='#e6c889'/>:
        <><Block position={[0,-.11,.17]} size={[.79,.22,.4]} color='#467480'/>
          <Block position={[0,-standHeight/2-.08,.17]} size={[.12,standHeight-.16,.17]} color='#344f61'/>
          <Block position={[0,-standHeight+.06,.17]} size={[.9,.12,.6]} color='#344f61'/></>}
    </group>;
    if(shot===4){
      b=evaluateInteraction(otherRig,'carry',local,fps);a.transform={position:[-.85,0,0]};b.transform={position:[.95,0,0]};
      // Move complete actor+prop assemblies together; contact metadata is tested in local recipe space.
      props=<><group position={[-.85,0,0]}><group matrix={s.object} matrixAutoUpdate={false}><Block position={[0,0,0]} size={[.58,.5,.12]} color='#e6c889'/></group></group>
        <Block position={[.95,1.54,.623]} size={[.70,.35,.4]} color='#d7ae72'/></>;
      expression={mood:'focused',blink:0,look:[0,-.5],mouthOpen:0};
    }
  }else {
    const index=Math.min(Math.ceil(gestures.length/2)-1,Math.floor((time-28)/3)),t=(time-28-index*3);
    const one=gestures[index*2],two=gestures[index*2+1]??'listening';
    const aa=evaluateActing(one,t*fps,fps,{duration:3}),bb=evaluateActing(two,t*fps,fps,{duration:3,blinkOffset:1});
    const spacing=one==='celebrating'?1.2:.85;
    a=evaluateMotion(rig,'idle',t*fps,fps);a.pose=mixLayers(rig,a.pose,aa.layers);a.transform={position:[-spacing,0,0]};
    b=evaluateMotion(otherRig,'idle',t*fps,fps);b.pose=mixLayers(otherRig,b.pose,bb.layers);b.transform={position:[spacing+.1,0,-.1]};
    expression=aa.expression;expressionB=bb.expression;label=`${one} / ${two}`;
  }
  const base=a.transform.position??[0,0,0],target:Vec3=shot===0?[0,.95,.9+time*.13]:shot<4?[0,1.7+(shot===1?base[1]:0),shot<2?0:base[2]]:[0,1.7,.2];
  const wideGesture=time>=28&&gestures[Math.floor((time-28)/3)*2]==='celebrating';
  const camera:Vec3=shot===0?[8,3,6+time*.13]:shot<4?[7,3.5,7.5+target[2]]:[1.4,2.8,wideGesture?13:10.5];
  const overlay=<AbsoluteFill style={{pointerEvents:'none',padding:width*.07,color:'#fff3d8',fontFamily:'Inter,Arial',justifyContent:'space-between',background:'linear-gradient(180deg,#142b3b99,transparent 23%,transparent 78%,#142b3baa)'}}>
    <div><div style={{fontSize:width*.025,letterSpacing:3}}>STICK3D V5 / MOTION LIBRARY</div><div style={{fontSize:width*.048,fontWeight:900,marginTop:18}}>{label}</div></div>
    <div style={{fontSize:width*.027}}>Authored support geometry · frame-based evaluation</div>
  </AbsoluteFill>;
  return <WorldScene camera={{position:camera,target,fov:43}} background="#bed6d1" overlay={overlay}><Stage/>{props}<Actor state={a} expression={expression}/>{b&&<Actor state={b} secondary expression={expressionB}/>}</WorldScene>;
};
