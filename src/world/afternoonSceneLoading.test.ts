import assert from 'node:assert/strict';
import { test } from 'node:test';
import { afternoonSceneStatus } from './afternoonSceneLoading';

test('the opening waits for physics and the opening models', () => {
  const complete = {
    'afternoon-home': 'ready',
    'afternoon-meadow': 'ready',
    'afternoon-player': 'ready',
    'afternoon-grandfather': 'ready',
    'afternoon-xiaoman': 'ready',
  } as const;
  assert.equal(afternoonSceneStatus(false, complete, false), 'loading');
  assert.equal(afternoonSceneStatus(true, {}, false), 'loading');
  assert.equal(afternoonSceneStatus(true, complete, false), 'ready');
  assert.equal(afternoonSceneStatus(true, complete, true), 'ready');
});

test('slow or missing models can use fallbacks after physics is ready', () => {
  assert.equal(afternoonSceneStatus(true, { 'afternoon-home': 'error' }, false), 'degraded');
  assert.equal(afternoonSceneStatus(true, {}, true), 'degraded');
  assert.equal(afternoonSceneStatus(false, { 'afternoon-home': 'error' }, true), 'blocked');
  assert.equal(afternoonSceneStatus(false, {}, true), 'blocked');
});
