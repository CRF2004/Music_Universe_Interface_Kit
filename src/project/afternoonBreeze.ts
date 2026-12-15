import analysis from './childhoodAnalysis.json';

const clamp=(n:number)=>Math.min(1,Math.max(0,n));
// Half-second RMS samples from Childhood. No frame-integrated beat counter.
const power=analysis.rmsDb.map(db=>clamp((db+26)/12));
export function breeze(seconds:number,playing:boolean){
  if(!playing || !Number.isFinite(seconds)) return .5;
  const x=Math.max(0,Math.min(power.length-1,seconds*2));
  const i=Math.floor(x), f=x-i;
  return power[i]+(power[Math.ceil(x)]-power[i])*f*f*(3-2*f);
}
export function kiteDraft(time:number,wind:number,line:number,run:number){
  const span=clamp(line);
  const sway=Math.sin(time*1.28)*(.7+wind)+Math.sin(time*.55)*.74;
  return {x:2.35+sway, y:3.7+span*(3.6+wind*2.3)+clamp(run)*.95,
    z:-2.2-span*2.4, roll:-sway*.19, pitch:.14+wind*.19};
}
export function companionBeat(wait:number, gap:number, reversing:boolean){
  if(gap>4.2)return 'catch';
  if(reversing)return 'point';
  if(wait<.4)return 'follow';
  if(wait<1.35)return 'pass';
  const beat=(wait-1.35)%12;
  return beat<2?'look':beat<5?'stoop':beat<8?'look':'point';
}
