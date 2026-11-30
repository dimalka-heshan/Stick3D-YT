import React from 'react';
import {Asset,AssetMesh} from './Assets';
import {SceneLayer} from './scene';
import {ENVIRONMENTS} from './environments';
import type {EnvironmentId} from './environments';
import {THEMES} from './themes';
import type {ThemeId} from './themes';

export function Environment({id,theme,fog=true}: {id:EnvironmentId;theme?:ThemeId;fog?:boolean}) {
  const definition=ENVIRONMENTS[id];
  const preset=THEMES[theme??definition.theme];
  return <>
    {fog&&<fog attach="fog" args={[preset.fog,...definition.fogRange]}/>}
    {(['background','world','foreground'] as const).map(name => <SceneLayer name={name} key={name}>
      {definition.parts.filter(part=>part.layer===name).map((part,i)=><AssetMesh key={i} part={part} materials={preset.materials}/>)}
      {definition.assets.filter(asset=>asset.layer===name).map(({layer,id,materials,...transform},i)=>
        <Asset key={i} id={id} {...transform} materials={{...preset.materials,...materials}}/>)}
    </SceneLayer>)}
  </>;
}
