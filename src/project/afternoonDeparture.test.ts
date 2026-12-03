import { it } from 'node:test';
import assert from 'node:assert/strict';
import { actDeparture, canDiscoverDeparture, departureWheelPose, initialDeparture, stepDeparture } from './afternoonDeparture';
import { advanceAfternoonStory, afternoonStoryCard, initialAfternoonStory, type AfternoonStoryState } from './afternoonStory';

it('wheel has one location and needs pickup, planting and a deliberate turn before wind', () => {
  const home = initialDeparture();
  assert.equal(actDeparture(home, 'plant-wheel'), home);
  assert.equal(stepDeparture(home, 1), home);
  const carried = actDeparture(home, 'take-wheel');
  assert.equal(carried.wheel, 'player');
  assert.equal(actDeparture(carried, 'take-wheel'), carried);
  const planted = actDeparture(carried, 'plant-wheel');
  assert.equal(planted.wheel, 'garden');
  assert.equal(planted.wind, 'idle');
  const turning = actDeparture(planted, 'turn-wheel');
  assert.equal(turning.wind, 'waiting');
  assert.notEqual(departureWheelPose(turning).bearing, departureWheelPose(planted).bearing);
});
it('wind responds within 2.4 seconds, resists frame jumps and can be read immediately', () => {
  const waiting = actDeparture(actDeparture(actDeparture(initialDeparture(), 'take-wheel'), 'plant-wheel'), 'turn-wheel');
  assert.equal(stepDeparture(waiting, NaN), waiting);
  assert.equal(stepDeparture(waiting, -1), waiting);
  assert.equal(stepDeparture(waiting, 100).windSeconds, .05);
  let natural = waiting;
  for (let i=0;i<49;i++) natural = stepDeparture(natural,.05);
  const direct = actDeparture(waiting, 'read-wind');
  assert.equal(natural.wind, 'read');
  assert.deepEqual(departureWheelPose(natural), departureWheelPose(direct));
  assert.equal(stepDeparture(direct, .05), direct);
  assert.equal(initialDeparture().windSeconds, 0);
});
it('map is physically picked before departure and optional wind never gates meeting Xiaoman', () => {
  let s: AfternoonStoryState = { ...initialAfternoonStory(), active: true, location: 'home' };
  s = advanceAfternoonStory(s, 'promised');
  assert.equal(afternoonStoryCard(s).options[0].id, 'take-map');
  assert.equal(advanceAfternoonStory(s, 'meet'), s);
  s = advanceAfternoonStory(s, 'take-map');
  assert.equal(s.facts.mapOwner, 'player');
  assert.equal(s.facts.chalkOwner, 'player');
  assert.equal(advanceAfternoonStory(s, 'take-map'), s);
  const met = advanceAfternoonStory({ ...s, location: 'stream' }, 'meet');
  assert.equal(met.node, 'boat');
  assert.equal(met.departure.wheel, 'home');
  assert.equal(met.musicRequest, null);
});
it('discovery stays unavailable during introduction, dialogue and controlled work', () => {
  const s = { ...initialAfternoonStory(), active: true };
  assert.equal(canDiscoverDeparture(s, false), false);
  const ready = { ...s, node: 'departure' as const, facts: { ...s.facts, mapOwner: 'player' as const } };
  assert.equal(canDiscoverDeparture(ready, false), true);
  assert.equal(canDiscoverDeparture(ready, true), false);
  assert.equal(canDiscoverDeparture({ ...ready, creek: { ...ready.creek, mode: 'playing' } }, false), false);
});
