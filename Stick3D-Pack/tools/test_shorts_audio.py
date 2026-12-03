"""Regression tests for the Short audio timeline, music policy and mix."""
from pathlib import Path
import tempfile
import unittest

import numpy as np

import shorts_audio  # Loads shared voice toolkit from tools/voice.
from audio_timing import caption_words, cues, plan_options, retime
from local_tts import wav
from music import MOODS, procedural_choice, remember, select, story_mood
from shorts_mix import RATE, duck_envelope, fade, loop


class ShortsAudioTest(unittest.TestCase):
    def test_voice_pcm_conversion_keeps_headroom_without_flattening_peaks(self):
        import wave
        with tempfile.TemporaryDirectory() as root:
            path = Path(root) / 'voice.wav'
            wav(path, np.array([0, 1.1, .55, -.55]), 24000)
            with wave.open(str(path)) as stream:
                output = np.frombuffer(stream.readframes(4), dtype='<i2')
            self.assertLess(float(np.max(np.abs(output))), 32767)
            self.assertAlmostEqual(2, output[1] / output[2], places=3)

    def test_captions_preserve_sentence_breaks_without_changing_alignment(self):
        words = [{'word': word, 'start': i, 'end': i + .5} for i, word in enumerate(('Dark', 'again', 'Now', 'watch'))]
        captions = caption_words('Dark again.\nNow watch!', words)
        self.assertEqual(['Dark', 'again.', 'Now', 'watch!'], [word['text'] for word in captions])
        self.assertEqual([0, 1, 2, 3], [word['start'] for word in captions])

    def test_spoken_form_preserves_display_token_and_line_pacing(self):
        with tempfile.TemporaryDirectory() as root:
            script = Path(root) / 'narration.txt'
            script.write_text('Could H2O flow?\nLook again.', encoding='utf-8-sig')
            script.with_name('spoken.json').write_text('{"H2O": "h two oh"}', encoding='utf-8')
            plan = plan_options({'segments': {'2': {'pause': .42}}}, MOODS)
            rows = shorts_audio.segments(script, plan, 'am_michael')
            self.assertEqual('Could h two oh flow?', rows[0][0]['text'])
            self.assertEqual(.42, rows[1][1])

    def test_word_anchors_retime_camera_and_preserve_travel_distance(self):
        spec = {'duration': 10, 'actors': [{'travel': [{'start': 0, 'end': 5, 'speed': 1}]}],
                'scenes': [{'start': 0, 'end': 10, 'shots': [
                    {'start': 0, 'end': 5, 'camera': {'keys': [{'time': 2}]}},
                    {'start': 5, 'end': 10}]}]}
        words = [{'word': 'light', 'start': 5.5, 'end': 5.7}]
        warp = retime(spec, words, 11, [{'at': 5, 'word': 'light'}])
        travel = spec['actors'][0]['travel'][0]
        self.assertEqual(5.5, travel['end'])
        self.assertAlmostEqual(4.3, travel['speed'] * (travel['end'] - .7))
        self.assertAlmostEqual(2.2, spec['scenes'][0]['shots'][0]['camera']['keys'][0]['time'])
        self.assertEqual(5.5, warp(5))
        self.assertEqual(11, spec['scenes'][0]['end'])

    def test_nonmonotonic_anchor_fails_loudly(self):
        with self.assertRaisesRegex(ValueError, 'must increase'):
            retime({'duration': 10}, [{'word': 'light', 'start': 0, 'end': .2}], 10, [{'at': 5, 'word': 'light'}])

    def test_effect_tracks_real_scene_events_and_explicit_cue_wins(self):
        spec = {'duration': 4, 'scenes': [{'concepts': [{'id': 'c', 'switch': [
            {'time': 1, 'value': 0}, {'time': 2, 'value': 1}]}], 'shots': []}]}
        options = plan_options({}, MOODS)
        result = cues(spec, [{'word': 'light', 'start': 1.96, 'end': 2}], options,
                      [{'word': 'light', 'sfx': 'ding'}], lambda t: t, {'click', 'ding', 'footstep'},
                      [{'t': 3, 'source': 'foot:scientist:R'}])
        self.assertEqual(['ding', 'footstep'], [event['sfx'] for event in result])
        self.assertEqual([1.96, 3], [event['t'] for event in result])

    def test_license_filter_and_history(self):
        a = {'digest': 'a', 'path': 'a.wav', 'licenseStatus': 'verified', 'moods': {'science': 1}}
        b = {'digest': 'b', 'path': 'b.wav', 'licenseStatus': 'verified', 'moods': {'science': .5}}
        c = {'digest': 'c', 'path': 'c.wav', 'licenseStatus': 'unverified', 'moods': {'science': 2}}
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            tracks = [a, b, c]
            self.assertEqual(a, select(tracks, 'science', 'first', cache=root))
            remember('first', 'a', root)
            self.assertEqual(a, select(tracks, 'science', 'first', cache=root))
            self.assertEqual(b, select(tracks, 'science', 'second', cache=root))
            self.assertEqual(c, select(tracks, 'science', 'second', allow_unverified=True, cache=root))
            alias = {**c, 'path': 'c-copy.wav'}
            self.assertEqual(c, select([c, alias], 'science', 'second', requested='c',
                                       allow_unverified=True, cache=root))
            self.assertEqual(alias, select([c, alias], 'science', 'second', requested='c-copy.wav',
                                           allow_unverified=True, cache=root))
            with self.assertRaisesRegex(ValueError, 'unverified'):
                select(tracks, 'science', 'test', requested='c.wav', cache=root)

    def test_ducking_has_speech_floor_and_recovers_in_pause(self):
        volumes = plan_options({}, MOODS)['volumes']
        self.assertEqual(.10, volumes['music'])
        self.assertEqual(.05, volumes['duckedMusic'])
        env = duck_envelope([{'start': .5, 'end': .9}, {'start': 1, 'end': 1.2}],
                            RATE * 2, volumes['music'], volumes['duckedMusic'])
        self.assertAlmostEqual(.10, float(env[0, 0]))
        self.assertAlmostEqual(.05, float(env[RATE, 0]))
        self.assertAlmostEqual(.10, float(env[-1, 0]))
        self.assertTrue(np.max(np.abs(np.diff(env[:, 0]))) < .0001)

    def test_music_only_gain_and_fades(self):
        env = duck_envelope([], RATE * 3, .10, .05)
        stem = fade(np.tile(env, (1, 2)), .8, 1.4)
        self.assertAlmostEqual(.10, float(stem[RATE, 0]))
        self.assertEqual(0, stem[0, 0])
        self.assertEqual(0, stem[-1, 0])
        self.assertLess(float(np.max(np.abs(np.diff(stem[:, 0])))), .00001)

    def test_mood_inference_uses_scene_objectives(self):
        spec = {'title': 'The last clue', 'scenes': [{'objective': 'A detective uncovers a secret'}]}
        self.assertEqual('mystery', story_mood(spec))

    def test_original_score_varies_after_use(self):
        with tempfile.TemporaryDirectory() as folder:
            cache = Path(folder)
            _, original = procedural_choice('science', 'second', cache)
            remember('first', original, cache)
            self.assertNotEqual(original, procedural_choice('science', 'second', cache)[1])
            self.assertEqual(original, procedural_choice('science', 'first', cache)[1])

    def test_loop_crossfades_at_the_exact_sample_length(self):
        material = np.broadcast_to(np.linspace(0, 1, RATE, dtype=np.float32)[:, None], (RATE, 2))
        output = loop(material, RATE * 2 + 1)
        self.assertEqual((RATE * 2 + 1, 2), output.shape)
        self.assertLess(np.max(np.abs(np.diff(output[:, 0]))), .001)


if __name__ == '__main__':
    unittest.main()
