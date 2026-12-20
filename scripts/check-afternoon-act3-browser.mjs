import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'
import sharp from 'sharp'
import { preview } from 'vite'
import { browserLaunchEnvironment, findBrowserExecutable } from './browser-regression-harness.mjs'

const output = process.argv[2] ?? 'output/playwright'
const server = await preview({ preview: { host: '127.0.0.1', port: 4195 } })
let browser
try {
  await mkdir(output, { recursive: true })
  browser = await chromium.launch({
    executablePath: await findBrowserExecutable('edge'),
    env: browserLaunchEnvironment(),
  })
  const page = await browser.newPage({ viewport: { width: 1440, height: 840 } })
  const errors = [], requests = []
  page.on('request', r => { if(!r.url().endsWith('/favicon.svg')) requests.push(r.url()) })
  page.on('pageerror', e => { console.log(e.message); errors.push(e.message) })
  page.on('console', m => {
    if (m.type() === 'error' || /autoplay.*blocked/i.test(m.text())) {
      console.log(m.text())
      errors.push(m.text())
    }
  })
  await page.addInitScript(()=>{
    const start=OscillatorNode.prototype.start, play=AudioBufferSourceNode.prototype.start
    const pitches=new WeakMap(), ramps=new WeakMap()
    const frequency=AudioParam.prototype.setValueAtTime
    const gain=AudioParam.prototype.linearRampToValueAtTime
    const connect=OscillatorNode.prototype.connect
    const envelopes=new WeakMap()
    AudioParam.prototype.setValueAtTime=function(value,...args){
      pitches.set(this,value)
      return frequency.call(this,value,...args)
    }
    AudioParam.prototype.linearRampToValueAtTime=function(value,at){
      ramps.set(this,at)
      return gain.call(this,value,at)
    }
    OscillatorNode.prototype.connect=function(target,...args){
      if(target instanceof GainNode)envelopes.set(this,target.gain)
      return connect.call(this,target,...args)
    }
    window.taps=[]
    window.phrases=[]
    window.latePiano=[]
    let input
    window.addEventListener('keydown',e=>{
      if(e.code==='Space' && document.activeElement?.getAttribute('aria-label')?.includes('溪石')){
        input={at:window.creek.currentTime,start:performance.now()}
      }
    },true)
    OscillatorNode.prototype.start=function(at){
      if(input){
        window.taps.push({scheduleMs:Math.max(0,at-this.context.currentTime)*1000,eventClockMs:(at-input.at)*1000,callbackMs:performance.now()-input.start,
          attackMs:(ramps.get(envelopes.get(this))-at)*1000,hz:pitches.get(this.frequency)})
        input=undefined
      }
      return start.apply(this,arguments)
    }
    AudioBufferSourceNode.prototype.start=function(at,offset,duration){
      if(this.loop)window.creek=this.context
      if(offset>=40 && offset<60)window.phrases.push({at,offset,duration})
      if(offset>186)window.latePiano.push(offset)
      return play.apply(this,arguments)
    }
  })
  const shot=name=>page.screenshot({path:output+'/'+name+'.png'})
  const base=server.resolvedUrls.local[0]
  const full=process.argv.includes('--full')
  const enter=async text=>{
    await page.waitForFunction(t=>document.activeElement?.textContent.includes(t) && document.activeElement.tagName==='BUTTON',text,{timeout:20000})
    await page.keyboard.press('Enter')
  }
  const line=text=>page.getByText(text).waitFor({timeout:22000})
  await page.goto(base+'?play='+(full?'afternoon-slice':'afternoon-act3'))
  await enter(full?'翻开地图':'走进木廊')
  const loaded=requests.length
  if(full){
    await line(/拖动木闸/)
    await page.keyboard.down('Space')
    await line(/闸已扣好/)
    await page.keyboard.up('Space')
    await page.waitForTimeout(5600)
    await shot('orbit')
    await page.waitForFunction(()=>performance.getEntriesByName('slice:arch-exit').length)
    await line(/快追/)
    await shot('01_act1_planet_beckon')
    await enter('继续过溪')
    await page.waitForTimeout(1350)
    await shot('crossing-start')
    for(let i=0;i<8;i++){
      await page.waitForFunction(()=>Array.from(document.querySelectorAll('p[aria-live]')).some(p=>p.textContent==='跳！'),null,{timeout:7500})
      await page.keyboard.press('Space')
      await page.waitForFunction(n=>window.phrases.length===n,i+1,{timeout:1000})
      if(i===4 || i===7){
        await page.waitForTimeout(930)
        await shot(i===4?'02_act2_chase_boat_scale':'grounded')
      }
    }
    const {taps,phrases}=await page.evaluate(()=>({taps:window.taps,phrases:window.phrases}))
    console.log('Taps',taps)
    assert.equal(taps.length,8)
    taps.forEach((tap,i)=>{
      assert.ok(tap.scheduleMs===0 && tap.eventClockMs<=1000*128/44100 && tap.attackMs<8)
      assert.ok(Math.abs(tap.hz-440*2**(([84,84,79,81,88,83,86,86][i]-69)/12))<1e-6)
      if(i)assert.ok(Math.abs(phrases[i].at-phrases[i-1].at-phrases[i-1].duration)<.00001)
    })
    await enter('走进木廊')
  }
  await line(/帮小满挂上风铃/)
  await shot('porch-enter')
  await page.mouse.click(810,230)
  await line(/再轻拨/)
  await shot('03_act3_porch_hang_chime')
  await page.keyboard.press('Space')
  await line(/下次夏天/)
  await shot('04_act3_farewell')
  await line('重温本幕')
  await shot('05_act3_desk_sway')
  const region={x:536,y:12,width:140,height:320}
  const pixels=async()=>sharp(await page.screenshot({clip:region})).raw().toBuffer()
  const before=await pixels()
  await page.waitForTimeout(920)
  const after=await pixels()
  const diff=before.reduce((n,v,i)=>n+Number(Math.abs(v-after[i])>8),0)
  console.log('Desk changed channels',diff)
  assert.ok(diff>0)
  assert.deepEqual(await page.evaluate(()=>window.latePiano),[])
  assert.ok(await page.evaluate(()=>document.activeElement.textContent.includes('从头重温')))
  await page.setViewportSize({width:800,height:720})
  await page.keyboard.press('Tab')
  await enter('重温本幕')
  await line(/帮小满挂上风铃/)
  await page.keyboard.press('Enter')
  await line(/再轻拨/)
  await page.mouse.click(400,400)
  await line(/下次夏天/)
  await line('重温本幕')
  if(full){
    await enter('从头重温')
    await enter('翻开地图')
    await line(/拖动木闸/)
  }
  assert.deepEqual(requests.slice(loaded),[])
  console.log('Edge',browser.version(),'no late requests through both replays')
  for(const [route,label] of [['afternoon-slice','翻开地图'],['afternoon-act2','跟小满过河'],['afternoon-act3','走进木廊']]){
    await page.goto(base+'?play='+route)
    await enter(label)
    await line(route==='afternoon-act2'?/听两拍/:route==='afternoon-act3'?/帮小满挂上风铃/:/拖动木闸/)
    console.log(route,'entered')
  }
  await page.goto(base)
  await page.waitForFunction(()=>document.querySelector("canvas") && !document.body.innerText.includes("Loading the world"))
  console.log('Root',await page.evaluate(()=>document.body.innerText.slice(0,80)))
  assert.deepEqual(errors,[])
} finally {
  await browser?.close()
  await new Promise(resolve => server.httpServer.close(resolve))
}
