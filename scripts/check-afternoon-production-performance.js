async page => {
  await page.setViewportSize({width:1280,height:800});
  await page.getByRole('button',{name:'开始这个下午',exact:true}).click();await page.locator('.echo-dial').waitFor();await page.keyboard.press('KeyF');
  await page.getByRole('complementary',{name:'今天的约定'}).waitFor();
  await page.waitForTimeout(4000);
  const raf = await page.evaluate(()=>new Promise(resolve=>{
    const samples=[];const start=performance.now();let previous=start;
    const tick=now=>{const delta=now-previous;previous=now;if(delta>0)samples.push(delta);if(now-start<35000){requestAnimationFrame(tick);return;}samples.sort((a,b)=>a-b);resolve({frames:samples.length,medianMs:samples[Math.floor(samples.length*.5)],p99Ms:samples[Math.floor(samples.length*.99)]});};requestAnimationFrame(tick);
  }));
  const telemetry=await page.evaluate(()=>({performance:window.__MUSIC_UNIVERSE_PERFORMANCE_E2E__,visibility:document.visibilityState,userAgent:navigator.userAgent}));
  const report={url:page.url(),viewport:[1280,800],raf,...telemetry};
  const download=page.waitForEvent('download');await page.evaluate(report=>{const u=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='afternoon-production-performance.json';a.click();},report);await(await download).saveAs('output/playwright/afternoon-production-performance.json');return report;
}
