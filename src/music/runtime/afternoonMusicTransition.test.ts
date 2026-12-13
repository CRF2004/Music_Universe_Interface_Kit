import { it } from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import releaseData from '../../project/childhoodReleaseWindows.json';
import { continuedMusicEnvelope,fadeStoryOutput,planStoryMusicTransition,releaseStorySource,sourceReleaseGain,storyMusicEnvelope } from './afternoonMusicTransition';
it('source-time envelopes reconstruct identically after seek, replay and segment ending', () => {
  assert.equal(storyMusicEnvelope(44, 44, 88.2), 0);
  assert.equal(storyMusicEnvelope(48, 44, 88.2), 1);
  assert.equal(storyMusicEnvelope(88.2, 44, 88.2), 0);
  assert.equal(storyMusicEnvelope(87.4, 44, 88.2).toFixed(3), '0.500');
  assert.equal(storyMusicEnvelope(NaN, 0, 1), 0);
});
it('fast and normal M2/M3 releases stay bounded and choose measured energy valleys, not arbitrary immediate cuts',()=>{
  for(const [from,to,time] of [['M2','M3',53.38],['M2','M3',71.96],['M3','M4',116.45]] as const){
    const plan=planStoryMusicTransition(from,to,time);assert.equal(plan.mode,'release');
    if(plan.mode!=='release')throw new Error('Expected source release');
    assert.equal(plan.reason,'energy-valley');assert.ok(plan.end-time<=3);assert.ok(plan.fadeStart>=time);
    assert.equal(sourceReleaseGain(plan.fadeStart,plan,.8),.8);assert.equal(sourceReleaseGain(plan.end,plan,.8),0);
    assert.ok(Math.abs(sourceReleaseGain(plan.fadeStart+.00001,plan,.8)-.8)<1e-8);
  }
  const fallback=planStoryMusicTransition('M2','M3',87.8);assert.equal(fallback.mode,'release');
  if(fallback.mode==='release')assert.equal(fallback.end,88.2);
  assert.throws(()=>planStoryMusicTransition('M2','M3',NaN));
});
it('adjacent M3/M4 keeps the source moving and bridges the existing gain without a zero at their shared boundary',()=>{
  assert.equal(planStoryMusicTransition('M3','M4',122).mode,'continue');
  assert.equal(planStoryMusicTransition('M3','M4',119).mode,'release');
  const span={mode:'continue' as const,requestedAt:124,initialGain:.23,start:88.2,end:137.079};
  assert.equal(continuedMusicEnvelope(124,span),.23);
  assert.ok(continuedMusicEnvelope(124.5,span)>.5);
  assert.equal(continuedMusicEnvelope(137.079,span),0);
  const times=[124,124.1,124.5,125,135];
  const forward=times.map(t=>continuedMusicEnvelope(t,span));
  assert.deepEqual([...times].reverse().map(t=>continuedMusicEnvelope(t,span)),forward.reverse());
});
it('source release freezes during pause, then finishes from the same position; seek invalidates the pending exit',async()=>{
  const abort=new AbortController(),plan={mode:'release' as const,fadeStart:54,end:55,reason:'energy-valley' as const};
  const clock={time:54.2,playing:false,seekRevision:0},writes:number[]=[];
  const pending=releaseStorySource(abort.signal,plan,1,()=>clock,n=>writes.push(n));
  await new Promise(r=>setTimeout(r,60));assert.equal(writes.length,0);
  clock.playing=true;clock.time=54.5;await new Promise(r=>setTimeout(r,40));assert.ok(writes.length>0);assert.equal(writes.at(-1),.5);
  clock.time=55;assert.equal(await pending,'complete');assert.equal(writes.at(-1),0);
  const seek=releaseStorySource(abort.signal,plan,1,()=>clock,()=>{});clock.seekRevision++;assert.equal(await seek,'seek');
  const canceled=releaseStorySource(abort.signal,plan,1,()=>clock,()=>{});abort.abort();assert.equal(await canceled,'aborted');
});
it('release candidates are finite ordered source-bound data, not unversioned musical claims',()=>{
  assert.equal(releaseData.version,1);
  assert.equal(releaseData.sourceSha256,createHash('sha256').update(readFileSync(new URL('../../../assets/source/audio/scott-buckley-childhood.mp3',import.meta.url))).digest('hex'));
  let previous=44;
  for(const w of releaseData.windows){assert.ok(w.time>=previous&&w.time<=124.5);assert.ok(Number.isFinite(w.rmsDb)&&w.contrastDb>=3);previous=w.time;}
});
it('seeking to the outgoing end while explicitly paused does not force an incoming start',async()=>{
  const controller=new AbortController(),clock={time:55,playing:false,seekRevision:0,pausedByUser:true};let settled=false;
  const p=releaseStorySource(controller.signal,{mode:'release',fadeStart:54,end:55,reason:'smooth-fallback'},1,()=>clock,()=>{}).then(result=>{settled=true;return result;});
  await new Promise(r=>setTimeout(r,60));assert.equal(settled,false);clock.pausedByUser=false;assert.equal(await p,'complete');
});
it('a replanned exit can reconstruct the source entry gain instead of keeping a captured zero',async()=>{
  const controller=new AbortController(),clock={time:44.1,playing:true,seekRevision:1,baseGain:storyMusicEnvelope(44.1,44,88.2)},writes:number[]=[];
  const pending=releaseStorySource(controller.signal,{mode:'release',fadeStart:44.43,end:45.38,reason:'energy-valley'},0,()=>clock,n=>writes.push(n));
  await new Promise(r=>setTimeout(r,50));assert.ok((writes.at(-1)??0)>0);
  clock.time=44.4;clock.baseGain=storyMusicEnvelope(44.4,44,88.2);await new Promise(r=>setTimeout(r,40));assert.ok((writes.at(-1)??0)>.5);
  controller.abort();assert.equal(await pending,'aborted');
});
it('canceling a pending fade prevents later volume writes', async () => {
  const abort = new AbortController(), writes: number[] = [];
  const pending = fadeStoryOutput(abort.signal, 1, n => writes.push(n));
  abort.abort(); assert.equal(await pending, false);
  await new Promise(resolve => setTimeout(resolve, 50)); assert.equal(writes.length, 0);
});
