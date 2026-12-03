import {finite} from './rig';
import type {JointName,Pose,Vec3} from './rig';
import {ease,MASKS,seconds} from './motionCore';
import type {PoseLayer} from './motionCore';

type Mood='happy'|'focused'|'surprised'|'worried'|'neutral';
type GestureDefinition={pose:Pose;mood:Mood;look:[number,number]};
const gesture=(rotations:Pose['rotations'],mood:Mood='neutral',look:[number,number]=[0,0]):GestureDefinition=>({pose:{rotations},mood,look});
export const GESTURES={
  talking:gesture({shoulderR:[-.45,0,-.25],elbowR:[-.85,0,0]},'happy'),
  pointing:gesture({shoulderR:[-1.15,0,-.32],elbowR:[-.22,0,0],head:[0,-.2,0]},'focused',[-.5,.1]),
  waving:gesture({shoulderR:[-.2,0,-2.2],elbowR:[-1.15,0,0],head:[0,-.1,-.05]},'happy'),
  looking:gesture({head:[0,.42,0],neck:[0,.16,0]},'focused',[.6,.1]),
  thinking:gesture({shoulderR:[-1,0,-.15],elbowR:[-1.8,0,0],head:[.10,.12,.1]},'focused',[.4,.4]),
  surprise:gesture({shoulderL:[-.6,0,.8],shoulderR:[-.7,0,-.8],elbowL:[-1.4,0,0],elbowR:[-1.3,0,0],spine:[-.10,0,0]},'surprised'),
  fear:gesture({shoulderL:[-.9,0,.25],shoulderR:[-.9,0,-.25],elbowL:[-1.5,0,0],elbowR:[-1.6,0,0],spine:[.16,0,0],head:[-.12,-.2,0]},'worried',[-.5,0]),
  anger:gesture({shoulderL:[-.1,0,.3],shoulderR:[-.2,0,-.3],elbowL:[-.55,0,0],elbowR:[-.6,0,0],spine:[.14,0,0],head:[.12,0,0]},'focused',[0,-.2]),
  happiness:gesture({shoulderL:[-.3,0,.6],shoulderR:[-.4,0,-.6],elbowL:[-.7,0,0],elbowR:[-.8,0,0],head:[-.08,0,.09]},'happy'),
  sadness:gesture({spine:[.13,0,0],chest:[.10,0,0],head:[.25,0,.08],shoulderL:[.06,0,.08],shoulderR:[.06,0,-.08]},'worried',[0,-.65]),
  confusion:gesture({shoulderL:[-.5,0,.65],shoulderR:[-.5,0,-.65],elbowL:[-1.15,0,0],elbowR:[-1.15,0,0],head:[0,.1,.18]},'worried',[.3,.1]),
  exhaustion:gesture({spine:[.26,0,0],chest:[.15,0,0],head:[.15,0,0],shoulderL:[-.30,0,.2],shoulderR:[-.3,0,-.2]},'worried',[0,-.5]),
  celebrating:gesture({shoulderL:[-.2,0,2.35],shoulderR:[-.2,0,-2.35],elbowL:[-.65,0,0],elbowR:[-.8,0,0],head:[-.13,0,0]},'happy',[0,.3]),
  explaining:gesture({shoulderL:[-.55,0,.35],shoulderR:[-.65,0,-.55],elbowL:[-.8,0,0],elbowR:[-.9,0,0]},'happy'),
  listening:gesture({head:[.06,-.15,.04],shoulderL:[0,0,.12],shoulderR:[0,0,-.12]},'neutral',[-.4,0]),
  reaction:gesture({head:[-.08,.15,-.06],shoulderR:[-.38,0,-.28],elbowR:[-.65,0,0]},'surprised',[.4,0]),
  inspecting:gesture({spine:[.14,0,0],chest:[.08,0,0],head:[.18,.08,0],shoulderR:[-.65,0,-.25],elbowR:[-.95,0,0]},'focused',[.25,-.35]),
  sheltering:gesture({spine:[.18,0,0],head:[.12,-.15,.08],shoulderL:[-1.35,0,.35],elbowL:[-1.55,0,0],shoulderR:[-.45,0,-.15]},'worried',[-.3,.2]),
  steering:gesture({spine:[.06,0,0],shoulderL:[-.75,0,.22],shoulderR:[-.75,0,-.22],elbowL:[-.85,0,0],elbowR:[-.85,0,0]},'focused',[0,.1]),
  dodging:gesture({spine:[.18,-.22,-.25],head:[-.1,.3,.15],shoulderL:[-.5,0,.6],shoulderR:[-.9,0,-.45],elbowL:[-1.1,0,0],elbowR:[-1.2,0,0]},'surprised',[.5,0]),
  checkingWatch:gesture({head:[.24,.28,0],shoulderL:[-.82,0,.28],elbowL:[-1.65,0,0],shoulderR:[-.08,0,-.1]},'focused',[-.35,-.45]),
  idle:gesture({},'neutral'),
} satisfies Record<string,GestureDefinition>;
export type GestureId=keyof typeof GESTURES;
export type ActingOptions={start?:number;duration?:number;intensity?:number;look?:[number,number];blinkOffset?:number};
/** Independent masks allow callers to omit an arm when an interaction owns it. */
export function evaluateActing(id:GestureId,frame:number,fps:number,options:ActingOptions={}) {
  const t=seconds(frame,fps),local=t-(options.start??0),duration=options.duration??4;
  finite([options.start??0,options.blinkOffset??0,...(options.look??[0,0])],'Acting inputs');
  if(!Number.isFinite(duration)||duration<=.8)throw new Error('Acting duration must exceed .8 seconds');
  const intensity=options.intensity??1;if(!Number.isFinite(intensity)||intensity<0||intensity>1)throw new Error('Acting intensity must be 0..1');
  const definition=GESTURES[id];if(!definition)throw new Error('Unknown gesture');
  const envelope=ease(local/.45)*(1-ease((local-duration+.65)/.65))*intensity;
  const r={...definition.pose.rotations};
  const beat=Math.sin(local*5.3)*.65+Math.sin(local*8.1+.7)*.35;
  if(id==='talking'||id==='explaining'){
    const arm=r.shoulderR??[0,0,0];r.shoulderR=[arm[0]+beat*.12,arm[1],arm[2]+beat*.04];
    r.head=[beat*.035,Math.sin(local*1.6)*.08,0];
  }
  if(id==='waving')r.wristR=[0,0,Math.sin(local*7)*.28];
  if(id==='looking')r.head=[Math.sin(local*1.2)*.05,Math.sin(local*1.5)*.48,0];
  if(id==='listening')r.head=[.06+Math.sin(local*3.1)*.045,-.15,.04];
  if(id==='celebrating'){r.elbowL=[-.65+Math.sin(local*5)*.18,0,0];r.elbowR=[-.8+Math.sin(local*5-.5)*.18,0,0];}
  if(id==='inspecting'){r.head=[.18+Math.sin(local*2.2)*.05,Math.sin(local*1.4)*.14,0];}
  if(id==='steering'){const turn=Math.sin(local*1.6)*.14;r.shoulderL=[-.75+turn,0,.22];r.shoulderR=[-.75-turn,0,-.22];}
  if(id==='idle'){
    // Subtle organic weight shift and attentive head micro-motion so standing characters feel alive.
    r.spine=[Math.sin(t*.9)*.018,Math.sin(t*.65)*.025,Math.sin(t*.75)*.016];
    r.head=[Math.sin(t*.85+.4)*.025,Math.sin(t*.55)*.055,Math.sin(t*.7)*.02];
  }
  const breathing=(id==='exhaustion'?.035:.014)*Math.sin(t*(id==='exhaustion'?3.6:2.1));
  const layer:PoseLayer={id:'gesture',pose:{rotations:r},mask:Object.keys(r) as JointName[],weight:id==='idle'?1:envelope,mode:'override',priority:10};
  const secondary:PoseLayer={id:'breath',pose:{rotations:{chest:[breathing,0,0],neck:[Math.sin(t*1.7)*.012,0,0]}},mask:['chest','neck'],weight:1,mode:'additive',priority:20};
  const blinkTime=((t+(options.blinkOffset??0))%3.67+3.67)%3.67;
  const blink=Math.max(0,1-Math.abs(blinkTime-2.91)/.085);
  const look=options.look??definition.look;
  return {layers:[layer,secondary],expression:{mood:definition.mood,blink,look:[look[0]+.055*Math.sin(t*1.6),look[1]] as [number,number],
    mouthOpen:(id==='talking'||id==='explaining')?envelope*(.18+.5*Math.abs(beat)):0}};
}
