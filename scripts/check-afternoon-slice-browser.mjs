import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { browserLaunchEnvironment, findBrowserExecutable } from './browser-regression-harness.mjs';

// Run npm run build first. Test the shipped slice using its real audio clock.
const output = 'output/playwright';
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
  const tracks = [];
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
    const startTone = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (...args) {
      startTone.apply(this, args);
      window.seatTones++;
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
  const cues = () => page.evaluate(() => window.sliceCues);
  const effects = () => page.evaluate(() => {
    const meter = window.effectMeters.at(-1);
    const samples = new Float32Array(meter.fftSize);
    meter.getFloatTimeDomainData(samples);
    return Math.sqrt(samples.reduce((sum, value) => sum + value * value, 0) / samples.length);
  });
  const at = time => page.waitForFunction(t => window.scoreTime() >= t, time);
  const screenshot = name => page.screenshot({ path: `${output}/slice-${name}.png` });
  const open = page.getByText('按住空格或画面开闸 · 松开回落', { exact: true });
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
      await screenshot('closed');
      await page.keyboard.down('Space');
      await page.getByText('水急了，松一松', { exact: true }).waitFor();
      await page.waitForTimeout(1400);
      const overflow = await effects();
      assert.ok(overflow > .005);
      await screenshot('overflow');
      await page.keyboard.up('Space');
      await page.getByText('小满把纸船拨回来', { exact: true }).waitFor();
      await open.waitFor({ timeout: 10_000 });
      await page.waitForFunction(() => window.seatTones === 2, null, { timeout: 5000 });
      await page.waitForTimeout(800);
      assert.ok(await effects() < .0001);
      assert.equal(await page.evaluate(() => window.seatTones), 2);
      console.log('Overflow RMS', overflow, 'gate seated once');
      await screenshot('recovered');
      assert.equal((await cues()).length, 1);
    }
    // The gate rises at .24 units/sec and drops at .16 units/sec.
    await page.keyboard.down('Space');
    await page.waitForTimeout(2250);
    await page.keyboard.up('Space');
    await page.getByText('轻按轻放，让闸底留在红线间', { exact: true }).waitFor({ timeout: 2500 });
    if (lap === 1) await screenshot('sluice_open');
    for (let cycle = 0; cycle < 10; cycle++) {
      await page.waitForTimeout(720);
      await page.keyboard.down('Space');
      await page.waitForTimeout(480);
      await page.keyboard.up('Space');
    }
    await page.waitForFunction(expected => window.sliceCues.length === expected, lap * 2, { timeout: 20_000 });
    if (lap === 1) {
      await screenshot('xiaoman_release');
      await at(165.17);
      await screenshot('arch-approach');
    }
    await page.waitForFunction(n => performance.getEntriesByName('slice:arch-exit').length === n, lap);
    const crossing = await page.evaluate(() => performance.getEntriesByName('slice:arch-exit').at(-1).detail);
    assert.ok(Math.abs(crossing - 169.13) < .15, String(crossing));
    await screenshot(`crossing-${lap}`);
    const question = page.getByText('……明天真要走啊？', { exact: true });
    if (lap === 1) {
      await at(172.49);
      await screenshot('gold');
      await at(179.37);
      assert.equal(await question.isVisible(), false);
      await screenshot('look');
    }
    await question.waitFor();
    const line = await page.evaluate(() => window.scoreTime());
    assert.ok(line >= 180.6 && line < 181.3, String(line));
    await screenshot('shot3_framing');
    assert.ok(await effects() < .0001);
    await at(189.4);
    await screenshot('before-ink');
    await at(193);
    await screenshot('ink');
    await replay.waitFor({ timeout: 30_000 });
    await page.waitForFunction(() => window.effectMeters.every(m => m.context.state === 'closed'));
    const events = await cues();
    assert.equal(events.length, lap * 2);
    const ending = events.at(-1);
    assert.ok(!ending.loop && ending.offset >= 158 && ending.offset < 158.6);
    assert.ok(Math.abs(ending.ended - ending.duration) < .25);
    await screenshot(`return-${lap}`);
    console.log(`Edge ${browser.version()}, lap ${lap}`, { crossing, line, ending });
  }
  assert.equal(tracks.length, 1);
  await page.getByRole('link', { name: /跟小满踩溪石过河/ }).click();
  await page.getByRole('button', { name: '跟小满过河' }).waitFor();
  assert.equal(new URL(page.url()).searchParams.get('play'), 'afternoon-act2');
  assert.match(tracks[0], /slice-one-summers-day\.[a-f0-9]{12}\.ogg$/);
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  await new Promise((resolve, reject) => server.httpServer.close(error => error ? reject(error) : resolve()));
}
