# Licensed local asset integration

Stick3D caches assets before rendering. `tools/hybrid_assets.py` uses only Python's standard library. Local registration, search and validation work offline. Explicit acquisition and remote discovery use the documented public Poly Haven API with the `Stick3D-HybridAssets/1.0` application User-Agent. **Powered by Poly Haven**: [polyhaven.com](https://polyhaven.com).

## Shipped resources

Acquired and validated on 2026-11-28. These are original downloaded bytes, with local SHA-256 and byte counts recorded in `engine/public/hybrid/registry.json`.

| Registry ID | Resource and credit | Cached bytes |
| --- | --- | ---: |
| `ph_aerial_rocks_04` | Rob Tuytel, Poly Haven; mossy cliff rock PBR, 1024x1024 color/OpenGL normal/roughness | 2,533,931 |
| `ph_american_walnut_veneer` | Jenelle van Heerden, Poly Haven; walnut PBR, 1024x1024 color/OpenGL normal/roughness | 1,685,839 |
| `ph_marble_01` | Rob Tuytel, Poly Haven; clean beige marble slabs for interior floors/walls, 1024x1024 color/OpenGL normal/roughness | 507,107 |
| `ph_cobblestone_01` | Rob Tuytel, Poly Haven; aged gray paving setts with moss joints, 1024x1024 color/OpenGL normal/roughness | 1,459,409 |
| `ph_brown_mud_leaves_01` | Rob Tuytel, Poly Haven; damp brown soil with small green leaves/moss, 1024x1024 color/OpenGL normal/roughness | 3,337,357 |
| `ph_venice_sunset` | Greg Zaal, Poly Haven; RGBE HDR environment, 1024x512 | 1,440,400 |
| `khronos_avocado` | Microsoft, Khronos glTF Sample Assets; GLB with embedded buffers and images | 8,110,040 |

Total: **19,074,083 bytes across seventeen files**, seven records. All seven resources carry CC0-1.0. Poly Haven's catalog description may mention its maximum 8K/16K size; this cache deliberately contains the smaller 1K variants.

Poly Haven's [asset license](https://polyhaven.com/license) permits commercial use, modification and redistribution. Its live API service has separate [API terms](https://github.com/Poly-Haven/Public-API/blob/master/ToS.md), including visible provider credit and an identifying User-Agent. The CLI prints that credit during live discovery/acquisition. The renderer reads local files and does not call that API. The Microsoft model's [official asset README](https://github.com/KhronosGroup/glTF-Sample-Assets/blob/main/Models/Avocado/README.md) names its creator and CC0 release. The registry preserves those provenance URLs, download URLs, permission basis and attribution decisions.

## Commands

Run from the archive root:

```powershell
python tools/hybrid_assets.py validate
python tools/hybrid_assets.py search moss --type texture
python tools/hybrid_assets.py search avocado --type model
python tools/hybrid_assets.py search marble --type texture
python tools/hybrid_assets.py search cobblestone --type texture
python tools/hybrid_assets.py polyhaven-search wood --type texture --limit 8
python tools/hybrid_assets.py acquire-polyhaven aerial_rocks_04 --type texture --resolution 1k
python tools/hybrid_assets.py acquire-polyhaven venice_sunset --type hdri --resolution 1k
python tools/hybrid_assets.py register path/to/asset-spec.json
```

`--public-root path/to/public` before the command selects a different cache. A repeat acquisition validates and reuses the registered asset without a network request. A conflicting resolution/type or duplicate ID fails explicitly; use `--id` for deliberate resolution variants. The default remains `ph_<slug>`. A cached ID cannot silently resolve to another source slug. Cache 1K and 4K of the same surface under separate IDs, then reference the intended ID from the renderer:

```powershell
python tools/hybrid_assets.py acquire-polyhaven marble_01 --type texture --resolution 1k
python tools/hybrid_assets.py acquire-polyhaven marble_01 --type texture --resolution 4k --id ph_marble_01_4k
python tools/hybrid_assets.py search marble --type texture
```

The first command keeps the existing `ph_marble_01` identity; the second creates `ph_marble_01_4k`. Repeating either command validates and reuses its own cached variant offline. The shipped cache contains the 1K version only; the 4K command is an explicit optional acquisition and was exercised with controlled API fixtures, not an additional real download. The Python interface accepts `acquire(public, slug, kind, resolution='1k', asset_id=None)`.

Use one writer at a time. Registry replacement is atomic; interrupted file copies can leave unreferenced hash files, which are safe to review and remove manually.

The [official API documentation](https://github.com/Poly-Haven/Public-API/blob/master/swagger.yml) describes `/assets`, `/info/{id}` and `/files/{id}`. Acquisition uses only the documented default endpoints and URLs returned by `/files`; no login, key, scraping, or downloaded code runs. It restricts requests to Poly Haven's HTTPS API/download hosts, caps each download at 128 MiB, and checks the provider's byte count and MD5 before copying. Local storage is `hybrid/files/<sha256>.<extension>` relative to the public root. Existing identical content is reused and `validate` reports repeated references.

Use `ph_marble_01` for the luxury interior, `ph_cobblestone_01` for city paving, and `ph_brown_mud_leaves_01` for rainforest floor. Their source footprints are 1.5m, 2.4m, and 1.3m respectively; choose repeat/scale in the scene deliberately. The original aerial-rock material remains suitable for cliffs and rocky terrain.

Automatic acquisition supports three JPG PBR channels or Radiance HDR. GLB acquisition from other providers is an explicit local registration step. Download the original file from its documented source, review its license, and supply the metadata below. The shipped Avocado came from the direct GLB link in its official README; no conversion was needed.

## Local specification and registry contract

A registration spec uses the same metadata as a registry record, with file paths pointing to original local inputs. Relative inputs resolve against the specification file's directory. Example:

```json
{
  "id": "my_surface",
  "type": "texture",
  "name": "My Surface",
  "description": "A production surface supplied by its creator",
  "author": "Creator Name",
  "source": {
    "provider": "Creator",
    "url": "https://example.com/original-asset",
    "licenseUrl": "https://example.com/asset-license"
  },
  "license": "CC0-1.0",
  "permission": "Creator explicitly released this asset under CC0",
  "commercialUse": true,
  "modificationAllowed": true,
  "attribution": "Creator Name; credit optional under CC0",
  "dimensionsMeters": [2, 0, 2],
  "normalization": {
    "metersPerUnit": 1,
    "upAxis": "Y",
    "note": "Two-meter texture footprint on the XZ plane"
  },
  "files": {
    "color": "textures/color.jpg",
    "normal": "textures/normal.png",
    "roughness": "textures/roughness.jpg"
  }
}
```

For a model use `type:"model"` and `files:{"model":"asset.glb"}`. For lighting use `type:"hdri"` and `files:{"hdri":"lighting.hdr"}`. Optional texture channels: metalness, ao, displacement, emissive, alpha. Alpha masks are validated and cached like other texture files; transparency settings belong to the renderer material. A file input may be an object with `path`, `sourceUrl`, `sourceMd5`, `resolution` and `normalConvention` rather than a path string. Local sourceUrl is optional; source provenance URLs are mandatory. Fields express an explicit licensing decision, not automated proof of ownership. Register only assets whose actual rights permit the intended use; the tool rejects missing commercial/modification authorization.

The registry envelope is `{schemaVersion:1,assets:[...]}`. Each output file replaces the input path with the contained cache path, SHA-256, exact bytes, extension, dimensions and GLB resource metadata where applicable. `dimensionsMeters` is a finite nonnegative XYZ tuple with at least one positive value, or null if no physical dimensions apply. Flat textures use zero Y thickness. Poly Haven texture metadata is converted from millimeters to meters; the aerial rock source also labels its span as 80x80 M. Models must already use Y-up coordinates; `metersPerUnit` describes scale and does not rewrite source bytes. Avocado's physical extents come from its source POSITION bounds, including its sole node rotation. The renderer may choose a larger target size for storytelling.

## Validation and limits

`validate` rejects traversal, absolute paths, backslashes, cache junctions outside the public root, missing files, tampered bytes, incorrect extension/content address, malformed format metadata, and inconsistent licensing/normalization metadata. PNG/JPEG/HDR headers and dimensions are checked. GLB validation checks its v2 envelope, chunk lengths/order, embedded buffer lengths, bufferView ranges, image references, and required decoder extensions. Every URI anywhere in glTF JSON must be an allowed embedded base64 data URI. All external URI forms, including local sidecars, are rejected; package sidecars into a self-contained GLB first. Draco/KTX/Meshopt decoders are not bundled and required extensions needing them are rejected.

This ingestion check is not a complete Khronos glTF conformance validator or full image decoder. Actual renderer loading and visible inspection remain required. Animation metadata records clip count; frame-derived clip playback belongs to the renderer. Materials, color space, GPU ownership, cloning and disposal belong to the hybrid renderer, not acquisition. Registry validation never fetches license pages or remote resources during production.

## Verification evidence

The initial CLI test run failed for absent functionality. Twelve ingestion/search/GLB tests then passed. Added Y-up and Windows junction escape regressions failed before their fixes and passed afterward. Current dedicated suite: **20/20 passing**, including separate 1K/4K IDs and independent offline reuse, source-ID collision rejection, alpha mask registration, acquisition transport fixtures, upstream digest rejection, offline cache reuse, content deduplication, tamper detection, malformed GLB JSON rejection and external GLB URI rejection. Windows junction containment was exercised without symlink privileges. All Python tests in `tools`: **27/27 passing** at this integration checkpoint. Actual cache validation reports seven assets/seventeen unique files/no duplicates. The three scene-specific additions were inspected as source color images: clean marble slabs, recognizable cobblestone paving, and organic green forest-floor cover. The checked-in registry and files are the reproducible integrity manifest; visual quality is assessed separately by rendering.

```powershell
python -m unittest discover -s tools -p test_hybrid_assets.py -v
python -m unittest discover -s tools -p 'test_*.py' -v
python tools/hybrid_assets.py validate
```
