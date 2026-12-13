async page => {
  const promise=new URL(page.url()).searchParams.get('promise-test')==='newTrail'?'newTrail':'cityMap';
  const readingMode=new URL(page.url()).searchParams.get('reading');
  const reading=['normal','slow'].includes(readingMode),speed=readingMode==='slow'?3:5;
  const kite=new URL(page.url()).searchParams.get('kite-test')==='packed'?'packed':'tethered';
  const readLine=async dialog=>{if(reading){const text=await dialog.locator('.afternoon-speech p').innerText();await page.waitForTimeout(Math.max(1400,Array.from(text).length/speed*1000));}};
  const checks = [], errors = [], held = new Set(), samples = [];
  const check = (name, ok) => { checks.push({ name, passed: Boolean(ok) }); if (!ok) throw new Error(name); };
  page.on('pageerror', error => { if (!error.message.includes('WebSocket')) errors.push(error.message); });
  const get = () => page.evaluate(async () => {
    const snapshot=window.__MUSIC_UNIVERSE_WORLD_E2E__?.getSnapshot().afternoonNarrative;if(snapshot)return snapshot;
    const { useAfternoonStoryStore } = await import(performance.getEntriesByType('resource').find(e => new URL(e.name).pathname === '/src/state/useAfternoonStoryStore.ts').name);
    const { afternoonStoryCard, afternoonStoryPresentation } = await import(performance.getEntriesByType('resource').find(e => new URL(e.name).pathname === '/src/project/afternoonStory.ts').name);
    const { useAudioPlayerStore } = await import(performance.getEntriesByType('resource').find(e => new URL(e.name).pathname === '/src/music/player/useAudioPlayerStore.ts').name);
    const story = useAfternoonStoryStore.getState().story, a = useAudioPlayerStore.getState();
    return { ...story, dialogueOpen: useAfternoonStoryStore.getState().dialogueOpen, inReach: useAfternoonStoryStore.getState().inReach, presentation: afternoonStoryPresentation(story), card: afternoonStoryCard(story), audio: { time: a.currentTime, playing: a.playing } };
  });
  const act = async id => {
    const before = await get();
    const option = before.card.options.find(item => item.id === id);
    if (!option) throw new Error(`Missing action ${id} at ${before.node}`);
    if (before.presentation.mode === 'talk') {
      if (!before.dialogueOpen) await page.keyboard.press('KeyE');
      const dialog = page.getByRole('dialog', { name: '人物对话', exact: true });
      await dialog.waitFor();
      for (let i = 0; i < 12; i++) {
        const next = dialog.getByRole('button', { name: /^继续\s+↵$/ });
        if (!await next.count()) break;
        await readLine(dialog);
        await next.click();
      }
      await readLine(dialog);if(reading)await page.waitForTimeout(1000);
      await dialog.getByRole('button').filter({ hasText: option.label }).click();
    } else if (id === 'reconsider') {
      await page.getByRole('button', { name: '重新考虑', exact: true }).click();
    } else {
      await page.keyboard.press('KeyE');
    }
    if ((await get()).hands.mode === 'working') {
      await page.keyboard.down('Space');
      try {
        for (let i=0;i<140 && (await get()).hands.mode==='working';i++) await page.waitForTimeout(100);
      } finally { await page.keyboard.up('Space'); }
      check(`${before.node}: actual hand work reaches confirmation`, (await get()).hands.mode === 'confirm');
      await page.keyboard.press('KeyE');
    }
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
  const sail = async () => {
    const keys = new Set();
    try {
      for (let i = 0; i < 350; i++) {
        const s = await get();
        if (s.node === 'boat-done') break;
        const first = s.creek.distance <= 2.15, target = first ? -.42 : .42;
        const wanted = s.facts.boatRole === 'playerHelm' ? (Math.abs(target - s.creek.lateral) < .065 ? [] : [target < s.creek.lateral ? 'a' : 'd']) : [first ? 'a' : 'd', 'Space'];
        for (const key of keys) if (!wanted.includes(key)) { await page.keyboard.up(key); keys.delete(key); }
        for (const key of wanted) if (!keys.has(key)) { await page.keyboard.down(key); keys.add(key); }
        await page.waitForTimeout(100);
      }
    } finally { for (const key of keys) await page.keyboard.up(key); }
    check('real continuous controls pass both bridges', (await get()).node === 'boat-done');
  };
  await page.setViewportSize({ width: 1280, height: 800 });
  const started = Date.now();
  await page.evaluate(()=>{
    window.__AFTERNOON_ACCEPTANCE_SAMPLES__={frames:[],states:[],last:performance.now(),lastState:0,active:true};
    const tick=now=>{const r=window.__AFTERNOON_ACCEPTANCE_SAMPLES__;if(!r.active)return;r.frames.push(now-r.last);r.last=now;if(now-r.lastState>=500){r.lastState=now;const n=window.__MUSIC_UNIVERSE_WORLD_E2E__?.getSnapshot().afternoonNarrative,p=window.__MUSIC_UNIVERSE_PERFORMANCE_E2E__;if(n)r.states.push({at:now,node:n.node,audio:n.audio,music:n.musicRequest,actionAudio:window.__AFTERNOON_ACTION_AUDIO_E2E__,performance:p});}requestAnimationFrame(tick);};requestAnimationFrame(tick);
  });
  await page.getByRole('button', { name: '开始这个下午', exact: true }).click();
  await page.getByRole('complementary', { name: '今天的约定' }).waitFor();
  check('entry is environmental before any music cue', !(await get()).audio.playing);
  check('music needs no opt-in checkbox', await page.getByRole('checkbox', { name: '随剧情试播候选配乐' }).count() === 0);
  check('no permanent story card', await page.getByRole('region', { name: '故事场次', exact: true }).count() === 0);
  await page.keyboard.press('KeyE');
  await page.getByRole('dialog', { name: '人物对话' }).waitFor();
  check('NPC conversation opens independently', (await get()).dialogueOpen);
  await page.screenshot({ path: 'output/playwright/game-ui-dialogue.png' });
  await page.keyboard.press('Escape');
  check('Escape leaves dialogue without choosing', !(await get()).dialogueOpen && (await get()).node === 'greeting');
  await act('promised');
  await act('take-map');
  check('map leaves luggage and follows actual player hand',JSON.stringify(await page.evaluate(()=>window.__MUSIC_UNIVERSE_WORLD_E2E__.getSnapshot().visuals.afternoonDeparture.mapHolders))===JSON.stringify(['afternoon-map-held-by-player']));
  await page.keyboard.press('KeyE');
  check('remote action waits for actual arrival', (await get()).node === 'departure');
  await move(0, 140);
  for (const id of ['meet', 'look', 'xiaomanHelm']) await act(id);
  check('D1 choice does not start main music', (await get()).musicRequest === null);
  await act('first');
  check('boat work clips the single map beside the trough',JSON.stringify(await page.evaluate(()=>window.__MUSIC_UNIVERSE_WORLD_E2E__.getSnapshot().visuals.afternoonDeparture.mapHolders))===JSON.stringify(['afternoon-map-on-clip']));
  await page.waitForFunction(()=>window.__MUSIC_UNIVERSE_WORLD_E2E__.getSnapshot().afternoonNarrative.audio.playing);
  check('first water action requests M1', (await get()).musicRequest.id === 'M1');
  check('M1 actually plays from world action without music button', (await get()).audio.playing && (await get()).audio.time < 5);
  await page.screenshot({ path: 'output/playwright/game-ui-creek.png' });
  await sail(); await act('high-five');
  check('Xiaoman takes the single map after boat success',JSON.stringify(await page.evaluate(()=>window.__MUSIC_UNIVERSE_WORLD_E2E__.getSnapshot().visuals.afternoonDeparture.mapHolders))===JSON.stringify(['afternoon-map-held-by-xiaoman']));
  check('NPC joins after the boat outcome', (await get()).facts.boatShared);
  await move(140, 210);
  check('arrival triggers M2 before any inspection or dialogue button', (await get()).musicRequest.id === 'M2' && (await get()).node === 'backside');
  await act('see');
  check('confession requests M2', (await get()).musicRequest.id === 'M2');
  await page.keyboard.press('KeyE');
  await page.getByRole('dialog', { name: '人物对话' }).waitFor();
  await page.screenshot({ path: 'output/playwright/game-ui-confession.png' });
  for (const id of ['help', 'loosen', 'take-ribbon', 'packed']) await act(id);
  check('kite choice remains pending until hand action', (await get()).facts.kiteFate === 'unset');
  await act('reconsider');
  if(readingMode==='slow')await page.waitForTimeout(20000);
  await act(kite); await act('ready');
  check('shared ready action requests M3', (await get()).musicRequest.id === 'M3');
  await act('finish-kite'); await act('go-home');
  await move(210, 285);
  await act('answer');
  await move(285, 330);
  check('roof region requests M4 once', (await get()).musicRequest.id === 'M4' && (await get()).facts.homeRecognized);
  await page.screenshot({ path: 'output/playwright/story-home-reveal.png' });
  await move(330, 360);
  const cdp=await page.context().newCDPSession(page);await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:1000});
  await page.evaluate(()=>{window.__HOME_GL__={};for(const name of ['createProgram','deleteProgram','compileShader']){const old=WebGL2RenderingContext.prototype[name];WebGL2RenderingContext.prototype[name]=function(...args){window.__HOME_GL__[name]=(window.__HOME_GL__[name]??0)+1;return old.apply(this,args);};}});
  const measurements=[];
  const measure=async(name,action)=>{
    await page.evaluate(()=>{window.__HOME_GL__={};window.__HOME_FRAMES__={active:true,frames:[],last:performance.now()};const tick=now=>{const r=window.__HOME_FRAMES__;if(!r.active)return;r.frames.push(now-r.last);r.last=now;requestAnimationFrame(tick);};requestAnimationFrame(tick);});
    await cdp.send('Profiler.start');await action();const {profile}=await cdp.send('Profiler.stop');
    const observation=await page.evaluate(()=>{window.__HOME_FRAMES__.active=false;return {gl:window.__HOME_GL__,frames:window.__HOME_FRAMES__.frames,performance:window.__MUSIC_UNIVERSE_PERFORMANCE_E2E__};});measurements.push({name,profile,...observation});
  };
  await act('return');await act('show-ribbon');
  await measure('bell',()=>act('tie'));await page.screenshot({path:'output/playwright/home-performance-bell.png'});
  await act('newTrail');await measure('newTrail',()=>act('keep-promise'));await page.screenshot({path:'output/playwright/home-performance-trail.png'});
  if(new URL(page.url()).searchParams.has('expect-stable'))for(const m of measurements){check(`${m.name}: no per-frame shader compilation`,(m.gl.createProgram??0)<10);check(`${m.name}: draw calls fit target`,m.performance.drawCalls<=150);}
  const report={checks,errors,measurements,browser:await page.evaluate(()=>({userAgent:navigator.userAgent,dpr:devicePixelRatio,viewport:[innerWidth,innerHeight]}))};
  const download=page.waitForEvent('download');await page.evaluate(report=>{const u=URL.createObjectURL(new Blob([JSON.stringify(report)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='home-performance.json';a.click();},report);await(await download).saveAs('output/playwright/home-performance.json');return {checks:checks.length,errors,measurements:measurements.map(m=>({name:m.name,gl:m.gl,drawCalls:m.performance.drawCalls}))};
}
