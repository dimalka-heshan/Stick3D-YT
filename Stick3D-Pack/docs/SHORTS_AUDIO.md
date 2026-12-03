# Local Shorts audio

Run the usual Shorts preview and final commands with `production.json`. The CLI adds mood-matched local music to new productions. With an adjacent `narration.txt`, each nonblank line is a reusable speech segment and the CLI also prepares captions and narration ducking. An existing explicit `media.audio` is used as supplied. For a silent production, omit narration and set `"music": "off"` in `audio.json`.

## Setup

Install FFmpeg and FFprobe and run `python -m pip install -r 00-setup/requirements-v5.txt` in the existing project Python. First use installs the selected voice engine if needed. These commands set up the engines explicitly from `Stick3D-Pack`.

```powershell
python tools/shorts_audio.py setup kokoro
python tools/shorts_audio.py setup chatterbox
```

The installer provisions CPython 3.11 through uv and reuses its download cache. Kokoro ONNX uses CPU inference and roughly 121 MB of weights and voices. Chatterbox uses PyTorch with CUDA where available, or CPU when explicitly selected on a CPU machine. Its English checkpoint needs approximately 3.2 GB plus dependency space. Setup pins a compatible Setuptools release for the bundled Perth watermark runtime. Use `--torch-backend cpu` for a CPU-only Chatterbox installation or `--torch-backend cu124` for a compatible CUDA configuration. On Windows, Torch and ONNX Runtime require the Microsoft Visual C++ runtime. Setup reports download and checksum failures.

Upstream model information is available with the [Kokoro-82M model card](https://huggingface.co/hexgrad/Kokoro-82M), [Kokoro ONNX releases](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0) and [Chatterbox repository](https://github.com/resemble-ai/chatterbox).

Use `STICK3D_AUDIO_OFFLINE=1` to prohibit automatic installation and block Python network connections during speech generation. The runtime reads the installed files directly. `STICK3D_PYTHON` selects the project Python used by the Shorts command. Keep `.audio-cache/` local. It stores models, isolated environments, segment audio, music analysis, mastered stems and track history. Delete it only if you intend to reinstall and rebuild those caches.

## Authoring

| Preset | Voice | Mix |
| --- | --- | --- |
| `CINEMATIC` (default) | Chatterbox on detected NVIDIA hardware with at least 6 GiB VRAM, otherwise Kokoro | Music, ambience, authored and measured scene cues, AAC master |
| `FAST` | Kokoro CPU | Music and cues with ambience off by default |
| `CUSTOM` | Select `model`, `voice`, `speed`, `emotion`, or a local `voiceover` | All levels, score, ambience, noise cleanup and cues are configurable |

Default voice `am_michael` is an American male Kokoro preset. Other voices include `am_adam`, `am_fenrir`, `af_heart`, `af_bella`, `af_nicole`, `bm_george` and `bf_emma`. Chatterbox uses a local reference synthesized in the selected Kokoro voice, or its built-in voice with `"voice": "builtin"`. Chatterbox varies emphasis and guidance by emotion. Kokoro expresses these settings through pacing and the script's punctuation. The default delivery follows the story mood, and per-line options can override it. Recordings are relative to `audio.json`. The direct CLI also supports `--voiceover FILE` and explicit legacy Windows SAPI `--voice "Microsoft Zira Desktop"`.

Use this shape for an adjacent `audio.json`.

```json
{
  "preset": "CINEMATIC",
  "mood": "science",
  "voice": "am_michael",
  "emotion": "curious",
  "segments": {"2": {"emotion": "suspense", "pause": 0.32}},
  "timing": "fixed",
  "anchors": [{"at": 12.2, "word": "lights", "edge": "start"}],
  "events": [{"word": "lights", "sfx": "ding", "offset": 0.02, "db": -9}],
  "volumes": {"music": 0.10, "duckedMusic": 0.05}
}
```

Each anchor binds an existing source timeline time `at` to a one-based word `occurrence` and optional `edge` and `offset`. Keep anchors in increasing order in both timelines. Anchors map shots, camera keys, gestures, reaches, travel, practical lights, ownership, effects and concept controls. The director still checks framing, constraints and continuity afterward. `timing: "fit"` additionally adjusts total duration to speech plus a tail, within 25% of the authored duration. Fixed timing uses bounded pacing adjustment. Cut or rewrite text if it exceeds the speech budget. Compound terms, numerals and acronyms outside the PocketSphinx lexicon need spoken forms in adjacent `spoken.json` and a pronunciation check. Alignment resolution is 10 ms. Caption cards respect sentence boundaries.

Optional `sfx.json` remains a list of `{ "t": 1.5, "sfx": "click", "db": -6 }` cues. `events` can additionally use a spoken word. Cues can use existing synthesized sounds or `footstep`, `thunder` and `explosion`. The command samples real planted-foot transitions and scores authored changes such as switches, impacts, sparks and camera-led transitions. Lab and industrial room tone and weather beds are derived from the visual scene. Explicit cues take precedence near an automatically detected beat.

## Music library

`python tools/shorts_audio.py catalog` indexes local music in `../assets/audio/music`. Place downloaded tracks in that directory on each checkout. Git excludes the downloaded files. Pass another directory to inspect it, or set `musicDirectory` relative to `audio.json`. The catalogue reports duration, audio-derived energy, approximate tempo with confidence, mood scores, genre or a broad texture estimate, and rights status.

Keep `music-licenses.json` in the music directory. Key each record by the track's catalogue SHA-256 digest and specify `source`, `terms` and `attribution`. Use an empty attribution string only when the terms require no credit, and retain the evidence used to make that determination. A filled record documents your verification. Artist names and file names alone provide no rights evidence.

The automatic selector uses the title, story context and scene objectives. It includes the supplied `../assets/audio/music` library, avoids the last successfully exported recording when an eligible alternative exists, and falls back to an original score if the library has no eligible tracks. Set `"allowUnverifiedMusic": false` for verified-only selection. Additional music directories require an explicit `true` to include unverified tracks. The audio report shows the selected track, license status and any recorded attribution. Selection, analysis and mixing run locally. `music` accepts `auto`, `off`, `procedural`, a filename, or a full catalogue digest.

## Review and delivery

Inspect `preview/audio.json` and its `stems` directory. The four 48 kHz WAV stems start at 100% for narration, 10% for music, 12% for ambience and 20% for effects. Music eases down to 5% under speech and returns smoothly in pauses. The track continues across cuts, crossfades at loop seams, and fades in over 0.8 seconds and out over 1.4 seconds. FX, compression and two-pass mastering run locally.

Listen to the AAC or final MP4 and check spoken names, intentional pauses, music under speech, effect timing and caption/cut alignment around important beats. The CLI remeasures actual MP4 audio and requires −14 LUFS ±1 and a maximum of −1 dBTP. Existing caller-supplied audio keeps its legacy delivery behavior. Audio-only changes can reuse cached picture. Changes to caption pixels and scene timing affect the relevant picture chunks. Remove unused revisions periodically if WAVs and cached renders accumulate.

## Windows benchmark

The 35-second circuit explainer exported at 1080 × 1920/30 FPS. All 1,050 frames decoded, 86 words aligned, and the final stereo AAC measured −14.02 LUFS and −1.61 dBTP. Detectable waveform offset was zero in the 56 sampled voiced windows. Re-aligning isolated AAC narration gave a median word-boundary change of 0 ms and a maximum of 60 ms. Full-mix forced alignment sometimes assigned instrumental or room-tone pauses to adjoining words. Caption timing uses the isolated narration. [Final video](../99-exports/v5/shorts/audio-upgrade/One-Tiny-Gap-Mastered.mp4) · [Measurement report](../99-exports/v5/shorts/audio-upgrade/benchmark.json)

The initial final render took 966 seconds on Intel ANGLE with model setup and validation activity running concurrently. A six-shot cache replay took 39 seconds and reproduced the original bytes. A later caption revision reused four shots and took 338 seconds. Revising one narration line reused five of six speech segments. The catalogue indexed 28 tracks with unverified terms, so the film uses an original procedural score.

Kokoro regenerated narration with local network access blocked. Chatterbox produced built-in and reference-conditioned samples offline and passed a six-second Shorts audio preparation and preflight run on CPU. CUDA performance and listening-based naturalness still need separate evaluation. Automated tests passed for 85 Node cases and 37 Python cases.
