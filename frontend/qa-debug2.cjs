const { chromium } = require('playwright');

const BASE_URL = 'http://localhost:5173';

async function main() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  
  // Listen to console errors
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      console.log('CONSOLE ERROR:', msg.text());
    }
  });
  
  await page.goto(`${BASE_URL}/gaming`, { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(3000);
  
  // Dump page structure
  const html = await page.locator('main').innerHTML();
  console.log('=== MAIN HTML (first 3000 chars) ===');
  console.log(html.substring(0, 3000));
  
  const text = await page.locator('body').innerText();
  console.log('\n=== BODY TEXT (first 2000 chars) ===');
  console.log(text.substring(0, 2000));
  
  // Check for specific selectors
  const articleCount = await page.locator('article').count();
  const h2Count = await page.locator('h2').count();
  const h3Count = await page.locator('h3').count();
  console.log(`\n=== COUNTS ===`);
  console.log(`article: ${articleCount}, h2: ${h2Count}, h3: ${h3Count}`);
  
  await page.close();
  await context.close();
  await browser.close();
}

main().catch(console.error);
