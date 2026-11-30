import React, {useEffect, useMemo} from 'react';
import {DataTexture, RepeatWrapping, LinearFilter, LinearMipmapLinearFilter, Texture} from 'three';
import {surfaceOptions} from './surfaceDefs';
import type {SurfaceSpec} from './surfaceDefs';

const SIZE = 64;
function makeGrain(kind: SurfaceSpec['kind'], repeat: [number, number]) {
  const pixels = new Uint8Array(SIZE * SIZE * 4);
  let seed = 8263;
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const noise = seed / 2**32 - 0.5;
    const wave = Math.sin(x / SIZE * Math.PI * 20 + 0.7 * Math.sin(y / SIZE * Math.PI * 4));
    const pattern = kind === 'wood' ? wave * 12 : kind === 'fabric' ? ((x+y)%2)*3 : 0;
    const i = (y*SIZE+x)*4;
    pixels.fill(Math.min(255, 242 + pattern + noise * 9), i, i+3);
    pixels[i+3] = 255;
  }
  const map = new DataTexture(pixels,SIZE,SIZE);
  map.wrapS = map.wrapT = RepeatWrapping;
  map.repeat.set(...repeat);
  map.generateMipmaps = true;
  map.magFilter = LinearFilter;
  map.minFilter = LinearMipmapLinearFilter;
  map.needsUpdate = true;
  return map;
}

/** External maps are borrowed. This component disposes only its own generated map. */
export function StudioSurface({spec,map}: {spec:SurfaceSpec;map?:Texture}) {
  const [u,v] = spec.repeat ?? [1,1];
  const grain = useMemo(() => spec.grain && !map ? makeGrain(spec.kind,[u,v]) : undefined,
    [spec.kind,spec.grain,map,u,v]);
  useEffect(() => () => grain?.dispose(),[grain]);
  return <meshStandardMaterial {...surfaceOptions(spec)} map={map ?? grain ?? null} />;
}
