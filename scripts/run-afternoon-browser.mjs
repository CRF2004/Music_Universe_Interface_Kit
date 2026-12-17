import { access, mkdir } from 'node:fs/promises';
import { createServer } from 'vite';
import { browserLaunchEnvironment, findBrowserExecutable } from './browser-regression-harness.mjs';

const suites = {
  hands: () => import('./check-afternoon-hands-browser.js'),
  ending: () => import('./check-afternoon-ending-browser.js'),
  creek: () => import('./check-afternoon-creek-browser.js'),
  route: () => import('./check-afternoon-game-ui-browser.js'),
  transition: () => import('./check-afternoon-music-transition-browser.js'),
  lifecycle: () => import('./check-afternoon-game-ui-lifecycle-browser.js'),
  release: () => import('./check-afternoon-release-browser.js'),
  departure: () => import('./check-afternoon-departure-browser.js'),
  walk: () => import('./check-afternoon-route-browser.js'),
  story: () => import('./check-afternoon-story-browser.js'),
  'profile-creek': () => import('./profile-afternoon-creek-browser.js'),
  'profile-home': () => import('./profile-afternoon-home-browser.js'),
};
const args = process.argv.slice(2);
const option = name => args.find(arg => arg.startsWith(`--${name}=`))?.slice(name.length + 3);
const dev = args.includes('--dev');
const codespaceDev = dev && process.env.CODESPACES === 'true';
const suite = option('suite') ?? 'route';
const selected = suite === 'quick' ? ['transition', 'lifecycle'] : [suite];
const browserName = option('browser');
if ((!dev && !selected.every(name => Object.hasOwn(suites, name))) ||
    (browserName && !['chrome', 'edge'].includes(browserName))) {
  throw new Error(`Use --suite=quick or one of ${Object.keys(suites).join(', ')}. Use --browser=chrome or --browser=edge for an installed browser.`);
}

const route = new URLSearchParams(suite === 'release'
  ? 'play=afternoon'
  : 'study=coastal&play=afternoon-whitebox&story=rehearsal&e2e=1');
for (const [name, value] of new URLSearchParams(option('query'))) route.set(name, value);
if (suite === 'walk') route.delete('story');
if (suite === 'transition' || suite === 'quick') route.set('e2e', '1');

await access('public/assets/generated/asset-manifest.json').catch(() => {
  throw new Error('Run npm run assets:build once before starting the Afternoon dev server.');
});
const vite = await createServer({
  server: { host: codespaceDev ? '0.0.0.0' : '127.0.0.1', port: dev ? 3000 : 5173, strictPort: dev, hmr: dev ? undefined : false },
});
let browser;
try {
  await vite.listen();
  const address = vite.httpServer?.address();
  if (!address || typeof address === 'string') throw new Error('Cannot resolve the Afternoon dev server port.');
  const url = `http://127.0.0.1:${address.port}/?${route}`;
  console.log(url);
  if (dev) {
    await new Promise(resolve => {
      process.once('SIGINT', resolve);
      process.once('SIGTERM', resolve);
    });
  } else {
    const { chromium } = await import('playwright');
    const executablePath = browserName ? await findBrowserExecutable(browserName) : process.env.CHROME_BIN;
    browser = await chromium.launch({
      executablePath,
      headless: !args.includes('--headed'),
      env: browserLaunchEnvironment(),
      args: args.includes('--hardware') || args.includes('--headed')
        ? []
        : ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
    });
    await mkdir('output/playwright', { recursive: true });
    for (const name of selected) {
      const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      try {
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.goto(url);
        const { default: run } = await suites[name]();
        const result = await run(page).catch(async error => {
          const state = await page.evaluate(() => {
            const narrative = window.__MUSIC_UNIVERSE_WORLD_E2E__?.getSnapshot().afternoonNarrative;
            return {
              node: narrative?.node, inReach: narrative?.inReach, music: narrative?.musicRequest,
              audio: narrative?.audio, focus: document.activeElement?.outerHTML.slice(0, 200),
              trace: window.__AFTERNOON_MUSIC_TRANSITIONS_E2E__?.slice(-4),
            };
          }).catch(() => null);
          console.error(`${name} failed`, { state, errors });
          await page.screenshot({ path: `output/playwright/afternoon-${name}-failure.png`, timeout: 5_000 }).catch(() => {});
          throw error;
        });
        const unexpectedErrors = errors.filter(message => !result?.expectedErrors?.some(pattern => pattern.test(message)));
        if (unexpectedErrors.length) throw new Error(`Browser errors: ${unexpectedErrors.join('\n')}`);
        const count = Array.isArray(result?.checks) ? result.checks.length : result?.checks;
        console.log(`${name}: ${typeof count === 'number' ? `${count} checks passed` : 'completed'}${result?.storySeconds ? ` (${result.storySeconds}s)` : ''}`);
      } finally {
        await context.close();
      }
    }
  }
} finally {
  try {
    await browser?.close();
  } finally {
    await vite.close();
  }
}
