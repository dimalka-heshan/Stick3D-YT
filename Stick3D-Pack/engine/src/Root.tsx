import React from "react";
import {HybridMotion} from './videos/HybridMotion';
import {HybridShort} from './productions/last-light';
import {ComparisonV4,ComparisonV5} from './videos/ComparisonV5';
import {ReleaseV5Preview,ReleaseV5Standard,ReleaseV5Cinematic} from './videos/ReleaseV5';
import {ScienceV5,HistoryV5,MysteryV5} from './v5/DirectedProduction';
import { Composition } from "remotion";
import {JsonShort,defaultJsonShort,jsonShortMetadata} from './v5/JsonShort';
import "@fontsource/inter/900.css";
import { Main } from "./Main";
import { NvidiaV4 } from "./videos/NvidiaV4";
import { CharacterV5Demo } from "./videos/CharacterV5Demo";
import { PremiumV5Showcase, PREMIUM_SECONDS } from "./videos/PremiumV5Showcase";
import { AnimationV5Showcase, ANIMATION_SECONDS } from "./videos/AnimationV5Showcase";
import { AnimationV5Library, LIBRARY_SECONDS } from "./videos/AnimationV5Library";
import { CinematicV5Showcase, CINEMATIC_SECONDS } from "./videos/CinematicV5Showcase";
// DURATION: set durationInFrames = ceil(voiceover_seconds * 30). Use --props or edit per video.
export const Root: React.FC = () => <>
  <Composition id="Stick3DShort" component={JsonShort} width={1080} height={1920} fps={30} durationInFrames={900} defaultProps={defaultJsonShort} calculateMetadata={jsonShortMetadata}/>
  <Composition id="HybridMotion" component={HybridMotion} width={1080} height={1920} fps={30} durationInFrames={1560}/>
  <Composition id="HybridShort" component={HybridShort} width={1080} height={1920} fps={30} durationInFrames={1080}/>
  <Composition id="HybridShort60" component={HybridShort} width={1080} height={1920} fps={60} durationInFrames={2160}/>
  <Composition id="ComparisonV4" component={ComparisonV4} width={1080} height={1920} fps={30} durationInFrames={60}/>
  <Composition id="ComparisonV5" component={ComparisonV5} width={1080} height={1920} fps={30} durationInFrames={60}/>
  <Composition id="ReleaseV5Preview" component={ReleaseV5Preview} width={1080} height={1920} fps={30} durationInFrames={120}/>
  <Composition id="ReleaseV5Standard" component={ReleaseV5Standard} width={1080} height={1920} fps={30} durationInFrames={120}/>
  <Composition id="ReleaseV5Cinematic" component={ReleaseV5Cinematic} width={1080} height={1920} fps={30} durationInFrames={120}/>
  <Composition id="ScienceV5" component={ScienceV5} width={1080} height={1920} fps={30} durationInFrames={900}/>
  <Composition id="ScienceV560" component={ScienceV5} width={1080} height={1920} fps={60} durationInFrames={1800}/>
  <Composition id="HistoryV5" component={HistoryV5} width={1080} height={1920} fps={30} durationInFrames={900}/>
  <Composition id="MysteryV5" component={MysteryV5} width={1080} height={1920} fps={30} durationInFrames={900}/>
  <Composition id="Main" component={Main} width={720} height={1280} fps={30} durationInFrames={60} />
  <Composition id="NvidiaV4" component={NvidiaV4} width={720} height={1280} fps={30} durationInFrames={661} />
  <Composition id="CharacterV5Demo" component={CharacterV5Demo} width={1080} height={1920} fps={30} durationInFrames={240} />
  <Composition id="CharacterV5Demo60" component={CharacterV5Demo} width={1080} height={1920} fps={60} durationInFrames={480} />
  <Composition id="PremiumV5Showcase" component={PremiumV5Showcase} width={1080} height={1920} fps={30} durationInFrames={PREMIUM_SECONDS * 30} />
  <Composition id="AnimationV5Showcase" component={AnimationV5Showcase} width={1080} height={1920} fps={30} durationInFrames={ANIMATION_SECONDS * 30} />
  <Composition id="AnimationV5Showcase60" component={AnimationV5Showcase} width={1080} height={1920} fps={60} durationInFrames={ANIMATION_SECONDS * 60} />
  <Composition id="AnimationV5Library" component={AnimationV5Library} width={1080} height={1920} fps={30} durationInFrames={LIBRARY_SECONDS * 30} />
  <Composition id="CinematicV5Showcase" component={CinematicV5Showcase} width={1080} height={1920} fps={30} durationInFrames={CINEMATIC_SECONDS * 30} />
  <Composition id="CinematicV5Showcase60" component={CinematicV5Showcase} width={1080} height={1920} fps={60} durationInFrames={CINEMATIC_SECONDS * 60} />
</>;
