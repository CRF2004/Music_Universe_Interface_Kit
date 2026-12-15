import { it } from 'node:test';
import assert from 'node:assert/strict';
import { breeze, companionBeat, kiteDraft } from './afternoonBreeze';
import { initialCreek, stepCreek } from './afternoonCreek';
import { initialAfternoonStory } from './afternoonStory';
import { useAfternoonStoryStore } from '../state/useAfternoonStoryStore';

it('the same media position restores draft, offline play uses steady air',()=>{
  const wind=breeze(96,true);
  assert.ok(wind>=0 && wind<=1);
  assert.notEqual(wind,breeze(0,true));
  assert.equal(breeze(96,false),.5);
  assert.equal(breeze(NaN,true),.5);
  assert.ok(kiteDraft(96,wind,1,1).y>kiteDraft(96,wind,0,0).y);
  assert.deepEqual(kiteDraft(96,wind,1,1),kiteDraft(96,breeze(96,true),1,1));
});
it('music boosts open water only, keeping gate and steering rules',()=>{
  const start={...initialCreek(),mode:'playing' as const};
  const sail=(wind:number,gate:number)=>stepCreek(start,'xiaomanHelm',gate,true,.05,wind);
  assert.ok(sail(1,-1).distance>sail(0,-1).distance);
  assert.equal(sail(1,1).distance,0);
  assert.ok(sail(0,-1).distance>0);
});
it('waiting and wrong-way gestures yield to catching up',()=>{
  assert.equal(companionBeat(3,2,false),'look');
  assert.equal(companionBeat(4,2,false),'stoop');
  assert.equal(companionBeat(0,3,true),'point');
  assert.equal(companionBeat(3,5,true),'catch');
});
it('a run needs the tethered choice, survives a time switch and clears on restart',()=>{
  const store=useAfternoonStoryStore.getState();
  const story=initialAfternoonStory();
  story.active=true;story.location='kite';story.node='kite-done';
  story.facts.kiteChoice='tethered';story.facts.kiteFate='tethered';
  useAfternoonStoryStore.setState({story,inReach:false});
  store.fly(true);
  assert.equal(useAfternoonStoryStore.getState().flying,false);
  store.setInReach(true);store.fly(true);
  assert.equal(useAfternoonStoryStore.getState().story.node,'ridge');
  store.echo('listen');store.echo('inspect');
  assert.equal(useAfternoonStoryStore.getState().story.echoes.inspecting,false);
  assert.equal(useAfternoonStoryStore.getState().flying,true);
  store.begin();
  assert.equal(useAfternoonStoryStore.getState().flying,false);
  store.reset();
});
