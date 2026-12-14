const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE_URL = 'http://localhost:5173';
const ROUTES = ['/', '/gaming', '/games'];
const VIEWPORTS = [
  { name: 'desktop', width: 1920, height: 1080 },
  { name: 'tablet', width: 1280, height: 800 },
  { name: 'mobile', width: 390, height: 844 },
];
const THEMES = ['dark', 'light'];
const SCREENSHOT_DIR = path.join(__dirname, 'docs', 'qa-screenshots');

fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

const results = [];

async function auditPage(page, route, viewport, theme) {
  const result = {
    route,
    viewport: `${viewport.width}x${viewport.height}`,
    theme,
    status: 'PASS',
    errors: [],
    brokenImages: [],
    consoleErrors: [],
    uncaughtErrors: [],
  };

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const text = msg.text();
      if (!text.includes('Failed to load resource')) {
        result.consoleErrors.push(text);
      }
    }
  });

  page.on('pageerror', (err) => {
    result.uncaughtErrors.push(err.message);
  });

  const screenshotPath = path.join(
    SCREENSHOT_DIR,
    `${route.replace(/\//g, '_') || 'root'}_${viewport.width}x${viewport.height}_${theme}.png`
  );

  try {
    // Set theme
    await page.goto(`${BASE_URL}${route}`, {
      waitUntil: 'networkidle',
      timeout: 60000,
    });
    await page.evaluate((t) => {
      document.documentElement.setAttribute('data-theme', t);
      localStorage.setItem('theme', t);
    }, theme);
    await page.waitForTimeout(2000);

    // Check for 404 page content
    const pageText = await page.locator('body').innerText();
    if (pageText.includes('404') || pageText.includes('Not Found') || pageText.includes('Page not found')) {
      result.status = 'FAIL';
      result.errors.push('Page shows 404 or not-found content');
    }

    // Check for content
    const visibleCards = await page.locator('.card, .game-card, .review-strip-card, .news-feed-item, .trailer-item, article').count();
    if (visibleCards === 0) {
      result.status = 'FAIL';
      result.errors.push('No content cards visible');
    }

    // Check images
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
        // ignore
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

    // Capture screenshot
    await page.screenshot({ path: screenshotPath, fullPage: true });
    result.screenshot = screenshotPath;

  } catch (err) {
    result.status = 'FAIL';
    result.errors.push(`Navigation failed: ${err.message}`);
  }

  return result;
}

async function main() {
  const browser = await chromium.launch({ headless: true });

  for (const route of ROUTES) {
    for (const vp of VIEWPORTS) {
      for (const theme of THEMES) {
        const context = await browser.newContext({
          viewport: { width: vp.width, height: vp.height },
        });
        const page = await context.newPage();
        const result = await auditPage(page, route, vp, theme);
        results.push(result);
        await page.close();
        await context.close();

        console.log(`\n=== ${result.route} @ ${result.viewport} (${result.theme}) ===`);
        console.log(`Status: ${result.status}`);
        if (result.errors.length > 0) {
          result.errors.forEach((e) => console.log(`  ERROR: ${e}`));
        }
        if (result.consoleErrors.length > 0) {
          result.consoleErrors.forEach((e) => console.log(`  CONSOLE: ${e}`));
        }
        if (result.brokenImages.length > 0) {
          result.brokenImages.forEach((img) => console.log(`  BROKEN IMG: ${img}`));
        }
        if (result.status === 'PASS') {
          console.log('  All checks passed.');
        }
      }
    }
  }

  await browser.close();

  console.log('\n========================================');
  console.log('MULTI-VIEWPORT AUDIT SUMMARY');
  console.log('========================================');
  const passed = results.filter((r) => r.status === 'PASS').length;
  const failed = results.filter((r) => r.status === 'FAIL').length;
  console.log(`Total checks: ${results.length}`);
  console.log(`Passed: ${passed}`);
  console.log(`Failed: ${failed}`);
  results.forEach((r) => {
    console.log(`  ${r.route} @ ${r.viewport} (${r.theme}): ${r.status}`);
  });

  const reportPath = path.join(__dirname, 'docs', 'qa-viewport-report.json');
  fs.mkdirSync(path.dirname(reportPath), { recursive: true });
  fs.writeFileSync(reportPath, JSON.stringify(results, null, 2));
  console.log(`\nReport saved to: ${reportPath}`);

  process.exit(failed > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error('Audit failed:', err);
  process.exit(1);
});
