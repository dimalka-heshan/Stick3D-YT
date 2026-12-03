import React from 'react';
import {Freeze,useCurrentFrame} from 'remotion';
import type {CalculateMetadataFunction} from 'remotion';
import {DirectedFilm} from './DirectedProduction';
import {PRODUCTIONS} from './productions';
import {ProductionSchema} from './sceneSpec';
import type {ProductionInput} from './sceneSpec';

export type JsonShortProps=Record<string,unknown>&{spec:unknown;previewFrames?:number[]};
export const defaultJsonShort:JsonShortProps={spec:PRODUCTIONS.ScienceV5};

export const jsonShortMetadata:CalculateMetadataFunction<JsonShortProps>=({props})=>{
 const spec=ProductionSchema.parse(props.spec);
 const durationInFrames=Math.round(spec.duration*spec.fps);
 if(props.previewFrames?.some(frame=>!Number.isInteger(frame)||frame<0||frame>=durationInFrames))throw new Error('Preview frame outside production');
 return {fps:spec.fps,durationInFrames};
};

export function JsonShort({spec,previewFrames}:JsonShortProps){
 const index=useCurrentFrame();
 const film=<DirectedFilm spec={spec as ProductionInput}/>;
 return previewFrames?.length?<Freeze frame={previewFrames[Math.min(index,previewFrames.length-1)]}>{film}</Freeze>:film;
}
