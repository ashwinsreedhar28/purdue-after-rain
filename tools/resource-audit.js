// Reusable Quality-vs-Resource Intensity Audit CLI for Purdue After Rain.
// Usage: node tools/resource-audit.js [label]
// Runs on an isolated port (default 5499) and checks Desktop GPU-synced ms/frame,
// Low/Medium/High peak draw calls & triangles, geometry/texture leak delta, and
// iPhone 13 mobile tracked RAM/VRAM against strict guardrails.

import { chromium, devices } from 'playwright';
import { spawn } from 'node:child_process';
import { once } from 'node:events';

const label = process.argv[2] || 'audit';
const port = Number(process.env.AUDIT_PORT) || 5499;

const BUDGETS = {
  desktopMs: 8.5,
  lowCalls: 240,
  lowTris: 520000,
  medCalls: 320,
  medTris: 720000,
  highCalls: 380,
  highTris: 860000,
  mobileTotalMB: 300,
  mobileCanvasMB: 35,
  mobileTexMB: 35,
};

const server = spawn(process.execPath, ['tools/serve.js'], {
  env: { ...process.env, PORT: String(port) },
  stdio: ['ignore', 'pipe', 'inherit'],
});

let browser;
try {
  await once(server.stdout, 'data');
  browser = await chromium.launch({
    channel: process.env.PLAYWRIGHT_BUNDLED ? undefined : 'chrome',
    args: ['--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'],
  });

  // 1. Desktop audit (solo so GPU timing has zero contention)
  const dCtx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const dPage = await dCtx.newPage();
  const dErrors = [];
  dPage.on('pageerror', e => dErrors.push(e.message));
  dPage.on('console', m => { if (m.type() === 'error') dErrors.push(m.text()); });

  await dPage.goto('http://127.0.0.1:' + port);
  await dPage.locator('#play:not(:disabled)').waitFor({ timeout: 45000 });
  await dPage.locator('#play').click();

  const desktop = await dPage.evaluate(() => {
    const stops = [
      ['Engineering Fountain', 'Low'],
      ['Purdue Bell Tower', 'Medium'],
      ['Purdue Memorial Union', 'High'],
      ['WALC', 'Low'],
      ['Harry’s Chocolate Shop', 'Medium'],
      ['Mackey Arena', 'High'],
      ['CoRec', 'Low'],
      ['210 W Wood Street', 'Medium'],
      ['Neon Cactus', 'High'],
    ];
    const peak = { Low: { calls: 0, tris: 0, stop: '' }, Medium: { calls: 0, tris: 0, stop: '' }, High: { calls: 0, tris: 0, stop: '' } };
    let glErrors = 0;

    function pass() {
      for (const [stop, tier] of stops) {
        campusDebug.setQuality(tier);
        campusDebug.travel(stop);
        campusDebug.step(4);
        const b = campusDebug.bench(3);
        if (b.error !== 0) glErrors++;
        if (b.calls > peak[tier].calls) { peak[tier].calls = b.calls; peak[tier].stop = stop; }
        if (b.triangles > peak[tier].tris) peak[tier].tris = b.triangles;
      }
      campusDebug.setQuality('Medium');
      campusDebug.travel('Engineering Fountain');
      campusDebug.step(4);
    }

    campusDebug.setQuality('Medium');
    campusDebug.travel('Engineering Fountain');
    campusDebug.step(3);
    const groundBench = campusDebug.bench(8);

    pass();
    const mem1 = campusDebug.memory();
    pass();
    const mem2 = campusDebug.memory();
    return { groundBench, peak, mem1, mem2, glErrors };
  });
  await dCtx.close();

  // 2. iPhone 13 Mobile audit
  const mCtx = await browser.newContext(devices['iPhone 13']);
  const mPage = await mCtx.newPage();
  const mErrors = [];
  mPage.on('pageerror', e => mErrors.push(e.message));
  mPage.on('console', m => { if (m.type() === 'error') mErrors.push(m.text()); });
  await mPage.goto('http://127.0.0.1:' + port);
  await mPage.locator('#play:not(:disabled)').waitFor({ timeout: 45000 });
  await mPage.locator('#play').click();
  const mobile = await mPage.evaluate(() => window.campusDebug.mobileMemory());
  await mCtx.close();

  const geoLeak = desktop.mem2.geometries - desktop.mem1.geometries;
  const texLeak = desktop.mem2.textures - desktop.mem1.textures;

  const rows = [
    ['Desktop Ground ms/frame', desktop.groundBench.ms.toFixed(2) + ' ms', '<= ' + BUDGETS.desktopMs + ' ms', desktop.groundBench.ms <= BUDGETS.desktopMs],
    ['Desktop Ground calls', desktop.groundBench.calls, '<= 280', desktop.groundBench.calls <= 280],
    ['Peak Low calls / tris', `${desktop.peak.Low.calls} / ${desktop.peak.Low.tris} (${desktop.peak.Low.stop})`, `<= ${BUDGETS.lowCalls} / ${BUDGETS.lowTris}`, desktop.peak.Low.calls <= BUDGETS.lowCalls && desktop.peak.Low.tris <= BUDGETS.lowTris],
    ['Peak Medium calls / tris', `${desktop.peak.Medium.calls} / ${desktop.peak.Medium.tris} (${desktop.peak.Medium.stop})`, `<= ${BUDGETS.medCalls} / ${BUDGETS.medTris}`, desktop.peak.Medium.calls <= BUDGETS.medCalls && desktop.peak.Medium.tris <= BUDGETS.medTris],
    ['Peak High calls / tris', `${desktop.peak.High.calls} / ${desktop.peak.High.tris} (${desktop.peak.High.stop})`, `<= ${BUDGETS.highCalls} / ${BUDGETS.highTris}`, desktop.peak.High.calls <= BUDGETS.highCalls && desktop.peak.High.tris <= BUDGETS.highTris],
    ['Steady-state Geo / Tex delta', `${geoLeak} / ${texLeak}`, '<= 4 / 2', geoLeak <= 4 && texLeak <= 2],
    ['Mobile Total Tracked RAM', mobile.totalTrackedMB + ' MB', '<= ' + BUDGETS.mobileTotalMB + ' MB', mobile.totalTrackedMB <= BUDGETS.mobileTotalMB],
    ['Mobile Canvas / Tex GPU MB', `${mobile.canvasMB} / ${mobile.textureGpuMB} MB`, `<= ${BUDGETS.mobileCanvasMB} / ${BUDGETS.mobileTexMB} MB`, mobile.canvasMB <= BUDGETS.mobileCanvasMB && mobile.textureGpuMB <= BUDGETS.mobileTexMB],
    ['GL / Console / Page Errors', `${desktop.glErrors} / ${dErrors.length} / ${mErrors.length}`, '0 / 0 / 0', desktop.glErrors === 0 && dErrors.length === 0 && mErrors.length === 0],
  ];

  console.log(`\n=== Resource Audit [${label}] ===`);
  console.table(rows.map(([Metric, Actual, Budget, Pass]) => ({ Metric, Actual, Budget, Status: Pass ? 'PASS' : 'FAIL' })));
  if (dErrors.length) console.error('Desktop errors:', dErrors);
  if (mErrors.length) console.error('Mobile errors:', mErrors);

  const failed = rows.filter(r => !r[3]);
  if (failed.length) {
    console.error(`RESOURCE AUDIT FAILED (${failed.length} guardrail(s) exceeded)`);
    process.exitCode = 1;
  } else {
    console.log(`RESOURCE AUDIT PASSED [${label}]`);
  }
} finally {
  await browser?.close();
  server.kill();
}
