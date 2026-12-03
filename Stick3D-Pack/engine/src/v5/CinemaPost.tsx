import {useEffect,useMemo} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import {Color,DepthTexture, HalfFloatType, Mesh, OrthographicCamera, PlaneGeometry, Scene,
  ShaderMaterial, UnsignedByteType, Vector2,Vector3, WebGLRenderTarget} from 'three';
import {CINEMA_QUALITY} from './cinematicTimeline';
import type {Quality} from './cinematicTimeline';
import type {ShotCamera} from './camera';
import type {Grade} from './colorGrading';
export type {Grade};
const vertex=`varying vec2 p; void main(){p=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const bloomExtract=`uniform sampler2D source;uniform vec2 texel;varying vec2 p;void main(){
 vec3 sum=vec3(0.);
 for(int y=0;y<4;y++)for(int x=0;x<4;x++){
  vec3 c=texture2D(source,p+(vec2(float(x),float(y))-1.5)*texel).rgb;
  float peak=max(c.r,max(c.g,c.b));sum+=c*smoothstep(.9,1.65,peak);
 }
 gl_FragColor=vec4(sum/16.,1.);
}`;
const bloomBlur=`uniform sampler2D source;uniform vec2 direction;varying vec2 p;void main(){
 vec3 c=texture2D(source,p).rgb*.227027;
 c+=(texture2D(source,p+direction).rgb+texture2D(source,p-direction).rgb)*.194595;
 c+=(texture2D(source,p+direction*2.).rgb+texture2D(source,p-direction*2.).rgb)*.121622;
 c+=(texture2D(source,p+direction*3.).rgb+texture2D(source,p-direction*3.).rgb)*.054054;
 c+=(texture2D(source,p+direction*4.).rgb+texture2D(source,p-direction*4.).rgb)*.016216;
 gl_FragColor=vec4(c,1.);
}`;
const fragment=`
uniform sampler2D picture, depthImage, bloomImage;
uniform vec2 resolution, motion, sunScreen;
uniform float nearClip,farClip,focus,aperture,exposure,saturation,contrast,warmth,bloom,vignette,grain,tick;
uniform float vibrance,tintStrength,ssao,godRays,haze,fxaa;
uniform vec3 whiteBalance,shadowTint,highlightTint,hazeColor;
varying vec2 p;
vec3 sceneAt(vec2 uv){return texture2D(picture,clamp(uv,vec2(.001),vec2(.999))).rgb;}
float luma(vec3 rgb){return dot(rgb,vec3(.2126,.7152,.0722));}
vec3 glow(vec2 uv){
  vec3 rgb=sceneAt(uv);
  float peak=max(max(rgb.r,rgb.g),rgb.b);
  return rgb*smoothstep(.72,1.65,peak);
}
float distanceAt(vec2 uv){
  float z=texture2D(depthImage,clamp(uv,vec2(.001),vec2(.999))).r;
  return nearClip*farClip/(farClip-z*(farClip-nearClip));
}
vec3 filmic(vec3 c){return clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);}
void main(){
  vec3 rgb=sceneAt(p);
  float centerZ=distanceAt(p);
  vec2 px=1./resolution;

  // Lightweight luminance-guided edge smoothing when enabled
  if(fxaa>.5){
    float lc=luma(rgb);
    float ln=luma(sceneAt(p+vec2(0.,px.y)));
    float ls=luma(sceneAt(p-vec2(0.,px.y)));
    float le=luma(sceneAt(p+vec2(px.x,0.)));
    float lw=luma(sceneAt(p-vec2(px.x,0.)));
    float edge=max(max(abs(ln-lc),abs(ls-lc)),max(abs(le-lc),abs(lw-lc)));
    if(edge>.08){
      vec3 avg=(sceneAt(p+vec2(px.x,0.))+sceneAt(p-vec2(px.x,0.))+sceneAt(p+vec2(0.,px.y))+sceneAt(p-vec2(0.,px.y)))*.25;
      rgb=mix(rgb,avg,smoothstep(.08,.35,edge)*.38);
    }
  }

  // Depth-of-field bokeh approximation
  if(aperture>0.){
    float radius=min(12.,abs(centerZ-focus)/max(centerZ,.5)*aperture);
    if(radius>.6){
      vec3 sum=rgb*2.; float weight=2.;
      for(int i=0;i<8;i++){
        float a=float(i)*.785398;
        vec2 q=p+vec2(cos(a),sin(a))*radius*px;
        float w=smoothstep(.68,.95,distanceAt(q)/max(centerZ,.075));
        sum+=sceneAt(q)*w;weight+=w;
      }
      rgb=sum/weight;
    }
  }

  // Depth-buffer screen-space ambient occlusion (bilateral crevice darkening)
  if(ssao>0. && centerZ<farClip*.92){
    float occ=0.;
    float sampleRadius=clamp(28./max(centerZ,1.2),3.,16.);
    for(int i=0;i<8;i++){
      float a=float(i)*.785398+.39;
      float r=(0.45+0.55*mod(float(i),2.))*sampleRadius;
      vec2 q=p+vec2(cos(a),sin(a))*r*px;
      float nz=distanceAt(q);
      float dz=centerZ-nz;
      float rangeCheck=1.-smoothstep(.15,1.35,abs(dz));
      occ+=smoothstep(.025,.28,dz)*rangeCheck;
    }
    float ao=1.-clamp(occ/8.,0.,1.)*ssao*.82;
    rgb*=ao;
  }

  if(dot(motion,motion)>0.00000001)rgb=rgb*.68+(sceneAt(p+motion)+sceneAt(p-motion))*.16;

  // Low-resolution separable Gaussian bloom avoids duplicated images of small emitters.
  if(bloom>0.)rgb+=texture2D(bloomImage,p).rgb*bloom;

  // Aerial perspective / exponential height-distance haze
  if(haze>0.){
    float distFactor=smoothstep(14.,75.,centerZ);
    rgb=mix(rgb,hazeColor,distFactor*haze*.55);
  }

  // Screen-space radial volumetric light scattering (god-rays)
  if(godRays>0.){
    vec2 delta=(sunScreen-p)*.08;
    vec2 uv=p;
    vec3 rays=vec3(0.);
    float decay=1.;
    for(int i=0;i<10;i++){
      uv+=delta;
      float sz=distanceAt(uv);
      float skyMask=smoothstep(farClip*.35,farClip*.82,sz);
      rays+=sceneAt(uv)*skyMask*decay;
      decay*=.84;
    }
    float falloff=1.-smoothstep(.05,1.1,length(p-sunScreen));
    rgb+=rays*(godRays*.065*falloff);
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
  const q=CINEMA_QUALITY[quality];
  const {samples,postScale,depth,bloom,motion}=q;
  const resources=useMemo(()=>{
    const hdr=gl.extensions.has('EXT_color_buffer_float');
    const buffer=new WebGLRenderTarget(1,1,{type:hdr?HalfFloatType:UnsignedByteType,
      samples:Math.min(samples,gl.capabilities.maxSamples)});
    const haloA=new WebGLRenderTarget(1,1,{type:hdr?HalfFloatType:UnsignedByteType,depthBuffer:false});
    const haloB=haloA.clone();
    const extract=new ShaderMaterial({vertexShader:vertex,fragmentShader:bloomExtract,depthTest:false,depthWrite:false,toneMapped:false,uniforms:{source:{value:buffer.texture},texel:{value:new Vector2()}}});
    const blur=new ShaderMaterial({vertexShader:vertex,fragmentShader:bloomBlur,depthTest:false,depthWrite:false,toneMapped:false,uniforms:{source:{value:haloA.texture},direction:{value:new Vector2()}}});
    if(depth)buffer.depthTexture=new DepthTexture(1,1);
    const screen=new Scene(),camera=new OrthographicCamera(-1,1,1,-1,0,1);
    const geometry=new PlaneGeometry(2,2);
    const material=new ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,depthTest:false,depthWrite:false,
      toneMapped:false,uniforms:{picture:{value:buffer.texture},depthImage:{value:buffer.depthTexture??buffer.texture},bloomImage:{value:haloA.texture},
      resolution:{value:new Vector2()},motion:{value:new Vector2()},sunScreen:{value:new Vector2(.5,.2)},
      nearClip:{value:.075},farClip:{value:120},
      focus:{value:5},aperture:{value:0},exposure:{value:0},saturation:{value:1},contrast:{value:1},
      warmth:{value:0},bloom:{value:0},vignette:{value:0},grain:{value:0},tick:{value:0},vibrance:{value:0},tintStrength:{value:0},
      ssao:{value:0},godRays:{value:0},haze:{value:0},fxaa:{value:0},
      whiteBalance:{value:new Vector3(1,1,1)},shadowTint:{value:new Color(1,1,1)},highlightTint:{value:new Color(1,1,1)},hazeColor:{value:new Color(.7,.8,.9)}}});
    const quad=new Mesh(geometry,material);
    quad.frustumCulled=false;
    screen.add(quad);
    return {buffer,screen,camera,geometry,material,quad,haloA,haloB,extract,blur,dimensions:new Vector2()};
  },[depth,gl,samples]);
  useEffect(()=>()=>{resources.buffer.dispose();resources.haloA.dispose();resources.haloB.dispose();resources.extract.dispose();resources.blur.dispose(); resources.geometry.dispose(); resources.material.dispose();},[resources]);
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
    u.sunScreen.value.set(bounded(grade.sunScreen?.[0],.5,0,1),bounded(grade.sunScreen?.[1],.22,0,1));
    u.ssao.value=depth?bounded(grade.ssao,q.ssao??(quality==='hero'||quality==='cinematic'?.28:quality==='ultra'?.38:0),0,1):0;
    u.godRays.value=depth&&(q.godRays??(quality==='hero'||quality==='cinematic'||quality==='ultra'))?bounded(grade.godRays,0,0,1):0;
    u.haze.value=depth?bounded(grade.haze,0,0,1):0;
    u.fxaa.value=(q.fxaa||samples<4)?1:0;
    u.exposure.value=bounded(grade.exposure,-.15,-3,3);
    u.contrast.value=bounded(grade.contrast,1.03,.65,1.35);
    u.saturation.value=bounded(grade.saturation,1.05,0,1.6);
    u.warmth.value=bounded(grade.warmth,0,-1,1);
    u.vibrance.value=bounded(grade.vibrance,0,-1,1);
    u.tintStrength.value=bounded(grade.tintStrength,0,0,1);
    u.whiteBalance.value.set(...(grade.whiteBalance??[1,1,1]).map(v=>bounded(v,1,.25,2)));
    u.shadowTint.value.set(grade.shadowTint??'#ffffff');u.highlightTint.value.set(grade.highlightTint??'#ffffff');
    u.hazeColor.value.set(grade.hazeColor??'#8eb2c9');
    u.vignette.value=bounded(grade.vignette,.15,0,.5);
    u.grain.value=bounded(grade.grain,0,0,.045);
    u.tick.value=Math.floor(time*24);
    const previous=gl.getRenderTarget();
    try{
      gl.setRenderTarget(buffer);
      gl.render(scene,camera);
      if(u.bloom.value>0){
        const {haloA,haloB,quad,extract,blur}=resources;
        const w=Math.max(1,Math.ceil(width/4)),h=Math.max(1,Math.ceil(height/4));
        if(haloA.width!==w||haloA.height!==h){haloA.setSize(w,h);haloB.setSize(w,h);}
        extract.uniforms.texel.value.set(1/width,1/height);
        quad.material=extract;gl.setRenderTarget(haloA);gl.render(resources.screen,resources.camera);
        quad.material=blur;blur.uniforms.source.value=haloA.texture;blur.uniforms.direction.value.set(1/w,0);
        gl.setRenderTarget(haloB);gl.render(resources.screen,resources.camera);
        blur.uniforms.source.value=haloB.texture;blur.uniforms.direction.value.set(0,1/h);
        gl.setRenderTarget(haloA);gl.render(resources.screen,resources.camera);
        quad.material=material;
      }
      gl.setRenderTarget(previous);
      gl.render(resources.screen,resources.camera);
    }finally{
      resources.quad.material=material;
      gl.setRenderTarget(previous);
    }
  },1);
  return null;
}
