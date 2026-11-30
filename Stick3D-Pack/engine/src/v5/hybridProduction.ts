import type {ProductionInput} from './sceneSpec';
const worlds=['rainforest','historical-city','neon-city','interior','storm','renewal'] as const;
const light=['daylight','historical','night','interior','dramatic','sunset'] as const;
const objective=['A keeper discovers a fading bioluminescent seed in the forest.','An old botanical archive reveals the seed needs a storm to awaken.','The keeper carries its light through a city losing power.','A conservatory protects the fragile seed before the return journey.','Rain and lightning recharge the seed as the keeper shelters it.','Back at the forest, its restored light reveals new growth.'];
export const HYBRID_SHORT:ProductionInput={version:1,id:'HybridShort',title:'The Last Light',context:'A keeper carries a fading living light across the city and returns it to the rain. Six connected locations, one persistent identity and hand-carried lantern.',duration:36,fps:30,quality:'cinematic',captions:false,
 actors:[{id:'keeper',profile:'engineer',position:[-.65,.025,0],yaw:.12,
  travel:[{start:1,end:3,gait:'walk',speed:.36},{start:13,end:15,gait:'walk',speed:.36}],
  gestures:[{id:'thinking',start:7,end:10,intensity:.4},{id:'fear',start:25,end:28,intensity:.32},{id:'pointing',start:30,end:32.5,intensity:.45},{id:'happiness',start:33,end:35,intensity:.45}]}],
 objects:[{id:'living-light',asset:'lantern',position:[0,0,0],anchor:'grip',orientation:'upright',heldBy:{actor:'keeper',socket:'handL'},scale:.75,practical:{color:'#a2ffc5',intensity:.45,intensityKeys:[{time:0,value:.5},{time:22,value:.08},{time:26,value:.1},{time:27,value:1.6},{time:36,value:1.2}],offset:[0,-.3,0]}}],
 scenes:worlds.map((world,i)=>({id:world,start:i*6,end:(i+1)*6,objective:objective[i],environment:'forest',customWorld:world,lighting:light[i],actors:['keeper'],objects:['living-light'],
  continuityReason:i?'The carried light and keeper continue the journey into the next location; the cut advances story time.':undefined,
  lightAdjustment:{ambient:i===2?.55:.72,exposure:i===2?-.2:-.15,fillIntensity:.7},
  grade:{saturation:1.08,vibrance:.12,contrast:1.06,warmth:i===1?.3:i===2?-.15:0,bloom:i===2?.2:.09,vignette:.12,grain:.003},
  effects:i===4?[{kind:'rain',start:24,duration:6,origin:[0,0,0],extent:[15,9,16],count:230,strength:.65,wind:[1,0,0]}]:[{kind:'motes',start:i*6,duration:6,count:32,strength:.18,origin:[0,1,0]}],
  shots:[{id:world+'-establish',start:i*6,end:i*6+3,intent:'establish',motivation:'Place the keeper and carried light within a distinct story location.',subject:{actor:'keeper',point:'body'},protect:[{actor:'keeper',point:'head'},{actor:'keeper',point:'root'}],
   camera:{keys:[{time:0,distance:13.5,yaw:.28,pitch:.10,fov:44},{time:3,distance:12.3,yaw:.18,pitch:.08}]}},
   {id:world+'-action',start:i*6+3,end:(i+1)*6,intent:i===4?'reaction':'action',motivation:'Bring the hand-carried light and the keeper reaction forward while the environment continues moving.',subject:{actor:'keeper',point:'body'},protect:[{actor:'keeper',point:'head'},{object:'living-light'}],
    camera:{keys:[{time:0,distance:9.2,yaw:-.18,pitch:.02,fov:42},{time:3,distance:8.6,yaw:-.28,pitch:.02}]}}]})),
};
