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
};
export function surfaceOptions({kind,color,roughness,metalness,opacity,emission}: SurfaceSpec) {
  const base = SURFACES[kind];
  const alpha = opacity ?? (kind === 'glass' ? 0.34 : 1);
  const tint = color ?? base.color;
  return {
    color:tint, roughness:roughness ?? base.roughness, metalness:metalness ?? base.metalness,
    opacity:alpha, transparent:alpha < 1, depthWrite:alpha === 1,
    emissive:kind === 'emissive' ? tint : '#000000',
    emissiveIntensity:emission ?? (kind === 'emissive' ? 0.65 : 0),
  };
}
