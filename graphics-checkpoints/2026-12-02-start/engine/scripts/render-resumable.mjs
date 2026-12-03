import {bundle} from '@remotion/bundler';
import {renderMedia, selectComposition, openBrowser} from '@remotion/renderer';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {renderOptions} from './render-options.mjs';
import {validateAssets} from './assets.mjs';
import {finalizeAudio} from './finalize-audio.mjs';

const require = createRequire(import.meta.url);
const [id, output, chunkSecondsArg = '6'] = process.argv.slice(2);
if (!id || !output) {
  throw new Error('Usage: node scripts/render-resumable.mjs <CompId> <output.mp4> [chunkSeconds=6]');
}
const chunkSeconds = Math.max(1, Number(chunkSecondsArg));
validateAssets(process.cwd(), id);
const customSpec = process.env.STICK3D_SPEC;
const preflight = customSpec
  ? require('./preflight-director.cjs').runFile(id, customSpec, `${output}.preflight.json`)
  : require('./preflight-director.cjs').run(id, `${output}.preflight.json`);
if (preflight?.media?.audio) validateAssets(process.cwd(), id, [preflight.media.audio]);

const options = renderOptions(process.cwd());
const concurrency = Number(process.env.STICK3D_CONCURRENCY ?? 2);
const scale = Number(process.env.STICK3D_SCALE ?? 1);
const cacheDir = path.resolve(`${output}.chunks`);
fs.mkdirSync(cacheDir, {recursive: true});
fs.mkdirSync(path.dirname(output), {recursive: true});

const started = performance.now();
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts'), publicDir: path.resolve('public')});
const browser = await openBrowser('chrome', options);
const chunkFiles = [];

try {
  const composition = await selectComposition({serveUrl, id, ...options, puppeteerInstance: browser});
  if (preflight && (preflight.fps !== composition.fps || preflight.frames !== composition.durationInFrames)) {
    throw new Error('Composition fps/duration differs from validated specification');
  }
  const chunkFrames = Math.max(1, Math.round(chunkSeconds * composition.fps));
  for (let start = 0; start < composition.durationInFrames; start += chunkFrames) {
    const end = Math.min(composition.durationInFrames - 1, start + chunkFrames - 1);
    const chunkPath = path.join(cacheDir, `chunk-${String(start).padStart(5, '0')}-${String(end).padStart(5, '0')}.mp4`);
    const doneMarker = `${chunkPath}.done.json`;
    chunkFiles.push(chunkPath);
    if (fs.existsSync(chunkPath) && fs.existsSync(doneMarker)) {
      console.log(JSON.stringify({resumedChunk: path.basename(chunkPath), start, end}));
      continue;
    }
    await renderMedia({
      serveUrl, composition, codec: 'h264', outputLocation: chunkPath, crf: 18, pixelFormat: 'yuv420p',
      imageFormat: 'png', concurrency, frameRange: [start, end], scale, muted: true, ...options, puppeteerInstance: browser,
    });
    fs.writeFileSync(doneMarker, JSON.stringify({id, start, end, scale, fps: composition.fps}));
    console.log(JSON.stringify({renderedChunk: path.basename(chunkPath), start, end, elapsedSeconds: Math.round((performance.now() - started) / 1000)}));
  }

  const concatList = path.join(cacheDir, 'concat.txt');
  fs.writeFileSync(concatList, chunkFiles.map(f => `file '${f.replace(/\\/g, '/').replace(/'/g, "'\\''")}'`).join('\n'));
  execFileSync('ffmpeg', ['-v', 'error', '-f', 'concat', '-safe', '0', '-i', concatList, '-c', 'copy', '-movflags', '+faststart', '-y', path.resolve(output)], {stdio: 'pipe'});

  const audio = preflight?.media?.audio
    ? finalizeAudio(output, path.resolve('public', preflight.media.audio), 0, composition.durationInFrames / composition.fps, 1 / composition.fps)
    : undefined;

  const report = {
    id, output, width: Math.round(composition.width * scale), height: Math.round(composition.height * scale),
    scale, fps: composition.fps, frames: composition.durationInFrames, chunks: chunkFiles.length,
    resumableCacheDir: cacheDir, options, audio, elapsedSeconds: (performance.now() - started) / 1000,
  };
  fs.writeFileSync(`${output}.json`, JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report));
} finally {
  await browser.close(true, 'info', false);
}
