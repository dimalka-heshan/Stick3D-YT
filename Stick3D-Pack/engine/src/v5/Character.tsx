import React, {useMemo,useEffect} from 'react';
import {BackSide, CatmullRomCurve3, Quaternion, Vector3} from 'three';
import {evaluateRig, socketMatrix} from './rig';
import type {Evaluation, Pose, Rig, Socket, Transform, Vec3} from './rig';
import {createTorso,deformTorso} from './torso';
import {MaterialPalette, usePalette} from './materials';
import type {Palette} from './materials';
import {PremiumAnatomy} from './PremiumCharacter';
import type {PremiumStyle} from './PremiumCharacter';
import {StudioSurface} from './surfaces';

export type Expression = {mood?: 'happy'|'focused'|'surprised'|'worried'|'neutral';blink?:number;look?:[number,number];mouthOpen?:number};
export type Clothing = {style?:'shirt'|'hoodie'|'suit';color?:string;trim?:string};
export type Accessory = {id:string;socket:string|Socket;content:React.ReactNode};
export type CharacterProps = {rig:Rig;pose?:Pose;transform?:Transform;palette?:Partial<Palette>;expression?:Expression;clothing?:Clothing;accessories?:Accessory[];premium?:PremiumStyle};

/** Unit sphere + inverse hull; declarative geometry and materials are disposed by R3F. */
export const ToonOrb: React.FC<{position?:Vec3;scale?:Vec3;color:string;outline?:number}> = ({position,scale=[1,1,1],color,outline=0.045}) => {
 const {ink}=usePalette();
 return <group position={position} scale={scale}>
  <mesh><sphereGeometry args={[1,28,20]}/><meshToonMaterial color={color}/></mesh>
  {outline>0 && <mesh scale={1+outline}><sphereGeometry args={[1,28,20]}/><meshBasicMaterial color={ink} side={BackSide}/></mesh>}
 </group>;
};
const Segment: React.FC<{a:Vec3;b:Vec3;radius:number;color:string}> = ({a,b,radius,color}) => {
 const direction=new Vector3(...b).sub(new Vector3(...a));
 const length=direction.length();const q=new Quaternion().setFromUnitVectors(new Vector3(0,1,0),direction.normalize());
 const p=new Vector3(...a).add(new Vector3(...b)).multiplyScalar(0.5);
 return <group position={p} quaternion={q}><mesh><cylinderGeometry args={[radius,radius,length,12]}/><meshToonMaterial color={color}/></mesh></group>;
};
const InkCurve: React.FC<{points:Vec3[];radius?:number;color?:string}> = ({points,radius=0.014,color='#111629'}) => {
 const curve=useMemo(()=>new CatmullRomCurve3(points.map(p=>new Vector3(...p))),[JSON.stringify(points)]);
 return <mesh><tubeGeometry args={[curve,20,radius,6,false]}/><meshBasicMaterial color={color}/></mesh>;
};
export const SocketAttachment: React.FC<React.PropsWithChildren<{rig:Rig;evaluation:Evaluation;socket:string|Socket}>> = ({rig,evaluation,socket,children}) =>
 <group matrix={socketMatrix(rig,evaluation,socket)} matrixAutoUpdate={false}>{children}</group>;

const Face: React.FC<{radius:number;expression:Expression}> = ({radius:r,expression:{mood='happy',blink=0,look=[0,0]}}) => {
 const {ink}=usePalette();const open=Math.max(0.06,1-Math.min(1,Math.max(0,blink)));
 const surface=(x:number,y:number)=>Math.sqrt(Math.max(0.01,r*r-x*x-y*y));
 return <>
  {[-1,1].map(s=>{
   const x=s*r*0.36,y=r*0.08,z=surface(x,y);
   return <group key={s}>
    <ToonOrb position={[x,y,z]} scale={[r*0.245,r*(mood==='surprised'?0.31:0.27)*open,r*0.09]} color='#fff9e9' outline={0.08}/>
    <ToonOrb position={[x+Math.max(-1,Math.min(1,look[0]))*r*0.055,y+Math.max(-1,Math.min(1,look[1]))*r*0.05,z+r*0.087]} scale={[r*0.077,r*0.11*open,r*0.026]} color={ink} outline={0}/>
    <ToonOrb position={[x-r*0.025,y+r*0.035,z+r*0.112]} scale={[r*0.022,r*0.022*open,r*0.009]} color='white' outline={0}/>
    <InkCurve points={[-1,0,1].map(k=>{const xx=x+k*r*0.20, yy=y+r*(mood==='surprised'?0.45:0.36)+(mood==='focused'?-s*k*r*0.08:0);return [xx,yy,surface(xx,yy)+0.035] as Vec3;})} radius={r*0.029}/>
   </group>;
  })}
  <ToonOrb position={[0,-r*0.12,r*0.99]} scale={[r*0.1,r*0.085,r*0.10]} color='#eabf99' outline={0}/>
  {mood==='surprised' ? <ToonOrb position={[0,-r*0.44,r*0.91]} scale={[r*0.12,r*0.17,r*0.035]} color={ink} outline={0}/> :
   <InkCurve points={Array.from({length:9},(_,i)=>{const x=(i/8-0.5)*r*0.52,y=-r*0.40-(mood==='happy'?Math.sin(i/8*Math.PI)*r*0.12:0);return [x,y,surface(x,y)+0.025] as Vec3;})} radius={r*0.026}/>}
 </>;
};

const Body: React.FC<CharacterProps> = ({rig,pose={},transform={},expression={},clothing={},accessories=[],premium}) => {
 const e=evaluateRig(rig,pose,transform), p=rig.proportions, palette=usePalette();
 const scale=transform.scale??1, unit=p.height/3.6, body=clothing.color??palette.body;
 const torso=useMemo(()=>createTorso(rig),[rig]);
 const hull=useMemo(()=>torso.geometry.clone(),[torso]);
 useEffect(()=>()=>{torso.geometry.dispose();hull.dispose();},[torso,hull]);
 deformTorso(torso,e);
 const pos=torso.geometry.attributes.position,norm=torso.geometry.attributes.normal;
 for(let i=0;i<pos.count;i++) hull.attributes.position.setXYZ(i,pos.getX(i)+norm.getX(i)*0.018*unit*scale,pos.getY(i)+norm.getY(i)*0.018*unit*scale,pos.getZ(i)+norm.getZ(i)*0.018*unit*scale);
 hull.attributes.position.needsUpdate=true;hull.computeBoundingSphere();
 return <group name='Stick3D-V5'>
  <mesh><primitive object={torso.geometry} attach='geometry'/>
   {premium ? <StudioSurface spec={{kind:'fabric',color:body,grain:true,repeat:[2,2]}}/> : <meshToonMaterial color={body}/>}
  </mesh>
  <mesh><primitive object={hull} attach='geometry'/><meshBasicMaterial color={palette.ink} side={BackSide}/></mesh>
  {premium ? <PremiumAnatomy rig={rig} evaluation={e} expression={expression} style={premium} scale={scale} costumeColor={body} trim={clothing.trim}/>
  : <>
  <Segment a={e.positions.chest} b={e.positions.head} radius={0.07*unit*scale} color={palette.ink}/>
  {(['L','R'] as const).map(side=><React.Fragment key={side}>
   {([['shoulder','elbow'],['elbow','wrist'],['hip','knee'],['knee','ankle']] as const).map(([a,b])=><Segment key={a} a={e.positions[`${a}${side}`]} b={e.positions[`${b}${side}`]} radius={0.045*unit*scale} color={palette.ink}/>)}
   {(['shoulder','elbow','wrist','hip','knee'] as const).map(j=><ToonOrb key={j} position={e.positions[`${j}${side}`]} scale={Array(3).fill((j==='wrist'?0.095:0.055)*unit*scale) as Vec3} color={palette.ink} outline={0}/>)}
   <group matrix={e.world[`ankle${side}`]} matrixAutoUpdate={false}><ToonOrb position={[0,0,0.085*unit]} scale={[0.14*unit,p.footHeight,0.25*unit]} color={palette.shoe} outline={0.015}/></group>
  </React.Fragment>)}
  <group matrix={e.world.head} matrixAutoUpdate={false}>
   <ToonOrb scale={[p.headRadius,p.headRadius,p.headRadius]} color={palette.skin} outline={0.025}/>
   <mesh position={[0,0.025*unit,0]}><sphereGeometry args={[p.headRadius*1.035,32,20,0,Math.PI*2,0,1.12]}/><meshToonMaterial color={palette.hair}/></mesh>
   <ToonOrb position={[-0.18*unit,p.headRadius*0.89,0]} scale={[0.33*unit,0.16*unit,0.37*unit]} color={palette.hair} outline={0.02}/>
   <Face radius={p.headRadius} expression={expression}/>
  </group>
  <SocketAttachment rig={rig} evaluation={e} socket='chest'>
   {clothing.style==='suit' ? <mesh position={[0,-0.02,0.025]}><boxGeometry args={[0.09*unit,0.38*unit,0.025*unit]}/><meshToonMaterial color={clothing.trim??palette.accent}/></mesh> : <>
    <mesh position={[0.17*unit,0,0.015]}><boxGeometry args={[0.14*unit,0.2*unit,0.035*unit]}/><meshToonMaterial color='#fff5da'/></mesh>
    <mesh position={[0.17*unit,0.045*unit,0.04]}><boxGeometry args={[0.1*unit,0.05*unit,0.012*unit]}/><meshBasicMaterial color={clothing.trim??palette.accent}/></mesh>
   </>}
  </SocketAttachment>
  {clothing.style==='hoodie' && <group matrix={e.world.chest} matrixAutoUpdate={false}>
   {[-1,1].map(s=><InkCurve key={s} color='#fff0d6' radius={0.012*unit} points={[[s*0.09*unit,-0.08*unit,0.27*unit],[s*0.1*unit,-0.23*unit,0.3*unit],[s*0.11*unit,-0.4*unit,0.28*unit]]}/>)}
  </group>}
  </>}
  {accessories.map(a=><SocketAttachment key={a.id} rig={rig} evaluation={e} socket={a.socket}>{a.content}</SocketAttachment>)}
 </group>;
};
export const Character: React.FC<CharacterProps> = props => <MaterialPalette value={props.palette}><Body {...props}/></MaterialPalette>;
