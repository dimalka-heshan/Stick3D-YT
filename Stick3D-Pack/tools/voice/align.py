#!/usr/bin/env python3
"""Forced alignment: align.py audio.wav script.txt out.json  -> [{word,start,end}] seconds (10ms resolution).
Script words are used as-is (so captions match the script exactly), timestamps come from the audio.
Spoken overrides (placeholders like X/Y/Z) are in spoken.json next to script.txt: {"X":"x","Y":"why"}"""
import sys, os, re, json, wave, subprocess, tempfile
from pocketsphinx import Decoder, get_model_path
wav, scr, out = sys.argv[1:4]
mp = get_model_path()
d = Decoder(hmm=os.path.join(mp,'en-us/en-us'), lm=os.path.join(mp,'en-us/en-us.lm.bin'),
            dict=os.path.join(mp,'en-us/cmudict-en-us.dict'), samprate=16000, loglevel='FATAL')
over = {}
p = os.path.join(os.path.dirname(scr),'spoken.json')
if os.path.exists(p):
    with open(p, encoding='utf-8-sig') as source:
        over = json.load(source)
with open(scr, encoding='utf-8-sig') as source:
    text = source.read()
disp = re.findall(r"[A-Za-z0-9][A-Za-z0-9'’.-]*", text.replace('(', ' ').replace(')', ' '))
disp = [w.rstrip('.-') for w in disp]
toks, owner = [], []
for i, w in enumerate(disp):
    s = over.get(w, w).lower().replace('’', "'")
    for t in s.split():
        toks.append(t); owner.append(i)
unk = [t for t in set(toks) if d.lookup_word(t) is None]
if unk: print('UNKNOWN WORDS (add to spoken.json):', unk); sys.exit(1)
with tempfile.TemporaryDirectory(prefix='stick3d-align-') as work:
    tmp = os.path.join(work, 'audio16.wav')
    subprocess.run(['ffmpeg','-y','-v','error','-i',wav,'-ar','16000','-ac','1',tmp], check=True)
    with wave.open(tmp) as source:
        raw = source.readframes(source.getnframes())
d.set_align_text(' '.join(toks))
d.start_utt(); d.process_raw(raw, full_utt=True); d.end_utt()
segs = [(s.word, s.start_frame, s.end_frame) for s in d.seg() if s.word not in ('<s>','</s>','<sil>','[NOISE]','[SPEECH]') ]
segs = [s for s in segs]
if len(segs) != len(toks):
    print('MISMATCH', len(segs), len(toks)); print([s[0] for s in segs]); sys.exit(2)
words = {}
for (w, a, b), o in zip(segs, owner):
    st, en = a/100, (b+1)/100
    if o in words: words[o][2] = en
    else: words[o] = [disp[o], st, en]
res = [{'word': v[0], 'start': round(v[1],3), 'end': round(v[2],3)} for k, v in sorted(words.items())]
with open(out, 'w', encoding='utf-8') as destination:
    json.dump(res, destination, indent=1)
print(f'{len(res)} words aligned, last end {res[-1]["end"]}s')
