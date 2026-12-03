"""Download official local voice weights or synthesize a batch without network access."""
import argparse
import hashlib
import http.client
import importlib.util
import json
import os
import shutil
import subprocess
import sys
import time
import urllib.request
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CACHE = ROOT / '.audio-cache'
KOKORO = 'https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/'
CHATTERBOX = 'https://huggingface.co/ResembleAI/chatterbox/resolve/5bb1f6ee58e50c3b8d408bc82a6d3740c2db6e18/'
MODELS = {
    'kokoro': (KOKORO, ('kokoro-v1.0.int8.onnx', 'voices-v1.0.bin'), 'kokoro-onnx==0.6.1'),
    'chatterbox': (CHATTERBOX, ('ve.safetensors', 't3_cfg.safetensors',
                   's3gen.safetensors', 'tokenizer.json', 'conds.pt'), 'chatterbox-tts==0.1.7'),
}
WEIGHTS = {
    'kokoro-v1.0.int8.onnx': (92361271, '6e742170d309016e5891a994e1ce1559c702a2ccd0075e67ef7157974f6406cb'),
    'voices-v1.0.bin': (28214398, 'bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d'),
    've.safetensors': (5695784, 'f0921cab452fa278bc25cd23ffd59d36f816d7dc5181dd1bef9751a7fb61f63c'),
    't3_cfg.safetensors': (2129653744, '914cb1696f47527fe8852ca8f1fe1fa63cb34f76f9c715e84e067b744dd0da81'),
    's3gen.safetensors': (1056484620, '2b78103c654207393955e4900aac14a12de8ef25f4b09424f1ef91941f161d4e'),
    'tokenizer.json': (25470, 'd71e3a44eabb1784df9a68e9f95b251ecbf1a7af6a9f50835856b2ca9d8c14a5'),
    'conds.pt': (107374, '6552d70568833628ba019c6b03459e77fe71ca197d5c560cef9411bee9d87f4e'),
}
VOICES = ('am_michael', 'am_adam', 'am_fenrir', 'af_heart', 'af_bella', 'af_nicole',
          'bm_george', 'bf_emma')
EMOTIONS = {
    'neutral': (1, .45, .50), 'curious': (.98, .58, .48),
    'suspense': (.94, .55, .37), 'excited': (1.05, .68, .55),
    'dramatic': (.95, .65, .40), 'calm': (.96, .36, .53),
}


def executable(engine):
    return CACHE / engine / ('Scripts/python.exe' if os.name == 'nt' else 'bin/python')


def run(*args):
    subprocess.run([str(arg) for arg in args], check=True)


def sha(path):
    with path.open('rb') as stream:
        return hashlib.file_digest(stream, 'sha256').hexdigest()


def download(url, path, size, checksum):
    if path.is_file() and path.stat().st_size == size and sha(path) == checksum:
        return
    part = path.with_suffix(path.suffix + '.download')
    for attempt in range(4):
        try:
            offset = part.stat().st_size if part.is_file() else 0
            if offset < size:
                request = urllib.request.Request(url, headers={'Range': f'bytes={offset}-'} if offset else {})
                with urllib.request.urlopen(request, timeout=45) as response:
                    if response.status == 206:
                        if response.headers.get('Content-Range') != f'bytes {offset}-{size - 1}/{size}':
                            raise ValueError(f'Unexpected download range for {path.name}')
                        mode = 'ab'
                    else:
                        mode = 'wb'
                    with part.open(mode) as stream:
                        shutil.copyfileobj(response, stream, length=1024 * 1024)
            if part.stat().st_size != size:
                raise OSError(f'Incomplete download for {path.name}')
            if sha(part) != checksum:
                part.unlink()
                raise OSError(f'Checksum mismatch for {path.name}')
            part.replace(path)
            return
        except (OSError, ValueError, http.client.HTTPException) as error:
            if attempt == 3:
                raise ValueError(f'Could not install {path.name}: {error}') from error
            time.sleep(attempt + 1)


def install(engine, backend):
    if not importlib.util.find_spec('uv'):
        run(sys.executable, '-m', 'pip', 'install', 'uv')
    uv = (sys.executable, '-m', 'uv')
    base, files, requirement = MODELS[engine]
    python = executable(engine)
    if not python.exists():
        run(*uv, 'venv', '--python', '3.11', CACHE / engine)
    # Each package has a conflicting NumPy requirement. uv shares cached wheels across environments.
    options = ['--torch-backend', backend] if engine == 'chatterbox' else []
    # Perth uses pkg_resources to locate the bundled watermark network.
    extra = ('resemble-perth==1.0.1', 'setuptools==80.9.0') if engine == 'chatterbox' else ()
    run(*uv, 'pip', 'install', '--python', python, *options, requirement, *extra)
    folder = CACHE / 'models' / engine
    folder.mkdir(parents=True, exist_ok=True)
    for filename in files:
        download(base + filename, folder / filename, *WEIGHTS[filename])
    import platform
    info = {'engine': engine, 'package': requirement, 'revision': base,
            'files': {file: WEIGHTS[file][1] for file in files},
            'platform': platform.machine(), 'backend': backend if options else 'onnx-cpu'}
    (folder / 'installed.json').write_text(json.dumps(info, sort_keys=True, indent=2), encoding='utf-8')


def wav(path, samples, rate):
    import numpy as np
    samples = np.asarray(samples)
    peak = float(np.max(np.abs(samples), initial=0))
    if not np.isfinite(peak) or peak <= 0:
        raise ValueError('The selected model produced silent or invalid audio')
    samples = samples * min(1, .98 / peak)
    with wave.open(str(path), 'wb') as writer:
        writer.setparams((1, 2, rate, 0, 'NONE', 'not compressed'))
        writer.writeframes(np.rint(samples * 32767).astype('<i2').tobytes())


def speak(engine, batch):
    import numpy as np
    model_dir = CACHE / 'models' / engine
    for name in ('HF_HUB_OFFLINE', 'TRANSFORMERS_OFFLINE', 'HF_HUB_DISABLE_TELEMETRY'):
        os.environ[name] = '1'
    if os.environ.get('STICK3D_AUDIO_OFFLINE') == '1':
        def no_network(event, args):
            if event in ('socket.connect', 'socket.getaddrinfo'):
                raise OSError('Network disabled for this local voice synthesis')
        sys.addaudithook(no_network)
    if engine == 'kokoro':
        import onnxruntime as ort
        from kokoro_onnx import Kokoro
        opts = ort.SessionOptions()
        opts.intra_op_num_threads = min(os.cpu_count() or 2, 4)
        opts.inter_op_num_threads = 1
        session = ort.InferenceSession(str(model_dir / 'kokoro-v1.0.int8.onnx'), opts, providers=['CPUExecutionProvider'])
        model = Kokoro.from_session(session, str(model_dir / 'voices-v1.0.bin'))
        for row in batch:
            speed, _, _ = EMOTIONS[row['emotion']]
            voice = row['voice']
            samples, rate = model.create(row['text'], voice=voice, speed=row['speed'] * speed,
                                         lang='en-gb' if voice.startswith('b') else 'en-us')
            wav(row['path'], samples, rate)
    else:
        import torch
        from chatterbox.tts import ChatterboxTTS
        from perth import PerthImplicitWatermarker
        if PerthImplicitWatermarker is None:
            raise RuntimeError('Chatterbox watermark runtime is incomplete. Rerun local Chatterbox setup.')
        device = 'cuda' if torch.cuda.is_available() else 'cpu'
        torch.set_num_threads(min(os.cpu_count() or 2, 6))
        model = ChatterboxTTS.from_local(model_dir, device)
        ref = None
        with torch.inference_mode():
            for row in batch:
                _, exaggeration, cfg = EMOTIONS[row['emotion']]
                torch.manual_seed(row['seed'])
                if row.get('reference') and ref != row['reference']:
                    ref = row['reference']
                    model.prepare_conditionals(ref, exaggeration=exaggeration)
                samples = model.generate(row['text'], exaggeration=exaggeration, cfg_weight=cfg,
                                         temperature=.60).detach().cpu().numpy().ravel()
                wav(row['path'], np.asarray(samples), model.sr)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest='command', required=True)
    setup = sub.add_parser('setup')
    setup.add_argument('engine', choices=(*MODELS, 'all'), default='all', nargs='?')
    setup.add_argument('--torch-backend', default='auto', help='uv torch backend (auto, cpu, cu124, …)')
    work = sub.add_parser('worker')
    work.add_argument('engine', choices=MODELS)
    work.add_argument('batch', type=Path)
    args = parser.parse_args()
    if args.command == 'setup':
        for engine in MODELS if args.engine == 'all' else (args.engine,):
            install(engine, args.torch_backend)
    else:
        speak(args.engine, json.loads(args.batch.read_text(encoding='utf8')))


if __name__ == '__main__':
    main()
