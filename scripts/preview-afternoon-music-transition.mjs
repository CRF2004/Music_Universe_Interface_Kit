// Local listening aid; does not add or replace a shipped asset.
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ffmpeg from '@ffmpeg-installer/ffmpeg';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(await readFile(path.join(root, 'public/assets/generated/asset-manifest.json'), 'utf8'));
const source = manifest.assets.find(asset => asset.id === 'scott-buckley-childhood' && asset.type === 'audio');
if (!source || !/^assets\/generated\/[a-z0-9.-]+$/.test(source.url)) throw new Error('Build the licensed Childhood asset first.');
const output = path.join(root, 'output/childhood-score'); await mkdir(output, { recursive: true });
const fadeOut = 'if(lt(t,3.62),1,pow(max(0,(4-t)/0.38),2))';
const fadeIn = 'if(lt(t,0.75),pow(t/0.75,2)*(3-2*t/0.75),1)';
const filter = `[0:a]atrim=start=36:end=40,asetpts=PTS-STARTPTS,aeval='val(0)*${fadeOut}|val(1)*${fadeOut}',aformat=channel_layouts=stereo[a];[0:a]atrim=start=44:end=51,asetpts=PTS-STARTPTS,aeval='val(0)*${fadeIn}|val(1)*${fadeIn}',aformat=channel_layouts=stereo[b];[a][b]concat=n=2:v=0:a=1[out]`;
await promisify(execFile)(ffmpeg.path, ['-y', '-v', 'error', '-i', path.join(root, 'public', source.url), '-filter_complex', filter, '-map', '[out]', '-ar', '44100', '-c:a', 'pcm_s16le', path.join(output, 'creek-transition-preview.wav')]);
await writeFile(path.join(output, 'creek-transition-preview.txt'), "Childhood — Scott Buckley. CC BY 4.0. https://www.scottbuckley.com.au/library/childhood/\nLocal candidate listening aid: normalized source 36–40 s → 44–51 s; 380 ms quadratic fade-out / 750 ms smooth-step fade-in. Not musical-phrase acceptance.\n");
console.log('Created output/childhood-score/creek-transition-preview.wav');
