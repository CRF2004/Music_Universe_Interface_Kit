export default async page => {
  const checks = [];
  const check = (name, ok) => { checks.push({ name, passed: Boolean(ok) }); if (!ok) throw new Error(name); };
  const get = () => page.evaluate(async () => {
    const { useAfternoonStoryStore } = await import(performance.getEntriesByType('resource').find(e => new URL(e.name).pathname === '/src/state/useAfternoonStoryStore.ts').name);
    const { useAudioPlayerStore, getStoryMusicOutputGain } = await import(performance.getEntriesByType('resource').find(e => new URL(e.name).pathname === '/src/music/player/useAudioPlayerStore.ts').name);
    const { useExperienceSettingsStore } = await import(performance.getEntriesByType('resource').find(e => new URL(e.name).pathname === '/src/state/useExperienceSettingsStore.ts').name);
    const s = useAfternoonStoryStore.getState().story, a = useAudioPlayerStore.getState();
    return { ...s, playing: a.playing, time: a.currentTime, gain:getStoryMusicOutputGain(), muted:useExperienceSettingsStore.getState().musicMuted };
  });
  await page.waitForFunction(()=>!!window.__MUSIC_UNIVERSE_E2E__?.setPlayerTransform);
  await page.getByRole('button', { name: '开始这个下午', exact: true }).click();
  await page.locator('.echo-dial').waitFor();
  await page.keyboard.press('KeyF');
  await page.getByRole('complementary', { name: '今天的约定', exact: true }).waitFor();
  // Explicit lifecycle fixture; the separate full-route script proves physical walking.
  await page.evaluate(async () => {
    const { useAfternoonStoryStore } = await import(performance.getEntriesByType('resource').find(e => new URL(e.name).pathname === '/src/state/useAfternoonStoryStore.ts').name);
    const { initialAfternoonStory } = await import(performance.getEntriesByType('resource').find(e => new URL(e.name).pathname === '/src/project/afternoonStory.ts').name);
    const story = initialAfternoonStory();
    story.active = true; story.node = 'confession';
    story.facts = { ...story.facts, boatRole: 'playerHelm', boatStep: 2, boatShared: true, kiteUntangled: true, kiteChoice: 'packed', ribbonOwner: 'player' };
    story.musicRequest = { id: 'M2', revision: 2 };
    useAfternoonStoryStore.setState({ story });
    const a=210*Math.PI/180;window.__MUSIC_UNIVERSE_E2E__.setPlayerTransform([0,61*Math.cos(a)-60,-61*Math.sin(a)],0);
  });
  const soundMenu=page.getByRole('group', { name: '故事配乐', exact: true });
  if(await soundMenu.getAttribute('open')===null)await soundMenu.locator('summary').first().click();
  await page.getByRole('button', { name: '暂停配乐', exact: true }).waitFor();
  await page.waitForFunction(()=>window.__MUSIC_UNIVERSE_WORLD_E2E__.getSnapshot().afternoonNarrative.audio.gain>.99);
  await page.waitForFunction(()=>window.__MUSIC_UNIVERSE_WORLD_E2E__.getSnapshot().afternoonNarrative.inReach);
  await page.evaluate(()=>{if(document.activeElement instanceof HTMLElement)document.activeElement.blur();});
  await page.keyboard.press('KeyE');
  await page.getByRole('dialog',{name:'人物对话',exact:true}).waitFor();
  await page.waitForTimeout(100);
  check('unvoiced dialogue preserves full segment gain', (await get()).gain>.99);
  await page.keyboard.press('Escape');await page.waitForTimeout(100);
  check('closing subtitles keeps the same music gain', (await get()).gain>.99);
  await page.evaluate(async()=>{
    const {useAfternoonStoryStore}=await import(performance.getEntriesByType('resource').find(e=>new URL(e.name).pathname==='/src/state/useAfternoonStoryStore.ts').name);
    useAfternoonStoryStore.setState(s=>({story:{...s.story,node:'kite-ready'}}));
  });
  const before = await get();
  await page.getByRole('button',{name:'静音',exact:true}).click();
  check('music mute does not pause or decide', (await get()).muted && (await get()).playing && JSON.stringify((await get()).facts)===JSON.stringify(before.facts));
  await page.getByRole('button',{name:'取消静音',exact:true}).click();
  check('music unmute preserves the active scene', !(await get()).muted && (await get()).musicRequest.id==='M2');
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
    window.__MUSIC_UNIVERSE_E2E__.setPlayerTransform([0,1,0],0);
  });
  await page.getByRole('button', { name: '暂停配乐', exact: true }).waitFor();
  await page.waitForFunction(()=>document.querySelector('input[aria-label=当前乐段进度]')?.min==='108');
  await slider.focus(); await page.keyboard.press('End');
  await page.waitForTimeout(1100);
  check('natural tail ending preserves story state', (await get()).node === 'snack' && (await get()).facts.promise === 'newTrail');
  check('return music continues while the player lingers', (await get()).playing && (await get()).time>=108 && (await get()).time<127.5);
  await page.setViewportSize({ width: 800, height: 720 });
  await page.waitForTimeout(250);
  await page.keyboard.press('Escape');
  check('Escape releases the music slider',await soundMenu.getAttribute('open')===null);
  await page.keyboard.press('KeyE');
  check('keyboard confirms final action in narrow layout', (await get()).node === 'end');
  await page.screenshot({ path: 'output/playwright/game-ui-narrow-ending.png' });
  await page.getByRole('button', { name: '重走这个下午', exact: true }).click();
  check('restart clears all outcomes', (await get()).facts.boatRole === 'unset' && (await get()).facts.promise === 'unset' && (await get()).musicRequest.id==='M0');
  await page.getByRole('button', { name: '轻量模式', exact: true }).click();
  check('reduced effects is available', await page.getByRole('button', { name: '轻量模式', exact: true }).getAttribute('aria-pressed') === 'true');
  const report = { checks };
  const download = page.waitForEvent('download');
  await page.evaluate(report => {const u=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='afternoon-story-lifecycle.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);},report);
  await (await download).saveAs('output/playwright/afternoon-game-ui-lifecycle.json');
  return report;
}
