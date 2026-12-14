const { chromium } = require('playwright');

const BASE_URL = 'http://localhost:5173';

async function main() {
  const browser = await chromium.launch({ headless: true });
  
  // Test 1: /gaming without data-theme (like basic audit)
  const context1 = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page1 = await context1.newPage();
  await page1.goto(`${BASE_URL}/gaming`, { waitUntil: 'networkidle', timeout: 60000 });
  await page1.waitForTimeout(3000);
  const cards1 = await page1.locator('.card, .game-card, .review-strip-card, .news-feed-item, .trailer-item, article').count();
  const text1 = await page1.locator('body').innerText();
  console.log(`Test 1 - /gaming no theme: cards=${cards1}, hasContent=${text1.length > 100}`);
  await page1.close();
  await context1.close();

  // Test 2: /gaming with data-theme=dark set after load
  const context2 = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page2 = await context2.newPage();
  await page2.goto(`${BASE_URL}/gaming`, { waitUntil: 'networkidle', timeout: 60000 });
  await page2.evaluate(() => {
    document.documentElement.setAttribute('data-theme', 'dark');
    localStorage.setItem('theme', 'dark');
  });
  await page2.waitForTimeout(2000);
  const cards2 = await page2.locator('.card, .game-card, .review-strip-card, .news-feed-item, .trailer-item, article').count();
  const text2 = await page2.locator('body').innerText();
  console.log(`Test 2 - /gaming dark theme set after: cards=${cards2}, hasContent=${text2.length > 100}`);
  await page2.close();
  await context2.close();

  // Test 3: /gaming with data-theme=light set after load
  const context3 = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page3 = await context3.newPage();
  await page3.goto(`${BASE_URL}/gaming`, { waitUntil: 'networkidle', timeout: 60000 });
  await page3.evaluate(() => {
    document.documentElement.setAttribute('data-theme', 'light');
    localStorage.setItem('theme', 'light');
  });
  await page3.waitForTimeout(2000);
  const cards3 = await page3.locator('.card, .game-card, .review-strip-card, .news-feed-item, .trailer-item, article').count();
  const text3 = await page3.locator('body').innerText();
  console.log(`Test 3 - /gaming light theme set after: cards=${cards3}, hasContent=${text3.length > 100}`);
  await page3.close();
  await context3.close();

  await browser.close();
}

main().catch(console.error);
