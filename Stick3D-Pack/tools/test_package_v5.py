import tempfile,unittest,zipfile,json
from pathlib import Path
from package_v5 import build
class PackageTests(unittest.TestCase):
 def test_archive_excludes_runtime_and_verifies_source_hashes(self):
  with tempfile.TemporaryDirectory() as temp:
   root=Path(temp)/'source';(root/'engine/src').mkdir(parents=True)
   (root/'engine/src/a.ts').write_text('export const a=1;')
   for folder in ['engine/node_modules','engine/.test-build','engine/.shorts-cache','engine/public/shorts-media',
                  '.audio-cache','shorts-work']:
    (root/folder).mkdir(parents=True);(root/folder/'secret').write_text('excluded')
   (root/'.env').write_text('excluded')
   output=Path(temp)/'release.zip';report=build(root,output)
   with zipfile.ZipFile(output) as z:
    self.assertEqual(z.testzip(),None);self.assertIn('Stick3D-V5/engine/src/a.ts',z.namelist())
    self.assertFalse(any('secret' in n or '.env' in n for n in z.namelist()))
    manifest=json.loads(z.read('Stick3D-V5/RELEASE-MANIFEST.json'))
    self.assertEqual(len(manifest['files']),1)
   self.assertEqual(report['verified'],True)
if __name__=='__main__':unittest.main()
