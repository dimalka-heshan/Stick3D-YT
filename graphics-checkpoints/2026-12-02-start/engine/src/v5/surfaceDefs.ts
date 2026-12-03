export const SURFACES = {
  skin: {color:'#ce9472', roughness:0.82, metalness:0},
  fabric: {color:'#437481', roughness:0.94, metalness:0},
  wood: {color:'#a26b49', roughness:0.83, metalness:0},
  metal: {color:'#879baa', roughness:0.47, metalness:0.46},
  glass: {color:'#a9ddd9', roughness:0.24, metalness:0.08},
  plastic: {color:'#5e7b8a', roughness:0.64, metalness:0},
  stone: {color:'#a59684', roughness:0.95, metalness:0},
  concrete: {color:'#7e8993', roughness:0.94, metalness:0},
  ground: {color:'#7d7969', roughness:0.99, metalness:0},
  foliage: {color:'#547e62', roughness:0.96, metalness:0},
  emissive: {color:'#82e8d3', roughness:0.55, metalness:0},
  water: {color:'#3c8fa6', roughness:0.12, metalness:0.08},
  brick: {color:'#8f4d3b', roughness:0.92, metalness:0},
  bark: {color:'#5c4232', roughness:0.96, metalness:0},
  sand: {color:'#d9bd8b', roughness:0.92, metalness:0},
  snow: {color:'#edf5fa', roughness:0.78, metalness:0},
  asphalt: {color:'#2d3239', roughness:0.88, metalness:0.02},
  marble: {color:'#ebe3d5', roughness:0.28, metalness:0},
  leather: {color:'#5c3d2e', roughness:0.62, metalness:0},
  ceramic: {color:'#e7e4dc', roughness:0.22, metalness:0.02},
} as const;
export type SurfaceKind = keyof typeof SURFACES;
export type SurfaceSpec = {
  kind: SurfaceKind;
  color?: string;
  roughness?: number;
  metalness?: number;
  opacity?: number;
  emission?: number;
  grain?: boolean;
  repeat?: [number, number];
  wetness?: number;
  weathering?: number;
  rust?: number;
  scratches?: number;
  clearcoat?: number;
  clearcoatRoughness?: number;
  normalScale?: number;
  pbrProcedural?: boolean;
};
export function surfaceOptions({kind,color,roughness,metalness,opacity,emission,wetness=0}: SurfaceSpec) {
  const base = SURFACES[kind];
  const alpha = opacity ?? (kind === 'glass' ? 0.34 : kind === 'water' ? 0.85 : 1);
  const tint = color ?? base.color;
  const wetClamp = Math.max(0, Math.min(1, wetness));
  const baseRough = roughness ?? base.roughness;
  const effectiveRough = baseRough * (1 - wetClamp * 0.68);
  return {
    color:tint, roughness:effectiveRough, metalness:metalness ?? base.metalness,
    opacity:alpha, transparent:alpha < 1, depthWrite:alpha === 1,
    emissive:kind === 'emissive' ? tint : '#000000',
    emissiveIntensity:emission ?? (kind === 'emissive' ? 0.65 : 0),
  };
}
