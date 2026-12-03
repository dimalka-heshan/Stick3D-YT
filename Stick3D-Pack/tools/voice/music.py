"""Local music discovery, conservative licensing, selection and history."""
import json
import math
import re
import sqlite3
import subprocess
import zlib
from pathlib import Path

import numpy as np

from local_tts import CACHE, ROOT, sha

MUSIC = ROOT.parent / 'assets/audio/music'
MOODS = ('cinematic', 'mystery', 'suspense', 'science', 'discovery', 'emotional', 'action', 'ambient')
GENRES = {
    'electronic': 'electronic synth techno house ambient edm', 'orchestral': 'classical orchestral score cinematic strings',
    'acoustic': 'acoustic folk piano guitar country', 'jazz': 'jazz blues swing', 'rock': 'rock metal punk',
    'pop': 'pop dance funk soul hiphop', 'ambient': 'drone sleep ambience',
}
KEYWORDS = {
    'cinematic': 'cinematic orchestral epic score journey history historical palace stairway boulevard',
    'mystery': 'mystery secret shadow dark midnight detective noir haunts',
    'suspense': 'suspense tense chase tension dark fear horror haunted haunts silence',
    'science': 'science technology synth electronic signal space laboratory circuit battery experiment nebula celestial',
    'discovery': 'discovery curious wonder exploration voyage celestial caravan lucid dreamer',
    'emotional': 'emotional sentimental piano sad memories heart fond',
    'action': 'action energetic fast chase battle rock dash fiesta',
    'ambient': 'ambient calm slow quiet drone dream silence breeze forest water',
}


def story_mood(spec):
    context = ' '.join([spec.get('title', ''), spec.get('context', ''),
                        *(scene.get(field, '') for scene in spec.get('scenes', [])
                          for field in ('environment', 'objective'))])
    words = set(re.findall(r'[a-z]+', context.lower()))
    scores = {mood: len(words.intersection(keys.split())) for mood, keys in KEYWORDS.items()}
    return max(scores, key=scores.get) if max(scores.values()) else 'cinematic'


def history(cache=CACHE):
    cache.mkdir(parents=True, exist_ok=True)
    db = sqlite3.connect(cache / 'music.sqlite', timeout=15)
    db.execute('CREATE TABLE IF NOT EXISTS analysis (digest TEXT PRIMARY KEY, data TEXT NOT NULL)')
    db.execute('CREATE TABLE IF NOT EXISTS used (seq INTEGER PRIMARY KEY, production TEXT UNIQUE, digest TEXT NOT NULL)')
    return db


def remember(production, digest, cache=CACHE):
    if not digest:
        return
    db = history(cache)
    with db:
        db.execute('INSERT OR IGNORE INTO used (production, digest) VALUES (?, ?)', (production, digest))
    db.close()


def recent_choices(production, cache):
    db = history(cache)
    try:
        previous = db.execute('SELECT digest FROM used WHERE production=?', (production,)).fetchone()
        latest = db.execute('SELECT digest FROM used ORDER BY seq DESC LIMIT 1').fetchone()
        return (previous[0] if previous else None, latest[0] if latest else None)
    finally:
        db.close()


def procedural_choice(mood, production, cache=CACHE):
    previous, latest = recent_choices(production, cache)
    choices = [f'procedural:{mood}:{index}' for index in range(5)]
    if previous in choices:
        return choices.index(previous), previous
    variant = zlib.crc32(production.encode('utf-8')) % len(choices)
    if choices[variant] == latest:
        variant = (variant + 1) % len(choices)
    return variant, choices[variant]


def analyze(path):
    proc = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration:format_tags',
                           '-of', 'json', str(path)], check=True, stdout=subprocess.PIPE)
    info = json.loads(proc.stdout)['format']
    duration = float(info['duration'])
    tags = {key.lower(): val for key, val in info.get('tags', {}).items()}
    audio = subprocess.check_output(['ffmpeg', '-v', 'error', '-ss', str(min(12, duration / 5)),
                                     '-i', str(path), '-t', '30', '-vn', '-ac', '1', '-ar', '8000',
                                     '-f', 'f32le', '-'])
    signal = np.frombuffer(audio, dtype='<f4')
    blocks = signal[:len(signal) // 160 * 160].reshape(-1, 160)
    if not len(blocks):
        raise ValueError(f'Music track is too short to analyze: {path.name}')
    rms = np.sqrt(np.mean(blocks ** 2, axis=1))
    onset = np.maximum(np.diff(np.log1p(rms * 50)), 0)
    onset -= onset.mean() if len(onset) else 0
    power = np.dot(onset, onset)
    scores = [(float(np.dot(onset[lag:], onset[:-lag]) / power), lag)
              for lag in range(16, 52) if lag * 2 < len(onset) and power > 1e-6]
    confidence, lag = max(scores, default=(0, 1))
    bpm = round(3000 / lag) if confidence >= .16 else None
    loud = 20 * math.log10(max(1e-6, float(np.sqrt(np.mean(signal ** 2)))))
    dynamics = np.percentile(rms, 80) / max(.001, np.percentile(rms, 30))
    energy = float(np.clip(.73 * (loud + 36) / 29 + .27 * min(1, (bpm or 60) / 145), 0, 1))
    words = set(re.findall(r'[a-z]+', ' '.join((path.stem, tags.get('title', ''), tags.get('genre', ''))).lower()))
    genre_scores = {genre: len(words.intersection(tokens.split())) for genre, tokens in GENRES.items()}
    genre = tags.get('genre')
    if genre:
        genre_source = 'tag'
    elif max(genre_scores.values()):
        genre, genre_source = max(genre_scores, key=genre_scores.get), 'title keywords'
    else:
        # Broad texture categories communicate what the signal can actually support.
        genre = 'beat-driven instrumental' if confidence >= .27 else (
            'ambient instrumental' if energy < .58 and dynamics < 3.8 else 'instrumental score')
        genre_source = 'audio texture estimate'
    targets = (.66, .48, .60, .58, .64, .48, .86, .36)
    moods = {mood: round(1 - abs(energy - target) + .33 * len(words.intersection(KEYWORDS[mood].split())), 3)
             for mood, target in zip(MOODS, targets)}
    return {'title': tags.get('title', path.stem), 'artist': tags.get('artist'), 'genre': genre,
            'genreSource': genre_source, 'seconds': round(duration, 3),
            'energy': round(energy, 3), 'estimatedBpm': bpm, 'tempoConfidence': round(confidence, 3),
            'moods': moods}


def catalogue(directory=MUSIC, cache=CACHE):
    license_path = directory / 'music-licenses.json'
    licenses = json.loads(license_path.read_text(encoding='utf-8-sig')) if license_path.is_file() else {}
    tracks = []
    db = history(cache)
    try:
        with db:
            for path in sorted(directory.glob('**/*')):
                if not path.is_file() or path.suffix.lower() not in {'.mp3', '.wav', '.ogg', '.flac', '.m4a'}:
                    continue
                digest = sha(path)
                # Some metadata and mood signals come from the filename.
                key = f'v3:{digest}:{path.stem}'
                row = db.execute('SELECT data FROM analysis WHERE digest=?', (key,)).fetchone()
                if row:
                    data = json.loads(row[0])
                else:
                    try:
                        data = analyze(path)
                    except (subprocess.CalledProcessError, KeyError, ValueError) as error:
                        tracks.append({'path': str(path), 'digest': digest, 'error': str(error), 'licenseStatus': 'unverified'})
                        continue
                    db.execute('INSERT OR IGNORE INTO analysis VALUES (?, ?)', (key, json.dumps(data)))
                license_record = licenses.get(digest, {})
                verified = bool(license_record.get('source') and license_record.get('terms')
                                and isinstance(license_record.get('attribution'), str))
                tracks.append(dict(data, path=str(path), digest=digest, licenseStatus='verified' if verified else 'unverified',
                                   license=license_record if verified else {
                                       'source': 'User-reported YouTube Audio Library' if directory == MUSIC else 'Unknown',
                                       'terms': None, 'attribution': None}))
    finally:
        db.close()
    return tracks


def select(tracks, mood, production, requested=None, allow_unverified=False, cache=CACHE):
    if requested == 'off' or requested == 'procedural':
        return None
    eligible = [track for track in tracks if 'error' not in track and
                (allow_unverified or track['licenseStatus'] == 'verified')]
    if requested:
        matches = [t for t in eligible if requested == t['digest']]
        if matches:
            return matches[0]  # A digest identifies the same recording across filename aliases.
        matches = [t for t in eligible if requested == Path(t['path']).name]
        if len(matches) != 1:
            raise ValueError(f'Music selection is missing, ambiguous or has unverified terms: {requested}')
        return matches[0]
    if not eligible:
        return None
    previous, latest = recent_choices(production, cache)
    if previous and (match := next((t for t in eligible if t['digest'] == previous), None)):
        return match
    alternatives = [t for t in eligible if t['digest'] != latest]
    return max(alternatives or eligible, key=lambda t: (
        t['moods'][mood], t['licenseStatus'] == 'verified', t['digest']))
