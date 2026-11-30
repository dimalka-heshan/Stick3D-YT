"""Behavior tests for local registry ingestion; no network/dependencies required."""
import hashlib
import io
from contextlib import redirect_stderr, redirect_stdout
import json
import os
from pathlib import Path
import struct
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch
import hybrid_assets
import zlib

SCRIPT = Path(__file__).with_name('hybrid_assets.py')


def png():
    def chunk(kind, data):
        return struct.pack('>I', len(data)) + kind + data + struct.pack('>I', zlib.crc32(kind + data))
    return b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', 1, 1, 8, 2, 0, 0, 0)) + chunk(b'IDAT', zlib.compress(b'\0\xff\0\0')) + chunk(b'IEND', b'')


def glb(extra=None):
    obj = {'asset': {'version': '2.0'}, 'buffers': [{'byteLength': 4}], 'bufferViews': [{'buffer': 0, 'byteLength': 4}]}
    obj.update(extra or {})
    data = json.dumps(obj).encode()
    data += b' ' * (-len(data) % 4)
    body = struct.pack('<II', len(data), 0x4E4F534A) + data + struct.pack('<II', 4, 0x004E4942) + b'\0' * 4
    return struct.pack('<4sII', b'glTF', 2, len(body) + 12) + body


class AssetTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.base = Path(self.temp.name)
        self.public = self.base / 'public'
        self.image = self.base / 'color.png'
        self.image.write_bytes(png())
        self.spec = {'id': 'test_surface', 'type': 'texture', 'name': 'Test Surface', 'description': 'Red fixture surface',
            'author': 'Fixture Author', 'source': {'provider': 'local', 'url': 'https://example.com/fixture', 'licenseUrl': 'https://creativecommons.org/publicdomain/zero/1.0/'},
            'license': 'CC0-1.0', 'permission': 'Owner released under CC0', 'commercialUse': True, 'modificationAllowed': True,
            'attribution': 'Fixture Author', 'dimensionsMeters': [2, 0, 2],
            'normalization': {'metersPerUnit': 1, 'upAxis': 'Y', 'note': 'Texture footprint on XZ'}, 'files': {'color': str(self.image)}}

    def run_cli(self, *args):
        return subprocess.run([sys.executable, str(SCRIPT), '--public-root', str(self.public), *args], capture_output=True, text=True)

    def register(self, spec=None):
        path = self.base / 'spec.json'
        path.write_text(json.dumps(spec or self.spec), encoding='utf-8')
        return self.run_cli('register', str(path))

    def registry(self):
        return json.loads((self.public / 'hybrid/registry.json').read_text())

    def test_register_copies_to_content_addressed_cache_and_records_integrity(self):
        r = self.register()
        self.assertEqual(r.returncode, 0, r.stderr)
        record = self.registry()['assets'][0]
        file = record['files']['color']
        digest = hashlib.sha256(png()).hexdigest()
        self.assertEqual(file['sha256'], digest)
        self.assertEqual(file['bytes'], len(png()))
        self.assertEqual(file['path'], 'hybrid/files/' + digest + '.png')
        self.assertEqual(file['extension'], '.png')
        self.assertEqual((self.public / file['path']).read_bytes(), png())
        self.assertEqual(record['normalization']['metersPerUnit'], 1)
        self.assertEqual(record['files']['color']['width'], 1)

    def test_duplicate_id_rejected_without_replacing_original(self):
        self.assertEqual(self.register().returncode, 0)
        r = self.register()
        self.assertNotEqual(r.returncode, 0)
        self.assertIn('duplicate id', r.stderr.lower())
        self.assertEqual(len(self.registry()['assets']), 1)

    def test_same_content_is_deduplicated_across_records_and_reported(self):
        self.assertEqual(self.register().returncode, 0)
        spec = dict(self.spec, id='second')
        self.assertEqual(self.register(spec).returncode, 0)
        self.assertEqual(len(list((self.public / 'hybrid/files').iterdir())), 1)
        r = self.run_cli('validate')
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertEqual(len(json.loads(r.stdout)['duplicates']), 1)

    def test_missing_commercial_permission_fails_before_cache_mutation(self):
        spec = dict(self.spec, commercialUse=False)
        r = self.register(spec)
        self.assertNotEqual(r.returncode, 0)
        self.assertIn('commercialUse', r.stderr)
        self.assertFalse((self.public / 'hybrid/registry.json').exists())

    def test_extension_must_match_file_content(self):
        fake = self.base / 'fake.png'
        fake.write_bytes(b'executable or html')
        spec = dict(self.spec, files={'color': str(fake)})
        r = self.register(spec)
        self.assertNotEqual(r.returncode, 0)
        self.assertIn('PNG', r.stderr)

    def test_tampered_file_fails_validation(self):
        self.assertEqual(self.register().returncode, 0)
        file = self.registry()['assets'][0]['files']['color']
        (self.public / file['path']).write_bytes(b'tampered')
        r = self.run_cli('validate')
        self.assertNotEqual(r.returncode, 0)
        self.assertIn('integrity', r.stderr.lower())

    def test_registry_traversal_rejected_even_when_hash_matches(self):
        self.assertEqual(self.register().returncode, 0)
        registry = self.registry()
        registry['assets'][0]['files']['color']['path'] = '../color.png'
        (self.public / 'hybrid/registry.json').write_text(json.dumps(registry))
        r = self.run_cli('validate')
        self.assertNotEqual(r.returncode, 0)
        self.assertIn('path', r.stderr.lower())

    def test_search_filters_registered_metadata_offline(self):
        self.assertEqual(self.register().returncode, 0)
        r = self.run_cli('search', 'RED', '--type', 'texture')
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertEqual([x['id'] for x in json.loads(r.stdout)], ['test_surface'])
        self.assertEqual(json.loads(self.run_cli('search', 'absent').stdout), [])

    def test_glb_embedded_buffers_accepted_and_external_uris_rejected(self):
        model = self.base / 'model.glb'
        model.write_bytes(glb())
        spec = dict(self.spec, id='test_model', type='model', dimensionsMeters=[1, 1, 1], files={'model': str(model)})
        self.assertEqual(self.register(spec).returncode, 0)
        for uri in ['https://example.com/image.png', 'texture.png', '../secret.png', 'file:///a']:
            with self.subTest(uri=uri):
                model.write_bytes(glb({'images': [{'uri': uri}]}))
                r = self.register(dict(spec, id='bad_model'))
                self.assertNotEqual(r.returncode, 0)
                self.assertIn('external URI', r.stderr)

    def test_glb_bad_buffer_view_rejected(self):
        model = self.base / 'model.glb'
        model.write_bytes(glb({'bufferViews': [{'buffer': 0, 'byteOffset': 3, 'byteLength': 4}]}))
        spec = dict(self.spec, type='model', files={'model': str(model)})
        r = self.register(spec)
        self.assertNotEqual(r.returncode, 0)
        self.assertIn('bufferView', r.stderr)

    def test_glb_malformed_json_shapes_fail_with_a_validation_error(self):
        model = self.base / 'bad-shape.glb'
        for document in [[], {'asset': []}, {'asset': {'version': '2.0'}, 'buffers': ['invalid']}]:
            with self.subTest(document=document):
                payload = json.dumps(document).encode()
                payload += b' ' * (-len(payload) % 4)
                body = struct.pack('<II', len(payload), 0x4E4F534A) + payload
                model.write_bytes(struct.pack('<4sII', b'glTF', 2, len(body) + 12) + body)
                r = self.register(dict(self.spec, type='model', files={'model': str(model)}))
                self.assertNotEqual(r.returncode, 0)
                self.assertIn('error: GLB', r.stderr)
                self.assertNotIn('Traceback', r.stderr)

    def test_glb_truncated_chunk_rejected(self):
        model = self.base / 'model.glb'
        model.write_bytes(glb()[:-1])
        r = self.register(dict(self.spec, type='model', files={'model': str(model)}))
        self.assertNotEqual(r.returncode, 0)
        self.assertIn('GLB', r.stderr)

    def test_polyhaven_acquisition_verifies_upstream_md5_and_reuses_cache_offline(self):
        raw = png()
        source = 'https://dl.polyhaven.org/file/ph-assets/test/color.png'
        info = {'type': 1, 'name': 'Fixture Surface', 'description': 'Fixture', 'authors': {'Author': 'All'}, 'dimensions': [2000, 3000]}
        item = {'url': source, 'size': len(raw), 'md5': hashlib.md5(raw).hexdigest()}
        files = {name: {'1k': {'jpg': item}} for name in ['Diffuse', 'nor_gl', 'Rough']}
        # Network transport only is replaced; bytes are validated and registered
        # through the same acquisition path as actual downloads.
        responses = {'https://api.polyhaven.com/info/fixture': json.dumps(info).encode(), 'https://api.polyhaven.com/files/fixture': json.dumps(files).encode(), source: raw}
        def transport(url, limit=hybrid_assets.MAX_BYTES):
            return responses[url]
        with patch.object(hybrid_assets, 'request_bytes', side_effect=transport):
            result = hybrid_assets.acquire(self.public, 'fixture', 'texture')
        self.assertFalse(result['cached'])
        self.assertEqual(result['asset']['dimensionsMeters'], [2, 0, 3])
        self.assertEqual(result['asset']['files']['color']['sourceMd5'], hashlib.md5(raw).hexdigest())
        with patch.object(hybrid_assets, 'request_bytes', side_effect=AssertionError('network forbidden on cache hit')):
            cached = hybrid_assets.acquire(self.public, 'fixture', 'texture')
        self.assertTrue(cached['cached'])
        self.assertEqual(hybrid_assets.validate_registry(self.public)['uniqueFiles'], 1)

    def test_polyhaven_cli_keeps_separate_resolution_variants_and_reuses_each_offline(self):
        raw = png()
        info = {'type': 1, 'name': 'Fixture', 'authors': {'Author': 'All'}, 'dimensions': [1000, 1000]}
        item = {'url': 'https://dl.polyhaven.org/file/ph-assets/test/color.png', 'size': len(raw), 'md5': hashlib.md5(raw).hexdigest()}
        files = {name: {resolution: {'jpg': item} for resolution in ['1k', '4k']} for name in ['Diffuse', 'nor_gl', 'Rough']}
        responses = {'https://api.polyhaven.com/info/fixture': json.dumps(info).encode(), 'https://api.polyhaven.com/files/fixture': json.dumps(files).encode(), item['url']: raw}
        def command(*args):
            output, error = io.StringIO(), io.StringIO()
            with redirect_stdout(output), redirect_stderr(error):
                try:
                    code = hybrid_assets.main(['--public-root', str(self.public), 'acquire-polyhaven', 'fixture', '--type', 'texture', *args])
                except SystemExit as exc:
                    code = exc.code
            self.assertEqual(code, 0, error.getvalue())
            return json.loads(output.getvalue())
        with patch.object(hybrid_assets, 'request_bytes', side_effect=lambda url, limit=hybrid_assets.MAX_BYTES: responses[url]):
            low = command('--resolution', '1k')
            high = command('--resolution', '4k', '--id', 'ph_fixture_4k')
        self.assertEqual(low['asset']['id'], 'ph_fixture')
        self.assertEqual(high['asset']['id'], 'ph_fixture_4k')
        self.assertFalse(high['cached'])
        with patch.object(hybrid_assets, 'request_bytes', side_effect=AssertionError('cache must work offline')):
            self.assertTrue(command('--resolution', '1k')['cached'])
            self.assertTrue(command('--resolution', '4k', '--id', 'ph_fixture_4k')['cached'])
            with self.assertRaisesRegex(ValueError, 'type/resolution differs'):
                hybrid_assets.acquire(self.public, 'fixture', 'texture', '4k')
        self.assertEqual([a['id'] for a in self.registry()['assets']], ['ph_fixture', 'ph_fixture_4k'])
        self.assertEqual(self.registry()['assets'][1]['files']['color']['resolution'], '4k')

    def test_polyhaven_custom_id_cannot_silently_return_another_source_slug(self):
        self.assertEqual(self.register(dict(self.spec, id='taken')).returncode, 0)
        with patch.object(hybrid_assets, 'request_bytes', side_effect=AssertionError('collision must fail before network')):
            try:
                with self.assertRaisesRegex(ValueError, 'different source'):
                    hybrid_assets.acquire(self.public, 'fixture', 'texture', '1k', 'taken')
            except TypeError as exc:
                self.fail(str(exc))

    def test_texture_alpha_channel_registers_and_validates(self):
        r = self.register(dict(self.spec, files={'color': str(self.image), 'alpha': str(self.image)}))
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertEqual(self.registry()['assets'][0]['files']['alpha']['sha256'], hashlib.sha256(png()).hexdigest())
        self.assertEqual(self.run_cli('validate').returncode, 0)

    def test_polyhaven_upstream_digest_failure_leaves_registry_absent(self):
        raw = png()
        item = {'url': 'https://dl.polyhaven.org/file/ph-assets/test/color.png', 'size': len(raw), 'md5': '0' * 32}
        files = {name: {'1k': {'jpg': item}} for name in ['Diffuse', 'nor_gl', 'Rough']}
        with patch.object(hybrid_assets, 'api_json', side_effect=[{'type': 1, 'name': 'Fixture'}, files]), patch.object(hybrid_assets, 'request_bytes', return_value=raw):
            with self.assertRaisesRegex(ValueError, 'integrity mismatch'):
                hybrid_assets.acquire(self.public, 'fixture', 'texture')
        self.assertFalse((self.public / 'hybrid/registry.json').exists())

    def test_non_y_normalized_asset_rejected(self):
        spec = dict(self.spec, normalization={'metersPerUnit': 1, 'upAxis': 'Z', 'note': 'not converted'})
        r = self.register(spec)
        self.assertNotEqual(r.returncode, 0)
        self.assertIn('upAxis', r.stderr)

    def test_public_cache_cannot_be_redirected_outside_public_by_symlink(self):
        outside = self.base / 'outside'
        outside.mkdir()
        (self.public / 'hybrid').mkdir(parents=True)
        try:
            (self.public / 'hybrid/files').symlink_to(outside, target_is_directory=True)
        except OSError:
            if os.name != 'nt':
                raise
            # Windows directory junctions do not require symlink privileges.
            result = subprocess.run(['powershell', '-NoProfile', '-Command',
                "New-Item -ItemType Junction -Path '" + str(self.public / 'hybrid/files') + "' -Target '" + str(outside) + "' | Out-Null"], capture_output=True)
            self.assertEqual(result.returncode, 0, result.stderr.decode(errors='replace'))
        r = self.register()
        self.assertNotEqual(r.returncode, 0)
        self.assertIn('path', r.stderr.lower())
        self.assertEqual(list(outside.iterdir()), [])

    def test_invalid_normalization_and_unknown_channels_rejected(self):
        for updates in [{'normalization': {'metersPerUnit': 0, 'upAxis': 'Y', 'note': 'bad'}}, {'files': {'javascript': str(self.image)}}, {'dimensionsMeters': [float('nan'), 1, 1]}]:
            with self.subTest(updates=updates):
                r = self.register(dict(self.spec, **updates))
                self.assertNotEqual(r.returncode, 0)
                self.assertIn('error:', r.stderr)


if __name__ == '__main__':
    unittest.main()
