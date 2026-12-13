import { it } from 'node:test';
import assert from 'node:assert/strict';
import { useAfternoonStoryStore } from './useAfternoonStoryStore';
import { departureWindNote } from '../project/afternoonDeparture';

it('world actions and dialogue require proximity, and leaving releases conversation', () => {
  const store = useAfternoonStoryStore.getState();
  store.reset(); store.begin();store.echo('listen'); store.locate('home');
  store.choose('promised');
  assert.equal(useAfternoonStoryStore.getState().story.node, 'greeting');
  store.setDialogueOpen(true);
  assert.equal(useAfternoonStoryStore.getState().dialogueOpen, false);
  store.setInReach(true); store.setDialogueOpen(true);
  assert.equal(useAfternoonStoryStore.getState().dialogueOpen, true);
  store.setInReach(false);
  assert.equal(useAfternoonStoryStore.getState().dialogueOpen, false);
  store.setInReach(true); store.setDialogueOpen(true); store.choose('promised');
  assert.equal(useAfternoonStoryStore.getState().story.node, 'departure');
  assert.equal(useAfternoonStoryStore.getState().dialogueOpen, false, 'travel releases movement');
  store.reset();
});

it('paper boat cannot be skipped; pause and resume preserve progress and reset clears it', () => {
  const store = useAfternoonStoryStore.getState(); store.reset(); store.begin();store.echo('listen'); store.locate('home'); store.setInReach(true);
  store.choose('promised'); store.choose('take-map'); store.locate('stream');
  for (const id of ['meet', 'look', 'playerHelm', 'first']) store.choose(id);
  store.choose('second'); assert.equal(useAfternoonStoryStore.getState().story.node, 'boat-second');
  store.creekInput(-1, false, .05);
  const distance = useAfternoonStoryStore.getState().story.creek.distance;
  assert.ok(distance > 0); store.pauseCreek(); store.creekInput(-1, false, .05);
  assert.equal(useAfternoonStoryStore.getState().story.creek.distance, distance);
  store.setInReach(false); store.resumeCreek(); assert.equal(useAfternoonStoryStore.getState().story.creek.mode, 'paused');
  store.setInReach(true); store.resumeCreek(); assert.equal(useAfternoonStoryStore.getState().story.creek.distance, distance);
  store.reset(); assert.equal(useAfternoonStoryStore.getState().story.creek.mode, 'idle');
});

it('shared hands preserve partial work through pause and require explicit confirmation', () => {
  const store=useAfternoonStoryStore.getState();store.reset();
  useAfternoonStoryStore.setState(state=>({story:{...state.story,active:true,node:'bell',location:'home'},inReach:true}));
  store.choose('tie');assert.equal(useAfternoonStoryStore.getState().story.node,'bell');
  store.handInput(true,.05);assert.equal(useAfternoonStoryStore.getState().story.hands.progress,0);
  store.setCooperationReady(true);
  store.handInput(true,.05);const progress=useAfternoonStoryStore.getState().story.hands.progress;
  store.pauseHands();store.handInput(true,.05);assert.equal(useAfternoonStoryStore.getState().story.hands.progress,progress);
  store.setInReach(false);store.resumeHands();assert.equal(useAfternoonStoryStore.getState().story.hands.mode,'paused');
  store.setInReach(true);store.resumeHands();store.toggleHandLatch();
  for(let i=0;i<100;i++)store.handInput(false,.05);
  assert.equal(useAfternoonStoryStore.getState().story.hands.mode,'confirm');
  assert.equal(useAfternoonStoryStore.getState().story.facts.ribbonOwner,'kite');
  store.handConfirm();assert.equal(useAfternoonStoryStore.getState().story.node,'promise');
  assert.equal(useAfternoonStoryStore.getState().story.facts.ribbonOwner,'bell');store.reset();
});
it('optional wind obeys range and dialogue, finishes once, and reset clears discovery and ownership', () => {
  const store=useAfternoonStoryStore.getState();store.reset();store.begin();store.echo('listen');store.locate('home');store.setInReach(true);
  store.choose('promised');store.choose('take-map');store.setInReach(false);
  store.discover();assert.equal(useAfternoonStoryStore.getState().story.departure.wheel,'home');
  store.setDiscoveryNear('take-wheel');store.discover();
  assert.equal(useAfternoonStoryStore.getState().story.departure.wheel,'player');
  store.setDiscoveryNear('plant-wheel');store.discover();store.setDiscoveryNear('turn-wheel');store.discover();
  store.windInput(.05);assert.equal(useAfternoonStoryStore.getState().story.departure.windSeconds,0);
  store.setDiscoveryNear('read-wind');store.windInput(.05);
  const partial=useAfternoonStoryStore.getState().story.departure.windSeconds;
  store.setDiscoveryNear(null);store.windInput(.05);assert.equal(useAfternoonStoryStore.getState().story.departure.windSeconds,partial);
  store.setDiscoveryNear('read-wind');
  for(let i=0;i<60;i++)store.windInput(.05);
  assert.equal(useAfternoonStoryStore.getState().story.departure.wind,'read');
  store.discover();store.windInput(.05);
  assert.equal(useAfternoonStoryStore.getState().story.history.filter(line=>line===departureWindNote).length,1);
  store.reset();assert.equal(useAfternoonStoryStore.getState().discoveryNear,null);assert.equal(useAfternoonStoryStore.getState().story.facts.mapOwner,'luggage');
  assert.equal(useAfternoonStoryStore.getState().story.departure.wheel,'home');
});
it('kite work waits for actual contact readiness and cannot confirm after contact is lost',()=>{
  const store=useAfternoonStoryStore.getState();store.reset();
  useAfternoonStoryStore.setState(s=>({story:{...s.story,active:true,node:'untangle',location:'kite'},inReach:true}));
  store.choose('loosen');store.handInput(true,.05);
  assert.equal(useAfternoonStoryStore.getState().story.hands.progress,0);
  store.setCooperationReady(true);
  for(let i=0;i<100;i++)store.handInput(true,.05);
  assert.equal(useAfternoonStoryStore.getState().story.hands.mode,'confirm');
  store.setCooperationReady(false);store.handConfirm();assert.equal(useAfternoonStoryStore.getState().story.node,'untangle');
  store.setCooperationReady(true);store.handConfirm();assert.equal(useAfternoonStoryStore.getState().story.node,'ribbon');
  store.reset();assert.equal(useAfternoonStoryStore.getState().cooperationReady,false);
});
