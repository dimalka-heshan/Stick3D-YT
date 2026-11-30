# Phase 6 release plan and design

The detailed Phase 6 brief and MASTER-PROMPT delegate implementation choices. Execute inline in this archive workspace. No Git repository or architectural migration is required.

Retain the director, rig and renderers. A rewrite adds regression risk; a documentation-only release leaves integration gaps. The chosen approach adds small compatibility adapters, tests, reproducible release tooling and measured renders.

- [x] Audit all source areas, previous phase records and runtime ownership; run baseline tests/typecheck and record inventory.
- [x] Expose preview/standard/cinematic quality names as compatible aliases of the existing three tiers. Preserve cinema/hero values and pixels. Test validation and budgets.
- [x] Integrate frame-rate-aware captions and explicit local audio into DirectedFilm. Reject missing caption data rather than silently ignoring captions=true. Test invalid timing/path and 30/60 boundaries. Render a clearly labeled synthetic sync fixture, never fake narration.
- [x] Cache static asset bounds within each preflight invocation, keeping returned boxes independent. Benchmark full-frame validation and bounded evaluator memory without promising a GPU speedup.
- [x] Run all automated suites, preflight references, representative V4/V5 stills, quality samples and audio-enabled final export. Decode outputs and inspect samples; compare only matched content where valid.
- [x] Add local/Linux instructions, release matrix, known limits, source manifest and deterministic ZIP packaging excluding dependencies, caches and failed staging. Verify every packaged member and fresh extracted installation/tests where practical.
- [x] Update master/rules/handover/status and deliver actual archive, examples, test and benchmark results. Classify cloud/narration/subjective quality limits honestly.

Review focus: silent muting of audio-enabled stories; false caption success; frame-rate hardcoding; stale cached mutable bounds; accidentally packaging private runtime caches; conflating V4/V5 artistic differences with measured improvement.

