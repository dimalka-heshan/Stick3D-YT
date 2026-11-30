import React from 'react';
import {AbsoluteFill,useCurrentFrame,useVideoConfig} from 'remotion';
import {Character} from '../v5/Character';
import type {Expression} from '../v5/Character';
import {Asset} from '../v5/Assets';
import {Environment} from '../v5/Environment';
import {ENVIRONMENTS} from '../v5/environments';
import type {EnvironmentId} from '../v5/environments';
import {THEMES} from '../v5/themes';
import {CHARACTERS} from '../v5/characterPresets';
import type {CharacterId} from '../v5/characterPresets';
import {WorldScene} from '../v5/scene';
import {createRig} from '../v5/rig';
import type {Pose,Vec3} from '../v5/rig';
import {smooth} from '../v5/animation';

const shots:EnvironmentId[] = ['laboratory','village','forest','residence','city','desert','office','palace','underground','industrial'];
const SHOT_SECONDS = 2;
export const PREMIUM_SECONDS = shots.length * SHOT_SECONDS;
const rigs = Object.fromEntries(Object.entries(CHARACTERS).map(([id,cast])=>[id,createRig(cast.proportions)])) as Record<CharacterId,ReturnType<typeof createRig>>;
const gradeFloor:Partial<Record<EnvironmentId,number>> = {city:.05,residence:.045,office:.024,village:.027,palace:.022,laboratory:.020,underground:.017};
const moods:Record<EnvironmentId,[Expression['mood'],Expression['mood']]> = {
  laboratory:['focused','happy'],village:['happy','surprised'],forest:['worried','focused'],residence:['surprised','happy'],
  city:['focused','neutral'],desert:['neutral','surprised'],office:['happy','focused'],palace:['happy','neutral'],
  underground:['focused','worried'],industrial:['focused','surprised'],
};

function ContactShadow({at,height}: {at:Vec3;height:number}) {
  return <mesh position={[at[0],at[1]+.0015,at[2]+.055]} rotation={[-Math.PI/2,0,0]}>
    <planeGeometry args={[height*.52,height*.34]}/>
    <shaderMaterial transparent depthWrite={false}
      vertexShader={`varying vec2 point; void main(){point=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
      fragmentShader={`varying vec2 point; void main(){float d=length((point-.5)*2.);float a=1.-smoothstep(.16,1.,d);gl_FragColor=vec4(.035,.047,.058,.42*a*a);}`}/>
  </mesh>;
}

export const PremiumV5Showcase:React.FC = () => {
  const frame=useCurrentFrame(),{fps,width}=useVideoConfig();
  const time=frame/fps;
  const shot=Math.min(shots.length-1,Math.floor(time/SHOT_SECONDS));
  const elapsed=time-shot*SHOT_SECONDS, move=smooth(elapsed/SHOT_SECONDS);
  const id=shots[shot], definition=ENVIRONMENTS[id], theme=THEMES[definition.theme];
  const [x,y,z]=definition.camera;
  const dolly=shot%3===0 ? .38*move : shot%3===1 ? -.2*move : .04;
  const eye:Vec3=[x+(shot%2===0?.55:-.48)*move,y+.09*move,z-dolly];
  const target:Vec3=[0,1.79,-.1];
  const overlay=<AbsoluteFill style={{
    pointerEvents:'none',
    background:'linear-gradient(180deg, rgba(17,22,32,.45), transparent 22%, transparent 72%, rgba(17,22,32,.78))',
    color:'#fff2db',padding:width*.075,justifyContent:'flex-end',fontFamily:'Inter,Arial,sans-serif',
  }}>
    <div style={{borderTop:'2px solid #fff2db88',paddingTop:width*.024}}>
      <div style={{fontWeight:900,fontSize:width*.048,lineHeight:1.1}}>{definition.label}</div>
      <div style={{marginTop:width*.011,fontSize:width*.027,color:'#fff2db'}}>{theme.label}</div>
    </div>
  </AbsoluteFill>;
  return <WorldScene key={id} camera={{position:eye,target,fov:45}} background={theme.background} lights={theme} overlay={overlay}>
    <Environment id={id}/>
    {theme.cast.map((name,i)=>{
      const cast=CHARACTERS[name],rig=rigs[name];
      const [px,py,pz]=definition.pair[i];
      const at:Vec3=[px*.87,py+(gradeFloor[id]??0),pz];
      const lookDirection=i===0?1:-1, phase=elapsed+i*.36;
      const gesture=smooth((elapsed-.12)/.48)*(1-.4*smooth((elapsed-1.25)/.6));
      const historical=definition.theme==='historical';
      const lantern=id==='forest'||id==='underground';
      const posed:Pose={rotations:{
        shoulderL:[-.09,0,.135],shoulderR:[-.07,0,-.15],
        head:[Math.sin(phase*3)*.044,lookDirection*(.12+.16*gesture),lookDirection*.06],
        spine:[0,Math.sin(phase*2)*.055,lookDirection*.027],
        ...(i===0 ? {shoulderR:[-.56*gesture,0,-.15-.17*gesture],elbowR:[-.7*gesture,0,0]} : {}),
      }};
      const blinkPeak=(i===0?.43:1.82)+shot%3*.073;
      const blink=Math.max(0,1-Math.abs(elapsed-blinkPeak)/.075);
      return <React.Fragment key={i}>
        <ContactShadow at={at} height={rig.proportions.height}/>
        <Character rig={rig} pose={posed} transform={{position:at,rotation:[0,lookDirection*.22,0]}}
          premium={{hair:cast.hair,period:historical?'historical':cast.period}}
          palette={{...cast.palette,accent:theme.characterAccent}}
          expression={{mood:moods[id][i],blink,look:[lookDirection*(.29+.38*gesture),-.06]}}
          accessories={i===1 ? [{id:'held',socket:'handL',content:
            <Asset id={lantern?'lantern':'folio'} anchor="grip" position={[0,-.095,.064]} scale={lantern?.75:.64}
              materials={{...theme.materials,accent:{color:cast.palette.body}}}/>}] : []}/>
      </React.Fragment>;
    })}
  </WorldScene>;
};
