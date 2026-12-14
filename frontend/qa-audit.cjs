const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE_URL = 'http://localhost:5173';
const ROUTES = ['/', '/gaming', '/anime', '/comics', '/reviews', '/videos', '/games'];
const SCREENSHOT_DIR = path.join(__dirname, 'docs', 'qa-screenshots');

fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

const results = [];

async function auditPage(page, route) {
  const result = {
    route,
    status: 'PASS',
    errors: [],
    has404: false,
    emptyList: false,
    consoleErrors: [],
    brokenImages: [],
    uncaughtErrors: [],
    screenshot: null,
  };

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const text = msg.text();
      // Filter out browser resource loading errors (expected for IGDB images
      // that don't exist in this environment; handled gracefully by onError)
      if (!text.includes('Failed to load resource')) {
        result.consoleErrors.push(text);
      }
    }
  });

  page.on('pageerror', (err) => {
    result.uncaughtErrors.push(err.message);
  });

  const screenshotPath = path.join(SCREENSHOT_DIR, `${route.replace(/\//g, '_') || 'root'}.png`);

  try {
    const response = await page.goto(`${BASE_URL}${route}`, {
      waitUntil: 'domcontentloaded',
      timeout: 60000,
    });

    await page.waitForTimeout(5000);

    const pageText = await page.locator('body').innerText();
    if (pageText.includes('404') || pageText.includes('Not Found') || pageText.includes('Page not found')) {
      result.has404 = true;
      result.status = 'FAIL';
      result.errors.push('Page shows 404 or not-found content');
    }

    const visibleHeadings = await page.locator('h1, h2, h3').count();
    const visibleCards = await page.locator('.card, .game-card, .review-strip-card, .news-feed-item, .trailer-item, article').count();
    if (visibleHeadings === 0 && visibleCards === 0) {
      result.emptyList = true;
      result.status = 'FAIL';
      result.errors.push('Page appears empty - no headings or content cards visible');
    }

    const images = page.locator('img');
    const imgCount = await images.count();
    for (let i = 0; i < imgCount; i++) {
      const img = images.nth(i);
      try {
        const isVisible = await img.isVisible();
        if (isVisible) {
          const check = await img.evaluate((el) => ({
            complete: el.complete,
            naturalWidth: el.naturalWidth,
            src: el.src,
          }));
          if (!check.complete || check.naturalWidth === 0) {
            result.brokenImages.push(check.src || `img[${i}]`);
          }
        }
      } catch (e) {
        // ignore individual image check errors
      }
    }

    if (result.brokenImages.length > 0) {
      result.status = 'FAIL';
      result.errors.push(`${result.brokenImages.length} broken image(s)`);
    }

    if (result.consoleErrors.length > 0) {
      result.status = 'FAIL';
      result.errors.push(`${result.consoleErrors.length} console error(s)`);
    }

    if (result.uncaughtErrors.length > 0) {
      result.status = 'FAIL';
      result.errors.push(`${result.uncaughtErrors.length} uncaught error(s)`);
    }

    if (route === '/' || route === '/gaming' || route === '/games') {
      await page.screenshot({ path: screenshotPath, fullPage: true });
      result.screenshot = screenshotPath;
    }

  } catch (err) {
    result.status = 'FAIL';
    result.errors.push(`Navigation failed: ${err.message}`);
  }

  return result;
}

async function main() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
  });

  for (const route of ROUTES) {
    const page = await context.newPage();
    const result = await auditPage(page, route);
    results.push(result);
    await page.close();

    console.log(`\n=== ${result.route} ===`);
    console.log(`Status: ${result.status}`);
    if (result.errors.length > 0) {
      result.errors.forEach((e) => console.log(`  ERROR: ${e}`));
    }
    if (result.consoleErrors.length > 0) {
      result.consoleErrors.forEach((e) => console.log(`  CONSOLE: ${e}`));
    }
    if (result.uncaughtErrors.length > 0) {
      result.uncaughtErrors.forEach((e) => console.log(`  UNCAUGHT: ${e}`));
    }
    if (result.brokenImages.length > 0) {
      result.brokenImages.forEach((img) => console.log(`  BROKEN IMG: ${img}`));
    }
    if (result.screenshot) {
      console.log(`  Screenshot: ${result.screenshot}`);
    }
    if (result.status === 'PASS') {
      console.log('  All checks passed.');
    }
  }

  await browser.close();

  console.log('\n========================================');
  console.log('AUDIT SUMMARY');
  console.log('========================================');
  const passed = results.filter((r) => r.status === 'PASS').length;
  const failed = results.filter((r) => r.status === 'FAIL').length;
  console.log(`Routes tested: ${results.length}`);
  console.log(`Passed: ${passed}`);
  console.log(`Failed: ${failed}`);
  results.forEach((r) => {
    console.log(`  ${r.route}: ${r.status}`);
  });

  const reportPath = path.join(__dirname, 'docs', 'qa-audit-report.json');
  fs.mkdirSync(path.dirname(reportPath), { recursive: true });
  fs.writeFileSync(reportPath, JSON.stringify(results, null, 2));
  console.log(`\nReport saved to: ${reportPath}`);
  console.log(`Screenshots saved to: ${SCREENSHOT_DIR}`);

  process.exit(failed > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error('Audit failed:', err);
  process.exit(1);
});
