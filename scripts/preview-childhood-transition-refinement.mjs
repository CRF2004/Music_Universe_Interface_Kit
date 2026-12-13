// node --import tsx scripts/preview-childhood-transition-refinement.mjs
// Shared runtime planner/envelopes, no resampling of licensed release assets.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import path from 'node:path';
import ffmpeg from '@ffmpeg-installer/ffmpeg';
import {planStoryMusicTransition,sourceReleaseGain,storyMusicEnvelope,continuedMusicEnvelope} from '../src/music/runtime/afternoonMusicTransition.ts';
const manifest=JSON.parse(await readFile('public/assets/generated/asset-manifest.json','utf8'));
const asset=manifest.assets.find(a=>a.id==='scott-buckley-childhood'&&a.type==='audio');
if(!asset||!/^assets\/generated\/[a-z0-9.-]+$/.test(asset.url))throw new Error('Build licensed audio first');
const rate=44100,folder='output/childhood-score/transition-refinement';await mkdir(folder,{recursive:true});
const {stdout}=await promisify(execFile)(ffmpeg.path,['-v','error','-i',path.join('public',asset.url),'-f','f32le','-ac','2','-ar',String(rate),'pipe:1'],{encoding:'buffer',maxBuffer:128*1024*1024});
const source=new Float32Array(stdout.buffer,stdout.byteOffset,stdout.length/4);
const ranges={M2:[44,88.2],M3:[88.2,124.5],M4:[124.5,137.079]};
const smooth=n=>{const x=Math.min(1,Math.max(0,n));return x*x*(3-2*x);};
function clip(start,end,gain){const data=new Float32Array(Math.round((end-start)*rate)*2);for(let i=0;i<data.length;i+=2){const time=start+i/(rate*2),j=Math.floor(time*rate)*2,g=gain(time)*.8;data[i]=source[j]*g;data[i+1]=source[j+1]*g;}return data;}
function concat(parts){const result=new Float32Array(parts.reduce((sum,p)=>sum+p.length,0));let offset=0;for(const p of parts){result.set(p,offset);offset+=p.length;}return result;}
async function wav(name,data){
  const out=Buffer.alloc(44+data.length*2);out.write('RIFF',0);out.writeUInt32LE(out.length-8,4);out.write('WAVEfmt ',8);out.writeUInt32LE(16,16);out.writeUInt16LE(1,20);out.writeUInt16LE(2,22);out.writeUInt32LE(rate,24);out.writeUInt32LE(rate*4,28);out.writeUInt16LE(4,32);out.writeUInt16LE(16,34);out.write('data',36);out.writeUInt32LE(data.length*2,40);
  let peak=0;for(let i=0;i<data.length;i++){peak=Math.max(peak,Math.abs(data[i]));if(!Number.isFinite(data[i])||Math.abs(data[i])>1)throw new Error('Non-finite or clipping audition');out.writeInt16LE(Math.round(data[i]*32767),44+i*2);}
  await writeFile(`${folder}/${name}.wav`,out);return {seconds:data.length/(rate*2),peak};
}
const records=[];
for(const [name,from,to,time] of [['fast-m2-m3','M2','M3',53.38],['normal-m2-m3','M2','M3',71.96],['fast-m3-m4','M3','M4',116.45],['continuous-m3-m4','M3','M4',122.2]]){
  const plan=planStoryMusicTransition(from,to,time),old=ranges[from],incoming=ranges[to],initial=storyMusicEnvelope(time,...old);
  const entry=clip(incoming[0],Math.min(incoming[1],incoming[0]+6),t=>storyMusicEnvelope(t,...incoming));
  const before=concat([clip(time-3,time+.38,t=>t<time?storyMusicEnvelope(t,...old):initial*Math.max(0,1-(t-time)/.38)**2),entry]);
  let after;
  if(plan.mode==='continue'){
    const span={mode:'continue',requestedAt:time,initialGain:initial,start:old[0],end:incoming[1]};
    after=clip(time-3,130,t=>t<time?storyMusicEnvelope(t,...old):continuedMusicEnvelope(t,span));
  }else after=concat([clip(time-3,plan.end,t=>t<time?storyMusicEnvelope(t,...old):sourceReleaseGain(t,plan,initial)),entry]);
  const oldInfo=await wav(`${name}-before`,before),newInfo=await wav(`${name}-after`,after);
  await wav(`${name}-ab`,concat([before,new Float32Array(rate*2),after]));
  records.push({name,from,to,requestedSourceTime:time,plan,before:oldInfo,after:newInfo});
}
await writeFile(`${folder}/comparison-notes.json`,JSON.stringify({records,order:'Each -ab file: old transition, 1 second silence, new transition. Separate -before / -after files included.',rights:'Childhood — Scott Buckley. CC BY 4.0. https://www.scottbuckley.com.au/library/childhood/',processing:'Same built source and runtime planner/gain functions, PCM16 stereo 44.1 kHz, playback gain 0.8. No loudness normalization or effects.',limits:'Signal-release candidates, not accepted musical phrase boundaries. Source times taken from measured normal/fast scenarios, not a browser output recording.'},null,2));
console.log(JSON.stringify(records,null,2));
