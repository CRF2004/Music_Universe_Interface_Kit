async page => {
  const checks=[],errors=[];
  const check=(name,ok)=>{checks.push({name,passed:Boolean(ok)});if(!ok)throw new Error(name);};
  page.on('pageerror',e=>errors.push(e.message));
  const read=()=>page.evaluate(async()=>{
    const url=performance.getEntriesByType('resource').find(e=>new URL(e.name).pathname==='/src/state/useAfternoonStoryStore.ts').name;
    const {useAfternoonStoryStore:s}=await import(url);
    return {...s.getState().story,near:s.getState().discoveryNear,visual:window.__MUSIC_UNIVERSE_WORLD_E2E__.getSnapshot().visuals.afternoonDeparture};
  });
  const at=async(angle,lateral)=>{
    await page.evaluate(({angle,lateral})=>{
      const a=angle*Math.PI/180,lat=lateral/60,r=60.8;
      window.__MUSIC_UNIVERSE_E2E__.setPlayerTransform([r*Math.sin(lat),r*Math.cos(lat)*Math.cos(a)-60,-r*Math.cos(lat)*Math.sin(a)],0);
      window.dispatchEvent(new Event('focus'));
    },{angle,lateral});
    await page.waitForTimeout(350);
  };
  const walkTo=async(angle,lateral)=>{
    const held=new Set();let arrived=false;
    try {
      for(let i=0;i<100;i++){
        const result=await page.evaluate(({angle,lateral})=>{
          const e=window.__MUSIC_UNIVERSE_E2E__,p=e.getPlayerPosition(),up=e.groundUp;
          const a=angle*Math.PI/180,lat=lateral/60,r=60.8,target=[r*Math.sin(lat),r*Math.cos(lat)*Math.cos(a)-60,-r*Math.cos(lat)*Math.sin(a)];
          const dot=(a,b)=>a.reduce((sum,n,i)=>sum+n*b[i],0),norm=a=>{const l=Math.hypot(...a);return a.map(n=>n/(l||1));};
          const [x,y,z,w]=e.cameraQuaternion;let f=[-2*(x*z+y*w),-2*(y*z-x*w),-1+2*(x*x+y*y)];f=norm(f.map((n,i)=>n-up[i]*dot(f,up)));
          const right=[f[1]*up[2]-f[2]*up[1],f[2]*up[0]-f[0]*up[2],f[0]*up[1]-f[1]*up[0]];
          let v=target.map((n,i)=>n-p[i]),distance=Math.hypot(...v);v=norm(v.map((n,i)=>n-up[i]*dot(v,up)));const forward=dot(v,f),side=dot(v,right),keys=[];
          if(Math.abs(forward)>.38)keys.push(forward>0?'w':'s');if(Math.abs(side)>.38)keys.push(side>0?'d':'a');return{keys,distance};
        },{angle,lateral});
        if(result.distance<1.5){arrived=true;break;}
        for(const k of held)if(!result.keys.includes(k)){await page.keyboard.up(k);held.delete(k);}
        for(const k of result.keys)if(!held.has(k)){await page.keyboard.down(k);held.add(k);}
        await page.waitForTimeout(100);
      }
    } finally {for(const k of held)await page.keyboard.up(k);}
    check('home wheel can be reached with actual WASD outside house collision',arrived);await page.waitForTimeout(150);
  };
  await page.setViewportSize({width:1280,height:800});
  await page.getByRole('button',{name:'开始这个下午',exact:true}).click();await page.locator('.echo-dial').waitFor();await page.keyboard.press('KeyF');
  await page.getByRole('complementary',{name:'今天的约定'}).waitFor();
  await page.waitForTimeout(500);
  check('initial map and wheel each have one home location',(await read()).visual.mapHolders.join()==='afternoon-map-at-luggage'&&(await read()).visual.wheelHolders.join()==='afternoon-windwheel-at-home');
  await page.keyboard.press('KeyE');
  const dialog=page.getByRole('dialog',{name:'人物对话'});await dialog.waitFor();
  while(await dialog.getByRole('button',{name:/^继续\s+↵$/}).count())await dialog.getByRole('button',{name:/^继续\s+↵$/}).click();
  check('optional wheel cannot steal the introduction',(await read()).node==='greeting'&&(await read()).near===null);
  await dialog.getByRole('button').filter({hasText:'说好今天一起的。'}).click();
  check('map pickup is an explicit world action',(await read()).facts.mapOwner==='luggage');
  await page.keyboard.press('KeyE');await page.waitForTimeout(300);
  check('E transfers exactly one map to the actual player hand',(await read()).facts.mapOwner==='player'&&(await read()).visual.mapHolders.join()==='afternoon-map-held-by-player');
  check('pickup does not start original music',(await read()).musicRequest===null);
  await walkTo(2,-2.6);check('nearby optional wheel gets its own prompt',(await read()).near==='take-wheel');
  await page.keyboard.press('KeyE');await page.waitForTimeout(150);
  check('E removes wheel from home and mounts it in the hand',(await read()).visual.wheelHolders.join()==='afternoon-windwheel-held-by-player');
  await page.screenshot({path:'output/playwright/departure-carried-props.png'});
  await at(75,2);await page.keyboard.press('KeyE');await page.waitForTimeout(180);
  check('E plants the single wheel in the garden',(await read()).visual.wheelHolders.join()==='afternoon-windwheel-in-garden'&&(await read()).departure.wind==='idle');
  await page.keyboard.press('KeyE');await page.waitForTimeout(350);
  let s=await read();check('turning base starts a short visible wind response',s.departure.wind==='waiting'&&s.visual.wheelBearing<-.5&&s.visual.wheelRotor>0);
  await page.evaluate(()=>window.dispatchEvent(new Event('blur')));await page.waitForTimeout(100);
  const paused=(await read()).departure.windSeconds;await page.waitForTimeout(350);
  check('lost focus freezes wind and releases action',(await read()).departure.windSeconds===paused&&(await read()).near===null);
  await page.evaluate(()=>window.dispatchEvent(new Event('focus')));await page.waitForTimeout(100);
  await page.getByRole('button',{name:'操作',exact:true}).click();await page.waitForTimeout(100);
  const helped=(await read()).departure.windSeconds;await page.waitForTimeout(250);
  check('help also pauses optional work',(await read()).departure.windSeconds===helped);
  await page.keyboard.press('Escape');await page.waitForTimeout(100);
  await at(90,0);const away=(await read()).departure.windSeconds;await page.waitForTimeout(350);
  check('walking away keeps partial wind response',(await read()).departure.windSeconds===away);
  await at(75,2);await page.waitForTimeout(2800);
  check('natural short wind completes after returning without another click',(await read()).departure.wind==='read');
  await page.setViewportSize({width:800,height:720});
  check('wind optional response leaves original cue untouched',(await read()).musicRequest===null&&(await read()).node==='departure');
  await page.screenshot({path:'output/playwright/departure-read-wind-narrow.png'});
  await page.getByText('回看',{exact:true}).click();
  check('wind direction stays available in journal',await page.getByText('风车朝溪边转起来了。沿浅色小路往前，小满在两个桥洞旁等你。',{exact:true}).count()>=1);
  await page.getByText('回看',{exact:true}).click();
  await page.getByRole('button',{name:'重走这个下午',exact:true}).click();await page.waitForTimeout(350);
  s=await read();check('restart returns all props and clears response',s.facts.mapOwner==='luggage'&&s.departure.wind==='idle'&&s.visual.mapHolders.join()==='afternoon-map-at-luggage'&&s.visual.wheelHolders.join()==='afternoon-windwheel-at-home');
  // Natural wind path: fixture only prepares story/location, actual E performs each prop action.
  await page.evaluate(async()=>{
    const url=performance.getEntriesByType('resource').find(e=>new URL(e.name).pathname==='/src/state/useAfternoonStoryStore.ts').name;
    const {useAfternoonStoryStore:s}=await import(url);
    s.setState(v=>({story:{...v.story,node:'departure',facts:{...v.story.facts,mapOwner:'player',chalkOwner:'player'}}}));
  });
  await at(2,-2.6);await page.keyboard.press('KeyE');await at(75,2);await page.keyboard.press('KeyE');await page.waitForTimeout(120);
  await page.getByRole('button',{name:'轻量模式',exact:true}).click();
  await page.keyboard.press('KeyE');await page.waitForTimeout(100);
  await page.keyboard.press('KeyE');await page.waitForTimeout(180);
  check('waiting has a direct accessible alternative in reduced mode',(await read()).departure.wind==='read');
  await page.getByRole('button',{name:'轻量模式',exact:true}).click();
  await page.setViewportSize({width:1280,height:800});await page.screenshot({path:'output/playwright/departure-read-wind.png'});
  check('no runtime exceptions',errors.length===0);
  const report={checks,errors};const download=page.waitForEvent('download');
  await page.evaluate(report=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));a.download='afternoon-departure-browser.json';a.click();},report);
  await(await download).saveAs('output/playwright/afternoon-departure-browser.json');return report;
}
