import React from 'react';
import {useCurrentFrame} from 'remotion';
import {WorldScene} from '../v5/scene';
import {Character} from '../v5/Character';
import {createRig} from '../v5/rig';
import {Person} from '../style/kit';
const rig=createRig();
/** Matched stage/camera/height/palette; legacy character retains its own billboard shading. */
export function ComparisonV5(){
 const frame=useCurrentFrame(),side=frame>=30;
 return <WorldScene camera={{position:[side?8.9:0,2.7,side?0:8.9],target:[0,1.85,0],fov:36}}
  overlay={<div style={{position:'absolute',top:90,left:65,color:'white',font:'900 44px Inter'}}>V5 ARTICULATED CHARACTER</div>}>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.02,0]}><planeGeometry args={[100,100]}/><meshToonMaterial color="#243c50"/></mesh>
  <Character rig={rig} palette={{skin:'#fbe3c8',body:'#3f7bff'}}/>
 </WorldScene>;
}
export function ComparisonV4(){
 const frame=useCurrentFrame(),side=frame>=30;
 return <WorldScene camera={{position:[side?8.9:0,2.7,side?0:8.9],target:[0,1.85,0],fov:36}}
  overlay={<div style={{position:'absolute',top:90,left:65,color:'white',font:'900 44px Inter'}}>V4 BILLBOARD CHARACTER</div>}>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.02,0]}><planeGeometry args={[100,100]}/><meshToonMaterial color="#243c50"/></mesh>
  <Person p={[0,0,0]} h={3.6} look={{skin:'#fbe3c8',body:'#3f7bff',outfit:'shirt',hair:'short',hairColor:'#1b1b2a',shoe:'#1b1b2a'}} pose={{}} f={0}/>
 </WorldScene>;
}

