export default async page => {
  const checks=[],errors=[],samples=[];const check=(name,ok)=>{checks.push({name,passed:Boolean(ok)});if(!ok)throw new Error(name);};page.on('pageerror',e=>errors.push(e.message));
  const get=()=>page.evaluate(async()=>{const u=performance.getEntriesByType('resource').find(e=>new URL(e.name).pathname==='/src/state/useAfternoonStoryStore.ts').name;const {useAfternoonStoryStore:s}=await import(u);return {...s.getState().story,contacts:window.__MUSIC_UNIVERSE_WORLD_E2E__.getSnapshot().visuals.afternoonContacts};});
  const fixture=async(node,choice='tethered',role='playerHelm',promise='cityMap')=>{
    await page.waitForFunction(()=>Boolean(window.__MUSIC_UNIVERSE_E2E__));
    await page.evaluate(async({node,choice,role,promise})=>{
      const url=path=>performance.getEntriesByType('resource').find(e=>new URL(e.name).pathname===path).name;
      const {useAfternoonStoryStore:s}=await import(url('/src/state/useAfternoonStoryStore.ts'));const {initialAfternoonStory:init}=await import(url('/src/project/afternoonStory.ts'));
      const home=['bell','promise-action'].includes(node),story=init();story.active=true;story.node=node;story.location=home?'home':'kite';story.facts={...story.facts,mapOwner:'xiaoman',chalkOwner:'player',boatShared:true,boatRole:role,kiteChoice:choice,promiseChoice:promise,ribbonOwner:home?'player':'kite',kiteUntangled:node!=='untangle'};
      s.setState({story,inReach:true,dialogueOpen:false});const a=(home?0:210)*Math.PI/180;window.__MUSIC_UNIVERSE_E2E__.setPlayerTransform([0,61*Math.cos(a)-60,-61*Math.sin(a)],0);
    },{node,choice,role,promise});
    await page.waitForTimeout(250);
    await page.waitForFunction(()=>window.__MUSIC_UNIVERSE_WORLD_E2E__.getSnapshot().afternoonNarrative.inReach);
    await page.locator('canvas').focus();await page.keyboard.press('KeyE');await page.getByRole('region',{name:'共同动作'}).waitFor();
  };
  const work=async()=>{await page.keyboard.down('Space');try{for(let i=0;i<160&&(await get()).hands.mode==='working';i++)await page.waitForTimeout(80);}finally{await page.keyboard.up('Space');}check('work reaches confirmation',(await get()).hands.mode==='confirm');};
  await page.setViewportSize({width:1280,height:800});await page.getByRole('button',{name:'开始这个下午',exact:true}).click();await page.locator('.echo-dial').waitFor();await page.keyboard.press('KeyF');await page.getByRole('complementary',{name:'今天的约定'}).waitFor();
  await fixture('untangle');await page.waitForTimeout(300);check('starting does not silently latch an action',(await get()).hands.progress===0&&!(await get()).hands.latched);
  await page.waitForFunction(()=>{const c=window.__MUSIC_UNIVERSE_WORLD_E2E__.getSnapshot().visuals.afternoonContacts;return c.expected===2&&c.contacts.length===2&&c.contacts.every(p=>p.error<.09);});
  await page.keyboard.down('Space');await page.waitForTimeout(700);await page.keyboard.up('Space');
  const partial=(await get()).hands.progress;check('line work needs held input',partial>0&&partial<1);
  await page.keyboard.press('Escape');await page.waitForTimeout(300);check('escape keeps partial line work',(await get()).hands.progress===partial&&(await get()).hands.mode==='paused');
  await page.keyboard.press('KeyE');await page.keyboard.press('KeyE');check('single key enables hold alternative',(await get()).hands.latched);
  await page.waitForTimeout(300);await page.evaluate(()=>window.dispatchEvent(new Event('blur')));check('lost focus clears continuous action',(await get()).hands.mode==='paused'&&!(await get()).hands.latched);
  await page.keyboard.press('KeyE');await work();check('completed work does not yet choose outcome',(await get()).node==='untangle'&&!(await get()).facts.kiteUntangled);
  check('both palms reach the actual untangle contacts',(await get()).contacts.contacts.length===2&&(await get()).contacts.contacts.every(c=>c.error<.09));
  samples.push({phase:'untangle-player-branch',...(await get()).contacts});
  await page.screenshot({path:'output/playwright/hands-untangle.png'});await page.keyboard.press('KeyE');check('catching kite confirms release',(await get()).node==='ribbon'&&(await get()).facts.kiteUntangled);
  await page.keyboard.press('KeyE');await work();
  check('ribbon removal keeps two player palms and supporting child palm at their targets',(await get()).contacts.contacts.length===3&&(await get()).contacts.contacts.every(c=>c.error<.09));
  samples.push({phase:'ribbon-removal',...(await get()).contacts});await page.screenshot({path:'output/playwright/hands-ribbon.png'});
  await page.keyboard.press('KeyE');check('borrowed tail transfers once',(await get()).facts.ribbonOwner==='player'&&(await get()).node==='kite-choice');
  await fixture('untangle','tethered','xiaomanHelm');await work();
  check('reversed cooperation role also reaches both actual contacts',(await get()).contacts.contacts.length===2&&(await get()).contacts.contacts.every(c=>c.error<.09));
  samples.push({phase:'untangle-child-branch',...(await get()).contacts});
  await page.screenshot({path:'output/playwright/hands-untangle-reversed.png'});
  for(const choice of ['tethered','packed']){
    await fixture('kite-action',choice);if(choice==='tethered'){await page.keyboard.down('Space');await page.waitForTimeout(1600);await page.keyboard.up('Space');check('wind comes before line payout',(await get()).hands.progress===0);await page.screenshot({path:'output/playwright/hands-wait-wind.png'});}
    await work();
    check(`${choice} palms stay on the actual work targets`,(await get()).contacts.contacts.length===(choice==='packed'?2:1)&&(await get()).contacts.contacts.every(c=>c.error<.09));
    samples.push({phase:choice,...(await get()).contacts});
    await page.screenshot({path:`output/playwright/hands-${choice}.png`});check(`${choice} still awaits fixing or handoff`,(await get()).facts.kiteFate==='unset');await page.keyboard.press('KeyE');check(`${choice} confirms chosen fate`,(await get()).facts.kiteFate===choice&&(await get()).node==='kite-done');
    if(choice==='packed'){await page.waitForTimeout(600);check('carried paper grip stays at Xiaoman actual palm',(await get()).contacts.contacts.length===1&&(await get()).contacts.contacts[0].error<.09);samples.push({phase:'carried-paper',...(await get()).contacts});await page.screenshot({path:'output/playwright/hands-packed-carry.png'});}
  }
  await fixture('bell');
  await page.waitForFunction(()=>{const c=window.__MUSIC_UNIVERSE_WORLD_E2E__.getSnapshot().visuals.afternoonContacts;return c.expected===4&&c.contacts.length===4&&c.contacts.every(p=>p.error<.09);});
  check('three people reach four actual bell contacts',(await get()).contacts.contacts.length===4&&(await get()).contacts.contacts.every(c=>c.error<.09));
  await work();samples.push({phase:'home-bell',...(await get()).contacts});await page.screenshot({path:'output/playwright/hands-bell.png'});await page.keyboard.press('KeyE');check('tying returns the sole ribbon',(await get()).facts.ribbonOwner==='bell'&&(await get()).node==='promise');
  await fixture('promise-action');await page.keyboard.down('Space');
  try{for(let i=0;i<180&&(await get()).hands.progress<.76;i++)await page.waitForTimeout(60);}finally{await page.keyboard.up('Space');}
  check('finished drawing lifts the same map before release',(await get()).hands.progress>.7&&(await get()).facts.promise==='unset');
  await page.keyboard.press('Escape');const returnPaused=(await get()).hands.progress;await page.waitForTimeout(200);
  check('map handoff pauses without committing the promise',(await get()).hands.progress===returnPaused&&(await get()).hands.mode==='paused'&&(await get()).facts.promise==='unset');
  await page.screenshot({path:'output/playwright/hands-map-handoff.png'});await page.keyboard.press('KeyE');await work();
  check('receiver palm reaches the map before release',(await get()).contacts.contacts.length===1&&(await get()).contacts.contacts.every(c=>c.error<.09));
  samples.push({phase:'promise-drawing',...(await get()).contacts});await page.screenshot({path:'output/playwright/hands-promise-drawing.png'});
  const mapBefore=await page.evaluate(()=>window.__MUSIC_UNIVERSE_WORLD_E2E__.getSnapshot().visuals.afternoonDeparture);
  check('one map moves through the actual handoff',JSON.stringify(mapBefore.mapHolders)===JSON.stringify(['afternoon-map-in-handoff']));
  await page.keyboard.press('KeyE');check('drawing needs work and handback',(await get()).facts.promise==='cityMap'&&(await get()).node==='snack');
  await page.waitForTimeout(60);const mapAfter=await page.evaluate(()=>window.__MUSIC_UNIVERSE_WORLD_E2E__.getSnapshot().visuals.afternoonDeparture);
  await page.evaluate(value=>{window.__MAP_HANDOFF_DIAGNOSTIC__=value;},{mapBefore,mapAfter});
  check('release retains one map at receiver palm without a size pop',mapAfter.mapHolders.join()==='afternoon-map-held-by-xiaoman'&&mapAfter.mapScale.every((n,i)=>Math.abs(n-mapBefore.mapScale[i])<.005)&&Math.hypot(...mapAfter.mapPosition.map((n,i)=>n-mapBefore.mapPosition[i]))<.35);
  await page.screenshot({path:'output/playwright/hands-map-returned.png'});
  await fixture('promise-action','tethered','playerHelm','newTrail');
  await page.waitForFunction(()=>{const c=window.__MUSIC_UNIVERSE_WORLD_E2E__.getSnapshot().visuals.afternoonContacts;return c.expected===2&&c.contacts.length===2&&c.contacts.every(p=>p.error<.09);});
  check('offering and receiving palms meet one actual chalk',await page.evaluate(()=>window.__MUSIC_UNIVERSE_WORLD_E2E__.getSnapshot().visuals.afternoonDeparture.chalkCount===1));
  await page.waitForTimeout(500);
  samples.push({phase:'trail-offer',...(await get()).contacts});await page.screenshot({path:'output/playwright/hands-trail-offer.png'});
  await page.getByRole('button',{name:'轻量模式',exact:true}).click();
  await page.keyboard.down('Space');
  try{for(let i=0;i<80&&(await get()).hands.progress<.2;i++)await page.waitForTimeout(40);}finally{await page.keyboard.up('Space');}
  await page.keyboard.press('Escape');const trailPaused=(await get()).hands.progress;await page.waitForTimeout(250);
  check('pausing the chalk handoff preserves progress and one chalk',(await get()).hands.mode==='paused'&&(await get()).hands.progress===trailPaused&&await page.evaluate(()=>window.__MUSIC_UNIVERSE_WORLD_E2E__.getSnapshot().visuals.afternoonDeparture.chalkCount===1));
  await page.keyboard.press('KeyE');
  await work();
  check('crouched child drawing palm reaches ground chalk',(await get()).contacts.contacts.length===1&&(await get()).contacts.contacts[0].error<.09);
  check('drawing keeps one chalk before explicit handoff',await page.evaluate(()=>window.__MUSIC_UNIVERSE_WORLD_E2E__.getSnapshot().visuals.afternoonDeparture.chalkCount===1)&&(await get()).facts.chalkOwner==='player');
  samples.push({phase:'trail-drawing',...(await get()).contacts});await page.screenshot({path:'output/playwright/hands-trail-drawing.png'});
  await page.setViewportSize({width:800,height:720});await page.waitForTimeout(250);
  check('narrow layout keeps confirmation visible beside the drawing',await page.getByRole('button',{name:'E 让小满收好粉笔，一起吃点心',exact:true}).isVisible());
  await page.screenshot({path:'output/playwright/hands-trail-drawing-narrow.png'});await page.setViewportSize({width:1280,height:800});
  await page.keyboard.press('KeyE');await page.waitForTimeout(150);
  check('confirmation commits new trail and gives chalk to Xiaoman',(await get()).facts.promise==='newTrail'&&(await get()).facts.chalkOwner==='xiaoman');
  check('confirmed handoff retains exactly one chalk',await page.evaluate(()=>window.__MUSIC_UNIVERSE_WORLD_E2E__.getSnapshot().visuals.afternoonDeparture.chalkCount===1));
  await page.waitForTimeout(1000);await page.screenshot({path:'output/playwright/hands-trail-kept.png'});
  await page.getByRole('button',{name:'轻量模式',exact:true}).click();
  await page.getByRole('button',{name:'重走这个下午',exact:true}).click();check('restart releases shared action',(await get()).hands.mode==='idle'&&(await get()).hands.progress===0);
  check('no page exceptions',errors.length===0);const report={checks,errors,samples};const download=page.waitForEvent('download');await page.evaluate(report=>{const u=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='afternoon-hands-browser.json';a.click();},report);await(await download).saveAs('output/playwright/afternoon-hands-browser.json');return report;
}
