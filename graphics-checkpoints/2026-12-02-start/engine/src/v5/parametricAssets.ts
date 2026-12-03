import {seededRandom} from './procedural';
import type {Vec3} from './rig';

export type BuildingBlueprint = {
  position: Vec3;
  width: number;
  depth: number;
  height: number;
  floors: number;
  columns: number;
  color: string;
  trimColor: string;
  glowColor: string;
  neonAccent?: string;
  hasAwning: boolean;
  hasAntenna: boolean;
  hasRooftopUnits: boolean;
  litRatio: number;
  seed: number;
};

export function generateCityBlocks(
  seed: string | number,
  options: {
    style: 'modern'|'neon'|'historical'|'futuristic';
    rows?: number;
    corridorHalfWidth?: number;
    spacingZ?: number;
  },
): BuildingBlueprint[] {
  const rand = seededRandom(seed);
  const rows = options.rows ?? 5;
  const halfW = options.corridorHalfWidth ?? 6.8;
  const spacingZ = options.spacingZ ?? 7.4;
  const palettes = {
    modern: ['#43505c', '#54616e', '#3a4652', '#616d78'],
    neon: ['#1b2836', '#213142', '#172230', '#263547'],
    historical: ['#c79b76', '#b58462', '#d2ac84', '#a87b5e'],
    futuristic: ['#233447', '#2f455c', '#1a2a3b', '#3a536b'],
  }[options.style];
  const neons = ['#39f0ff', '#ff54b8', '#ffd166', '#6bff9e'];
  const out: BuildingBlueprint[] = [];

  for (const side of [-1, 1] as const) {
    for (let i = 0; i < rows; i++) {
      const width = 4.6 + rand() * 1.8;
      const depth = 5.4 + rand() * 1.8;
      const floors = options.style === 'historical' ? 2 + Math.floor(rand() * 2) : 4 + Math.floor(rand() * 5);
      const height = floors * (options.style === 'historical' ? 2.4 : 2.65) + 1.2;
      const x = side * (halfW + width * 0.5 + (i % 2) * 0.45);
      const z = 1.5 - i * spacingZ;
      out.push({
        position: [x, 0, z],
        width,
        depth,
        height,
        floors,
        columns: Math.max(2, Math.floor(width / 1.35)),
        color: palettes[Math.floor(rand() * palettes.length)],
        trimColor: options.style === 'historical' ? '#e2c9a6' : options.style === 'futuristic' ? '#63c5e6' : '#323d47',
        glowColor: options.style === 'neon' || options.style === 'futuristic' ? neons[Math.floor(rand() * neons.length)] : '#ffd9a0',
        neonAccent: options.style === 'neon' || options.style === 'futuristic' ? neons[(i + (side > 0 ? 1 : 0)) % neons.length] : undefined,
        hasAwning: options.style !== 'futuristic' && i < 3,
        hasAntenna: options.style !== 'historical' && rand() > 0.45,
        hasRooftopUnits: options.style !== 'historical',
        litRatio: options.style === 'neon' ? 0.62 : options.style === 'modern' ? 0.5 : 0.38,
        seed: Math.floor(rand() * 100000),
      });
    }
  }
  return out;
}

export type ContainerSlot = {
  position: Vec3;
  size: Vec3;
  color: string;
};

export function generateCargoShipSpec(seed: string | number = 'cargo-vessel') {
  const rand = seededRandom(seed);
  const colors = ['#c94a38', '#2c7a8c', '#d99338', '#33658a', '#4f7d58', '#8a4a5e'];
  const containers: ContainerSlot[] = [];
  const rowsZ = [-8.5, -4.5, -0.5, 3.5, 7.5];
  const colsX = [-2.2, 0, 2.2];
  for (const z of rowsZ) {
    for (const x of colsX) {
      const stack = 1 + Math.floor(rand() * 3);
      for (let tier = 0; tier < stack; tier++) {
        containers.push({
          position: [x, 2.85 + tier * 1.25, z],
          size: [1.95, 1.18, 3.7],
          color: colors[Math.floor(rand() * colors.length)],
        });
      }
    }
  }
  return {
    length: 34,
    beam: 8.6,
    hullHeight: 3.4,
    containers,
    cranes: [-2.5, 5.5] as const,
  };
}

export type BranchNode = {
  from: Vec3;
  to: Vec3;
  radius: number;
};

export type CanopyCluster = {
  position: Vec3;
  scale: Vec3;
  colorShift: number;
};

export function generateTreeStructure(
  seed: string | number,
  style: 'tropical'|'cedar'|'oak'|'snowPine' = 'tropical',
  scale = 1,
) {
  const rand = seededRandom(seed);
  const trunkHeight = (style === 'cedar' || style === 'snowPine' ? 5.2 : style === 'tropical' ? 4.6 : 3.8) * scale;
  const leanX = (rand() - 0.5) * 0.45 * scale;
  const leanZ = (rand() - 0.5) * 0.45 * scale;
  const branches: BranchNode[] = [];
  const clusters: CanopyCluster[] = [];

  if (style === 'cedar' || style === 'snowPine') {
    const tiers = 5;
    for (let t = 0; t < tiers; t++) {
      const u = t / (tiers - 1);
      const y = trunkHeight * (0.32 + u * 0.68);
      const r = (1.65 - u * 1.15) * scale;
      clusters.push({
        position: [leanX * u, y, leanZ * u],
        scale: [r, (0.95 - u * 0.25) * scale, r],
        colorShift: 0.85 + rand() * 0.3,
      });
    }
  } else {
    const limbCount = 5;
    for (let i = 0; i < limbCount; i++) {
      const angle = (i / limbCount) * Math.PI * 2 + rand() * 0.6;
      const startY = trunkHeight * (0.52 + (i % 2) * 0.16);
      const reach = (1.2 + rand() * 0.7) * scale;
      const endY = trunkHeight * (0.86 + rand() * 0.26);
      const bx = leanX * (startY / trunkHeight);
      const bz = leanZ * (startY / trunkHeight);
      const tx = bx + Math.cos(angle) * reach;
      const tz = bz + Math.sin(angle) * reach;
      branches.push({from: [bx, startY, bz], to: [tx, endY, tz], radius: 0.1 * scale});
      for (let k = 0; k < 3; k++) {
        const subAngle = angle + (k - 1) * 0.7;
        const sr = (0.55 + rand() * 0.45) * scale;
        clusters.push({
          position: [tx + Math.cos(subAngle) * sr * 0.7, endY + (0.2 + rand() * 0.35) * scale, tz + Math.sin(subAngle) * sr * 0.7],
          scale: [(0.75 + rand() * 0.4) * scale, (0.55 + rand() * 0.28) * scale, (0.75 + rand() * 0.4) * scale],
          colorShift: 0.82 + rand() * 0.35,
        });
      }
    }
    clusters.push({
      position: [leanX, trunkHeight * 1.05, leanZ],
      scale: [1.15 * scale, 0.82 * scale, 1.15 * scale],
      colorShift: 1.05,
    });
  }

  return {trunkHeight, lean: [leanX, leanZ] as const, branches, clusters};
}
