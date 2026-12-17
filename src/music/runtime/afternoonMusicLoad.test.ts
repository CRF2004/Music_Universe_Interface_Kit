import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fetchAfternoonMusic } from './afternoonMusicLoad';

test('a failed score request can be retried to obtain an audio file', async () => {
  const signal = new AbortController().signal;
  let attempts = 0;
  const request: typeof fetch = async () => ++attempts === 1
    ? new Response(null, { status: 503 })
    : new Response('score', { headers: { 'Content-Type': 'audio/ogg' } });
  await assert.rejects(fetchAfternoonMusic('/score.ogg', signal, request), /配乐载入失败/);
  const file = await fetchAfternoonMusic('/score.ogg', signal, request);
  assert.equal(file.type, 'audio/ogg');
  assert.equal(await file.text(), 'score');
  assert.equal(attempts, 2);
});

test('a canceled response cannot supply stale audio to the player', async () => {
  const attempt = new AbortController();
  const request: typeof fetch = async (_url, init) => {
    assert.equal(init?.signal, attempt.signal);
    attempt.abort();
    return new Response('stale audio');
  };
  await assert.rejects(fetchAfternoonMusic('/score.ogg', attempt.signal, request), { name: 'AbortError' });
});
