import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createHash} from 'node:crypto';
import path from 'node:path';
import ffmpeg from '@ffmpeg-installer/ffmpeg';
const manifest=JSON.parse(await readFile('public/assets/generated/asset-manifest.json','utf8'));
const asset=manifest.assets.find(a=>a.id==='scott-buckley-childhood'&&a.type==='audio');
if(!asset||!/^assets\/generated\/[a-z0-9.-]+$/.test(asset.url))throw new Error('Build the licensed audio first');
const input=path.join('public',asset.url),rate=11025,hop=Math.round(rate*.04);
const {stdout}=await promisify(execFile)(ffmpeg.path,['-v','error','-i',input,'-f','f32le','-ac','1','-ar',String(rate),'pipe:1'],{encoding:'buffer',maxBuffer:16*1024*1024});
const pcm=new Float32Array(stdout.buffer,stdout.byteOffset,stdout.length/4),energy=[];
for(let i=0;i+hop<=pcm.length;i+=hop){let sum=0;for(let j=i;j<i+hop;j++)sum+=pcm[j]*pcm[j];energy.push(sum/hop);}
const smooth=energy.map((_,i)=>(energy[Math.max(0,i-1)]+energy[i]+energy[Math.min(energy.length-1,i+1)])/3),windows=[];
for(let i=10;i<smooth.length-10;i++){
  const time=(i+.5)*hop/rate;
  if(time<44||time>124.5)continue;
  if(smooth.slice(i-7,i+8).some(n=>n<smooth[i]))continue;
  const surrounding=smooth.slice(i-18,i+19).filter(Number.isFinite),mean=surrounding.reduce((a,b)=>a+b,0)/surrounding.length;
  const contrastDb=10*Math.log10(mean/Math.max(1e-12,smooth[i]));
  if(contrastDb<3)continue;
  windows.push({time:+time.toFixed(3),rmsDb:+(10*Math.log10(Math.max(1e-12,smooth[i]))).toFixed(2),contrastDb:+contrastDb.toFixed(2)});
}
const result={version:1,method:'local-rms-release-valleys-v1',assetId:asset.id,assetSha256:createHash('sha256').update(await readFile(input)).digest('hex'),sourceSha256:createHash('sha256').update(await readFile('assets/source/audio/scott-buckley-childhood.mp3')).digest('hex'),sampleRate:rate,hopSeconds:hop/rate,notes:'Local energy-release candidates, not ear-reviewed phrase boundaries. Container hash is provenance only; regenerate when source or build audio settings change.',windows};
await writeFile('src/project/childhoodReleaseWindows.json',JSON.stringify(result,null,2)+'\n');
await mkdir('output/childhood-score/transition-refinement',{recursive:true});
await writeFile('output/childhood-score/transition-refinement/release-analysis.json',JSON.stringify(result,null,2));
console.log(JSON.stringify({count:windows.length,nearFastM2:windows.filter(w=>w.time>53&&w.time<57),nearNormalM2:windows.filter(w=>w.time>71&&w.time<75),nearFastM3:windows.filter(w=>w.time>115&&w.time<120)},null,2));
