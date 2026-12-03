import assert from 'node:assert/strict';
import { it } from 'node:test';
import { advanceAfternoonStory, afternoonStoryCard, afternoonStoryLocation, afternoonStoryTarget, initialAfternoonStory, locateAfternoonStory, type AfternoonStoryState } from './afternoonStory';
import { afternoonFrame } from './afternoonWhitebox';
import { Vector3 } from 'three';
import { startHands, stepHands } from './afternoonHands';
import { afternoonHandKind } from './afternoonStory';
import { creekBridges, creekStage, stepCreek } from './afternoonCreek';

function act(s: AfternoonStoryState, id: string) {
  const kind = afternoonHandKind(s);
  if (kind) {
    let hands = startHands(kind);
    for (let i=0;i<300 && hands.mode !== 'confirm';i++) hands = stepHands(hands,true,.05);
    s = { ...s, hands: { ...hands, mode: 'complete' } };
  }
  if (id === 'second' && s.facts.boatRole !== 'unset') {
    const role = s.facts.boatRole;
    for (let i = 0; i < 1500 && s.creek.mode !== 'complete'; i++) {
      const target = creekBridges[creekStage(s.creek)].center;
      s = { ...s, creek: stepCreek(s.creek, role, Math.abs(target - s.creek.lateral) < .02 ? 0 : Math.sign(target - s.creek.lateral), true, .05) };
    }
  }
  return advanceAfternoonStory(locateAfternoonStory(s, afternoonStoryCard(s).location), id);
}
it('boat success conversation is reachable from the final near-bank station', () => {
  const s: AfternoonStoryState = { ...initialAfternoonStory(), active: true, node: 'boat-done' };
  const target = afternoonStoryTarget(s);
  const bank = afternoonFrame(140, 1.25).position;
  bank.add(new Vector3(0, 0, 4.15).applyQuaternion(afternoonFrame(140).quaternion));
  assert.ok(bank.distanceTo(afternoonFrame(target.angle, target.lateral).position) < 5.2);
});
it('locations use three dimensional proximity on the planet', () => {
  assert.equal(afternoonStoryLocation([0, .7, 3]), 'home');
  assert.equal(afternoonStoryLocation([30, .7, 3]), null);
  const a = 210 * Math.PI / 180;
  assert.equal(afternoonStoryLocation([0, 60 * Math.cos(a) - 60, -60 * Math.sin(a)]), 'kite');
});
it('all eight decision combinations reach a deliberate ending with unique prop ownership', () => {
  for (const boatRole of ['playerHelm', 'xiaomanHelm'] as const) {
    for (const kiteFate of ['tethered', 'packed'] as const) {
      for (const promise of ['cityMap', 'newTrail'] as const) {
        let s = { ...initialAfternoonStory(), active: true };
        for (const id of ['promised', 'take-map', 'meet', 'look', boatRole, 'first', 'second', 'high-five', 'see', 'help', 'loosen', 'take-ribbon', kiteFate, 'ready', 'finish-kite', 'go-home', 'answer']) s = act(s, id);
        s = locateAfternoonStory(s, 'roof');
        assert.equal(s.musicRequest?.id, 'M4');
        for (const id of ['return', 'show-ribbon', 'tie', promise]) s = act(s, id);
        assert.equal(s.facts.promise, 'unset', 'a promise requires the hand action');
        s = act(s, 'keep-promise');
        assert.equal(s.node, 'snack', 'ending waits for deliberate sitting');
        s = act(s, 'sit');
        assert.equal(s.node, 'end');
        assert.equal(s.facts.boatRole, boatRole);
        assert.equal(s.facts.kiteFate, kiteFate);
        assert.equal(s.facts.promise, promise);
        assert.equal(s.facts.ribbonOwner, 'bell');
        assert.equal(s.facts.boatShared, true);
        assert.equal(s.facts.kiteUntangled, true);
        assert.equal(s.facts.mapOwner, 'xiaoman');
        assert.equal(s.facts.chalkOwner, promise === 'cityMap' ? 'table' : 'xiaoman');
      }
    }
  }
});
it('walking away, invalid inputs and repeated actions never make a choice or duplicate its event', () => {
  let s = { ...initialAfternoonStory(), active: true };
  assert.equal(advanceAfternoonStory(s, 'promised'), s);
  s = act(s, 'promised');
  s = act(s, 'take-map');
  assert.equal(advanceAfternoonStory(s, 'meet'), s);
  s = act(s, 'meet'); s = act(s, 'look');
  assert.equal(s.facts.boatRole, 'unset');
  assert.equal(advanceAfternoonStory(s, 'invalid'), s);
  s = act(s, 'playerHelm');
  assert.equal(s.musicRequest, null, 'menu choice does not start music');
  s = act(s, 'first');
  assert.equal(s.musicRequest?.id, 'M1');
  assert.equal(advanceAfternoonStory(s, 'first'), s);
  const origin = s;
  s = locateAfternoonStory(s, 'home');
  assert.deepEqual(s.facts, origin.facts);
  assert.equal(advanceAfternoonStory(s, 'second'), s);
});
it('early return and roof revisits cannot ignite or repeat the home music', () => {
  let s = { ...initialAfternoonStory(), active: true };
  s = locateAfternoonStory(s, 'roof');
  assert.equal(s.musicRequest, null);
  s = { ...s, node: 'homeward', facts: { ...s.facts, kiteFate: 'tethered' } };
  s = locateAfternoonStory(s, null); s = locateAfternoonStory(s, 'roof');
  const request = s.musicRequest;
  s = locateAfternoonStory(s, null); s = locateAfternoonStory(s, 'roof');
  assert.equal(s.musicRequest, request);
  assert.equal(initialAfternoonStory().musicRequest, null);
  assert.equal(initialAfternoonStory().facts.kiteFate, 'unset');
});
it('seeing the kite triggers M2 through arrival without a button, once per story', () => {
  let s = { ...initialAfternoonStory(), active: true };
  s = { ...s, node: 'backside', facts: { ...s.facts, boatShared: true } };
  s = locateAfternoonStory(s, 'kite');
  assert.equal(s.musicRequest?.id, 'M2');
  assert.equal(s.node, 'backside', 'music arrival does not choose the next dialogue');
  const request = s.musicRequest;
  s = locateAfternoonStory(s, null); s = locateAfternoonStory(s, 'kite');
  assert.equal(s.musicRequest, request);
});
