import {LIGHT_RIGS} from './cinematicLight';
import type {LightPreset, LightRig} from './cinematicLight';
import type {ColorGradePreset} from './colorGrading';

export type StoryMood = 'uplifting'|'dramatic'|'tense'|'mysterious'|'calm'|'energetic'|'horror'|'wonder';
export type TimeOfDay = 'dawn'|'day'|'golden'|'sunset'|'dusk'|'night'|'midnight';
export type WeatherMood = 'clear'|'overcast'|'rain'|'storm'|'snow'|'fog';

export type LightingDirectionInput = {
  environment?: string;
  mood?: StoryMood;
  timeOfDay?: TimeOfDay;
  weather?: WeatherMood;
  indoor?: boolean;
};

export function selectLightingRig(input: LightingDirectionInput): LightPreset {
  const env = (input.environment ?? '').toLowerCase();
  if (env.includes('underwater') || env.includes('reef')) return 'underwater';
  if (env.includes('space') || env.includes('orbit')) return 'space';
  if (env.includes('disaster') || env.includes('emergency')) return 'emergency';
  if (input.weather === 'storm') return 'storm';
  if (input.mood === 'horror') return 'horror';
  if (env.includes('neon') || (env.includes('city') && (input.timeOfDay === 'night' || input.timeOfDay === 'midnight'))) {
    return 'neonCity';
  }
  if (input.indoor || env.includes('interior') || env.includes('luxury') || env.includes('office') || env.includes('residence')) {
    if (env.includes('lab') || env.includes('hospital')) return 'laboratory';
    if (env.includes('luxury')) return 'luxuryInterior';
    if (input.mood === 'dramatic' || input.mood === 'tense') return 'dramatic';
    return 'interior';
  }
  if (input.timeOfDay === 'golden' || input.timeOfDay === 'dawn') return 'goldenHour';
  if (input.timeOfDay === 'sunset' || input.timeOfDay === 'dusk') return 'sunset';
  if (input.timeOfDay === 'night' || input.timeOfDay === 'midnight') return 'moonlight';
  if (input.weather === 'overcast' || input.weather === 'fog') return 'overcast';
  if (env.includes('tropical') || env.includes('island') || env.includes('ocean')) return 'tropicalDay';
  if (env.includes('historical') || env.includes('palace') || env.includes('desert')) return 'historical';
  return 'daylight';
}

export function selectColorGrade(input: LightingDirectionInput): ColorGradePreset {
  const env = (input.environment ?? '').toLowerCase();
  if (env.includes('underwater')) return 'underwaterCinematic';
  if (env.includes('neon') || (env.includes('city') && (input.timeOfDay === 'night' || input.timeOfDay === 'midnight'))) return 'neonNoir';
  if (input.mood === 'horror') return 'horrorSuspense';
  if (input.mood === 'mysterious') return 'mysteriousAtmospheric';
  if (input.timeOfDay === 'golden' || input.timeOfDay === 'sunset') return 'goldenHour';
  if (env.includes('futuristic') || env.includes('space')) return 'coolFuturistic';
  if (env.includes('tropical') || env.includes('island')) return 'brightTropical';
  if (input.mood === 'dramatic' || input.mood === 'tense' || input.weather === 'storm') return 'highContrastDramatic';
  if (input.mood === 'uplifting' || input.mood === 'energetic') return 'vibrantStylized';
  return 'premiumRealistic';
}

export function directLighting(rig: LightRig, options: {
  lightningPulse?: number;
  fireFlicker?: number;
  emergencyPulse?: number;
  rimBoost?: number;
} = {}): LightRig {
  const {lightningPulse = 0, fireFlicker = 0, emergencyPulse = 0, rimBoost = 0} = options;
  return {
    ...rig,
    ambient: rig.ambient + lightningPulse * 0.45,
    key: {
      ...rig.key,
      intensity: Math.max(0.2, rig.key.intensity + lightningPulse * 7.5 + fireFlicker * 0.45 + emergencyPulse * 1.1),
    },
    rim: {
      ...rig.rim,
      intensity: rig.rim.intensity + rimBoost + lightningPulse * 1.8,
    },
  };
}

export function listLightPresets(): LightPreset[] {
  return Object.keys(LIGHT_RIGS) as LightPreset[];
}
