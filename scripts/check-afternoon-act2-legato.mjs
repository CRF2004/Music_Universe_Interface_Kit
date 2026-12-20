import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { preview } from 'vite'
import { browserLaunchEnvironment, findBrowserExecutable } from './browser-regression-harness.mjs'

// Measure every rendered quantum. Input 0 is the dry piano after its envelope,
// input 1 the complete stereo mix. The meter itself produces no output.
function instrument() {
  const source = `
    class Meter extends AudioWorkletProcessor {
      process([piano, mix]) {
        let peak = 0, energy = 0
        for (const channel of mix) for (const v of channel) peak = Math.max(peak, Math.abs(v))
        for (const channel of piano) for (const v of channel) energy += v*v
        this.port.postMessage({at:currentTime, peak, rms:Math.sqrt(energy/(128*Math.max(1,piano.length)))})
        return true
      }
    }
    registerProcessor('meter',Meter)
  `
  const url = URL.createObjectURL(new Blob([source], {type:'text/javascript'}))
  const connect = GainNode.prototype.connect
  const start = AudioBufferSourceNode.prototype.start
  const samples = window.samples = [], steps = window.steps = []
  let meter
  GainNode.prototype.connect = function(target,...args) {
    const result = connect.call(this,target,...args)
    const ctx = this.context
    if (target === ctx.destination || target instanceof ConvolverNode) {
      meter ??= ctx.audioWorklet.addModule(url).then(()=>{
        const node = new AudioWorkletNode(ctx,'meter',{numberOfInputs:2,numberOfOutputs:0})
        node.port.onmessage = e=>samples.push(e.data)
        window.block = 128/ctx.sampleRate
        return node
      })
      meter.then(node=>connect.call(this,node,0,target===ctx.destination?1:0))
    }
    return result
  }
  AudioBufferSourceNode.prototype.start = function(...args) {
    if (this.buffer?.duration>100) steps.push({at:args[0], duration:args[2]})
    start.apply(this,args)
  }
}

const server = await preview({preview:{host:'127.0.0.1',port:4195}})
let browser
try {
  browser = await chromium.launch({
    executablePath:await findBrowserExecutable('edge'), env:browserLaunchEnvironment(),
  })
  for (const delay of [30, 150, 400]) {
    const page = await browser.newPage({viewport:{width:960,height:560}})
    const errors = []
    page.on('pageerror',e=>errors.push(e.message))
    await page.addInitScript(instrument)
    await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/?play=afternoon-act2')
    await page.getByRole('button',{name:'跟小满过河'}).click()
    for (let i=0;i<8;i++) {
      await page.waitForFunction(()=>document.querySelector('p[aria-live]')?.textContent==='跳！',null,{timeout:6000})
      await page.waitForTimeout(delay)
      await page.keyboard.press('Space')
      await page.waitForFunction(n=>window.steps.length===n && !document.querySelector('p[aria-live]').textContent,i+1,{timeout:800})
    }
    await page.getByText('……到对岸，今天就要结束了呢。').waitFor()
    const result = await page.evaluate(()=>{
      const gaps = [], seams = []
      for (const [i,step] of window.steps.slice(1).entries()) {
        const previous = window.steps[i]
        const end = previous.at+previous.duration
        seams.push(Math.round(1000*Math.abs(step.at-end)))
        const blocks = window.samples.filter(s=>s.at>=end-.08 && s.at<=step.at+.08)
        if (blocks.length*window.block<.15) throw Error('Missing PCM at join')
        let quiet=0, longest=0
        for (const sample of blocks) {
          quiet=sample.rms<.001 ? quiet+window.block : 0
          longest=Math.max(longest,quiet)
        }
        gaps.push(Math.round(10000*longest)/10)
      }
      return {seams, gaps, peak:Math.max(...window.samples.map(s=>s.peak)), blockMs:1000*window.block}
    })
    console.log({delay,...result})
    assert.deepEqual(errors,[])
    assert.deepEqual(result.seams,Array(7).fill(0))
    assert.ok(result.gaps.every(gap=>gap<=20))
    assert.ok(result.peak>.1 && result.peak<1)
    await page.close()
  }
} finally {
  await browser?.close()
  await new Promise(resolve=>server.httpServer.close(resolve))
}
