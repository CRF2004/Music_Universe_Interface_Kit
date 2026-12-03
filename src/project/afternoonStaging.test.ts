import { it } from 'node:test';
import assert from 'node:assert/strict';
import { afternoonSeat, kiteFoldAngles } from './afternoonStaging';
it('three seats remain distinct around the same authored table',()=>{
  const player=afternoonSeat('player'),child=afternoonSeat('xiaoman'),grandfather=afternoonSeat('grandfather');
  assert.ok(player.position.distanceTo(child.position)>1.3);assert.ok(player.position.distanceTo(grandfather.position)>1.8);assert.ok(child.position.distanceTo(grandfather.position)>1.3);
  assert.ok(player.position.distanceTo(child.position)<2.2);assert.equal(player.yaw,Math.PI);assert.equal(child.yaw,Math.PI/2);
});
it('paper panels hinge in opposite directions without changing their dimensions',()=>{
  assert.deepEqual(kiteFoldAngles(0),[0,-0]);assert.deepEqual(kiteFoldAngles(.2),[0,-0]);
  const half=kiteFoldAngles(.7),full=kiteFoldAngles(1);assert.ok(half[0]>0&&half[0]<full[0]);assert.equal(full[0],-full[1]);assert.equal(full[0],1.42);assert.deepEqual(kiteFoldAngles(NaN),[0,-0]);
});
