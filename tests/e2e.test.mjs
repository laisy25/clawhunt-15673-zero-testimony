import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { existsSync } from 'node:fs';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { EVIDENCE, SOLUTION } from '../src/core/puzzle.js';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const dist = join(root, 'dist');
const shots = join(root, 'docs', 'screenshots');
const evidenceDir = join(root, 'evidence');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml'
};

function findBrowser() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  ].filter(Boolean);
  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate;
  }
  try {
    const bundled = chromium.executablePath();
    if (bundled && existsSync(bundled)) return bundled;
  } catch {
    // ignore
  }
  throw new Error('No Chromium/Chrome/Edge found. Set CHROME_PATH.');
}

function startStaticServer(dir) {
  return new Promise((resolveServer) => {
    const server = createServer(async (req, res) => {
      try {
        const requestUrl = new URL(req.url || '/', 'http://127.0.0.1');
        if (req.method !== 'GET' && req.method !== 'HEAD') {
          res.writeHead(405).end('method not allowed');
          return;
        }
        let pathname = decodeURIComponent(requestUrl.pathname);
        if (pathname === '/' || pathname === '') pathname = '/index.html';
        const target = resolve(dir, `.${pathname}`);
        if (!target.startsWith(resolve(dir))) {
          res.writeHead(403).end('forbidden');
          return;
        }
        const data = await readFile(target);
        res.writeHead(200, {
          'content-type': MIME[extname(target)] || 'application/octet-stream',
          'cache-control': 'no-store'
        });
        res.end(req.method === 'HEAD' ? undefined : data);
      } catch {
        res.writeHead(404).end('not found');
      }
    });
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      resolveServer({ server, port: address.port });
    });
  });
}

async function main() {
  await mkdir(shots, { recursive: true });
  await mkdir(evidenceDir, { recursive: true });
  assert.equal(existsSync(join(dist, 'index.html')), true, 'run npm run build first');

  const { server, port } = await startStaticServer(dist);
  const base = `http://127.0.0.1:${port}/`;
  const executablePath = findBrowser();
  const browser = await chromium.launch({
    executablePath,
    headless: true,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
  });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 1
  });

  const consoleErrors = [];
  const pageErrors = [];
  const failedRequests = [];
  const blockedRequests = [];
  const badResponses = [];

  await context.route('**/*', async (route) => {
    const url = route.request().url();
    if (url.startsWith(base) || url.startsWith('data:')) {
      await route.continue();
      return;
    }
    blockedRequests.push(url);
    await route.abort();
  });

  const page = await context.newPage();
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (error) => pageErrors.push(error.message));
  page.on('requestfailed', (request) => failedRequests.push(request.url()));
  page.on('response', (response) => {
    if (response.status() >= 400) badResponses.push(`${response.status()} ${response.url()}`);
  });

  const steps = [];
  const record = (name, data = {}) => steps.push({ name, ...data });
  const state = () => page.evaluate(() => window.__ZERO__.getState());
  const hotspotScreen = (id) => page.evaluate((hotspotId) => window.__ZERO__.hotspotScreen(hotspotId), id);

  await page.goto(`${base}?test=1`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__ZERO__?.ready === true, null, { timeout: 30000 });
  await page.evaluate(() => window.__ZERO__.test.freeze());
  await page.waitForTimeout(900);

  const info = await page.evaluate(() => window.__ZERO__.getInfo());
  assert.equal(info.playcanvas, '2.25.0');
  assert.match(info.deviceType, /webgl/);
  assert.equal(info.hotspots.length, 8);
  assert.equal(await page.locator('#title-screen').isVisible(), true);
  assert.equal(await page.locator('#hud').isVisible(), false);
  assert.equal((await page.locator('h1').innerText()).replace(/\s+/g, ''), '零点证词');
  assert.ok((await page.locator('canvas').evaluate((canvas) => canvas.width)) > 0);
  assert.ok((await page.locator('canvas').evaluate((canvas) => canvas.height)) > 0);
  await page.screenshot({ path: join(shots, '01-title.png') });
  record('title', {
    title: (await page.locator('h1').innerText()).replace(/\s+/g, ''),
    playcanvas: info.playcanvas,
    deviceType: info.deviceType,
    hotspots: info.hotspots.length
  });

  await page.locator('#btn-start').click();
  await page.waitForFunction(() => window.__ZERO__.getState().mode === 'investigating');
  await page.waitForTimeout(500);
  assert.equal(await page.locator('#hud').isVisible(), true);
  assert.equal(await page.locator('#hotspot-labels').isVisible(), true);
  assert.equal(await page.locator('.hotspot-label').count(), 8);
  await page.screenshot({ path: join(shots, '02-gameplay.png') });
  record('start', { state: await state() });

  // Real mouse drag rotates the PlayCanvas camera; the labels follow the projection.
  const beforeOrbit = await page.evaluate(() => window.__ZERO__.getCamera());
  await page.mouse.move(1090, 680);
  await page.mouse.down();
  await page.mouse.move(1180, 730, { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(250);
  const afterOrbit = await page.evaluate(() => window.__ZERO__.getCamera());
  assert.ok(Math.abs(afterOrbit.yaw - beforeOrbit.yaw) > 0.05, 'drag must rotate the camera');
  assert.equal(await page.locator('#evidence-modal').isVisible(), false);
  record('orbit', { before: beforeOrbit.yaw, after: afterOrbit.yaw });
  await page.evaluate(() => window.__ZERO__.resetCamera());
  await page.waitForTimeout(200);

  // Real canvas clicks on the 3D projection of each hotspot. The safe is special:
  // it opens a keypad first, accepts a wrong code, then opens the safe.
  let evidenceShot = false;
  for (const evidence of EVIDENCE) {
    const point = await hotspotScreen(evidence.id);
    assert.equal(point.visible, true, `${evidence.id} must be on screen`);
    const topElement = await page.evaluate(
      ({ x, y }) => {
        const element = document.elementFromPoint(x, y);
        return element ? `${element.tagName}#${element.id}` : null;
      },
      point
    );
    assert.equal(topElement, 'CANVAS#game', `${evidence.id} must be clickable through the canvas`);

    await page.mouse.click(point.x, point.y);
    if (evidence.id === 'safe') {
      await page.waitForFunction(() => !document.getElementById('safe-modal').classList.contains('is-hidden'));
      assert.equal(await page.locator('#safe-modal').isVisible(), true);
      await page.screenshot({ path: join(shots, '04-safe.png') });
      await page.locator('[data-digit="1"]').click();
      await page.locator('[data-digit="1"]').click();
      await page.locator('[data-digit="1"]').click();
      await page.locator('[data-digit="1"]').click();
      await page.locator('#btn-safe-enter').click();
      await page.waitForFunction(() => document.getElementById('safe-feedback').textContent.includes('密码错误'));
      assert.equal((await state()).safeUnlocked, false);
      await page.locator('[data-digit="2"]').click();
      await page.locator('[data-digit="2"]').click();
      await page.locator('[data-digit="1"]').click();
      await page.locator('[data-digit="0"]').click();
      assert.equal(await page.locator('#safe-display').innerText(), '2210');
      await page.locator('#btn-safe-enter').click();
    }

    await page.waitForFunction(() => !document.getElementById('evidence-modal').classList.contains('is-hidden'));
    const title = await page.locator('#evidence-title').innerText();
    assert.equal(title, evidence.title);
    if (!evidenceShot) {
      await page.screenshot({ path: join(shots, '03-evidence.png') });
      evidenceShot = true;
    }
    await page.locator('#btn-collect').click();
    await page.waitForFunction(
      (id) => window.__ZERO__.getState().collected.includes(id),
      evidence.id
    );
    const now = await state();
    assert.equal(now.collectedCount, EVIDENCE.indexOf(evidence) + 1);
    assert.equal(await page.locator('#hud-evidence').innerText(), `${now.collectedCount} / 8`);
    record('collect', { id: evidence.id, title, count: now.collectedCount });
    await page.waitForTimeout(180);
  }

  assert.equal((await state()).collectedCount, 8);
  assert.equal(await page.locator('#btn-deduction').isEnabled(), true);
  assert.equal(await page.locator('#evidence-modal').isVisible(), false);

  // The casefile lists all eight found items; the label path can reopen one.
  await page.locator('#btn-casefile').click();
  await page.waitForFunction(() => !document.getElementById('casefile-modal').classList.contains('is-hidden'));
  assert.equal(await page.locator('#casefile-list .case-item').count(), 8);
  assert.equal(await page.locator('#casefile-list .case-item.is-missing').count(), 0);
  await page.screenshot({ path: join(shots, '05-casefile.png') });
  await page.locator('#btn-casefile-close').click();
  await page.locator('.hotspot-label[data-hotspot="clock"]').click();
  await page.waitForFunction(() => !document.getElementById('evidence-modal').classList.contains('is-hidden'));
  assert.equal(await page.locator('#evidence-title').innerText(), '停摆的挂钟');
  assert.equal(await page.locator('#btn-collect').isEnabled(), false);
  await page.locator('#btn-evidence-close').click();
  record('casefileAndLabel', { caseItems: 8 });

  // A wrong conclusion is recorded and keeps the case open.
  await page.locator('#btn-deduction').click();
  await page.waitForFunction(() => !document.getElementById('deduction-modal').classList.contains('is-hidden'));
  assert.equal(await page.locator('#deduction-evidence .deduction-evidence-item').count(), 8);
  await page.screenshot({ path: join(shots, '06-deduction.png') });
  await page.selectOption('#ans-suspect', 'archivist');
  await page.selectOption('#ans-location', SOLUTION.location);
  await page.selectOption('#ans-time', SOLUTION.time);
  await page.selectOption('#ans-method', SOLUTION.method);
  await page.locator('#btn-accuse').click();
  await page.waitForFunction(() => document.getElementById('accusation-feedback').textContent.includes('证据链不成立'));
  assert.equal((await state()).attempts, 1);
  assert.equal((await state()).mode, 'investigating');
  record('wrongConclusion', { attempts: (await state()).attempts });

  // The correct four-part answer closes the case.
  await page.selectOption('#ans-suspect', SOLUTION.suspect);
  await page.selectOption('#ans-location', SOLUTION.location);
  await page.selectOption('#ans-time', SOLUTION.time);
  await page.selectOption('#ans-method', SOLUTION.method);
  await page.locator('#btn-accuse').click();
  await page.waitForFunction(() => window.__ZERO__.getState().mode === 'solved');
  await page.waitForTimeout(250);
  assert.equal(await page.locator('#result-screen').isVisible(), true);
  assert.equal((await page.locator('#result-title').innerText()).replace(/\s+/g, ''), '证据链闭合');
  const solutionText = (await page.locator('#result-solution').innerText()).replace(/\s+/g, '');
  assert.ok(solutionText.includes('闻栖'));
  assert.ok(solutionText.includes('修复台'));
  assert.ok(solutionText.includes('22:40'));
  assert.ok(solutionText.includes('伪造封条'));
  assert.equal(await page.locator('#result-attempts').innerText(), '2');
  assert.equal(await page.locator('#result-evidence').innerText(), '8 / 8');
  await page.screenshot({ path: join(shots, '07-result.png') });
  const final = await state();
  assert.equal(final.mode, 'solved');
  assert.equal(final.safeUnlocked, true);
  record('solved', { answer: SOLUTION, attempts: final.attempts, evidence: final.collectedCount });

  // Restart clears the case and returns to the title.
  await page.locator('#btn-restart').click();
  await page.waitForFunction(() => window.__ZERO__.getState().mode === 'title');
  assert.equal(await page.locator('#title-screen').isVisible(), true);
  assert.equal(await page.locator('#result-screen').isVisible(), false);
  assert.equal((await state()).collectedCount, 0);
  record('restart', { mode: (await state()).mode });

  for (const [name, minimum] of [
    ['01-title.png', 40000],
    ['02-gameplay.png', 40000],
    ['03-evidence.png', 20000],
    ['04-safe.png', 20000],
    ['05-casefile.png', 20000],
    ['06-deduction.png', 20000],
    ['07-result.png', 20000]
  ]) {
    const info = await stat(join(shots, name));
    assert.ok(info.size > minimum, `${name} looks blank (${info.size} bytes)`);
  }

  assert.deepEqual(blockedRequests, [], `unexpected external requests: ${blockedRequests.join(', ')}`);
  assert.deepEqual(pageErrors, [], `page errors: ${pageErrors.join(' | ')}`);
  assert.deepEqual(consoleErrors, [], `console errors: ${consoleErrors.join(' | ')}`);
  assert.deepEqual(badResponses, [], `bad responses: ${badResponses.join(' | ')}`);
  assert.deepEqual(failedRequests, [], `failed requests: ${failedRequests.join(' | ')}`);

  const report = {
    status: 'PASS',
    generatedAt: new Date().toISOString(),
    browser: executablePath,
    viewport: '1280x800',
    base,
    playcanvas: info.playcanvas,
    deviceType: info.deviceType,
    checks: [
      'PlayCanvas 2.25.0 renders a WebGL canvas with 8 hotspots',
      'title screen and HUD transitions',
      'real mouse drag rotates the PlayCanvas camera',
      '8 evidence items are opened by real canvas clicks on projected 3D hotspots',
      'safe rejects 1111 and opens with 2210 from the patrol-board note',
      'all 8 items collect into the casefile and enable the conclusion',
      'casefile lists all 8 items; hotspot label reopens a collected item',
      'wrong conclusion is recorded and keeps the case open',
      'correct conclusion closes the case with the full reasoning',
      'restart clears the case and returns to the title',
      'zero external requests, page errors, console errors, HTTP errors'
    ],
    steps,
    diagnostics: { consoleErrors, pageErrors, blockedRequests, failedRequests, badResponses }
  };
  await writeFile(join(evidenceDir, 'e2e-report.json'), JSON.stringify(report, null, 2), 'utf8');
  console.log(
    JSON.stringify(
      {
        status: 'PASS',
        steps: steps.map((entry) => entry.name),
        screenshots: [
          '01-title.png',
          '02-gameplay.png',
          '03-evidence.png',
          '04-safe.png',
          '05-casefile.png',
          '06-deduction.png',
          '07-result.png'
        ]
      },
      null,
      2
    )
  );

  await browser.close();
  server.close();
}

main().catch((error) => {
  console.error(error.stack || error);
  process.exit(1);
});
