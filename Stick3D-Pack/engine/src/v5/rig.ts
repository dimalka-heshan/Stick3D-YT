import {Euler, Matrix4, Quaternion, Vector3} from 'three';

export type Vec3 = [number, number, number];
export type JointName = 'root' | 'pelvis' | 'spine' | 'chest' | 'neck' | 'head' |
  'shoulderL' | 'elbowL' | 'wristL' | 'shoulderR' | 'elbowR' | 'wristR' |
  'hipL' | 'kneeL' | 'ankleL' | 'hipR' | 'kneeR' | 'ankleR';
export type Joint = {name: JointName; parent: JointName | null; offset: Vec3; min: Vec3; max: Vec3};
export type Proportions = {height: number; upperLeg: number; lowerLeg: number; torso: number;
  neck: number; headRadius: number; shoulderWidth: number; hipWidth: number; upperArm: number; forearm: number; footHeight: number};
export type Pose = {rotations?: Partial<Record<JointName, Vec3>>; rootOffset?: Vec3};
export type Transform = {position?: Vec3; rotation?: Vec3; scale?: number};
export type Socket = {joint: JointName; offset?: Vec3; rotation?: Vec3};
export type Rig = {joints: Joint[]; proportions: Proportions; sockets: Record<string, Socket>};
export type Evaluation = {world: Record<JointName, Matrix4>; positions: Record<JointName, Vec3>; rotations: Record<JointName, Vec3>};
export const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));
export function finite(v: readonly number[], label: string) {
  if (!v.every(Number.isFinite)) throw new Error(`${label} must contain finite numbers`);
}
export function transformMatrix({position = [0,0,0], rotation = [0,0,0], scale = 1}: Transform = {}): Matrix4 {
  finite([...position, ...rotation, scale], 'Transform');
  if (scale <= 0) throw new Error('Scale must be positive and uniform');
  return new Matrix4().compose(new Vector3(...position), new Quaternion().setFromEuler(new Euler(...rotation)), new Vector3(scale, scale, scale));
}

/** Length overrides are ratios in the default rig's units; all are normalized to height. */
export function createRig(options: Partial<Proportions> = {}): Rig {
  const p: Proportions = {height:3.6, upperLeg:0.58, lowerLeg:0.58, torso:0.98, neck:0.15,
    headRadius:0.6, shoulderWidth:0.92, hipWidth:0.38, upperArm:0.57, forearm:0.51, footHeight:0.09, ...options};
  for (const [key, value] of Object.entries(p)) if (!Number.isFinite(value) || value <= 0) throw new Error(`Invalid proportion: ${key}`);
  const ratio = p.height / (p.footHeight + p.upperLeg + p.lowerLeg + p.torso + p.neck + 2*p.headRadius);
  for (const key of Object.keys(p) as (keyof Proportions)[]) if (key !== 'height') p[key] *= ratio;
  const joints: Joint[] = [];
  const add = (name: JointName, parent: JointName|null, offset: Vec3, min: Vec3 = [-Math.PI,-Math.PI,-Math.PI], max: Vec3 = [Math.PI,Math.PI,Math.PI]) => joints.push({name,parent,offset,min,max});
  add('root',null,[0,0,0]);
  add('pelvis','root',[0,p.footHeight+p.upperLeg+p.lowerLeg,0],[-0.6,-0.8,-0.5],[0.6,0.8,0.5]);
  add('spine','pelvis',[0,p.torso*0.45,0],[-0.5,-0.6,-0.4],[0.5,0.6,0.4]);
  add('chest','spine',[0,p.torso*0.55,0],[-0.5,-0.6,-0.5],[0.5,0.6,0.5]);
  add('neck','chest',[0,p.neck,0],[-0.5,-0.7,-0.4],[0.5,0.7,0.4]);
  add('head','neck',[0,p.headRadius,0],[-0.5,-0.8,-0.5],[0.5,0.8,0.5]);
  for(const side of ['L','R'] as const){
    const s = side === 'L' ? 1 : -1;
    add(`shoulder${side}`,'chest',[s*p.shoulderWidth/2,-0.05*p.height,0]);
    add(`elbow${side}`,`shoulder${side}`,[0,-p.upperArm,0],[-2.65,0,0],[0,0,0]);
    add(`wrist${side}`,`elbow${side}`,[0,-p.forearm,0],[-1.4,-1.4,-1.6],[1.4,1.4,1.6]);
    add(`hip${side}`,'pelvis',[s*p.hipWidth/2,0,0],[-1.8,-0.6,-0.7],[0.6,0.6,0.7]);
    add(`knee${side}`,`hip${side}`,[0,-p.upperLeg,0],[0,0,0],[2.6,0,0]);
    add(`ankle${side}`,`knee${side}`,[0,-p.lowerLeg,0],[-1,-0.5,-0.4],[1,0.5,0.4]);
  }
  return {joints, proportions:p, sockets:{handL:{joint:'wristL'}, handR:{joint:'wristR'},
    footL:{joint:'ankleL',offset:[0,-p.footHeight,0]}, footR:{joint:'ankleR',offset:[0,-p.footHeight,0]},
    hat:{joint:'head',offset:[0,p.headRadius,0]}, chest:{joint:'chest',offset:[0,-p.torso*0.3,p.height*0.09]}, back:{joint:'chest',offset:[0,-p.torso*0.3,-p.height*0.1]}}};
}

export function evaluateRig(rig: Rig, pose: Pose = {}, transform: Transform = {}): Evaluation {
  const world = {} as Evaluation['world'], positions = {} as Evaluation['positions'], rotations = {} as Evaluation['rotations'];
  const base = transformMatrix(transform);
  for(const j of rig.joints){
    const requested = pose.rotations?.[j.name] ?? [0,0,0]; finite(requested, j.name);
    const rotation = requested.map((x,i)=>clamp(x,j.min[i],j.max[i])) as Vec3;
    const offset: Vec3 = j.name === 'root' ? j.offset.map((x,i)=>x+(pose.rootOffset?.[i] ?? 0)) as Vec3 : j.offset;
    const local = transformMatrix({position:offset,rotation});
    if(j.parent && !world[j.parent]) throw new Error(`Parent must precede child: ${j.name}`);
    world[j.name] = new Matrix4().multiplyMatrices(j.parent ? world[j.parent] : base,local);
    positions[j.name] = new Vector3().setFromMatrixPosition(world[j.name]).toArray(); rotations[j.name] = rotation;
  }
  return {world,positions,rotations};
}
export function socketMatrix(rig: Rig, evaluation: Evaluation, socket: string | Socket): Matrix4 {
  const s = typeof socket === 'string' ? rig.sockets[socket] : socket;
  if(!s || !evaluation.world[s.joint]) throw new Error(`Unknown socket: ${String(socket)}`);
  return evaluation.world[s.joint].clone().multiply(transformMatrix({position:s.offset,rotation:s.rotation}));
}
export const localToWorld = (matrix: Matrix4, point: Vec3): Vec3 => new Vector3(...point).applyMatrix4(matrix).toArray();
export const worldToLocal = (matrix: Matrix4, point: Vec3): Vec3 => localToWorld(matrix.clone().invert(),point);
