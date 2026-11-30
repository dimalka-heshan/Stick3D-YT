# Visual effects interfaces

Use EnvironmentalParticles with explicit effect config, frame and fps for rain/snow/mist/dust/fire/smoke/sparks/splash/debris/wind/impact/motes. Seed/count/lifetime/extent/velocity are configurable; rendering is instanced and bounded. ElectricArc supports deterministic branched lightning. These are authored particle/arc approximations, not physically simulated fire, fluid or collision propagation.

Use FlowWater with explicit seconds for analytic ripples and moving highlights. WindAt/waveAt can drive other custom geometry; wind vegetation uses seeded spatial phase. LightShafts uses faded transparent cones, not shadow-aware volumetric scattering. The Last Light example's StormSky shader moves procedural noise with global seconds and a timed lightning flash changes the real key-light intensity.

For a custom effect, author TSX/GLSL inside the production folder and mount through ProductionExtensions.world. Pass time from WorldContext; never accumulate a realtime clock. Generate/validate shared geometry once, update instance matrices/uniforms from explicit time, account for shader displacement in culling bounds and dispose owned buffers/materials. Do not dispose loader-cached source resources. If it changes collision/contact geometry, provide matching pure targets/proxies and tests.

Post: grade/bloom/depth blur/camera smear/vignette/grain and MSAA are available through CinemaPost. Motion smear is a screen-vector approximation, not per-object motion blur. ImageLighting reflects a cached environment, not a live scene. Actual SSR, refractive water, heat distortion, LUT processing, voxel fog and fluid simulation are not delivered by these components. State these limits instead of relabeling approximations.
