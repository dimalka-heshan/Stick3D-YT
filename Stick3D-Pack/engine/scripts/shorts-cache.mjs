import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export const digest = data => createHash('sha256').update(data).digest('hex');
export const fileDigest = file => digest(fs.readFileSync(file));

function stable(value) {
  if (Array.isArray(value)) return value.map(stable);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.keys(value).sort().map(key => [key, stable(value[key])]));
  }
  return value;
}

export const fingerprint = value => digest(JSON.stringify(stable(value)));

/** Preserve global frame time. Mix edits reuse picture chunks. Active transition overlaps depend on both shots. */
export function pictureChunks(spec, signature, sceneAssets, captionAt) {
  const shots = spec.scenes.flatMap(scene => scene.shots.map(shot => ({scene, shot})));
  return shots.map(({scene, shot}, index) => {
    const start = Math.ceil(shot.start * spec.fps - 1e-8);
    const end = index + 1 < shots.length
      ? Math.ceil(shots[index + 1].shot.start * spec.fps - 1e-8) - 1
      : Math.round(spec.duration * spec.fps) - 1;
    const previous = shot.transition.duration > 0 ? shots[index - 1] : undefined;
    const world = entry => {
      const {shots: ignored, ...description} = entry.scene;
      return {description, shot: entry.shot, assets: sceneAssets[entry.scene.id] ?? []};
    };
    const captions = spec.captions ? Array.from({length: end - start + 1}, (_, i) =>
      captionAt(spec.media?.words ?? [], start + i, spec.fps)) : [];
    // Earlier travel and attachment history affect subsequent scenes. Invalidate conservatively.
    const globals = {fps:spec.fps, duration:spec.duration, quality:spec.quality, actors:spec.actors, objects:spec.objects,
      concepts:spec.scenes.flatMap(s => s.concepts), captionFraming:spec.captions};
    const key = fingerprint({signature, start, end, globals, world:world({scene,shot}), previous:previous && world(previous), captions});
    return {scene:scene.id, shot:shot.id, start, end, key};
  });
}

export function readCache(file, marker, chunk, profile) {
  try {
    const info = JSON.parse(fs.readFileSync(marker, 'utf8'));
    return info.key === chunk.key && info.fps === profile.fps && info.width === profile.width &&
      info.height === profile.height && info.frames === chunk.end - chunk.start + 1 && info.sha256 === fileDigest(file);
  } catch (err) {
    if (err.code === 'ENOENT' || err instanceof SyntaxError) return false;
    throw err;
  }
}

export function safePublicFile(root, relative) {
  if (typeof relative !== 'string' || /[\\:\x00-\x1f]/.test(relative)) throw new Error('Invalid public asset path');
  const base = fs.realpathSync(root);
  const file = path.resolve(base, relative);
  const inside = candidate => {
    const suffix = path.relative(base, candidate);
    return suffix !== '' && suffix !== '..' && !suffix.startsWith('..' + path.sep) && !path.isAbsolute(suffix);
  };
  if (!inside(file)) throw new Error(`Asset path escapes public: ${relative}`);
  if (!fs.existsSync(file)) throw new Error(`Missing public asset: ${relative}`);
  const actual = fs.realpathSync(file);
  if (!inside(actual) || !fs.statSync(actual).isFile()) throw new Error(`Invalid public asset: ${relative}`);
  return actual;
}
