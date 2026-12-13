async page=>{
  const result=await page.evaluate(async()=>{
    const {AfternoonSoundEngine}=await import('/src/audio/AfternoonSoundEngine.ts');
    const results=[];
    for(const kind of ['bell','paper','water','rope']){
      const context=new OfflineAudioContext(1,44100*2,44100),engine=new AfternoonSoundEngine(context);
      engine.setVolume(.7);
      if(kind==='water'||kind==='rope')engine.continuous(kind,1);else engine.play(kind);
      const rendered=await context.startRendering(),data=rendered.getChannelData(0);
      let peak=0,sum=0;for(const n of data){peak=Math.max(peak,Math.abs(n));sum+=n*n;}
      results.push({kind,peak,rms:Math.sqrt(sum/data.length),passed:peak>.003&&peak<.2});
    }
    const context=new OfflineAudioContext(1,44100,44100),engine=new AfternoonSoundEngine(context);engine.setVolume(0);engine.play('bell');
    const muted=await context.startRendering();results.push({kind:'muted-bell',passed:muted.getChannelData(0).every(n=>n===0)});
    return results;
  });
  const download=page.waitForEvent('download');await page.evaluate(result=>{const u=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='afternoon-sound-render.json';a.click();},result);await(await download).saveAs('output/playwright/afternoon-sound-render.json');
  if(result.some(r=>!r.passed))throw new Error(JSON.stringify(result));return result;
}
