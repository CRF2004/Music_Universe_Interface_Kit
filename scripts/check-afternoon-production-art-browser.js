async page => {
  const checks=[],errors=[]; const check=(name,ok)=>{checks.push({name,passed:Boolean(ok)});if(!ok)throw new Error(name);};
  page.on('pageerror',error=>errors.push(error.message));
  await page.setViewportSize({width:1280,height:800});
  await page.getByRole('button',{name:'开始这个下午',exact:true}).click();await page.locator('.echo-dial').waitFor();await page.keyboard.press('KeyF');
  await page.getByRole('complementary',{name:'今天的约定'}).waitFor();
  const assets=await page.evaluate(async()=>{
    const manifest=await(await fetch('/assets/generated/asset-manifest.json')).json();
    const ids=['player','xiaoman','grandfather','kite-foldable','paper-boat','paddle','spool','ribbon','map','bench','luggage','kite-tree','flower-bed','wind-wheel','meadow'];
    const result=[];
    for(const id of ids){const asset=manifest.assets.find(a=>a.id===`afternoon-${id}`);if(!asset){result.push({id,ok:false});continue;}const response=await fetch('/'+asset.url);const buffer=await response.arrayBuffer();const view=new DataView(buffer);const json=JSON.parse(new TextDecoder().decode(buffer.slice(20,20+view.getUint32(12,true))));const names=json.nodes?.map(n=>n.name)||[];const required=id==='kite-foldable'?['left-paper','right-paper']:['player','xiaoman','grandfather'].includes(id)?['head','torso','left-arm','right-arm','left-forearm','right-forearm','left-leg','right-leg','left-shin','right-shin']:[];result.push({id,ok:response.ok,bytes:buffer.byteLength,joints:required.every(name=>names.includes(name))});}
    return result;
  });
  for(const asset of assets){check(`${asset.id} optimized binary loads`,asset.ok);check(`${asset.id} articulation preserved`,asset.joints);}
  await page.waitForTimeout(900);await page.screenshot({path:'output/playwright/production-home.png'});
  await page.keyboard.press('KeyE');await page.getByRole('dialog',{name:'人物对话'}).waitFor();await page.screenshot({path:'output/playwright/production-home-dialogue.png'});await page.keyboard.press('Escape');
  for(const [name,degrees] of [['bench',30],['flowers',75],['creek',140],['kite',210],['ridge',285],['home-return',355]]){
    await page.evaluate(degrees=>{const a=degrees*Math.PI/180;window.__MUSIC_UNIVERSE_E2E__.setPlayerTransform([0,61*Math.cos(a)-60,-61*Math.sin(a)],0);},degrees);
    await page.waitForTimeout(1100);await page.screenshot({path:`output/playwright/production-${name}.png`});
  }
  check('no runtime exceptions',errors.length===0);
  const report={checks,assets,errors};const download=page.waitForEvent('download');await page.evaluate(report=>{const u=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='afternoon-production-art.json';a.click();},report);await(await download).saveAs('output/playwright/afternoon-production-art.json');return report;
}
