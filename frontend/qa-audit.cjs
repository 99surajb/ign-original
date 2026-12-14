const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE_URL = 'http://localhost:5173';
const SCREENSHOT_DIR = path.join(__dirname, 'docs', 'qa-screenshots');
const VERIFY_DIR = 'D:/torn_ring';

fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
fs.mkdirSync(VERIFY_DIR, { recursive: true });

const results = [];

async function auditPage(page, route) {
  const result = {
    route,
    status: 'PASS',
    errors: [],
    consoleErrors: [],
    uncaughtErrors: [],
    brokenImages: [],
    screenshot: null,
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

  const screenshotPath = path.join(SCREENSHOT_DIR, `${route.replace(/\//g, '_') || 'root'}.png`);

  try {
    const response = await page.goto(`${BASE_URL}${route}`, {
      waitUntil: 'domcontentloaded',
      timeout: 60000,
    });

    await page.waitForTimeout(5000);

    const pageText = await page.locator('body').innerText();
    if (pageText.includes('404') || pageText.includes('Not Found') || pageText.includes('Page not found')) {
      result.status = 'FAIL';
      result.errors.push('Page shows 404 or not-found content');
    }

    // Check for "No ..." empty section messages
    const noSections = ['No top stories', 'No reviews', 'No news', 'No upcoming games', 'No more news', 'No trailers'];
    for (const noSection of noSections) {
      if (pageText.includes(noSection)) {
        result.status = 'FAIL';
        result.errors.push(`Page contains empty section message: "${noSection}"`);
      }
    }

    const visibleHeadings = await page.locator('h1, h2, h3').count();
    const visibleCards = await page.locator('.card, .game-card, .review-strip-card, .news-feed-item, .trailer-item, article').count();
    if (visibleHeadings === 0 && visibleCards === 0) {
      result.status = 'FAIL';
      result.errors.push('Page appears empty - no headings or content cards visible');
    }

    // Check hero banner dimensions
    try {
      const heroBanner = page.locator('.tr-hero-banner');
      if (await heroBanner.count() > 0) {
        const box = await heroBanner.boundingBox();
        if (box) {
          if (box.width < 900) {
            result.status = 'FAIL';
            result.errors.push(`.tr-hero-banner width ${box.width}px < 900px`);
          }
          if (box.height < 370 || box.height > 390) {
            result.status = 'FAIL';
            result.errors.push(`.tr-hero-banner height ${box.height}px not ~380px`);
          }
        }
        const heroHeadline = await heroBanner.locator('.hero-headline').innerText();
        if (!heroHeadline || heroHeadline.trim().length === 0) {
          result.status = 'FAIL';
          result.errors.push('.tr-hero-banner headline is empty');
        }
      } else {
        result.status = 'FAIL';
        result.errors.push('.tr-hero-banner not found');
      }
    } catch (e) {
      result.errors.push(`Hero banner check failed: ${e.message}`);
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

    // Check at least one youtube embed iframe
    try {
      const iframes = page.locator('iframe[src*="youtube.com/embed"]');
      const iframeCount = await iframes.count();
      if (iframeCount === 0) {
        result.status = 'FAIL';
        result.errors.push('No youtube.com/embed iframe found');
      }
    } catch (e) {
      result.errors.push(`Iframe check failed: ${e.message}`);
    }

    if (result.consoleErrors.length > 0) {
      result.status = 'FAIL';
      result.errors.push(`${result.consoleErrors.length} console error(s)`);
    }

    if (result.uncaughtErrors.length > 0) {
      result.status = 'FAIL';
      result.errors.push(`${result.uncaughtErrors.length} uncaught error(s)`);
    }

    if (route === '/') {
      await page.screenshot({ path: screenshotPath, fullPage: true });
      result.screenshot = screenshotPath;
      await page.screenshot({ path: path.join(VERIFY_DIR, 'verify-home-1440.png'), fullPage: true });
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
    viewport: { width: 1440, height: 900 },
  });

  // Test homepage
  const homePage = await context.newPage();
  const homeResult = await auditPage(homePage, '/');
  results.push(homeResult);

  console.log(`\n=== / ===`);
  console.log(`Status: ${homeResult.status}`);
  if (homeResult.errors.length > 0) {
    homeResult.errors.forEach((e) => console.log(`  ERROR: ${e}`));
  }
  if (homeResult.consoleErrors.length > 0) {
    homeResult.consoleErrors.forEach((e) => console.log(`  CONSOLE: ${e}`));
  }
  if (homeResult.screenshot) {
    console.log(`  Screenshot: ${homeResult.screenshot}`);
  }
  if (homeResult.status === 'PASS') {
    console.log('  All checks passed.');
  }

  // Test article detail page - direct navigation
  try {
    const articleSlug = 'wordle-today-1983-hints-and-the-answer-for-november-23-2026-puzzle-out-now-g6pa';
    console.log(`\nNavigating to article: /articles/${articleSlug}`);
    const articlePage = await context.newPage();
    await articlePage.goto(`${BASE_URL}/articles/${articleSlug}`, {
      waitUntil: 'domcontentloaded',
      timeout: 60000,
    });
    await articlePage.waitForTimeout(5000);

    const articleHeadline = articlePage.locator('h1').first();
    const headlineText = await articleHeadline.innerText();
    const articleImg = articlePage.locator('img').first();
    const imgCheck = await articleImg.evaluate((el) => ({ naturalWidth: el.naturalWidth, src: el.src }));

    if (!headlineText || headlineText.trim().length === 0) {
      homeResult.status = 'FAIL';
      homeResult.errors.push('Article page headline is empty');
      console.log(`  ERROR: Article page headline is empty`);
    } else {
      console.log(`  Article headline: ${headlineText.substring(0, 60)}`);
    }
    if (!imgCheck.naturalWidth || imgCheck.naturalWidth === 0) {
      homeResult.status = 'FAIL';
      homeResult.errors.push('Article page image naturalWidth = 0');
      console.log(`  ERROR: Article page image naturalWidth = 0`);
    } else {
      console.log(`  Article image naturalWidth: ${imgCheck.naturalWidth}`);
    }
    await articlePage.close();
  } catch (e) {
    homeResult.errors.push(`Article page navigation failed: ${e.message}`);
    console.log(`  ERROR: Article page navigation failed: ${e.message}`);
  }

  // Test game detail page - direct navigation
  try {
    const gameSlug = 'grand-theft-auto-v';
    console.log(`\nNavigating to game: /games/${gameSlug}`);
    const gamePage = await context.newPage();
    await gamePage.goto(`${BASE_URL}/games/${gameSlug}`, {
      waitUntil: 'domcontentloaded',
      timeout: 60000,
    });
    await gamePage.waitForTimeout(5000);

    const gameHeadline = gamePage.locator('h1').first();
    const headlineText = await gameHeadline.innerText();
    const gameImg = gamePage.locator('img').first();
    const imgCheck = await gameImg.evaluate((el) => ({ naturalWidth: el.naturalWidth, src: el.src }));

    if (!headlineText || headlineText.trim().length === 0) {
      homeResult.status = 'FAIL';
      homeResult.errors.push('Game page headline is empty');
      console.log(`  ERROR: Game page headline is empty`);
    } else {
      console.log(`  Game headline: ${headlineText.substring(0, 60)}`);
    }
    if (!imgCheck.naturalWidth || imgCheck.naturalWidth === 0) {
      homeResult.status = 'FAIL';
      homeResult.errors.push('Game page image naturalWidth = 0');
      console.log(`  ERROR: Game page image naturalWidth = 0`);
    } else {
      console.log(`  Game image naturalWidth: ${imgCheck.naturalWidth}`);
    }
    await gamePage.close();
  } catch (e) {
    homeResult.errors.push(`Game page navigation failed: ${e.message}`);
    console.log(`  ERROR: Game page navigation failed: ${e.message}`);
  }

  await homePage.close();
  await browser.close();

  console.log(`\n========================================`);
  console.log(`AUDIT SUMMARY`);
  console.log(`========================================`);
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
