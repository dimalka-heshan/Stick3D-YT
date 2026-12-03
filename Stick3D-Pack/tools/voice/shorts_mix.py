"""Deterministic four-stem mixing and mastering for a frame-aligned Short."""
import json
import math
import subprocess
import wave

import numpy as np

RATE = 48000
TARGET = -14
CEILING = -1.7  # Reserve overshoot headroom for AAC coding.
ROOMS = {'laboratory': 'room', 'hospital': 'room', 'forest': 'wind', 'desert': 'wind',
         'industrial': 'room', 'underground': 'room', 'ocean': 'ocean'}
WEATHER = {'rain': 'rain', 'wind': 'wind', 'wake': 'ocean'}


def ffmpeg(*args, capture=False):
    result = subprocess.run(['ffmpeg', '-nostdin', '-hide_banner', '-y', *map(str, args)],
                            stdout=subprocess.PIPE if capture else subprocess.DEVNULL, stderr=subprocess.PIPE)
    if result.returncode:
        raise ValueError(result.stderr.decode(errors='replace')[-3000:])
    return result


def decode(path, seconds=None):
    limit = ['-t', f'{seconds:.6f}'] if seconds is not None else []
    data = ffmpeg('-v', 'error', '-i', path, *limit, '-vn', '-ar', RATE, '-ac', 2,
                  '-f', 'f32le', '-', capture=True).stdout
    return np.frombuffer(data, dtype='<f4').reshape(-1, 2).copy()


def save(path, audio):
    with wave.open(str(path), 'wb') as out:
        out.setparams((2, 2, RATE, 0, 'NONE', 'not compressed'))
        out.writeframes(np.rint(np.clip(audio, -1, 1) * 32767).astype('<i2').tobytes())


def fade(audio, start, end):
    for data, seconds in ((audio, start), (audio[::-1], end)):
        count = min(len(data), round(seconds * RATE))
        if count:
            ramp = np.linspace(0, 1, count, dtype=np.float32)[:, None]
            data[:count] *= ramp ** 2 * (3 - 2 * ramp)
    return audio


def level(audio, target, maximum_boost=2):
    if not len(audio):
        return audio
    peak = np.max(np.abs(audio))
    rms = math.sqrt(float(np.mean(audio ** 2)))
    gain = min(maximum_boost, 10 ** (target / 20) / max(rms, .00001), .95 / max(peak, .00001))
    return audio * np.float32(gain)


def duck_envelope(words, count, idle, active):
    step = RATE // 100
    envelope = np.full(math.ceil(count / step) + 1, idle, dtype=np.float32)
    spans = []
    for word in words:
        if spans and word['start'] - spans[-1][1] < .20:
            spans[-1][1] = word['end']
        else:
            spans.append([word['start'], word['end']])
    for start, end in spans:
        lo = max(0, round(100 * (start - .13)))
        a = max(lo, round(100 * (start - .03)))
        b = min(len(envelope), round(100 * (end + .07)))
        hi = min(len(envelope), max(b, round(100 * (end + .35))))
        curve = np.interp(np.arange(lo, hi), [lo, a, b, hi], [idle, active, active, idle])
        envelope[lo:hi] = np.minimum(envelope[lo:hi], curve)
    return np.interp(np.arange(count), np.arange(len(envelope)) * step, envelope).astype(np.float32)[:, None]


def loop(track, count):
    if len(track) >= count:
        return track[:count].copy()
    if len(track) < RATE // 2:
        raise ValueError('Music loop needs at least half a second of audio')
    overlap = min(RATE, len(track) // 4)
    ramp = np.linspace(0, 1, overlap, dtype=np.float32)[:, None]
    ramp = ramp ** 2 * (3 - 2 * ramp)
    result = np.empty((count, 2), dtype=np.float32)
    result[:len(track)] = track
    cursor = len(track)
    while cursor < count:
        result[cursor-overlap:cursor] *= 1 - ramp
        result[cursor-overlap:cursor] += track[:overlap] * ramp
        size = min(count - cursor, len(track) - overlap)
        result[cursor:cursor+size] = track[overlap:overlap+size]
        cursor += size
    return result


def procedural_music(count, mood, variant):
    suspense = mood in ('mystery', 'suspense')
    base = 48 if suspense else 50
    progression = (0, 5, 3, 7) if suspense else (0, 7, 9, 5)
    notes = (0, 7, 14, 19) if suspense else (0, 7, 16, 21)
    variants = ((0, 0, 0, 0), (0, 12, 0, 2), (0, 0, -5, 2), (0, -5, 0, -7), (0, 5, -2, 0))
    notes = tuple(note + shift for note, shift in zip(notes, variants[variant]))
    music = np.zeros((count, 2), dtype=np.float32)
    for bar, shift in enumerate(progression * (1 + count // (16 * RATE))):
        for index, note in enumerate(notes):
            start = round((bar * 4 + index * (.43 if mood == 'action' else .66)) * RATE)
            if start >= count:
                break
            t = np.arange(min(4 * RATE, count - start)) / RATE
            phase = 2 * np.pi * (440 * 2 ** ((base + shift + note - 69) / 12)) * t
            envelope = (1 - np.exp(-t * 22)) * np.exp(-t * (1.6 + index * .22))
            tone = (np.sin(phase) + .21 * np.sin(2 * phase) + .055 * np.sin(3.01 * phase)) * envelope
            pan = (-1) ** index * .17
            music[start:start+len(t)] += tone[:, None] * np.array([.20 + pan * .2, .20 - pan * .2])
    return music


def sound(kind, count, seed):
    rng = np.random.default_rng(seed)
    t = np.arange(count) / RATE
    spectrum = np.fft.rfft(rng.standard_normal(count))
    hz = np.fft.rfftfreq(count, 1 / RATE)
    ranges = {'room': (85, 340), 'wind': (120, 1400), 'rain': (500, 5900), 'ocean': (85, 1100),
              'footstep': (85, 970), 'thunder': (33, 240), 'explosion': (40, 670)}
    low, high = ranges[kind]
    noise = np.fft.irfft(spectrum * np.clip(hz / low, 0, 1) ** 3 /
                         (1 + (hz / high) ** 4), n=count)
    if kind in ('footstep', 'thunder', 'explosion'):
        decay = {'footstep': 40, 'thunder': 2.1, 'explosion': 4.5}[kind]
        onset = (1 - np.exp(-t * (110 if kind != 'thunder' else 14))) * np.exp(-t * decay)
        noise = (noise + .35 * np.sin(2 * np.pi * low * t)) * onset
    else:
        noise *= .70 + .21 * np.sin(2 * np.pi * (.19 if kind == 'ocean' else .37) * t)
    return np.repeat(noise.astype(np.float32)[:, None], 2, axis=1)


def assemble(work, voice, words, track, plan, spec, events, library, score_variant):
    count = round(spec['duration'] * RATE)
    volumes = plan['volumes']
    narration = np.zeros((count, 2), dtype=np.float32)
    if voice is not None:
        data = decode(voice, spec['duration'])
        narration[:len(data)] = data * volumes['narration']
    music = np.zeros_like(narration)
    if plan['music'] != 'off':
        source = (loop(decode(track['path'], spec['duration'] + .05), count) if track else
                  procedural_music(count, plan['mood'], score_variant))
        music = fade(level(source, -15) * duck_envelope(words, count, volumes['music'], volumes['duckedMusic']), .8, 1.4)
    ambience = np.zeros_like(narration)
    if plan['ambience']:
        for index, scene in enumerate(spec['scenes']):
            weather = [effect for effect in scene.get('effects', []) if effect['kind'] in WEATHER]
            room = next((name for env, name in ROOMS.items() if env in scene['environment'].lower()), None)
            spans = [(WEATHER[effect['kind']], effect['start'], effect['start'] + effect['duration']) for effect in weather]
            if room:
                spans.append((room, scene['start'], scene['end']))
            for kind, start, end in spans:
                lo, hi = round(start * RATE), min(count, round(end * RATE))
                if hi > lo:
                    source = level(loop(sound(kind, min(hi - lo, 12 * RATE), index + 31), hi - lo), -23)
                    ambience[lo:hi] += fade(source, .6, .6) * volumes['ambience']
    effects = np.zeros_like(narration)
    for index, event in enumerate(events):
        kind = event['sfx']
        if kind in ('footstep', 'thunder', 'explosion'):
            span = {'footstep': .18, 'thunder': 2.4, 'explosion': 1.4}[kind]
            cue = sound(kind, round(span * RATE), index + 601)
        else:
            cue = decode(library / (kind + '.wav'))
        start = round(event['t'] * RATE)
        cue = cue[:max(0, count - start)]
        if len(cue):
            gain = volumes['sfx'] * 10 ** (event.get('db', 0) / 20)
            effects[start:start+len(cue)] += fade(level(cue, -12), .005, .045) * gain
    for name, stem in (('narration', narration), ('music', music), ('ambience', ambience), ('sfx', effects)):
        save(work / (name + '.wav'), stem)
    raw = work / 'mix-unmastered.wav'
    total = narration + music + ambience + effects
    save(raw, total / max(1, float(np.max(np.abs(total))) / .98))
    master(raw, work / 'master.wav')
    return work / 'master.wav'


def loudness(path, filter_prefix='', target=TARGET, ceiling=CEILING):
    norm = f'loudnorm=I={target}:TP={ceiling}:LRA=9'
    result = ffmpeg('-i', path, '-vn', '-af', filter_prefix + norm + ':print_format=json', '-f', 'null', '-')
    log = result.stderr.decode(errors='replace')
    return json.loads(log[log.rindex('{'):log.rindex('}') + 1])


def master(source, destination):
    compressor = 'acompressor=threshold=0.18:ratio=2.2:attack=12:release=140:makeup=1,'
    measured = loudness(source, compressor)
    options = ':'.join(f'measured_{key}={measured["input_" + key.lower()]}' for key in ('I', 'TP', 'LRA', 'thresh'))
    norm = (f'loudnorm=I={TARGET}:TP={CEILING}:LRA=9:{options}:'
            f'offset={measured["target_offset"]}:linear=true')
    ffmpeg('-v', 'error', '-i', source, '-af', compressor + norm, '-ar', RATE, '-ac', 2, destination)
