import React,{useEffect,useLayoutEffect,useMemo} from 'react';
import {useLoader,useThree} from '@react-three/fiber';
import {staticFile} from 'remotion';
import {AnimationMixer,Box3,Color,DoubleSide,Mesh,SkinnedMesh,Skeleton,MeshStandardMaterial,NoColorSpace,PMREMGenerator,RepeatWrapping,SRGBColorSpace,TextureLoader,Vector2,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RGBELoader} from 'three/addons/loaders/RGBELoader.js';
import {clone as cloneSkeleton} from 'three/addons/utils/SkeletonUtils.js';
import type {HybridAssetRecord} from './hybridRegistry';
import {texturePlan} from './hybridRegistry';
import type {Vec3} from './rig';

/** Sources remain loader-cached. Each mount owns only its configured texture clones. */
export function PBRSurface({asset,repeat=[1,1],color='#ffffff',roughness=1,metalness=0,normalScale=1,displacement=0,opacity=1,side='front',wetness=0,clearcoat=0,clearcoatRoughness=.1,aoIntensity=1}:{
 asset:HybridAssetRecord;repeat?:readonly [number,number];color?:string;roughness?:number;metalness?:number;normalScale?:number;displacement?:number;opacity?:number;side?:'front'|'double';wetness?:number;clearcoat?:number;clearcoatRoughness?:number;aoIntensity?:number;
}){
 const names=texturePlan(asset).map(p=>p.channel);
 const signature=names.map(c=>c+':'+asset.files[c].path).join('|');
 const sources=useLoader(TextureLoader,names.map(c=>staticFile(asset.files[c].path)));
 const textures=useMemo(()=>Object.fromEntries(names.map((name,i)=>{
  const t=sources[i].clone();t.colorSpace=name==='color'||name==='emissive'?SRGBColorSpace:NoColorSpace;
  t.wrapS=t.wrapT=RepeatWrapping;t.repeat.set(...repeat);t.anisotropy=4;t.needsUpdate=true;return [name,t];
 })),[sources,signature,repeat[0],repeat[1]]);
 useEffect(()=>()=>Object.values(textures).forEach(t=>t.dispose()),[textures]);
 const wet=Math.max(0,Math.min(1,wetness));
 const effRoughness=roughness*(1-wet*.68);
 const effClearcoat=Math.max(clearcoat,wet*.85);
 const common={color,roughness:effRoughness,metalness,map:textures.color??null,
  normalMap:textures.normal??null,normalScale:new Vector2(normalScale,normalScale),roughnessMap:textures.roughness??null,
  metalnessMap:textures.metalness??null,aoMap:textures.ao??null,aoMapIntensity:aoIntensity,displacementMap:textures.displacement??null,displacementScale:displacement,
  emissiveMap:textures.emissive??null,emissive:textures.emissive?'#ffffff':'#000000',alphaMap:textures.alpha??null,
  transparent:opacity<1||Boolean(textures.alpha),opacity,side:side==='double'?DoubleSide:undefined};
 if(effClearcoat>0)return <meshPhysicalMaterial {...common} clearcoat={effClearcoat} clearcoatRoughness={wet>0?.06:clearcoatRoughness} reflectivity={.9}/>;
 return <meshStandardMaterial {...common}/>;
}

/** Embedded GLB resources only; CLI validation must run before registering the production. */
export function ImportedModel({asset,height,position=[0,0,0],rotation=[0,0,0],time=0,clip,speed=1,materialColor}:{
 asset:HybridAssetRecord;height?:number;position?:Vec3;rotation?:Vec3;time?:number;clip?:string;speed?:number;materialColor?:string;
}){
 const source=useLoader(GLTFLoader,staticFile(asset.files.model.path));
 const instance=useMemo(()=>{
  const scene=cloneSkeleton(source.scene),owned:MeshStandardMaterial[]=[],skeletons=new Set<Skeleton>();
  scene.traverse(node=>{if(node instanceof Mesh){node.castShadow=node.receiveShadow=true;
   if(node instanceof SkinnedMesh)skeletons.add(node.skeleton);
   if(materialColor){const convert=(m:MeshStandardMaterial)=>{const copy=m.clone();copy.color=new Color(materialColor);owned.push(copy);return copy;};
    node.material=Array.isArray(node.material)?node.material.map(convert):convert(node.material as MeshStandardMaterial);}
  }});
  const bounds=new Box3().setFromObject(scene),size=bounds.getSize(new Vector3()),center=bounds.getCenter(new Vector3());
  const scale=height===undefined?asset.normalization.metersPerUnit:height/Math.max(size.y,1e-6);
  scene.position.set(-center.x*scale,-bounds.min.y*scale,-center.z*scale);scene.scale.setScalar(scale);
  const mixer=new AnimationMixer(scene);
  if(clip){const animation=source.animations.find(a=>a.name===clip);if(!animation)throw new Error('Unknown imported clip '+clip);mixer.clipAction(animation).play();}
  return {scene,mixer,owned,skeletons};
 },[source,height,clip,asset.normalization.metersPerUnit,materialColor]);
 useLayoutEffect(()=>{instance.mixer.setTime(time*speed);instance.scene.updateMatrixWorld(true);},[instance,time,speed]);
 useEffect(()=>()=>{instance.mixer.stopAllAction();instance.mixer.uncacheRoot(instance.scene);instance.owned.forEach(m=>m.dispose());instance.skeletons.forEach(s=>s.dispose());},[instance]);
 return <group position={position} rotation={rotation}><primitive object={instance.scene}/></group>;
}

/** PMREM image lighting/reflection, not dynamic scene reflection or global illumination. */
export function ImageLighting({asset,background=false}:{asset:HybridAssetRecord;background?:boolean}){
 const {gl,scene}=useThree(),hdr=useLoader(RGBELoader,staticFile(asset.files.hdri.path));
 useLayoutEffect(()=>{const generator=new PMREMGenerator(gl),environment=generator.fromEquirectangular(hdr);generator.dispose();
  const prior=scene.environment,priorBackground=scene.background;scene.environment=environment.texture;
  if(background)scene.background=environment.texture;
  return ()=>{scene.environment=prior;scene.background=priorBackground;environment.dispose();};
 },[gl,scene,hdr,background]);return null;
}
