async page => {
  const sprint=new URL(page.url()).searchParams.has('sprint');
  const helm=new URL(page.url()).searchParams.get('helm')==='player'?'playerHelm':'xiaomanHelm';
  const spacing=()=>page.evaluate(()=>{
    const world=window.__MUSIC_UNIVERSE_WORLD_E2E__.getSnapshot();
    const pos=window.__MUSIC_UNIVERSE_E2E__.getPlayerPosition();
    const companion=world.visuals.afternoonCompanion;
    return Math.hypot(...pos.map((n,i)=>n-companion.position[i]));
  });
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
    if(['high-five','see','answer','return','show-ribbon','meet'].includes(id)){
      if (!(await get()).inReach) {
        const node=(await get()).node;
        if (await spacing()>4.2) {
          await page.keyboard.press('KeyE');
          check(node+': distant interaction rejected',(await get()).node===node && !(await get()).dialogueOpen);
        }
        await page.waitForFunction(()=>window.__MUSIC_UNIVERSE_WORLD_E2E__.getSnapshot().afternoonNarrative.inReach,null,{timeout:6500});
      }
      check(id+': companion has arrived',await spacing()<=4.2);
    }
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
    if (sprint && from>=140) {await page.keyboard.down('Shift');held.add('Shift');}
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
          for (const key of [...held]) if (key!=='Shift' && !result.keys.includes(key)) { await page.keyboard.up(key); held.delete(key); }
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
  const echoes = new URL(page.url()).searchParams.get('echo-test');
  const respond = async index => {
    if (echoes!=='all' && !(echoes==='one' && index===1)) return;
    if (!await page.locator('body.afternoon-today').count()) await page.keyboard.press('KeyF');
    const sheet = page.locator('.time-page');
    await sheet.waitFor({timeout:5000});
    await page.waitForTimeout(2100);
    await page.screenshot({path:'output/playwright/game-ui-today-'+index+'.png'});
    check('present day '+index, await page.locator('body.afternoon-today').count()===1);
    if(!(await get()).echoes.inspecting) await page.keyboard.press('KeyE');
    await page.locator('.echo-dial').waitFor({timeout:5000});
    for(let i=0;i<[0,5,2,4][index];i++) {
      await page.keyboard.press('ArrowRight');
      await page.waitForTimeout(140);
    }
    await page.getByText('琴声清晰',{exact:true}).waitFor({timeout:4000});
    await page.waitForTimeout(1250);
    await page.screenshot({path:'output/playwright/echo-detail-'+index+'.png'});
    if(index===1) await sheet.locator('.echo-action').click();
    else await page.keyboard.press('KeyE');
    await page.locator('.time-page[role=status]').waitFor({timeout:5000});
    check('recovered memory '+index, (await page.locator('.time-tab').innerText()).includes('✓'));
    await page.waitForTimeout(1200);
  };
  const started = Date.now();
  await page.evaluate(()=>{
    window.__AFTERNOON_ACCEPTANCE_SAMPLES__={frames:[],states:[],last:performance.now(),lastState:0,active:true};
    const tick=now=>{const r=window.__AFTERNOON_ACCEPTANCE_SAMPLES__;if(!r.active)return;r.frames.push(now-r.last);r.last=now;if(now-r.lastState>=500){r.lastState=now;const n=window.__MUSIC_UNIVERSE_WORLD_E2E__?.getSnapshot().afternoonNarrative,p=window.__MUSIC_UNIVERSE_PERFORMANCE_E2E__;if(n)r.states.push({at:now,node:n.node,audio:n.audio,music:n.musicRequest,actionAudio:window.__AFTERNOON_ACTION_AUDIO_E2E__,performance:p});}requestAnimationFrame(tick);};requestAnimationFrame(tick);
  });
  await page.getByRole('button', { name: '开始这个下午', exact: true }).click();
  await page.locator('.echo-dial').waitFor();
  await page.waitForFunction(()=>window.__MUSIC_UNIVERSE_WORLD_E2E__.getSnapshot().afternoonNarrative.audio.playing);
  check('entry starts the piano', (await get()).musicRequest.id==='M0');
  check('music needs no opt-in checkbox', await page.getByRole('checkbox', { name: '随剧情试播候选配乐' }).count() === 0);
  check('no permanent story card', await page.getByRole('region', { name: '故事场次', exact: true }).count() === 0);
  await page.locator('.echo-dial').waitFor({timeout:5000});
  check('starts at the radio', (await get()).echoes.open==='home');
  await page.keyboard.press('KeyF');
  await page.keyboard.press('KeyE');
  await page.getByRole('dialog', { name: '人物对话' }).waitFor();
  check('NPC conversation opens independently', (await get()).dialogueOpen);
  await page.screenshot({ path: 'output/playwright/game-ui-dialogue.png' });
  await page.keyboard.press('Escape');
  check('Escape leaves dialogue without choosing', !(await get()).dialogueOpen && (await get()).node === 'greeting');
  await respond(1);
  await act('promised');
  await act('take-map');
  check('map leaves luggage and follows actual player hand',JSON.stringify(await page.evaluate(()=>window.__MUSIC_UNIVERSE_WORLD_E2E__.getSnapshot().visuals.afternoonDeparture.mapHolders))===JSON.stringify(['afternoon-map-held-by-player']));
  await page.keyboard.press('KeyE');
  check('remote action waits for actual arrival', (await get()).node === 'departure');
  if(echoes==='all') check('map leads back into autumn',!!(await get()).echoes.open);
  if(echoes==='one') await page.keyboard.press('KeyF');
  await move(0, 140);
  if(echoes==='all') check('walk from home to stream in autumn',await page.locator('body.afternoon-today').count()===1);
  await respond(2);
  for (const id of ['meet', 'look', helm]) await act(id);
  check('D1 keeps the opening music', (await get()).musicRequest.id==='M0');
  await act('first');
  check('boat work clips the single map beside the trough',JSON.stringify(await page.evaluate(()=>window.__MUSIC_UNIVERSE_WORLD_E2E__.getSnapshot().visuals.afternoonDeparture.mapHolders))===JSON.stringify(['afternoon-map-on-clip']));
  await page.waitForFunction(()=>window.__MUSIC_UNIVERSE_WORLD_E2E__.getSnapshot().afternoonNarrative.audio.playing);
  check('first water action requests M1', (await get()).musicRequest.id === 'M1');
  await page.waitForFunction(()=>window.__MUSIC_UNIVERSE_WORLD_E2E__.getSnapshot().afternoonNarrative.audio.time>=22);
  check('M1 actually plays from world action without music button', (await get()).audio.playing && (await get()).audio.time < 27);
  await page.screenshot({ path: 'output/playwright/game-ui-creek.png' });
  await sail(); await act('high-five');
  check('Xiaoman takes the single map after boat success',JSON.stringify(await page.evaluate(()=>window.__MUSIC_UNIVERSE_WORLD_E2E__.getSnapshot().visuals.afternoonDeparture.mapHolders))===JSON.stringify(['afternoon-map-held-by-xiaoman']));
  check('NPC joins after the boat outcome', (await get()).facts.boatShared);
  await move(140, 210);
  check('arrival triggers M2 before any inspection or dialogue button', (await get()).musicRequest.id === 'M2' && (await get()).node === 'backside');
  if(sprint)check('sprint to the kite keeps the companion close',await spacing()<5);
  await respond(3);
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
  await act('finish-kite');
  if(kite==='tethered' && new URL(page.url()).searchParams.has('flight')){
    await page.locator('.flight-note button').waitFor({timeout:6000});
    if(new URL(page.url()).searchParams.get('flight')==='talk')await act('race');
    else await page.keyboard.press('KeyQ');
    await page.getByRole('region',{name:'自由放风筝'}).waitFor({timeout:4000});
    await page.keyboard.down('KeyX');
    await move(210,235);
    await page.keyboard.up('KeyX');
    await page.screenshot({path:'output/playwright/free-flight.png'});
    await page.keyboard.press('KeyF');await page.waitForTimeout(1400);
    check('autumn keeps the flight camera',!!(await get()).echoes.open);
    await page.screenshot({path:'output/playwright/free-autumn.png'});
    await page.keyboard.press('KeyF');
    await page.keyboard.down('KeyZ');await page.waitForTimeout(1700);await page.keyboard.up('KeyZ');
    await page.keyboard.down('s');await page.waitForTimeout(500);await page.keyboard.up('s');
    await page.screenshot({path:'output/playwright/free-reel.png'});
    await page.waitForTimeout(3900);
    await page.screenshot({path:'output/playwright/free-wait.png'});
    await move(230,285);
    await page.keyboard.press('KeyE');
    await page.waitForTimeout(1500);
    check('landing keeps ridge available',(await get()).node==='ridge' && !(await get()).dialogueOpen);
  }else{
    await act('go-home');
    await move(210, 285);
  }
  if(sprint)check('sprint to ridge keeps the companion close',await spacing()<5);
  await act('answer');
  if(echoes==='all'){
    await page.getByText(/我一直记得/).first().waitFor({timeout:14000});
    await page.screenshot({path:'output/playwright/echo-ridge.png'});
    check('the reply follows the piano', (await get()).echoes.ridgeTime!==null);
  }
  await move(285, 330);
  check('roof region requests M4 once', (await get()).musicRequest.id === 'M4' && (await get()).facts.homeRecognized);
  await page.screenshot({ path: 'output/playwright/story-home-reveal.png' });
  await move(330, 360);
  if(echoes==='all'){
    await page.locator('.echo-action').waitFor({timeout:4500});
    for(let i=1;i<=3;i++){
      await page.keyboard.press('KeyE');
      await page.waitForTimeout(240);
      check('read letter '+i,(await get()).echoes.letters===i);
    }
    await page.waitForTimeout(1500);
    await page.screenshot({path:'output/playwright/echo-letters.png'});
    await page.keyboard.press('KeyE');
  }
  for (const id of ['return', 'show-ribbon', 'tie', promise]) await act(id);
  check('promise waits for drawing', (await get()).facts.promise === 'unset');
  await act('keep-promise');
  check('story waits for deliberate sitting', (await get()).node === 'snack');
  await act('sit');
  const ending = echoes==='all'?'好久不见':echoes==='one'?'带它回家':'留在下午';
  await page.locator('.afternoon-ending h2').waitFor({timeout:12000});
  check('ending matches remembered voices',await page.locator('.afternoon-ending h2').innerText()===ending);
  check('complete story retains all three decisions', (await get()).facts.boatRole === helm && (await get()).facts.kiteFate === kite && (await get()).facts.promise === promise);
  await page.getByText('回看', { exact: true }).click();
  check('history remembers who steered the boat', await page.getByText(helm==='playerHelm'?'小满：这次是你掌舵的。下次，你也带我去看看你家那边的河吧。':'小满：我掌舵，你开水口。要是哪天我去城里，你还跟我一块儿开船吗？', { exact: true }).count() === 1);
  await page.getByText('回看', { exact: true }).click();
  await page.screenshot({ path: 'output/playwright/game-ui-ending.png' });
  await page.waitForFunction(()=>{const s=window.__MUSIC_UNIVERSE_WORLD_E2E__.getSnapshot().afternoonNarrative;return s.musicRequest.id==='M5' && s.audio.playing && s.audio.time<42});
  await page.keyboard.press('KeyF');
  await page.waitForTimeout(1300);
  check('summer returns to the table', await page.locator('body.afternoon-today').count()===0);
  await page.screenshot({path:'output/playwright/game-ui-summer.png'});
  await page.keyboard.press('KeyF');
  if(echoes==='all'){
    await page.getByText(/脚步声越来越近/).first().waitFor({timeout:32000});
    await page.waitForTimeout(2300);
    await page.screenshot({path:'output/playwright/echo-phone.png'});
    check('phone ends on the path', (await get()).audio.playing);
  }
  const storySeconds = (Date.now() - started) / 1000;
  const actionAudio=await page.evaluate(()=>window.__AFTERNOON_ACTION_AUDIO_E2E__);
  const transitions=await page.evaluate(()=>window.__AFTERNOON_MUSIC_TRANSITIONS_E2E__??[]);
  check('full route rings only the confirmed home bell',actionAudio?.counts.bell===1);
  check('full route rustles only actual map/fold events',actionAudio?.counts.paper===(promise==='cityMap'?3:1)+(kite==='packed'?1:0));
  check('full route makes water and winding feedback',actionAudio?.counts.water>0&&actionAudio?.counts.rope>0);
  samples.push(await get());
  await page.getByRole('button', { name: '重走这个下午', exact: true }).click();
  check('restart clears story choices and restores opening music', (await get()).node === 'greeting' && (await get()).facts.boatRole === 'unset' && (await get()).musicRequest.id==='M0');
  await page.waitForFunction(()=>window.__MUSIC_UNIVERSE_WORLD_E2E__.getSnapshot().afternoonNarrative.audio.playing);
  check('restart clears all action voices',await page.evaluate(()=>window.__AFTERNOON_ACTION_AUDIO_E2E__?.activeVoices===0));
  check('no runtime exceptions apart from known dev HMR connection', errors.length === 0);
  const observations=await page.evaluate(()=>{const r=window.__AFTERNOON_ACCEPTANCE_SAMPLES__;r.active=false;return r;});
  const browser = await page.evaluate(()=>({userAgent:navigator.userAgent,visibility:document.visibilityState,devicePixelRatio:devicePixelRatio,viewport:[innerWidth,innerHeight],recordedAt:new Date().toISOString()}));
  const report = { checks, errors, storySeconds, samples,actionAudio,transitions,reading:reading?`${speed} characters/second + 1 second per choice${readingMode==='slow'?' + 20 seconds at kite decision':''}`:'fast skip',observations,browser,url:page.url() };
  const download = page.waitForEvent('download');
  await page.evaluate(report => { const u=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'})); const a=document.createElement('a'); a.href=u; a.download='afternoon-game-ui-report.json'; a.click(); setTimeout(()=>URL.revokeObjectURL(u),1000); }, report);
  await (await download).saveAs('output/playwright/afternoon-game-ui-report.json');
  return { checks: checks.length, storySeconds, errors };
}
