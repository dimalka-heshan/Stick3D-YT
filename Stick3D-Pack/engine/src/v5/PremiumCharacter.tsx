import React, {useEffect,useMemo} from 'react';
import {BackSide, CatmullRomCurve3, CurvePath, LineCurve3, QuadraticBezierCurve3, TubeGeometry, Vector3} from 'three';
import type {Evaluation, Rig, Vec3} from './rig';
import type {Expression} from './Character';
import type {HairStyle, Period} from './characterPresets';
import type {SurfaceKind} from './surfaceDefs';
import {StudioSurface} from './surfaces';
import {usePalette} from './materials';
import {RoundedGeometry} from './Assets';

export type PremiumStyle = {hair?:HairStyle; period?:Period};
type OrbProps = {position?:Vec3;size:Vec3;color:string;kind?:SurfaceKind;outline?:boolean;rotation?:Vec3};

function Orb({position,size,color,kind='fabric',outline,rotation}:OrbProps) {
  const {ink} = usePalette();
  return <group position={position} rotation={rotation} scale={size}>
    <mesh><sphereGeometry args={[1,32,22]}/><StudioSurface spec={{kind,color}}/></mesh>
    {outline && <mesh scale={1.028}><sphereGeometry args={[1,32,22]}/><meshBasicMaterial side={BackSide} color={ink}/></mesh>}
  </group>;
}
function Stroke({points,radius,color}: {points:Vec3[];radius:number;color:string}) {
  const curve = useMemo(() => new CatmullRomCurve3(points.map(point => new Vector3(...point))),[points]);
  return <mesh><tubeGeometry args={[curve,16,radius,8,false]}/><meshBasicMaterial color={color}/></mesh>;
}

function Limb({start,joint,end,radius,color}: {start:Vec3;joint:Vec3;end:Vec3;radius:number;color:string}) {
  const geometry = useMemo(() => {
    const a = new Vector3(...start), b = new Vector3(...joint), c = new Vector3(...end);
    const before = b.clone().lerp(a,Math.min(0.15,radius/a.distanceTo(b)));
    const after = b.clone().lerp(c,Math.min(0.15,radius/c.distanceTo(b)));
    const path = new CurvePath<Vector3>();
    path.add(new LineCurve3(a,before));
    path.add(new QuadraticBezierCurve3(before,b,after));
    path.add(new LineCurve3(after,c));
    return new TubeGeometry(path,24,radius,10,false);
  },[start,joint,end,radius]);
  useEffect(() => () => geometry.dispose(),[geometry]);
  return <mesh>
    <primitive object={geometry} attach="geometry"/>
    <StudioSurface spec={{kind:'fabric',color}}/>
  </mesh>;
}

function PremiumFace({radius:r,expression}: {radius:number;expression:Expression}) {
  const {ink,skin} = usePalette();
  const {mood='happy',look=[0,0],blink=0} = expression;
  const eyeOpen = Math.max(0.04,1-Math.min(1,Math.max(0,blink)));
  const gazeX = Math.max(-1,Math.min(1,look[0])), gazeY = Math.max(-1,Math.min(1,look[1]));
  const surface = (x:number,y:number) => r*.91*Math.sqrt(Math.max(.01,1-(x/r)**2-(y/r)**2));
  const lift = mood==='surprised' ? .40 : mood==='worried' ? .35 : .32;
  const arch = mood==='happy' ? -.11 : mood==='worried' ? .09 : 0;
  return <>
    {[-1,1].map(side => {
      const x=side*r*.36, y=r*.075;
      return <group key={side} position={[x,y,surface(x,y)-r*.027]} rotation={[0,side*.26,0]}>
        <Orb size={[r*.242,r*.258*eyeOpen,r*.105]} color="#fff7e8" kind="skin" outline/>
        <group position={[gazeX*r*.09,gazeY*r*.085*eyeOpen,r*.101]}>
          <Orb size={[r*.101,r*.13*eyeOpen,r*.033]} color="#49525c" kind="plastic"/>
          <Orb position={[0,0,r*.025]} size={[r*.064,r*.09*eyeOpen,r*.018]} color={ink} kind="fabric"/>
          <Orb position={[-r*.027,r*.037*eyeOpen,r*.04]} size={[r*.026,r*.024*eyeOpen,r*.008]} color="#ffffff" kind="emissive"/>
        </group>
      </group>;
    })}
    {[-1,1].map(side => <Stroke key={side} points={[-1,0,1].map(p => {
      const x=r*(side*.36+p*.18);
      const y=r*(lift+(p===0?.035:0)+p*side*(mood==='focused'?.074:mood==='worried'?-.08:0));
      return [x,y,surface(x,y)+r*.016] as Vec3;
    })} radius={r*.023} color={ink}/>)}
    <Orb position={[0,-r*.125,r*.905]} size={[r*.105,r*.084,r*.093]} color={skin} kind="skin"/>
    {(expression.mouthOpen??0)>0 ? <Orb position={[0,-r*.41,r*.83]} size={[r*.14,r*(.025+.12*Math.min(1,expression.mouthOpen!)),r*.034]} color={ink}/> : mood==='surprised'
      ? <Orb position={[0,-r*.41,r*.83]} size={[r*.115,r*.148,r*.034]} color={ink}/>
      : <Stroke points={Array.from({length:9},(_,i) => {
        const x=(i/8-.5)*r*.5, y=r*(-.39+arch*Math.sin(i/8*Math.PI));
        return [x,y,surface(x,y)+r*.015] as Vec3;
      })} radius={r*.024} color={ink}/>}
  </>;
}

function Hair({style,radius:r}: {style:HairStyle;radius:number}) {
  const {hair} = usePalette();
  const bottom = style==='cropped' ? .97 : style==='bob' ? 1.14 : 1.08;
  return <>
    <mesh scale={[1,1,.91]} position={[0,r*.018,-r*.016]}>
      <sphereGeometry args={[r*1.022,40,24,0,Math.PI*2,0,bottom]}/>
      <StudioSurface spec={{kind:'fabric',color:hair}}/>
    </mesh>
    {style==='bob' && <Orb position={[0,-r*.13,-r*.32]} size={[r*.95,r*.76,r*.65]} color={hair}/>}
    {(style==='sweep'||style==='silver') && <Orb
      position={[-r*.17,r*.86,r*.25]} size={[r*.62,r*.205,r*.4]}
      rotation={[0,-.12,.29]} color={hair}/>}
  </>;
}

function CostumeDetails({rig,evaluation,period,trim}: {rig:Rig;evaluation:Evaluation;period:Period;trim:string}) {
  const {ink} = usePalette();
  const p = rig.proportions, w=p.shoulderWidth, h=p.torso, front=w*.34;
  return <group matrix={evaluation.world.chest} matrixAutoUpdate={false}>
    {period==='historical' ? <>
      <Stroke points={[[-w*.24,-h*.18,front*.75],[-w*.11,-h*.32,front*.97],[w*.05,-h*.48,front*1.03],[w*.26,-h*.67,front*.84]]}
        radius={w*.049} color={trim}/>
      <Orb position={[-w*.12,-h*.30,front*1.02]} size={[w*.067,w*.067,w*.033]} color={trim} kind="metal"/>
      <Stroke points={[[-w*.35,-h*.66,front*.63],[0,-h*.75,front*.99],[w*.34,-h*.66,front*.66]]} radius={w*.03} color={ink}/>
      </> : period==='futuristic' ? <>
      <mesh position={[0,-h*.33,front*.89]}><RoundedGeometry size={[w*.48,h*.24,w*.13]}/><StudioSurface spec={{kind:'metal',color:ink}}/></mesh>
      <mesh position={[0,-h*.31,front*1.11]}><RoundedGeometry size={[w*.33,h*.054,w*.032]}/><StudioSurface spec={{kind:'emissive',color:trim,emission:.45}}/></mesh>
      </> : <>
      <Stroke points={[[-w*.23,-h*.18,front*.78],[0,-h*.29,front],[w*.23,-h*.18,front*.78]]} radius={w*.033} color={trim}/>
      <mesh position={[w*.20,-h*.44,front*.96]} rotation={[0,.2,0]}><RoundedGeometry size={[w*.17,h*.13,w*.035]}/><StudioSurface spec={{kind:'fabric',color:trim}}/></mesh>
      </>}
  </group>;
}

export function PremiumAnatomy({rig,evaluation,expression,style,scale,costumeColor,trim}:{
  rig:Rig;evaluation:Evaluation;expression:Expression;style:PremiumStyle;scale:number;costumeColor:string;trim?:string;
}) {
  const {skin,shoe,ink,accent}=usePalette();
  const p=rig.proportions, e=evaluation, u=p.height/3.6;
  const period=style.period ?? 'modern';
  const sleeve=new Vector3(...e.positions.chest);
  return <>
    <Limb start={e.positions.chest} joint={e.positions.neck} end={e.positions.head} radius={.088*u*scale} color={skin}/>
    {(['L','R'] as const).map(side => {
      const sign=side==='L'?1:-1;
      const shoulder=new Vector3(...e.positions['shoulder'+side as 'shoulderL'|'shoulderR']);
      const armStart=shoulder.clone().lerp(sleeve,.22).toArray();
      return <React.Fragment key={side}>
        <Limb start={armStart} joint={e.positions[`elbow${side}`]} end={e.positions[`wrist${side}`]} radius={.066*u*scale} color={ink}/>
        <Limb start={e.positions[`hip${side}`]} joint={e.positions[`knee${side}`]} end={e.positions[`ankle${side}`]} radius={.072*u*scale} color={ink}/>
        <Orb position={shoulder.toArray()} size={[.093*u*scale,.119*u*scale,.098*u*scale]} color={costumeColor}/>
        <group matrix={e.world[`wrist${side}`]} matrixAutoUpdate={false}>
          <Orb position={[0,-.025*u,0]} size={[.113*u,.143*u,.081*u]} color={ink}/>
          <Orb position={[-sign*.077*u,-.019*u,.038*u]} size={[.052*u,.077*u,.05*u]} color={ink}/>
        </group>
        <group matrix={e.world[`ankle${side}`]} matrixAutoUpdate={false}>
          <mesh position={[0,-p.footHeight+.106*u,.086*u]}><RoundedGeometry size={[.288*u,.212*u,.46*u]} radius={.09*u}/><StudioSurface spec={{kind:'plastic',color:shoe}}/></mesh>
          <Orb position={[0,.045*u,.014*u]} size={[.114*u,.12*u,.132*u]} color={shoe} kind="plastic"/>
          <mesh position={[0,-p.footHeight+.214*u,.14*u]}><RoundedGeometry size={[.136*u,.014*u,.037*u]}/><StudioSurface spec={{kind:'fabric',color:accent}}/></mesh>
        </group>
      </React.Fragment>;
    })}
    <group matrix={e.world.head} matrixAutoUpdate={false}>
      <Orb size={[p.headRadius,p.headRadius,p.headRadius*.91]} color={skin} kind="skin" outline/>
      {[-1,1].map(s=><Orb key={s} position={[s*p.headRadius*.94,-p.headRadius*.04,-.01]} size={[p.headRadius*.16,p.headRadius*.21,p.headRadius*.13]} color={skin} kind="skin"/>)}
      <Hair style={style.hair??'sweep'} radius={p.headRadius}/>
      <PremiumFace radius={p.headRadius} expression={expression}/>
    </group>
    <CostumeDetails rig={rig} evaluation={e} period={period} trim={trim??accent}/>
  </>;
}
