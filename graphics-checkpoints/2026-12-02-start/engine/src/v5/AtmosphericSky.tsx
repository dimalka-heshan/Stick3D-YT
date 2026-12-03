import React, {useEffect, useMemo} from 'react';
import {BackSide, Color, ShaderMaterial, Vector3} from 'three';
import type {LightRig} from './cinematicLight';

export type SkyMode = 'auto'|'clear'|'golden'|'sunset'|'night'|'storm'|'overcast'|'neon'|'underwater'|'space'|'none';

const skyVertex = `
varying vec3 vWorldDir;
varying vec2 vUv;
void main() {
  vUv = uv;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldDir = normalize(position);
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

const skyFragment = `
uniform vec3 uZenith;
uniform vec3 uHorizon;
uniform vec3 uGround;
uniform vec3 uSunColor;
uniform vec3 uSunDir;
uniform float uTime;
uniform float uCloudDensity;
uniform float uStars;
uniform float uSunIntensity;
uniform float uUnderwater;
varying vec3 vWorldDir;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = p * 2.07 + vec2(17.1, 9.3);
    a *= 0.5;
  }
  return v;
}

void main() {
  vec3 dir = normalize(vWorldDir);
  float h = dir.y;
  float upMask = smoothstep(0.0, 0.72, max(h, 0.0));
  float downMask = smoothstep(0.0, -0.35, min(h, 0.0));

  // Atmospheric Rayleigh/horizon gradient
  vec3 sky = mix(uHorizon, uZenith, pow(upMask, 0.65));
  sky = mix(sky, uGround, downMask);

  // Mie scattering halo + solar/lunar disc
  float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
  float mie = pow(sunDot, 7.0) * 0.42 + pow(sunDot, 48.0) * 0.55;
  float disc = smoothstep(0.9988, 0.9997, sunDot);
  sky += uSunColor * (mie * uSunIntensity + disc * 2.2 * uSunIntensity) * smoothstep(-0.08, 0.12, h);

  // Procedural multi-octave clouds above horizon
  if (uCloudDensity > 0.01 && h > 0.02) {
    vec2 cloudUv = dir.xz / (h + 0.18) * 1.45 + vec2(uTime * 0.015, uTime * 0.006);
    float c = fbm(cloudUv);
    float coverage = smoothstep(1.0 - uCloudDensity, 1.0 - uCloudDensity * 0.35, c);
    float cloudEdge = smoothstep(0.02, 0.22, h);
    vec3 cloudLight = mix(uHorizon * 0.85, uSunColor * 1.15, pow(sunDot, 3.0) * 0.75 + 0.25);
    sky = mix(sky, cloudLight, coverage * cloudEdge * 0.72);
  }

  // Deterministic starfield for night / space
  if (uStars > 0.01 && h > -0.1) {
    vec2 grid = floor(dir.xz / max(0.15, abs(dir.y) + 0.25) * 110.0 + dir.xy * 65.0);
    float s = hash(grid);
    float twinkle = 0.7 + 0.3 * sin(uTime * 2.3 + s * 40.0);
    float starMask = step(0.9935, s) * twinkle * smoothstep(0.0, 0.25, h + (uStars > 0.8 ? 0.3 : 0.0));
    sky += vec3(0.88, 0.94, 1.0) * starMask * uStars * 1.6;
  }

  // Underwater depth light rays
  if (uUnderwater > 0.5) {
    float shaft = fbm(dir.xz * 6.0 + vec2(uTime * 0.08, 0.0));
    sky += vec3(0.22, 0.75, 0.82) * pow(max(0.0, h), 1.6) * shaft * 0.55;
  }

  gl_FragColor = vec4(sky, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function inferSkyParams(rig: LightRig, mode: SkyMode = 'auto') {
  const bg = new Color(rig.background);
  const lum = 0.2126 * bg.r + 0.7152 * bg.g + 0.0722 * bg.b;
  const sunDir = new Vector3(...rig.key.offset).normalize();
  const isNight = mode === 'night' || mode === 'neon' || mode === 'space' || (mode === 'auto' && lum < 0.16);
  const isStorm = mode === 'storm' || (mode === 'auto' && rig.background === '#2a3644');
  const isUnderwater = mode === 'underwater';
  const zenith = new Color(rig.sky).lerp(bg, isNight ? 0.55 : 0.18);
  const horizon = new Color(rig.fog.color).lerp(new Color(rig.key.color), isNight ? 0.12 : 0.24);
  const ground = new Color(rig.ground).multiplyScalar(isNight ? 0.45 : 0.75);
  return {
    zenith,
    horizon,
    ground,
    sunColor: new Color(rig.key.color),
    sunDir,
    cloudDensity: mode === 'space' || isUnderwater ? 0 : isStorm ? 0.85 : isNight ? 0.35 : 0.48,
    stars: mode === 'space' ? 1.0 : isNight && !isStorm ? 0.68 : 0,
    sunIntensity: mode === 'space' ? 0.9 : isStorm ? 0.2 : isNight ? 0.42 : 0.85,
    underwater: isUnderwater ? 1 : 0,
  };
}

export function AtmosphericSky({rig, time = 0, mode = 'auto'}: {rig: LightRig; time?: number; mode?: SkyMode}) {
  const params = useMemo(() => inferSkyParams(rig, mode), [rig, mode]);
  const material = useMemo(() => new ShaderMaterial({
    vertexShader: skyVertex,
    fragmentShader: skyFragment,
    side: BackSide,
    depthWrite: false,
    toneMapped: false,
    uniforms: {
      uZenith: {value: new Color()},
      uHorizon: {value: new Color()},
      uGround: {value: new Color()},
      uSunColor: {value: new Color()},
      uSunDir: {value: new Vector3(0, 1, 0)},
      uTime: {value: 0},
      uCloudDensity: {value: 0.45},
      uStars: {value: 0},
      uSunIntensity: {value: 0.8},
      uUnderwater: {value: 0},
    },
  }), []);
  useEffect(() => () => material.dispose(), [material]);

  material.uniforms.uZenith.value.copy(params.zenith);
  material.uniforms.uHorizon.value.copy(params.horizon);
  material.uniforms.uGround.value.copy(params.ground);
  material.uniforms.uSunColor.value.copy(params.sunColor);
  material.uniforms.uSunDir.value.copy(params.sunDir);
  material.uniforms.uTime.value = time;
  material.uniforms.uCloudDensity.value = params.cloudDensity;
  material.uniforms.uStars.value = params.stars;
  material.uniforms.uSunIntensity.value = params.sunIntensity;
  material.uniforms.uUnderwater.value = params.underwater;

  if (mode === 'none') return null;
  return <mesh renderOrder={-10} frustumCulled={false}>
    <sphereGeometry args={[95, 32, 20]}/>
    <primitive object={material} attach="material"/>
  </mesh>;
}
