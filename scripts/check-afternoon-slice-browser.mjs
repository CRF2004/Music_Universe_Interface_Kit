import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import sharp from 'sharp';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { browserLaunchEnvironment, findBrowserExecutable } from './browser-regression-harness.mjs';

// Run npm run build first. Test the shipped slice using its real audio clock.
const output = 'output/playwright';
const frames=process.argv.find(arg=>arg.startsWith('--frames='))?.slice(9) || output;
await mkdir(frames,{recursive:true});
async function checkGauges(png) {
  const rgb = await sharp(png).removeAlpha().raw().toBuffer();
  // Measure the same camera pose before and after raising the gate.
  const regions = [[87,373],[87,493],[391,353],[391,455]];
  for (const [x,y] of regions) {
    let red = 0;
    for (let row=y; row<y+40; row++) {
      for (let col=x; col<x+90; col++) {
        const p = 3*(1280*row+col);
        if (rgb[p]>215 && rgb[p+1]<137 && rgb[p+2]<119) red++;
      }
    }
    assert.ok(red>160, `Marker at ${x},${y} has only ${red} red pixels`);
  }
}
const server = await preview({ preview: { host: '127.0.0.1', port: 4173 } });
let browser;
try {
  await mkdir(output, { recursive: true });
  browser = await chromium.launch({
    executablePath: await findBrowserExecutable('edge'),
    env: browserLaunchEnvironment(),
    headless: !process.argv.includes('--headed'),
  });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on('console',m=>{if(m.type()==='error')console.error(m.text())});
  page.on('pageerror',console.error);
  const tracks = [];
  const requests = [];
  page.on('request', r => requests.push(r.url()));
  page.on('response', response => {
    if (response.url().endsWith('.ogg') && response.ok()) tracks.push(response.url());
  });
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error' || /AudioContext was not allowed|autoplay.*blocked/i.test(message.text())) errors.push(message.text());
  });
  await page.addInitScript(() => {
    window.sliceCues = [];
    // Tap the filtered effects after their envelopes, excluding the score.
    window.effectMeters = [];
    const connect = BiquadFilterNode.prototype.connect;
    BiquadFilterNode.prototype.connect = function (node, ...args) {
      const result = connect.call(this, node, ...args);
      if (node instanceof GainNode) {
        let meter = window.effectMeters.at(-1);
        if (meter?.context !== this.context) {
          meter = this.context.createAnalyser();
          window.effectMeters.push(meter);
        }
        node.connect(meter);
      }
      return result;
    };
    window.seatTones = 0;
    window.gatePitches = new WeakSet();
    const setPitch=AudioParam.prototype.setValueAtTime;
    AudioParam.prototype.setValueAtTime=function(value,time){
      if([138,327,920,368,184].includes(value))window.gatePitches.add(this);
      return setPitch.call(this,value,time);
    };
    const startTone = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (...args) {
      startTone.apply(this, args);
      if (args[0] !== undefined && this.type==='sine' && window.gatePitches.has(this.frequency)) window.seatTones++;
    };
    const original = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      original.apply(this, args);
      if (this.buffer?.duration < 100) return;
      const [start, offset, length] = args;
      const cue = { offset, length, loop: this.loop, duration: this.buffer.duration };
      window.sliceCues.push(cue);
      window.scoreTime = () => this.context.currentTime - start + offset;
      this.addEventListener('ended', () => { cue.ended = this.context.currentTime - start + offset; });
    };
  });
  const still = name=>page.screenshot({path:frames+'/'+name+'.png'});
  const cues = () => page.evaluate(() => window.sliceCues);
  const effects = () => page.evaluate(() => {
    const meter = window.effectMeters.at(-1);
    const samples = new Float32Array(meter.fftSize);
    meter.getFloatTimeDomainData(samples);
    return Math.sqrt(samples.reduce((sum, value) => sum + value * value, 0) / samples.length);
  });
  const at = time => page.waitForFunction(t => window.scoreTime() >= t, time);
  const screenshot = name => page.screenshot({ path: `${output}/slice-${name}.png` });
  const open = page.getByText('按住空格 / 拖动木闸，直到木栓咔嗒扣稳', { exact: true });
  const next = page.getByRole('button', {name:/继续过溪（第二幕）/});
  const replay = page.getByRole('button', { name: '再翻一次', exact: true });
  const address = server.httpServer.address();
  await page.goto(`http://127.0.0.1:${address.port}/?play=afternoon-slice`);

  await page.getByRole('button', { name: '星落满溪 · 翻开地图' }).waitFor();
  assert.equal(await page.title(), '星落满溪');
  for (let lap = 1; lap <= 2; lap++) {
    await (lap === 1 ? page.getByRole('button', { name: /翻开地图/ }) : replay).click();
    await page.locator('section').waitFor({ state: 'hidden' });
    await at(2);
    await screenshot(`window-${lap}`);
    if (lap === 1) {
      await at(11.92);
      await screenshot('wide_planet');
    }
    await open.waitFor({ timeout: 24_000 });
    assert.equal(await page.evaluate(() => window.effectMeters.length), lap);
    assert.equal(await page.evaluate(() => window.effectMeters.at(-1).context.state), 'running');
    assert.ok(await effects() < .0001);
    assert.equal((await cues()).length, 2 * lap - 1);
    const opening = (await cues()).at(-1);
    assert.equal(opening.offset, 0);
    assert.equal(opening.length, 40.35);
    assert.ok(!opening.loop && Math.abs(opening.duration - 203.802) < .1);
    if (lap === 1) {
      await at(14); // Wait for the descent to finish before comparing fixed regions.
      await checkGauges(await still('01_hold_boat_opening'));
      await page.keyboard.down('Space');
      await page.waitForTimeout(600);
      await page.keyboard.up('Space');
      await page.waitForFunction(() => window.seatTones === 2, null, { timeout: 5000 });
      await page.waitForTimeout(800);
      assert.ok(await effects() < .0001);
      await screenshot('recovered');
      await page.keyboard.down('Space');
    } else {
      await page.mouse.move(271,507);
      await page.mouse.down();
      await page.mouse.move(271,387,{steps:8});
    }
    await page.getByText('继续按住，等木栓扣好').waitFor({timeout:5000});
    if (lap === 1) await checkGauges(await screenshot('raising'));
    await page.getByText('闸已扣好，可以松手了').waitFor({timeout:3000});
    if (lap === 1) await page.keyboard.up('Space');
    else await page.mouse.up();
    assert.equal(await page.evaluate(() => window.seatTones), 2 + 3*lap);
    if (lap === 1) {
      await page.waitForTimeout(70);
      // Crop the waterfall above the foam, before the follow camera starts.
      const region = {x:262,y:515,width:65,height:38};
      const capture = name => page.screenshot({clip:region,path:`${output}/slice-flow-${name}.png`});
      const start = performance.now();
      const first = capture('a');
      await new Promise(resolve => setTimeout(resolve,350));
      const interval = performance.now()-start;
      const second = capture('b');
      const pixels = async png => sharp(await png).removeAlpha().raw().toBuffer();
      const [a,b] = await Promise.all([pixels(first),pixels(second)]);
      const mad = a.reduce((sum,x,i)=>sum+Math.abs(x-b[i]),0)/a.length;
      console.log({region,interval,mad});
      assert.ok(mad>0 && Math.abs(interval-350)<40);
      await checkGauges(await screenshot('sluice_open'));
    }
    await page.waitForFunction(expected => window.sliceCues.length === expected, lap * 2, { timeout: 20_000 });
    if (lap === 1) {
      const pickup=(await cues()).at(-1).offset;
      const clip={x:614,y:274,width:606,height:432};
      await at(pickup+.075);
      await still('02_sluice_waterfall_release');
      await at(pickup+.234);
      await page.screenshot({clip,path:frames+'/02b_release_moment.png'});
      await at(pickup+.46);
      await page.screenshot({clip,path:output+'/slice-afloat.png'});
      await at(162.83);
      await still('03_bridge_and_scale_wide');
      await at(165.17);
      await screenshot('arch-approach');
    }
    await page.waitForFunction(n => performance.getEntriesByName('slice:arch-exit').length === n, lap);
    const crossing = await page.evaluate(() => performance.getEntriesByName('slice:arch-exit').at(-1).detail);
    assert.ok(Math.abs(crossing - 169.13) < .15, String(crossing));
    await screenshot(`crossing-${lap}`);
    const question = page.getByText('快追！它在前面拐弯处要卡住啦！', { exact: true });
    if (lap === 1) {
      await at(172.49);
      await screenshot('gold');
      await at(174.82);
      await still('04_trees_water_closeup');
      await at(177.2);
      assert.equal(await question.isVisible(), false);
      await screenshot('look');
    }
    await question.waitFor();
    const line = await page.evaluate(() => window.scoreTime());
    assert.ok(line >= 178.37 && line < 179.2, String(line));
    await screenshot('shot3_framing');
    assert.ok(await effects() < .0001);
    await at(183.4);
    await screenshot('beckon');
    await next.waitFor({timeout:5000});
    const available = await page.evaluate(()=>window.scoreTime());
    assert.ok(available >= 184.65 && available < 185.35,String(available));
    assert.ok(await next.evaluate(button=>button===document.activeElement));
    if (lap===1) {
      let previous;
      const changes=[];
      for (const t of [193.1,193.8,194.5,195.2,195.9,196.6]) {
        await at(t);
        const frame = await page.screenshot({clip:{x:225,y:160,width:770,height:280}});
        const pixels = await sharp(frame).raw().toBuffer();
        if (previous) changes.push(pixels.reduce((sum,x,i)=>sum+Math.abs(x-previous[i]),0)/pixels.length);
        previous = pixels;
      }
      console.log('Brook RGB changes',changes);
      assert.ok(changes.every(d=>d>0));
      await page.waitForFunction(() => window.effectMeters.every(m => m.context.state === 'closed'));
    }
    const events = await cues();
    assert.equal(events.length, lap * 2);
    const ending = events.at(-1);
    assert.ok(!ending.loop && ending.offset >= 158 && ending.offset < 158.6);
    if (lap===1) assert.ok(Math.abs(ending.ended - ending.duration) < .25);
    assert.ok(await next.evaluate(button=>button===document.activeElement));
    await screenshot(`return-${lap}`);
    console.log(`Edge ${browser.version()}, lap ${lap}`, { crossing, line, available, ending });
  }
  assert.equal(tracks.length, 1);
  const count = requests.length;
  await page.keyboard.press('Enter');
  await page.getByText('听两拍水滴，跟小满跳 · 空格或点按',{exact:true}).waitFor({timeout:2000});
  assert.ok(await page.evaluate(()=>document.activeElement?.getAttribute('aria-label')?.includes('溪石')));
  for (let i = 0; i < 8; i++) {
    await page.getByText('跳！',{exact:true}).waitFor({timeout:5000});
    await page.keyboard.press('Space');
    await page.getByText('跳！',{exact:true}).waitFor({state:'hidden',timeout:500});
  }
  await page.getByText('……到对岸，今天就要结束了呢。').waitFor({timeout:5500});
  const steps = (await cues()).slice(4);
  assert.deepEqual(steps.map(step=>step.offset),[40.836,43.739,45.805,47.747,50.232,52.257,54.835,57.094]);
  assert.ok(steps.every(step=>!step.loop && step.length>=1.5 && step.length<=3));
  for(const model of ['lodge','alder','boat']) {
    assert.equal(requests.filter(url=>url.includes('slice-'+model+'.')).length,1);
  }
  assert.deepEqual(requests.slice(count),[]);
  assert.ok(await page.evaluate(()=>window.effectMeters.slice(0,2).every(m=>m.context.state==='closed')));
  console.log('Act II: 8 hits, no new requests');
  assert.match(tracks[0], /slice-one-summers-day\.[a-f0-9]{12}\.ogg$/);
  for(const [route,label] of [['afternoon-act2','跟小满过河'],['afternoon-act3','走进木廊'],['afternoon','开始这个下午']]){
    await page.goto(`http://127.0.0.1:${address.port}/?play=${route}`);
    await page.getByRole('button',{name:new RegExp(label)}).click();
    await page.getByRole('button',{name:new RegExp(label)}).waitFor({state:'hidden'});
    await screenshot(route);
    console.log(route,'started');
  }
  assert.deepEqual(errors, []);
  console.log('Edge errors:',errors.length);
} finally {
  await browser?.close();
  await new Promise((resolve, reject) => server.httpServer.close(error => error ? reject(error) : resolve()));
}
