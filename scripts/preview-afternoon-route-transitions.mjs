// Local audition reconstructions from measured source positions. These are not
// recordings of the browser mix and do not replace phrase/listening acceptance.
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import ffmpeg from '@ffmpeg-installer/ffmpeg';
import path from 'node:path';

const reportPath = process.argv[2] ?? 'output/playwright/afternoon-map-return-normal-route.json';
const report = JSON.parse(await readFile(reportPath, 'utf8'));
if(report.transitions?.some(t=>t.event==='continue'||t.plan?.reason==='energy-valley'))throw new Error('This route uses source-clock release/continuation. Use preview-childhood-transition-refinement.mjs; the legacy 380 ms reconstruction does not apply.');
const manifest = JSON.parse(await readFile('public/assets/generated/asset-manifest.json', 'utf8'));
const asset = manifest.assets.find(a => a.id === 'scott-buckley-childhood' && a.type === 'audio');
if (!asset || !/^assets\/generated\/[a-z0-9.-]+$/.test(asset.url)) throw new Error('Build the licensed Childhood audio first.');
const ranges = { M1: [0, 44], M2: [44, 88.2], M3: [88.2, 124.5], M4: [124.5, 137.079] };
const states = report.observations.states;
const folder = process.argv[3] ?? 'output/childhood-score/route-transitions';
await mkdir(folder, { recursive: true });
const records = [];
for (const [oldId, newId] of [['M1', 'M2'], ['M2', 'M3'], ['M3', 'M4']]) {
  const oldRange = ranges[oldId], nextRange = ranges[newId];
  const firstRequest = states.find(s => s.music?.id === newId);
  if (!firstRequest) throw new Error(`No request for ${newId}`);
  const newSource = states.find(s => s.at >= firstRequest.at && s.music?.id === newId && s.audio.playing && s.audio.time >= nextRange[0] && s.audio.time < nextRange[1]);
  if (!newSource) throw new Error(`No active source for ${newId}`);
  const lastOldPlaying = [...states].reverse().find(s => s.at < firstRequest.at && s.music?.id === oldId && s.audio.playing);
  if (!lastOldPlaying) throw new Error(`No outgoing playback observation for ${oldId}`);
  const outgoingStillVisible = firstRequest.audio.playing && firstRequest.audio.time >= oldRange[0] && firstRequest.audio.time < oldRange[1];
  // The first 500 ms sample may already contain the new source. Estimate the
  // outgoing edge from its last sample instead of pretending it ended naturally.
  const projectedExit = lastOldPlaying.audio.time + (firstRequest.at - lastOldPlaying.at) / 1000;
  const earlyExit = outgoingStillVisible || projectedExit < oldRange[1] - .1;
  const exit = earlyExit ? Math.min(oldRange[1], (outgoingStillVisible ? firstRequest.audio.time : projectedExit) + .38) : oldRange[1];
  const oldStart = Math.max(oldRange[0], exit - 4), oldDuration = exit - oldStart;
  // Sampling cannot resolve exact decoder/transition edges; retain that limit.
  const gap = earlyExit ? 0 : Math.max(0, (newSource.at - lastOldPlaying.at) / 1000 - (oldRange[1] - lastOldPlaying.audio.time));
  const smooth = x => `pow(min(1,max(0,${x})),2)*(3-2*min(1,max(0,${x})))`;
  const natural = smooth(`(${oldRange[1]}-${oldStart}-t)/1.6`);
  const fade = earlyExit ? `min(1,pow(max(0,(${oldDuration}-t)/0.38),2))` : '1';
  const incoming = smooth('t/0.75');
  const filter = [
    `[0:a]atrim=start=${oldStart}:end=${exit},asetpts=PTS-STARTPTS,aeval='val(0)*${natural}*${fade}|val(1)*${natural}*${fade}',aformat=channel_layouts=stereo[a]`,
    ...(gap > 0 ? [`anullsrc=r=44100:cl=stereo,atrim=duration=${gap}[gap]`] : []),
    `[0:a]atrim=start=${nextRange[0]}:end=${Math.min(nextRange[1], nextRange[0] + 5)},asetpts=PTS-STARTPTS,aeval='val(0)*${incoming}|val(1)*${incoming}',aformat=channel_layouts=stereo[b]`,
    `[a]${gap > 0 ? '[gap]' : ''}[b]concat=n=${gap > 0 ? 3 : 2}:v=0:a=1[out]`,
  ].join(';');
  const output = path.join(folder, `${oldId.toLowerCase()}-${newId.toLowerCase()}.wav`);
  await promisify(execFile)(ffmpeg.path, ['-y', '-v', 'error', '-i', path.join('public', asset.url), '-filter_complex', filter, '-map', '[out]', '-ar', '44100', '-c:a', 'pcm_s16le', output]);
  records.push({ output, from: oldId, to: newId, sourceExitApprox: exit, incomingSource: nextRange[0], quietGapApprox: gap, earlyExit, requestNode: firstRequest.node });
}
await writeFile(path.join(folder, 'audition-notes.json'), JSON.stringify({
  source: reportPath, records,
  attribution: 'Childhood — Scott Buckley. CC BY 4.0. https://www.scottbuckley.com.au/library/childhood/',
  processing: 'Built normalized source, approximate measured exits, 380 ms fade-out / 750 ms fade-in / 1.6 s natural tail. Local listening excerpts only.',
  limitations: '500 ms sampled reconstruction, not a browser recording; omits environment, footsteps, effects and playback-volume setting. Phrase and mix acceptance remain open.',
}, null, 2));
console.log(JSON.stringify(records, null, 2));
