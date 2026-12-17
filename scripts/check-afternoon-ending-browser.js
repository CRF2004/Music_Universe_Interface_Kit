export default async page=>{
  const checks=[],errors=[];const check=(name,ok)=>{checks.push({name,passed:Boolean(ok)});if(!ok)throw new Error(name);};page.on('pageerror',e=>errors.push(e.message));
  await page.waitForFunction(()=>!!window.__MUSIC_UNIVERSE_E2E__?.setPlayerTransform);
  await page.getByRole('button',{name:'开始这个下午',exact:true}).click();
  await page.locator('.echo-dial').waitFor();await page.keyboard.press('KeyF');await page.getByRole('complementary',{name:'今天的约定'}).waitFor();
  await page.screenshot({path:'output/playwright/home-yard.png'});
  const setFixture=choice=>page.evaluate(async choice=>{
    const url=path=>performance.getEntriesByType('resource').find(e=>new URL(e.name).pathname===path).name;
    const {useAfternoonStoryStore:s}=await import(url('/src/state/useAfternoonStoryStore.ts'));const {initialAfternoonStory:init}=await import(url('/src/project/afternoonStory.ts'));
    const story=init();story.active=true;story.node='snack';story.location='home';story.facts={...story.facts,mapOwner:'xiaoman',chalkOwner:'table',boatRole:'playerHelm',boatShared:true,kiteUntangled:true,kiteChoice:choice,kiteFate:choice,ribbonOwner:'bell',promise:'cityMap',promiseChoice:'cityMap'};
    s.setState({story,inReach:true,dialogueOpen:false});window.__MUSIC_UNIVERSE_E2E__.setPlayerTransform([0,.8,1],Math.PI);
  },choice);
  for(const fate of ['tethered','packed']){
    await setFixture(fate);await page.waitForTimeout(250);
    await page.waitForFunction(()=>window.__MUSIC_UNIVERSE_WORLD_E2E__.getSnapshot().afternoonNarrative.inReach);
    await page.locator('canvas').focus();await page.keyboard.press('KeyE');
    await page.waitForFunction(()=>window.__MUSIC_UNIVERSE_WORLD_E2E__.getSnapshot().afternoonNarrative.node==='end');
    await page.waitForTimeout(4200);
    await page.keyboard.press('KeyF');
    await page.getByRole('region',{name:'这个下午留下的事'}).waitFor();
    await page.keyboard.press('KeyF');
    await page.waitForTimeout(1200);
    const state=await page.evaluate(async()=>{const u=performance.getEntriesByType('resource').find(e=>new URL(e.name).pathname==='/src/state/useAfternoonStoryStore.ts').name;const {useAfternoonStoryStore:s}=await import(u);return{node:s.getState().story.node,position:window.__MUSIC_UNIVERSE_E2E__.getPlayerPosition()};});
    check(`${fate}: deliberate sit reaches ending`,state.node==='end');check(`${fate}: player reaches table`,Math.hypot(state.position[0]+5.1,state.position[2]-5.35)<.65);
    await page.screenshot({path:`output/playwright/ending-${fate}.png`});await page.getByRole('button',{name:'在这里再待一会儿',exact:true}).click();check('ending summary can be dismissed',await page.getByRole('region',{name:'这个下午留下的事'}).count()===0);await page.screenshot({path:`output/playwright/ending-${fate}-world.png`});
  }
  await page.getByRole('button',{name:'重走这个下午',exact:true}).click();
  await page.locator('.echo-dial').waitFor();await page.keyboard.press('KeyF');
  check('restart releases ending camera and placement',(await page.getByRole('complementary',{name:'今天的约定'}).innerText()).includes('家门'));
  check('no runtime exceptions',errors.length===0);const report={checks,errors};const download=page.waitForEvent('download');await page.evaluate(report=>{const u=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='afternoon-ending-browser.json';a.click();},report);await(await download).saveAs('output/playwright/afternoon-ending-browser.json');return report;
}
