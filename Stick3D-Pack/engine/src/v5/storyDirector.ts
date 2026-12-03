import type {ProductionInput, StoryScene, StoryShot} from './sceneSpec';
import type {CharacterId} from './characterPresets';
import type {GestureId} from './acting';
import type {Gait} from './locomotion';
import type {TransitionKind, Quality} from './cinematicTimeline';
import {WORLD_BIOMES, resolveWorldAtmosphere, worldObstacles} from './worldBuilder';
import type {WorldBiome} from './worldBuilder';
import type {StoryMood, TimeOfDay, WeatherMood} from './lightingDirector';

export type CameraStyle = 'establish'|'dollyIn'|'dollyOut'|'orbitLeft'|'orbitRight'|'lowHero'|'craneReveal'|'closeDetail';

export type StoryBeat = {
  id: string;
  start: number;
  end: number;
  objective: string;
  biome: WorldBiome;
  timeOfDay?: TimeOfDay;
  weather?: WeatherMood;
  mood?: StoryMood;
  cameraStyle?: CameraStyle;
  transition?: {kind: TransitionKind; duration: number};
  gesture?: {actor: string; id: GestureId; intensity?: number};
  travel?: {actor: string; gait: Gait; speed: number; turn?: number};
  continuityReason?: string;
};

export type StoryBlueprint = {
  id: string;
  title: string;
  context: string;
  fps?: 30 | 60;
  quality?: Quality;
  actors?: {id: string; profile: CharacterId; position: [number, number, number]; yaw?: number}[];
  heldLantern?: boolean;
  audio?: string;
  words?: {text: string; start: number; end: number}[];
  beats: StoryBeat[];
};

const BIOME_FALLBACK_ENV: Record<WorldBiome, ProductionInput['scenes'][number]['environment']> = {
  'modern-city': 'city',
  'residential-interior': 'residence',
  'luxury-interior': 'residence',
  'hospital-lab': 'laboratory',
  'school-office': 'office',
  'mountain-forest': 'forest',
  'tropical-island': 'forest',
  'ocean-ship': 'forest',
  'underwater': 'underground',
  'desert': 'desert',
  'snow-landscape': 'forest',
  'historical': 'village',
  'industrial-factory': 'industrial',
  'airport-station': 'office',
  'futuristic-city': 'city',
  'space': 'industrial',
  'fantasy': 'forest',
  'natural-disaster': 'desert',
  'underground': 'underground',
};

function cameraKeysFor(style: CameraStyle, dur: number): NonNullable<NonNullable<StoryShot['camera']>['keys']> {
  switch (style) {
    case 'dollyIn':
      return [{time: 0, distance: 11.5, yaw: 0.16, pitch: 0.08, fov: 42}, {time: dur, distance: 7.4, yaw: 0.04, pitch: 0.04, fov: 36}];
    case 'dollyOut':
      return [{time: 0, distance: 7.2, yaw: -0.1, pitch: 0.05, fov: 36}, {time: dur, distance: 12.6, yaw: 0.12, pitch: 0.12, fov: 44}];
    case 'orbitLeft':
      return [{time: 0, distance: 9.8, yaw: 0.28, pitch: 0.06, fov: 40}, {time: dur, distance: 9.2, yaw: -0.26, pitch: 0.06, fov: 40}];
    case 'orbitRight':
      return [{time: 0, distance: 9.8, yaw: -0.28, pitch: 0.06, fov: 40}, {time: dur, distance: 9.2, yaw: 0.26, pitch: 0.06, fov: 40}];
    case 'lowHero':
      return [{time: 0, distance: 8.6, yaw: -0.18, pitch: -0.16, fov: 38}, {time: dur, distance: 7.8, yaw: 0.12, pitch: -0.14, fov: 36}];
    case 'craneReveal':
      return [{time: 0, distance: 10.5, yaw: 0.1, pitch: 0.34, fov: 44}, {time: dur, distance: 13.0, yaw: -0.1, pitch: 0.12, fov: 44}];
    case 'closeDetail':
      return [{time: 0, distance: 5.2, yaw: 0.12, pitch: 0.04, fov: 32}, {time: dur, distance: 4.5, yaw: -0.08, pitch: 0.03, fov: 30}];
    default:
      return [{time: 0, distance: 12.8, yaw: 0.22, pitch: 0.1, fov: 44}, {time: dur, distance: 11.4, yaw: 0.1, pitch: 0.08, fov: 42}];
  }
}

function effectsFor(beat: StoryBeat): NonNullable<ProductionInput['scenes'][number]['effects']> {
  const dur = beat.end - beat.start;
  const list: NonNullable<ProductionInput['scenes'][number]['effects']> = [];
  if (beat.weather === 'rain' || beat.weather === 'storm') {
    list.push({kind: 'rain', start: beat.start, duration: dur, origin: [0, 0, -2], extent: [16, 10, 18], count: 420, strength: 0.78, wind: [1.1, 0, 0.3]});
    list.push({kind: 'mist', start: beat.start, duration: dur, origin: [0, 0.4, -4], extent: [16, 3, 16], count: 48, strength: 0.35});
  } else if (beat.weather === 'snow') {
    list.push({kind: 'snow', start: beat.start, duration: dur, origin: [0, 0, -2], extent: [16, 10, 16], count: 280, strength: 0.7, wind: [0.5, 0, 0]});
  } else if (beat.weather === 'fog') {
    list.push({kind: 'mist', start: beat.start, duration: dur, origin: [0, 0.5, -4], extent: [16, 4, 16], count: 72, strength: 0.45});
  }
  if (beat.biome === 'fantasy') {
    list.push({kind: 'magic', start: beat.start, duration: dur, origin: [0, 0.5, -2], extent: [10, 5, 10], count: 90, strength: 0.65});
  } else if (beat.biome === 'natural-disaster') {
    list.push({kind: 'embers', start: beat.start, duration: dur, origin: [0, 0.2, -3], extent: [10, 6, 10], count: 140, strength: 0.75});
    list.push({kind: 'smoke', start: beat.start, duration: dur, origin: [-2, 0.5, -5], extent: [6, 6, 6], count: 45, strength: 0.55});
  } else if (beat.biome === 'underwater') {
    list.push({kind: 'caustics', start: beat.start, duration: dur, origin: [0, 0.5, -2], extent: [12, 6, 12], count: 80, strength: 0.5});
  } else if (list.length === 0) {
    list.push({kind: 'motes', start: beat.start, duration: dur, origin: [0, 1, 0], extent: [10, 5, 10], count: 36, strength: 0.22});
  }
  return list;
}

export function compileStoryBlueprint(bp: StoryBlueprint): ProductionInput {
  if (!bp.beats.length) throw new Error('StoryBlueprint requires at least one beat');
  const fps = bp.fps ?? 30;
  const duration = bp.beats[bp.beats.length - 1].end;
  const baseActors = bp.actors?.length ? bp.actors : [{id: 'hero', profile: 'engineer' as CharacterId, position: [0, 0.025, 0] as [number, number, number], yaw: 0.1}];
  const actorIds = baseActors.map(a => a.id);
  const leadActor = actorIds[0];

  const actorMap = new Map<string, NonNullable<ProductionInput['actors']>[number]>(
    baseActors.map(a => [a.id, {id: a.id, profile: a.profile, position: a.position, yaw: a.yaw ?? 0, travel: [], gestures: [], reaches: []}]),
  );

  const objects: NonNullable<ProductionInput['objects']> = bp.heldLantern
    ? [{id: 'hero-lantern', asset: 'lantern', position: [0, 0, 0], anchor: 'grip', orientation: 'upright', heldBy: {actor: leadActor, socket: 'handL'}, scale: 0.75, practical: {color: '#a8ffd0', intensity: 1.1, offset: [0, -0.3, 0]}}]
    : [];

  const scenes: ProductionInput['scenes'] = bp.beats.map((beat, idx) => {
    if (!WORLD_BIOMES.includes(beat.biome)) throw new Error(`Unknown world biome: ${beat.biome}`);
    if (beat.gesture) {
      const a = actorMap.get(beat.gesture.actor);
      if (a) a.gestures!.push({id: beat.gesture.id, start: beat.start, end: beat.end, intensity: beat.gesture.intensity ?? 0.65});
    }
    if (beat.travel) {
      const a = actorMap.get(beat.travel.actor);
      if (a) a.travel!.push({start: beat.start, end: beat.end, gait: beat.travel.gait, speed: beat.travel.speed, turn: beat.travel.turn ?? 0});
    }
    const atmo = resolveWorldAtmosphere({biome: beat.biome, timeOfDay: beat.timeOfDay, weather: beat.weather, mood: beat.mood});
    const dur = beat.end - beat.start;
    const mid = beat.start + dur * 0.5;
    const style = beat.cameraStyle ?? (idx === 0 ? 'establish' : 'dollyIn');

    const shots: StoryScene['shots'] = dur >= 4
      ? [
          {
            id: `${beat.id}-a`,
            start: beat.start,
            end: mid,
            intent: 'establish',
            motivation: `Establish ${beat.biome} atmosphere and subject action.`,
            subject: {actor: leadActor, point: 'body'},
            protect: [{actor: leadActor, point: 'head'}, {actor: leadActor, point: 'root'}],
            transition: beat.transition ?? {kind: 'cut', duration: 0},
            camera: {keys: cameraKeysFor(style, mid - beat.start)},
          },
          {
            id: `${beat.id}-b`,
            start: mid,
            end: beat.end,
            intent: 'action',
            motivation: 'Advance subject performance and visual detail.',
            subject: {actor: leadActor, point: 'body'},
            protect: [{actor: leadActor, point: 'head'}, {actor: leadActor, point: 'root'}],
            transition: {kind: 'cut', duration: 0},
            camera: {keys: cameraKeysFor(style === 'orbitLeft' ? 'orbitRight' : 'dollyIn', beat.end - mid)},
          },
        ]
      : [
          {
            id: `${beat.id}-shot`,
            start: beat.start,
            end: beat.end,
            intent: 'action',
            motivation: beat.objective,
            subject: {actor: leadActor, point: 'body'},
            protect: [{actor: leadActor, point: 'head'}, {actor: leadActor, point: 'root'}],
            transition: beat.transition ?? {kind: 'cut', duration: 0},
            camera: {keys: cameraKeysFor(style, dur)},
          },
        ];

    return {
      id: beat.id,
      start: beat.start,
      end: beat.end,
      objective: beat.objective,
      environment: BIOME_FALLBACK_ENV[beat.biome],
      customWorld: beat.biome,
      sky: atmo.sky,
      lighting: atmo.lighting,
      actors: actorIds,
      objects: objects.map(o => o.id),
      continuityReason: idx > 0 ? (beat.continuityReason ?? `Story progresses into ${beat.biome}.`) : undefined,
      grade: {preset: atmo.gradePreset},
      obstacles: worldObstacles({biome: beat.biome, timeOfDay: beat.timeOfDay, weather: beat.weather}),
      effects: effectsFor(beat),
      shots,
    };
  });

  return {
    version: 1,
    id: bp.id,
    title: bp.title,
    context: bp.context,
    duration,
    fps,
    quality: bp.quality ?? 'cinematic',
    captions: Boolean(bp.words?.length),
    media: bp.audio || bp.words ? {audio: bp.audio, words: bp.words} : undefined,
    actors: Array.from(actorMap.values()),
    objects,
    scenes,
  };
}

export function suggestSparseSfxEvents(bp: StoryBlueprint): {t: number; sfx: string; db: number}[] {
  const events: {t: number; sfx: string; db: number}[] = [];
  bp.beats.forEach((beat, i) => {
    if (i > 0 && (beat.transition?.kind ?? 'cut') !== 'match') {
      events.push({t: Number(beat.start.toFixed(2)), sfx: 'whoosh', db: -6});
    }
    if (beat.weather === 'storm' || beat.biome === 'natural-disaster') {
      events.push({t: Number((beat.start + 0.6).toFixed(2)), sfx: 'impact', db: -4});
    } else if (beat.biome === 'fantasy') {
      events.push({t: Number((beat.start + 0.4).toFixed(2)), sfx: 'sparkle', db: -6});
    }
  });
  return events;
}
