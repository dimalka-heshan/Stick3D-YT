import React,{useMemo,useLayoutEffect,Suspense} from 'react';
import {useCurrentFrame,useVideoConfig,delayRender,continueRender} from 'remotion';
import {useThree} from '@react-three/fiber';
import {Asset} from './Assets';
import {Character} from './Character';
import {CHARACTERS} from './characterPresets';
import {Environment} from './Environment';
import {CinematicScene,CinematicTransition} from './CinematicScene';
import {GroundOcclusion,PracticalLight,ShadowGroup} from './CinematicLights';
import {EnvironmentalParticles} from './EnvironmentalEffects';
import {CircuitVisual} from './ConceptVisuals';
import {compileProduction} from './director';
import type {DirectedProduction as Compiled} from './director';
import type {StoryScene,StoryShot,ProductionInput} from './sceneSpec';
import {PRODUCTIONS} from './productions';
import type {ProductionId} from './productions';
import {blendLightRigs,LIGHT_RIGS} from './cinematicLight';
import {ease,curve} from './motionCore';
import {localToWorld} from './rig';
import {ProductionMedia} from './ProductionMedia';
import type {Quality} from './cinematicTimeline';
import type {Grade} from './CinemaPost';
import {COLOR_GRADING_PRESETS} from './colorGrading';
import {SceneHybrid} from './SceneHybrid';
import {WORLD_BIOMES} from './worldBuilder';
import type {WorldBiome} from './worldBuilder';
import {WorldBuilder} from './BuiltWorld';

export type WorldContext={production:Compiled;scene:StoryScene;shot:StoryShot;time:number;fps:number;aspect:number};
/** Production-owned TypeScript; no eval or executable code accepted through JSON. */
export type ProductionExtensions={world:React.ComponentType<WorldContext>;replaceEnvironment?:boolean;lighting?:(context:WorldContext)=>ReturnType<Compiled['lightingAt']>;grade?:(context:WorldContext)=>Grade};
function LoadingWorld(){
 const invalidate=useThree(s=>s.invalidate);
 useLayoutEffect(()=>{const handle=delayRender('Loading production world resources');
  return ()=>{invalidate();requestAnimationFrame(()=>requestAnimationFrame(()=>continueRender(handle)));};
 },[invalidate]);return null;
}
export const WorldResourceBoundary=({children}:React.PropsWithChildren)=> <Suspense fallback={<LoadingWorld/>}>{children}</Suspense>;

/** A shared renderer: no story-specific branches, hidden clocks or shot-local actor resets. */
export function DirectedScene({production,scene,shot,time,fps,aspect,extensions}:WorldContext&{extensions?:ProductionExtensions}){
  const {spec}=production,view=production.shotAt(scene,shot,time,aspect);
  const context={production,scene,shot,time,fps,aspect},lighting=extensions?.lighting?.(context)??production.lightingAt(scene,time);
  const quality=scene.quality??spec.quality;
  const builtinBiome=scene.customWorld&&(WORLD_BIOMES as readonly string[]).includes(scene.customWorld)?scene.customWorld as WorldBiome:undefined;
  const World=extensions?.world;
  if(scene.customWorld&&!World&&!builtinBiome)throw new Error('Missing production world extension '+scene.customWorld);
  const {preset,...gradeRest}=scene.grade??{};
  const basePreset=preset?COLOR_GRADING_PRESETS[preset]:undefined;
  return <CinematicScene camera={view} time={time} lighting={lighting} quality={quality} sky={scene.sky??'auto'}
    lightTarget={production.targetAt(shot.subject,time)} shadowRadius={8}
    grade={{exposure:scene.lightAdjustment?.exposure??-.12,contrast:1.06,saturation:1.05,bloom:.16,vignette:.15,grain:.006,...basePreset,...gradeRest,...extensions?.grade?.(context)}}>
    {!extensions?.replaceEnvironment&&!builtinBiome&&<ShadowGroup><Environment id={scene.environment} fog={false} replaceFloor={scene.hybrid?.floor?.replace} materials={scene.setMaterials}/></ShadowGroup>}
    {World?<WorldResourceBoundary><World {...context}/></WorldResourceBoundary>:builtinBiome?<WorldResourceBoundary><WorldBuilder blueprint={{biome:builtinBiome}} time={time}/></WorldResourceBoundary>:null}
    {scene.hybrid&&<WorldResourceBoundary><SceneHybrid hybrid={scene.hybrid}/></WorldResourceBoundary>}
    {scene.actors.map(id=>{
      const a=production.actorAt(id,time),identity=spec.actors.find(v=>v.id===id)!,profile=CHARACTERS[identity.profile];
      const p=a.sample.transform.position??identity.position;
      return <React.Fragment key={id}>
        <GroundOcclusion position={[p[0],p[1]+.006,p[2]]} radius={.78*identity.scale} opacity={.4}/>
        <ShadowGroup cast><Character rig={a.rig} pose={a.sample.pose} transform={a.sample.transform}
          palette={{...profile.palette,...(identity.appearance?.body?{body:identity.appearance.body}:{})}}
          premium={{hair:profile.hair,period:identity.appearance?.period??profile.period}} expression={a.expression}/></ShadowGroup>
      </React.Fragment>;
    })}
    {scene.objects.map(id=>{
      const o=production.objectAt(id,time),d=o.definition;
      return <React.Fragment key={id}>
        <ShadowGroup cast><group matrix={o.matrix} matrixAutoUpdate={false}><Asset id={d.asset} anchor={d.anchor} materials={d.materials}/></group></ShadowGroup>
        {d.practical&&<PracticalLight position={localToWorld(o.matrix,d.practical.offset)} color={d.practical.color} intensity={d.practical.intensityKeys?curve(d.practical.intensityKeys,time):d.practical.intensity}/>}
      </React.Fragment>;
    })}
    {scene.concepts.map(c=><ShadowGroup key={c.id} cast><CircuitVisual definition={c} time={time}/></ShadowGroup>)}
    {scene.effects.map((effect,i)=><EnvironmentalParticles key={i} effect={{...effect,strength:effect.strength*ease((time-effect.start)/.4)}} frame={time*fps} fps={fps} quality={quality}/>)}
  </CinematicScene>;
}
export function DirectedFilm({spec,extensions}:{spec:ProductionInput;extensions?:ProductionExtensions}){
  const frame=useCurrentFrame(),{fps,width,height}=useVideoConfig();
  const production=useMemo(()=>compileProduction({...spec,fps}),[spec,fps]);
  const time=frame/fps,{scene,shot}=production.evaluate(frame,fps,width/height);
  const incoming=<DirectedScene production={production} scene={scene} shot={shot} time={time} fps={fps} aspect={width/height} extensions={extensions}/>;
  const index=production.allShots.findIndex(s=>s.shot===shot),previous=production.allShots[index-1];
  const visual=!previous||time>=shot.start+shot.transition.duration?incoming:
    <CinematicTransition spec={{...shot.transition,start:shot.start}} frame={frame} fps={fps} incoming={incoming}
    outgoing={<DirectedScene production={production} scene={previous.scene} shot={previous.shot} time={time} fps={fps} aspect={width/height} extensions={extensions}/>}/>;
  return <>{visual}<ProductionMedia spec={production.spec}/></>;
}
export const DirectedProduction=({id}:{id:ProductionId})=><DirectedFilm spec={PRODUCTIONS[id]}/>;
export const ScienceV5=()=> <DirectedProduction id="ScienceV5"/>;
export const HistoryV5=()=> <DirectedProduction id="HistoryV5"/>;
export const MysteryV5=()=> <DirectedProduction id="MysteryV5"/>;

