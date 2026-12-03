"""Local licensed asset registry. Acquisition only uses Poly Haven's documented public API.
Powered by Poly Haven: https://polyhaven.com (live API service credit).
Rendering never calls this module or the network. Python standard library only.
"""
from __future__ import annotations
import argparse
import base64
import copy
from datetime import datetime, timezone
import hashlib
import json
import math
from pathlib import Path, PurePosixPath
import re
import struct
import sys
import tempfile
import zipfile
from urllib.parse import quote_plus, urlparse
from urllib.request import Request, urlopen

USER_AGENT = 'Stick3D-HybridAssets/1.0 (local production asset cache)'
API = 'https://api.polyhaven.com'
AMBIENTCG_API = 'https://ambientcg.com/api/v2/full_json'
MAX_BYTES = 128 * 1024 * 1024
CHANNELS = {'texture': {'color', 'normal', 'roughness', 'metalness', 'ao', 'displacement', 'emissive', 'alpha'}, 'model': {'model'}, 'hdri': {'hdri'}}
EXTENSIONS = {'texture': {'.png', '.jpg', '.jpeg'}, 'model': {'.glb'}, 'hdri': {'.hdr'}}


def require(condition, message):
    if not condition:
        raise ValueError(message)


def positive(value):
    return isinstance(value, (float, int)) and not isinstance(value, bool) and math.isfinite(value) and value > 0


def metadata(spec):
    require(isinstance(spec, dict), 'asset must be an object')
    require(re.fullmatch(r'[a-z0-9][a-z0-9_-]{0,95}', str(spec.get('id', ''))), 'invalid asset id')
    kind = spec.get('type')
    require(kind in CHANNELS, 'type must be texture, model or hdri')
    for key in ['name', 'description', 'author', 'license', 'permission', 'attribution']:
        require(isinstance(spec.get(key), str) and spec[key].strip(), 'missing ' + key)
    for key in ['commercialUse', 'modificationAllowed']:
        require(spec.get(key) is True, key + ' must explicitly be true for production ingestion')
    source = spec.get('source', {})
    require(isinstance(source, dict), 'source must be an object')
    for key in ['provider', 'url', 'licenseUrl']:
        require(isinstance(source.get(key), str) and source[key].strip(), 'missing source.' + key)
    for key in ['url', 'licenseUrl']:
        require(urlparse(source[key]).scheme == 'https', 'source.' + key + ' must be an https provenance URL')
    dim = spec.get('dimensionsMeters')
    require(dim is None or (isinstance(dim, list) and len(dim) == 3 and all(isinstance(x, (int, float)) and not isinstance(x, bool) and math.isfinite(x) and x >= 0 for x in dim) and any(x > 0 for x in dim)), 'dimensionsMeters must be null or three finite nonnegative meters')
    norm = spec.get('normalization', {})
    require(isinstance(norm, dict) and positive(norm.get('metersPerUnit')), 'normalization.metersPerUnit must be positive')
    require(norm.get('upAxis') == 'Y', 'normalization.upAxis must be Y; convert source coordinates before registration')
    require(isinstance(norm.get('note'), str) and norm['note'].strip(), 'normalization.note required')
    files = spec.get('files')
    require(isinstance(files, dict) and bool(files), 'files required')
    require(set(files) <= CHANNELS[kind], 'unknown file channel for ' + kind)
    require(('color' if kind == 'texture' else kind) in files, 'required primary file channel missing')


def inspect_glb(data):
    require(len(data) >= 20, 'GLB truncated header')
    magic, version, length = struct.unpack_from('<4sII', data)
    require(magic == b'glTF' and version == 2 and length == len(data), 'GLB header/version/length mismatch')
    chunks, offset = [], 12
    while offset < len(data):
        require(offset + 8 <= len(data), 'GLB truncated chunk header')
        size, kind = struct.unpack_from('<II', data, offset)
        offset += 8
        require(size % 4 == 0 and offset + size <= len(data), 'GLB invalid chunk size')
        chunks.append((kind, data[offset:offset + size]))
        offset += size
    require(chunks and chunks[0][0] == 0x4E4F534A, 'GLB first chunk must be JSON')
    require(len(chunks) <= 2 and (len(chunks) == 1 or chunks[1][0] == 0x004E4942), 'GLB only JSON and embedded BIN supported')
    obj = json.loads(chunks[0][1].decode('utf-8').rstrip(' \0'))
    require(isinstance(obj, dict) and isinstance(obj.get('asset'), dict), 'GLB JSON root and asset must be objects')
    require(obj['asset'].get('version') == '2.0', 'GLB glTF version must be 2.0')
    for key in ['buffers', 'bufferViews', 'images', 'animations']:
        require(isinstance(obj.get(key, []), list) and all(isinstance(item, dict) for item in obj.get(key, [])), 'GLB ' + key + ' must be an array of objects')
    # All URI fields, including extensions, must be embedded. The renderer must
    # never fetch a sidecar, remote URL or unregistered filesystem resource.
    def check_uris(value):
        if isinstance(value, dict):
            for key, item in value.items():
                if key == 'uri':
                    require(isinstance(item, str) and item.startswith('data:'), 'GLB external URI rejected: ' + str(item))
                    require(';base64,' in item, 'GLB data URI must be base64')
                    header, payload = item.split(',', 1)
                    require(header in ['data:application/octet-stream;base64', 'data:application/gltf-buffer;base64', 'data:image/png;base64', 'data:image/jpeg;base64'], 'GLB data URI MIME unsupported')
                    try:
                        base64.b64decode(payload, validate=True)
                    except ValueError as exc:
                        raise ValueError('GLB malformed data URI') from exc
                check_uris(item)
        elif isinstance(value, list):
            for item in value:
                check_uris(item)
    check_uris(obj)
    bin_data = chunks[1][1] if len(chunks) > 1 else b''
    buffers = obj.get('buffers', [])
    lengths = []
    for index, buffer in enumerate(buffers):
        declared = buffer.get('byteLength')
        require(isinstance(declared, int) and declared >= 0, 'GLB invalid buffer byteLength')
        if 'uri' in buffer:
            actual = len(base64.b64decode(buffer['uri'].split(',', 1)[1], validate=True))
            require(actual == declared, 'GLB embedded data buffer length mismatch')
        else:
            require(index == 0 and declared <= len(bin_data) <= declared + 3, 'GLB embedded BIN length mismatch')
        lengths.append(declared)
    for view in obj.get('bufferViews', []):
        index, start, size = view.get('buffer'), view.get('byteOffset', 0), view.get('byteLength')
        require(isinstance(index, int) and 0 <= index < len(lengths) and isinstance(start, int) and start >= 0 and isinstance(size, int) and size > 0 and start + size <= lengths[index], 'GLB bufferView outside embedded buffer')
    for image in obj.get('images', []):
        if 'uri' not in image:
            require(isinstance(image.get('bufferView'), int) and 0 <= image['bufferView'] < len(obj.get('bufferViews', [])), 'GLB image bufferView missing')
            require(image.get('mimeType') in ['image/png', 'image/jpeg'], 'GLB embedded image MIME unsupported')
    supported = {'KHR_materials_unlit', 'KHR_texture_transform', 'KHR_materials_clearcoat', 'KHR_materials_transmission', 'KHR_materials_ior', 'KHR_materials_specular', 'KHR_materials_sheen', 'KHR_materials_emissive_strength', 'KHR_materials_volume', 'KHR_materials_iridescence', 'KHR_materials_anisotropy', 'KHR_materials_dispersion', 'KHR_mesh_quantization', 'KHR_lights_punctual', 'EXT_mesh_gpu_instancing'}
    required = obj.get('extensionsRequired', [])
    require(isinstance(required, list) and all(x in supported for x in required), 'GLB requires unsupported decoder/extension')
    return {'gltfVersion': '2.0', 'embeddedResources': True, 'extensionsUsed': obj.get('extensionsUsed', []), 'extensionsRequired': required, 'animations': len(obj.get('animations', []))}


def inspect_file(data, extension, kind):
    require(extension in EXTENSIONS[kind], 'unsupported extension ' + extension + ' for ' + kind)
    require(0 < len(data) <= MAX_BYTES, 'file empty or exceeds 128 MiB')
    if extension == '.glb':
        return inspect_glb(data)
    if extension == '.png':
        require(data.startswith(b'\x89PNG\r\n\x1a\n') and len(data) >= 33 and data[12:16] == b'IHDR', 'invalid PNG header')
        width, height = struct.unpack_from('>II', data, 16)
    elif extension in ['.jpg', '.jpeg']:
        require(data.startswith(b'\xff\xd8') and data.endswith(b'\xff\xd9'), 'invalid JPEG signature')
        offset, width, height = 2, 0, 0
        while offset + 4 <= len(data):
            require(data[offset] == 255, 'invalid JPEG marker')
            while offset < len(data) and data[offset] == 255:
                offset += 1
            marker = data[offset]
            offset += 1
            if marker in [0xD8, 0xD9] or 0xD0 <= marker <= 0xD7:
                continue
            size = struct.unpack_from('>H', data, offset)[0]
            require(size >= 2 and offset + size <= len(data), 'invalid JPEG segment')
            if marker in [0xC0, 0xC1, 0xC2]:
                height, width = struct.unpack_from('>HH', data, offset + 3)
                break
            offset += size
        require(width > 0, 'JPEG dimensions missing')
    else:
        require(data.startswith((b'#?RADIANCE', b'#?RGBE')), 'invalid Radiance HDR signature')
        require(b'FORMAT=32-bit_rle_rgbe' in data[:2048], 'unsupported HDR format')
        match = re.search(rb'\n[-+]Y (\d+) [-+]X (\d+)\r?\n', data[:8192])
        require(match is not None, 'HDR dimensions missing')
        height, width = map(int, match.groups())
    require(0 < width <= 32768 and 0 < height <= 32768, 'invalid image dimensions')
    return {'width': width, 'height': height}


def registry_path(public):
    return public / 'hybrid' / 'registry.json'


def load_registry(public):
    path = registry_path(public)
    if not path.exists():
        return {'schemaVersion': 1, 'assets': []}
    obj = json.loads(path.read_text(encoding='utf-8'))
    require(obj.get('schemaVersion') == 1 and isinstance(obj.get('assets'), list), 'invalid registry schema')
    return obj


def contained(public, relative):
    require(isinstance(relative, str) and '\\' not in relative, 'invalid file path')
    posix = PurePosixPath(relative)
    require(not posix.is_absolute() and '..' not in posix.parts and ':' not in relative and posix.parts[:2] == ('hybrid', 'files'), 'file path must remain inside hybrid/files')
    cache = (public / 'hybrid' / 'files').resolve()
    require(cache.is_relative_to(public.resolve()), 'cache path escapes public root through symlink/junction')
    path = public.joinpath(*posix.parts).resolve()
    require(path.is_relative_to(cache), 'file path escapes cache')
    return path


def validate_registry(public, obj=None):
    obj = load_registry(public) if obj is None else obj
    seen_ids, hashes = set(), {}
    total = 0
    for asset in obj['assets']:
        metadata(asset)
        require(asset['id'] not in seen_ids, 'duplicate id: ' + asset['id'])
        seen_ids.add(asset['id'])
        for channel, file in asset['files'].items():
            require(isinstance(file, dict), 'file metadata must be an object')
            path = contained(public, file.get('path'))
            require(path.is_file(), 'missing cached file ' + str(path))
            data = path.read_bytes()
            sha = hashlib.sha256(data).hexdigest()
            require(file.get('sha256') == sha and file.get('bytes') == len(data), 'file integrity mismatch: ' + str(path))
            extension = path.suffix.lower()
            require(file.get('extension') == extension and path.name == sha + extension, 'extension/content address metadata mismatch')
            details = inspect_file(data, extension, asset['type'])
            for key, expected in details.items():
                require(file.get(key) == expected, 'file format metadata mismatch: ' + key)
            if file.get('sourceMd5'):
                require(hashlib.md5(data).hexdigest() == file['sourceMd5'], 'source MD5 integrity mismatch')
            hashes.setdefault(sha, []).append(asset['id'] + ':' + channel)
            total += len(data)
    return {'valid': True, 'assets': len(seen_ids), 'references': sum(len(a['files']) for a in obj['assets']), 'uniqueFiles': len(hashes), 'referencedBytes': total, 'duplicates': [{'sha256': sha, 'references': refs} for sha, refs in sorted(hashes.items()) if len(refs) > 1]}


def register(public, spec, base=None):
    metadata(spec)
    public = public.resolve()
    obj = load_registry(public)
    validate_registry(public, obj)
    require(not any(a['id'] == spec['id'] for a in obj['assets']), 'duplicate id: ' + spec['id'])
    record = copy.deepcopy(spec)
    pending = []
    for channel, raw in spec['files'].items():
        info = raw if isinstance(raw, dict) else {'path': raw}
        path = Path(info['path'])
        if not path.is_absolute():
            path = (base or Path.cwd()) / path
        require(path.is_file() and path.stat().st_size <= MAX_BYTES, 'missing or oversized source file ' + str(path))
        data = path.read_bytes()
        extension = path.suffix.lower()
        details = inspect_file(data, extension, spec['type'])
        sha = hashlib.sha256(data).hexdigest()
        relative = 'hybrid/files/' + sha + extension
        file = {'path': relative, 'sha256': sha, 'bytes': len(data), 'extension': extension, **details}
        for key in ['sourceUrl', 'sourceMd5', 'resolution', 'normalConvention']:
            if key in info:
                file[key] = info[key]
        if 'sourceMd5' in file:
            require(hashlib.md5(data).hexdigest() == file['sourceMd5'], 'source MD5 integrity mismatch')
        record['files'][channel] = file
        pending.append((contained(public, relative), data))
    # All source files and metadata pass before mutation. The registry is atomic;
    # interrupted copies may leave harmless unreferenced hash-addressed bytes.
    for path, data in pending:
        path.parent.mkdir(parents=True, exist_ok=True)
        if path.exists():
            require(path.read_bytes() == data, 'cache integrity collision')
        else:
            path.write_bytes(data)
    record['registeredAt'] = datetime.now(timezone.utc).isoformat()
    obj['assets'].append(record)
    obj['assets'].sort(key=lambda x: x['id'])
    validate_registry(public, obj)
    path = registry_path(public)
    temporary = path.with_suffix('.json.tmp')
    temporary.write_text(json.dumps(obj, indent=2, ensure_ascii=False, allow_nan=False) + '\n', encoding='utf-8')
    temporary.replace(path)
    return record


ALLOWED_HOSTS = {'api.polyhaven.com', 'dl.polyhaven.org', 'ambientcg.com', 'cdn3.ambientcg.com', 'cdn2.ambientcg.com'}


def request_bytes(url, limit=MAX_BYTES):
    parsed = urlparse(url)
    require(parsed.scheme == 'https' and parsed.hostname in ALLOWED_HOSTS, 'only documented Poly Haven / ambientCG HTTPS hosts accepted')
    with urlopen(Request(url, headers={'User-Agent': USER_AGENT}), timeout=60) as response:
        final = urlparse(response.geturl())
        require(final.scheme == 'https' and final.hostname in ALLOWED_HOSTS, 'unexpected download redirect')
        data = response.read(limit + 1)
    require(len(data) <= limit, 'response exceeds size limit')
    return data


def api_json(path):
    return json.loads(request_bytes(API + path, 20 * 1024 * 1024))


SEMANTIC_SYNONYMS = {
    'road': ['asphalt', 'paving', 'cobblestone', 'street', 'tarmac', 'concrete'],
    'street': ['asphalt', 'paving', 'cobblestone', 'sidewalk', 'road'],
    'forest': ['mud', 'leaves', 'soil', 'moss', 'bark', 'wood', 'rock'],
    'wood': ['walnut', 'oak', 'plank', 'timber', 'veneer', 'bark'],
    'stone': ['rock', 'cliff', 'cobblestone', 'marble', 'slate', 'granite'],
    'interior': ['marble', 'wood', 'walnut', 'plaster', 'tile', 'fabric', 'carpet'],
    'city': ['asphalt', 'concrete', 'brick', 'metal', 'glass', 'cobblestone'],
    'ocean': ['water', 'sand', 'coral', 'wet'],
    'industrial': ['metal', 'rust', 'steel', 'concrete', 'grate'],
}


def semantic_score(asset, query):
    terms = [t for t in re.findall(r'[a-z0-9]+', query.casefold()) if len(t) > 1]
    if not terms:
        return 1
    expanded = set(terms)
    for t in terms:
        expanded.update(SEMANTIC_SYNONYMS.get(t, []))
    haystack = json.dumps([asset.get('id'), asset.get('name'), asset.get('description'), asset.get('tags', []), asset.get('category', '')], ensure_ascii=False).casefold()
    score = 0
    for term in terms:
        if term in haystack:
            score += 3
    for syn in expanded - set(terms):
        if syn in haystack:
            score += 1
    return score


def ambientcg_search(query, limit=20):
    print('ambientCG CC0 API - https://ambientcg.com', file=sys.stderr)
    url = f'{AMBIENTCG_API}?q={quote_plus(query)}&type=Material&limit={max(1, min(limit, 50))}&include=downloadData'
    data = json.loads(request_bytes(url, 20 * 1024 * 1024))
    results = []
    for item in data.get('foundAssets', []):
        aid = item.get('assetId')
        if not aid:
            continue
        zips = item.get('downloadFolders', {}).get('default', {}).get('downloadFiletypeCategories', {}).get('zip', {}).get('downloads', [])
        resolutions = [d.get('attribute') for d in zips if d.get('attribute')]
        results.append({'id': aid, 'tags': item.get('tags', []), 'resolutions': resolutions, 'url': f'https://ambientcg.com/a/{aid}'})
    return results[:limit]


def acquire_ambientcg(public, asset_slug, resolution='1K', asset_id=None):
    require(re.fullmatch(r'[A-Za-z0-9_-]+', asset_slug), 'invalid ambientCG assetId')
    res_norm = resolution.upper()
    require(res_norm in {'1K', '2K', '4K'}, 'resolution must be 1K, 2K, or 4K')
    print('ambientCG CC0 API - https://ambientcg.com', file=sys.stderr)
    aid = ('acg_' + re.sub(r'[^a-z0-9]+', '_', asset_slug.lower()).strip('_')) if asset_id is None else asset_id
    require(isinstance(aid, str) and re.fullmatch(r'[a-z0-9][a-z0-9_-]{0,95}', aid), 'invalid asset id')
    existing = load_registry(public)
    for asset in existing['assets']:
        if asset['id'] == aid:
            validate_registry(public, existing)
            require(asset['source']['url'] == f'https://ambientcg.com/a/{asset_slug}' and asset['source']['provider'] == 'ambientCG', 'cached id belongs to a different source; choose a distinct --id')
            return {'cached': True, 'asset': asset}
    meta = json.loads(request_bytes(f'{AMBIENTCG_API}?id={quote_plus(asset_slug)}&include=downloadData,tagData', 20 * 1024 * 1024))
    found = meta.get('foundAssets') or []
    require(bool(found), 'ambientCG asset not found: ' + asset_slug)
    item = found[0]
    downloads = item.get('downloadFolders', {}).get('default', {}).get('downloadFiletypeCategories', {}).get('zip', {}).get('downloads', [])
    match = next((d for d in downloads if str(d.get('attribute', '')).upper() == f'{res_norm}-JPG'), None)
    if match is None:
        match = next((d for d in downloads if str(d.get('attribute', '')).upper() == f'{res_norm}-PNG'), None)
    require(match is not None and match.get('fullDownloadPath'), f'ambientCG {res_norm} JPG/PNG archive missing for {asset_slug}')
    zip_bytes = request_bytes(match['fullDownloadPath'])
    channel_suffixes = [
        ('color', ('_Color.',)),
        ('normal', ('_NormalGL.',)),
        ('roughness', ('_Roughness.',)),
        ('ao', ('_AmbientOcclusion.',)),
        ('displacement', ('_Displacement.',)),
        ('metalness', ('_Metalness.',)),
    ]
    with tempfile.TemporaryDirectory(prefix='stick3d-acg-') as folder:
        zpath = Path(folder) / 'pack.zip'
        zpath.write_bytes(zip_bytes)
        files = {}
        with zipfile.ZipFile(zpath) as zf:
            for member in zf.infolist():
                if member.is_dir():
                    continue
                name = PurePosixPath(member.filename).name
                ext = Path(name).suffix.lower()
                if ext not in {'.jpg', '.jpeg', '.png'}:
                    continue
                for channel, suffixes in channel_suffixes:
                    if channel not in files and any(sfx in name for sfx in suffixes):
                        out = Path(folder) / (channel + ext)
                        out.write_bytes(zf.read(member.filename))
                        info = {'path': str(out), 'sourceUrl': match['fullDownloadPath'], 'resolution': res_norm.lower()}
                        if channel == 'normal':
                            info['normalConvention'] = 'OpenGL +Y'
                        files[channel] = info
        require('color' in files, 'ambientCG archive missing Color map')
        spec = {
            'id': aid, 'type': 'texture', 'name': asset_slug,
            'description': f'CC0 PBR material {asset_slug} ({res_norm}) from ambientCG',
            'author': 'ambientCG (Lennart Demes)', 'tags': item.get('tags', []), 'category': item.get('dataType', 'Material'),
            'source': {'provider': 'ambientCG', 'url': f'https://ambientcg.com/a/{asset_slug}', 'apiUrl': f'{AMBIENTCG_API}?id={asset_slug}', 'licenseUrl': 'https://docs.ambientcg.com/license/'},
            'license': 'CC0-1.0', 'permission': 'ambientCG releases all materials under Creative Commons CC0 1.0 Universal.',
            'commercialUse': True, 'modificationAllowed': True, 'attribution': 'ambientCG CC0 material; attribution optional.',
            'dimensionsMeters': [2.0, 0, 2.0],
            'normalization': {'metersPerUnit': 1, 'upAxis': 'Y', 'note': 'Standard 2m x 2m PBR material footprint on XZ.'},
            'files': files,
        }
        record = register(public, spec)
    return {'cached': False, 'asset': record}


def polyhaven_selection(kind, files, resolution):
    if kind == 'texture':
        selected = {}
        for channel, candidates in [('color', ['Diffuse', 'diff']), ('normal', ['nor_gl']), ('roughness', ['Rough', 'rough'])]:
            for name in candidates:
                item = files.get(name, {}).get(resolution, {}).get('jpg')
                if item:
                    selected[channel] = item
                    break
            require(channel in selected, 'Poly Haven ' + channel + ' jpg missing at ' + resolution)
        return selected
    require(kind == 'hdri', 'Poly Haven automatic acquisition supports texture or hdri; register self-contained GLB explicitly')
    item = files.get('hdri', {}).get(resolution, {}).get('hdr')
    require(item is not None, 'Poly Haven HDR missing at ' + resolution)
    return {'hdri': item}


def acquire(public, slug, kind, resolution='1k', asset_id=None):
    require(re.fullmatch(r'[a-z0-9_]+', slug), 'invalid Poly Haven slug')
    print('Powered by Poly Haven - https://polyhaven.com', file=sys.stderr)
    asset_id = 'ph_' + slug if asset_id is None else asset_id
    require(isinstance(asset_id, str) and re.fullmatch(r'[a-z0-9][a-z0-9_-]{0,95}', asset_id), 'invalid asset id')
    existing = load_registry(public)
    for asset in existing['assets']:
        if asset['id'] == asset_id:
            validate_registry(public, existing)
            require(asset['source']['url'] == 'https://polyhaven.com/a/' + slug and asset['source']['provider'] == 'Poly Haven', 'cached id belongs to a different source; choose a distinct --id')
            require(asset['type'] == kind and all(f.get('resolution') == resolution for f in asset['files'].values()), 'cached asset type/resolution differs; choose a distinct --id')
            return {'cached': True, 'asset': asset}
    info, files = api_json('/info/' + slug), api_json('/files/' + slug)
    require(info.get('type') == {'hdri': 0, 'texture': 1}[kind], 'Poly Haven type mismatch')
    selected = polyhaven_selection(kind, files, resolution)
    dim = info.get('dimensions')
    dimensions = [dim[0] / 1000, 0, dim[1] / 1000] if kind == 'texture' and isinstance(dim, list) and len(dim) == 2 else None
    spec = {'id': asset_id, 'type': kind, 'name': info['name'], 'description': info.get('description') or info['name'],
        'author': ', '.join(info.get('authors', {})) or 'Poly Haven', 'tags': info.get('tags', []), 'category': info.get('category'),
        'source': {'provider': 'Poly Haven', 'url': 'https://polyhaven.com/a/' + slug, 'apiUrl': API + '/info/' + slug, 'licenseUrl': 'https://polyhaven.com/license', 'apiTermsUrl': 'https://github.com/Poly-Haven/Public-API/blob/master/ToS.md'},
        'license': 'CC0-1.0', 'permission': 'Poly Haven asset license explicitly permits commercial use, modifications and redistribution under CC0. Acquired via documented public API with application User-Agent.',
        'commercialUse': True, 'modificationAllowed': True, 'attribution': 'Powered by Poly Haven (API service credit); asset credit appreciated, not required by CC0.',
        'dimensionsMeters': dimensions, 'normalization': {'metersPerUnit': 1, 'upAxis': 'Y', 'note': 'Poly Haven dimensions in millimeters converted to meters; texture footprint on XZ.' if dimensions else 'HDRI has no physical dimensions; equirectangular Radiance RGBE illumination.'}, 'files': {}}
    with tempfile.TemporaryDirectory(prefix='stick3d-assets-') as folder:
        for channel, item in selected.items():
            require(isinstance(item.get('size'), int) and 0 < item['size'] <= MAX_BYTES, 'invalid source file size')
            require(re.fullmatch('[0-9a-f]{32}', str(item.get('md5'))), 'missing source MD5')
            data = request_bytes(item['url'])
            require(len(data) == item['size'] and hashlib.md5(data).hexdigest() == item['md5'], 'source size/MD5 integrity mismatch')
            extension = Path(urlparse(item['url']).path).suffix.lower()
            path = Path(folder) / (channel + extension)
            path.write_bytes(data)
            spec['files'][channel] = {'path': str(path), 'sourceUrl': item['url'], 'sourceMd5': item['md5'], 'resolution': resolution}
            if channel == 'normal':
                spec['files'][channel]['normalConvention'] = 'OpenGL +Y'
        record = register(public, spec)
    return {'cached': False, 'asset': record}


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--public-root', type=Path, default=Path(__file__).resolve().parents[1] / 'engine/public')
    commands = parser.add_subparsers(dest='command', required=True)
    add = commands.add_parser('register', help='copy explicitly licensed local files from JSON specification')
    add.add_argument('spec', type=Path)
    commands.add_parser('validate', help='validate all local paths, provenance, file formats and hashes offline')
    search = commands.add_parser('search', help='search local registry offline')
    search.add_argument('query', nargs='?', default='')
    search.add_argument('--type', choices=sorted(CHANNELS))
    remote = commands.add_parser('polyhaven-search', help='search metadata through documented live API; Powered by Poly Haven')
    remote.add_argument('query')
    remote.add_argument('--type', choices=['texture', 'hdri', 'model'], default='texture')
    remote.add_argument('--limit', type=int, default=20)
    get = commands.add_parser('acquire-polyhaven', help='explicitly download CC0 PBR or HDR through documented API')
    get.add_argument('slug')
    get.add_argument('--type', choices=['texture', 'hdri'], required=True)
    get.add_argument('--resolution', choices=['1k', '2k', '4k'], default='1k')
    get.add_argument('--id', dest='asset_id', help='distinct registry id for a resolution variant; default ph_<slug>')
    acg_s = commands.add_parser('ambientcg-search', help='search CC0 materials on ambientCG documented API')
    acg_s.add_argument('query')
    acg_s.add_argument('--limit', type=int, default=20)
    acg_get = commands.add_parser('acquire-ambientcg', help='download and register CC0 PBR material from ambientCG')
    acg_get.add_argument('slug')
    acg_get.add_argument('--resolution', choices=['1K', '2K', '4K', '1k', '2k', '4k'], default='1K')
    acg_get.add_argument('--id', dest='asset_id')
    sem = commands.add_parser('semantic-search', help='semantic ranked search across local cache and optional online CC0 providers')
    sem.add_argument('query')
    sem.add_argument('--type', choices=['texture', 'hdri', 'model'])
    sem.add_argument('--include-remote', action='store_true')
    sem.add_argument('--limit', type=int, default=15)
    args = parser.parse_args(argv)
    try:
        public = args.public_root.resolve()
        if args.command == 'register':
            result = register(public, json.loads(args.spec.read_text(encoding='utf-8-sig')), args.spec.resolve().parent)
        elif args.command == 'validate':
            result = validate_registry(public)
        elif args.command == 'search':
            obj = load_registry(public)
            result = [a for a in obj['assets'] if (not args.type or a['type'] == args.type) and args.query.casefold() in json.dumps(a, ensure_ascii=False).casefold()]
        elif args.command == 'polyhaven-search':
            print('Powered by Poly Haven - https://polyhaven.com', file=sys.stderr)
            data = api_json('/assets?t=' + {'texture': 'textures', 'hdri': 'hdris', 'model': 'models'}[args.type])
            result = [{'id': slug, 'name': item.get('name'), 'description': item.get('description'), 'url': 'https://polyhaven.com/a/' + slug} for slug, item in sorted(data.items()) if args.query.casefold() in json.dumps([slug, item]).casefold()][:max(1, min(args.limit, 100))]
        elif args.command == 'ambientcg-search':
            result = ambientcg_search(args.query, args.limit)
        elif args.command == 'acquire-ambientcg':
            result = acquire_ambientcg(public, args.slug, args.resolution, args.asset_id)
        elif args.command == 'semantic-search':
            obj = load_registry(public)
            local = []
            for a in obj['assets']:
                if args.type and a['type'] != args.type:
                    continue
                s = semantic_score(a, args.query)
                if s > 0:
                    local.append({'score': s, 'cached': True, 'id': a['id'], 'type': a['type'], 'name': a['name'], 'license': a['license'], 'provider': a['source']['provider']})
            local.sort(key=lambda x: (-x['score'], x['id']))
            result = {'local': local[:args.limit]}
            if args.include_remote and (args.type in (None, 'texture')):
                result['ambientcg'] = ambientcg_search(args.query, min(args.limit, 10))
        else:
            result = acquire(public, args.slug, args.type, args.resolution, args.asset_id)
        print(json.dumps(result, indent=2, ensure_ascii=False, allow_nan=False))
        return 0
    except (ValueError, OSError, KeyError, TypeError, struct.error) as exc:
        print('error: ' + str(exc), file=sys.stderr)
        return 1


if __name__ == '__main__':
    raise SystemExit(main())
