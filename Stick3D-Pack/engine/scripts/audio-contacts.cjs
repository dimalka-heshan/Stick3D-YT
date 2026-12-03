// Reuse the same planted-foot evaluation as the visible animation.
const {readFileSync}=require('node:fs');
const [director,specPath]=process.argv.slice(2);
const compiled=require(director).compileProduction(JSON.parse(readFileSync(specPath,'utf8')));
const {spec}=compiled, events=[];
for(const actor of spec.actors) for(const travel of actor.travel){
  const get=time=>compiled.actorAt(actor.id,time).sample.contacts;
  let last=get(travel.start);
  for(let frame=Math.round(travel.start*spec.fps)+1;frame<travel.end*spec.fps;frame++){
    const t=frame/spec.fps, feet=get(t);
    if(spec.scenes.some(scene=>scene.start<=t&&t<scene.end&&scene.actors.includes(actor.id))){
      for(const side of ['L','R']){
        if(feet[side].planted&&!last[side].planted) events.push({t,source:`foot:${actor.id}:${side}`});
      }
    }
    last=feet;
  }
}
process.stdout.write(JSON.stringify(events.sort((a,b)=>a.t-b.t)));
