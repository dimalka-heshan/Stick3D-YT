# Hybrid quality assurance

For the environment refinement, compare `99-exports/v5/graphics-upgrade/before` against `final-v4` at matched frames/settings; `before-after.jpg` and `comparison.json` retain images and descriptive metrics. The comparison is not a numerical aesthetic score. Source/build/preflight/review evidence uses `docs/evidence/graphics-upgrade-*`. Check the final delivery JSON and encoded-film review separately from still approval. Review caught insufficient plant clearance and unfiltered small-emitter bloom; the corrected geometry bounds and 4x4 HDR extraction must remain intact.

Run npm test/typecheck in engine and Python unittest discovery in tools. Run tools/hybrid_assets.py validate before rendering imported assets. Missing paths, modified file bytes, unsafe GLB external resources, unclear permissions and incompatible transforms must be errors, not substitutions. The registry records reviewed licensing declarations; it is not a copyright adjudicator.

The director checks full-frame skeleton/contacts/velocity/continuity/framing and authored obstacles. For customWorld, catalog-set envelope checks are deliberately skipped; supply real custom proxies. Arbitrary custom shader topology, imported mesh collisions and artistic readability are not automatically certified. Production code needs its own meaningful tests where the common checks do not apply.

Run verify_v5_production.py VIDEO NORMALIZED_SPEC QA_DIR for full decode, dimensions/fps/frame count, luminance/change heuristics, six-fps shot strips and overview. Inspect these actual outputs and full-resolution interactions. Numeric warnings can be intentional at a hard cut or lightning flash; document actual observation. Zero warnings do not certify realism or storytelling.

Require cold/warm seek checks for loaded PBR/HDR/GLB. The initial hybrid run exposed blank cold frames; compare background-only failure hashes with hybrid-asset-readiness.log. After the explicit loading barrier, repeated frame30/570 checks matched. Resource tests and static GLB evidence do not prove animated-model/long-session GPU behavior.

Audio: verify decoded pulses/caption boundaries using the synthetic fixture for engineering sync. Actual narration must also pass real aligner/word count/duration checks. A real English example was aligned after Windows temp/interpreter fixes; no listening, semantic alignment accuracy or multilingual guarantee is implied. Keep missing V4mix.wav an explicit failure.

Classify evidence per feature as implemented/validated, partially validated, partial, blocked, not implemented or unsupported. Keep continuation tasks specific. Never mark this broad mission complete merely because the code compiles or one short renders.
