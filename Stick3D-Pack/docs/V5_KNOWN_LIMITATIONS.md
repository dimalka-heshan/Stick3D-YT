# Hybrid feature status and limits

The Ultimate Hybrid brief is broader than the released engine. This matrix prevents a working import/render foundation from being mistaken for an unrestricted AAA renderer. Evidence is recorded per feature; V5_BENCHMARKS is the current output ledger.

| Feature | Classification | Boundary |
| --- | --- | --- |
| Existing V4/2D/2.5D and true3D V5 | Implemented and validated | Legacy source guard and new baseline stills; original V4 mix remains absent. |
| Persistent directed scenes, natural rig/gait/gestures/props | Implemented and validated | Existing authored contact/motion tests and encoded studies; arbitrary terrain/mesh physics remains outside scope. |
| Custom production-owned TSX worlds/shaders/light/grade | Implemented and validated | Mounted through shared DirectedFilm; custom code must author proxies/tests. JSON does not execute arbitrary code. |
| Asset discovery/provenance/offline hash cache | Implemented and validated | Local registration/search plus documented Poly Haven API; no authentication bypass. Copyright ownership remains a reviewed declaration. |
| External model loader | Implemented but partially validated | Embedded uncompressed GLB rendered; named imported clips/skeleton cleanup implemented, but imported animated/skinned model not rendered. No automatic retargeting. |
| External source coverage | Partially implemented | Poly Haven texture/HDR API and explicit local GLB/PBR/HDR imports. No automatic Sketchfab/Mixamo/Kenney/other account integrations. Authorized files from those sources may be registered only after licensing review. |
| PBR/normal/roughness, HDR IBL | Implemented and validated | Actual downloaded maps and HDR rendered. Reflection is from environment image, not live scene. |
| Metal/AO/displacement/emissive/alpha texture channels | Implemented but partially validated | Typed loader support, but shipped acquired surfaces exercise color/normal/roughness. UV/topology/alpha ordering require authoring and visual checks. |
| Texture coverage/budget selection | Partially implemented | Pure helper selects real cached variants at shot-authoring time.1K downloaded examples;2K/4K acquisition available. No automatic screen-space streaming or per-object universal LOD system. |
| Seeded terrain/scatter/wind/analytic water/shafts | Implemented and validated | Pure numeric tests plus rendered examples; stylized geometry. No erosion, fluid conservation, ray-marched volumetric integration or real ocean/refraction simulation. |
| Ultra/per-scene quality and expanded grade | Implemented but partially validated | Parsed budgets/color controls and cinematic examples; full Ultra benchmark/downsample comparison remains separate. No LUT or selective-color workflow. |
| Real narration portability | Implemented and validated | Actual English source alignment after Windows fixes; no listening approval/semantic accuracy score. Multilingual/tokenization beyond English is not implemented. |
| Dynamic shadows, filtered key/contact approximation | Implemented and validated | Current direct lighting and contact art; not general ambient occlusion or GI. |
| WebGPU | Not implemented | Existing Three support does not make current R3F8/GLSL pipeline compatible automatically. No migration justified by a measured result. |
| SSR, path-traced GI, true SSS, voxel/volumetric fog | Not implemented in selected pipeline | Physically costly features could be added with a separate compatibility/quality benchmark; not described as impossible for all backends. |
| Cloth/finger rig, general collision/rig retarget, fluid/fire simulation | Not implemented | Existing pose/contact/particle approximations remain explicitly labeled. |
| Cloud/Linux/GitHub Actions execution | Implemented but unvalidated instructions | Portable tooling and configuration exist; no actual remote run in this environment. Ordinary runner performance is unverified. |
| Automated subjective vision/direct prose-to-film model | Not implemented | Human/assistant authors structured scenes and reviews actual outputs. No external vision service configured. |

No feature is silently downgraded after failure. The cold-loading and instanced-disposal failures found during development remain in logs and must be fixed before a final clip is claimed. The capability clips demonstrate available tools, not a guarantee that every generated world meets photorealism or premium artistic standards. Environment realism, story causality and fine secondary motion remain production-specific refinement work.
