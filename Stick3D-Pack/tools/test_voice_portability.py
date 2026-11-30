"""Transport regressions; synthetic decoder segments are never narration evidence."""
import contextlib
import io
import json
from pathlib import Path
import runpy
import sys
import tempfile
import types
import unittest
from unittest.mock import patch
import wave

ROOT = Path(__file__).resolve().parent.parent


class VoicePortabilityTests(unittest.TestCase):
    def run_aligner(self, fail_conversion=False):
        observed = []
        with tempfile.TemporaryDirectory() as work:
            script = Path(work) / 'script.txt'
            script.write_text('hello', encoding='utf-8')
            output = Path(work) / 'words.json'
            decoder = types.SimpleNamespace(
                lookup_word=lambda word: 'HH AH L OW',
                set_align_text=lambda text: None,
                start_utt=lambda: None,
                process_raw=lambda *args, **kwargs: None,
                end_utt=lambda: None,
                seg=lambda: [types.SimpleNamespace(word='hello', start_frame=0, end_frame=9)],
            )
            fake = types.SimpleNamespace(Decoder=lambda **kw: decoder, get_model_path=lambda: work)

            def convert(command, **kwargs):
                target = Path(command[-1])
                observed.append(target)
                self.assertTrue(target.parent.is_dir(), 'Conversion needs a real writable temporary directory')
                if fail_conversion:
                    raise RuntimeError('conversion failed')
                with wave.open(str(target), 'wb') as wav:
                    wav.setnchannels(1)
                    wav.setsampwidth(2)
                    wav.setframerate(16000)
                    wav.writeframes(b'\0\0' * 1600)

            with patch.dict(sys.modules, pocketsphinx=fake), patch.object(sys, 'argv', ['align.py', 'input.wav', str(script), str(output)]), patch('subprocess.run', side_effect=convert), contextlib.redirect_stdout(io.StringIO()):
                if fail_conversion:
                    with self.assertRaisesRegex(RuntimeError, 'conversion failed'):
                        runpy.run_path(str(ROOT / 'tools/voice/align.py'), run_name='__main__')
                else:
                    runpy.run_path(str(ROOT / 'tools/voice/align.py'), run_name='__main__')
                    self.assertEqual(json.loads(output.read_text())[0]['word'], 'hello')
            self.assertEqual(len(observed), 1)
            self.assertFalse(observed[0].exists(), 'Converted temporary audio must be cleaned up')
            return observed[0]

    def test_alignment_uses_distinct_writable_temporary_paths(self):
        self.assertNotEqual(self.run_aligner(), self.run_aligner())

    def test_conversion_failure_cleans_temporary_audio(self):
        self.run_aligner(fail_conversion=True)

    def test_preparation_keeps_same_python_dependency_context(self):
        class StopAfterAlign(Exception):
            pass

        commands = []

        def run(command, **kwargs):
            commands.append(command)
            if len(commands) == 2:
                self.assertEqual(command[0], sys.executable)
                self.assertNotIn('-I', command, 'Isolated mode hides installed user-site voice dependencies')
                raise StopAfterAlign
            return types.SimpleNamespace(returncode=0)

        with tempfile.TemporaryDirectory() as work:
            script = Path(work) / 'script.txt'
            script.write_text('hello', encoding='utf-8')
            with patch.object(sys, 'argv', ['prep_voice.py', 'voice.wav', str(script), work]), patch('subprocess.run', side_effect=run):
                with self.assertRaises(StopAfterAlign):
                    runpy.run_path(str(ROOT / 'tools/prep_voice.py'), run_name='__main__')


if __name__ == '__main__':
    unittest.main()
