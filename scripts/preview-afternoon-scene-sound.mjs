// Local mix auditions. Not a recording of live gameplay or accepted phrase cuts.
import { readFile,writeFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import path from 'node:path';
import ffmpeg from '@ffmpeg-installer/ffmpeg';
const manifest=JSON.parse(await readFile('public/assets/generated/asset-manifest.json','utf8'));
const source=manifest.assets.find(a=>a.id==='scott-buckley-childhood'&&a.type==='audio');
if(!source||!/^assets\/generated\/[a-z0-9.-]+$/.test(source.url))throw new Error('Build licensed Childhood audio first');
const root='output/afternoon-action-sounds',run=promisify(execFile);
const fade="if(lt(t,0.75),pow(t/0.75,2)*(3-2*t/0.75),1)";
const cases=[
  {name:'creek-m1-mix',start:0,length:9,inputs:['water'],filters:[`[1:a]adelay=150|150[fx]`],fx:'[fx]',description:'M1 entry, water starts at 0.15 s; water has default effects gain 0.7.'},
  {name:'kite-m3-mix',start:88.2,length:16,inputs:['rope','paper'],filters:['[1:a]adelay=200|200[rope]','[2:a]adelay=2300|2300[paper]'],fx:'[rope][paper]',description:'M3 entry through stronger source at 96 s; candidate winding and folding sounds at 0.2 / 2.3 s.'},
];
for(const c of cases){
  const args=['-y','-v','error','-i',path.join('public',source.url)];
  for(const input of c.inputs)args.push('-i',`${root}/${input}.wav`);
  // Bundled FFmpeg predates amix's normalize option. Pad all inputs equally,
  // then compensate its fixed averaging; avoid gain jumps as foley ends.
  const effects=c.filters.map(f=>f.replace(/(\[[a-z]+\])$/,`,apad,atrim=duration=${c.length}$1`));
  const filter=[`[0:a]atrim=start=${c.start}:end=${c.start+c.length},asetpts=PTS-STARTPTS,aeval='val(0)*0.8*${fade}|val(1)*0.8*${fade}',aformat=channel_layouts=stereo[m]`,...effects,`[m]${c.fx}amix=inputs=${1+c.inputs.length}:duration=first:dropout_transition=0,volume=${1+c.inputs.length}[out]`].join(';');
  await run(ffmpeg.path,[...args,'-filter_complex',filter,'-map','[out]','-ar','44100','-c:a','pcm_s16le',`${root}/${c.name}.wav`]);
}
await writeFile(`${root}/scene-mix-notes.json`,JSON.stringify({cases,rights:'Childhood — Scott Buckley, CC BY 4.0, https://www.scottbuckley.com.au/library/childhood/ ; action sounds original MIT recipes.',processing:'Built normalized music ×0.8, action audition files ×0.7 already applied, 750 ms music entry. No added limiter/normalization.',limits:'Candidate mix audition, omits ambient wind and footsteps. Foley times illustrate preparation/folding and are not a live input recording. Phrase cuts remain unaccepted.'},null,2));
console.log('Created creek-m1-mix.wav and kite-m3-mix.wav');
