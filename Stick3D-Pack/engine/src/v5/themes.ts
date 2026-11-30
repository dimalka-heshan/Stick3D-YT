import type {SurfaceSpec} from './surfaceDefs';
import type {CharacterId} from './characterPresets';
export type VisualTheme = {
  label:string; background:string; fog:string;
  keyColor:string; fill:string; rim:string; keyIntensity:number; ambient:number;
  cast:[CharacterId,CharacterId];
  characterAccent:string;
  materials:Record<string,Partial<SurfaceSpec>>;
};
export const THEMES = {
  educational:{label:'Premium educational', background:'#bad4d5',fog:'#b5caca',keyColor:'#fff1d8',fill:'#bddcf5',rim:'#fff3d0',keyIntensity:2.8,ambient:1.12,cast:['engineer','student'],characterAccent:'#ffc16d',
    materials:{wall:{color:'#8fb5b5'},trim:{color:'#ebd8b8'},frame:{color:'#354a54'},accent:{color:'#d67a4c'},window:{color:'#8bd0d4'},glow:{color:'#a9ffe8'},ground:{color:'#b8a58c'}}},
  horror:{label:'Dark cinematic horror',background:'#232737',fog:'#354351',keyColor:'#e3b597',fill:'#7caedb',rim:'#98b5db',keyIntensity:1.9,ambient:.84,cast:['detective','curator'],characterAccent:'#e6a383',
    materials:{wall:{color:'#4c5556'},frame:{color:'#272e37'},wood:{color:'#57444b'},glow:{color:'#ffd08a'},trim:{color:'#8a8189'},stone:{color:'#535564'},ground:{color:'#49444b'},foliage:{color:'#35675f'},leaf:{color:'#435d58'}}},
  historical:{label:'Historical storytelling',background:'#eed0a8',fog:'#e6c7a7',keyColor:'#ffe1aa',fill:'#dfc7ae',rim:'#fff2c8',keyIntensity:2.75,ambient:1.06,cast:['curator','student'],characterAccent:'#f3cb88',
    materials:{wall:{color:'#c29572'},wood:{color:'#86523d'},stone:{color:'#c4aa83'},trim:{color:'#e4c396'},accent:{color:'#a95543'},roof:{color:'#925940'},window:{color:'#6f827e'},ground:{color:'#ad8d72'}}},
  comedy:{label:'Colorful comedy',background:'#f1c5a6',fog:'#e9c8af',keyColor:'#fff1d9',fill:'#ead5ed',rim:'#fff0b3',keyIntensity:2.65,ambient:1.18,cast:['student','engineer'],characterAccent:'#f6cd72',
    materials:{wall:{color:'#cf9b8e'},accent:{color:'#d98274'},cloth:{color:'#79aaa3'},frame:{color:'#537378'},trim:{color:'#ffe5ae'},ground:{color:'#c29d8a'},leaf:{color:'#89a95c'}}},
  mystery:{label:'Mystery and detective',background:'#777f9c',fog:'#858da4',keyColor:'#ffdaa6',fill:'#b1c8ff',rim:'#bbc3f9',keyIntensity:2.4,ambient:.94,cast:['detective','curator'],characterAccent:'#f1c37c',
    materials:{wall:{color:'#75798c'},wood:{color:'#765b56'},trim:{color:'#b4a193'},window:{color:'#96aeba'},glow:{color:'#ffd197'},ground:{color:'#6e7182'},frame:{color:'#3f4154'}}},
  business:{label:'Business and technology',background:'#9ebac9',fog:'#9dbac8',keyColor:'#f8e4c8',fill:'#a5d3ff',rim:'#bff9f0',keyIntensity:2.75,ambient:1.09,cast:['engineer','detective'],characterAccent:'#8ae5da',
    materials:{wall:{color:'#849ead'},frame:{color:'#384c63'},trim:{color:'#cedbe0'},metal:{color:'#829da9'},accent:{color:'#4baaac'},window:{color:'#6e9db0'},glow:{color:'#72ebda'},ground:{color:'#7a91a1'}}},
} satisfies Record<string,VisualTheme>;
export type ThemeId = keyof typeof THEMES;
