import {curve} from './motionCore';
import type {Vec3} from './rig';
/** Stylized low-voltage circuit: the contact must close before charge markers and bulb activate. */
export function circuitState(keys:readonly {time:number;value:number}[],time:number){
  const closure=curve(keys,time),angle=(1-closure)*.95;
  const handle:Vec3=[-.5+.65*Math.cos(angle),1.8+.65*Math.sin(angle),.14];
  return {closure,angle,handle,powered:closure>=.995};
}

