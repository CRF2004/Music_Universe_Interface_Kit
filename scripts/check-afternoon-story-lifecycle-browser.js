async page => {
  const checks = [];
  const check = (name, ok) => { checks.push({ name, passed: Boolean(ok) }); if (!ok) throw new Error(name); };
  const get = () => page.evaluate(async () => {
    const { useAfternoonStoryStore } = await import(performance.getEntriesByType('resource').find(e => new URL(e.name).pathname === '/src/state/useAfternoonStoryStore.ts').name);
    const { useAudioPlayerStore } = await import(performance.getEntriesByType('resource').find(e => new URL(e.name).pathname === '/src/music/player/useAudioPlayerStore.ts').name);
    const s = useAfternoonStoryStore.getState().story, a = useAudioPlayerStore.getState();
    return { ...s, playing: a.playing, time: a.currentTime };
  });
  // Explicit lifecycle fixture; the separate full-route script proves physical walking.
  await page.evaluate(async () => {
    const { useAfternoonStoryStore } = await import(performance.getEntriesByType('resource').find(e => new URL(e.name).pathname === '/src/state/useAfternoonStoryStore.ts').name);
    const { initialAfternoonStory } = await import(performance.getEntriesByType('resource').find(e => new URL(e.name).pathname === '/src/project/afternoonStory.ts').name);
    const story = initialAfternoonStory();
    story.active = true; story.node = 'kite-ready';
    story.facts = { ...story.facts, boatRole: 'playerHelm', boatStep: 2, boatShared: true, kiteUntangled: true, kiteChoice: 'packed', ribbonOwner: 'player' };
    story.musicRequest = { id: 'M2', revision: 2 };
    useAfternoonStoryStore.setState({ story });
  });
  await page.getByRole('checkbox', { name: '随剧情试播候选配乐' }).check();
  await page.getByRole('button', { name: '暂停配乐', exact: true }).waitFor();
  const before = await get();
  await page.getByRole('button', { name: '暂停配乐', exact: true }).click();
  const paused = (await get()).time;
  await page.waitForTimeout(500);
  check('pause preserves source position', !(await get()).playing && Math.abs((await get()).time - paused) < .15);
  const slider = page.getByLabel('当前乐段进度', { exact: true });
  await slider.focus(); await page.keyboard.press('Home');
  check('seek is bounded to current segment', Math.abs((await get()).time - 44) < .2);
  check('seek preserves decisions and pending fate', JSON.stringify((await get()).facts) === JSON.stringify(before.facts) && (await get()).node === 'kite-ready');
  await page.getByRole('button', { name: '继续配乐', exact: true }).click();
  await slider.focus(); await page.keyboard.press('End');
  await page.waitForTimeout(600);
  check('segment ending does not make D2 outcome', (await get()).node === 'kite-ready' && (await get()).facts.kiteFate === 'unset');

  await page.evaluate(async () => {
    const { useAfternoonStoryStore } = await import(performance.getEntriesByType('resource').find(e => new URL(e.name).pathname === '/src/state/useAfternoonStoryStore.ts').name);
    const story = useAfternoonStoryStore.getState().story;
    useAfternoonStoryStore.setState({ story: { ...story, node: 'snack', facts: { ...story.facts, kiteFate: 'packed', ribbonOwner: 'bell', promise: 'newTrail', promiseChoice: 'newTrail' }, musicRequest: { id: 'M4', revision: 4 } } });
  });
  await page.getByRole('button', { name: '暂停配乐', exact: true }).waitFor();
  await slider.focus(); await page.keyboard.press('End');
  await page.waitForTimeout(750);
  check('natural tail ending preserves story state', (await get()).node === 'snack' && (await get()).facts.promise === 'newTrail');
  check('finished tail releases its playback control', await page.getByRole('button', { name: '继续配乐', exact: true }).count() === 0);
  await page.setViewportSize({ width: 800, height: 720 });
  const action = page.getByRole('button', { name: '在自己的那份点心前坐下来。', exact: true });
  await action.focus(); await page.keyboard.press('Enter');
  check('keyboard confirms final action in narrow layout', (await get()).node === 'end');
  await page.screenshot({ path: 'output/playwright/story-narrow-ending.png' });
  await page.getByRole('button', { name: '重走这个下午', exact: true }).click();
  check('restart clears all outcomes', (await get()).facts.boatRole === 'unset' && (await get()).facts.promise === 'unset' && (await get()).musicRequest === null);
  await page.getByRole('button', { name: '轻量模式', exact: true }).click();
  check('reduced effects is available', await page.getByRole('button', { name: '轻量模式', exact: true }).getAttribute('aria-pressed') === 'true');
  const report = { checks };
  const download = page.waitForEvent('download');
  await page.evaluate(report => {const u=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='afternoon-story-lifecycle.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);},report);
  await (await download).saveAs('output/playwright/afternoon-story-lifecycle.json');
  return report;
}
