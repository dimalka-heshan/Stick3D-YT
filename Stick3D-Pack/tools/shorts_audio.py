"""Prepare a Short's offline narration, synchronized captions and mastered soundtrack."""
import argparse
import hashlib
import importlib.metadata
import json
import math
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent / 'voice'))
from audio_timing import caption_words, cues, plan_options, retime
from local_tts import CACHE, EMOTIONS, MODELS, ROOT, VOICES, WEIGHTS, executable, run, sha
from music import MOODS, MUSIC, catalogue, procedural_choice, remember, select, story_mood
from shorts_mix import CEILING, TARGET, assemble, ffmpeg, loudness

PUBLIC = ROOT / 'engine/public'
VOICE = ROOT / 'tools/voice'
ID = re.compile(r'[a-zA-Z0-9][a-zA-Z0-9_-]{0,80}')


def load(path):
    return json.loads(path.read_text(encoding='utf-8-sig'))


def write(path, data):
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + '\n', encoding='utf-8')


def digest(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True, allow_nan=False).encode()).hexdigest()


def duration(path):
    return float(subprocess.check_output(
        ['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(path)], text=True))


def ff_version():
    return subprocess.check_output(['ffmpeg', '-version'], text=True).splitlines()[0]


def publish_file(src, dst):
    if dst.is_file():
        return
    dst.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=dst.parent, delete=False) as file:
        name = Path(file.name)
    try:
        shutil.copyfile(src, name)
        try:
            name.replace(dst)
        except (PermissionError, FileExistsError):
            # Windows can refuse replacement while another job reads its published file.
            if not dst.is_file():
                raise
    finally:
        name.unlink(missing_ok=True)


def model_identity(engine):
    folder = CACHE / 'models' / engine
    receipt = folder / 'installed.json'
    if not (executable(engine).exists() and receipt.exists() and
            all((folder / name).is_file() and (folder / name).stat().st_size == WEIGHTS[name][0]
                for name in MODELS[engine][1])):
        if os.environ.get('STICK3D_AUDIO_OFFLINE') == '1':
            raise ValueError(f'{engine} is not set up locally. Run tools/shorts_audio.py setup {engine} online first.')
        run(sys.executable, VOICE / 'local_tts.py', 'setup', engine)
    return load(receipt)


def choose_model(plan):
    if plan.get('voiceover'):
        return 'recording'
    engine = plan['model']
    if engine != 'auto':
        return engine
    try:
        gpu = subprocess.run(['nvidia-smi', '--query-gpu=memory.total', '--format=csv,noheader,nounits'],
                             capture_output=True, text=True, timeout=4, check=True)
        if max(map(int, gpu.stdout.splitlines()), default=0) >= 6144:
            return 'chatterbox'
    except (OSError, subprocess.SubprocessError, ValueError):
        pass
    return 'kokoro'


def synthesize(engine, identity, rows, work):
    hits, jobs, paths = 0, [], []
    pool = CACHE / 'segments'
    for index, row in enumerate(rows):
        reference = row.get('reference')
        key = digest([identity, sha(VOICE / 'local_tts.py'), row, sha(Path(reference)) if reference else None])
        stored = pool / (key + '.wav')
        paths.append(stored)
        if stored.is_file():
            hits += 1
        else:
            temporary = work / f'{engine}-{index}.wav'
            jobs.append((stored, {**row, 'path': str(temporary), 'seed': int(key[:8], 16)}))
    if jobs:
        batch = work / f'{engine}-batch.json'
        write(batch, [job for _, job in jobs])
        run(executable(engine), VOICE / 'local_tts.py', 'worker', engine, batch)
        for path, job in jobs:
            publish_file(Path(job['path']), path)
    return paths, hits


def segments(script, plan, voice):
    paragraphs = [line.strip() for line in script.read_text(encoding='utf-8-sig').splitlines() if line.strip()]
    if not paragraphs:
        raise ValueError('Narration script is empty')
    overrides = plan.get('segments', {})
    if set(overrides) - {str(i + 1) for i in range(len(paragraphs))}:
        raise ValueError('Segment overrides must refer to existing one-based nonblank lines')
    spoken_path = script.with_name('spoken.json')
    spoken = load(spoken_path) if spoken_path.is_file() else {}
    if not all(isinstance(value, str) and value.strip() for value in spoken.values()):
        raise ValueError('Each spoken-form override must be a nonempty string')

    def pronunciation(match):
        token = match.group()
        word = token.rstrip('.-')
        return spoken.get(word, word) + token[len(word):]

    output = []
    for index, paragraph in enumerate(paragraphs):
        options = overrides.get(str(index + 1), {})
        if set(options) - {'emotion', 'pause', 'speed'}:
            raise ValueError(f'Unsupported segment options at line {index + 1}')
        emotion = options.get('emotion', plan['emotion'])
        speed = options.get('speed', plan['speed'])
        pause = options.get('pause', .23 if paragraph.endswith('?') else .15)
        if emotion not in EMOTIONS or not .75 <= speed <= 1.25 or not 0 <= pause <= 1.2:
            raise ValueError(f'Invalid narration segment at line {index + 1}')
        line = re.sub(r"[A-Za-z0-9][A-Za-z0-9'’.-]*", pronunciation, paragraph) if spoken else paragraph
        output.append(({'text': line, 'voice': voice, 'emotion': emotion, 'speed': speed}, pause))
    return output


def generate_voice(engine, plan, identities, script, work):
    if engine == 'recording':
        return Path(plan['voiceover']), 0, 0
    raw = work / 'raw.wav'
    voice = plan.get('voice', 'am_michael' if engine != 'sapi' else 'Microsoft Zira Desktop')
    if engine == 'sapi':
        if os.name != 'nt':
            raise ValueError('Windows SAPI is available on Windows only')
        run('powershell.exe', '-NoProfile', '-File', VOICE / 'speak-local.ps1', '-ScriptPath', script,
            '-OutputPath', raw, '-Voice', voice, '-Rate', plan.get('sapiRate', 0))
        return raw, 0, 0
    if voice not in VOICES and not (voice == 'builtin' and engine == 'chatterbox'):
        raise ValueError(f'Choose a narrator from {", ".join(VOICES)} or Chatterbox builtin')
    rows = segments(script, plan, voice)
    if engine == 'chatterbox' and voice != 'builtin':
        ref = {'text': 'Take a closer look. There is a quiet pattern here, hidden in plain sight. '
                       'Listen carefully, and you will hear where the story begins.',
               'voice': voice, 'emotion': 'neutral', 'speed': 1}
        refs, _ = synthesize('kokoro', identities['kokoro'], [ref], work)
        for row, _ in rows:
            row['reference'] = str(refs[0])
    files, hits = synthesize(engine, identities[engine], [row for row, _ in rows], work)
    import wave
    with wave.open(str(raw), 'wb') as out:
        out.setparams((1, 2, 24000, 0, 'NONE', 'not compressed'))
        for index, (source, (row, pause)) in enumerate(zip(files, rows)):
            speed = row['speed'] * EMOTIONS[row['emotion']][0] if engine == 'chatterbox' else 1
            samples = ffmpeg('-v', 'error', '-i', source, '-af',
                             f'atempo={speed},silenceremove=start_periods=1:start_duration=0.015:start_threshold=-52dB',
                             '-ar', '24000', '-ac', '1', '-f', 's16le', '-', capture=True).stdout
            if len(samples) < 2400:
                raise ValueError(f'Local {engine} narration produced an empty or truncated segment {index + 1}')
            out.writeframes(samples)
            if index < len(rows) - 1:
                out.writeframes(bytes(round(24000 * pause) * 2))
    return raw, hits, len(rows)


def measure(path):
    report = loudness(path)
    integrated, peak = float(report['input_i']), float(report['input_tp'])
    return {'integratedLUFS': integrated, 'truePeakDBTP': peak,
            'ok': math.isfinite(integrated) and abs(integrated + 14) <= 1.0 and peak <= -1.0}


def encode_master(master, encoded):
    ffmpeg('-v', 'error', '-i', master, '-c:a', 'aac', '-b:a', '192k', encoded)
    measured = measure(encoded)
    if not measured['ok'] and math.isfinite(measured['integratedLUFS']):
        # Correct one high-crest mix with oversampled, latency-compensated peak limiting.
        gain = max(-6, min(6, TARGET - measured['integratedLUFS']))
        ceiling = CEILING - max(0, measured['truePeakDBTP'] + 1)
        adjusted = master.with_name('master-adjusted.wav')
        ffmpeg('-v', 'error', '-i', master, '-af',
               f'aresample=192000,volume={gain}dB,'
               f'alimiter=limit={10 ** (ceiling / 20):.8f}:attack=2:release=24:level=0:latency=1',
               '-ar', '48000', adjusted)
        ffmpeg('-v', 'error', '-i', adjusted, '-c:a', 'aac', '-b:a', '192k', encoded)
        measured = measure(encoded)
        if measured['ok']:
            adjusted.replace(master)
    if not measured['ok']:
        raise ValueError(f'Encoded audio missed the mastering tolerance: {measured}')
    return measured


def prepare_narration(engine, plan, identities, script, work, spec):
    raw, hits, count = generate_voice(engine, plan, identities, script, work)
    source_seconds = duration(raw)
    if not .2 <= source_seconds <= 700:
        raise ValueError('Narration duration outside supported bounds')
    target = spec['duration']
    if plan['timing'] == 'fit':
        fps = spec.get('fps', 30)
        target = math.ceil((source_seconds + .45) * fps) / fps
        if not .75 * spec['duration'] <= target <= min(600, 1.25 * spec['duration']):
            raise ValueError('Speech would change the authored duration by more than 25%; revise the narration')
    floor = 1 if engine in ('recording', 'sapi') else .88
    rate = max(floor, min(1, source_seconds / (target - .85)), source_seconds / (target - .32))
    if rate > 1.20:
        raise ValueError(f'Narration is {source_seconds:.2f}s for a {target:.2f}s film. Shorten the script or use fit timing.')
    cleanup = ',afftdn=nf=-32' if plan.get('noiseReduction') else ''
    normalized = work / 'voice.wav'
    ffmpeg('-v', 'error', '-i', raw, '-af', f'atempo={rate},highpass=f=65{cleanup},'
           'afade=t=in:d=0.018,loudnorm=I=-17:TP=-3:LRA=7', '-ar', '48000', '-ac', '1', normalized)
    words_file = work / 'words.json'
    run(sys.executable, VOICE / 'align.py', normalized, script, words_file)
    words = load(words_file)
    if not words or words[-1]['end'] > target:
        raise ValueError('Local word alignment falls outside the production')
    at = retime(spec, words, target, plan.get('anchors', []))
    spec['media'] = {'words': caption_words(script.read_text(encoding='utf-8-sig'), words)}
    spec['captions'] = True
    return normalized, words, source_seconds, hits, count, at


def stage(args):
    spec_path, output = args.spec.resolve(), args.output.resolve()
    script = args.script.resolve() if args.script else None
    if output.exists():
        raise ValueError('Output JSON already exists. Choose a new revision path.')
    spec = load(spec_path)
    name = spec.get('id', '')
    if not ID.fullmatch(name):
        raise ValueError('Use a production id with letters, digits, hyphens and underscores')
    if not 1 <= spec['duration'] <= 600 or spec.get('fps', 30) not in (30, 60):
        raise ValueError('Expected a 1–600 second video at 30 or 60 FPS')
    config = load(args.plan) if args.plan else {}
    config.setdefault('mood', story_mood(spec))
    config.setdefault('emotion', {'science': 'curious', 'discovery': 'curious', 'mystery': 'suspense',
                                  'suspense': 'suspense', 'action': 'excited', 'emotional': 'dramatic',
                                  'ambient': 'calm'}.get(config['mood'], 'neutral'))
    if args.voiceover:
        config['voiceover'] = str(args.voiceover.resolve())
    elif args.voice:
        config.update(voice=args.voice, model=config.get('model', 'kokoro' if args.voice in VOICES else 'sapi'))
    plan = plan_options(config, MOODS)
    base = args.plan.resolve().parent if args.plan else (script or spec_path).parent
    for option in ('voiceover', 'musicDirectory'):
        if plan.get(option):
            plan[option] = str((base / plan[option]).resolve())
    if script is None:
        if plan.get('voiceover') or plan.get('anchors') or plan['timing'] == 'fit':
            raise ValueError('A narration transcript is required for voiceover, speech anchors or fit timing')
        if plan['music'] == 'off' or plan['volumes']['music'] == 0:
            output.parent.mkdir(parents=True, exist_ok=True)
            write(output, spec)
            print('null')
            return
        plan.update(ambience=False, autoEffects=False, events=[])
    authored = load(args.sfx) if args.sfx and script else []
    engine = choose_model(plan) if script else 'music-only'
    if engine == 'sapi':
        plan['sapiRate'] = args.rate
    voices = (engine, 'kokoro') if engine == 'chatterbox' and plan.get('voice') != 'builtin' else (engine,)
    identities = {candidate: model_identity(candidate) for candidate in voices if candidate in MODELS}
    music_dir = Path(plan['musicDirectory']) if plan.get('musicDirectory') else MUSIC
    use_unverified = plan.get('allowUnverifiedMusic', music_dir == MUSIC)
    request = plan['music']
    tracks = catalogue(music_dir) if request not in ('off', 'procedural') and (
        use_unverified or (music_dir / 'music-licenses.json').is_file()) else []
    track = select(tracks, plan['mood'], name, None if request == 'auto' else request, use_unverified)
    score_variant, score_id = procedural_choice(plan['mood'], name) if track is None and request != 'off' else (0, None)
    spoken = script.with_name('spoken.json') if script else None
    sources = [Path(__file__), *(VOICE / (name + '.py') for name in
               ('local_tts', 'align', 'make_sfx', 'music', 'shorts_mix', 'audio_timing'))]
    if args.director:
        sources += [args.director, args.director.with_name('locomotion.js'), ROOT / 'engine/scripts/audio-contacts.cjs']
    revision = digest([spec, sha(script) if script else None, sha(spoken) if spoken and spoken.is_file() else None, plan, authored,
                       engine, identities, sha(Path(plan['voiceover'])) if plan.get('voiceover') else None,
                       track, score_id, ff_version(), [sha(path) for path in sources]])
    dest = CACHE / 'productions' / revision
    ready = dest / 'ready.json'
    started = time.perf_counter()
    hit = ready.is_file() and (dest / 'master.wav').is_file() and (dest / 'report.json').is_file()
    if not hit:
        dest.parent.mkdir(parents=True, exist_ok=True)
        with tempfile.TemporaryDirectory(dir=dest.parent, prefix='prepare-') as tmp:
            work = Path(tmp)
            if script:
                normalized, words, source_seconds, hits, count, at = prepare_narration(
                    engine, plan, identities, script, work, spec)
            else:
                normalized, words, source_seconds, hits, count, at = None, [], None, 0, 0, lambda t: t
                write(work / 'words.json', words)
                if not spec.get('media'):
                    spec['media'] = {}
            contacts = []
            if args.director and plan['autoEffects'] and any(a.get('travel') for a in spec['actors']):
                scene = work / 'contacts.json'
                write(scene, spec)
                contacts = json.loads(subprocess.check_output(['node', str(ROOT / 'engine/scripts/audio-contacts.cjs'),
                                                               str(args.director), str(scene)], encoding='utf-8'))
            library = CACHE / 'sfx' / sha(VOICE / 'make_sfx.py')[:16]
            if script and not library.is_dir():
                library.parent.mkdir(parents=True, exist_ok=True)
                bank = work / 'sfx-bank'
                run(sys.executable, VOICE / 'make_sfx.py', bank)
                try:
                    bank.rename(library)
                except OSError:
                    if not library.is_dir():
                        raise
            names = {path.stem for path in library.glob('*.wav')} | {'footstep', 'thunder', 'explosion'}
            events = cues(spec, words, plan, authored, at, names, contacts)
            master = assemble(work, normalized, words, track, plan, spec, events, library, score_variant)
            mastered = encode_master(master, work / 'delivery.m4a')
            spec['media']['audio'] = f'shorts-media/{name}-{sha(master)[:20]}.wav'
            write(work / 'ready.json', spec)
            voice = plan.get('voice', {'sapi': 'Microsoft Zira Desktop', 'recording': 'supplied'}.get(engine, 'am_michael')) if script else None
            report = {'id': name, 'preset': plan['preset'], 'engine': engine, 'voice': voice,
                      'model': identities.get(engine), 'sourceSeconds': source_seconds, 'duration': spec['duration'],
                      'mood': plan['mood'], 'wordCount': len(words), 'lastWordEnd': words[-1]['end'] if words else None, 'segmentCount': count,
                      'segmentCacheHits': hits, 'events': events, 'music': track or {
                          'title': 'Off' if request == 'off' else 'Built-in procedural score',
                          'digest': score_id, 'licenseStatus': 'original'},
                      'volumes': plan['volumes'], 'aac': mastered, 'preparationSeconds': round(time.perf_counter()-started, 3)}
            write(work / 'report.json', report)
            # Publish the ready marker last, after all immutable files are present.
            dest.mkdir(parents=True, exist_ok=True)
            for file in ('narration.wav', 'music.wav', 'ambience.wav', 'sfx.wav', 'master.wav', 'delivery.m4a',
                         'words.json', 'report.json', 'ready.json'):
                publish_file(work / file, dest / file)
    spec = load(ready)
    publish_file(dest / 'master.wav', PUBLIC / spec['media']['audio'])
    output.parent.mkdir(parents=True, exist_ok=True)
    write(output, spec)
    report = load(dest / 'report.json')
    print(json.dumps({**report, 'cacheHit': hit, 'seconds': round(time.perf_counter()-started, 3),
                      'stems': str(dest), 'spec': str(output)}, ensure_ascii=True))


def main(argv):
    if argv[:1] == ['setup']:
        run(sys.executable, VOICE / 'local_tts.py', *argv)
        return
    parser = argparse.ArgumentParser(description=__doc__)
    if argv[:1] in (['catalog'], ['measure'], ['remember']):
        mode = argv.pop(0)
        if mode == 'catalog':
            parser.add_argument('directory', nargs='?', type=Path, default=MUSIC)
            args = parser.parse_args(argv)
            print(json.dumps(catalogue(args.directory.resolve()), indent=2, ensure_ascii=True))
        elif mode == 'measure':
            parser.add_argument('file', type=Path)
            result = measure(parser.parse_args(argv).file)
            print(json.dumps(result))
            if not result['ok']:
                raise SystemExit(1)
        else:
            parser.add_argument('id')
            parser.add_argument('digest')
            args = parser.parse_args(argv)
            remember(args.id, args.digest)
        return
    parser.add_argument('spec', type=Path)
    parser.add_argument('script', type=Path, nargs='?', help='Omit for a music-only soundtrack')
    parser.add_argument('output', type=Path)
    parser.add_argument('--plan', type=Path)
    parser.add_argument('--voice')
    parser.add_argument('--rate', type=int, default=0)
    parser.add_argument('--voiceover', type=Path)
    parser.add_argument('--sfx', type=Path)
    parser.add_argument('--director', type=Path, help=argparse.SUPPRESS)
    stage(parser.parse_args(argv))


if __name__ == '__main__':
    try:
        main(sys.argv[1:])
    except (ValueError, OSError, KeyError, subprocess.CalledProcessError) as error:
        raise SystemExit(str(error))
