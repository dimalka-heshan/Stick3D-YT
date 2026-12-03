import type {CameraBox} from './camera';
import type {SkyMode} from './AtmosphericSky';
import {selectColorGrade, selectLightingRig} from './lightingDirector';
import type {StoryMood, TimeOfDay, WeatherMood} from './lightingDirector';
import {generateCityBlocks} from './parametricAssets';
import type {BuildingBlueprint} from './parametricAssets';
import type {Vec3} from './rig';

export const WORLD_BIOMES = [
  'modern-city',
  'residential-interior',
  'luxury-interior',
  'hospital-lab',
  'school-office',
  'mountain-forest',
  'tropical-island',
  'ocean-ship',
  'underwater',
  'desert',
  'snow-landscape',
  'historical',
  'industrial-factory',
  'airport-station',
  'futuristic-city',
  'space',
  'fantasy',
  'natural-disaster',
  'underground',
] as const;

export type WorldBiome = typeof WORLD_BIOMES[number];

export type WorldBlueprint = {
  biome: WorldBiome;
  seed?: string | number;
  timeOfDay?: TimeOfDay;
  weather?: WeatherMood;
  mood?: StoryMood;
  wetness?: number;
  accentColor?: string;
  heroShip?: boolean;
};

export function isIndoorBiome(biome: WorldBiome): boolean {
  return ['residential-interior', 'luxury-interior', 'hospital-lab', 'school-office', 'industrial-factory', 'airport-station', 'underground'].includes(biome);
}

export function resolveWorldAtmosphere(bp: WorldBlueprint) {
  const indoor = isIndoorBiome(bp.biome);
  const timeOfDay = bp.timeOfDay ?? (bp.biome === 'futuristic-city' || bp.biome === 'space' ? 'night' : 'day');
  const weather = bp.weather ?? (bp.biome === 'natural-disaster' ? 'storm' : 'clear');
  const mood = bp.mood ?? (bp.biome === 'fantasy' ? 'wonder' : bp.biome === 'underground' ? 'mysterious' : 'uplifting');
  const lighting = selectLightingRig({environment: bp.biome, mood, timeOfDay, weather, indoor});
  const gradePreset = selectColorGrade({environment: bp.biome, mood, timeOfDay, weather, indoor});
  const wetness = bp.wetness ?? (weather === 'rain' || weather === 'storm' ? 0.85 : bp.biome === 'ocean-ship' || bp.biome === 'underwater' ? 0.9 : 0);

  let sky: SkyMode = 'auto';
  if (bp.biome === 'underwater') sky = 'underwater';
  else if (bp.biome === 'space') sky = 'space';
  else if (indoor && bp.biome !== 'airport-station') sky = 'none';
  else if (weather === 'storm') sky = 'storm';
  else if (timeOfDay === 'golden' || timeOfDay === 'dawn') sky = 'golden';
  else if (timeOfDay === 'sunset' || timeOfDay === 'dusk') sky = 'sunset';
  else if (timeOfDay === 'night' || timeOfDay === 'midnight') sky = bp.biome.includes('city') ? 'neon' : 'night';
  else if (weather === 'overcast' || weather === 'fog') sky = 'overcast';
  else sky = 'clear';

  return {lighting, gradePreset, sky, wetness, indoor, timeOfDay, weather, mood};
}

export function worldObstacles(bp: WorldBlueprint): {id: string; min: Vec3; max: Vec3; camera: boolean}[] {
  const obstacles: {id: string; min: Vec3; max: Vec3; camera: boolean}[] = [];
  if (bp.biome === 'modern-city' || bp.biome === 'futuristic-city' || bp.biome === 'historical') {
    const style = bp.biome === 'futuristic-city' ? 'futuristic' : bp.biome === 'historical' ? 'historical' : (bp.timeOfDay === 'night' ? 'neon' : 'modern');
    const blocks: BuildingBlueprint[] = generateCityBlocks(bp.seed ?? bp.biome, {style, rows: 4});
    blocks.forEach((b, i) => {
      obstacles.push({
        id: `building-${i}`,
        min: [b.position[0] - b.width / 2, 0, b.position[2] - b.depth / 2],
        max: [b.position[0] + b.width / 2, b.height, b.position[2] + b.depth / 2],
        camera: true,
      });
    });
  }
  if (isIndoorBiome(bp.biome) && bp.biome !== 'airport-station') {
    obstacles.push({id: 'back-wall', min: [-12, 0, -6.5], max: [12, 7, -5.8], camera: true});
  }
  return obstacles;
}

export function worldCameraBoxes(bp: WorldBlueprint): CameraBox[] {
  return worldObstacles(bp).filter(o => o.camera).map(({min, max}) => ({min, max}));
}
