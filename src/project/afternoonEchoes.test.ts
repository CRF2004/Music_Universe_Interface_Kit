import assert from 'node:assert/strict';
import { it } from 'node:test';
import { advanceAfternoonStory, afternoonStoryCard, initialAfternoonStory, locateAfternoonStory, type AfternoonStoryState } from './afternoonStory';
import { answerEcho, presentDay, echoEnding, echoSites } from './afternoonEchoes';

const begin = () => locateAfternoonStory({...initialAfternoonStory(),active:true},'home');

it('reality can be left without collecting a trace',()=>{
  const s = begin();
  assert.equal(presentDay(s),false);
  assert.equal(answerEcho(s,'remember'),s);
  const a=answerEcho(s,'listen');
  assert.equal(presentDay(a),true);
  assert.deepEqual(answerEcho(a,'listen').echoes.found,[]);
  assert.equal(locateAfternoonStory(a,'stream').echoes.open,null);
  assert.equal(advanceAfternoonStory(a,'promised').echoes.open,null);
  const busy:AfternoonStoryState = {...s,creek:{...s.creek,mode:'playing'}};
  assert.equal(answerEcho(busy,'listen'),busy);
});
it('the three endings follow unique memories and replay starts empty',()=>{
  let s = begin();
  assert.equal(echoEnding(s.echoes.found).title,'留在下午');
  for (const site of echoSites) {
    s = answerEcho(locateAfternoonStory(s,site),'listen');
    s = answerEcho(s,'remember');
    assert.equal(answerEcho(answerEcho(s,'listen'),'remember').history.length,s.echoes.found.length);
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
