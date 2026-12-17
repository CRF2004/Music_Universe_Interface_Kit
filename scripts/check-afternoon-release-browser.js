import assert from 'node:assert/strict';

export default async function checkAfternoonRelease(page) {
  const start = page.getByRole('button', { name: '开始这个下午', exact: true });
  const restart = page.getByRole('button', { name: '重走这个下午', exact: true });
  const retryMusic = page.getByRole('button', { name: '重试配乐', exact: true });
  const score = /\/assets\/generated\/scott-buckley-childhood\.[^/]+\.ogg$/;
  const cottage = /\/assets\/generated\/afternoon-home\.[^/]+\.glb$/;
  const ambience = /\/assets\/generated\/wind-ambience\.[^/]+\.ogg$/;
  const manifest = '**/assets/generated/asset-manifest.json';
  const url = page.url();
  assert.equal(new URL(url).search, '?play=afternoon');
  assert.equal(await page.title(), '把下午带回家');

  const help = page.getByRole('button', { name: '打开试玩说明与署名' });
  await help.focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: '把下午带回家' });
  await dialog.getByRole('link', { name: /Scott Buckley/ }).waitFor();
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  assert.equal(await help.evaluate(button => button === document.activeElement), true);
  await start.click({ timeout: 30000 });
  await restart.waitFor();

  // A temporary audio outage permits entry and can recover without a reload.
  await page.route(score, route => route.fulfill({ status: 503 }));
  const ambienceFailure = page.waitForResponse(response => ambience.test(response.url()) && response.status() === 503);
  await page.route(ambience, route => route.fulfill({ status: 503 }));
  await page.reload();
  await ambienceFailure;
  await retryMusic.waitFor();
  await page.getByRole('button', { name: '先进入故事', exact: true }).click();
  await restart.waitFor();
  await page.unroute(score);
  await retryMusic.click();
  await page.locator('.afternoon-sound-menu > summary').click();
  await page.getByRole('button', { name: '暂停配乐', exact: true }).waitFor();
  await retryMusic.waitFor({ state: 'hidden' });
  await page.unroute(ambience);

  // A first-page manifest failure must be requested again by music retry.
  await page.route(manifest, route => route.fulfill({ status: 503 }));
  await page.reload();
  await retryMusic.waitFor();
  await page.unroute(manifest);
  await retryMusic.click();
  await retryMusic.waitFor({ state: 'hidden' });

  // A missing cottage uses its fallback, and reload resumes the full version.
  await page.route(cottage, route => route.fulfill({ status: 503 }));
  await page.reload();
  const reload = page.getByRole('button', { name: '重新载入场景', exact: true });
  await reload.waitFor();
  await start.click();
  await restart.waitFor();
  await page.unroute(cottage);
  await page.getByText('部分画面暂不可用', { exact: true }).click();
  await reload.click();
  await start.click({ timeout: 30000 });
  await restart.waitFor();
  assert.equal(await reload.count(), 0);
  return {
    checks: 4,
    expectedErrors: [/^Could not load \/assets\/generated\/(?:afternoon-home\.[a-f0-9]+\.glb|wind-ambience\.[a-f0-9]+\.ogg): .* responded with 503: Service Unavailable$/],
  };
}
