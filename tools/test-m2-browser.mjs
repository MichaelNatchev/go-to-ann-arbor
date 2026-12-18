import assert from 'node:assert/strict';
import { createReadStream, existsSync } from 'node:fs';
import { mkdir, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { tmpdir } from 'node:os';
import { chromium } from 'playwright';
import { TIME_TRIAL_RACES } from '../Web/js/time-trial-data.js';

const ROOT = resolve(new URL('..', import.meta.url).pathname);
const WEB = resolve(ROOT, 'Web');
const CHROMIUM = process.env.CHROMIUM_PATH || '/home/michael/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome';
const SCREENSHOTS = resolve(process.env.M2_SCREENSHOT_DIR || resolve(tmpdir(), `ann-arbor-m2-${process.pid}`));
const BASE_TIMEOUT = Number(process.env.M2_LOAD_TIMEOUT || 300_000);
const SKIP_TELEPORTS = process.env.M2_SKIP_TELEPORTS === '1';
const ERRORS_ONLY = process.env.M2_ERRORS_ONLY === '1';
const checks = [];
const pageErrors = [];
let server;
let browser;

function record(name, ok, details = '') {
  checks.push({ name, result: ok ? 'PASS' : 'FAIL', details });
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${details ? ` — ${details}` : ''}`);
}

async function clickFast(locator) {
  await locator.evaluate((el) => {
    if (!el.isConnected || el.disabled) throw new Error('Cannot activate a detached or disabled control');
    el.click();
  });
}

function moneyCents(cents) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD', minimumFractionDigits: cents % 100 === 0 ? 0 : 2, maximumFractionDigits: 2
  }).format(cents / 100);
}

function makeStaticServer() {
  const mime = {
    '.bin': 'application/octet-stream', '.css': 'text/css; charset=utf-8', '.glb': 'model/gltf-binary',
    '.gz': 'application/gzip', '.html': 'text/html; charset=utf-8', '.jpg': 'image/jpeg', '.js': 'text/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml'
  };
  return createServer(async (req, res) => {
    let requested;
    try { requested = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); }
    catch { res.writeHead(400).end('Bad request'); return; }
    const file = resolve(WEB, `.${requested === '/' ? '/index.html' : requested}`);
    if (file !== WEB && !file.startsWith(`${WEB}${sep}`)) { res.writeHead(403).end('Forbidden'); return; }
    try {
      const info = await stat(file);
      if (!info.isFile()) { res.writeHead(404).end('Not found'); return; }
      res.writeHead(200, { 'Content-Length': info.size, 'Content-Type': mime[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      createReadStream(file).pipe(res);
    } catch {
      // Chromium requests a favicon even though this game has no favicon link.
      // Keep that browser convention out of the app's resource-error check.
      if (requested === '/favicon.ico') res.writeHead(204).end();
      // Lamp writes this build marker in the packaged app. In a source checkout it
      // is absent by design, and lamp-game.js treats an unavailable marker as null.
      else if (requested === '/lamp-build.js') {
        res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8' }).end('export default null;');
      }
      else {
        console.warn(`HTTP 404 ${requested}`);
        res.writeHead(404).end('Not found');
      }
    }
  });
}

async function startServer() {
  server = makeStaticServer();
  await new Promise((done, fail) => {
    server.once('error', fail);
    server.listen(0, '127.0.0.1', done);
  });
  return `http://127.0.0.1:${server.address().port}/`;
}

async function appReady(page, url) {
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: BASE_TIMEOUT });
  await page.locator('#hud-toolbar').waitFor({ state: 'attached', timeout: 30_000 });
  try {
    await page.waitForFunction(() => document.getElementById('loading-overlay')?.classList.contains('hidden'), null, { timeout: BASE_TIMEOUT });
  } catch {
    const status = await page.locator('#loading-status').textContent().catch(() => 'loading status unavailable');
    throw new Error(`Game did not finish loading: ${status}; page errors: ${pageErrors.join(' | ')}`);
  }
  await page.waitForTimeout(1500);
}

async function forceSaveAndInspect(page) {
  return page.evaluate(async () => {
    const original = Object.getOwnPropertyDescriptor(document, 'hidden');
    try {
      Object.defineProperty(document, 'hidden', { configurable: true, value: true });
      document.dispatchEvent(new Event('visibilitychange'));
    } finally {
      if (original) Object.defineProperty(document, 'hidden', original);
      else delete document.hidden;
    }
    const player = JSON.parse(localStorage.getItem('lamp.save.player') || 'null');
    const timeTrials = JSON.parse(localStorage.getItem('lamp.save.timeTrials') || 'null');
    const { nearestRoads, blockAt } = await import(new URL('./js/city-config.js', location.href));
    const car = player?.entities?.car;
    if (!car) return { player, car: null, timeTrials, closest: null, block: null };

    const axisDifference = (a, b) => {
      const twoPi = Math.PI * 2;
      const delta = Math.abs((((a - b) % twoPi) + twoPi) % twoPi);
      const folded = Math.min(delta, twoPi - delta);
      return Math.min(folded, Math.PI - folded);
    };
    let closest = null, aligned = null;
    for (const item of nearestRoads(car.x, car.z, 40)) {
      const pts = item.road.pts;
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i];
        const dx = b.x - a.x, dz = b.z - a.z, len2 = dx * dx + dz * dz || 1;
        const t = Math.max(0, Math.min(1, ((car.x - a.x) * dx + (car.z - a.z) * dz) / len2));
        const distance = Math.hypot(a.x + dx * t - car.x, a.z + dz * t - car.z);
        const roadHeading = Math.atan2(dx, dz);
        const headingError = axisDifference(car.heading, roadHeading);
        if (!closest || distance < closest.distance) closest = { name: item.road.name, distance, headingError };
        if (headingError <= 0.35 && (!aligned || distance < aligned.distance)) aligned = { name: item.road.name, distance, headingError };
      }
    }
    const block = blockAt(car.x, car.z);
    return {
      player,
      car,
      timeTrials,
      closest,
      aligned,
      block: block ? { park: Boolean(block.park), name: block.name || block.parkName || null } : null
    };
  });
}

async function teleportCheck(page, race, endpointKey, screenshotDir) {
  const endpoint = race[endpointKey];
  const label = `${race.id} ${endpointKey} (${endpoint.name})`;
  try {
    console.log(`CHECK ${label}`);
    if (!(await page.locator('#time-trials-popover').evaluate((el) => el.matches(':popover-open')))) {
      await clickFast(page.locator('#btn-time-trials'));
    }
    const expanded = page.locator('.tt-race-toggle[aria-expanded="true"]');
    while (await expanded.count()) {
      if (await expanded.first().getAttribute('data-race-id') === race.id) break;
      await clickFast(expanded.first());
    }
    const card = page.locator('.tt-race-card').filter({ hasText: race.name });
    if (await card.locator('.tt-race-toggle').getAttribute('aria-expanded') !== 'true') await clickFast(card.locator('.tt-race-toggle'));
    const raceButton = card.getByRole('button', { name: new RegExp(`Race ${race.name}`) });
    assert.equal(await raceButton.isDisabled(), true, 'Race remains disabled until M3');
    await clickFast(card.locator(`[data-action="teleport"][data-endpoint="${endpointKey}"]`));
    await page.waitForTimeout(1200);

    const safeName = `${race.id}-${endpointKey}`;
    const screenshot = resolve(screenshotDir, `${safeName}.png`);
    await page.screenshot({ path: screenshot, animations: 'disabled' });
    const state = await forceSaveAndInspect(page);
    assert.equal(state.player?.activeMode, 'car', `Active mode should be car; got ${state.player?.activeMode}`);
    assert.ok(state.car, 'Saved player state should contain car position and heading');
    assert.ok(state.player?.carLook?.kind, 'Saved player state should identify the active car look');
    const anchorError = Math.hypot(state.car.x - endpoint.x, state.car.z - endpoint.z);
    assert.ok(anchorError <= 20, `Car should land near anchor; error ${anchorError.toFixed(1)} m`);
    assert.ok(state.closest && state.closest.distance <= 12, `Nearest road should be within 12 m: ${JSON.stringify(state.closest)}`);
    assert.ok(state.aligned, `Heading should follow a nearby road: ${JSON.stringify(state.closest)}`);
    assert.equal(state.block, null, `Car is inside a mapped city block: ${JSON.stringify(state.block)}`);
    assert.ok(state.car.heading != null && Number.isFinite(state.car.heading), 'Car heading should be finite');
    const expectedHeadingError = Math.abs(Math.atan2(Math.sin(state.car.heading - endpoint.heading), Math.cos(state.car.heading - endpoint.heading)));
    assert.ok(expectedHeadingError <= 0.08, `Heading differs from authored anchor by ${expectedHeadingError.toFixed(3)} rad`);
    assert.equal(state.timeTrials, null, 'Endpoint teleport should not save or pay time-trial progress');
    assert.equal(await page.locator('[data-time-trial-timer], .time-trial-timer').count(), 0, 'M2 should not show a race timer');
    record(`Teleport ${label}`, true,
      `mode=car, anchor Δ=${anchorError.toFixed(1)} m, road=${state.closest.name} (${state.closest.distance.toFixed(1)} m), heading aligned; screenshot=${screenshot}`);
    return { label, screenshot, state, ok: true };
  } catch (error) {
    record(`Teleport ${label}`, false, error.message);
    return { label, ok: false, error: error.message };
  }
}

async function run() {
  assert.ok(existsSync(CHROMIUM), `Chromium executable missing: ${CHROMIUM}`);
  assert.ok(!SCREENSHOTS.startsWith(`${ROOT}${sep}`), 'Screenshots must stay outside the repository');
  if (!ERRORS_ONLY) await mkdir(SCREENSHOTS, { recursive: true });
  const url = await startServer();
  browser = await chromium.launch({
    headless: true,
    executablePath: CHROMIUM,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-vulkan=swiftshader', '--disable-vulkan-surface']
  });
  const context = await browser.newContext({ viewport: { width: 1280, height: 820 }, deviceScaleFactor: 1 });
  await context.addInitScript(() => {
    const pads = [0, 1].map((index) => ({
      id: `M2 virtual pad ${index}`, index, connected: true, mapping: 'standard', timestamp: 1,
      axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 }))
    }));
    Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => pads });
    window.__m2PressPadButton = (index, button, pressed) => {
      const target = pads[index]?.buttons[button];
      if (target) { target.pressed = pressed; target.value = pressed ? 1 : 0; }
    };
  });
  let page = await context.newPage();
  page.setDefaultTimeout(20_000);
  const collectPageErrors = (target) => {
    target.on('pageerror', (error) => pageErrors.push(error.message));
    target.on('console', (message) => { if (message.type() === 'error') pageErrors.push(`console: ${message.text()}`); });
  };
  collectPageErrors(page);
  await appReady(page, url);

  if (ERRORS_ONLY) {
    console.log(JSON.stringify({ mode: 'browser-errors-only', pageErrors }, null, 2));
    if (pageErrors.length) process.exitCode = 1;
    return;
  }

  const toolbar = await page.evaluate(() => ['btn-teleport', 'btn-time-trials', 'btn-car-shop', 'btn-open-map']
    .map((id) => document.getElementById(id)?.querySelector('.tool-label')?.textContent?.trim() || (id === 'btn-open-map' ? 'Map' : '')));
  record('Toolbar order', JSON.stringify(toolbar) === JSON.stringify(['Teleport', 'Time Trials', 'Shop', 'Map']), toolbar.join(' → '));

  await clickFast(page.locator('#btn-time-trials'));
  const raceCount = await page.locator('.tt-race-card').count();
  const targetValues = await page.locator('.tt-target-value').allTextContents();
  record('Time Trials menu', raceCount === 5 && targetValues.length === 15 && targetValues.every((value) => value.trim() === '—'),
    `${raceCount} races; ${targetValues.length} target values (${[...new Set(targetValues.map((v) => v.trim()))].join(', ')})`);
  const firstRace = page.locator('.tt-race-card').first();
  await clickFast(firstRace.locator('.tt-race-toggle'));
  const firstActions = await firstRace.locator('.tt-race-actions button').count();
  const firstRaceDisabled = await firstRace.locator('.tt-race-actions button').first().isDisabled();
  record('Expanded race actions', firstActions === 3 && firstRaceDisabled,
    `actions=${firstActions}; Race disabled=${firstRaceDisabled}`);
  const teleportResults = [];
  if (!SKIP_TELEPORTS) {
    for (const race of TIME_TRIAL_RACES) {
      teleportResults.push(await teleportCheck(page, race, 'start', SCREENSHOTS));
      teleportResults.push(await teleportCheck(page, race, 'finish', SCREENSHOTS));
    }

    // Ten consecutive world teleports and captures can leave software WebGPU's tab
    // unresponsive. Reload into a fresh game session before checking the shop and pads.
    await page.close();
    page = await context.newPage();
    page.setDefaultTimeout(20_000);
    collectPageErrors(page);
    await appReady(page, url);
  }

  await clickFast(page.locator('#btn-car-shop'));
  const shop = await page.locator('.shop-product').evaluateAll((rows) => rows.map((row) => ({
    name: row.querySelector('.shop-product-name')?.textContent?.trim(),
    status: row.querySelector('.shop-product-cost')?.textContent?.trim(),
    action: row.querySelector('[data-shop-action]')?.textContent?.trim(),
    disabled: row.querySelector('[data-shop-action]')?.disabled
  })));
  const expectedShop = [
    ['Sports', 'Owned'], ['Coupe', '$1'], ['Muscle', '$1'], ['GT', '$1'], ['Roadster', '$1'], ['Supercar', '$2']
  ];
  const shopMatches = JSON.stringify(shop.map(({ name, status }) => [name, status])) === JSON.stringify(expectedShop);
  record('Shop products and prices', shopMatches, JSON.stringify(shop.map(({ name, status }) => [name, status])));
  const balance = (await page.locator('#car-shop-balance').innerText()).replace(/\s+/g, ' ').trim();
  const buyButtons = page.locator('[data-shop-action="buy"]');
  const allBuysDisabled = (await buyButtons.count()) === 5 && await buyButtons.evaluateAll((els) => els.every((el) => el.disabled));
  await buyButtons.first().evaluate((el) => el.click());
  const apiPurchase = await page.evaluate(async () => {
    const { TimeTrialProgress } = await import('./js/time-trial-progress.js');
    let writes = 0;
    const progress = new TimeTrialProgress({ loadFn: () => null, saveFn: () => { writes++; return true; } });
    const attempt = progress.purchase('coupe');
    return { reason: attempt.reason, ownsCoupe: progress.owns('coupe'), writes };
  });
  record('Shop zero-balance refusal', balance.includes('$0') && allBuysDisabled && apiPurchase.reason === 'insufficient-funds'
    && !apiPurchase.ownsCoupe && apiPurchase.writes === 0,
  `balance=${balance}; all Buy buttons disabled=${allBuysDisabled}; progress purchase=${JSON.stringify(apiPurchase)}`);
  await page.keyboard.press('Escape');

  await page.evaluate(() => window.__m2PressPadButton(1, 8, true));
  await page.waitForFunction(() => document.body.classList.contains('split'), null, { timeout: 15_000 }).catch(() => {});
  await page.evaluate(() => window.__m2PressPadButton(1, 8, false));
  const splitCheck = await page.evaluate(() => {
    const trials = document.getElementById('btn-time-trials');
    const shop = document.getElementById('btn-car-shop');
    return {
      split: document.body.classList.contains('split'),
      trialsDisabled: trials.disabled,
      shopDisabled: shop.disabled,
      trialsDisplay: getComputedStyle(trials).display,
      shopDisplay: getComputedStyle(shop).display
    };
  });
  record('Split-screen menu availability', splitCheck.split && splitCheck.trialsDisabled && splitCheck.shopDisabled
    && splitCheck.trialsDisplay === 'none' && splitCheck.shopDisplay === 'none', JSON.stringify(splitCheck));

  await page.evaluate(() => window.__m2PressPadButton(1, 8, true));
  await page.waitForFunction(() => !document.body.classList.contains('split'), null, { timeout: 15_000 }).catch(() => {});
  await page.evaluate(() => window.__m2PressPadButton(1, 8, false));

  if (pageErrors.length) record('Browser page errors', false, pageErrors.slice(0, 8).join(' | '));
  else record('Browser page errors', true, 'none');

  const failures = checks.filter((item) => item.result === 'FAIL');
  console.log(JSON.stringify({ screenshotDirectory: SCREENSHOTS, checks, teleportResults: teleportResults.map(({ label, ok, error }) => ({ label, ok, error })) }, null, 2));
  if (failures.length) process.exitCode = 1;
}

try {
  await run();
} catch (error) {
  console.error(error?.stack || error);
  process.exitCode = 1;
} finally {
  await browser?.close();
  if (server?.listening) await new Promise((done) => server.close(done));
}
