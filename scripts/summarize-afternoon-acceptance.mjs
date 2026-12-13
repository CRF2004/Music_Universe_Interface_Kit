// Summarizes the actual-input route recorder; no world state is modified.
import { readFile, writeFile } from 'node:fs/promises';
const input = process.argv[2] ?? 'output/playwright/afternoon-game-ui-report.json';
const report = JSON.parse(await readFile(input, 'utf8'));
const { states, frames, last } = report.observations;
if (!states.length || !frames.length) throw new Error('Route has no recorded observations.');
const rounded = n => Math.round(n * 100) / 100;
const start = last - frames.reduce((sum, dt) => sum + dt, 0);
const percentile = (a, p) => a[Math.min(a.length - 1, Math.floor((a.length - 1) * p))];
const timing = samples => {
  if (!samples.length) return null;
  const sorted = [...samples].sort((a, b) => a - b);
  return { frames: samples.length, medianFps: rounded(1000 / percentile(sorted, .5)), onePercentLowFps: rounded(1000 / percentile(sorted, .99)), over50ms: samples.filter(dt => dt > 50).length, over100ms: samples.filter(dt => dt > 100).length };
};
const scenes = [];
for (let i = 0; i < states.length; i++) {
  const s = states[i], end = states[i + 1]?.at ?? last;
  let scene = scenes.at(-1);
  if (scene?.node !== s.node) {
    scene = { node: s.node, start: s.at, seconds: 0, playingSeconds: 0, frames: [] };
    scenes.push(scene);
  }
  scene.seconds += (end - s.at) / 1000;
  if (s.audio.playing) scene.playingSeconds += (end - s.at) / 1000;
}
let at = start, sceneIndex = 0;
const settled = [];
for (const dt of frames) {
  at += dt;
  while (sceneIndex + 1 < scenes.length && at >= scenes[sceneIndex + 1].start) sceneIndex++;
  scenes[sceneIndex].frames.push(dt);
  if (at >= start + 5000) settled.push(dt);
}
const music = [];
// Candidate source ranges from childhood-story-music-score-v0.1.md. During a
// transition the request already changes while the outgoing source still plays.
const sourceRanges = { M1: [0, 44], M2: [44, 88.2], M3: [88.2, 124.5], M4: [124.5, 137.079] };
for (const s of states) {
  if (!s.music) continue;
  let cue = music.at(-1);
  if (cue?.revision !== s.music.revision) {
    cue = { id: s.music.id, revision: s.music.revision, requestAtSeconds: rounded((s.at - start) / 1000), node: s.node, firstInRangeSourceSeconds: null, lastInRangeSourceSeconds: null, peakGain: 0 };
    music.push(cue);
  }
  const range = sourceRanges[cue.id];
  if (s.audio.playing && range && s.audio.time >= range[0] && s.audio.time < range[1]) {
    if (cue.firstInRangeSourceSeconds === null) cue.firstInRangeSourceSeconds = rounded(s.audio.time);
    cue.lastInRangeSourceSeconds = rounded(s.audio.time);
    cue.peakGain = Math.max(cue.peakGain, s.audio.gain);
  }
}
const telemetry = states.map(s => s.performance).filter(Boolean);
const summary = {
  source: input, browser: report.browser, url: report.url, reading: report.reading,
  checks: report.checks.length, failed: report.checks.filter(c => !c.passed), errors: report.errors,
  storySeconds: report.storySeconds, allFrames: timing(frames), afterFirst5Seconds: timing(settled),
  scenes: scenes.map(s => ({ node: s.node, startSeconds: rounded((s.start - start) / 1000), seconds: rounded(s.seconds), playingSeconds: rounded(s.playingSeconds), performance: timing(s.frames) })),
  music,
  renderer: telemetry.at(-1)?.renderer,
  peakDrawCalls: Math.max(...telemetry.map(p => p.drawCalls)),
  peakTriangles: Math.max(...telemetry.map(p => p.visibleTriangles)),
  peakGpuMiBLowerBound: rounded(Math.max(...telemetry.map(p => p.estimatedGpuBytesLowerBound)) / 1024 ** 2),
  finalTelemetry: telemetry.at(-1),
  limitations: ['One rehearsed route; reading and choices are automated, not a first-time player.', '500 ms narrative/audio sampling; cue edges are approximate.', 'GPU memory is a lower bound; local loading is not the throttled cold-load budget.', 'Technical gain/source evidence does not establish musical-phrase or listening acceptance.'],
};
const output = input.replace(/\.json$/, '-summary.json');
await writeFile(output, JSON.stringify(summary, null, 2));
console.log(JSON.stringify(summary, null, 2));
