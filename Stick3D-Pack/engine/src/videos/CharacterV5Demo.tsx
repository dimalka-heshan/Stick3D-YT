import React from 'react';
import {useCurrentFrame,useVideoConfig} from 'remotion';
import {Character,ToonOrb} from '../v5/Character';
import {WorldScene,SceneLayer} from '../v5/scene';
import {createRig} from '../v5/rig';
import type {Vec3} from '../v5/rig';
import {evaluateCharacterDemo} from '../v5/animation';

const rig=createRig();
const Block:React.FC<{p:Vec3;s:Vec3;color:string}> = ({p,s,color})=><mesh position={p}><boxGeometry args={s}/><meshToonMaterial color={color}/></mesh>;
const Lantern=()=> <group>
 <mesh><torusGeometry args={[0.11,0.025,8,24]}/><meshToonMaterial color='#132539'/></mesh>
 <group position={[0,-0.31,0]}>
  <Block p={[0,0,0]} s={[0.24,0.3,0.2]} color='#ffe2a0'/>
  <Block p={[0,0.18,0]} s={[0.31,0.07,0.27]} color='#243b50'/>
  <Block p={[0,-0.18,0]} s={[0.31,0.07,0.27]} color='#243b50'/>
  {[-1,1].map(x=>[-1,1].map(z=><Block key={`${x},${z}`} p={[x*0.13,0,z*0.11]} s={[0.025,0.34,0.025]} color='#243b50'/>))}
 </group>
</group>;
const Stage=()=> <>
 <mesh rotation={[-Math.PI/2,0,0]} position={[0,-0.045,0]}><planeGeometry args={[200,200]}/><meshToonMaterial color='#243c50'/></mesh>
 <mesh position={[0,-0.05,0]}><cylinderGeometry args={[2.25,2.3,0.1,80]}/><meshToonMaterial color='#466675'/></mesh>
 <mesh rotation={[-Math.PI/2,0,0]} position={[0,0.008,0]}><ringGeometry args={[2.12,2.14,80]}/><meshBasicMaterial color='#7ae1cc'/></mesh>
 {Array.from({length:12},(_,i)=>{const a=i/12*Math.PI*2;return <mesh key={i} position={[Math.cos(a)*2.03,0.011,Math.sin(a)*2.03]} rotation={[-Math.PI/2,0,-a]}><planeGeometry args={[0.14,0.025]}/><meshBasicMaterial color='#c1c7bc'/></mesh>;})}
 {Array.from({length:9},(_,i)=><group key={i} position={[-6+i*1.5,0,-4]}>
  <Block p={[0,2.5,0]} s={[1.35,5,0.18]} color={i%2?'#1a3348':'#1c384d'}/>
  <Block p={[0.6,2.5,0.11]} s={[0.018,4.8,0.02]} color='#447d89'/>
 </group>)}
 <mesh position={[-2.6,3.8,-3.6]} rotation={[0,0,-0.3]}><torusGeometry args={[1.3,0.025,8,80]}/><meshBasicMaterial color='#6ac1b7'/></mesh>
 <Block p={[2.4,1.6,-3.3]} s={[0.9,3.2,0.8]} color='#304e60'/>
 <Block p={[2.4,3.23,-3.3]} s={[1.05,0.06,0.95]} color='#e9b161'/>
 <ToonOrb position={[2.4,3.6,-3.3]} scale={[0.3,0.3,0.3]} color='#e9b161'/>
 <Block p={[-2.6,0.45,-1.5]} s={[0.65,0.9,0.65]} color='#1a2e40'/>
 <Block p={[-2.6,0.92,-1.5]} s={[0.72,0.05,0.72]} color='#6bd7c0'/>
</>;

export const CharacterV5Demo:React.FC=()=>{
 const frame=useCurrentFrame(),{fps,width,height}=useVideoConfig();
 const state=evaluateCharacterDemo(rig,frame,fps),pose=state.pose;
 const angle=state.yaw,d=8.9;
 const camera={position:[Math.sin(angle)*d,2.7,Math.cos(angle)*d] as Vec3,target:[0,1.85,0] as Vec3,fov:36};
 const blink=Math.max(0,1-Math.abs((state.seconds%3.7)-3.4)/0.07);
 const overlay=<>
  <div style={{position:'absolute',left:width*0.075,top:height*0.07,color:'#a7ddcf',fontFamily:'Inter,Arial',fontWeight:900,fontSize:width*0.025,letterSpacing:width*0.005}}>STICK3D / V5</div>
  <div style={{position:'absolute',left:width*0.075,top:height*0.103,color:'#fff1d7',fontFamily:'Inter,Arial',fontWeight:900,fontSize:width*0.071,lineHeight:1.04}}>A new dimension.<br/><span style={{color:'#79dbc5'}}>Same character.</span></div>
  <div style={{position:'absolute',left:width*0.075,right:width*0.075,bottom:height*0.12,borderTop:'2px solid #527a86',paddingTop:height*0.018,color:'#f1e5cd',fontFamily:'Inter,Arial',fontWeight:900,fontSize:width*0.029,letterSpacing:width*0.001}}>{state.label}</div>
  <div style={{position:'absolute',left:width*0.075,bottom:height*0.085,color:'#99b9c3',fontFamily:'Inter,Arial',fontSize:width*0.024}}>Character foundation · Phase 01</div>
 </>;
 return <WorldScene camera={camera} overlay={overlay}>
  <SceneLayer name='background'><Stage/></SceneLayer>
  <SceneLayer name='world'>
   <mesh position={[0,0.016,0]} rotation={[-Math.PI/2,0,0]}><circleGeometry args={[0.68,48]}/><meshBasicMaterial color='#132837' transparent opacity={0.4} depthWrite={false}/></mesh>
   <Character rig={rig} pose={pose} expression={{mood:state.expression,blink,look:[-0.15,0]}} clothing={{style:'hoodie'}} accessories={[
    {id:'lantern',socket:'handL',content:<Lantern/>},
    {id:'satchel',socket:'back',content:<group position={[0,0,-0.13]}><ToonOrb scale={[0.27,0.32,0.16]} color='#2d6171'/><Block p={[0,0.09,-0.16]} s={[0.34,0.1,0.05]} color='#e6ba73'/></group>},
   ]}/>
  </SceneLayer>
 </WorldScene>;
};
