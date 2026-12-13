async page=>{
  const checks=[],errors=[];const check=(name,ok)=>{checks.push({name,passed:Boolean(ok)});if(!ok)throw new Error(name);};page.on('pageerror',e=>errors.push(e.message));
  await page.setViewportSize({width:1280,height:800});await page.getByRole('button',{name:'开始这个下午',exact:true}).click();await page.locator('.echo-dial').waitFor();await page.keyboard.press('KeyF');await page.getByRole('complementary',{name:'今天的约定'}).waitFor();
  await page.evaluate(async()=>{
    const url=performance.getEntriesByType('resource').find(e=>new URL(e.name).pathname==='/src/state/useAfternoonStoryStore.ts').name;
    const {useAfternoonStoryStore:s}=await import(url);s.setState(v=>({story:{...v.story,active:true,node:'promise-action',location:'home',facts:{...v.story.facts,mapOwner:'player',chalkOwner:'player',promiseChoice:'cityMap',boatShared:true,kiteUntangled:true,kiteFate:'packed',ribbonOwner:'bell'}},inReach:true,dialogueOpen:false}));
    window.__MUSIC_UNIVERSE_E2E__.setPlayerTransform([0,.8,0],0);
  });
  const get=()=>page.evaluate(()=>window.__MUSIC_UNIVERSE_WORLD_E2E__.getSnapshot());
  await page.waitForTimeout(250);await page.keyboard.press('KeyE');
  await page.keyboard.down('Space');try{for(let i=0;i<200&&(await get()).afternoonNarrative.hands.progress<.86;i++)await page.waitForTimeout(50);}finally{await page.keyboard.up('Space');}
  let s=await get();check('paper lifts before the promise is committed',s.afternoonNarrative.hands.progress>.7&&s.afternoonNarrative.facts.promise==='unset');
  check('exactly one paper is in the handoff',s.visuals.afternoonDeparture.mapHolders.join()==='afternoon-map-in-handoff');
  await page.keyboard.press('Escape');const paused=(await get()).afternoonNarrative.hands.progress;await page.waitForTimeout(200);
  check('pause preserves return pose and input progress',(await get()).afternoonNarrative.hands.progress===paused);
  await page.screenshot({path:'output/playwright/map-return-arc.png'});await page.keyboard.press('KeyE');
  await page.keyboard.down('Space');try{for(let i=0;i<150&&(await get()).afternoonNarrative.hands.mode==='working';i++)await page.waitForTimeout(60);}finally{await page.keyboard.up('Space');}
  s=await get();check('receiver actually contacts paper before release',s.afternoonNarrative.hands.mode==='confirm'&&s.visuals.afternoonContacts.contacts.length===1&&s.visuals.afternoonContacts.contacts[0].error<.09);
  const before=s.visuals.afternoonDeparture;await page.screenshot({path:'output/playwright/map-return-received.png'});await page.keyboard.press('KeyE');await page.waitForTimeout(80);s=await get();
  const after=s.visuals.afternoonDeparture;
  check('explicit release commits the promise and sole receiver ownership',s.afternoonNarrative.facts.promise==='cityMap'&&after.mapHolders.join()==='afternoon-map-held-by-xiaoman');
  check('handheld paper matches handoff size',after.mapScale.every((n,i)=>Math.abs(n-before.mapScale[i])<.005));
  check('paper stays continuous at the receiver',Math.hypot(...after.mapPosition.map((n,i)=>n-before.mapPosition[i]))<.12);
  await page.waitForTimeout(700);check('receiver waits beside the table after accepting paper',Math.hypot(...(await get()).visuals.afternoonDeparture.mapPosition.map((n,i)=>n-after.mapPosition[i]))<.12);
  check('chalk remains single after being set down',after.chalkCount===1);await page.screenshot({path:'output/playwright/map-return-kept.png'});
  await page.getByRole('button',{name:'重走这个下午',exact:true}).click();await page.waitForTimeout(150);
  check('restart restores the map to luggage',(await get()).visuals.afternoonDeparture.mapHolders.join()==='afternoon-map-at-luggage');
  check('no page exceptions',errors.length===0);
  const report={checks,errors,before,after};const download=page.waitForEvent('download');await page.evaluate(report=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));a.download='afternoon-map-return.json';a.click();},report);await(await download).saveAs('output/playwright/afternoon-map-return.json');return {checks:checks.length,errors};
}
