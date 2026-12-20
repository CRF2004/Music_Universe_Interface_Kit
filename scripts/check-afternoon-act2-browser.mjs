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
  const page = await browser.newPage({ viewport: { width: 1440, height: 840 } })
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
      if (hz >= 700 && hz < 1500) window.chimes.push({hz, delay:when-this.context.currentTime})
    }
    AudioBufferSourceNode.prototype.start = function (...args) {
      start.apply(this, args)
      if (this.buffer?.duration < 100) return
      const lap = { offset: args[1], clock: () => this.context.currentTime - args[0] }
      this.onended = () => { lap.stop = lap.clock() }
      window.laps.push(lap)
    }
  })
  const shot = name => page.screenshot({ path: output + '/act2_' + name + '.png' })
  const at = t => page.waitForFunction(time => window.laps.at(-1)?.clock() >= time, t)
  const address = server.httpServer.address()
  await page.goto('http://127.0.0.1:' + address.port + '/?play=afternoon-act2')
  await page.getByRole('button', {name:'跟小满过河'}).click()
  await page.getByText('星光收拢时，按空格或点一下',{exact:true}).waitFor()
  await page.locator('p[aria-live]').evaluate(caption=>{
    window.lines=[]
    new MutationObserver(()=>{
      if (caption.textContent) window.lines.push(caption.textContent)
    }).observe(caption,{childList:true,subtree:true,characterData:true})
  })
  await at(1.34)
  await shot('shot1_hop')
  await page.getByText('笨死了，抓紧呀！').waitFor({timeout:5000})
  await at(3.17)
  await shot('shot2_reach')
  await page.getByText('慢一点也没关系，看星光圈').waitFor({timeout:5000})
  await at(25.6)
  const guidance=await page.evaluate(()=>window.lines.filter(line=>line!=='跳！'))
  assert.deepEqual(guidance,['笨死了，抓紧呀！','慢一点也没关系，看星光圈'])
  console.log('10 missed beats',guidance)
  for (const [i, note] of [66.685,69.155,71.59,74.065,76.35,78.425,81.885,84.21].entries()) {
    await at(note - 39.45)
    assert.equal(await page.getByText('跳！',{exact:true}).isVisible(),i>0)
    if (i%2) await page.mouse.click(600,400)
    else await page.keyboard.press('Space')
    await page.getByText('跳！',{exact:true}).waitFor({state:'hidden',timeout:500})
    if (i === 3) {
      await at(note - 39.45 + 1)
      await shot('middle')
    }
  }
  await page.getByText('……到对岸，今天就要结束了呢。').waitFor({timeout:3500})
  const chimes = await page.evaluate(()=>window.chimes)
  assert.deepEqual(chimes.map(c=>c.hz),[988,1328,1184,788,1178,1050,1052,1180])
  assert.ok(chimes.every(c=>Math.abs(c.delay)<.05))
  console.log('Chime schedule',chimes)
  const gap = await page.evaluate(() => window.laps[0].clock() - window.laps[0].stop)
  assert.ok(gap >= 1.6 && gap < 2, String(gap))
  await at(47.2)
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
  await page.getByText('星光收拢时，按空格或点一下',{exact:true}).waitFor({timeout:2000})
  assert.deepEqual(await page.evaluate(() => window.laps.map(l => l.offset)),[39.45,39.45])
  assert.equal(tracks.length,1)
  console.log('Edge',browser.version(), 'silence',gap,'replayed')
  assert.deepEqual([...new Set(errors)],[])
} finally {
  await browser?.close()
  await new Promise(resolve => server.httpServer.close(resolve))
}
