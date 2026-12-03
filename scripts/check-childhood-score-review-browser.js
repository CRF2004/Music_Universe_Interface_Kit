async page => {
  const checks = [];
  const check = (name, ok) => { checks.push({ name, passed: Boolean(ok) }); if (!ok) throw new Error(name); };
  const url = 'http://127.0.0.1:4176/?study=coastal&play=afternoon-whitebox&music-score=review';
  const state = () => page.evaluate(async () => {
    const { useAudioPlayerStore } = await import(performance.getEntriesByType('resource').find(e => new URL(e.name).pathname === '/src/music/player/useAudioPlayerStore.ts').name);
    const { useProjectStore } = await import(performance.getEntriesByType('resource').find(e => new URL(e.name).pathname === '/src/state/useProjectStore.ts').name);
    const s = useAudioPlayerStore.getState();
    return { playing: s.playing, time: s.currentTime, status: s.status, track: s.track?.name, source: useProjectStore.getState().project.track.source };
  });
  const seek = seconds => page.evaluate(async value => {
    const { useAudioPlayerStore } = await import(performance.getEntriesByType('resource').find(e => new URL(e.name).pathname === '/src/music/player/useAudioPlayerStore.ts').name);
    useAudioPlayerStore.getState().seek(value);
  }, seconds);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto(url);
  // This CLI session uses its own disposable profile, separate from the owner's browser.
  await page.getByLabel('Enter Echo Garden', { exact: true }).waitFor();
  await page.evaluate(async () => {
    const { useProjectStore } = await import(performance.getEntriesByType('resource').find(e => new URL(e.name).pathname === '/src/state/useProjectStore.ts').name);
    const { createAfternoonWhitebox } = await import(performance.getEntriesByType('resource').find(e => new URL(e.name).pathname === '/src/project/afternoonWhitebox.ts').name);
    const project = createAfternoonWhitebox();
    useProjectStore.setState({ project, activeProjectId: project.id, drafts: [{ project, deletedAt: null }], revision: useProjectStore.getState().revision + 1 });
  });
  const cards = page.getByRole('region', { name: 'Childhood music scene rehearsal' });
  const m1 = cards.getByRole('button', { name: /^M1/ });
  await m1.waitFor();
  await m1.click();
  await cards.getByRole('button', { name: '停止当前试听', exact: true }).waitFor();
  check('M1 starts inside its source range', (await state()).playing && (await state()).time < 3);
  await page.getByLabel('Study music play pause', { exact: true }).click();
  const paused = await state();
  await page.waitForTimeout(350);
  check('pause holds source time', !(await state()).playing && Math.abs((await state()).time - paused.time) < .1);
  await page.getByLabel('Study music play pause', { exact: true }).click();
  await seek(43.8);
  await page.waitForTimeout(900);
  check('candidate exit stops playback', !(await state()).playing && (await state()).time < 45);
  await cards.getByRole('button', { name: /^M3/ }).click();
  check('M3 starts at its own entry', (await state()).time >= 88 && (await state()).time < 92);
  await page.getByLabel('Restart wind garden', { exact: true }).click();
  await page.waitForTimeout(250);
  check('restart clears selected preview', await cards.locator('button[aria-pressed="true"]').count() === 0);
  await seek(125);
  await page.waitForTimeout(500);
  check('restart removes old M3 exit limit', (await state()).playing);
  await cards.getByRole('button', { name: /^M2/ }).click();
  check('switch to M2 reconstructs its entry', (await state()).time >= 44 && (await state()).time < 48);
  await cards.getByRole('button', { name: '停止当前试听', exact: true }).click();
  check('explicit stop releases preview', !(await state()).playing && await cards.locator('button[aria-pressed="true"]').count() === 0);
  await cards.getByRole('button', { name: /^M4/ }).click();
  await seek(137);
  await page.waitForTimeout(800);
  await page.getByLabel('Study music play pause', { exact: true }).click();
  await page.waitForTimeout(300);
  check('natural replay clears preview and starts at origin', await cards.locator('button[aria-pressed="true"]').count() === 0 && (await state()).playing && (await state()).time < 3);
  await page.getByLabel('Study music play pause', { exact: true }).click();
  await page.setViewportSize({ width: 800, height: 720 });
  await page.getByLabel('Study music play pause', { exact: true }).click();
  check('narrow layout keeps player clickable', (await state()).playing);
  await page.screenshot({ path: 'output/playwright/score-review-narrow.png' });
  await page.setViewportSize({ width: 1280, height: 720 });

  await page.reload();
  await m1.waitFor();
  let release;
  let seen;
  const requested = new Promise(resolve => { seen = resolve; });
  const gate = new Promise(resolve => { release = resolve; });
  const delayed = async route => { seen(); await gate; try { await route.continue(); } catch {} };
  await page.route(/\.ogg(?:\?|$)/, delayed);
  await m1.click();
  await requested;
  await cards.getByRole('button', { name: '取消载入', exact: true }).click();
  release();
  await page.unroute(/\.ogg(?:\?|$)/, delayed);
  await page.waitForTimeout(500);
  check('cancel fetch prevents late playback', !(await state()).playing && !(await state()).track);
  check('cancel makes cards available again', await m1.isEnabled());

  const failed = route => route.abort('failed');
  await page.route(/\.ogg(?:\?|$)/, failed);
  await m1.click();
  await page.getByRole('alert').waitFor();
  check('failed fetch offers retry without selected scene', await m1.isEnabled() && await cards.locator('button[aria-pressed="true"]').count() === 0);
  await page.unroute(/\.ogg(?:\?|$)/, failed);

  // Hold metadata to cancel after fetch, during the audio-store decode stage.
  await page.evaluate(() => {
    window.__scoreOriginalMediaListen = HTMLMediaElement.prototype.addEventListener;
    HTMLMediaElement.prototype.addEventListener = function (type, ...args) {
      if (type === 'loadedmetadata') return;
      window.__scoreOriginalMediaListen.call(this, type, ...args);
    };
  });
  await m1.click();
  await page.waitForFunction(async () => {
    const { useAudioPlayerStore } = await import(performance.getEntriesByType('resource').find(e => new URL(e.name).pathname === '/src/music/player/useAudioPlayerStore.ts').name);
    return useAudioPlayerStore.getState().status === 'loading';
  });
  await cards.getByRole('button', { name: '取消载入', exact: true }).click();
  await page.waitForTimeout(250);
  check('cancel during metadata restores idle status', (await state()).status === 'idle' && !(await state()).track);
  await page.evaluate(() => { HTMLMediaElement.prototype.addEventListener = window.__scoreOriginalMediaListen; delete window.__scoreOriginalMediaListen; });

  // Replace the song while the old Childhood fetch is deliberately held.
  let releaseReplacement;
  let replacementSeen;
  const replacementRequested = new Promise(resolve => { replacementSeen = resolve; });
  const replacementGate = new Promise(resolve => { releaseReplacement = resolve; });
  const replacementDelay = async route => { replacementSeen(); await replacementGate; try { await route.continue(); } catch {} };
  await page.route(/\.ogg(?:\?|$)/, replacementDelay);
  await m1.click();
  await replacementRequested;
  // A small valid WAV is only a test input; it is never accepted into assets.
  const samples = 8000, wav = Buffer.alloc(44 + samples * 2);
  wav.write('RIFF'); wav.writeUInt32LE(wav.length - 8, 4); wav.write('WAVE', 8); wav.write('fmt ', 12);
  wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22); wav.writeUInt32LE(8000, 24);
  wav.writeUInt32LE(16000, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(samples * 2, 40);
  await page.locator('input[type="file"]').last().setInputFiles({ name: 'replacement-review.wav', mimeType: 'audio/wav', buffer: wav });
  await page.waitForFunction(async () => {
    const { useProjectStore } = await import(performance.getEntriesByType('resource').find(e => new URL(e.name).pathname === '/src/state/useProjectStore.ts').name);
    return useProjectStore.getState().project.track.source === 'local-file';
  });
  releaseReplacement();
  await page.unroute(/\.ogg(?:\?|$)/, replacementDelay);
  await page.waitForTimeout(500);
  check('replacement hides Childhood scene cards', await cards.count() === 0);
  check('late old fetch preserves replacement', (await state()).track === 'replacement-review.wav' && (await state()).source === 'local-file');
  check('late old fetch does not autoplay', !(await state()).playing);
  await page.screenshot({ path: 'output/playwright/score-review-replacement.png' });
  const report = { checks, capturedAt: new Date().toISOString() };
  const download = page.waitForEvent('download');
  await page.evaluate(report => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' }));
    const anchor = document.createElement('a'); anchor.href = url; anchor.download = 'score-review-fixes.json'; anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, report);
  await (await download).saveAs('output/playwright/score-review-fixes.json');
  return report;
}
