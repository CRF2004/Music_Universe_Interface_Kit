export default async page => {
  const checks = [], errors = [];
  const check = (name, ok) => { checks.push({name, passed: Boolean(ok)}); if (!ok) throw new Error(name); };
  page.on('pageerror', e => errors.push(e.message));
  const read = () => page.evaluate(async () => {
    const url = path => performance.getEntriesByType('resource').find(e => new URL(e.name).pathname === path).name;
    const {useAfternoonStoryStore:s} = await import(url('/src/state/useAfternoonStoryStore.ts'));
    const {useAudioPlayerStore:a, getStoryMusicOutputGain:g} = await import(url('/src/music/player/useAudioPlayerStore.ts'));
    return { ...s.getState().story, reach:s.getState().inReach, gain:g(), audio:{ playing:a.getState().playing, time:a.getState().currentTime }, mechanism:window.__MUSIC_UNIVERSE_WORLD_E2E__.getSnapshot().visuals.afternoonCreek, companion:window.__MUSIC_UNIVERSE_WORLD_E2E__.getSnapshot().visuals.afternoonCompanion };
  });
  const fixture = role => page.evaluate(async role => {
    const url = path => performance.getEntriesByType('resource').find(e => new URL(e.name).pathname === path).name;
    const {useAfternoonStoryStore:s} = await import(url('/src/state/useAfternoonStoryStore.ts'));
    const {initialAfternoonStory:init} = await import(url('/src/project/afternoonStory.ts'));
    s.getState().reset();
    const story = init(); story.active = true; story.node = 'boat-first'; story.location = 'stream'; story.facts.boatRole = role;
    s.setState({story, inReach:true});
    const angle = 140*Math.PI/180;
    window.__MUSIC_UNIVERSE_E2E__.setPlayerTransform([0,61*Math.cos(angle)-60,-61*Math.sin(angle)],0);
  },role);
  const sail = async () => {
    const keys = new Set();
    try {
      for (let i=0;i<350;i++) {
        const s=await read(); if(s.node==='boat-done') break;
        const first=s.creek.distance<=2.15,target=first?-.42:.42;
        const wanted=s.facts.boatRole==='playerHelm'?(Math.abs(target-s.creek.lateral)<.065?[]:[target<s.creek.lateral?'a':'d']):[first?'a':'d','Space'];
        for(const key of keys)if(!wanted.includes(key)){await page.keyboard.up(key);keys.delete(key);}
        for(const key of wanted)if(!keys.has(key)){await page.keyboard.down(key);keys.add(key);}
        await page.waitForTimeout(100);
      }
    }finally{for(const key of keys)await page.keyboard.up(key);}
  };
  const watchExit=async role=>{
    let done=false,seen=false;
    const samples=[];
    for(let i=0;i<180;i++){
      const s=await read(),c=s.companion;samples.push(c);if(c.creekExitRemaining>0)seen=true;
      if(seen&&c.creekExitRemaining===0){done=true;break;}
      await page.waitForTimeout(80);
    }
    check(`${role}: companion visibly walks the authored exit route`,seen&&done);
    await page.screenshot({path:`output/playwright/creek-companion-${role}.png`});
  };
  await page.setViewportSize({width:1280,height:800});
  await page.getByRole('button',{name:'开始这个下午',exact:true}).click();await page.locator('.echo-dial').waitFor();await page.keyboard.press('KeyF');
  await page.getByRole('complementary',{name:'今天的约定'}).waitFor();
  await fixture('playerHelm'); await page.waitForTimeout(300); await page.keyboard.press('KeyE');
  await page.waitForTimeout(4300);
  let s=await read();
  check('helm stays at first bridge with no steering',s.node==='boat-second'&&s.creek.blocked&&s.creek.distance===2.15);
  check('correct flow visibly turns wheel while bridge waits for the outlet',s.mechanism.wheelAngle<-.1&&s.mechanism.bridgeAngle>1&&s.mechanism.flowing);
  check('world action starts real M1 audio',s.audio.playing&&s.musicRequest.id==='M1');
  await page.screenshot({path:'output/playwright/creek-helm.png'});
  await page.waitForTimeout(5000);
  await page.getByRole('button',{name:'我们一起慢慢来',exact:true}).click();
  check('assistance widens tolerances without auto completing',(await read()).creek.assisted&&(await read()).node==='boat-second');
  await page.setViewportSize({width:800,height:720});await page.screenshot({path:'output/playwright/creek-narrow.png'});await page.setViewportSize({width:1280,height:800});
  await page.keyboard.press('Escape'); const paused=(await read()).creek.distance, pausedWheel=(await read()).mechanism.wheelAngle;
  await page.waitForTimeout(350);check('escape preserves boat position',(await read()).creek.mode==='paused'&&(await read()).creek.distance===paused);
  check('escape freezes waterwheel and flow marks',(await read()).mechanism.wheelAngle===pausedWheel&&!(await read()).mechanism.flowing);
  await page.keyboard.press('KeyE'); await sail();
  check('real helm controls complete both bridges',(await read()).facts.boatShared&&(await read()).creek.mode==='complete');
  await watchExit('playerHelm');
  s=await read();check('boat outlet lowers actual bridge and raises actual counterweight',Math.abs(s.mechanism.bridgeAngle)<.001&&s.mechanism.weightY>2&&s.mechanism.floatY<.22);
  await page.waitForTimeout(900);
  await page.screenshot({path:'output/playwright/creek-bridge-down.png'});
  await fixture('xiaomanHelm'); await page.waitForTimeout(300); await page.keyboard.press('KeyE');
  await page.keyboard.down('d');await page.keyboard.down('Space');await page.waitForTimeout(500);await page.keyboard.up('d');await page.keyboard.up('Space');
  check('wrong water gate does not carry the boat',(await read()).creek.distance===0);
  s=await read();check('wrong valve leaves actual wheel stopped and bridge raised',Math.abs(s.mechanism.wheelAngle)<.001&&!s.mechanism.flowing&&s.mechanism.bridgeAngle>1);
  await page.getByRole('button',{name:'轻量模式',exact:true}).click();
  await page.keyboard.down('a');await page.keyboard.down('Space');await page.waitForTimeout(350);
  const quiet=await read();await page.waitForTimeout(300);s=await read();
  check('reduced effects keeps flow marks still while mechanical feedback remains',s.mechanism.firstRippleZ===quiet.mechanism.firstRippleZ&&s.mechanism.wheelAngle<quiet.mechanism.wheelAngle&&s.mechanism.flowing);
  await page.keyboard.up('a');await page.keyboard.up('Space');
  const moved=(await read()).creek.distance;await page.waitForTimeout(80);const stoppedWheel=(await read()).mechanism.wheelAngle;await page.waitForTimeout(350);
  check('releasing valve stops current and boat',moved>0&&(await read()).creek.distance===moved);
  check('releasing valve stops actual waterwheel',(await read()).mechanism.wheelAngle===stoppedWheel&&!(await read()).mechanism.flowing);
  await page.getByRole('button',{name:'轻量模式',exact:true}).click();
  await page.screenshot({path:'output/playwright/creek-xiaoman.png'});
  await page.evaluate(()=>window.dispatchEvent(new Event('blur')));check('lost focus safely pauses shared action',(await read()).creek.mode==='paused');
  await page.keyboard.press('KeyE');await sail();check('real water controls complete both bridges',(await read()).facts.boatShared);
  await watchExit('xiaomanHelm');
  check('water role also lowers actual return bridge',Math.abs((await read()).mechanism.bridgeAngle)<.001);
  // Music lifecycle fixture: keep source playing and request a new scene.
  await page.evaluate(async()=>{const u=performance.getEntriesByType('resource').find(e=>new URL(e.name).pathname==='/src/state/useAfternoonStoryStore.ts').name;const {useAfternoonStoryStore:s}=await import(u);s.setState(v=>({story:{...v.story,musicRequest:{id:'M2',revision:20}}}));});
  await page.waitForTimeout(120);check('scene switch reduces old output before seeking',(await read()).gain<.9);
  await page.waitForTimeout(1400);s=await read();check('new source range resumes and fades up',s.audio.playing&&s.audio.time>=44&&s.audio.time<47&&s.gain>.85);
  await page.getByRole('button',{name:'重走这个下午',exact:true}).click();await page.waitForTimeout(500);
  await page.waitForFunction(()=>window.__MUSIC_UNIVERSE_WORLD_E2E__.getSnapshot().afternoonNarrative.audio.gain>.99);
  s=await read();
  check('restart returns to M0 and clears boat',s.audio.playing&&s.musicRequest.id==='M0'&&s.audio.time<10&&s.creek.mode==='idle'&&s.gain>.99);
  s=await read();check('restart restores wheel, raised bridge, weight and float',Math.abs(s.mechanism.wheelAngle)<.001&&s.mechanism.bridgeAngle>1&&s.mechanism.weightY===.55&&s.mechanism.floatY===.38);
  check('no page exceptions',errors.length===0);
  const report={checks,errors};const download=page.waitForEvent('download');
  await page.evaluate(report=>{const u=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='afternoon-creek-browser.json';a.click();},report);
  await(await download).saveAs('output/playwright/afternoon-creek-browser.json');return report;
}

