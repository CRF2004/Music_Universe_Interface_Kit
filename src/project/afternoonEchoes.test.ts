import assert from 'node:assert/strict';
import { it } from 'node:test';
import { advanceAfternoonStory, afternoonStoryCard, initialAfternoonStory, locateAfternoonStory, type AfternoonStoryState } from './afternoonStory';
import { answerEcho, crossedEchoes, echoEnding, echoSites, phrases } from './afternoonEchoes';

const begin = () => locateAfternoonStory({...initialAfternoonStory(),active:true},'home');

it('echoes allow retry, reset on departure, and close on main action',()=>{
  const s = begin();
  assert.equal(answerEcho(s,0),s);
  let a = answerEcho(s,'listen');
  a = answerEcho(a,2);
  assert.equal(a.echoes.missed,true);
  a = answerEcho(a,0);
  assert.equal(a.echoes.step,1);
  assert.equal(answerEcho(a,'repeat').echoes.step,0);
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
    for (const n of phrases[site].notes) s = answerEcho(s,n);
    assert.equal(answerEcho(s,0),s);
    assert.equal(answerEcho(s,'repeat').history.length,s.echoes.found.length);
    if (site==='home') assert.equal(echoEnding(s.echoes.found).title,'带它回家');
  }
  assert.equal(echoEnding(s.echoes.found).title,'好久不见');
  assert.match(afternoonStoryCard({...s,node:'ridge'}).options[0].label,/半行/);
  assert.deepEqual(begin().echoes.found,[]);
});
it('music cues follow source time once, skip discontinuities and return on replay',()=>{
  assert.equal(crossedEchoes([],2.3,2.5).length,0);
  assert.equal(crossedEchoes(['stream'],2.3,2.5).length,0);
  for(const [a,b] of [[0,3],[3,2],[2.4,2.4],[2.4,2.5]]) assert.deepEqual(crossedEchoes(['home'],a,b),[]);
  for(let i=0;i<2;i++) assert.deepEqual(crossedEchoes(['home'],2.3,2.4),[{site:'home',note:0,time:2.4}]);
});
