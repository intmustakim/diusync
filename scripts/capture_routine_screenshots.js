const puppeteer = require('puppeteer');
const path = require('path');

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const artifactDir = 'C:\\Users\\nursa\\.gemini\\antigravity-ide\\scratch\\diusync';

async function run() {
  const browser = await puppeteer.launch({
    executablePath: chromePath,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();

  // Skip splash screen via sessionStorage
  await page.evaluateOnNewDocument(() => {
    sessionStorage.setItem('hasSeenSplash', 'true');
  });

  console.log('Navigating to routine page...');
  await page.goto('http://localhost:3000/routine/swe/48/k', { waitUntil: 'networkidle2', timeout: 30000 });

  // Wait for routine header card to be rendered
  await page.waitForSelector('.rh', { timeout: 15000 });
  await new Promise(r => setTimeout(r, 1500)); // allow any layout transitions to settle

  // 1. Desktop 1280px Light
  await page.evaluate(() => {
    document.documentElement.classList.remove('dark');
    document.documentElement.setAttribute('data-theme', 'light');
    const notNowBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Not Now'));
    if (notNowBtn) notNowBtn.click();
  });
  await new Promise(r => setTimeout(r, 600));
  await page.setViewport({ width: 1280, height: 1000 });
  await page.screenshot({ path: path.join(artifactDir, 'routine_1280_light.png'), fullPage: false });
  console.log('Captured 1280 light');

  // 2. Desktop 1280px Dark
  await page.evaluate(() => {
    document.documentElement.classList.add('dark');
    document.documentElement.setAttribute('data-theme', 'dark');
  });
  await new Promise(r => setTimeout(r, 500));
  await page.screenshot({ path: path.join(artifactDir, 'routine_1280_dark.png'), fullPage: false });
  console.log('Captured 1280 dark');

  // Switch back to light
  await page.evaluate(() => {
    document.documentElement.classList.remove('dark');
    document.documentElement.setAttribute('data-theme', 'light');
  });

  // 3. Tablet 768px Light
  await page.setViewport({ width: 768, height: 1024 });
  await new Promise(r => setTimeout(r, 500));
  await page.screenshot({ path: path.join(artifactDir, 'routine_768_light.png'), fullPage: false });
  console.log('Captured 768 light');

  // 4. Mobile 390px Light
  await page.setViewport({ width: 390, height: 844 });
  await new Promise(r => setTimeout(r, 500));
  await page.screenshot({ path: path.join(artifactDir, 'routine_390_light.png'), fullPage: false });
  console.log('Captured 390 light');

  // 5. Mobile 390px Dark
  await page.evaluate(() => {
    document.documentElement.classList.add('dark');
    document.documentElement.setAttribute('data-theme', 'dark');
  });
  await new Promise(r => setTimeout(r, 500));
  await page.screenshot({ path: path.join(artifactDir, 'routine_390_dark.png'), fullPage: false });
  console.log('Captured 390 dark');

  // 6. Test Today Tab on 1280
  await page.setViewport({ width: 1280, height: 1000 });
  await page.evaluate(() => {
    document.documentElement.classList.remove('dark');
    document.documentElement.setAttribute('data-theme', 'light');
  });
  // Click Today tab
  const tabs = await page.$$('.seg button');
  if (tabs.length >= 2) {
    await tabs[0].click(); // click Today
    await new Promise(r => setTimeout(r, 500));
    await page.screenshot({ path: path.join(artifactDir, 'routine_today_tab.png'), fullPage: false });
    console.log('Captured today tab');
  }

  // 7. Test Save to my routine toggle
  const saveBtn = await page.$('.ac .btn[aria-pressed]');
  if (saveBtn) {
    await saveBtn.click();
    await new Promise(r => setTimeout(r, 500));
    await page.screenshot({ path: path.join(artifactDir, 'routine_saved_toggle.png'), fullPage: false });
    console.log('Captured saved toggle');
  }

  await browser.close();
  console.log('Done capturing all screenshots!');
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
