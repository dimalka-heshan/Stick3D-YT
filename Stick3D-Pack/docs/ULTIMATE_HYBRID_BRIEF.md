# STICK3D V5 — ULTIMATE HYBRID CINEMATIC GRAPHICS AND ANIMATION ENGINE

## 1. ROLE AND DEVELOPMENT MISSION

Act as a principal graphics engineer, AAA game engine architect, professional animated-film director, senior 3D environment artist, technical artist, procedural graphics specialist, shader programmer, character animation engineer, cinematographer, colourist, visual effects supervisor and software architect.

Your mission is to transform the existing Stick3D engine into an advanced, unrestricted, hybrid cinematic video production platform capable of generating exceptionally high-quality, original 30–60-second animated videos entirely through AI-directed, programmatic creation.

The primary objective is to achieve the highest practically possible graphics and animation quality supported by this production method.

Prioritize:

- Realistic and richly detailed 3D environments.
- Premium-quality objects and surroundings.
- Photorealistic or realistically stylized textures.
- Physically convincing materials.
- Attractive, vibrant cinematic colours.
- Natural and expressive character animation.
- Advanced cinematic lighting.
- Sophisticated visual effects.
- Immersive atmospheric environments.
- Professional cinematography.
- Original visual storytelling.
- Maximum creative freedom.
- Reliable automated rendering.

The final output should feel like a professionally directed animated short film rather than a basic programmatically generated explainer.

Do not limit the system to the visual quality of traditional stickman animations.

Maintain the recognizable Stick3D character identity where appropriate, while substantially increasing the realism and sophistication of everything surrounding the characters.

---

## 2. NON-NEGOTIABLE DEVELOPMENT PRINCIPLES

1. Visual quality is the primary objective.
2. Creative freedom must never be restricted by existing assets.
3. Do not turn the engine into a fixed-template video generator.
4. Do not spend excessive development time manually building hundreds of predefined environments, objects or textures.
5. Build the capabilities that allow AI to generate, discover, import, customize and combine high-quality graphics during individual video productions.
6. Reuse existing assets only when they genuinely satisfy the required visual quality.
7. Generate completely new graphics whenever required.
8. Preserve reliable programmatic video generation.
9. Preserve deterministic timeline-based rendering.
10. Avoid unnecessary architectural rewrites.
11. Preserve existing working functionality and backward compatibility wherever practical.
12. Do not sacrifice visual quality solely to reduce token consumption.
13. Do not sacrifice creative freedom solely to reduce rendering time.
14. Do not implement placeholder features and describe them as completed.
15. Never claim successful rendering or validation without actual evidence.
16. Do not introduce unrelated YouTube management, publishing, analytics or dashboard functionality during this graphics development mission.

---

## 3. COMPLETE EXISTING ENGINE INVESTIGATION

Before beginning implementation:

- Read MASTER-PROMPT.md completely.
- Read all existing rules files, style guides and development documentation.
- Inspect the complete repository architecture.
- Examine all existing source files relevant to graphics, animation, rendering, audio, scene construction and production.
- Analyze engine/src/videos/NvidiaV4.tsx as the existing visual quality reference.
- Inspect style/extra.tsx and all existing reusable props and graphical components.
- Investigate existing rendering scripts and setup procedures.
- Investigate previous Remotion, PocketSphinx and dependency installation problems.
- Identify existing implemented capabilities.
- Identify missing capabilities.
- Identify architectural bottlenecks.
- Identify limitations affecting visual fidelity.
- Identify duplicated or inefficient implementations.
- Establish baseline rendering performance and visual quality.

Where possible, execute the existing setup and render representative V4 scenes before modifying the engine.

Create a documented baseline containing:

- Existing visual quality.
- Rendering speed.
- Resource consumption.
- Supported graphics technologies.
- Animation capabilities.
- Current limitations.
- Existing test results.

Do not assume that a capability is missing without inspecting the implementation.

---

## 4. ADVANCED HYBRID GRAPHICS GENERATION ARCHITECTURE

Implement a unified hybrid graphics architecture supporting four complementary creation methods.

### Method A — Existing high-quality assets

Allow the AI director to discover and reuse existing characters, objects, textures, environments, animations and effects when they are suitable for the story.

Support:

- Asset customization.
- Material replacement.
- Colour changes.
- Geometry modifications.
- Scaling.
- Texture replacement.
- Animation adjustments.
- Combining multiple assets.
- Environment restructuring.

Existing assets must be optional creative resources, not mandatory scene templates.

### Method B — External realistic assets

Enable the system to discover, download where authorized, import and customize high-quality external 3D assets.

Support appropriate sources such as:

- Poly Haven.
- ambientCG.
- Sketchfab.
- Kenney.
- Quaternius.
- OpenGameArt.
- Mixamo, subject to supported access and licensing.
- Other commercially permitted public or user-provided asset sources.

Support importing:

- Realistic 3D models.
- High-resolution PBR textures.
- HDRI environments.
- Skeletal animations.
- Rigged characters.
- Vegetation.
- Architectural objects.
- Vehicles.
- Furniture.
- Scientific equipment.
- Historical objects.
- Environmental decorations.

Implement source adapters only where legitimate, documented access is available.

Track source URLs, authors, licenses, attribution requirements, modification permissions and commercial-use permissions.

Never bypass authentication, access restrictions or licensing requirements.

Ensure assets can be cached locally for reproducible rendering.

### Method C — Advanced procedural generation

Enable unrestricted procedural creation of unique graphics using configurable algorithms.

Support procedural generation of:

- Terrain.
- Mountains.
- Valleys.
- Forests.
- Jungles.
- Oceans.
- Rivers.
- Lakes.
- Roads.
- Cities.
- Streets.
- Buildings.
- Interiors.
- Historical civilizations.
- Futuristic environments.
- Alien planets.
- Underground environments.
- Vegetation.
- Rocks.
- Natural formations.
- Architectural details.
- Surface imperfections.
- Environmental decorations.

Support deterministic randomization, configurable parameters and custom generation algorithms.

Procedural scenes must not look repetitive, empty or artificially uniform.

### Method D — Completely custom AI-generated graphics

Provide the AI director with unrestricted capability to generate new:

- TypeScript components.
- Three-dimensional geometry.
- Meshes.
- Materials.
- Textures.
- Vertex shaders.
- Fragment shaders.
- Custom rendering passes.
- Character appearances.
- Character choreography.
- Physics interactions.
- Environmental simulations.
- Particle systems.
- Visual effects.
- Camera movements.
- Lighting configurations.
- Scene compositions.

Support custom production-specific code without requiring changes to the core engine for every new video.

The AI must be able to combine all four creation methods within the same scene.

Do not enforce any fixed asset reuse percentage.

Select the creation method according to visual quality, story requirements, technical feasibility and production efficiency.

---

## 5. NEXT-GENERATION RENDERING ARCHITECTURE

Investigate and implement the highest practically achievable rendering backend while preserving the existing programmatic production workflow.

Evaluate appropriate technologies, including:

- Remotion.
- Three.js.
- React Three Fiber.
- WebGL.
- WebGPU where reliably supported.
- Advanced shader systems.
- Post-processing frameworks.
- Hardware-accelerated rendering.
- Alternative rendering backends where justified.

Do not introduce technologies merely because they theoretically offer higher graphical fidelity.

Benchmark actual compatibility, rendering quality, performance, memory usage and reliability.

If the current renderer is based primarily on SVG, CSS or simulated 2.5D graphics, investigate introducing true three-dimensional rendering for scenes that require realistic environments, geometry, lighting and materials.

Preserve existing 2D and 2.5D capabilities when they remain useful.

Implement or support where technically practical:

- True 3D geometry.
- High-detail meshes.
- Hierarchical scene graphs.
- Physically based rendering.
- High-resolution textures.
- Image-based lighting.
- Environment mapping.
- Dynamic reflections.
- Soft shadows.
- Contact shadows.
- Ambient occlusion.
- Global illumination or convincing approximations.
- Screen-space reflections where supported.
- Volumetric lighting.
- Atmospheric scattering.
- Depth fog.
- Advanced transparency.
- Refraction.
- Subsurface-scattering approximations.
- Depth of field.
- Motion blur.
- Filmic tone mapping.
- Advanced anti-aliasing.
- Custom render passes.
- Multi-layer compositing.
- High dynamic range lighting.

Use technically appropriate approximations when advanced rendering features are not practically supported.

Never describe an approximation as full physical simulation.

All rendering and animation must remain deterministic and controlled by video frame numbers.

---

## 6. ULTRA-QUALITY ENVIRONMENT GRAPHICS

Environment graphics are one of the highest development priorities.

The AI must be capable of generating visually rich, immersive environments specifically designed for each story.

Support the creation of:

- Realistic modern cities.
- Highly detailed streets.
- Luxury interiors.
- Residential environments.
- Ancient civilizations.
- Medieval kingdoms.
- Historical cities.
- Castles and palaces.
- Tropical rainforests.
- Dense jungles.
- Natural wilderness.
- Mountains and valleys.
- Deserts.
- Beaches and oceans.
- Underwater environments.
- Laboratories.
- Hospitals.
- Industrial environments.
- Underground environments.
- Futuristic cities.
- Space stations.
- Alien worlds.

Every environment should support:

### Geometry detail

- Convincing architecture.
- Realistic object proportions.
- Detailed structures.
- Architectural trims.
- Doors and windows.
- Surface variation.
- Natural geometry irregularities.
- Detailed foreground and background objects.

### Environmental depth

- Foreground elements.
- Middle-ground elements.
- Background layers.
- Atmospheric perspective.
- Distant scenery.
- Natural occlusion.
- Environmental scale.
- Meaningful parallax.

### Environmental richness

- Furniture.
- Decorations.
- Vegetation.
- Pipes.
- Cables.
- Signs.
- Street objects.
- Background buildings.
- Equipment.
- Surface imperfections.
- Natural clutter.
- Story-specific environmental details.

### Environmental realism

Avoid:

- Empty rooms.
- Flat backgrounds.
- Plain walls without appropriate details.
- Untextured primitive buildings.
- Repetitive object placement.
- Identical vegetation.
- Incorrect proportions.
- Floating objects.
- Artificially uniform surfaces.
- Environments that look like basic geometric demonstrations.

Create only the detail that benefits the actual camera views.

Use external high-quality assets, procedural generation and custom graphics together to achieve the strongest visual result.

---

## 7. PROFESSIONAL OBJECT AND GEOMETRY GENERATION

Provide the technical capability to generate or import visually convincing objects for arbitrary story requirements.

Support:

- Primitive geometry.
- Custom meshes.
- Parametric geometry.
- Extruded geometry.
- Lathed geometry.
- Curve-based geometry.
- Surface subdivisions where appropriate.
- Organic shapes.
- Mechanical structures.
- Composite objects.
- Custom topology.
- Mesh deformation.
- Instanced objects.

Enable AI to create custom detailed objects rather than representing every object as a collection of simplistic cubes, spheres and cylinders.

Objects should support:

- Correct proportions.
- Appropriate surface detail.
- Material-specific reflections.
- Realistic shadows.
- Normal maps.
- Roughness variation.
- Surface imperfections.
- Mechanical movement.
- Attachment points.
- Object interactions.
- Configurable geometry.

Prioritize visual fidelity for hero objects and objects visible in close-up shots.

Use simpler representations for distant background objects where they do not noticeably affect quality.

---

## 8. ADVANCED MATERIALS AND TEXTURE SYSTEM

Implement a comprehensive material architecture capable of producing highly realistic and attractive surfaces.

Support:

- Physically based materials.
- Base colour and albedo maps.
- Normal maps.
- Roughness maps.
- Metallic maps.
- Ambient occlusion maps.
- Height maps.
- Displacement maps where supported.
- Emissive maps.
- Transparency maps.
- UV transformations.
- Texture blending.
- Texture repetition control.
- Procedural noise.
- Procedural texture generation.
- Surface aging.
- Weathering.
- Scratches.
- Dirt.
- Dust.
- Water accumulation.
- Surface damage.
- Material variation.

Enable realistic representation of:

- Wood.
- Stone.
- Marble.
- Concrete.
- Brick.
- Metal.
- Rust.
- Glass.
- Ceramic.
- Leather.
- Fabric.
- Plastic.
- Rubber.
- Grass.
- Soil.
- Sand.
- Snow.
- Ice.
- Water.
- Wet surfaces.
- Organic materials.
- Vegetation.
- Painted surfaces.

Provide support for custom shader materials.

Objects must visually resemble their intended real-world materials.

Avoid excessive gloss, flat solid colours, unrealistic reflections and obvious texture tiling.

Automatically select appropriate texture resolution according to object importance and camera distance.

Support high-resolution textures, including 2K and 4K textures, where they produce a visible improvement and fit the available rendering resources.

---

## 9. CINEMATIC LIGHTING SYSTEM

Develop a sophisticated lighting system supporting arbitrary AI-directed lighting arrangements.

Support:

- Directional lighting.
- Point lighting.
- Spot lighting.
- Area-light approximations.
- Ambient lighting.
- Hemisphere lighting.
- HDR environment lighting.
- Key lights.
- Fill lights.
- Rim lights.
- Practical lights.
- Emissive lighting.
- Dynamic lighting.
- Animated lighting.
- Volumetric light rays.
- Atmospheric illumination.
- Realistic light attenuation.

Implement configurable:

- Soft shadows.
- Contact shadows.
- Shadow filtering.
- Shadow resolution.
- Ambient occlusion.
- Light temperature.
- Light intensity.
- Exposure.
- Reflected light.
- Environment reflections.

The AI must be able to create unique lighting arrangements for every individual scene.

Support cinematic lighting conditions such as:

- Golden hour.
- Bright natural daylight.
- Beautiful sunset.
- Moonlight.
- Storm lighting.
- Indoor luxury lighting.
- Neon urban lighting.
- Candlelight.
- Historical torchlight.
- Underwater lighting.
- Laboratory lighting.
- Horror lighting.
- Dramatic backlighting.

These are capabilities, not mandatory fixed presets.

Avoid flat lighting, overexposure, excessive darkness and unrealistic shadow behaviour.

Lighting should make scenes feel dimensional, atmospheric, premium and visually appealing.

---

## 10. ADVANCED CINEMATIC COLOUR INTELLIGENCE

Implement a flexible colour-management and grading system.

Each production must receive its own carefully designed visual identity based on the story, mood, audience and artistic requirements.

Support custom:

- Colour palettes.
- Exposure.
- Contrast.
- Saturation.
- Vibrance.
- White balance.
- Colour temperature.
- Highlight treatment.
- Shadow treatment.
- Midtone control.
- Colour balance.
- Tone mapping.
- LUT-based grading where appropriate.
- Selective colour adjustments.
- Atmospheric colour.
- Scene-to-scene colour transitions.

Enable visual directions such as:

- Vibrant cinematic realism.
- Premium colourful animation.
- Golden luxury.
- Teal and orange.
- Rich natural colours.
- Neon futuristic.
- Warm emotional storytelling.
- Dramatic atmospheric storytelling.
- Beautiful pastel environments.
- High-contrast adventure.
- Custom story-specific artistic styles.

Prefer attractive, rich, visually engaging colours while preserving visual clarity and realistic material appearance.

Avoid:

- Dull colours.
- Muddy shadows.
- Excessive saturation.
- Crushed blacks.
- Blown highlights.
- Excessive bloom.
- Uncontrolled neon colours.
- Cheap-looking filters.
- Applying an identical colour treatment to every production.

Colour grading must enhance visual storytelling and establish a memorable cinematic atmosphere.

---

## 11. ADVANCED CHARACTER GRAPHICS AND RIGGING

Improve the Stick3D character system while preserving its recognizable identity where appropriate.

Support:

- Custom body proportions.
- Smooth articulated limbs.
- Anatomically sensible joint positions.
- Hierarchical skeletons.
- Head and neck movement.
- Spine movement.
- Shoulder movement.
- Elbow and wrist movement.
- Pelvis movement.
- Hip and knee movement.
- Ankle movement.
- Hand and foot positioning.
- Facial expressions.
- Eye movements.
- Blinking.
- Hair.
- Clothing.
- Accessories.
- Custom character appearances.

Provide attachment systems for:

- Held objects.
- Clothing.
- Helmets.
- Tools.
- Backpacks.
- Accessories.
- Story-specific equipment.

Support importing or generating other stylized or realistic characters when the story requires them.

Do not force every production to use identical characters.

Eliminate disconnected limbs, broken joints, unnatural geometry stretching and inconsistent character proportions.

---

## 12. PROFESSIONAL NATURAL ANIMATION ENGINE

Develop advanced programmable character animation capabilities.

Support:

- Forward kinematics.
- Inverse kinematics.
- Skeletal pose evaluation.
- Joint constraints.
- Root motion.
- Animation curves.
- Pose interpolation.
- Motion blending.
- Additive animation.
- Partial-body animation.
- Animation layers.
- Procedural animation.
- Custom choreography.
- Motion retargeting where appropriate.
- Ground-contact handling.
- Foot locking.
- Object interaction targets.

Enable the AI to create arbitrary story-specific movements, including:

- Walking.
- Running.
- Turning.
- Jumping.
- Falling.
- Sitting.
- Standing.
- Crawling.
- Climbing.
- Talking.
- Pointing.
- Looking around.
- Reaching.
- Picking up objects.
- Carrying objects.
- Pushing and pulling.
- Opening doors.
- Emotional reactions.
- Multi-character interactions.
- Complex custom action sequences.

Natural movement must include:

- Convincing body weight.
- Balance.
- Natural arm swings.
- Appropriate stride lengths.
- Pelvis movement.
- Torso rotation.
- Anticipation.
- Follow-through.
- Secondary motion.
- Overlapping action.
- Natural movement arcs.
- Appropriate acceleration and deceleration.
- Convincing transitions between poses.

Prevent:

- Foot sliding.
- Floating feet.
- Ground penetration.
- Robotic motion.
- Incorrect hand movement.
- Excessive joint rotation.
- Broken limbs.
- Sudden pose jumps.
- Unnatural arm movements.
- Incorrect object attachment.
- Teleportation between poses.
- Unintentional body distortion.

Implement animation validation and diagnostic tools.

Allow AI to create completely original animation sequences rather than relying exclusively on predefined motion clips.

---

## 13. LIVING AND DYNAMIC ENVIRONMENTS

Environments must feel alive.

Provide programmable environmental animation capabilities for:

- Wind-reactive trees.
- Moving branches.
- Moving grass.
- Vegetation movement.
- Flowing rivers.
- Ocean waves.
- Waterfalls.
- Moving clouds.
- Dynamic weather.
- Falling leaves.
- Floating dust.
- Environmental particles.
- Background traffic.
- Background characters.
- Flickering lights.
- Animated machinery.
- Moving objects.
- Animated screens.
- Dynamic reflections.
- Moving shadows.
- Atmospheric changes.
- Time-of-day transitions.

Environmental motion should be subtle or dramatic according to the scene.

Avoid completely static environments when environmental motion would improve immersion.

Support efficient animation of large numbers of background objects.

---

## 14. EXTENSIVE ADVANCED VISUAL EFFECTS FRAMEWORK

Build a comprehensive programmable visual effects architecture.

The objective is to give AI the capability to create virtually any practical visual effect required by the story.

Do not restrict the engine to a small collection of predefined effects.

### Particle effects

Support:

- Particle emitters.
- GPU acceleration where available.
- Particle forces.
- Gravity.
- Velocity.
- Turbulence.
- Procedural noise.
- Particle trails.
- Particle collisions where practical.
- Colour variation.
- Size variation.
- Emission shapes.
- Lifetime control.
- Particle blending.
- Object-attached emitters.

### Fire and thermal effects

Enable:

- Flames.
- Embers.
- Sparks.
- Smoke.
- Heat distortion.
- Fire propagation approximations.
- Cinematic explosions.
- Glowing heated objects.
- Thermal atmosphere.

### Water and fluid effects

Enable:

- Ocean waves.
- Rivers.
- Waterfalls.
- Splashes.
- Ripples.
- Raindrops.
- Water droplets.
- Underwater distortion.
- Bubbles.
- Steam.
- Flowing liquids.
- Foam.
- Water reflections.
- Water refraction.

### Atmospheric effects

Enable:

- Fog.
- Mist.
- Clouds.
- Atmospheric scattering.
- Volumetric light rays.
- Dust.
- Haze.
- Environmental particles.
- Storm clouds.
- Sunlight shafts.
- Atmospheric depth.

### Weather effects

Enable:

- Rain.
- Snow.
- Wind.
- Lightning.
- Thunderstorm visuals.
- Wet surfaces.
- Dust storms.
- Sandstorms.
- Changing weather conditions.

### Energy and scientific effects

Enable:

- Electricity.
- Electric arcs.
- Energy fields.
- Glowing particles.
- Shockwaves.
- Magnetic field visualizations.
- Scientific visualization effects.
- Holographic effects.
- Light beams.
- Pulses.
- Custom energy simulations.

### Impact and environmental effects

Enable:

- Debris.
- Dust impacts.
- Ground cracks.
- Object fragmentation approximations.
- Collision effects.
- Environmental disturbance.
- Dynamic impact particles.
- Motion trails.
- Speed streaks.

### Custom effect creation

Support arbitrary:

- Custom vertex shaders.
- Custom fragment shaders.
- Procedural effects.
- Effect-specific geometry.
- Multi-pass effects.
- Layered compositing.
- Screen-space effects.
- Object-specific effects.
- Animated shader parameters.
- Effect interactions.

Visual effects must be fully configurable, deterministic and compatible with offline frame-based rendering.

Use as many sophisticated visual effects as meaningfully improve the production, but never overload the scene or obscure the main action.

---

## 15. CINEMATIC CAMERA AND COMPOSITION ENGINE

Develop an unrestricted professional camera system.

Support:

- Establishing shots.
- Wide shots.
- Medium shots.
- Close-ups.
- Extreme close-ups.
- Point-of-view shots.
- Over-the-shoulder shots.
- Tracking shots.
- Dolly movements.
- Camera orbit.
- Crane movements.
- Low-angle shots.
- High-angle shots.
- Top-down views.
- Smooth zooms.
- Dramatic reveals.
- Rack-focus effects.
- Controlled handheld movement.
- Custom camera splines.
- Arbitrary camera paths.
- Target tracking.
- Cinematic camera transitions.

Implement:

- Smooth interpolation.
- Configurable easing.
- Stable camera orientation.
- Camera collision detection where practical.
- Subject tracking.
- Framing validation.
- Camera obstruction detection.
- Focus control.
- Lens configuration.
- Field-of-view adjustment.
- Depth-of-field control.

Provide composition capabilities supporting:

- Rule of thirds.
- Leading lines.
- Foreground framing.
- Visual hierarchy.
- Subject separation.
- Negative space.
- Depth composition.
- Balanced composition.
- Silhouette clarity.
- Visual contrast.

Prioritize vertical 9:16 cinematic framing.

Ensure important subjects and actions remain visible and are not unnecessarily obscured by captions or platform interface overlays.

Avoid excessive camera movement and random angles that do not contribute to storytelling.

---

## 16. ADVANCED CINEMATIC POST-PROCESSING

Implement a flexible post-processing pipeline supporting where practical:

- Filmic tone mapping.
- HDR lighting conversion.
- Bloom.
- Depth of field.
- Motion blur.
- Ambient occlusion.
- Vignette.
- Exposure adjustment.
- Contrast enhancement.
- Colour grading.
- LUT processing.
- Anti-aliasing.
- Lens effects.
- Atmospheric compositing.
- Light shafts.
- Screen-space distortion.
- Controlled sharpening.
- Optional subtle film grain.
- Custom post-processing shaders.
- Multi-pass compositing.

Allow scene-specific and shot-specific post-processing configurations.

Do not apply every available effect indiscriminately.

The final image should remain clean, sharp, detailed, vibrant and professionally graded.

---

## 17. INTELLIGENT AI CREATIVE DIRECTOR

Develop a production workflow that enables future AI sessions to act as professional creative directors.

For every new script, the AI must:

1. Understand the narrative.
2. Identify important story events.
3. Determine the appropriate artistic direction.
4. Design an original visual identity.
5. Develop a cinematic storyboard.
6. Identify all required characters.
7. Identify all required environments.
8. Identify all required objects.
9. Determine required materials and textures.
10. Determine appropriate lighting.
11. Design character choreography.
12. Design environmental animation.
13. Design camera shots.
14. Design visual effects.
15. Determine colour-grading requirements.
16. Evaluate existing asset suitability.
17. Discover appropriate licensed external assets when beneficial.
18. Generate procedural content where appropriate.
19. Generate completely custom graphics where necessary.
20. Assemble the final scenes.
21. Render preliminary frames and animations.
22. Inspect actual visual outputs.
23. Correct graphical and animation defects.
24. Improve weak or visually unattractive scenes.
25. Render the final production.

The AI director must not merely select predefined templates.

Support arbitrary scene construction through structured scene specifications combined with unrestricted custom code.

Provide an extensible production-specific workspace for each individual video.

---

## 18. VIEWER ENGAGEMENT AND VISUAL STORYTELLING

Develop production capabilities that support highly engaging short-form videos.

Every production should support:

- An immediately compelling opening frame.
- Strong visual hooks.
- Visually understandable action.
- Clear storytelling without relying entirely on narration.
- Meaningful visual progression.
- Dynamic environmental composition.
- Beautiful colours.
- Cinematic movement.
- Interesting visual discoveries.
- Suspense and anticipation where appropriate.
- Unexpected visual reveals.
- Satisfying visual conclusions.

Use shot changes according to narrative requirements.

Avoid:

- Long periods of visually static content.
- Repetitive camera movements.
- Empty backgrounds.
- Excessive captions replacing visual storytelling.
- Unnecessary transitions.
- Random visual effects.
- Repeated scene structures.
- Distracting movement.
- Visual clutter.

Design for audience enjoyment, clarity, curiosity and sustained attention through excellent storytelling and visual quality.

Do not assume that adding more effects automatically improves viewer retention.

---

## 19. STORY AND VISUAL CONTINUITY

Implement continuity systems that maintain consistency throughout each individual video.

Preserve:

- Character identity.
- Character proportions.
- Clothing.
- Accessories.
- Object ownership.
- Object positions.
- Environment geometry.
- Materials.
- Lighting direction.
- Camera screen direction.
- Character emotions.
- Character movement.
- Weather conditions.
- Time-of-day progression.
- Action progression.

Prevent:

- Unexpected character appearance changes.
- Objects disappearing.
- Characters teleporting.
- Inconsistent scale.
- Incorrect object placement.
- Unmotivated lighting changes.
- Scene continuity errors.
- Sudden movement discontinuities.

Continuity must be maintained without restricting creative camera changes or story-driven environmental transitions.

---

## 20. INTELLIGENT HYBRID ASSET MANAGEMENT

Implement a comprehensive asset registry and discovery system.

The registry should track:

- Asset identifiers.
- Asset categories.
- Asset descriptions.
- Source locations.
- Asset formats.
- Licence information.
- Texture availability.
- Material definitions.
- Geometry complexity.
- Animation compatibility.
- Character attachment compatibility.
- Asset dimensions.
- Quality characteristics.
- Cached locations.
- Validation status.

Support:

- Asset discovery.
- Authorized downloads.
- Import validation.
- Automatic scaling.
- Coordinate-system normalization.
- Material conversion.
- Geometry optimization.
- Texture optimization.
- Asset caching.
- Duplicate detection.
- Asset replacement.
- Custom asset registration.

New high-quality graphics created during individual video productions may be added to the asset registry when they are useful for future productions.

Do not require all custom graphics to become permanent reusable components.

Avoid unnecessary accumulation of low-quality or duplicate assets.

The AI must always be free to ignore the registry and create completely original graphics when required.

---

## 21. TOKEN-EFFICIENT PRODUCTION ARCHITECTURE

Optimize token consumption without compromising visual quality.

Implement a compact AI-readable capability manifest containing:

- Available graphics capabilities.
- Rendering capabilities.
- Animation interfaces.
- Material interfaces.
- Camera interfaces.
- Lighting interfaces.
- Visual effects interfaces.
- External asset integration interfaces.
- Procedural generation interfaces.
- Custom graphics extension points.

Future video-generation sessions should not need to repeatedly read the complete engine source code.

Support:

- Compact scene specifications.
- Structured JSON where suitable.
- Custom TypeScript extensions.
- Selective asset-index retrieval.
- Targeted code generation.
- Targeted scene modifications.
- Cached technical context.
- Incremental scene rendering.
- Efficient error correction.

Do not regenerate technical infrastructure unnecessarily.

Do not regenerate an entire video to correct a small issue in one scene.

Generate custom code whenever the compact scene specification cannot express the required creative result.

Do not enforce artificial token limits that prevent high-quality productions.

The objective is intelligent token utilization, not minimum token consumption at any cost.

---

## 22. RENDERING QUALITY PROFILES

Implement four configurable rendering profiles.

### Preview

Designed for rapid visual inspection.

- Reduced resolution.
- Reduced texture quality.
- Simplified shadows.
- Reduced particle density.
- Limited post-processing.
- Fast rendering.

### Standard

Designed for ordinary production.

- Full HD support.
- Good texture quality.
- Reliable shadows.
- Standard effects.
- Balanced resource consumption.

### Cinematic

Default production profile.

- 1080 × 1920 vertical video.
- High-quality textures.
- Detailed geometry.
- Advanced lighting.
- Soft shadows.
- Contact shadows.
- Ambient occlusion.
- High-quality visual effects.
- Cinematic post-processing.
- Professional colour grading.
- High-quality anti-aliasing.

### Ultra

Maximum practical graphical fidelity.

- Maximum useful texture resolution.
- Maximum useful geometry detail.
- Highest supported lighting quality.
- Advanced shadow quality.
- Advanced reflections.
- Sophisticated visual effects.
- Advanced post-processing.
- Maximum practical visual refinement.
- Optional higher-resolution rendering and downsampling.

Do not automatically enable expensive features that provide no visible improvement.

Allow per-scene quality overrides.

Prioritize final image quality in Cinematic and Ultra modes.

Document supported GPU, CPU and cloud-rendering requirements.

---

## 23. PERFORMANCE AND RESOURCE OPTIMIZATION

Implement optimization techniques without unnecessarily reducing visible quality.

Support:

- Geometry reuse.
- Material reuse.
- Asset caching.
- Texture caching.
- Geometry instancing.
- Frustum culling.
- Visibility optimization.
- Level-of-detail systems.
- Camera-distance-aware texture resolution.
- Efficient particle systems.
- Scene-specific asset loading.
- Resource disposal.
- Memory management.
- Efficient frame evaluation.
- Parallel rendering where supported.
- Hardware acceleration where available.

Use shot-specific optimization.

Objects outside the camera view should not consume unnecessary rendering resources.

Important foreground objects must retain high visual quality.

Do not prematurely optimize at the expense of artistic quality.

Benchmark actual performance rather than making unsupported assumptions.

---

## 24. RENDERING RELIABILITY AND COMPATIBILITY

Ensure reliable production rendering across supported environments.

Investigate and validate:

- Windows local rendering.
- Linux rendering.
- Headless Chromium.
- Remotion rendering.
- Cloud rendering.
- GitHub Actions compatibility.
- Hardware-accelerated rendering.
- Software-rendering fallback where practical.
- Dependency installation.
- Asset loading.
- Texture loading.
- Shader compilation.
- Font loading.
- Audio synchronization.
- Final MP4 export.

Support:

- 1080 × 1920 vertical video.
- 30 FPS.
- Optional 60 FPS.
- Optional higher-resolution output.
- Deterministic frame rendering.
- Reproducible production builds.

Ensure compatibility with the existing narration, caption and audio workflows.

Do not claim that high-end graphics will render efficiently on ordinary cloud runners until benchmarked.

Provide clear fallback behaviour and explicit error reporting.

Never silently replace a failed high-quality effect with a visibly inferior alternative without reporting it.

---

## 25. AUTOMATED GRAPHICS AND ANIMATION QUALITY INSPECTION

Implement a comprehensive validation pipeline.

### Scene-state validation

Check for:

- Invalid geometry.
- Missing textures.
- Invalid material references.
- Missing assets.
- Broken character attachments.
- Invalid transformations.
- Incorrect object scales.
- Impossible joint rotations.
- Invalid camera coordinates.
- Invalid lighting parameters.
- Missing shader resources.
- Incorrect effect configuration.

### Animation validation

Check for:

- Foot sliding.
- Ground penetration.
- Broken limbs.
- Unnatural hand movement.
- Sudden pose discontinuities.
- Excessive joint velocity.
- Floating objects.
- Character teleportation.
- Incorrect object interactions.
- Movement clipping.
- Character continuity errors.

### Visual validation

Use representative frame extraction, contact sheets, rendered previews and actual motion sequences.

Inspect for:

- Weak environmental detail.
- Primitive-looking objects.
- Unconvincing textures.
- Poor material quality.
- Unnatural lighting.
- Excessive darkness.
- Overexposure.
- Poor composition.
- Camera obstruction.
- Distracting visual effects.
- Visual repetition.
- Incorrect character proportions.
- Clipping.
- Floating objects.
- Excessive texture repetition.
- Incorrect reflections.
- Weak colour grading.

Use vision-model-based inspection only when genuinely available.

Clearly distinguish automated mathematical validation from subjective artistic inspection.

### Refinement

Implement targeted correction workflows.

Correct only the affected scenes, objects, materials, animation sequences or effects where possible.

A successful render alone does not constitute a successful production.

---

## 26. MANDATORY VISUAL QUALITY BENCHMARK

Create and render representative demonstration scenes using the upgraded hybrid engine.

These demonstrations must validate capabilities rather than become mandatory production templates.

### Demonstration 1 — Realistic tropical rainforest

Include:

- Rich vegetation.
- Realistic terrain.
- Detailed rocks.
- Flowing water.
- High-quality textures.
- Moving foliage.
- Atmospheric depth.
- Volumetric sunlight.
- Beautiful natural colours.
- Cinematic camera movement.

### Demonstration 2 — Detailed historical city

Include:

- Convincing architecture.
- Detailed streets.
- Historical objects.
- Realistic stone and wood materials.
- Background activity.
- Character movement.
- Golden-hour lighting.
- Atmospheric dust.
- Cinematic composition.

### Demonstration 3 — Futuristic neon city

Include:

- Detailed urban geometry.
- Realistic reflective surfaces.
- Wet streets.
- Atmospheric lighting.
- Animated signs.
- Environmental particles.
- Advanced reflections.
- Custom shader effects.
- Vibrant cinematic colour grading.

### Demonstration 4 — Premium realistic interior

Include:

- Detailed furniture.
- Convincing fabric materials.
- Wood and marble textures.
- Glass.
- Realistic lighting.
- Soft shadows.
- Contact shadows.
- Reflections.
- Natural object placement.
- Professional camera composition.

### Demonstration 5 — Dramatic environmental storm

Include:

- Rain.
- Wind.
- Dynamic vegetation.
- Water effects.
- Lightning.
- Atmospheric fog.
- Moving clouds.
- Wet materials.
- Environmental particles.
- Dramatic lighting and camera direction.

### Demonstration 6 — Natural animation showcase

Include:

- Walking.
- Running.
- Turning.
- Sitting.
- Standing.
- Jumping.
- Gestures.
- Emotional reactions.
- Object interactions.
- Multi-character choreography.

Inspect motion from multiple camera angles.

Correct visible animation defects.

---

## 27. COMPLETE CINEMATIC PRODUCTION VALIDATION

Produce at least one complete original 30–60-second animated short using the upgraded hybrid workflow.

The video must contain:

- Original story-specific environments.
- Detailed objects.
- High-quality materials.
- Realistic textures.
- Natural character movement.
- Beautiful cinematic colours.
- Meaningful environmental animation.
- Advanced lighting.
- Multiple cinematic camera shots.
- Appropriate visual effects.
- Coherent scene transitions.
- Consistent character identity.
- Strong visual storytelling.
- Existing narration and caption compatibility.

Use a combination of existing assets, external licensed assets, procedural generation and custom graphics whenever these methods provide meaningful benefits.

Do not hardcode a separate demonstration renderer that bypasses the production architecture.

Render and inspect the actual production.

Identify weak scenes and improve them.

Compare the final results against the existing NvidiaV4.tsx quality reference and other representative V4 renders.

Record measurable and observable improvements.

---

## 28. PERMANENT VIDEO PRODUCTION RULES

Update MASTER-PROMPT.md and all relevant rules files so that every future video-generation session automatically follows the upgraded hybrid production workflow.

The permanent instructions must require the AI to:

- Prioritize maximum practical graphical quality.
- Design original cinematic worlds.
- Generate unique environments.
- Use realistic textures and materials.
- Create detailed objects.
- Use beautiful, attractive colour palettes.
- Apply professional cinematic lighting.
- Create natural character animations.
- Design story-specific choreography.
- Use meaningful visual effects.
- Create original camera compositions.
- Maintain visual continuity.
- Select the best hybrid graphics creation method.
- Import licensed realistic assets when beneficial.
- Generate custom graphics whenever required.
- Avoid unnecessary visual repetition.
- Render preliminary previews.
- Inspect actual visual outputs.
- Correct identified defects.
- Produce the highest practical final quality.

Do not allow future production sessions to default to basic primitive graphics merely because they are easier to generate.

Do not restrict future AI directors to predefined environments, fixed assets, animations or visual templates.

---

## 29. DEVELOPMENT EXECUTION REQUIREMENTS

Complete implementation in dependency-aware phases.

Recommended order:

Phase 1: Existing architecture investigation and baseline benchmarking.

Phase 2: Advanced hybrid rendering architecture.

Phase 3: External asset integration and procedural graphics capabilities.

Phase 4: Environment, geometry, material and texture systems.

Phase 5: Character rigging and natural animation.

Phase 6: Lighting, cinematic cameras and colour grading.

Phase 7: Advanced visual effects and environmental animation.

Phase 8: Intelligent creative direction and scene compilation.

Phase 9: Automated quality inspection.

Phase 10: Rendering optimization, compatibility and final validation.

After each phase:

- Inspect implemented code.
- Run relevant tests.
- Run appropriate render demonstrations.
- Fix discovered defects.
- Update implementation status.
- Record architecture decisions.
- Record unresolved limitations.
- Save a clear handover for subsequent development.

If context or execution limits prevent completion of the entire mission, preserve working changes and create a precise continuation document.

Do not sacrifice implementation quality by rushing through all phases.

Do not return only a development plan.

Perform the actual implementation.

---

## 30. REQUIRED DOCUMENTATION AND DELIVERABLES

Create or update:

- MASTER-PROMPT.md
- docs/V5_ARCHITECTURE.md
- docs/V5_IMPLEMENTATION_STATUS.md
- docs/V5_HANDOVER.md
- docs/V5_VISUAL_STANDARDS.md
- docs/V5_CAPABILITY_MANIFEST.md
- docs/V5_HYBRID_GRAPHICS_GUIDE.md
- docs/V5_ASSET_INTEGRATION.md
- docs/V5_ANIMATION_GUIDE.md
- docs/V5_RENDERING_GUIDE.md
- docs/V5_VISUAL_EFFECTS_GUIDE.md
- docs/V5_PRODUCTION_WORKFLOW.md
- docs/V5_QUALITY_ASSURANCE.md
- docs/V5_BENCHMARKS.md
- docs/V5_KNOWN_LIMITATIONS.md

Deliver:

1. Updated working source code.
2. Integrated hybrid graphics architecture.
3. Advanced rendering capabilities.
4. External asset import capabilities.
5. Procedural graphics generation capabilities.
6. Custom graphics extension capabilities.
7. Advanced materials and textures.
8. Natural character animation capabilities.
9. Cinematic camera and lighting systems.
10. Advanced visual effects capabilities.
11. Living environment capabilities.
12. Intelligent scene direction.
13. Visual quality inspection.
14. Token-efficient production interfaces.
15. Rendering quality profiles.
16. Automated tests.
17. Actual demonstration renders.
18. Before-and-after visual comparisons where possible.
19. Rendering benchmarks.
20. Complete cinematic test production.
21. Updated permanent master prompt.
22. Updated distributable engine package.

Classify each feature as:

- Implemented and validated.
- Implemented but partially validated.
- Partially implemented.
- Blocked.
- Not implemented.
- Unsupported by the selected rendering backend.

Document evidence and limitations honestly.

---

## FINAL ACCEPTANCE CRITERIA

The completed Stick3D V5 system must enable future AI sessions to generate completely original, visually stunning cinematic animated videos using any appropriate combination of existing assets, licensed external assets, procedural generation and fully custom graphics.

The system must provide:

- Highly realistic or realistically stylized environments.
- Rich environmental detail.
- Premium objects and materials.
- High-quality textures.
- Beautiful cinematic colours.
- Natural and expressive animation.
- Sophisticated visual effects.
- Dynamic environments.
- Professional camera work.
- Excellent visual storytelling.
- Original artistic direction.
- Reliable programmatic rendering.
- Maximum practical creative freedom.

The system must not be a fixed-template video generator.

It must function as a programmable professional animation studio where AI acts as the creative director, environment artist, animator, cinematographer, shader programmer, colourist and visual effects artist.

Reuse what is excellent.

Import what provides superior quality.

Generate what is missing.

Customize everything necessary.

Never allow existing assets or predefined templates to limit the creative or graphical quality of a production.

The ultimate goal is to achieve the highest practically possible graphics and animation quality available through this hybrid programmatic video generation method.

Begin by investigating the existing repository and establishing the baseline. Then implement the upgrade systematically. Continue actual development rather than merely describing what should be developed.