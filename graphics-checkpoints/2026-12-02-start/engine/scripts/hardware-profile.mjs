import os from 'node:os';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';

function detectGpuWindows() {
  if (process.platform !== 'win32') return [];
  try {
    const raw = execFileSync('powershell', [
      '-NoProfile', '-Command',
      'Get-CimInstance Win32_VideoController | Select-Object Name,AdapterRAM,DriverVersion | ConvertTo-Json -Compress',
    ], {encoding: 'utf8', timeout: 5000}).trim();
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [parsed];
  } catch {
    return [];
  }
}

export function detectHardwareProfile() {
  const cpus = os.cpus()?.length ?? 2;
  const totalMemoryGB = Math.round((os.totalmem() / (1024 ** 3)) * 10) / 10;
  const freeMemoryGB = Math.round((os.freemem() / (1024 ** 3)) * 10) / 10;
  const gpus = detectGpuWindows();
  const hasHardwareGpu = gpus.some(g => g?.Name && !/microsoft basic|llvmpipe|swiftshader/i.test(String(g.Name)));
  const maxVramMB = gpus.reduce((max, g) => Math.max(max, Number(g?.AdapterRAM ?? 0) / (1024 * 1024)), 0);

  let recommendedQuality = 'cinematic';
  let recommendedTextureRes = 2048;
  if (!hasHardwareGpu && totalMemoryGB < 8) {
    recommendedQuality = 'medium';
    recommendedTextureRes = 1024;
  } else if (hasHardwareGpu && maxVramMB >= 4096 && totalMemoryGB >= 16) {
    recommendedQuality = 'ultra';
    recommendedTextureRes = 4096;
  } else if (hasHardwareGpu || totalMemoryGB >= 12) {
    recommendedQuality = 'cinematic';
    recommendedTextureRes = 2048;
  }

  const concurrency = Math.max(1, Math.min(4, Math.floor(cpus / 4) || 2));
  const recommendedGl = process.platform === 'win32' && hasHardwareGpu ? 'angle' : 'swangle';
  const externalRenderers = {
    blender: ['blender'].some(cmd => {
      try { execFileSync('where', [cmd], {stdio: 'ignore'}); return true; } catch { return false; }
    }),
    godot: ['godot', 'godot4'].some(cmd => {
      try { execFileSync('where', [cmd], {stdio: 'ignore'}); return true; } catch { return false; }
    }),
  };

  return {
    platform: process.platform,
    arch: process.arch,
    cpus,
    totalMemoryGB,
    freeMemoryGB,
    gpus,
    hasHardwareGpu,
    maxVramMB: Math.round(maxVramMB),
    recommendedGl,
    recommendedConcurrency: concurrency,
    recommendedQuality,
    recommendedTextureRes,
    externalRenderers,
  };
}

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}` || process.argv[1]?.endsWith('hardware-profile.mjs')) {
  const profile = detectHardwareProfile();
  if (process.argv.includes('--write')) {
    fs.writeFileSync('../docs/evidence/hardware-profile.json', JSON.stringify(profile, null, 2));
  }
  console.log(JSON.stringify(profile, null, 2));
}
