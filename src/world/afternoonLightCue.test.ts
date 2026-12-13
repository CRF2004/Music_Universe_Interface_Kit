import assert from 'node:assert/strict';
import { it } from 'node:test';
import { afternoonHalo, afternoonLightCue } from './afternoonLightCue';

it('places the four Childhood phrases on a continuous light curve', () => {
  for (const [i,time] of [0,44,88.2,124.5,137.079].entries()) {
    assert.equal(afternoonLightCue(time), i);
    assert.ok(Math.abs(afternoonLightCue(time-.01)-i)<.001);
  }
  assert.equal(afternoonLightCue(-1),0);
  assert.equal(afternoonLightCue(138),4);
});

it('reconstructs light and halo on reverse seeks without history', () => {
  const sample = (s:number) => [afternoonLightCue(s),afternoonHalo(s)];
  const times = [0, 28.24, 53.77, 116.83, 137.079];
  const forward = times.map(sample);
  assert.deepEqual(times.reverse().map(sample).reverse(), forward);
  assert.ok(forward.every(([,v]) => v >= 0 && v <= 1));
  assert.ok(afternoonHalo(0) < afternoonHalo(4));
});
