import type {Proportions} from './rig';
export type HairStyle = 'sweep'|'bob'|'silver'|'cropped';
export type Period = 'historical'|'modern'|'futuristic';
export const CHARACTERS = {
  engineer:{
    proportions:{height:3.54,shoulderWidth:0.94},hair:'sweep',period:'futuristic',
    palette:{skin:'#bc7955',body:'#287d86',hair:'#242537',accent:'#8fe6d1',shoe:'#253744'},
  },
  curator:{
    proportions:{height:3.28,shoulderWidth:1.10,hipWidth:0.42,torso:1.08},hair:'silver',period:'historical',
    palette:{skin:'#ddae8c',body:'#844d59',hair:'#d7c8b7',accent:'#e8b96f',shoe:'#392b34'},
  },
  student:{
    proportions:{height:2.77,headRadius:.67,upperLeg:.46,lowerLeg:.46,shoulderWidth:.82,upperArm:.47,forearm:.42},hair:'bob',period:'modern',
    palette:{skin:'#e3a875',body:'#e99047',hair:'#593a36',accent:'#fff0c2',shoe:'#27354a'},
  },
  detective:{
    proportions:{height:3.65,shoulderWidth:.81,torso:.91},hair:'cropped',period:'modern',
    palette:{skin:'#966044',body:'#586979',hair:'#28232a',accent:'#e0b475',shoe:'#2b303c'},
  },
} satisfies Record<string,{proportions:Partial<Proportions>;hair:HairStyle;period:Period;palette:Record<string,string>}>;
export type CharacterId = keyof typeof CHARACTERS;
