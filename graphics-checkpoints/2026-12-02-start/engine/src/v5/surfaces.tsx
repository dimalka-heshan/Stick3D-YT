import React, {useEffect, useMemo} from 'react';
import {Texture, Vector2} from 'three';
import {surfaceOptions} from './surfaceDefs';
import type {SurfaceSpec} from './surfaceDefs';
import {buildProceduralTextures} from './proceduralMaterials';

const AUTO_PBR_KINDS = new Set([
  'wood', 'stone', 'concrete', 'ground', 'brick', 'bark', 'sand', 'snow', 'asphalt', 'marble', 'metal', 'leather',
]);

/** External maps are borrowed. This component disposes only its own generated maps. */
export function StudioSurface({spec, map}: {spec:SurfaceSpec; map?:Texture}) {
  const [u, v] = spec.repeat ?? [1, 1];
  const wetness = spec.wetness ?? 0;
  const weathering = spec.weathering ?? 0;
  const rust = spec.rust ?? 0;
  const scratches = spec.scratches ?? 0;
  const useProcedural = !map && (spec.pbrProcedural ?? (Boolean(spec.grain) || AUTO_PBR_KINDS.has(spec.kind) || wetness > 0 || weathering > 0 || rust > 0 || scratches > 0));

  const generated = useMemo(() => {
    if (!useProcedural) return undefined;
    return buildProceduralTextures({
      kind: spec.kind,
      repeat: [u, v],
      wetness,
      weathering,
      rust,
      scratches,
    });
  }, [useProcedural, spec.kind, u, v, wetness, weathering, rust, scratches]);

  useEffect(() => () => generated?.dispose(), [generated]);

  const opts = surfaceOptions(spec);
  const normalScale = spec.normalScale ?? (spec.kind === 'fabric' ? 0.18 : spec.kind === 'marble' ? 0.32 : 0.68);
  const clearcoat = spec.clearcoat ?? (wetness > 0 ? Math.min(1, 0.35 + wetness * 0.65) : spec.kind === 'glass' || spec.kind === 'ceramic' ? 0.65 : 0);
  const clearcoatRoughness = spec.clearcoatRoughness ?? (wetness > 0 ? 0.08 : 0.14);
  const usePhysical = clearcoat > 0 || spec.kind === 'glass' || spec.kind === 'water';

  if (usePhysical) {
    return <meshPhysicalMaterial
      {...opts}
      map={map ?? generated?.map ?? null}
      normalMap={generated?.normalMap ?? null}
      normalScale={new Vector2(normalScale, normalScale)}
      roughnessMap={generated?.roughnessMap ?? null}
      clearcoat={clearcoat}
      clearcoatRoughness={clearcoatRoughness}
      ior={spec.kind === 'water' ? 1.333 : 1.5}
      reflectivity={spec.kind === 'glass' || wetness > 0 ? 0.85 : 0.5}
    />;
  }

  return <meshStandardMaterial
    {...opts}
    map={map ?? generated?.map ?? null}
    normalMap={generated?.normalMap ?? null}
    normalScale={new Vector2(normalScale, normalScale)}
    roughnessMap={generated?.roughnessMap ?? null}
  />;
}
