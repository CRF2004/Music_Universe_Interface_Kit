import releaseData from '../../project/childhoodReleaseWindows.json';
import { afternoonPlaybackScenes } from '../../project/childhoodScore';
import type { StoryMusicId } from '../../project/afternoonStory';

const smooth=(n:number)=>{const x=Math.max(0,Math.min(1,n));return x*x*(3-2*x);};
export function storyMusicEnvelope(time: number, start: number, end: number): number {
  if (![time, start, end].every(Number.isFinite) || end <= start) return 0;
  return Math.min(smooth((time - start) / .75), smooth((end - time) / 1.6));
}

export interface SourceRelease { mode:'release';fadeStart:number;end:number;reason:'energy-valley'|'smooth-fallback' }
export interface ContinuedMusic {mode:'continue';requestedAt:number;initialGain:number;start:number;end:number}
export function planStoryMusicTransition(from:StoryMusicId,to:StoryMusicId,time:number):SourceRelease|{mode:'continue'}{
  if(!Number.isFinite(time))throw new Error('Invalid source time for music transition');
  const outgoing=afternoonPlaybackScenes.find(s=>s.id===from);
  if(!outgoing)throw new Error('Unknown outgoing story segment');
  if((from==='M3'&&to==='M4'&&time>=120.5&&time<127.5)||(from==='M0'&&to==='M1'&&time>=19&&time<22))return {mode:'continue'};
  const duration=(from==='M0'||from==='M1')?.38:1.25,limit=Math.min(outgoing.end,time+3);
  const candidates=(from==='M0'||from==='M1')?[]:releaseData.windows.filter(w=>w.time>=time+.95&&w.time<=limit);
  const candidate=candidates.find(w=>w.contrastDb>=5)??candidates[0];
  const end=candidate?.time??Math.min(outgoing.end,time+duration);
  return {mode:'release',fadeStart:Math.max(time,end-(candidate ? .95 : duration)),end,reason:candidate?'energy-valley':'smooth-fallback'};
}
export function sourceReleaseGain(time:number,plan:SourceRelease,initial:number){
  return initial*(1-smooth((time-plan.fadeStart)/Math.max(.001,plan.end-plan.fadeStart)));
}
export function continuedMusicEnvelope(time:number,span:ContinuedMusic){
  const target=storyMusicEnvelope(time,span.start,span.end);
  if(time<span.requestedAt)return target;
  const blend=smooth((time-span.requestedAt)/.9);
  return span.initialGain*(1-blend)+target*blend;
}
interface SourceClock {time:number;playing:boolean;seekRevision:number;failed?:boolean;pausedByUser?:boolean;baseGain?:number}
export function releaseStorySource(signal:AbortSignal,plan:SourceRelease,initial:number,read:()=>SourceClock,setGain:(gain:number)=>void):Promise<'complete'|'seek'|'aborted'|'stalled'>{
  return new Promise(resolve=>{
    if(signal.aborted){resolve('aborted');return;}
    const first=read(),seekRevision=first.seekRevision;let lastTime=first.time,lastMoving=performance.now();
    const finish=(result:'complete'|'seek'|'aborted'|'stalled')=>{clearInterval(timer);signal.removeEventListener('abort',cancel);resolve(result);};
    const cancel=()=>finish('aborted');
    const timer=setInterval(()=>{
      const clock=read(),now=performance.now();
      if(clock.failed){finish('stalled');return;}
      if(clock.seekRevision!==seekRevision){finish('seek');return;}
      if(clock.pausedByUser){lastMoving=now;return;}
      if(clock.time>=plan.end){setGain(0);finish('complete');return;}
      if(!clock.playing){lastMoving=now;return;}
      if(clock.time!==lastTime){lastTime=clock.time;lastMoving=now;}
      else if(now-lastMoving>4000){finish('stalled');return;}
      setGain(sourceReleaseGain(clock.time,plan,clock.baseGain??initial));
    },20);
    signal.addEventListener('abort',cancel,{once:true});
  });
}

interface StoryTransitionTrace {event:'release'|'start'|'continue';revision:number;from:StoryMusicId|null;to:StoryMusicId;time:number;plan?:SourceRelease}
declare global {interface Window {__AFTERNOON_MUSIC_TRANSITIONS_E2E__?:StoryTransitionTrace[]}}
export function recordStoryMusicTransition(trace:StoryTransitionTrace){
  if(typeof window==='undefined'||!new URLSearchParams(location.search).has('e2e'))return;
  window.__AFTERNOON_MUSIC_TRANSITIONS_E2E__=[...(window.__AFTERNOON_MUSIC_TRANSITIONS_E2E__??[]).slice(-47),trace];
}
// Only output gain uses wall time. World state and segment envelopes use source time.
export function fadeStoryOutput(signal: AbortSignal, initial: number, setGain: (gain: number) => void): Promise<boolean> {
  return new Promise(resolve => {
    if (signal.aborted) { resolve(false); return; }
    const start = performance.now();
    const finish = (success: boolean) => { clearInterval(timer); signal.removeEventListener('abort', cancel); resolve(success); };
    const cancel = () => finish(false);
    const timer = setInterval(() => {
      const t = Math.min(1, (performance.now() - start) / 380);
      setGain(initial * (1 - t) ** 2);
      if (t >= 1) finish(true);
    }, 20);
    signal.addEventListener('abort', cancel, { once: true });
  });
}
