import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cameraNavigation, driveTowardAfternoonWaypoint } from './camera-navigation.mjs';

const basis = { position: [0, 0, 0], quaternion: [0, 0, 0, 1], up: [0, 1, 0] };

test('camera navigation maps tangent motion to WASD and retains physical distance', () => {
  assert.deepEqual(cameraNavigation({ ...basis, target: [3, 12, -4] }), { distance: 13, keys: ['w', 'd'] });
  assert.deepEqual(cameraNavigation({ ...basis, target: [-3, 0, 4] }).keys, ['s', 'a']);
  assert.deepEqual(cameraNavigation({ ...basis, target: [1, 0, -4] }).keys, ['w']);
  assert.deepEqual(cameraNavigation({ ...basis, target: [0, 12, 0] }).keys, []);
});

test('camera navigation follows a reversed camera and a tilted ground frame', () => {
  assert.deepEqual(cameraNavigation({ ...basis, quaternion: [0, 1, 0, 0], target: [3, 0, -4] }).keys, ['s', 'a']);
  assert.deepEqual(cameraNavigation({ ...basis, up: [1, 0, 0], target: [6, 3, -4] }).keys, ['w', 'a']);
});

test('browser waypoint uses live camera state and supports a raised lateral target', async () => {
  const page = { evaluate: async () => ({ position: [0, 0, 0], up: [0, 1, 0], quaternion: [0, 0, 0, 1] }) };
  const straight = await driveTowardAfternoonWaypoint(page, 90);
  assert.deepEqual(straight.keys, ['w']);
  assert.ok(Math.abs(straight.distance - 60 * Math.sqrt(2)) < 1e-9);
  assert.deepEqual((await driveTowardAfternoonWaypoint(page, 0, 3, 60.8)).keys, ['d']);
});
