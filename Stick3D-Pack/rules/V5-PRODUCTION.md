# V5 production rules

Hybrid production authority: read V5_CAPABILITY_MANIFEST and V5_PRODUCTION_WORKFLOW. Existing assets are optional creative tools. Use licensed external assets with recorded provenance, procedural generation and production-specific TSX/GLSL when they improve the story. Never constrain scenes to the current catalogs or impose a reuse quota. Reuse the renderer/rig; customize world content through typed extensions. Prefer cinematic quality and scene-specific art direction, then inspect actual output. Custom geometry must provide its own supports/proxies/tests; offline registry validation is mandatory for imports. Current limits remain explicit in V5_KNOWN_LIMITATIONS.

Current release operations are in docs/V5_RELEASE.md. New narrated specifications must provide media.audio and real aligned media.words. Use render-demo.mjs for preflight and single-source audio mux. Preview/standard/cinematic profiles reuse established settings; do not rebuild the renderer. Validate and inspect final encoded audio/caption boundaries and visual motion before delivery.

These rules apply to new V5 productions and supersede conflicting legacy 720p defaults. Keep old V4 source and timing unchanged.

1. Read MASTER-PROMPT.md and all current V5 handovers. Use 1080×1920 at 30 or 60 fps. Reuse the established rig, graphics, environments, motion and cinematic adapters.
2. Author a strongly typed ProductionInput or validate JSON with parseProduction. Use one persistent identity/appearance per character and one persistent definition per prop. Do not create new JSX renderers for each story.
3. Write objectives, visible causes/actions/reactions and motivated shots. Consider three different visual ideas per beat and log the selected approach. The director's shot intents are configurable defaults, not a fixed story template.
4. Keep action, emotion, prop ownership and light changes in absolute production time. Camera keys alone use shot-local time. Supply actual supports, reachable targets, grip offsets and obstacle proxies.
5. Run full-output-fps preflight. Unknown assets, malformed data, overlapping action ownership, invalid durations, unreachable full contacts, broken attachments and protected-point framing failures must stop export. Report conservative collision warnings for inspection.
6. Automatic camera corrections must be fixed across a whole take and recorded. Do not silently move objects, invent assets, change identities or reset actions to conceal errors.
7. Render staging frames, then the actual full production. Decode all frames, verify metadata, inspect six-fps temporal strips and full-resolution contact/cut frames. Correct problems and render affected ranges again.
8. Machine checks are deterministic evidence, not subjective approval. Record separate observations for readability, emotion and visual storytelling. No vision API or audio listening is implied.
9. Narration requires real word timing, captions and verified voice/SFX. Explicitly silent tests contain no fake soundtrack. The missing original V4 mix remains a real error.
10. Update the production ledger, public APIs, validation evidence and handover. Never mark a phase complete from documents or source alone.

