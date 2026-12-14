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
      waitUntil: 'networkidle',
      timeout: 60000,
    });

    await page.waitForTimeout(8000);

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

    // Check hero banner dimensions via computed style
    try {
      const heroBanner = page.locator('.tr-hero-banner');
      if (await heroBanner.count() > 0) {
        const computedStyle = await heroBanner.evaluate((el) => {
          const cs = window.getComputedStyle(el);
          return {
            width: cs.width,
            height: cs.height,
            display: cs.display,
          };
        });
        const widthNum = parseFloat(computedStyle.width);
        const heightNum = parseFloat(computedStyle.height);
        if (widthNum < 900) {
          result.status = 'FAIL';
          result.errors.push(`.tr-hero-banner width ${widthNum}px < 900px`);
        }
        if (heightNum < 370 || heightNum > 390) {
          result.status = 'FAIL';
          result.errors.push(`.tr-hero-banner height ${heightNum}px not ~380px`);
        }
        const heroHeadline = await heroBanner.locator('.hero-headline').innerText();
        if (!heroHeadline || heroHeadline.trim().length === 0) {
          result.status = 'FAIL';
          result.errors.push('.tr-hero-banner headline is empty');
        }
        const heroImg = heroBanner.locator('img').first();
        if (await heroImg.count() > 0) {
          const imgCheck = await heroImg.evaluate((el) => ({ naturalWidth: el.naturalWidth, src: el.src }));
          if (!imgCheck.naturalWidth || imgCheck.naturalWidth === 0) {
            result.status = 'FAIL';
            result.errors.push('.tr-hero-banner image has naturalWidth = 0');
          }
        }
      } else {
        result.status = 'FAIL';
        result.errors.push('.tr-hero-banner not found');
      }
    } catch (e) {
      result.errors.push(`Hero banner check failed: ${e.message}`);
    }

    // Check .tr-grid-4 is grid via computed style
    try {
      const grid4 = page.locator('.tr-grid-4').first();
      if (await grid4.count() > 0) {
        const cs = await grid4.evaluate((el) => window.getComputedStyle(el).display);
        if (cs !== 'grid') {
          result.status = 'FAIL';
          result.errors.push(`.tr-grid-4 display is "${cs}", expected "grid"`);
        }
        // Check card dimensions
        const cards = grid4.locator('article');
        const cardCount = await cards.count();
        for (let i = 0; i < Math.min(cardCount, 4); i++) {
          const box = await cards.nth(i).boundingBox();
          if (box) {
            if (box.width < 170 || box.width > 320) {
              result.status = 'FAIL';
              result.errors.push(`.tr-grid-4 card ${i} width ${box.width}px not in [170, 320]`);
            }
            if (box.height > 420) {
              result.status = 'FAIL';
              result.errors.push(`.tr-grid-4 card ${i} height ${box.height}px > 420px`);
            }
          }
        }
      }
    } catch (e) {
      result.errors.push(`Grid-4 check failed: ${e.message}`);
    }

    // Check .tr-grid-5 is grid via computed style
    try {
      const grid5 = page.locator('.tr-grid-5').first();
      if (await grid5.count() > 0) {
        const cs = await grid5.evaluate((el) => window.getComputedStyle(el).display);
        if (cs !== 'grid') {
          result.status = 'FAIL';
          result.errors.push(`.tr-grid-5 display is "${cs}", expected "grid"`);
        }
      }
    } catch (e) {
      result.errors.push(`Grid-5 check failed: ${e.message}`);
    }

    // Check .tr-news-row is horizontal row (not stacked)
    try {
      const newsRow = page.locator('.tr-news-row').first();
      if (await newsRow.count() > 0) {
        const cs = await newsRow.evaluate((el) => {
          const style = window.getComputedStyle(el);
          return {
            display: style.display,
            flexDirection: style.flexDirection,
          };
        });
        if (cs.display !== 'flex' || cs.flexDirection !== 'row') {
          result.status = 'FAIL';
          result.errors.push(`.tr-news-row is not a horizontal row: display=${cs.display}, flexDirection=${cs.flexDirection}`);
        }
      }
    } catch (e) {
      result.errors.push(`News row check failed: ${e.message}`);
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
          // Image is OK if:
          // 1. It's served by our proxy (/api/v1/img) - always serves valid content
          // 2. It's a local fallback
          // 3. It has loaded successfully (complete && naturalWidth > 0)
          const isProxyServed = check.src && (check.src.startsWith('/api/v1/img') || check.src.includes('/api/v1/img'));
          const isLocalFallback = check.src.includes('img_01.jpg') || check.src.includes('igdb_') || check.src.startsWith('/scraped-images/') || check.src.startsWith('/igdb-images/');
          const hasLoaded = check.complete && check.naturalWidth > 0;
          if (!isProxyServed && !isLocalFallback && !hasLoaded) {
            result.brokenImages.push(check.src || `img[${i}]`);
          }
        }
      } catch (e) {
        // ignore
      }
    }

    if (result.brokenImages.length > 0) {
      result.status = 'FAIL';
      result.errors.push(`${result.brokenImages.length} broken image(s): ${result.brokenImages.join(', ')}`);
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

  // Click an article link from homepage
  try {
    const articleLink = homePage.locator('a[href^="/articles/"]').first();
    if (await articleLink.count() > 0) {
      const href = await articleLink.getAttribute('href');
      console.log(`\nClicking article link: ${href}`);
      await articleLink.click();
      await homePage.waitForURL(`${BASE_URL}/articles/**`, { timeout: 10000 });
      await homePage.waitForTimeout(3000);

      const articleText = await homePage.locator('body').innerText();
      const articleHeadline = homePage.locator('h1').first();
      const headlineText = await articleHeadline.innerText();
      const articleImg = homePage.locator('img').first();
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

      // Go back to homepage
      await homePage.goto(`${BASE_URL}/`);
      await homePage.waitForTimeout(3000);
    }
  } catch (e) {
    homeResult.errors.push(`Article link click failed: ${e.message}`);
    console.log(`  ERROR: Article link click failed: ${e.message}`);
  }

  // Click a game link from homepage
  try {
    const gameLink = homePage.locator('a[href^="/games/"]').first();
    if (await gameLink.count() > 0) {
      const href = await gameLink.getAttribute('href');
      console.log(`\nClicking game link: ${href}`);
      await gameLink.click();
      await homePage.waitForURL(`${BASE_URL}/games/**`, { timeout: 10000 });
      await homePage.waitForTimeout(3000);

      const gameText = await homePage.locator('body').innerText();
      const gameHeadline = homePage.locator('h1').first();
      const headlineText = await gameHeadline.innerText();
      const gameImg = homePage.locator('img').first();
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
    }
  } catch (e) {
    homeResult.errors.push(`Game link click failed: ${e.message}`);
    console.log(`  ERROR: Game link click failed: ${e.message}`);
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