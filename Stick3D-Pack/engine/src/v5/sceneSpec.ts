import {z} from 'zod';
import {ASSETS} from './assetCatalog';
import {CHARACTERS} from './characterPresets';
import {ENVIRONMENTS} from './environments';
import {GESTURES} from './acting';
import {LIGHT_RIGS} from './cinematicLight';
import {SHOT_SIZES} from './camera';
import {COLOR_GRADING_PRESETS} from './colorGrading';

const n=z.number().finite(),time=n.nonnegative(),id=z.string().min(1).max(120);
const vec=z.tuple([n,n,n]),color=z.string().regex(/^#[0-9a-fA-F]{6}$/);
const named=<T extends Record<string,unknown>>(r:T)=>z.enum(Object.keys(r) as [Extract<keyof T,string>,...Extract<keyof T,string>[]]);
const window={start:time,end:time};
const owner=z.object({actor:id,socket:z.enum(['handL','handR','hat','chest','back'])}).strict();
const scalarKeys=z.array(z.object({time,value:n}).strict()).min(1);
const vectorKeys=z.array(z.object({time,value:vec}).strict()).min(1);
const quality=z.enum(['preview','low','medium','standard','cinema','high','cinematic','hero','ultra']);
const grade=z.object({preset:named(COLOR_GRADING_PRESETS).optional(),exposure:n.min(-3).max(3).optional(),contrast:n.min(.65).max(1.35).optional(),saturation:n.min(0).max(1.6).optional(),warmth:n.min(-1).max(1).optional(),vibrance:n.min(-1).max(1).optional(),whiteBalance:vec.optional(),shadowTint:color.optional(),highlightTint:color.optional(),tintStrength:n.min(0).max(1).optional(),bloom:n.min(0).max(.55).optional(),aperture:n.min(0).max(18).optional(),vignette:n.min(0).max(.5).optional(),grain:n.min(0).max(.045).optional(),ssao:n.min(0).max(1).optional(),godRays:n.min(0).max(1).optional(),sunScreen:z.tuple([n.min(0).max(1),n.min(0).max(1)]).optional(),haze:n.min(0).max(1).optional(),hazeColor:color.optional()}).strict();
const ref=z.union([
  z.object({actor:id,point:z.enum(['root','body','head','handL','handR']).default('body')}).strict(),
  z.object({object:id,offset:vec.optional()}).strict(),
  z.object({position:vec}).strict(),
]);
const camera=z.object({
  size:named(SHOT_SIZES).optional(),angle:z.enum(['level','low','high','shoulder','pov']).optional(),
  eye:ref.optional(),anchor:z.tuple([n.min(0).max(1),n.min(0).max(1)]).optional(),
  heading:n.optional(),handheld:n.min(0).max(.004).optional(),easing:z.enum(['linear','smooth']).optional(),autoFrame:z.boolean().optional(),
  keys:z.array(z.object({time,yaw:n.optional(),pitch:n.min(-1.42).max(1.42).optional(),
    distance:n.min(.35).optional(),fov:n.min(12).max(78).optional(),offset:vec.optional(),
    roll:n.min(-.12).max(.12).optional(),focus:n.positive().optional()}).strict()).optional(),
}).strict();
export const ProductionSchema=z.object({
  version:z.literal(1),id,title:id,context:z.string().min(1),duration:n.positive().max(600),
  fps:z.union([z.literal(30),z.literal(60)]).default(30),quality:quality.default('cinema'),
  captions:z.boolean().default(false),
  media:z.object({
    audio:z.string().min(1).regex(/^(?![\\/])(?!.*(?:^|[\\/])\.\.(?:[\\/]|$))(?!.*[:\\]).+$/).optional(),
    words:z.array(z.object({text:z.string().min(1),start:time,end:time}).strict()).optional(),
  }).strict().optional(),
  actors:z.array(z.object({id,profile:named(CHARACTERS),position:vec,yaw:n.default(0),scale:n.positive().max(3).default(1),
    appearance:z.object({period:z.enum(['historical','modern','futuristic']).optional(),body:color.optional()}).strict().optional(),
    travel:z.array(z.object({...window,gait:z.enum(['walk','fastWalk','run','sprint']),speed:n.positive(),turn:n.min(-Math.PI).max(Math.PI).default(0)}).strict()).default([]),
    gestures:z.array(z.object({...window,id:named(GESTURES),intensity:n.min(0).max(1).default(.65),
      look:z.tuple([n.min(-1).max(1),n.min(-1).max(1)]).optional()}).strict()).default([]),
    reaches:z.array(z.object({...window,side:z.enum(['L','R']),space:z.enum(['actor','world']).default('actor'),
      keys:vectorKeys.optional(),concept:id.optional(),ramp:n.positive().default(.7)}).strict()).default([]),
  }).strict()).min(1),
  objects:z.array(z.object({id,asset:named(ASSETS),position:vec,rotation:vec.default([0,0,0]),scale:n.positive().max(20).default(1),
    anchor:id.default('base'),orientation:z.enum(['socket','upright']).default('socket'),heldBy:owner.optional(),ownership:z.array(z.object({time,owner:owner.optional()}).strict()).default([]),
    supportY:n.optional(),supportObject:id.optional(),solid:z.boolean().default(false),
    materials:z.record(z.object({color:color.optional(),roughness:n.min(0).max(1).optional(),metalness:n.min(0).max(1).optional(),emission:n.nonnegative().max(8).optional()}).strict()).optional(),
    practical:z.object({color,intensity:n.nonnegative().max(20),intensityKeys:scalarKeys.optional(),offset:vec.default([0,-.3,0])}).strict().optional(),
  }).strict()).default([]),
  scenes:z.array(z.object({id,...window,objective:z.string().min(1),environment:named(ENVIRONMENTS),lighting:named(LIGHT_RIGS),
    actors:z.array(id).min(1),objects:z.array(id).default([]),lightingTo:named(LIGHT_RIGS).optional(),quality:quality.optional(),grade:grade.optional(),customWorld:id.optional(),sky:z.enum(['auto','clear','golden','sunset','night','storm','overcast','neon','underwater','space','none']).optional(),
    setMaterials:z.record(z.object({color:color.optional(),roughness:n.min(0).max(1).optional(),normalScale:n.min(0).max(1).optional()}).strict()).optional(),
    hybrid:z.object({hdri:id.optional(),floor:z.object({texture:id,position:vec,size:z.tuple([n.positive(),n.positive()]),repeat:z.tuple([n.positive(),n.positive()]),tint:color.optional(),replace:z.boolean().default(false)}).strict().optional(),
      models:z.array(z.object({asset:id,position:vec,height:n.positive(),yaw:n.default(0),supportY:n.default(0)}).strict()).max(16).default([])}).strict().optional(),
    lightAdjustment:z.object({keyOffset:vec.optional(),fillIntensity:n.min(0).max(4).optional(),ambient:n.min(0).max(3).optional(),exposure:n.min(-3).max(3).optional()}).strict().optional(),
    obstacles:z.array(z.object({id,min:vec,max:vec,camera:z.boolean().default(true)}).strict()).default([]),
    effects:z.array(z.object({kind:z.enum(['rain','snow','mist','dust','fire','smoke','sparks','splash','debris','wind','impact','motes','embers','magic','shockwave','wake','caustics','lensGlint']),
      start:time,duration:n.positive(),origin:vec.default([0,0,0]),extent:vec.default([8,5,10]),count:n.int().min(0).max(1200).default(64),
      strength:n.min(0).max(1).default(.5),seed:n.int().default(19),wind:vec.default([0,0,0])}).strict()).default([]),
    concepts:z.array(z.object({id,kind:z.literal('circuit'),position:vec,scale:n.positive().default(1),switch:scalarKeys}).strict()).default([]),
    shots:z.array(z.object({id,...window,intent:z.enum(['establish','action','detail','reaction','suspense','reveal']),
      motivation:z.string().min(1),subject:ref,protect:z.array(ref).min(1),focus:ref.optional(),camera:camera.optional(),
      transition:z.object({kind:z.enum(['cut','match','dissolve','camera','occlusion','zoom','fade']),duration:time}).strict().default({kind:'cut',duration:0}),
      axisBreakReason:z.string().min(1).optional(),
    }).strict()).min(1),continuityReason:z.string().min(1).optional(),
  }).strict()).min(1),
  continuity:z.object({maxRootSpeed:n.positive().default(8),maxPropSpeed:n.positive().default(10),
    axis:z.tuple([vec,vec]).optional()}).strict().default({}),
  extensions:z.record(z.unknown()).optional(),
}).strict();
export type Production=z.infer<typeof ProductionSchema>;
export type ProductionInput=z.input<typeof ProductionSchema>;
export type StoryShot=Production['scenes'][number]['shots'][number];
export type StoryScene=Production['scenes'][number];
export type TargetRef=z.infer<typeof ref>;
export type SpecIssue={path:string;code:string;message:string};
export type ParseResult={ok:true;spec:Production;issues:SpecIssue[]}|{ok:false;issues:SpecIssue[]};

/** Strict ingestion boundary for AI-authored or stored JSON. Never replace a missing asset. */
export function parseProduction(input:unknown):ParseResult {
  const parsed=ProductionSchema.safeParse(input);
  if(!parsed.success)return {ok:false,issues:parsed.error.issues.map(i=>({path:i.path.join('.'),code:'schema',message:i.message}))};
  const p=parsed.data,issues:SpecIssue[]=[];
  const issue=(path:string,message:string)=>issues.push({path,code:'contract',message});
  if(p.captions&&!p.media?.words?.length)issue('media.words','Captions require real aligned word timings');
  p.media?.words?.forEach((w,i)=>{
    if(w.end<=w.start||w.end>p.duration||i>0&&w.start<p.media!.words![i-1].end)
      issue('media.words.'+i,'Word windows must be ordered, nonoverlapping and inside production duration');
  });
  const unique=(items:{id:string}[],path:string)=>{const seen=new Set<string>();items.forEach((v,i)=>{
    if(seen.has(v.id))issue(path+'.'+i+'.id','Duplicate identity '+v.id);seen.add(v.id);});};
  unique(p.actors,'actors');unique(p.objects,'objects');unique(p.scenes,'scenes');
  unique(p.scenes.flatMap(s=>s.concepts),'concepts');
  unique(p.scenes.flatMap(s=>s.shots),'shots');
  const actors=new Map(p.actors.map(a=>[a.id,a])),objects=new Map(p.objects.map(o=>[o.id,o]));
  const validRef=(r:TargetRef,path:string,scene?:StoryScene)=>{
    if('actor'in r&&(!actors.has(r.actor)||(scene&&!scene.actors.includes(r.actor))))issue(path,'Unknown or absent actor '+r.actor);
    if('object'in r&&(!objects.has(r.object)||(scene&&!scene.objects.includes(r.object))))issue(path,'Unknown or absent object '+r.object);
  };
  const keys=(k:{time:number}[],path:string)=>k.forEach((v,i)=>{if(i&&v.time<=k[i-1].time)issue(path+'.'+i,'Keys must be strictly increasing');});
  const windows=(w:{start:number;end:number}[],path:string,min:number,lo=0,hi=p.duration,contiguous=false)=>{
    w.forEach((v,i)=>{
      if(v.start<lo||v.end>hi||v.end-v.start<min-1e-8)issue(path+'.'+i,'Invalid duration or timeline bounds');
      if(i&&v.start<w[i-1].end-1e-8)issue(path+'.'+i,'Overlapping windows');
      if(contiguous&&Math.abs(v.start-(i?w[i-1].end:lo))>1e-8)issue(path+'.'+i,'Timeline gap');
      if(Math.abs(v.start*p.fps-Math.round(v.start*p.fps))>1e-6||Math.abs(v.end*p.fps-Math.round(v.end*p.fps))>1e-6)
        issue(path+'.'+i,'Window boundaries must land on output frames');
    });
    if(contiguous&&Math.abs((w.at(-1)?.end??lo)-hi)>1e-8)issue(path,'Timeline does not reach its end');
  };
  if(Math.abs(p.duration*p.fps-Math.round(p.duration*p.fps))>1e-6)issue('duration','Duration must contain whole frames');
  p.actors.forEach((a,i)=>{
    windows(a.travel,'actors.'+i+'.travel',1);windows(a.gestures,'actors.'+i+'.gestures',.81);
    for(const side of ['L','R'])windows(a.reaches.filter(r=>r.side===side),'actors.'+i+'.reaches.'+side,.2);
    a.reaches.forEach((r,j)=>{keys(r.keys??[],'actors.'+i+'.reaches.'+j+'.keys');
      if(Boolean(r.keys)===Boolean(r.concept))issue('actors.'+i+'.reaches.'+j,'Supply keys or a concept handle, exclusively');
      if(r.concept&&!p.scenes.some(s=>s.actors.includes(a.id)&&s.start<=r.start&&s.end>=r.end&&s.concepts.some(c=>c.id===r.concept)))
        issue('actors.'+i+'.reaches.'+j,'Concept contact must exist in the same scene throughout the reach');
      if(r.ramp*2>r.end-r.start)issue('actors.'+i+'.reaches.'+j,'Reach ramps overlap');
      if(r.keys?.some(k=>k.time<r.start||k.time>r.end))issue('actors.'+i+'.reaches.'+j,'Reach keys must lie in its window');
    });
  });
  p.objects.forEach((o,i)=>{
    const path='objects.'+i;
    if(!Object.hasOwn(ASSETS[o.asset].sockets,o.anchor))issue(path+'.anchor','Missing asset socket '+o.anchor);
    keys(o.practical?.intensityKeys??[],path+'.practical.intensityKeys');
    if(o.practical?.intensityKeys?.some(k=>k.time>p.duration||k.value<0||k.value>20))issue(path+'.practical.intensityKeys','Practical intensity keys outside duration or intensity range');
    const slots=new Set(ASSETS[o.asset].parts.map(p=>p.material));
    Object.keys(o.materials??{}).forEach(slot=>{if(!slots.has(slot))issue(path+'.materials.'+slot,'Unknown material slot for '+o.asset);});
    if(o.heldBy&&o.ownership[0]?.time===0)issue(path+'.ownership.0','heldBy already defines ownership at time zero');
    if(o.supportObject&&!objects.has(o.supportObject))issue(path+'.supportObject','Unknown supporting object');
    const owners=[...(o.heldBy?[o.heldBy]:[]),...o.ownership.flatMap(e=>e.owner?[e.owner]:[])];
    owners.forEach(owner=>{if(!actors.has(owner.actor))issue(path,'Unknown attachment actor '+owner.actor);});
    keys(o.ownership,path+'.ownership');
    o.ownership.forEach(e=>{if(e.time>=p.duration)issue(path,'Ownership event outside production');});
  });
  windows(p.scenes,'scenes',1,0,p.duration,true);
  p.scenes.forEach((s,i)=>{
    const path='scenes.'+i;unique(s.shots,path+'.shots');unique(s.concepts,path+'.concepts');
    s.actors.forEach(a=>{if(!actors.has(a))issue(path+'.actors','Unknown actor '+a);});
    s.objects.forEach(o=>{if(!objects.has(o))issue(path+'.objects','Unknown object '+o);});
    if(new Set(s.actors).size!==s.actors.length||new Set(s.objects).size!==s.objects.length)issue(path,'Repeated scene entity');
    if(i&&!s.continuityReason&&(s.environment!==p.scenes[i-1].environment||
      JSON.stringify(s.actors)!==JSON.stringify(p.scenes[i-1].actors)||JSON.stringify(s.objects)!==JSON.stringify(p.scenes[i-1].objects)||
      s.lighting!==(p.scenes[i-1].lightingTo??p.scenes[i-1].lighting)))
      issue(path+'.continuityReason','Set, cast, objects or lighting change needs a visible story justification');
    windows(s.shots,path+'.shots',1/p.fps,s.start,s.end,true);
    s.shots.forEach((shot,j)=>{
      const at=path+'.shots.'+j;
      [shot.subject,...shot.protect,...(shot.focus?[shot.focus]:[]),...(shot.camera?.eye?[shot.camera.eye]:[])].forEach(r=>validRef(r,at,s));
      keys(shot.camera?.keys??[],at+'.camera.keys');
      if(shot.camera?.keys?.some(k=>k.time>shot.end-shot.start))issue(at,'Camera keys use shot-local seconds');
      if(['pov','shoulder'].includes(shot.camera?.angle??'')&&!shot.camera?.eye)issue(at,'This angle requires an eye target');
      const tr=shot.transition;
      if(tr.duration>shot.end-shot.start||(!j&&!i&&tr.duration>0)||(['cut','match'].includes(tr.kind)&&tr.duration!==0)||
        (!['cut','match'].includes(tr.kind)&&tr.duration===0))issue(at+'.transition','Invalid transition window');
    });
    s.obstacles.forEach((b,j)=>{if(b.min.some((v,k)=>v>b.max[k]))issue(path+'.obstacles.'+j,'Inverted collision box');});
    s.hybrid?.models.forEach((m,j)=>{if(Math.abs(m.position[1]-m.supportY)>.07)issue(path+'.hybrid.models.'+j,'Model base must meet the declared support height');});
    s.effects.forEach((e,j)=>{if(e.start<s.start||e.start+e.duration>s.end||e.extent.some(v=>v<=0))issue(path+'.effects.'+j,'Effect exceeds scene or has invalid extent');});
    s.concepts.forEach((c,j)=>{keys(c.switch,path+'.concepts.'+j+'.switch');
      if(c.switch.some(k=>k.value<0||k.value>1||k.time<s.start||k.time>s.end))issue(path+'.concepts.'+j,'Switch values must be 0..1 within scene');
    });
  });
  return issues.length?{ok:false,issues}:{ok:true,spec:p,issues};
}

