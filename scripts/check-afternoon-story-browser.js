async page => {
  const checks = [], errors = [], held = new Set(), samples = [];
  const check = (name, ok) => { checks.push({ name, passed: Boolean(ok) }); if (!ok) throw new Error(name); };
  page.on('pageerror', error => { if (!error.message.includes('WebSocket')) errors.push(error.message); });
  const get = () => page.evaluate(async () => {
    const { useAfternoonStoryStore } = await import(performance.getEntriesByType('resource').find(e => new URL(e.name).pathname === '/src/state/useAfternoonStoryStore.ts').name);
    const { afternoonStoryCard } = await import(performance.getEntriesByType('resource').find(e => new URL(e.name).pathname === '/src/project/afternoonStory.ts').name);
    const { useAudioPlayerStore } = await import(performance.getEntriesByType('resource').find(e => new URL(e.name).pathname === '/src/music/player/useAudioPlayerStore.ts').name);
    const story = useAfternoonStoryStore.getState().story, a = useAudioPlayerStore.getState();
    return { ...story, card: afternoonStoryCard(story), audio: { time: a.currentTime, playing: a.playing } };
  });
  const act = async id => {
    const before = await get();
    const option = before.card.options.find(item => item.id === id);
    if (!option) throw new Error(`Missing action ${id} at ${before.node}`);
    await page.getByRole('region', { name: '故事场次', exact: true }).getByRole('button', { name: option.label, exact: true }).click();
    await page.waitForTimeout(100);
    check(`${before.node}: ${id}`, (await get()).node === option.next);
  };
  const move = async (from, to) => {
    await page.locator('canvas').focus();
    try {
      for (let angle = from + 5; angle <= to; angle += 5) {
        let arrived = false;
        for (let tick = 0; tick < 50; tick++) {
          const result = await page.evaluate(degrees => {
            const e = window.__MUSIC_UNIVERSE_E2E__, p = e.getPlayerPosition(), up = e.groundUp;
            const a = degrees * Math.PI / 180, target = [0, 60 * Math.cos(a) - 60, -60 * Math.sin(a)];
            const dot = (a,b) => a.reduce((sum,n,i) => sum+n*b[i],0);
            const norm = a => { const l = Math.hypot(...a); return a.map(n => n / (l || 1)); };
            const [x,y,z,w] = e.cameraQuaternion;
            let forward = [-2*(x*z+y*w), -2*(y*z-x*w), -1+2*(x*x+y*y)];
            forward = norm(forward.map((n,i) => n-up[i]*dot(forward,up)));
            const right = [forward[1]*up[2]-forward[2]*up[1],forward[2]*up[0]-forward[0]*up[2],forward[0]*up[1]-forward[1]*up[0]];
            let v = target.map((n,i) => n-p[i]); const distance = Math.hypot(...v);
            v = norm(v.map((n,i) => n-up[i]*dot(v,up)));
            const f = dot(v,forward), side = dot(v,right), keys = [];
            if (Math.abs(f) > .38) keys.push(f > 0 ? 'w' : 's');
            if (Math.abs(side) > .38) keys.push(side > 0 ? 'd' : 'a');
            return { distance, keys };
          }, angle);
          if (result.distance < 2.4) { arrived = true; break; }
          for (const key of [...held]) if (!result.keys.includes(key)) { await page.keyboard.up(key); held.delete(key); }
          for (const key of result.keys) if (!held.has(key)) { await page.keyboard.down(key); held.add(key); }
          await page.waitForTimeout(180);
        }
        check(`WASD walk ${angle} degrees`, arrived);
      }
    } finally { for (const key of held) await page.keyboard.up(key); held.clear(); }
  };
  await page.setViewportSize({ width: 1280, height: 800 });
  const started = Date.now();
  await page.getByRole('button', { name: '开始这个下午', exact: true }).click();await page.locator('.echo-dial').waitFor();await page.keyboard.press('KeyF');
  check('entry is environmental before any music cue', !(await get()).audio.playing);
  await page.getByRole('checkbox', { name: '随剧情试播候选配乐' }).check();
  await act('promised');
  check('remote stream action waits for actual arrival', await page.getByRole('button', { name: '蹲下来，看看她的纸船。', exact: true }).isDisabled());
  await move(0, 140);
  for (const id of ['meet', 'look', 'xiaomanHelm']) await act(id);
  check('D1 choice does not start main music', (await get()).musicRequest === null);
  await act('first');
  await page.getByRole('button', { name: '暂停配乐', exact: true }).waitFor();
  check('first water action requests M1', (await get()).musicRequest.id === 'M1');
  await act('second'); await act('high-five');
  check('NPC joins after the boat outcome', (await get()).facts.boatShared);
  await move(140, 210);
  await act('see');
  check('confession requests M2', (await get()).musicRequest.id === 'M2');
  await page.screenshot({ path: 'output/playwright/story-confession.png' });
  for (const id of ['help', 'loosen', 'take-ribbon', 'packed']) await act(id);
  check('kite choice remains pending until hand action', (await get()).facts.kiteFate === 'unset');
  await act('reconsider'); await act('tethered'); await act('ready');
  check('shared ready action requests M3', (await get()).musicRequest.id === 'M3');
  await act('finish-kite'); await act('go-home');
  await move(210, 285);
  await act('answer');
  await move(285, 330);
  check('roof region requests M4 once', (await get()).musicRequest.id === 'M4' && (await get()).facts.homeRecognized);
  await page.screenshot({ path: 'output/playwright/story-home-reveal.png' });
  await move(330, 360);
  for (const id of ['return', 'show-ribbon', 'tie', 'cityMap']) await act(id);
  check('promise waits for drawing', (await get()).facts.promise === 'unset');
  await act('keep-promise');
  check('story waits for deliberate sitting', (await get()).node === 'snack');
  await act('sit');
  check('complete story retains all three decisions', (await get()).facts.boatRole === 'xiaomanHelm' && (await get()).facts.kiteFate === 'tethered' && (await get()).facts.promise === 'cityMap');
  await page.getByText('回看刚才的话', { exact: true }).click();
  check('history contains grandfather response to cooperation', await page.getByRole('region', { name: '故事场次' }).getByText('小满：好。船也是我们一起开的。我掌舵，你开的水口。', { exact: true }).count() === 1);
  await page.getByText('回看刚才的话', { exact: true }).click();
  await page.screenshot({ path: 'output/playwright/story-ending.png' });
  const storySeconds = (Date.now() - started) / 1000;
  samples.push(await get());
  await page.getByRole('button', { name: '重走这个下午', exact: true }).click();
  check('restart clears story choices and music queue', (await get()).node === 'greeting' && (await get()).facts.boatRole === 'unset' && (await get()).musicRequest === null);
  check('restart returns to environmental opening', !(await get()).audio.playing);
  check('no runtime exceptions apart from known dev HMR connection', errors.length === 0);
  const report = { checks, errors, storySeconds, samples };
  const download = page.waitForEvent('download');
  await page.evaluate(report => { const u=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'})); const a=document.createElement('a'); a.href=u; a.download='afternoon-story-report.json'; a.click(); setTimeout(()=>URL.revokeObjectURL(u),1000); }, report);
  await (await download).saveAs('output/playwright/afternoon-story-report.json');
  return { checks: checks.length, storySeconds, errors };
}
