import React from 'react';
import {Audio,staticFile,useCurrentFrame,useVideoConfig} from 'remotion';
import {captionAt} from './media';
import type {Production} from './sceneSpec';
/** Mount outside camera transitions; timings are absolute production seconds. */
export function ProductionMedia({spec}:{spec:Production}){
 const frame=useCurrentFrame(),{fps,width,height}=useVideoConfig();
 const cue=spec.captions?captionAt(spec.media?.words??[],frame,fps):null;
 const scale=cue?.elapsed===undefined?1:.82+.18*Math.min(1,cue.elapsed/.12);
 return <>
  {spec.media?.audio&&<Audio src={staticFile(spec.media.audio)}/>}
  {cue&&<div style={{position:'absolute',left:width*.05,right:width*.05,top:height*.69,textAlign:'center',
   fontFamily:'Inter, Arial',fontWeight:900,fontSize:width*.092,lineHeight:1.05,color:'#fff',
   WebkitTextStroke:`${width*.011}px #000`,paintOrder:'stroke fill',transform:`scale(${scale})`}}>{cue.text}</div>}
 </>;
}
