async page=>{
  const checks=[],errors=[],expectedAssetErrors=[],blocked=new Set();const check=(name,ok)=>{checks.push({name,passed:Boolean(ok)});if(!ok)throw new Error(name);};
  page.on('pageerror',e=>{if([...blocked].some(path=>e.message===`Could not load ${path}: Failed to fetch`))expectedAssetErrors.push(e.message);else errors.push(e.message);});
  await page.route(/afternoon-(player|xiaoman|grandfather).*\.glb/,route=>{blocked.add(new URL(route.request().url()).pathname);return route.abort();});
  await page.goto('http://127.0.0.1:4176/?study=coastal&play=afternoon-whitebox&story=rehearsal&e2e=1&revision=contact-recovery');
  await page.setViewportSize({width:1280,height:800});
  await page.getByRole('button',{name:'开始这个下午',exact:true}).click();await page.locator('.echo-dial').waitFor();await page.keyboard.press('KeyF');
  await page.getByRole('complementary',{name:'今天的约定'}).waitFor();
  await page.waitForFunction(()=>Boolean(window.__MUSIC_UNIVERSE_E2E__));
  const read=()=>page.evaluate(async()=>{
    const url=performance.getEntriesByType('resource').find(e=>new URL(e.name).pathname==='/src/state/useAfternoonStoryStore.ts').name;
    const {useAfternoonStoryStore:s}=await import(url);return{...s.getState().story,contacts:window.__MUSIC_UNIVERSE_WORLD_E2E__.getSnapshot().visuals.afternoonContacts};
  });
  await page.evaluate(async()=>{
    const url=performance.getEntriesByType('resource').find(e=>new URL(e.name).pathname==='/src/state/useAfternoonStoryStore.ts').name;
    const {useAfternoonStoryStore:s}=await import(url);
    s.setState(v=>({story:{...v.story,active:true,node:'untangle',location:'kite',facts:{...v.story.facts,boatShared:true,boatRole:'playerHelm',mapOwner:'xiaoman',chalkOwner:'player'}},inReach:true,dialogueOpen:false}));
    const a=210*Math.PI/180;window.__MUSIC_UNIVERSE_E2E__.setPlayerTransform([0,61*Math.cos(a)-60,-61*Math.sin(a)],0);
  });
  await page.waitForTimeout(300);await page.keyboard.press('KeyE');
  await page.waitForFunction(()=>{const c=window.__MUSIC_UNIVERSE_WORLD_E2E__.getSnapshot().visuals.afternoonContacts;return c.expected===2&&c.contacts.length===2&&c.contacts.every(p=>p.error<.09);});
  check('failed characters retain actual contact palms',(await read()).contacts.contacts.every(c=>c.error<.09));
  check('failure appearance has an explicit local retry',await page.getByRole('button',{name:'重新载入你的形象',exact:true}).count()===1);
  await page.keyboard.down('Space');await page.waitForTimeout(700);await page.keyboard.up('Space');
  const before=await read();check('held input still progresses with failed model downloads',before.hands.progress>0&&before.hands.progress<1);
  await page.screenshot({path:'output/playwright/contact-fallback-working.png'});
  await page.unroute(/afternoon-(player|xiaoman|grandfather).*\.glb/);
  await page.getByRole('button',{name:'重新载入你的形象',exact:true}).click();
  await page.getByRole('button',{name:'重新载入你的形象',exact:true}).waitFor({state:'detached'});
  await page.waitForTimeout(500);const after=await read();
  check('retry loads original character without restarting story',after.node==='untangle'&&after.hands.progress===before.hands.progress&&after.facts.boatRole==='playerHelm');
  check('restored character keeps both contact targets',after.contacts.contacts.length===2&&after.contacts.contacts.every(c=>c.error<.09));
  await page.screenshot({path:'output/playwright/contact-fallback-recovered.png'});
  check('all three deliberately blocked model loads were observed',blocked.size===3&&expectedAssetErrors.length>=3);
  check('no unexpected runtime exceptions',errors.length===0);
  const report={checks,errors,expectedAssetErrors};const download=page.waitForEvent('download');
  await page.evaluate(report=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));a.download='afternoon-contact-recovery.json';a.click();},report);
  await(await download).saveAs('output/playwright/afternoon-contact-recovery.json');return report;
}
