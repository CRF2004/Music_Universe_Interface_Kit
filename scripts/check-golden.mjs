// Run after npm run build. Optional argument overrides the screenshot directory.
import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import path from 'node:path'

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
      return start.call(this, at, ...args)
    }
    AudioBufferSourceNode.prototype.stop = function(...args) {
      loops.delete(this)
      return stop.apply(this, args)
    }
  })
  const stage = name => page.waitForSelector('[data-stage="' + name + '"]')
  const snap = name => page.screenshot({path: path.join(out, name + '.png')})
  await page.goto(server.resolvedUrls.local[0] + '?play=golden-slice')
  await stage('title')
  assert.ok(await page.locator('.shot').evaluate(el => el === document.activeElement))
  await page.waitForTimeout(1050)
  await snap('title')
  const count = requests.length
  for (let round = 0; round < 2; round++) {
    const press = key => round ? page.mouse.click(634, 420) : page.keyboard.press(key)
    await press('Enter')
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
    await stage('scoop')
    if (!round) {
      await page.waitForTimeout(3400)
      await snap('04_scoop_boat')
    }
    await stage('end')
    if (!round) {
      await page.waitForTimeout(1100)
      await snap('end')
    }
    console.log('Edge', browser.version(), 'round', round + 1, 'new requests', requests.slice(count), 'errors', errors)
  }
  await page.keyboard.press('Enter')
  await stage('drift')
  const stats = await page.evaluate(() => window.stats)
  console.log(stats)
  assert.equal(stats.peakBeds, 1)
  assert.deepEqual(stats.starts.map(s => s[0]), [12,.6,7,9,12,.6,7,9,12,.6])
  assert.deepEqual(errors, [])
  assert.equal(requests.length, count)
} finally {
  await browser.close()
  server.httpServer.close()
}
