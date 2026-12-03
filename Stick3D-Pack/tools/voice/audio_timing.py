"""Map authored timeline beats to measured narration and score explicit scene events."""
from bisect import bisect_right
import math
import re

from local_tts import EMOTIONS


def caption_words(script, words):
    """Keep sentence breaks for the renderer's existing two-word caption grouping."""
    tokens = list(re.finditer(r"[A-Za-z0-9][A-Za-z0-9'’.-]*", script))
    if [match.group().rstrip('.-') for match in tokens] != [word['word'] for word in words]:
        raise ValueError('Aligned words differ from the caption script')
    captions = []
    for index, (match, word) in enumerate(zip(tokens, words)):
        end = tokens[index + 1].start() if index + 1 < len(tokens) else len(script)
        suffix = script[match.start() + len(word['word']):end]
        separator = next((mark for mark in suffix if mark in '.!?'), '')
        captions.append({'text': word['word'] + separator, 'start': word['start'], 'end': word['end']})
    return captions


def word_time(words, name, occurrence=1, edge='start'):
    if not isinstance(occurrence, int) or occurrence < 1 or edge not in ('start', 'end'):
        raise ValueError('Expected a one-based word occurrence and start or end')
    matches = [word[edge] for word in words if word['word'].casefold() == name.casefold()]
    if len(matches) < occurrence:
        raise ValueError(f'Timing anchor {name!r} occurrence {occurrence} was not spoken')
    return matches[occurrence - 1]


def retime(spec, words, target, anchors):
    previous = spec['duration']
    fps = spec.get('fps', 30)
    points = [(0, 0), *((a['at'], word_time(words, a['word'], a.get('occurrence', 1), a.get('edge', 'start'))
                          + a.get('offset', 0)) for a in anchors), (previous, target)]
    if any(not (math.isfinite(a) and math.isfinite(b)) for a, b in points) or any(
        a >= c or b >= d for (a, b), (c, d) in zip(points, points[1:])
    ):
        raise ValueError('Narration anchors must increase in source and speech time and stay inside the production')
    if target == previous and not anchors:
        return lambda time: time
    origins = [a for a, _ in points]

    def at(time):
        index = max(0, min(len(points) - 2, bisect_right(origins, time) - 1))
        a, b = points[index]
        c, d = points[index + 1]
        return b + (time - a) * (d - b) / (c - a)

    def window(row):
        start, end = row['start'], row['end']
        row['start'] = round(at(start) * fps) / fps
        row['end'] = round(at(end) * fps) / fps
        if row['end'] <= row['start']:
            raise ValueError('Narration retiming collapsed a scene, shot or action window')
        return start, end

    def keys(items):
        for key in items:
            key['time'] = round(at(key['time']), 8)

    for actor in spec['actors']:
        for travel in actor.get('travel', []):
            start, end = window(travel)
            old_duration, duration = end - start, travel['end'] - travel['start']
            # The director integrates its start/stop ramp into the travel distance.
            travel['speed'] *= (old_duration - min(.7, old_duration * .25)) / (duration - min(.7, duration * .25))
        for gesture in actor.get('gestures', []):
            window(gesture)
        for reach in actor.get('reaches', []):
            start, end = window(reach)
            ratio = (reach['end'] - reach['start']) / (end - start)
            if 'ramp' in reach or ratio < 1:
                reach['ramp'] = min(reach.get('ramp', .7) * ratio, (reach['end'] - reach['start']) / 2)
            keys(reach.get('keys', []))
            for key in reach.get('keys', []):
                key['time'] = min(reach['end'], max(reach['start'], key['time']))
    for obj in spec.get('objects', []):
        keys(obj.get('ownership', []))
        keys(obj.get('practical', {}).get('intensityKeys', []))
    for scene in spec['scenes']:
        window(scene)
        for concept in scene.get('concepts', []):
            keys(concept['switch'])
            for key in concept['switch']:
                key['time'] = min(scene['end'], max(scene['start'], key['time']))
        for effect in scene.get('effects', []):
            start = effect['start']
            effect['start'] = max(scene['start'], min(scene['end'], at(start)))
            end = min(scene['end'], at(start + effect['duration']))
            if end <= effect['start']:
                raise ValueError(f'Retiming collapsed {effect["kind"]} effect')
            effect['duration'] = math.nextafter(end - effect['start'], 0)
        for shot in scene['shots']:
            start, end = window(shot)
            # Preserve each key's editorial fraction within its shot after the cut moves.
            ratio = (shot['end'] - shot['start']) / (end - start)
            for key in shot.get('camera', {}).get('keys', []):
                key['time'] = min(shot['end'] - shot['start'], key['time'] * ratio)
            if shot.get('transition'):
                shot['transition']['duration'] *= ratio
    spec['duration'] = target
    return at


DEFAULT_VOLUMES = {'narration': 1, 'music': .10, 'duckedMusic': .05, 'ambience': .12, 'sfx': .20}
PRESETS = ('FAST', 'CINEMATIC', 'CUSTOM')


def plan_options(config, moods):
    allowed = {'preset', 'model', 'voice', 'voiceover', 'speed', 'emotion', 'segments', 'music',
               'allowUnverifiedMusic', 'musicDirectory', 'mood', 'ambience', 'volumes', 'autoEffects', 'events',
               'timing', 'anchors', 'noiseReduction'}
    if extras := set(config) - allowed:
        raise ValueError(f'Unknown audio settings: {", ".join(sorted(extras))}')
    preset = config.get('preset', 'CINEMATIC').upper()
    if preset not in PRESETS:
        raise ValueError(f'Unknown audio preset: {preset}')
    result = {'model': 'kokoro' if preset == 'FAST' else 'auto',
              'speed': 1, 'emotion': 'neutral', 'music': 'auto', 'mood': 'cinematic',
              'ambience': preset != 'FAST', 'autoEffects': True, 'timing': 'fixed', **config, 'preset': preset}
    result['volumes'] = {**DEFAULT_VOLUMES, **config.get('volumes', {})}
    for name, gain in result['volumes'].items():
        if name not in DEFAULT_VOLUMES or not isinstance(gain, (int, float)) or not 0 <= gain <= 1:
            raise ValueError(f'Invalid stem gain {name}')
    if 'duckedMusic' not in config.get('volumes', {}):
        result['volumes']['duckedMusic'] = result['volumes']['music'] * .5
    if result['volumes']['narration'] <= 0 or result['volumes']['duckedMusic'] > result['volumes']['music']:
        raise ValueError('Narration must be audible and ducked music must not exceed idle music')
    if result['mood'] not in moods or result['emotion'] not in EMOTIONS or not .75 <= result['speed'] <= 1.25:
        raise ValueError('Invalid mood, emotion or speed (0.75–1.25)')
    if result['model'] not in ('auto', 'kokoro', 'chatterbox', 'sapi') or result['timing'] not in ('fixed', 'fit'):
        raise ValueError('Invalid narration model or timing mode')
    return result


def cues(spec, words, plan, authored, at, names, measured_contacts=()):
    automatic = []
    if plan['autoEffects']:
        for scene in spec['scenes']:
            for concept in scene.get('concepts', []):
                for old, key in zip(concept['switch'], concept['switch'][1:]):
                    # Match circuitState's Hermite curve and electrical contact threshold.
                    if (old['value'] >= .995) != (key['value'] >= .995):
                        threshold = (.995 - old['value']) / (key['value'] - old['value'])
                        lo, hi = 0.0, 1.0
                        for _ in range(18):
                            mid = (lo + hi) / 2
                            if mid * mid * (3 - 2 * mid) < threshold:
                                lo = mid
                            else:
                                hi = mid
                        time = old['time'] + (key['time'] - old['time']) * (lo + hi) / 2
                        automatic.append({'t': time, 'sfx': 'click', 'db': -5, 'source': 'switch:' + concept['id']})
            for effect in scene.get('effects', []):
                name = {'impact': 'impact', 'splash': 'whoosh', 'sparks': 'sparkle', 'shockwave': 'impact'}.get(effect['kind'])
                if name:
                    automatic.append({'t': effect['start'], 'sfx': name, 'db': -8, 'source': effect['kind']})
            for shot in scene['shots']:
                if shot.get('transition', {}).get('kind') in ('camera', 'occlusion', 'zoom'):
                    automatic.append({'t': shot['start'], 'sfx': 'whoosh', 'db': -10, 'source': shot['id']})
        automatic.extend({'t': event['t'], 'sfx': 'footstep', 'db': -15, 'source': event['source']}
                         for event in measured_contacts)
    placed = []
    for event in [*authored, *plan.get('events', [])]:
        if ('t' in event) == ('word' in event):
            raise ValueError('Each sound cue requires exactly one of t or word')
        time = at(event['t']) if 't' in event else word_time(words, event['word'], event.get('occurrence', 1),
                                                            event.get('edge', 'start'))
        placed.append({'t': time + event.get('offset', 0), 'sfx': event['sfx'], 'db': event.get('db', -4),
                       'source': 'authored'})
    if len(placed) > 32:
        raise ValueError('Keep authored sounds to 32 events per Short')
    # Explicit scene cues take precedence when they already score the same beat.
    placed.extend(item for item in automatic if not any(abs(item['t'] - p['t']) < .18 for p in placed)
                  and len(placed) < 32)
    for event in placed:
        if event['sfx'] not in names or not 0 <= event['t'] < spec['duration'] or not -36 <= event['db'] <= 0:
            raise ValueError(f'Invalid sound cue: {event}')
        event['t'] = round(event['t'], 5)
    return sorted(placed, key=lambda event: event['t'])
