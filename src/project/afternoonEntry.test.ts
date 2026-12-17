import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AFTERNOON_TITLE, isAfternoonRelease, usesAfternoonStory } from './afternoonEntry';
import { AFTERNOON_ID, createAfternoonReleaseProject, createAfternoonWhitebox } from './afternoonWhitebox';

test('the share link opens the story without the legacy development parameters', () => {
  assert.equal(isAfternoonRelease('?play=afternoon'), true);
  assert.equal(usesAfternoonStory('?play=afternoon'), true);
  const project = createAfternoonReleaseProject();
  assert.equal(project.metadata.title, AFTERNOON_TITLE);
  assert.equal(project.scene.name, AFTERNOON_TITLE);
  assert.equal(project.id, AFTERNOON_ID);
  assert.deepEqual(project.track, createAfternoonWhitebox().track);
});

test('old rehearsal and whitebox walk keep entry modes and the root stays independent', () => {
  const legacy = '?study=coastal&play=afternoon-whitebox&story=rehearsal&e2e=1';
  assert.equal(isAfternoonRelease(legacy), false);
  assert.equal(usesAfternoonStory(legacy), true);
  assert.equal(usesAfternoonStory('?study=coastal&play=afternoon-whitebox'), false);
  assert.equal(isAfternoonRelease(''), false);
});
