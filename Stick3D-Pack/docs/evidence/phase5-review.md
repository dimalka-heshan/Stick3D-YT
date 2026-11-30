# Phase 5 code and visual review ledger

The requesting-code-review skill dispatched phase5_review as a fresh read-only reviewer. The reviewer inspected the new modules and returned actionable findings. No independent approval of the final render is implied.

Fixed findings:

- Duplicate concept IDs across scenes could resolve the wrong switch. Production-wide concept identity validation added; regression observed failing then passing.
- Inherited asset socket names passed an `in` check. Own-property validation added, testing constructor/toString/__proto__.
- heldBy plus a time-zero ownership event passed parsing then failed compilation. Now a path-based specification error.
- Duplicate shot IDs could skip continuity checks. Enforced unique IDs and compare active shot identity.
- Outgoing camera lens clamping also froze tracked subjects. Lens/path holds now retain production-time subject/eye/focus tracking. Regression observed failing then passing.
- Outgoing transition obstruction checks omitted the previous scene's boxes. Every displayed outgoing view now checks its obstacles, with a regression.
- 60 fps renderer compilation used the native specification fps. DirectedFilm now compiles using actual Remotion fps, matching preflight.
- QA filenames used untrusted story identifiers. Files now use numeric scene/shot indices; the report retains ID mappings.

The whole Node suite passed 59/59 after the review fixes. Subsequent generic DirectedFilm exposure does not alter the evaluators; final typecheck/test logs record final verification. Python metadata/luma tests pass. Earlier failed-test logs remain as regression evidence.

Visual staging corrections before final export:

- Moved the circuit board behind the contact plane and sideways so it no longer hid the engineer's reaching arm; widened the two circuit coverage shots to avoid a distracting partial face.
- Lowered the archive key-light angle, increased fill/ambient and reduced lantern spill. The detective's face is visible and the student's costume no longer carries a large blown-out hotspot.
- Tightened the clue insert and changed lantern glow material to warm light, consistent with its practical source.
- Smoothed effect onset over .4s. The beacon ignition retains its action cue.

Encoded ScienceV5: all six chronological strips inspected, including start/stop walk, reach, closure/current, reopening/extinction, second closure and withdrawal. Actor appearance and held folio stay stable. No visible joint flip remains in the sampled sequence. The demonstration communicates a complete versus interrupted path without text. This is sampled inspection at six fps, not real-time playback or inspection of every decoded frame.

Encoded HistoryV5: all six chronological strips inspected, including the approach, raised lantern, lowering to the first beacon, second keeper response and gradual sunset-to-night change. Both actors and lanterns retain their appearance and spatial positions through the coverage changes. The flames remain tied to the authored beacon positions. Lighting stays readable at night. The warm signal relay is a stylized fictional action; the emitter is not a fire simulation.

Encoded MysteryV5: all six chronological strips inspected, including the short approach, lantern insert, concerned reaction, camera reveal, greeting and settled ending. The lantern and folio remain attached through the greeting, feet remain on the set, and no visible joint flip or prop teleport appears in the samples. The full-resolution 23-second frame confirms separated silhouettes and readable faces. The student is partly visible behind the crate in the opening; this is a clue-and-reaction story rather than a completely concealed identity reveal. The restrained holds and broad floor negative space are creative choices, not evidence of cinematic quality from the numeric checks. This review did not identify a further blocking geometry or continuity defect.

All three encoded films decoded completely: 2,700 frames total, 540 unique six-fps samples and 18 chronological strips. All preflights report zero issues and all media heuristics report zero warnings. These numeric results are separate from the assistant's sampled visual judgment. No external vision model or real-time playback review was used. Final hashes and artifact paths are in phase5-delivery.json.

Final source tests: 60/60 Node tests and three Python tests pass, including an actual one-second 1080p decode and numeric-path regression. Strict TypeScript passes. The bounded actor cache leaves mystery frames 225 and 540 pixel-identical to the prior corrected staging; repeated frame 225 after 540 also matches exactly. Logs and hashes are adjacent to this ledger. This is a performance optimization with a fixed one-sample-per-actor memory bound, not a growing frame cache.

Engineering choices: direct structured-story authoring, no external AI/vision service; conservative collision envelopes with explicit limits; silent test films as requested visual tests. The established legacy voice pipeline remains available. No unresolved reviewer minor findings were reported.
