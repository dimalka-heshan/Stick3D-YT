import {useEffect,useMemo} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import {Color,DepthTexture, HalfFloatType, Mesh, OrthographicCamera, PlaneGeometry, Scene,
  ShaderMaterial, UnsignedByteType, Vector2,Vector3, WebGLRenderTarget} from 'three';
import {CINEMA_QUALITY} from './cinematicTimeline';
import type {Quality} from './cinematicTimeline';
import type {ShotCamera} from './camera';

export type Grade={
  exposure?:number; saturation?:number; contrast?:number; warmth?:number;
  bloom?:number; aperture?:number; vignette?:number; grain?:number;
  vibrance?:number;whiteBalance?:readonly [number,number,number];shadowTint?:string;highlightTint?:string;tintStrength?:number;
  /** Approximate camera blur vector in UV units. Supply from frame-derived motion. */
  motion?:readonly [number,number];
};
const vertex=`varying vec2 p; void main(){p=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const fragment=`
uniform sampler2D picture, depthImage;
uniform vec2 resolution, motion;
uniform float nearClip,farClip,focus,aperture,exposure,saturation,contrast,warmth,bloom,vignette,grain,tick;
uniform float vibrance,tintStrength;
uniform vec3 whiteBalance,shadowTint,highlightTint;
varying vec2 p;
vec3 sceneAt(vec2 uv){return texture2D(picture,clamp(uv,vec2(.001),vec2(.999))).rgb;}
float luma(vec3 rgb){return dot(rgb,vec3(.2126,.7152,.0722));}
vec3 glow(vec2 uv){
  vec3 rgb=sceneAt(uv);
  return rgb*smoothstep(.75,1.75,max(max(rgb.r,rgb.g),rgb.b));
}
float distanceAt(vec2 uv){
  float z=texture2D(depthImage,uv).r;
  return nearClip*farClip/(farClip-z*(farClip-nearClip));
}
vec3 filmic(vec3 c){return clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);}
void main(){
  vec3 rgb=sceneAt(p);
  if(aperture>0.){
    float z=distanceAt(p);
    float radius=min(12.,abs(z-focus)/max(z,.5)*aperture);
    if(radius>.6){
      vec3 sum=rgb*2.; float weight=2.;
      for(int i=0;i<8;i++){
        float a=float(i)*.785398;
        vec2 q=p+vec2(cos(a),sin(a))*radius/resolution;
        float w=smoothstep(.68,.95,distanceAt(q)/max(z,.075));
        sum+=sceneAt(q)*w;weight+=w;
      }
      rgb=sum/weight;
    }
  }
  if(dot(motion,motion)>0.00000001)rgb=rgb*.68+(sceneAt(p+motion)+sceneAt(p-motion))*.16;
  if(bloom>0.){
    vec3 halo=vec3(0.);
    for(int i=0;i<8;i++){
      float a=float(i)*.785398;
      halo+=glow(p+vec2(cos(a),sin(a))*22./resolution);
    }
    rgb+=halo*bloom/8.;
  }
  rgb=filmic(max(vec3(0.),rgb*exp2(exposure)*vec3(1.+warmth*.12,1.,1.-warmth*.16)));
  rgb=mix(vec3(luma(rgb)),rgb,saturation);
  float chroma=max(max(rgb.r,rgb.g),rgb.b)-min(min(rgb.r,rgb.g),rgb.b);
  rgb=mix(vec3(luma(rgb)),rgb,1.+vibrance*(1.-clamp(chroma,0.,1.)));
  rgb*=whiteBalance;
  float luminance=luma(rgb);
  rgb*=mix(vec3(1.),mix(shadowTint,highlightTint,smoothstep(.15,.85,luminance)),tintStrength);
  rgb=(rgb-.45)*contrast+.45;
  rgb*=1.-vignette*smoothstep(.32,.77,length((p-.5)*vec2(1.12,1.)));
  float noise=fract(sin(dot(floor(p*resolution)+tick,vec2(12.9898,78.233)))*43758.5453)-.5;
  gl_FragColor=vec4(clamp(rgb+noise*grain,0.,1.),1.);
  #include <colorspace_fragment>
}`;

export function CinemaPost({quality,grade,view,time}:{
  quality:Exclude<Quality,'preview'>;grade:Grade;view:ShotCamera;time:number;
}) {
  const {gl}=useThree();
  const {samples,postScale,depth,bloom,motion}=CINEMA_QUALITY[quality];
  const resources=useMemo(()=>{
    const hdr=gl.extensions.has('EXT_color_buffer_float');
    const buffer=new WebGLRenderTarget(1,1,{type:hdr?HalfFloatType:UnsignedByteType,
      samples:Math.min(samples,gl.capabilities.maxSamples)});
    if(depth)buffer.depthTexture=new DepthTexture(1,1);
    const screen=new Scene(),camera=new OrthographicCamera(-1,1,1,-1,0,1);
    const geometry=new PlaneGeometry(2,2);
    const material=new ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,depthTest:false,depthWrite:false,
      toneMapped:false,uniforms:{picture:{value:buffer.texture},depthImage:{value:buffer.depthTexture??buffer.texture},
      resolution:{value:new Vector2()},motion:{value:new Vector2()},nearClip:{value:.075},farClip:{value:120},
      focus:{value:5},aperture:{value:0},exposure:{value:0},saturation:{value:1},contrast:{value:1},
      warmth:{value:0},bloom:{value:0},vignette:{value:0},grain:{value:0},tick:{value:0},vibrance:{value:0},tintStrength:{value:0},whiteBalance:{value:new Vector3(1,1,1)},shadowTint:{value:new Color(1,1,1)},highlightTint:{value:new Color(1,1,1)}}});
    const quad=new Mesh(geometry,material);
    quad.frustumCulled=false;
    screen.add(quad);
    return {buffer,screen,camera,geometry,material,dimensions:new Vector2()};
  },[depth,gl,samples]);
  useEffect(()=>()=>{resources.buffer.dispose(); resources.geometry.dispose(); resources.material.dispose();},[resources]);
  // R3F render hook only. Every visual parameter is supplied by the Remotion timeline.
  useFrame(({gl,scene,camera})=>{
    const {buffer,material,dimensions}=resources;
    const width=Math.max(1,Math.round(gl.getDrawingBufferSize(dimensions).x*postScale));
    const height=Math.max(1,Math.round(dimensions.y*postScale));
    if(buffer.width!==width||buffer.height!==height)buffer.setSize(width,height);
    const u=material.uniforms;
    const bounded=(value:number|undefined,fallback:number,min:number,max:number)=>
      value===undefined||!Number.isFinite(value)?fallback:Math.max(min,Math.min(max,value));
    u.resolution.value.set(width,height);
    u.focus.value=view.focusDistance;
    u.nearClip.value=view.near;
    u.farClip.value=view.far;
    u.aperture.value=depth?bounded(grade.aperture,0,0,18):0;
    u.bloom.value=bloom?bounded(grade.bloom,.12,0,.55):0;
    u.motion.value.set(motion?bounded(grade.motion?.[0],0,-.008,.008):0,motion?bounded(grade.motion?.[1],0,-.008,.008):0);
    u.exposure.value=bounded(grade.exposure,-.15,-3,3);
    u.contrast.value=bounded(grade.contrast,1.03,.65,1.35);
    u.saturation.value=bounded(grade.saturation,1.05,0,1.6);
    u.warmth.value=bounded(grade.warmth,0,-1,1);
    u.vibrance.value=bounded(grade.vibrance,0,-1,1);
    u.tintStrength.value=bounded(grade.tintStrength,0,0,1);
    u.whiteBalance.value.set(...(grade.whiteBalance??[1,1,1]).map(v=>bounded(v,1,.25,2)));
    u.shadowTint.value.set(grade.shadowTint??'#ffffff');u.highlightTint.value.set(grade.highlightTint??'#ffffff');
    u.vignette.value=bounded(grade.vignette,.15,0,.5);
    u.grain.value=bounded(grade.grain,0,0,.045);
    u.tick.value=Math.floor(time*24);
    const previous=gl.getRenderTarget();
    try{
      gl.setRenderTarget(buffer);
      gl.render(scene,camera);
      gl.setRenderTarget(previous);
      gl.render(resources.screen,resources.camera);
    }finally{
      gl.setRenderTarget(previous);
    }
  },1);
  return null;
}
