---
name: stick3d-video
description: Generate an original, narrated cinematic YouTube Short from a topic with the local Stick3D-YT engine. Use for Stick3D video production and scene revisions, including JSON authoring, asset selection, previews and final renders.
---

# Stick3D video

Open the `Stick3D-YT` checkout and work from `Stick3D-Pack`. Read `docs/V5_CAPABILITY_MANIFEST.md` and the relevant sections of `docs/SHORTS_WORKFLOW.md`. Use the user’s topic and creative instructions. Default to a 30–40 second original English script and vertical 1080 × 1920 at 30 FPS.

1. Write a short story with a visible hook, concrete demonstration and payoff. Choose a concept that the catalogue can show faithfully. Run `node engine/scripts/shorts.mjs catalog "relevant terms" 12` to discover assets and presets. Use more focused queries as needed.
2. Create `production.json` and adjacent `narration.txt` (one beat per nonblank line). Use the circuit example as a shape reference. Author data only for routine productions. Use distinct staging and keep caption space clear.
3. Add `audio.json` only for overrides and important word anchors. The Shorts command selects local music by mood at 10% and ducks it to 5% under narration. It reports the selected track and its license status. See `docs/SHORTS_AUDIO.md` for options. Keep effects sparse. Use `STICK3D_AUDIO_OFFLINE=1` to require an installed model.
4. Run `node engine/scripts/shorts.mjs preview production.json JOB_DIR`. Review `preview/audio.json`, the contact sheet and key spoken/action beats. Check focal action, clipping, contacts and readable captions. Try up to two authored revisions in new job directories and report unresolved defects.
5. Run `node engine/scripts/shorts.mjs final production.json JOB_DIR`. It reuses cached audio and unchanged picture chunks. Inspect `final/contact.jpg`, actual encoding around action beats, and AAC loudness and peaks in `final/report.json`. Deliver `final/short.mp4` with duration, render time and any remaining issues.

Use the installed local backend (ANGLE by default on Windows). The report identifies the WebGL adapter. Software is an explicit fallback. Post the MP4 to YouTube only on explicit request.
