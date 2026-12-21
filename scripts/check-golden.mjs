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
const browser = await chromium.launch({channel: 'msedge'})
try {
  const page = await browser.newPage({viewport: {width: 1280, height: 720}})
  const errors = [], requests = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
  page.on('request', r => requests.push(r.url()))
  page.on('requestfailed', r => errors.push(r.url()))
  await page.addInitScript(() => {
    const {start, stop} = AudioBufferSourceNode.prototype
    const loops = new Set()
    window.stats = { starts: [], peakBeds: 0 }
    AudioBufferSourceNode.prototype.start = function(at, ...args) {
      if (this.loop) loops.add(this)
      window.stats.peakBeds = Math.max(window.stats.peakBeds, loops.size)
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
    AudioBufferSourceNode.prototype.stop = function(...args) {
      loops.delete(this)
      return stop.apply(this, args)
    }
  })
  const stage = name => page.waitForSelector('[data-stage="' + name + '"]')
  const snap = async name => {
    const frame = await page.screenshot({path: path.join(out, name + '.png')})
    await sharp(frame).resize(960).toFile(path.join(out, 'qa-' + name + '.png'))
  }
  await page.goto(server.resolvedUrls.local[0] + '?play=golden-slice')
  await stage('title')
  assert.ok(await page.locator('.shot').evaluate(el => el === document.activeElement))
  await page.waitForTimeout(1050)
  await snap('title')
  const count = requests.length
  for (let round = 0; round < 2; round++) {
    const press = key => round ? page.mouse.click(634, 420) : page.keyboard.press(key)
    await press('Enter')
    if (round) {
      await stage('replay')
      await page.waitForTimeout(125)
      await snap('replay')
    }
    await stage('drift')
    await stage('wait')
    if (!round) {
      await page.waitForTimeout(500)
      await snap('01_wait_reach')
    }
    await press('Space')
    if (!round) {
      await page.waitForTimeout(256)
      await snap('02_midair_leap')
    }
    await stage('land')
    if (!round) {
      await page.waitForTimeout(470)
      await snap('03_landing_step')
    }
    await press('Space')
    await stage('pickup')
    await stage('scoop')
    if (!round) {
      const frames = await page.evaluate(() => window.pickupFrames.map(({copy, age}) =>
        ({age, data: copy.toDataURL().split(',')[1]})))
      for (const [i, name] of ['03b_reach_water', '03c_lift'].entries()) {
        const {age, data} = frames[i]
        console.log(name, age)
        assert.ok(age < (i ? .54 : .26))
        const frame = sharp(Buffer.from(data, 'base64'))
        await frame.toFile(path.join(out, name + '.png'))
        await frame.resize(960).toFile(path.join(out, 'qa-' + name + '.png'))
      }
    }
    if (!round) {
      await page.waitForTimeout(1750)
      assert.equal(await page.locator('.line').innerText(), '抓到啦……今晚把它挂在风铃下吧。')
      await snap('04_scoop_boat')
    }
    await stage('end')
    assert.equal(await page.locator('.hint').innerText(), '再陪她捞一次')
    if (!round) {
      await page.waitForTimeout(1100)
      await snap('end')
    }
    console.log('Edge', browser.version(), 'round', round + 1, 'new requests', requests.slice(count), 'errors', errors)
  }
  await page.keyboard.press('Enter')
  await stage('replay')
  await stage('drift')
  const stats = await page.evaluate(() => window.stats)
  console.log(stats)
  assert.equal(stats.peakBeds, 1)
  for (const index of [4, 8]) {
    const [, scheduled, current] = stats.starts[index]
    assert.ok(scheduled - current > .14 && scheduled - current <= .176)
  }
  assert.deepEqual(stats.starts.map(s => s[0]), [12,.6,7,9,12,.6,7,9,12,.6])
  assert.deepEqual(errors, [])
  assert.equal(requests.length, count)
} finally {
  await browser.close()
  server.httpServer.close()
}
