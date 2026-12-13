// Run with node --import tsx. Original recipe auditions, not shipped assets.
import { mkdir,writeFile } from 'node:fs/promises';
import { renderAfternoonSound } from '../src/audio/afternoonSoundDesign.ts';

const rate=44100,folder='output/afternoon-action-sounds';
await mkdir(folder,{recursive:true});
function wav(samples){
  const out=Buffer.alloc(44+samples.length*2);
  out.write('RIFF',0);out.writeUInt32LE(out.length-8,4);out.write('WAVEfmt ',8);out.writeUInt32LE(16,16);out.writeUInt16LE(1,20);out.writeUInt16LE(1,22);out.writeUInt32LE(rate,24);out.writeUInt32LE(rate*2,28);out.writeUInt16LE(2,32);out.writeUInt16LE(16,34);out.write('data',36);out.writeUInt32LE(samples.length*2,40);
  for(let i=0;i<samples.length;i++)out.writeInt16LE(Math.round(Math.max(-1,Math.min(1,samples[i]))*32767),44+i*2);
  return out;
}
const sequence=new Float32Array(rate*13),records=[];
for(const [kind,at,seconds] of [['bell',.4,1.8],['paper',3,.36],['water',4.5,3],['rope',9,2.5]]){
  const source=renderAfternoonSound(kind,rate),data=new Float32Array(Math.round(rate*seconds));
  for(let i=0;i<data.length;i++){
    const t=i/rate,envelope=kind==='water'||kind==='rope'?Math.min(1,t/.08,(seconds-t)/.08):1;
    data[i]=source[i%source.length]*envelope*.7;
    sequence[Math.round(at*rate)+i]+=data[i];
  }
  await writeFile(`${folder}/${kind}.wav`,wav(data));
  let peak=0;for(const n of data)peak=Math.max(peak,Math.abs(n));
  records.push({kind,at,seconds,peak});
}
await writeFile(`${folder}/actions-sequence.wav`,wav(sequence));
await writeFile(`${folder}/notes.json`,JSON.stringify({records,provenance:'Original deterministic procedural recipes in src/audio/afternoonSoundDesign.ts; repository MIT license. No external recording or paid generation.',processing:'44.1kHz mono PCM16; default effects gain 0.7. Loop auditions include 80ms entry/exit.',order:'bell at 0.4s, paper at 3s, water at 4.5s, rope at 9s',limits:'Isolated sound audition; not a browser mix, not phrase/listening acceptance.'},null,2));
console.log(`Created ${folder}/actions-sequence.wav`);
