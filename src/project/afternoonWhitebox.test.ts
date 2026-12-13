import assert from 'node:assert/strict';
import { it } from 'node:test';
import { Vector3 } from 'three';
import { AFTERNOON_RADIUS, afternoonFrame, afternoonStops, advanceAfternoonRoute, createAfternoonWhitebox } from './afternoonWhitebox';
import { exportMusicWorldProject, importMusicWorldProject } from './musicWorldProjectIO';

it('global route frames remain continuous across the antipode and close at the same home', () => {
  for (let angle = 0; angle <= 360; angle += .5) {
    const frame = afternoonFrame(angle);
    assert.ok(Math.abs(frame.position.clone().add(new Vector3(0, AFTERNOON_RADIUS, 0)).length() - AFTERNOON_RADIUS) < 1e-8);
    const up = new Vector3(0, 1, 0).applyQuaternion(frame.quaternion);
    assert.ok(up.dot(frame.position.clone().add(new Vector3(0, AFTERNOON_RADIUS, 0)).normalize()) > .999999);
    assert.ok(frame.position.distanceTo(afternoonFrame(angle + .5).position) < .53);
  }
  assert.ok(afternoonFrame(0).position.distanceTo(afternoonFrame(360).position) < 1e-8);
  assert.ok(afternoonFrame(179.9).quaternion.angleTo(afternoonFrame(180.1).quaternion) < .004);
});

it('route progress requires every stop in order before returning home', () => {
  const home = afternoonFrame(0).position.toArray();
  assert.equal(advanceAfternoonRoute(0, home), 0);
  let progress = 0;
  for (const stop of afternoonStops.slice(1)) progress = advanceAfternoonRoute(progress, afternoonFrame(stop.angle).position.toArray());
  assert.equal(progress, 5);
  assert.equal(advanceAfternoonRoute(progress, home), 6);
  assert.equal(advanceAfternoonRoute(6, home), 6);
});

it('whitebox uses a valid independent project with full Childhood and no legacy quests', () => {
  const project = createAfternoonWhitebox();
  assert.equal(project.track.assetId, 'scott-buckley-childhood');
  assert.equal(project.scene.objects.length, 0);
  assert.equal(project.scene.environment.terrain.size[0], 120);
  assert.ok(project.timeline.cues.every(cue => cue.actions.every(action => action.type === 'set-environment')));
  assert.deepEqual(importMusicWorldProject(exportMusicWorldProject(project)), project);
});

