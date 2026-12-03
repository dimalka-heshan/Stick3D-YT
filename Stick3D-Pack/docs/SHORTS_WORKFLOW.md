# Make a cinematic Short from a topic

Invoke `$stick3d-video` in the checkout with a topic and any creative direction. Codex supplies the original story, narration, asset choices and scene JSON. The local tools perform speech synthesis, alignment, rendering and verification. There is no second model call, paid video API, or per-video source file. Topic interpretation happens in the skill session. The CLI starts from JSON.

## Commands

Run from `Stick3D-Pack`. Initial setup uses the existing `npm ci` in `engine`, FFmpeg and FFprobe on PATH, Python with `00-setup/requirements-v5.txt`, and Remotion’s Chromium. Audio setup downloads only the voice runtime selected for the production. See [audio setup and settings](SHORTS_AUDIO.md).

```powershell
node engine/scripts/shorts.mjs catalog "circuit laboratory marble" 10
node engine/scripts/shorts.mjs catalog "" 12 gesture
node engine/scripts/shorts.mjs preview examples/shorts/circuit/production.json shorts-work/circuit
node engine/scripts/shorts.mjs final examples/shorts/circuit/production.json shorts-work/circuit
```

Use `check` with the same arguments for preflight alone. `preview` runs preflight and captures up to two 324 × 576 frames per shot. Inspect the contact sheet before `final`. Output folders are one-time use to preserve revisions. To revise, create a fresh job directory, edit the scene JSON, and preview again. `final` writes `short.mp4` after metadata and decode checks. FFmpeg runs locally and only selected frames are written for visual review.

## Author a production

Use the [circuit example](../examples/shorts/circuit/production.json) as a schema example, then choose the views and objects your story needs. For a topic with no exact concept asset, stage the explanation with existing demonstrable props or use a visual analogy the narration clearly identifies. Preserve subject identity and lighting direction across angles. Use a wide establishing shot only when it explains spatial relationships. Give the actual demonstration a close-up.

| Field | Use |
| --- | --- |
| `id`, `title`, `context`, `duration`, `fps`, `quality` | Story identity and timing. Use whole output frames for edit boundaries. Default to `cinematic`, `30` FPS, 1080 × 1920. |
| `actors`, `objects` | Global cast and prop definitions. Choose `cast`, `prop`, `travel` and `gesture` catalogue entries. Set object support height or attachment sockets and define meaningful motion windows. |
| `scenes[]` | A contiguous interval with environment, lighting, `grade.preset`, cast, props and optional weather or concept visuals. `customWorld` accepts built-in `biome` entries. |
| `scenes[].hybrid` | Optional `hdri`, `floor` with registry `texture`, `position`, `size` and `repeat`, and `models` with registry `asset`, `position`, `height`, `yaw` and `supportY`. Assign obstacle boxes to important model geometry. With a catalogue environment, use `floor.replace` for a full-coverage textured floor. Built-in biomes have their own HDR lighting. |
| `scenes[].setMaterials` | Optional overrides by catalogue environment surface slot, such as `wall` or `trim`. Control tint, roughness and normal-map strength for the lens. |
| `shots[]` | Global `start`/`end`, dramatic `intent`, `motivation`, `subject`, and `protect` targets for the action. Camera key times are shot-local. `autoFrame` tests a finite set of distance and heading changes. |
| `effects`, `concepts` | Timed particles and authored demonstrations, such as a circuit with a switch curve and inverse kinematics contact. Keep important geometry in the center of the phone frame. |
| `media`, `captions` | Generated from adjacent `narration.txt`. Use `audio.json` anchors to map picture events to aligned words. Explicit existing media bypasses audio preparation. |

For material choice, prefer varying roughness, believable scale, and local PBR textures from the catalogue. Use separation between foreground, story action and the background. Limit emissive bloom and use readable warm/cool light contrast. Existing depth, shadow, rig and motion systems drive the scenes. Inspect contact, silhouette and material defects at the lens you actually use.

## Cache and validation

Each final shot is cached at its absolute output-frame range. Cache keys include visual scene data, transition dependencies, caption pixels’ source cues, render settings, adapter, source and selected registry file hashes. Global cast, concepts and attachment edits can invalidate multiple shots. A soundtrack-only change keeps picture chunks reusable and remuxes audio. Cache entries under `engine/.shorts-cache` keep the encoded picture and its checksum. Corrupted entries are re-rendered. Different jobs can reuse valid chunks. Deleting this local cache is safe when render jobs are idle.

Selected PBR, HDR and GLB assets are checked for missing files and digest mismatch before Chromium opens. The director checks motion, object support, authored obstruction boxes and protected action points at every frame. Custom meshes and general visual intersections still need authored geometry proxies and contact-sheet review. The preview uses final graphics settings at reduced resolution. The encoded contact sheet reports sampled exposure flags for human judgment. Use at most two targeted revisions for ordinary production. Do not deliver a file after blocking preflight, decode or stream failures.

`STICK3D_GL` selects the backend and `STICK3D_CONCURRENCY` sets one to eight workers. ANGLE is the default for this command. Read `webGL.renderer` in the report to confirm the adapter. Switch to `swangle` explicitly if the machine needs software rendering. Rendering, alignment, mixing and cache reuse are local. Available duration and usage evidence should be reported separately from any subjective graphics assessment.

## Verified 35-second benchmark

*One Tiny Gap* demonstrates why an open switch turns a lamp off. Its six shots share one laboratory, two characters and a circuit board. The film uses the same battery and bulb before and after each switch movement, with the visuals timed from the narration. The data includes a PBR marble floor, HDR lighting, subdued wall normals, contact shadows and ambient motes. See [the film](../99-exports/v5/shorts/circuit/One-Tiny-Gap.mp4), [the encoded contact sheet](../99-exports/v5/shorts/circuit/contact.jpg), and [the switch cue frames](../99-exports/v5/shorts/circuit/switch-cues.jpg).

| Stage | Local time |
| --- | ---: |
| Speech, alignment, and SFX mix | 6.0 s |
| Preview, including preflight and bundling | 68.2 s |
| Preview frame capture within that stage | 23.5 s |
| Cold final export | 776.3 s |
| Picture render and encode within that stage | 738.7 s |
| Final replay with all six shots cached | 26.6 s |

The measured production steps totaled 14m 10s. From initial script creation to the finished encode, the development benchmark took 23m 52s, including revisions and implementation. The export used two local Chromium workers with the Intel GPU through ANGLE. The replay reused all six shots and produced the same MP4 checksum.

The final is 35.000 seconds at 1080 × 1920 and 30 FPS. FFprobe decoded 1,050 frames. Eighteen encoded samples passed the exposure heuristic, and six additional frames show switch and lamp states around the narrated cues. Re-alignment of the AAC stream recovered 86 words with a median 10 ms boundary difference and a maximum of 40 ms. The synthetic Windows voice remains audible as TTS. The secondary student is partly cropped in some demonstration shots. Surface quality and shot readability were assessed visually from the samples.

The [benchmark report](../99-exports/v5/shorts/circuit/benchmark.json) records timings, output checks and the available Codex session token counters. Those counters cover development and tool use in this turn. Local execution made zero model API or paid video generation calls. The benchmark has no isolated per-video credit measurement.
