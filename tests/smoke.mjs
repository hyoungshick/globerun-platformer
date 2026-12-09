import fs from 'node:fs';
import http from 'node:http';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const RUN_MS = Number(process.env.SMOKE_DURATION_MS || 10000);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav'
};

function resolveSafeFile(urlPathname) {
  let clean = decodeURIComponent(urlPathname || '/');
  if (clean === '/' || clean === '') clean = '/index.html';
  const full = path.resolve(ROOT_DIR, '.' + clean);
  if (!full.startsWith(ROOT_DIR)) return null;
  return full;
}

function startStaticServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const parsed = new URL(req.url || '/', 'http://127.0.0.1');
      if (parsed.pathname === '/favicon.ico') {
        res.writeHead(204);
        res.end();
        return;
      }
      const filePath = resolveSafeFile(parsed.pathname);
      if (!filePath || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('Not found');
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, {
        'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
        'Cache-Control': 'no-store'
      });
      fs.createReadStream(filePath).pipe(res);
    });
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

async function loadPlaywright() {
  for (const pkg of ['playwright', 'playwright-core']) {
    try {
      return require(pkg);
    } catch (_) {}
  }
  return await import('playwright');
}

async function attachLocalDiskRoute(context, virtualOrigin) {
  await context.route(`${virtualOrigin}/**`, async (route) => {
    const parsed = new URL(route.request().url());
    if (parsed.pathname === '/favicon.ico') {
      await route.fulfill({ status: 204, body: '' });
      return;
    }
    const filePath = resolveSafeFile(parsed.pathname);
    if (!filePath || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      await route.fulfill({ status: 404, contentType: 'text/plain', body: 'Not found' });
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    await route.fulfill({
      status: 200,
      contentType: MIME_TYPES[ext] || 'application/octet-stream',
      body: fs.readFileSync(filePath)
    });
  });
}

async function runScenario(context, baseUrl, label, queryString, durationMs) {
  const page = await context.newPage();
  const errors = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const line = `[console.error] ${msg.text()}`;
      console.error(line);
      errors.push(line);
    }
  });
  page.on('pageerror', (err) => {
    const line = `[pageerror] ${err && (err.stack || err.message || String(err))}`;
    console.error(line);
    errors.push(line);
  });
  page.on('response', (res) => {
    if (res.status() >= 400 && !res.url().endsWith('/favicon.ico')) {
      const line = `[HTTP ${res.status()}] ${res.url()}`;
      console.error(line);
      errors.push(line);
    }
  });

  const targetUrl = `${baseUrl}/index.html${queryString}`;
  console.log(`-> Smoke scenario [${label}]: ${queryString} (${durationMs} ms)`);
  await page.goto(targetUrl, { waitUntil: 'load' });
  if (errors.length > 0) {
    await page.close();
    throw new Error(`Scenario "${label}" failed during boot:\n${errors.join('\n')}`);
  }
  await page.waitForFunction(() => window.__gameReady === true, null, { timeout: 10000 });

  // Exercise belt-scroll gameplay actions (walk into encounter, 4-hit combo, jump kick, dash ram, special)
  const start = Date.now();
  let step = 0;
  while (Date.now() - start < durationMs) {
    if (errors.length > 0) break;
    if (step === 1) await page.keyboard.down('KeyD');
    if (step === 6) await page.keyboard.up('KeyD');
    if (step === 8) await page.keyboard.press('KeyJ');
    if (step === 9) await page.keyboard.press('KeyJ');
    if (step === 10) await page.keyboard.press('KeyJ');
    if (step === 11) await page.keyboard.press('KeyJ');
    if (step === 14) { await page.keyboard.press('KeyK'); await page.keyboard.press('KeyJ'); }
    if (step === 18) await page.keyboard.press('KeyE');
    if (step === 22) await page.keyboard.press('KeyL');
    step++;
    await page.waitForTimeout(250);
  }

  const fpsVisible = await page.evaluate(() => {
    const el = document.getElementById('fpsMeter');
    return Boolean(el && el.style.display !== 'none' && /\d+\s*FPS/.test(el.textContent || ''));
  });
  if (!fpsVisible) {
    errors.push(`[fpsMeter] Expected real FPS meter to update with ?fps=1 in scenario ${label}`);
  }

  await page.close();
  if (errors.length > 0) {
    throw new Error(`Scenario "${label}" failed with ${errors.length} error(s):\n${errors.join('\n')}`);
  }
}

async function main() {
  const stagesDir = path.join(ROOT_DIR, 'data', 'stages');
  const stageFiles = fs.readdirSync(stagesDir).filter((f) => f.endsWith('.json')).sort();
  if (stageFiles.length === 0) {
    throw new Error('No stage JSON files found in data/stages/');
  }

  const scenarios = [];
  for (const file of stageFiles) {
    const stageId = path.basename(file, '.json');
    const stageJson = JSON.parse(fs.readFileSync(path.join(stagesDir, file), 'utf8'));
    scenarios.push({
      label: `${stageId} (street & encounter 1)`,
      query: `?stage=${encodeURIComponent(stageId)}&god=1&fps=1`
    });
    if (Array.isArray(stageJson.encounters) && stageJson.encounters.length > 1) {
      const lastEnc = stageJson.encounters.length - 1;
      scenarios.push({
        label: `${stageId} (zone ${lastEnc})`,
        query: `?stage=${encodeURIComponent(stageId)}&zone=${lastEnc}&god=1&fps=1`
      });
    }
    if (stageJson.boss) {
      scenarios.push({
        label: `${stageId} (boss & debug options)`,
        query: `?stage=${encodeURIComponent(stageId)}&god=1&fps=1&skip=boss`
      });
    }
  }

  const { chromium } = await loadPlaywright();
  const launchOpts = {
    headless: true,
    args: [
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-webgl',
      '--ignore-gpu-blocklist',
      '--no-sandbox'
    ]
  };
  if (process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH) {
    launchOpts.executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
  }

  let serverInfo = null;
  let baseUrl = 'https://globerun.local';
  let useDiskRoute = process.env.SMOKE_USE_ROUTE === '1';

  if (!useDiskRoute) {
    serverInfo = await startStaticServer();
    baseUrl = serverInfo.baseUrl;
  }

  const browser = await chromium.launch(launchOpts);
  try {
    const context = await browser.newContext({
      viewport: { width: 844, height: 390 },
      deviceScaleFactor: 2
    });

    if (!useDiskRoute) {
      const probe = await context.newPage();
      try {
        await probe.goto(`${baseUrl}/index.html`, { waitUntil: 'domcontentloaded', timeout: 5000 });
        const html = await probe.content();
        if (!html.includes('gameCanvas')) {
          useDiskRoute = true;
          baseUrl = 'https://globerun.local';
        }
      } catch (_) {
        useDiskRoute = true;
        baseUrl = 'https://globerun.local';
      } finally {
        await probe.close();
      }
    }

    if (useDiskRoute) {
      await attachLocalDiskRoute(context, baseUrl);
    }

    for (const sc of scenarios) {
      await runScenario(context, baseUrl, sc.label, sc.query, RUN_MS);
    }

    await context.close();
    console.log(`PASS: ${scenarios.length} smoke scenarios completed cleanly with 0 console errors.`);
  } finally {
    await browser.close();
    if (serverInfo) serverInfo.server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
