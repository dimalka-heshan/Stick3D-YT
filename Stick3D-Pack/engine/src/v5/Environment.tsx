import React from 'react';
import {Asset,AssetMesh} from './Assets';
import {SceneLayer} from './scene';
import {ENVIRONMENTS} from './environments';
import type {EnvironmentId} from './environments';
import {THEMES} from './themes';
import type {ThemeId} from './themes';

export function Environment({id,theme,fog=true,replaceFloor=false,materials}: {id:EnvironmentId;theme?:ThemeId;fog?:boolean;replaceFloor?:boolean;materials?:Parameters<typeof AssetMesh>[0]['materials']}) {
  const definition=ENVIRONMENTS[id];
  const preset=THEMES[theme??definition.theme];
  return <>
    {fog&&<fog attach="fog" args={[preset.fog,...definition.fogRange]}/>}
    {(['background','world','foreground'] as const).map(name => <SceneLayer name={name} key={name}>
      {definition.parts.filter(part=>part.layer===name&&!(replaceFloor&&part.shape==='box'&&!part.rotation&&part.position[1]+part.size[1]/2<=.02&&part.size[0]>=1&&part.size[2]>=1)).map((part,i)=><AssetMesh key={i} part={part} materials={{...preset.materials,...materials}}/>)}
      {definition.assets.filter(asset=>asset.layer===name).map(({layer,id,materials,...transform},i)=>
        <Asset key={i} id={id} {...transform} materials={{...preset.materials,...materials}}/>)}
    </SceneLayer>)}
  </>;
}
