import {Vector3} from 'three';
import {compositionBounds,inspectShot,projectPoint,VERTICAL_SAFE} from './camera';
import type {ShotCamera,ScreenRect} from './camera';
import type {Vec3} from './rig';

function area(rect:ScreenRect) {
  return Math.max(0,rect.right-rect.left)*Math.max(0,rect.bottom-rect.top);
}
function overlap(a:ScreenRect,b:ScreenRect) {
  return area({left:Math.max(a.left,b.left),top:Math.max(a.top,b.top),
    right:Math.min(a.right,b.right),bottom:Math.min(a.bottom,b.bottom)});
}
const screen:ScreenRect={left:0,top:0,right:1,bottom:1};

export type CompositionSubject={points:readonly Vec3[];weight?:number};
export function measureComposition(view:ShotCamera,aspect:number,subjects:readonly CompositionSubject[],
  safe:ScreenRect=VERTICAL_SAFE.action){
  const bounds=subjects.map(subject=>compositionBounds(view,subject.points,aspect));
  const visible=bounds.flatMap((box,index)=>box?[{box,weight:subjects[index].weight??1,index}]:[]);
  const separation=visible.flatMap(({box,index},i)=>visible.slice(i+1).map(other=>({
    subjects:[index,other.index],screenOverlap:overlap(box,other.box),
  })));
  const regions={left:{...screen,right:.5},right:{...screen,left:.5},caption:VERTICAL_SAFE.caption};
  const weightedArea=(region:ScreenRect)=>visible.reduce((sum,s)=>sum+overlap(s.box,region)*s.weight,0);
  return {bounds,separation,visualWeight:{left:weightedArea(regions.left),right:weightedArea(regions.right)},
    captionClear:visible.every(s=>overlap(s.box,regions.caption)===0),
    issues:subjects.map(subject=>inspectShot(view,subject.points,aspect,[],safe))};
}

/** Distance from a projected focal point to an authored leading segment in screen fractions. */
export function leadingLineError(view:ShotCamera,aspect:number,line:readonly [Vec3,Vec3],focus:Vec3) {
  const [a,b,target]=[...line,focus].map(p=>projectPoint(view,p,aspect));
  if([a,b,target].some(p=>p.depth<=view.near||p.depth>=view.far))return Infinity;
  const dx=(b.x-a.x)*aspect,dy=b.y-a.y;
  const x=(target.x-a.x)*aspect,y=target.y-a.y;
  const length=dx*dx+dy*dy;
  const u=length===0?0:Math.max(0,Math.min(1,(x*dx+y*dy)/length));
  return Math.hypot(x-u*dx,y-u*dy);
}

export function cameraMotion(previous:ShotCamera,next:ShotCamera,dt:number) {
  if(!Number.isFinite(dt)||dt<=0)throw new Error('Camera motion requires positive dt');
  const heading=(view:ShotCamera)=>new Vector3(...view.target).sub(new Vector3(...view.position));
  return {travelPerSecond:new Vector3(...previous.position).distanceTo(new Vector3(...next.position))/dt,
    rotationRadiansPerSecond:heading(previous).angleTo(heading(next))/dt,
    zoomDegreesPerSecond:Math.abs(previous.fov-next.fov)/dt};
}
