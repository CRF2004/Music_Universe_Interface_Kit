import { it } from 'node:test';
import assert from 'node:assert/strict';
import { creekBridges, creekFlowing, creekMechanism, creekStage, initialCreek, stepCreek, type CreekRole, type CreekState } from './afternoonCreek';
function solve(role: CreekRole) {
  let s: CreekState = { ...initialCreek(), mode: 'playing' };
  for (let i = 0; i < 2000 && s.mode !== 'complete'; i++) {
    const target = creekBridges[creekStage(s)].center;
    s = stepCreek(s, role, Math.abs(target - s.lateral) < .025 ? 0 : Math.sign(target - s.lateral), true, 1 / 60);
  }
  return s;
}
it('both cooperation roles can pass both bridge openings through continuous input', () => {
  for (const role of ['playerHelm', 'xiaomanHelm'] as const) assert.equal(solve(role).mode, 'complete');
});
it('helm catches safely at each bridge and cannot pass with no steering', () => {
  let s: CreekState = { ...initialCreek(), mode: 'playing' };
  for (let i = 0; i < 900; i++) s = stepCreek(s, 'playerHelm', 0, false, .05);
  assert.equal(s.distance, creekBridges[0].distance); assert.equal(s.blocked, true);
  assert.ok(s.stalled >= 8);
  s = { ...s, assisted: true };
  assert.equal(stepCreek(s, 'playerHelm', 0, false, .05).distance, s.distance, 'assistance still needs steering');
  s = { ...s, lateral: -.1 };
  assert.ok(stepCreek(s, 'playerHelm', 0, false, .05).distance > s.distance);
});
it('water role needs the correct held gate, and releasing stops water', () => {
  const s: CreekState = { ...initialCreek(), mode: 'playing' };
  assert.equal(stepCreek(s, 'xiaomanHelm', -1, false, .05).distance, 0);
  assert.equal(stepCreek(s, 'xiaomanHelm', 1, true, .05).distance, 0);
  const moved = stepCreek(s, 'xiaomanHelm', -1, true, .05);
  assert.ok(moved.distance > 0);
  assert.equal(stepCreek(moved, 'xiaomanHelm', 0, false, .05).distance, moved.distance);
});
it('paused, completed, invalid and large frame deltas cannot skip a bridge', () => {
  const s = initialCreek(); assert.equal(stepCreek(s, 'playerHelm', 1, true, 1), s);
  const active: CreekState = { ...s, mode: 'playing' };
  assert.equal(stepCreek(active, 'playerHelm', 1, true, NaN), active);
  assert.equal(stepCreek(active, 'playerHelm', NaN, true, .05), active);
  assert.ok(stepCreek(active, 'playerHelm', 1, true, 100).distance < .04);
});
it('wheel follows correct water even when the boat is caught; stop, pause and reset preserve causality', () => {
  const s: CreekState = { ...initialCreek(), mode: 'playing' };
  const wrong = stepCreek(s, 'xiaomanHelm', 1, true, .05);
  assert.equal(wrong.flowTravel, 0);
  assert.equal(creekFlowing(wrong, 'xiaomanHelm'), false);
  const moved = stepCreek(s, 'xiaomanHelm', -1, true, .05);
  assert.ok(creekMechanism(moved).wheelAngle < 0);
  const released = stepCreek(moved, 'xiaomanHelm', 0, false, .05);
  assert.equal(released.flowTravel, moved.flowTravel);
  const paused: CreekState = { ...moved, mode: 'paused' };
  assert.equal(stepCreek(paused, 'xiaomanHelm', -1, true, .05), paused);
  const caught = stepCreek({ ...s, distance: 2.15 }, 'playerHelm', 0, false, .05);
  assert.equal(caught.distance, 2.15);
  assert.ok(caught.flowTravel > 0);
  assert.ok(Math.abs(creekMechanism(initialCreek()).wheelAngle) === 0);
});
it('outlet float lowers bridge continuously only in the final stretch, both roles finish with the same open bridge', () => {
  const s = initialCreek();
  assert.equal(creekMechanism({ ...s, distance: 7 }).opening, 0);
  const halfway = creekMechanism({ ...s, distance: 7.875 });
  assert.ok(Math.abs(halfway.opening - .5) < .00001);
  assert.ok(halfway.bridgeAngle > 0);
  for (const role of ['playerHelm', 'xiaomanHelm'] as const) {
    const m = creekMechanism(solve(role));
    assert.equal(m.opening, 1);
    assert.ok(Math.abs(m.bridgeAngle) === 0);
    assert.equal(m.counterweightY, 2.05);
  }
  assert.equal(creekMechanism(initialCreek()).opening, 0);
});
