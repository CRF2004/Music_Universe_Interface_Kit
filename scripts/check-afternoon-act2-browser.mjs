import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'
import { preview } from 'vite'
import { browserLaunchEnvironment, findBrowserExecutable } from './browser-regression-harness.mjs'

const output = process.argv[2] ?? 'output/playwright'
const server = await preview({ preview: { host: '127.0.0.1', port: 4193 } })
let browser
try {
  await mkdir(output, { recursive: true })
  browser = await chromium.launch({
    executablePath: await findBrowserExecutable('edge'),
    env: browserLaunchEnvironment(),
  })
  const page = await browser.newPage({ viewport: { width: 960, height: 560 } })
  const errors = []
  const tracks = []
  page.on('response', response => {
    if (response.url().endsWith('.ogg') && response.ok()) tracks.push(response.url())
  })
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => {
    if (m.type() === 'error' || /autoplay.*blocked/i.test(m.text())) errors.push(m.text())
  })
  await page.addInitScript(() => {
    const start = AudioBufferSourceNode.prototype.start
    window.laps = []
    window.steps = []
    let tap
    for(const event of ["pointerdown","keydown"])addEventListener(event,()=>{
      tap=window.laps.at(-1)?.clock()
    },true)
    window.peaks = []
    const connect = GainNode.prototype.connect
    const meters = new WeakMap()
    GainNode.prototype.connect = function(node, ...args) {
      const result = connect.call(this, node, ...args)
      if (node instanceof AudioDestinationNode) {
        const ctx = this.context
        if (!meters.has(ctx)) {
          const meter = ctx.createAnalyser()
          meter.fftSize = 8192
          meters.set(ctx, meter)
          const data = new Float32Array(meter.fftSize)
          function sample() {
            if (ctx.state === 'closed') return
            meter.getFloatTimeDomainData(data)
            window.peaks.push(Math.max(...data), -Math.min(...data))
            requestAnimationFrame(sample)
          }
          sample()
        }
        connect.call(this,meters.get(ctx))
      }
      return result
    }
    window.chimes = []
    // AudioParam.value can still be 440 Hz until the next audio render quantum.
    const pitches = new WeakMap()
    const schedule = AudioParam.prototype.setValueAtTime
    AudioParam.prototype.setValueAtTime = function(value, time) {
      pitches.set(this,value)
      return schedule.call(this,value,time)
    }
    const tone = OscillatorNode.prototype.start
    OscillatorNode.prototype.start = function (when) {
      tone.call(this,when)
      const hz = pitches.get(this.frequency)
      if(tap!==undefined && hz>=700 && hz<1500){
        window.chimes.push({hz, at:when,tap})
        tap=undefined
      }
    }
    AudioBufferSourceNode.prototype.start = function (...args) {
      start.apply(this, args)
      const [at,offset,duration] = args
      if (this.loop && this.buffer.duration === 4) {
        window.laps.push({start:this.context.currentTime,clock:()=>this.context.currentTime})
      } else {
        window.steps.push({at,offset,duration,loop:this.loop,lead:at-this.context.currentTime})
      }
    }
  })
  const shot = name => page.screenshot({ path: output + '/act2_' + name + '.png' })
  const at = t => page.waitForFunction(time => window.laps.at(-1)?.clock() >= time, t)
  const address = server.httpServer.address()
  await page.goto('http://127.0.0.1:' + address.port + '/?play=afternoon-act2')
  await page.getByRole('button', {name:'跟小满过河'}).click()
  await page.getByText('听两拍水滴，跟小满跳 · 空格或点按',{exact:true}).waitFor()
  await page.locator('p[aria-live]').evaluate(caption=>{
    window.lines=[]
    new MutationObserver(()=>{
      if (caption.textContent) window.lines.push(caption.textContent)
      if (caption.textContent.includes('今天就要结束')) window.lineAt=window.laps.at(-1).clock()
    }).observe(caption,{childList:true,subtree:true,characterData:true})
  })
  await at(1.34)
  await shot('shot1_hop')
  await at(await page.evaluate(()=>window.laps.at(-1).start + 1.97))
  await shot('prep')
  await page.getByText('慢一点也没关系。').waitFor({timeout:5000})
  await at(3.17)
  await shot('shot2_reach')
  await page.getByText('听水声，跟我一起跳。').waitFor({timeout:5000})
  await at(29.5)
  const guidance=await page.evaluate(()=>window.lines.filter(line=>line!=='跳！' && line!=='听水声 · 空格或点按'))
  assert.deepEqual(guidance,['慢一点也没关系。','听水声，跟我一起跳。'])
  assert.deepEqual(await page.evaluate(()=>window.steps),[])
  console.log('10 missed beats',guidance)
  const cuts = [40.836,43.739,45.805,47.747,50.232,52.257,54.835,57.094,59.729]
  const ready = page.getByText('跳！',{exact:true})
  await page.getByText('听水声 · 空格或点按',{exact:true}).waitFor()
  await ready.waitFor({timeout:5000})
  let previousEnd
  for (let i=0;i<8;i++) {
    if (i===4) {
      await ready.waitFor({timeout:5000})
      await ready.waitFor({state:'hidden',timeout:1500})
      assert.equal(await page.evaluate(()=>window.steps.length),4)
    }
    // Locator waitFor backs off to 500 ms, longer than the legato window.
    if (i) await page.waitForFunction(()=>document.querySelector('p[aria-live]')?.textContent==='跳！',null,{timeout:5000})
    if (i%2) await page.mouse.click(600,400)
    else await page.keyboard.press('Space')
    await page.waitForFunction(n=>window.steps.length===n,i+1,{timeout:750})
    const step = await page.evaluate(()=>window.steps.at(-1))
    assert.equal(step.offset,cuts[i])
    assert.equal(step.duration,cuts[i+1]-cuts[i])
    assert.equal(step.loop,false)
    if (i===0 || i===4) assert.ok(Math.abs(step.lead-.64)<.03, String(step.lead))
    else assert.ok(Math.abs(step.at-previousEnd)<.001, String(step.at-previousEnd))
    previousEnd=step.at+step.duration
    if (i===3 || i===6) {
      await at(step.at+.12)
      await shot(i===3?'middle':'bank')
    }
  }
  await page.getByText('……到对岸，今天就要结束了呢。').waitFor({timeout:5500})
  const chimes = await page.evaluate(()=>window.chimes)
  assert.deepEqual(chimes.map(c=>Math.round(c.hz)),[1047,1047,784,880,1319,988,1175,1175])
  assert.ok(chimes.every(c=>Math.abs(c.at-c.tap)<.008))
  const gap = await page.evaluate(() => {
    const last = window.steps.at(-1)
    return window.lineAt-last.at-last.duration
  })
  assert.ok(gap>=.64 && gap<.8,String(gap))
  const peak = await page.evaluate(()=>Math.max(...window.peaks))
  assert.ok(peak>.1 && peak<1,String(peak))
  console.log('8 landing offsets, one mid-route miss, sample peak',peak)
  await shot('shot3_pause')
  const replay=page.getByRole('button', {name:'再走一次'})
  await replay.waitFor()
  await shot('replay')
  for(const size of [{width:1440,height:840},{width:800,height:720}]) {
    await page.setViewportSize(size)
    const box=await replay.boundingBox()
    assert.ok(box.x>size.width*.64)
  }
  await replay.click()
  await page.getByText('听两拍水滴，跟小满跳 · 空格或点按',{exact:true}).waitFor({timeout:2000})
  await ready.waitFor({timeout:4000})
  await page.keyboard.press('Enter')
  assert.equal(await page.evaluate(()=>window.steps[8]?.offset),cuts[0])
  assert.equal(tracks.length,1)
  console.log('Edge',browser.version(), 'silence',gap,'replayed')
  assert.deepEqual([...new Set(errors)],[])
} finally {
  await browser?.close()
  await new Promise(resolve => server.httpServer.close(resolve))
}
