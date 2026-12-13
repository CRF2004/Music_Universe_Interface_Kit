import assert from 'node:assert/strict';
import { it } from 'node:test';
import { advanceAfternoonStory, afternoonStoryCard, initialAfternoonStory, locateAfternoonStory, type AfternoonStoryState } from './afternoonStory';
import { callLine, echoCutoff, ridgeElapsed, answerEcho, presentDay, echoEnding, echoSites } from './afternoonEchoes';

const recover=(s:AfternoonStoryState)=>answerEcho(answerEcho(answerEcho(s,'inspect'),'assist'),'remember');
const begin = () => locateAfternoonStory({...initialAfternoonStory(),active:true},'home');

it('reality can be left without collecting a trace',()=>{
  const s = begin();
  assert.equal(presentDay(s),false);
  assert.equal(answerEcho(s,'remember'),s);
  const a=answerEcho(s,'listen');
  assert.equal(presentDay(a),true);
  assert.deepEqual(answerEcho(a,'listen').echoes.found,[]);
  assert.equal(locateAfternoonStory(a,'stream').echoes.open,'stream');
  assert.equal(advanceAfternoonStory(a,'promised').echoes.open,null);
  const busy:AfternoonStoryState = {...s,creek:{...s.creek,mode:'playing'}};
  assert.equal(answerEcho(busy,'listen'),busy);
});
it('the three endings follow unique memories and replay starts empty',()=>{
  let s = begin();
  assert.equal(echoEnding(s.echoes.found).title,'留在下午');
  for (const site of echoSites) {
    s = answerEcho(locateAfternoonStory(s,site),'listen');
    s = recover(s);
    assert.equal(recover(answerEcho(s,'listen')).history.length,s.echoes.found.length);
    if (site==='home') assert.equal(echoEnding(s.echoes.found).title,'带它回家');
  }
  assert.equal(echoEnding(s.echoes.found).title,'好久不见');
  assert.match(afternoonStoryCard({...s,node:'ridge'}).options[0].label,/半行/);
  assert.deepEqual(begin().echoes.found,[]);
});
it('the ending lets the player look back without altering the outcome',()=>{
  const end:AfternoonStoryState={...begin(),node:'end'};
  assert.equal(presentDay(end),true);
  const summer=answerEcho(end,'listen');
  assert.equal(presentDay(summer),false);
  assert.equal(presentDay(answerEcho(summer,'listen')),true);
  assert.deepEqual(answerEcho(summer,'listen').facts,end.facts);
});

it('tuning needs the right frequency, and walking away lowers clarity without changing the score',()=>{
  const today=answerEcho(begin(),'listen');
  assert.ok(echoCutoff(today,20)>echoCutoff(today,0));
  const start=answerEcho(today,'inspect');
  assert.equal(answerEcho(start,'remember'),start);
  let tuned=start;
  for(let i=0;i<5;i++) tuned=answerEcho(tuned,'right');
  assert.ok(echoCutoff(tuned,20)>15000);
  assert.deepEqual(answerEcho(tuned,'remember').echoes.found,['home']);
  assert.equal(tuned.musicRequest,start.musicRequest);
  assert.equal(locateAfternoonStory(start,null).echoes.inspecting,false);
});
it('the ridge wraps with the recording and the call can be replayed',()=>{
  assert.ok(Math.abs(ridgeElapsed(122,90)-4.3)<.001);
  assert.match(callLine(25),/脚步声/);
  assert.match(callLine(8),/小满/);
});
it('the letters survive returning to summer but not restart',()=>{
  let a=answerEcho({...begin(),node:'homeward'},'listen');
  for(let i=0;i<4;i++)a=answerEcho(a,'read');
  assert.equal(a.echoes.letters,3);
  assert.equal(a.echoes.open,null);
  assert.equal(begin().echoes.letters,0);
});
