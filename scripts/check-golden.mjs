// Run after npm run build. Optional argument overrides the screenshot directory.
import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

const out = process.argv[2] || 'output/playwright/golden'
await mkdir(out, { recursive: true })
const server = await preview({ preview: { host: '127.0.0.1', port: 4318 } })
const browser = await chromium.launch({channel: 'msedge', args: ['--enable-gpu']})
try {
  const page = await browser.newPage({viewport: {width: 1280, height: 720}})
  const errors = [], requests = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
  page.on('request', r => requests.push(r.url()))
  page.on('requestfailed', r => errors.push(r.url()))
  if (process.argv.includes('--smoke')) {
    for (const [query, label] of [
      ['?play=afternoon-slice', '翻开地图'], ['?play=afternoon-act2', '跟小满过河'],
      ['?play=afternoon-act3', '走进木廊'], ['', ''],
    ]) {
      await page.goto(server.resolvedUrls.local[0] + query)
      if (label) await page.getByText(label, {exact:false}).first().waitFor()
      else await page.locator('canvas').first().waitFor()
      await page.waitForLoadState('networkidle')
      const count = requests.length
      await page.waitForTimeout(900)
      console.log(query || '/', 'new requests', requests.slice(count), 'errors', errors)
      assert.deepEqual(requests.slice(count), [])
      assert.deepEqual(errors, [])
    }
    await page.setViewportSize({width: 800, height: 720})
    await page.emulateMedia({ reducedMotion: 'reduce' })
    // Resizing the home canvas can start a fresh model/audio load. Finish
    // those requests before navigating, so Edge doesn't abort them on unload.
    await page.waitForLoadState('networkidle')
    for (const [i, shot] of ['sluice', 'drift', 'hook'].entries()) {
      await page.goto(server.resolvedUrls.local[0] + '?play=starfall-25d&act=' + (i+1))
      await page.locator('[data-stage=title]').waitFor()
      await page.keyboard.press('Tab')
      await page.keyboard.press('Enter')
      await page.getByLabel('开启声音').waitFor()
      await page.keyboard.press('Enter')
      await page.locator('[data-stage=' + shot + ']').waitFor()
      assert.equal((await page.locator('.film').boundingBox()).height, 450)
      assert.equal(await page.locator('.film .controls').evaluate(el => el.style.transform), 'scale(1)')
      console.log('alias', i+1, shot)
    }
    assert.deepEqual(errors, [])
  } else {
    await journey()
  }
  async function journey() {
    await page.addInitScript(() => {
      const {start} = AudioBufferSourceNode.prototype
      const connect = AudioNode.prototype.connect
      window.stats = { starts: [], levels: [], cutoffs: [], energies: [] }
      const read = AnalyserNode.prototype.getFloatTimeDomainData
      AnalyserNode.prototype.getFloatTimeDomainData = function(samples) {
        read.call(this, samples)
        if (window.filter) window.stats.cutoffs.push(window.filter.frequency.value)
        window.stats.energies.push(samples.reduce((s,v) => s + v*v, 0) / samples.length)
      }
      AudioNode.prototype.connect = function(to, ...args) {
        if (this instanceof BiquadFilterNode && this.type === 'lowpass') window.filter = this
        if (to === this.context.destination) {
          const tap = this.context.createScriptProcessor(4096, 1, 1)
          let sum = 0, n = 0
          tap.onaudioprocess = e => {
            for (const v of e.inputBuffer.getChannelData(0)) {
              sum += v*v
              if (++n === this.context.sampleRate / 10) {
                window.stats.levels.push(10*Math.log10(sum/n))
                sum = n = 0
              }
            }
          }
          connect.call(this, tap)
          connect.call(tap, to)
        }
        return connect.call(this, to, ...args)
      }
      AudioBufferSourceNode.prototype.start = function(at, ...args) {
        window.stats.starts.push([this.buffer.duration, at, this.context.currentTime])
        if (this.buffer.duration === 9) {
          const times = [.16, .39]
          window.pickupFrames = []
          const capture = () => {
            const age = this.context.currentTime - at
            if (age >= times[0]) {
              const copy = document.createElement('canvas')
              copy.width = 1280
              copy.height = 720
              copy.getContext('2d').drawImage(document.querySelector('.film canvas'), 0, 0, 1280, 720)
              window.pickupFrames.push({copy, age})
              times.shift()
            }
            if (times.length) requestAnimationFrame(capture)
          }
          requestAnimationFrame(capture)
        }
        return start.call(this, at, ...args)
      }
    })
    const stage = name => page.waitForSelector('[data-stage="' + name + '"]')
    const snap = async name => {
      const frame = await page.screenshot({path: path.join(out, name + '.png')})
      await sharp(frame).resize(960).toFile(path.join(out, 'qa-' + name + '.png'))
    }
    await page.goto(server.resolvedUrls.local[0] + '?play=golden-slice')
    await stage('title')
    assert.equal(await page.evaluate(() => document.activeElement.innerText), '进入这个下午')
    const count = requests.length
    const wait = ms => page.waitForTimeout(ms)
    const click = (x, y) => page.mouse.click(x * 4/3, y * 4/3)
    async function miss(phase) {
      await click(56, 51)
      await wait(120)
      assert.equal(await page.locator('.film').getAttribute('data-stage'), phase)
    }
    const start = Date.now()
    await wait(1600)
    await snap('00_planet')
    await wait(1900)
    assert.equal(await page.evaluate(() => window.stats.starts.some(([d]) => d > 100)), false)
    await page.keyboard.press('Enter')
    await stage('sluice')
    await snap('01_act1_sluice')
    await page.keyboard.press('Space', {delay: 280})
    await wait(1200)
    await miss('sluice')
    await wait(3500)
    await snap('01_sluice_closed_closeup')
    assert.ok(Math.abs(await page.evaluate(() => window.filter.frequency.value) - 420) < 1)
    const gateStart = await page.evaluate(() => window.stats.cutoffs.length)
    await page.mouse.move(287, 466)
    await page.mouse.down()
    await stage('stream')
    await page.mouse.up()
    await wait(1400)
    await snap('02_sluice_open_waterfall')
    assert.ok(await page.evaluate(() => window.filter.frequency.value) > 17995)
    await wait(720)
    await snap('release')
    await wait(1100)
    await snap('afloat')
    await wait(2030)
    await snap('arch')
    await stage('chase')
    await snap('beckoning')
    await stage('wait')
    await miss('wait')
    await wait(5600)
    await click(558, 350)
    await stage('land')
    await miss('land')
    await wait(1200)
    await snap('03_act2_poetry_camera')
    await wait(3600)
    await click(574, 389)
    await stage('scoop')
    await wait(550)
    await snap('02_act2_scoop')
    const frames = await page.evaluate(() => window.pickupFrames.map(({copy, age}) =>
      ({age, data: copy.toDataURL().split(',')[1]})))
    for (const [i, name] of ['reach_water', 'lift'].entries()) {
      const {age, data} = frames[i]
      console.log(name, age)
      assert.ok(age < (i ? .54 : .26))
      await sharp(Buffer.from(data, 'base64')).resize(960).toFile(path.join(out, 'qa-' + name + '.png'))
    }
    await stage('hook')
    await miss('hook')
    await wait(5600)
    await snap('waiting')
    await click(364, 130)
    await stage('chime')
    await miss('chime')
    await wait(4300)
    await snap('03_act3_porch_chime')
    await click(365, 186)
    await stage('wave')
    await snap('goodbye')
    await stage('end')
    await wait(1500)
    await snap('04_epilogue_poetry_chime')
    console.log('Reading lap seconds', (Date.now() - start)/1000)
    const windowCrop = () => page.screenshot({clip: {x:550,y:0,width:180,height:280}})
    const a = await windowCrop()
    await wait(700)
    assert.ok(!a.equals(await windowCrop()))
    await page.getByText('重温本幕').click()
    await stage('hook')
    await page.keyboard.press('Space')
    await stage('chime')
    await page.keyboard.press('Space')
    await stage('end')
    await page.keyboard.press('Enter')
    await stage('sluice')
    await page.keyboard.down('Space')
    await stage('stream')
    await page.keyboard.up('Space')
    await stage('drift')
    for (const phase of ['wait', 'land', 'hook', 'chime']) {
      await stage(phase)
      await page.keyboard.press('Space')
    }
    await stage('end')
    const {levels, starts, cutoffs, energies} = await page.evaluate(() => window.stats)
    const first = starts.find(([duration]) => duration > 100)
    assert.ok(first, 'decoded performance starts at entry')
    const rms = levels.slice(Math.ceil(first[1] * 10) + 3)
    const maxDelta = Math.max(...rms.slice(1).map((v,i) => Math.abs(v-rms[i])))
    console.log('Edge', browser.version(), 'new requests', requests.slice(count), 'errors', errors,
      'audio starts', starts, 'RMS windows', rms.length, 'max step dB', maxDelta)
    console.log('Analyser samples', energies.length, 'peak power', Math.max(...energies))
    assert.ok(cutoffs.some(hz => Math.abs(hz - 420) < 1))
    assert.ok(cutoffs.slice(gateStart).some(hz => hz > 1000 && hz < 10000))
    assert.ok(cutoffs.some(hz => hz > 17995))
    assert.ok(Math.max(...energies) > .0001)
    assert.ok(rms.length > 900 && maxDelta < 20)
    assert.equal(starts.filter(([duration]) => duration > 100).length, 3)
    assert.equal(starts.filter(([duration]) => duration === 24).length, 6)
    for (const [duration, scheduled, now] of starts) {
      if ([7, 8, 9].includes(duration)) assert.ok(scheduled <= now, 'action audio has no added delay')
    }
    assert.deepEqual(errors, [])
    assert.equal(requests.length, count)
  }
} finally {
  await browser.close()
  server.httpServer.close()
}
