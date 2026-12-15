const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE_URL = 'http://localhost:5173';
const SCREENSHOT_DIR = path.join(__dirname, 'docs', 'qa-screenshots');
const VERIFY_DIR = 'D:/torn_ring';

fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
fs.mkdirSync(VERIFY_DIR, { recursive: true });

const results = {
  passed: 0,
  failed: 0,
  checks: [],
};

function check(name, condition, detail = '') {
  if (condition) {
    results.passed++;
    results.checks.push({ name, status: 'PASS', detail });
    console.log(`  PASS: ${name}`);
  } else {
    results.failed++;
    results.checks.push({ name, status: 'FAIL', detail });
    console.log(`  FAIL: ${name} - ${detail}`);
  }
}

async function main() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });

  const page = await context.newPage();

  // Listen for console errors
  const consoleErrors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });

  // Navigate to homepage
  const response = await page.goto(`${BASE_URL}/`, {
    waitUntil: 'networkidle',
    timeout: 60000,
  });
  console.log(`Homepage status: ${response.status()}`);
  await page.waitForTimeout(3000);

  // Check 1: Every trailer thumbnail img in TRAILERS grid has rect.height >= 100 && naturalWidth > 0
  console.log('\n--- Check 1: Trailer thumbnails ---');
  const trailerImgs = page.locator('.tr-grid-4 img');
  const trailerCount = await trailerImgs.count();
  console.log(`Found ${trailerCount} trailer images`);
  let trailerPass = true;
  for (let i = 0; i < trailerCount; i++) {
    const img = trailerImgs.nth(i);
    const box = await img.boundingBox();
    const naturalWidth = await img.evaluate((el) => el.naturalWidth);
    const h = box ? Math.round(box.height) : 0;
    if (h < 100 || naturalWidth === 0) {
      trailerPass = false;
      console.log(`  Trailer img ${i}: height=${h}, naturalWidth=${naturalWidth} - FAIL`);
    } else {
      console.log(`  Trailer img ${i}: height=${h}, naturalWidth=${naturalWidth} - OK`);
    }
  }
  check('Trailer thumbnails have height >= 100 and naturalWidth > 0', trailerPass);

  // Check 2: First .tr-news-thumb has width === 230, height === 130, and .tr-news-body width >= 350 and text length > 20
  console.log('\n--- Check 2: News row dimensions ---');
  const firstThumb = page.locator('.tr-news-thumb').first();
  const thumbBox = await firstThumb.boundingBox();
  const thumbWidth = thumbBox ? Math.round(thumbBox.width) : 0;
  const thumbHeight = thumbBox ? Math.round(thumbBox.height) : 0;
  console.log(`First news thumb: width=${thumbWidth}, height=${thumbHeight}`);

  const firstNewsBody = page.locator('.tr-news-body').first();
  const bodyBox = await firstNewsBody.boundingBox();
  const bodyWidth = bodyBox ? Math.round(bodyBox.width) : 0;
  const bodyText = await firstNewsBody.innerText();
  console.log(`First news body: width=${bodyWidth}, text length=${bodyText.trim().length}`);

  check('First .tr-news-thumb width === 230', thumbWidth === 230, `got ${thumbWidth}`);
  check('First .tr-news-thumb height === 130', thumbHeight === 130, `got ${thumbHeight}`);
  check('.tr-news-body width >= 350', bodyWidth >= 350, `got ${bodyWidth}`);
  check('.tr-news-body visible text length > 20', bodyText.trim().length > 20, `got ${bodyText.trim().length}`);

  // Check 3: Clicking Load More increases .tr-news-row count
  console.log('\n--- Check 3: Load More button ---');
  const initialRows = await page.locator('.tr-news-row').count();
  console.log(`Initial news rows: ${initialRows}`);

  const loadMoreBtn = page.locator('button:has-text("Load More")');
  const loadMoreVisible = await loadMoreBtn.count() > 0;
  if (loadMoreVisible) {
    await loadMoreBtn.click();
    await page.waitForTimeout(2000);
    const afterRows = await page.locator('.tr-news-row').count();
    console.log(`After Load More: ${afterRows} rows`);
    check('Clicking Load More increases news row count', afterRows > initialRows, `initial=${initialRows}, after=${afterRows}`);
  } else {
    check('Load More button visible', false, 'Load More button not found');
  }

  // Check 4: Clicking .tr-hero-banner navigates to /articles/...
  console.log('\n--- Check 4: Hero banner click ---');
  const heroBanner = page.locator('.tr-hero-banner').first();
  const heroVisible = await heroBanner.count() > 0;
  if (heroVisible) {
    await heroBanner.click();
    await page.waitForTimeout(2000);
    const currentUrl = page.url();
    console.log(`After hero click: ${currentUrl}`);
    check('Clicking hero banner navigates to /articles/...', currentUrl.includes('/articles/'), `got ${currentUrl}`);
    // Go back to homepage for remaining checks
    await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle', timeout: 60000 });
    await page.waitForTimeout(3000);
  } else {
    check('Hero banner visible', false, 'Hero banner not found');
  }

  // Check 5: Pressing Control+K opens SearchPanel; typing "gta" displays clickable results
  console.log('\n--- Check 5: Ctrl+K Search ---');
  // Press Ctrl+K
  await page.keyboard.down('Control');
  await page.keyboard.press('KeyK');
  await page.keyboard.up('Control');
  await page.waitForTimeout(2000);

  const searchPanelVisible = await page.locator('.search-panel').isVisible();
  console.log(`Search panel visible: ${searchPanelVisible}`);
  check('Ctrl+K opens SearchPanel', searchPanelVisible);

  if (searchPanelVisible) {
    const searchInput = page.locator('input[type="search"]').first();
    await searchInput.fill('gta');
    await page.waitForTimeout(3000); // Wait for debounce

    const searchResults = page.locator('.search-panel button');
    const resultCount = await searchResults.count();
    console.log(`Search results for "gta": ${resultCount}`);
    check('Typing "gta" displays clickable search results', resultCount > 0, `got ${resultCount}`);

    if (resultCount > 0) {
      const firstResult = searchResults.first();
      const firstResultVisible = await firstResult.isVisible();
      check('First search result is visible', firstResultVisible);
    }

    // Close search panel
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);
  }


  // Check 7: Zero raw <img strings in the DOM (RSS HTML stripping fix)
  console.log('\n--- Check 7: Raw HTML in DOM ---');
  const rawImgStrings = await page.evaluate(() => {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const rawImgs = [];
    let node;
    while ((node = walker.nextNode())) {
      if (/<img\s/i.test(node.textContent)) {
        rawImgs.push(node.textContent.trim().slice(0, 80));
      }
    }
    return rawImgs;
  });
  console.log(`Raw <img strings in text nodes: ${rawImgStrings.length}`);
  if (rawImgStrings.length > 0) {
    rawImgStrings.forEach(s => console.log(`  RAW: ${s}`));
  }
  check('Zero raw <img strings in DOM text nodes', rawImgStrings.length === 0, `found ${rawImgStrings.length}`);

  // Check 8: Zero broken thumbnails in Top Stories (.tr-grid-4 img in Top Stories section)
  console.log('\n--- Check 8: Top Stories thumbnails ---');
  const topStoryImgs = page.locator('.tr-grid-4 img');
  const tsCount = await topStoryImgs.count();
  let tsPass = true;
  for (let i = 0; i < tsCount; i++) {
    const img = topStoryImgs.nth(i);
    const box = await img.boundingBox();
    const src = await img.evaluate((el) => el.src);
    const nw = await img.evaluate((el) => el.naturalWidth);
    const h = box ? Math.round(box.height) : 0;
    const isSvgFallback = src.startsWith('data:image/svg');
    if (h < 50 || nw === 0 || isSvgFallback) {
      tsPass = false;
      console.log(`  Top Story img ${i}: height=${h}, naturalWidth=${nw}, svg=${isSvgFallback} - FAIL`);
    } else {
      console.log(`  Top Story img ${i}: height=${h}, naturalWidth=${nw} - OK`);
    }
  }
  check('Top Stories thumbnails have height >= 50, naturalWidth > 0, and are not SVG fallbacks', tsPass);

  // Check 9: Zero broken thumbnails in Latest News (.tr-news-thumb)
  console.log('\n--- Check 9: Latest News thumbnails ---');
  const newsThumbs = page.locator('.tr-news-thumb');
  const ntCount = await newsThumbs.count();
  let ntPass = true;
  for (let i = 0; i < ntCount; i++) {
    const img = newsThumbs.nth(i);
    const box = await img.boundingBox();
    const src = await img.evaluate((el) => el.src);
    const nw = await img.evaluate((el) => el.naturalWidth);
    const h = box ? Math.round(box.height) : 0;
    const isSvgFallback = src.startsWith('data:image/svg');
    if (h < 50 || nw === 0 || isSvgFallback) {
      ntPass = false;
      console.log(`  News thumb ${i}: height=${h}, naturalWidth=${nw}, svg=${isSvgFallback} - FAIL`);
    } else {
      console.log(`  News thumb ${i}: height=${h}, naturalWidth=${nw} - OK`);
    }
  }
  check('Latest News thumbnails have height >= 50, naturalWidth > 0, and are not SVG fallbacks', ntPass);

  // Check 6: Save screenshot
  console.log('\n--- Check 6: Screenshot ---');
  await page.screenshot({ path: path.join(VERIFY_DIR, 'verify-home-1440.png'), fullPage: true });
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'homepage.png'), fullPage: true });
  console.log('Screenshot saved to D:/torn_ring/verify-home-1440.png');

  await browser.close();

  // Summary
  console.log('\n========================================');
  console.log('QA AUDIT SUMMARY');
  console.log('========================================');
  console.log(`Passed: ${results.passed}`);
  console.log(`Failed: ${results.failed}`);
  console.log(`Total: ${results.passed + results.failed}`);

  const reportPath = path.join(__dirname, 'docs', 'qa-audit-report.json');
  fs.writeFileSync(reportPath, JSON.stringify(results, null, 2));
  console.log(`Report saved to: ${reportPath}`);

  process.exit(results.failed > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error('Audit failed:', err);
  process.exit(1);
});