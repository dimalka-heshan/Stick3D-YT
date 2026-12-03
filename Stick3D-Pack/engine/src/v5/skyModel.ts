import {Color,Vector3} from 'three';
import type {LightRig} from './cinematicLight';
export type SkyMode = 'auto'|'clear'|'golden'|'sunset'|'night'|'storm'|'overcast'|'neon'|'underwater'|'space'|'none';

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

