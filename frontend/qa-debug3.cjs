const { chromium } = require('playwright');

const BASE_URL = 'http://localhost:5173';

async function main() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  
  // Intercept and log all API requests
  const apiRequests = [];
  page.on('request', (req) => {
    if (req.url().includes('/api/')) {
      apiRequests.push({ method: req.method(), url: req.url() });
      console.log(`REQUEST: ${req.method()} ${req.url()}`);
    }
  });
  page.on('requestfailed', (req) => {
    if (req.url().includes('/api/')) {
      console.log(`REQUEST FAILED: ${req.method()} ${req.url()} - ${req.failure()?.errorText || 'unknown'}`);
    }
  });
  page.on('response', (res) => {
    if (res.url().includes('/api/')) {
      console.log(`RESPONSE: ${res.status()} ${res.url()}`);
    }
  });
  
  await page.goto(`${BASE_URL}/gaming`, { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(10000);
  
  console.log(`\nTotal API requests: ${apiRequests.length}`);
  
  const cards = await page.locator('.card, .game-card, .review-strip-card, .news-feed-item, .trailer-item, article').count();
  console.log(`Content cards: ${cards}`);
  
  await page.close();
  await context.close();
  await browser.close();
}

main().catch(console.error);
