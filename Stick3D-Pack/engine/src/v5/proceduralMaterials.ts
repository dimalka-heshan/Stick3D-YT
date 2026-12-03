import {DataTexture, LinearFilter, LinearMipmapLinearFilter, NoColorSpace, RepeatWrapping, SRGBColorSpace} from 'three';
import type {SurfaceKind} from './surfaceDefs';

export type ProceduralMaterialOptions = {
  kind: SurfaceKind;
  repeat?: readonly [number, number];
  wetness?: number;
  weathering?: number;
  rust?: number;
  scratches?: number;
  seed?: number;
};

export type ProceduralTextureSet = {
  map: DataTexture;
  normalMap: DataTexture;
  roughnessMap: DataTexture;
  dispose: () => void;
};

const SIZE = 128;
// CPU channel arrays are immutable after construction. Each consumer still owns its Texture objects.
const pixelCache=new Map<string,{color:Uint8Array;normal:Uint8Array;rough:Uint8Array}>();

function hash2(x: number, y: number, seed: number): number {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

/** Seamless tileable periodic value noise on [0, period). */
function tileNoise(u: number, v: number, period: number, seed: number): number {
  const x = u * period, y = v * period;
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const x0 = ((ix % period) + period) % period, x1 = (x0 + 1) % period;
  const y0 = ((iy % period) + period) % period, y1 = (y0 + 1) % period;
  const a = hash2(x0, y0, seed), b = hash2(x1, y0, seed);
  const c = hash2(x0, y1, seed), d = hash2(x1, y1, seed);
  return (a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy;
}

function tileFbm(u: number, v: number, basePeriod: number, seed: number): number {
  let sum = 0, amp = 0.5, norm = 0, p = basePeriod;
  for (let i = 0; i < 4; i++) {
    sum += amp * tileNoise(u, v, p, seed + i * 97);
    norm += amp;
    amp *= 0.5;
    p *= 2;
  }
  return sum / norm;
}

function clamp01(v: number) { return Math.max(0, Math.min(1, v)); }

function sampleSurfaceChannels(kind: SurfaceKind, u: number, v: number, opts: Required<Omit<ProceduralMaterialOptions, 'kind'|'repeat'>>) {
  const {wetness, weathering, rust, scratches, seed} = opts;
  const n1 = tileFbm(u, v, 8, seed);
  const n2 = tileFbm(u, v, 16, seed + 511);
  let height = n1 * 0.6 + n2 * 0.4;
  let albedoMul = 0.94 + (height - 0.5) * 0.14;
  let roughMul = 0.92 + (1 - height) * 0.16;
  let rustTint = 0;

  switch (kind) {
    case 'wood':
    case 'bark': {
      const warp = tileFbm(u, v, 4, seed + 17) * (kind === 'bark' ? 0.55 : 0.22);
      const rings = 0.5 + 0.5 * Math.sin((u * (kind === 'bark' ? 14 : 18) + warp * 8) * Math.PI * 2);
      const fine = tileNoise(u, v, 32, seed + 3);
      height = rings * 0.65 + fine * 0.35;
      albedoMul = kind === 'bark' ? .88 + rings*.08 : .86 + rings*.22;
      roughMul = 0.82 + (1 - rings) * 0.24;
      break;
    }
    case 'brick': {
      const rows = 4, cols = 2;
      const row = Math.floor(v * rows);
      const fu = ((u * cols + (row % 2) * 0.5) % 1 + 1) % 1;
      const fv = ((v * rows) % 1 + 1) % 1;
      const mortar = fu < 0.06 || fu > 0.94 || fv < 0.1 || fv > 0.9;
      const brickTone = hash2(Math.floor(u * cols + (row % 2) * 0.5), row, seed + 91);
      height = mortar ? 0.15 : 0.65 + n2 * 0.3;
      albedoMul = mortar ? 0.72 : 0.88 + brickTone * 0.2;
      roughMul = mortar ? 1.05 : 0.88 + n1 * 0.16;
      break;
    }
    case 'marble': {
      const vein = Math.abs(Math.sin((u * 3 + v * 2 + n1 * 2.8) * Math.PI));
      const sharp = Math.pow(1 - vein, 5);
      height = 0.7 - sharp * 0.2 + n2 * 0.08;
      albedoMul = 1.0 - sharp * 0.28;
      roughMul = 0.65 + sharp * 0.35;
      break;
    }
    case 'metal': {
      const brush = tileNoise(u * 0.25, v * 4, 32, seed + 11) * 0.55 + n2 * 0.45;
      height = brush;
      albedoMul = 0.93 + (brush - 0.5) * 0.12;
      roughMul = 0.75 + (1 - brush) * 0.3;
      break;
    }
    case 'fabric': {
      const weaveU = 0.5 + 0.5 * Math.sin(u * 64 * Math.PI * 2);
      const weaveV = 0.5 + 0.5 * Math.sin(v * 64 * Math.PI * 2);
      const checker = ((Math.floor(u * 64) + Math.floor(v * 64)) & 1) ? weaveU : weaveV;
      height = 0.45 + checker * 0.18 + n1 * 0.12;
      albedoMul = 0.96 + checker * 0.05;
      roughMul = 0.93 + (1 - checker) * 0.07;
      break;
    }
    case 'asphalt':
    case 'concrete':
    case 'stone': {
      const grit = tileNoise(u, v, 48, seed + 73);
      height = n1 * 0.55 + grit * 0.45;
      albedoMul = 0.85 + height * 0.26;
      roughMul = 0.84 + (1 - height) * 0.22;
      break;
    }
    case 'sand': {
      const ripple = 0.5 + 0.5 * Math.sin((u * 6 + v * 2 + n1 * 1.1) * Math.PI * 2);
      height = ripple * 0.7 + n2 * 0.3;
      albedoMul = 0.92 + ripple * 0.12;
      roughMul = 0.86 + (1 - ripple) * 0.18;
      break;
    }
    case 'snow': {
      const sparkle = tileNoise(u, v, 64, seed + 199) > 0.93 ? 0.35 : 0;
      height = 0.5 + n1 * 0.35 + sparkle * 0.15;
      albedoMul = 0.96 + n1 * 0.06;
      roughMul = Math.max(0.25, 0.85 - sparkle);
      break;
    }
    case 'ground':
    case 'foliage': {
      const speck = tileNoise(u, v, 32, seed + 41);
      height = n1 * 0.65 + speck * 0.35;
      albedoMul = 0.82 + height * 0.32;
      roughMul = 0.86 + (1 - height) * 0.18;
      break;
    }
    default:
      break;
  }

  // Layer 1: Weathering / dirt accumulation in lower-height crevices
  if (weathering > 0) {
    const dirtMask = clamp01((0.62 - height) * 2.2) * weathering * tileFbm(u, v, 6, seed + 307);
    albedoMul *= 1 - dirtMask * 0.38;
    roughMul = clamp01(roughMul + dirtMask * 0.25);
  }

  // Layer 2: Scratches (linear high-frequency grooves)
  if (scratches > 0) {
    const line = Math.abs(Math.sin((u * 9 - v * 5 + n1 * 0.9) * Math.PI * 2));
    const scratchMask = clamp01((0.06 - line) * 20) * scratches * (tileNoise(u, v, 12, seed + 401) > 0.4 ? 1 : 0);
    height = clamp01(height - scratchMask * 0.35);
    albedoMul = clamp01(albedoMul + scratchMask * 0.16);
    roughMul = clamp01(roughMul - scratchMask * 0.25);
  }

  // Layer 3: Rust oxidation patches
  if (rust > 0) {
    const patch = clamp01((tileFbm(u, v, 5, seed + 601) - (1 - rust * 0.65)) * 4.5);
    rustTint = patch;
    roughMul = clamp01(roughMul + patch * 0.38);
    height = clamp01(height + patch * 0.15);
  }

  // Layer 4: Wetness / rain puddles (smooth specular pockets + damp darkening)
  if (wetness > 0) {
    const puddle = clamp01((tileFbm(u, v, 4, seed + 809) - (0.72 - wetness * 0.62)) * 5.0);
    const damp = clamp01(wetness * 0.65 + puddle * 0.35);
    albedoMul *= 1 - damp * 0.32;
    roughMul = roughMul * (1 - puddle * 0.84) * (1 - wetness * 0.35);
    height = height * (1 - puddle * 0.78) + 0.72 * (puddle * 0.78);
  }

  return {
    height: clamp01(height),
    albedoMul: clamp01(albedoMul),
    roughMul: clamp01(roughMul),
    rustTint: clamp01(rustTint),
  };
}

/** Generate deterministic tileable Albedo-tint, Normal, and Roughness DataTextures. */
export function buildProceduralTextures(options: ProceduralMaterialOptions): ProceduralTextureSet {
  for (const channel of ['wetness','weathering','rust','scratches'] as const) {
    const value=options[channel]??0;
    if(!Number.isFinite(value)||value<0||value>1)throw new Error(`Invalid material ${channel}`);
  }
  if(options.repeat?.some(v=>!Number.isFinite(v)||v<=0)||!Number.isFinite(options.seed??8263))throw new Error('Invalid material repeat or seed');
  const {
    kind,
    repeat = [1, 1],
    wetness = 0,
    weathering = 0,
    rust = 0,
    scratches = 0,
    seed = 8263,
  } = options;
  const resolved = {wetness, weathering, rust, scratches, seed};
  const cacheKey=JSON.stringify([kind,wetness,weathering,rust,scratches,seed]);
  const cached=pixelCache.get(cacheKey);

  const heights = new Float32Array(SIZE * SIZE);
  const colorPixels = cached?.color??new Uint8Array(SIZE * SIZE * 4);
  const roughPixels = cached?.rough??new Uint8Array(SIZE * SIZE * 4);
  const normalPixels = cached?.normal??new Uint8Array(SIZE * SIZE * 4);

  if(!cached){
  for (let y = 0; y < SIZE; y++) {
    const v = y / SIZE;
    for (let x = 0; x < SIZE; x++) {
      const u = x / SIZE;
      const idx = y * SIZE + x;
      const s = sampleSurfaceChannels(kind, u, v, resolved);
      heights[idx] = s.height;

      const cBase = Math.round(clamp01(s.albedoMul) * 255);
      // Rust shifts tint toward warm oxidized iron without destroying base color
      const r = Math.round(clamp01(cBase / 255 * (1 - s.rustTint * 0.25) + s.rustTint * 0.58) * 255);
      const g = Math.round(clamp01(cBase / 255 * (1 - s.rustTint * 0.55) + s.rustTint * 0.24) * 255);
      const b = Math.round(clamp01(cBase / 255 * (1 - s.rustTint * 0.72) + s.rustTint * 0.11) * 255);

      const p4 = idx * 4;
      colorPixels[p4] = r;
      colorPixels[p4 + 1] = g;
      colorPixels[p4 + 2] = b;
      colorPixels[p4 + 3] = 255;

      const roughByte = Math.round(clamp01(s.roughMul) * 255);
      roughPixels[p4] = roughByte;
      roughPixels[p4 + 1] = roughByte;
      roughPixels[p4 + 2] = roughByte;
      roughPixels[p4 + 3] = 255;
    }
  }

  // Tangent-space normal map from seamless wrapping heightfield
  const strength = kind === 'marble' || kind === 'ceramic' ? 1.1 : kind === 'bark' || kind === 'stone' || kind === 'brick' ? 3.2 : 2.1;
  for (let y = 0; y < SIZE; y++) {
    const ym = (y - 1 + SIZE) % SIZE, yp = (y + 1) % SIZE;
    for (let x = 0; x < SIZE; x++) {
      const xm = (x - 1 + SIZE) % SIZE, xp = (x + 1) % SIZE;
      const dx = (heights[y * SIZE + xp] - heights[y * SIZE + xm]) * strength;
      const dy = (heights[yp * SIZE + x] - heights[ym * SIZE + x]) * strength;
      const len = Math.hypot(-dx, -dy, 1);
      const p4 = (y * SIZE + x) * 4;
      normalPixels[p4] = Math.round(((-dx / len) * 0.5 + 0.5) * 255);
      normalPixels[p4 + 1] = Math.round(((-dy / len) * 0.5 + 0.5) * 255);
      normalPixels[p4 + 2] = Math.round(((1 / len) * 0.5 + 0.5) * 255);
      normalPixels[p4 + 3] = 255;
    }
  }
  if(pixelCache.size>=48)pixelCache.delete(pixelCache.keys().next().value!);
  pixelCache.set(cacheKey,{color:colorPixels,normal:normalPixels,rough:roughPixels});
  }

  const makeTex = (pixels: Uint8Array, isColor: boolean) => {
    const tex = new DataTexture(pixels, SIZE, SIZE);
    tex.colorSpace = isColor ? SRGBColorSpace : NoColorSpace;
    tex.wrapS = tex.wrapT = RepeatWrapping;
    tex.repeat.set(repeat[0], repeat[1]);
    tex.generateMipmaps = true;
    tex.magFilter = LinearFilter;
    tex.minFilter = LinearMipmapLinearFilter;
    tex.needsUpdate = true;
    return tex;
  };

  const map = makeTex(colorPixels, true);
  const normalMap = makeTex(normalPixels, false);
  const roughnessMap = makeTex(roughPixels, false);

  return {
    map,
    normalMap,
    roughnessMap,
    dispose: () => {
      map.dispose();
      normalMap.dispose();
      roughnessMap.dispose();
    },
  };
}
