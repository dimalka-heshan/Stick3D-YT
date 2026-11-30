# Phase 5 implementation plan

The user authorizes implementation and MASTER-PROMPT delegates technical choices. Build inline in the archive workspace; no Git checkout exists. Preserve the earlier renderer and all V4 source files. No dependency changes or hosted AI service required.

## Design

Use a serializable, versioned scene specification, checked by the installed Zod library, then compile it to pure timeline evaluators and the existing V5 components. A creative AI authors the storyboard/specification; this runtime supplies deterministic direction and validation, not a claim of autonomous natural-language understanding. Persistent cast, environments, props and actions use production time. Shots only select views. Intent-based camera defaults are overridable, so the schema is not a finite set of story templates.

Alternatives: one JSX component per production repeats continuity logic; an external generative director adds nondeterminism and credentials; the chosen data/compiler approach permits both hand-authored and AI-authored stories with one executable contract.

## Tasks and interfaces

- [x] sceneSpec.ts: ProductionSchema / parseProduction(unknown), strong types, path-based errors, strict fields and explicit extensions. director.test.cjs tests malformed IDs, nonfinite transforms, overlapping actions/shots, bad transition ranges and ownership.
- [x] director.ts: compileProduction(spec), actorAt(id,time), objectAt(id,time), evaluate(frame,fps). Persistent identities, chained travel, gesture/contact ownership, captured attachment tracks, intent camera defaults. Test random access, 30/60 parity, continuity through cuts, reachable/unreachable contacts and shared assets.
- [x] sceneValidation.ts: preflightProduction(compiled), every output frame, diagnostics, framing, proxy collision/obstruction, ownership/support and cut checks; structured severity/path/frame issues. Safe correction only explicit normalized camera defaults; no hidden asset substitutes. Inject invalid scenes in tests.
- [x] DirectedProduction.tsx / ConceptVisuals.tsx: generic component consuming the compiled production. Reuse V5 environments, premium characters, props, effects, lights and cinematic transitions. Reusable circuit apparatus visualizes a complete versus interrupted current path.
- [x] productions.ts: three original 30-second stories: a circuit experiment, a historical beacon relay, a mystery resolved by revealing a lantern carrier. Multiple motivated views, action/reaction and readable visual causality. Test all specifications and preflight at target fps.
- [x] preflight-director.cjs / render integration: refuse invalid full-frame preflight before export. verify_v5_production.py: decode complete videos, metadata, luma/clip heuristics, boundary comparisons, six-fps strips, file hashes, subjective review status separate from numeric results. Test synthetic good/bad media.
- [x] Render staging stills, correct visible issues, render all three full 1080x1920/30 videos sequentially, inspect decoded temporal strips and full-resolution contacts, rerender affected segments when needed. Verify software repeat/fps samples.
- [x] Update MASTER-PROMPT, production rules, V5 documents, evidence and exact next-session commands. Independent review if available; record any review service failure honestly.

## Review focus

Unknown JSON fields must fail rather than silently disappear. Cut boundaries must not reset world time. Release/handoff must preserve a prop's world matrix. Camera correction must remain fixed over a shot. Visual QA must report heuristic findings without presenting them as semantic/vision approval.

