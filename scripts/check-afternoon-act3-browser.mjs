import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'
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
  await page.addInitScript(() => {
    const start = AudioBufferSourceNode.prototype.start
    const tone = OscillatorNode.prototype.start
    window.tones = []
    OscillatorNode.prototype.start = function(at) {
      window.tones.push(at)
      return tone.apply(this,arguments)
    }
    AudioBufferSourceNode.prototype.start = function(at,offset) {
      if (offset > 186) window.piano = {at,offset,ctx:this.context}
      return start.apply(this,arguments)
    }
  })
  const shot=name=>page.screenshot({path:output+'/'+name+'.png'})
  const at=t=>page.waitForFunction(t=>window.piano && window.piano.ctx.currentTime-window.piano.at>t,t)
  const full=process.argv.includes('--full')
  await page.goto(server.resolvedUrls.local[0]+'?play='+(full?'afternoon-slice':'afternoon-act3'))
  const begin=page.getByRole('button',{name:full?/翻开地图/:/走进木廊/})
  await begin.click()
  const loaded=requests.length
  if(full){
    await page.getByText(/让木闸底边/).waitFor()
    await page.keyboard.down('Space')
    await page.getByText(/闸已扣好/).waitFor()
    await page.keyboard.up('Space')
    await page.getByRole('button',{name:/继续过溪/}).click({timeout:60000})
    for(let i=0;i<8;i++){
      await page.waitForFunction(()=>Array.from(document.querySelectorAll('p[aria-live]')).some(p=>p.textContent==='跳！'),null,{timeout:7500})
      await page.keyboard.press('Space')
      await page.waitForFunction(()=>Array.from(document.querySelectorAll('p[aria-live]')).every(p=>p.textContent!=='跳！'))
    }
    await page.getByRole('button',{name:/走进木廊/}).click({timeout:12000})
    console.log('Both handoffs',requests.slice(loaded))
  }
  await page.getByText(/帮小满挂上风铃/).waitFor()
  await shot('act3_shot1_porch')
  await page.mouse.click(810,230)
  await page.getByText(/再轻拨/).waitFor()
  await page.keyboard.press('Space')
  await at(2.5)
  await shot('act3_shot2_wave')
  await at(9.2)
  await shot('two-marks')
  await at(12.4)
  await shot('act3_shot3_warm_desk')
  const cue=await page.evaluate(()=>({at:window.piano.at,offset:window.piano.offset,tones:window.tones}))
  console.log('Edge',browser.version(),cue)
  assert.equal(cue.offset,186.11)
  assert.equal(cue.tones.filter(t=>t===cue.at).length,4)
  assert.equal(cue.tones.filter(t=>t===cue.at+10.1).length,4)
  await page.getByText('重温本幕').waitFor()
  await page.setViewportSize({width:800,height:720})
  await shot('card')
  await page.getByText('重温本幕').click()
  await page.getByText(/帮小满挂上风铃/).waitFor()
  await page.keyboard.press('Enter')
  await page.getByText(/再轻拨/).waitFor()
  assert.deepEqual(requests.slice(loaded),[])
  if(full){
    await page.mouse.click(400,400)
    await page.getByText(/从头重温/).click()
    await begin.waitFor()
    await begin.click()
    await page.getByText(/让木闸底边/).waitFor()
  }
  assert.deepEqual(errors,[])
  console.log('Replayed, no errors or late requests')
} finally {
  await browser?.close()
  await new Promise(resolve => server.httpServer.close(resolve))
}
