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
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.addInitScript(() => {
    window.sliceCues = [];
    const original = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      original.apply(this, args);
      if (args[1] > 0) window.sliceCues.push(args[1]);
    };
  });
  const cues = () => page.evaluate(() => window.sliceCues);
  const screenshot = name => page.screenshot({ path: `${output}/slice-${name}.png` });
  const open = page.getByText('按住空格或画面开闸 · 松开回落', { exact: true });
  const replay = page.getByRole('button', { name: '再翻一次', exact: true });
  const address = server.httpServer.address();
  await page.goto(`http://127.0.0.1:${address.port}/?play=afternoon-slice`);

  for (let lap = 1; lap <= 2; lap++) {
    await (lap === 1 ? page.getByRole('button', { name: /翻开地图/ }) : replay).click();
    if (lap === 1) {
      await page.locator('section').waitFor({ state: 'hidden' });
      await page.waitForTimeout(11_250);
      await screenshot('wide_planet');
    }
    await open.waitFor({ timeout: 24_000 });
    assert.equal((await cues()).length, lap - 1);
    if (lap === 1) {
      await screenshot('closed');
      await page.keyboard.down('Space');
      await page.getByText('水急了，松一松', { exact: true }).waitFor();
      await page.waitForTimeout(1400);
      await screenshot('overflow');
      await page.keyboard.up('Space');
      await page.getByText('小满把纸船拨回来', { exact: true }).waitFor();
      await open.waitFor({ timeout: 10_000 });
      await screenshot('recovered');
      assert.deepEqual(await cues(), []);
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
    if (lap === 1) {
      await screenshot('xiaoman_release');
      await page.waitForTimeout(6400);
      await screenshot('arch-approach');
    }
    await page.waitForFunction(expected => window.sliceCues.length === expected, lap, { timeout: 20_000 });
    await screenshot(`crossing-${lap}`);
    if (lap === 1) {
      await page.getByText('……明天真要走啊？', { exact: true }).waitFor();
      await screenshot('shot3_framing');
    }
    await replay.waitFor({ timeout: 30_000 });
    assert.deepEqual(await cues(), Array(lap).fill(124.5));
    await screenshot(`return-${lap}`);
    console.log(`Edge ${browser.version()}, lap ${lap}: gate balanced, bridge cleared, one Childhood cue, return complete.`);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  await new Promise((resolve, reject) => server.httpServer.close(error => error ? reject(error) : resolve()));
}
