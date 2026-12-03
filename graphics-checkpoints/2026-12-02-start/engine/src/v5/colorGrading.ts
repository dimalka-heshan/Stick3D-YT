export type Grade={
  exposure?:number; saturation?:number; contrast?:number; warmth?:number;
  bloom?:number; aperture?:number; vignette?:number; grain?:number;
  vibrance?:number;whiteBalance?:readonly [number,number,number];shadowTint?:string;highlightTint?:string;tintStrength?:number;
  ssao?:number; godRays?:number; sunScreen?:readonly [number,number]; haze?:number; hazeColor?:string;
  /** Approximate camera blur vector in UV units. Supply from frame-derived motion. */
  motion?:readonly [number,number];
};

export const COLOR_GRADING_PRESETS = {
  premiumRealistic:{
    exposure:-.08,contrast:1.06,saturation:1.05,vibrance:.14,warmth:.02,
    whiteBalance:[1.01,1.0,.99] as const,shadowTint:'#d8e6f5',highlightTint:'#fff3df',tintStrength:.16,
    bloom:.12,vignette:.14,grain:.004,ssao:.34,haze:.12,
  },
  vibrantStylized:{
    exposure:-.04,contrast:1.09,saturation:1.18,vibrance:.26,warmth:.06,
    whiteBalance:[1.02,1.01,.98] as const,shadowTint:'#c9dff7',highlightTint:'#ffecc8',tintStrength:.18,
    bloom:.15,vignette:.13,grain:.003,ssao:.32,haze:.08,
  },
  colorfulAnimated:{
    exposure:.02,contrast:1.07,saturation:1.24,vibrance:.30,warmth:.08,
    whiteBalance:[1.03,1.01,.97] as const,shadowTint:'#d4e8ff',highlightTint:'#fff0c4',tintStrength:.14,
    bloom:.14,vignette:.10,grain:.002,ssao:.28,haze:.06,
  },
  goldenHour:{
    exposure:-.06,contrast:1.08,saturation:1.14,vibrance:.22,warmth:.28,
    whiteBalance:[1.06,1.01,.93] as const,shadowTint:'#899ec9',highlightTint:'#ffd594',tintStrength:.26,
    bloom:.20,vignette:.18,grain:.004,ssao:.32,haze:.20,godRays:.22,
  },
  coolFuturistic:{
    exposure:-.12,contrast:1.12,saturation:1.08,vibrance:.18,warmth:-.22,
    whiteBalance:[.95,1.01,1.06] as const,shadowTint:'#8ec4f5',highlightTint:'#d8f7ff',tintStrength:.24,
    bloom:.22,vignette:.18,grain:.004,ssao:.36,haze:.14,
  },
  highContrastDramatic:{
    exposure:-.14,contrast:1.18,saturation:1.02,vibrance:.12,warmth:-.04,
    whiteBalance:[1.0,.99,1.01] as const,shadowTint:'#8da9cc',highlightTint:'#ffe5bf',tintStrength:.24,
    bloom:.16,vignette:.24,grain:.006,ssao:.42,haze:.16,
  },
  brightTropical:{
    exposure:.02,contrast:1.06,saturation:1.20,vibrance:.28,warmth:.10,
    whiteBalance:[1.02,1.02,.98] as const,shadowTint:'#a7e8eb',highlightTint:'#fff2c4',tintStrength:.18,
    bloom:.14,vignette:.10,grain:.002,ssao:.28,haze:.14,godRays:.18,
  },
  mysteriousAtmospheric:{
    exposure:-.18,contrast:1.10,saturation:.96,vibrance:.14,warmth:-.12,
    whiteBalance:[.96,1.0,1.05] as const,shadowTint:'#7ca4c4',highlightTint:'#ffdca8',tintStrength:.28,
    bloom:.18,vignette:.24,grain:.006,ssao:.38,haze:.26,
  },
  horrorSuspense:{
    exposure:-.26,contrast:1.16,saturation:.86,vibrance:.08,warmth:-.18,
    whiteBalance:[.93,1.01,1.04] as const,shadowTint:'#6c9494',highlightTint:'#d8e6de',tintStrength:.34,
    bloom:.16,vignette:.30,grain:.009,ssao:.44,haze:.24,
  },
  underwaterCinematic:{
    exposure:-.10,contrast:1.08,saturation:1.14,vibrance:.20,warmth:-.28,
    whiteBalance:[.88,1.04,1.10] as const,shadowTint:'#4695ad',highlightTint:'#a6fff7',tintStrength:.32,
    bloom:.18,vignette:.22,grain:.004,ssao:.30,haze:.30,godRays:.26,
  },
  neonNoir:{
    exposure:-.14,contrast:1.14,saturation:1.18,vibrance:.26,warmth:-.14,
    whiteBalance:[.96,.99,1.05] as const,shadowTint:'#70a8df',highlightTint:'#ff9ce0',tintStrength:.26,
    bloom:.24,vignette:.22,grain:.005,ssao:.38,haze:.18,
  },
} satisfies Record<string, Grade>;

export type ColorGradePreset = keyof typeof COLOR_GRADING_PRESETS;

export function resolveGrade(preset?: ColorGradePreset, override?: Grade): Grade {
  const base = preset ? COLOR_GRADING_PRESETS[preset] : COLOR_GRADING_PRESETS.premiumRealistic;
  return {...base, ...override};
}
