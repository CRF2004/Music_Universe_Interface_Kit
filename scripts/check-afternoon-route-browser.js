async page => {
  const errors = [], checks = [], samples = [];
  page.on('pageerror', error => errors.push(error.message));
  const check = (name, ok) => { checks.push({name, passed: Boolean(ok)}); if (!ok) throw new Error(name); };
  const held = new Set();
  const started = Date.now();
  await page.locator('canvas').focus();
  try {
    for (let angle = 5; angle <= 360; angle += 5) {
      let arrived = false;
      for (let tick = 0; tick < 30; tick++) {
        const result = await page.evaluate(degrees => {
          const e = window.__MUSIC_UNIVERSE_E2E__, p = e.getPlayerPosition(), up = e.groundUp;
          const a = degrees * Math.PI / 180, target = [0, 60 * Math.cos(a) - 60, -60 * Math.sin(a)];
          const dot = (a,b) => a.reduce((sum,n,i) => sum+n*b[i],0);
          const norm = a => {const l=Math.hypot(...a);return a.map(n=>n/(l || 1));};
          const [x,y,z,w] = e.cameraQuaternion;
          let f = [-2*(x*z+y*w), -2*(y*z-x*w), -1+2*(x*x+y*y)];
          f=norm(f.map((n,i)=>n-up[i]*dot(f,up)));
          const right=[f[1]*up[2]-f[2]*up[1], f[2]*up[0]-f[0]*up[2], f[0]*up[1]-f[1]*up[0]];
          let v=target.map((n,i)=>n-p[i]); const distance=Math.hypot(...v);
          v=norm(v.map((n,i)=>n-up[i]*dot(v,up)));
          const forward=dot(v,f), side=dot(v,right), keys=[];
          if (Math.abs(forward)>.38) keys.push(forward>0?'w':'s');
          if (Math.abs(side)>.38) keys.push(side>0?'d':'a');
          return {distance,keys,position:p,grounded:e.grounded,up};
        },angle);
        if (result.distance < 2.4) { arrived=true; break; }
        for (const key of [...held]) if (!result.keys.includes(key)) {await page.keyboard.up(key);held.delete(key);}
        for (const key of result.keys) if (!held.has(key)) {await page.keyboard.down(key);held.add(key);}
        await page.waitForTimeout(180);
      }
      check(`walk to ${angle} degrees`,arrived);
      if ([140,180,210,285,330,360].includes(angle)) {
        for (const key of held) await page.keyboard.up(key); held.clear();
        samples.push(await page.evaluate(() => ({position:window.__MUSIC_UNIVERSE_E2E__.getPlayerPosition(),grounded:window.__MUSIC_UNIVERSE_E2E__.grounded,objective:document.querySelector('[aria-label="Study journey objective"]')?.textContent})));
        await page.screenshot({path:`output/playwright/afternoon-${angle}.png`});
      }
    }
  } finally {for (const key of held) await page.keyboard.up(key);}
  check('complete loop recognized at original home',(await page.getByLabel('Study journey objective').textContent()).includes('整圈走通'));
  check('no runtime errors',errors.length===0);
  const report={checks,errors,samples,routeSeconds:(Date.now()-started)/1000};
  const download=page.waitForEvent('download');
  await page.evaluate(report=>{const u=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'})); const a=document.createElement('a');a.href=u;a.download='afternoon-report.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);},report);
  await (await download).saveAs('output/playwright/afternoon-report.json');
  return report;
}
