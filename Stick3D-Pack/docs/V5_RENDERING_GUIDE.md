# Rendering and quality

## Graphics refinement — 2026-12-02

CinemaPost now extracts a filtered 4x4 source footprint at quarter resolution and applies separable Gaussian bloom before its existing final grade/depth/AO/haze approximations. Two small color targets and extract/blur materials have explicit disposal. This supersedes earlier descriptions of single-pass/ring-tap bloom; the ordinary quality profiles remain in force. It is not temporal motion blur, path tracing or general physically based volumetrics.

Key shadows use light-space texel snapping with the authored fixed radius; light direction is preserved and fill/rim targets are independent. New procedural material recipes share a bounded cache of CPU pixel channels, with separate owned Texture objects per consumer. See V5_GRAPHICS_UPGRADE.md for validation and integration boundaries.

Active backend: pinned Three0.170 / R3F8 / Remotion4 WebGL in headless Chromium. True3D, MeshStandard/Physical materials, GLB, HDR PMREM, custom GLSL and the existing post target work within this backend. WebGPU would require adapting synchronous renderer initialization and GLSL post passes; no migration or WebGPU quality/performance claim is made. Existing2D/2.5D/V4 remain available.

| Tier | Shadow map | MSAA request | Particles | Post |
| --- | --- | --- | --- | --- |
| preview | off | native canvas AA |45%| off |
| standard / cinema |1024|2|75%| grade/bloom |
| cinematic / hero |1536|4|100%| grade/bloom, optional depth/smear |
| ultra |2048|8 capped by driver|max authored| same passes, larger budgets |

Ultra is an explicit budget profile, not a promise of new GI/SSR. Per-scene quality overrides are supported. Cinema/hero aliases retain older behavior. New hybrid examples select cinematic; older production defaults remain for compatibility.

`scene.grade` supports exposure, contrast, saturation, warmth, vibrance, whiteBalance RGB multipliers, shadowTint/highlightTint and tintStrength, bloom, aperture, vignette and grain. Extension callbacks can supply per-shot dynamic grade. Defaults for new color fields are neutral. Tone mapping is filmic; split tint is an artistic multiplier rather than a measured camera white-balance calibration. LUT/selective-color processing remains future work.

Windows: use the existing setup-v5.ps1 only when dependencies/browser need setup. From engine: npm ci, npm run typecheck, npm test. Set STICK3D_GL=angle or swangle explicitly; no silent fallback. STICK3D_CONCURRENCY defaults2. STICK3D_SCALE=.5 produces reduced preview output;1 produces1080×1920;2 permits larger/downsample workflows at higher memory cost. Keep encoded dimensions even for H.264. Scale is recorded in the manifest. Do not interpret reduced-size tests as full-resolution performance evidence.

Render `node scripts/render-demo.mjs HybridShort ../99-exports/v5/hybrid/HybridShort.mp4`. Range argument is inclusive start-end. Whole-timeline preflight runs even for a range. Asset-cache validation precedes registered hybrid renders. Final normalized spec and metadata live alongside output. Standard tools still render prior productions.

For a new story JSON, set STICK3D_SPEC to its path; its id/fps/duration must match the Root composition. This avoids edits to core render/preflight logic for each video. For audio, the mux may explicitly pad at most one final output frame of silence when rounding raw duration upward; the exact tailPaddingSeconds is recorded. Missing audio or larger gaps still fail. Four-argument finalizeAudio callers retain strict behavior. prep_voice.py now recommends ceil(duration*30), replacing its obsolete extra-frame heuristic.

Linux/cloud: same locked npm install and scripts, FFmpeg/FFprobe/Python/Pillow and browser system libraries; provide REMOTION_BROWSER if necessary. Actual remote Linux/cloud and GitHub Actions runs remain unverified. Ordinary CPU runners may be very slow for HDR/PBR/Ultra; measure a representative clip before planning a production. See V5_RELEASE.md for prior setup findings. No high-end cloud efficiency claim is made.

Optional Python voice/inspection setup: `python -m pip install -r 00-setup/requirements-v5.txt` from the project root, using the same interpreter that launches prep_voice.py. The pins record the already installed/validated PocketSphinx5.1.1, NumPy2.5.5 and Pillow13.0.0; no Python dependency reinstall was required here. FFmpeg/FFprobe are separate PATH executables. The Windows graphics bootstrap intentionally does not install the voice stack. On other Python/platform combinations, installation itself remains to be verified; surface failures instead of silently omitting alignment.

Resource policy: memoized owned geometry, instanced vegetation/particles, local cached files, loader-cached sources, clone-only texture/material disposal, commit-owned PMREM targets, bounded actor cache, per-validation static bounds. Frustum culling remains Three's default. Imported LOD meshes can be authored with normal Three LOD in a production extension; automatic general mesh simplification is not implemented.
