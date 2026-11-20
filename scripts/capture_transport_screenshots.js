const puppeteer = require('puppeteer');
const path = require('path');

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const artifactDir = 'C:\\Users\\nursa\\.gemini\\antigravity-ide\\brain\\7bd38c6e-9ffb-41a4-a394-b79654519589';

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

  console.log('Navigating to /transport page...');
  await page.goto('http://localhost:3000/transport', { waitUntil: 'networkidle2', timeout: 30000 });

  // Wait for route list to be rendered
  await page.waitForSelector('.rl', { timeout: 15000 });
  await page.waitForSelector('.rt', { timeout: 15000 });
  await new Promise(r => setTimeout(r, 1200)); // allow layout to settle

  // 1. Desktop 1280px Light
  await page.evaluate(() => {
    document.documentElement.classList.remove('dark');
    document.documentElement.setAttribute('data-theme', 'light');
    const notNowBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Not Now'));
    if (notNowBtn) notNowBtn.click();
  });
  await new Promise(r => setTimeout(r, 500));
  await page.setViewport({ width: 1280, height: 1100 });

  const dest1 = path.join(artifactDir, 'transport_1280_light.png');
  await page.screenshot({ path: dest1, fullPage: false });
  console.log('Captured 1280 light -> ' + dest1);

  // 2. Desktop 1280px Dark
  await page.evaluate(() => {
    document.documentElement.classList.add('dark');
    document.documentElement.setAttribute('data-theme', 'dark');
  });
  await new Promise(r => setTimeout(r, 500));
  const dest2 = path.join(artifactDir, 'transport_1280_dark.png');
  await page.screenshot({ path: dest2, fullPage: false });
  console.log('Captured 1280 dark -> ' + dest2);

  // Switch back to light
  await page.evaluate(() => {
    document.documentElement.classList.remove('dark');
    document.documentElement.setAttribute('data-theme', 'light');
  });

  // 3. Tablet 768px Light
  await page.setViewport({ width: 768, height: 1024 });
  await new Promise(r => setTimeout(r, 500));
  const dest3 = path.join(artifactDir, 'transport_768_light.png');
  await page.screenshot({ path: dest3, fullPage: false });
  console.log('Captured 768 light -> ' + dest3);

  // 4. Mobile 390px Light
  await page.setViewport({ width: 390, height: 844 });
  await new Promise(r => setTimeout(r, 500));
  const dest4 = path.join(artifactDir, 'transport_390_light.png');
  await page.screenshot({ path: dest4, fullPage: false });
  console.log('Captured 390 light -> ' + dest4);

  // 5. Mobile 390px Dark
  await page.evaluate(() => {
    document.documentElement.classList.add('dark');
    document.documentElement.setAttribute('data-theme', 'dark');
  });
  await new Promise(r => setTimeout(r, 500));
  const dest5 = path.join(artifactDir, 'transport_390_dark.png');
  await page.screenshot({ path: dest5, fullPage: false });
  console.log('Captured 390 dark -> ' + dest5);

  // 6. Test Accordion expansion on 1280px Light
  await page.setViewport({ width: 1280, height: 1100 });
  await page.evaluate(() => {
    document.documentElement.classList.remove('dark');
    document.documentElement.setAttribute('data-theme', 'light');
  });
  const triggers = await page.$$('.rl button.rt-trigger');
  if (triggers.length > 0) {
    console.log('Clicking first route card trigger...');
    await triggers[0].click();
    await new Promise(r => setTimeout(r, 600));
    const dest6 = path.join(artifactDir, 'transport_card_expanded.png');
    await page.screenshot({ path: dest6, fullPage: false });
    console.log('Captured card expanded -> ' + dest6);
  }

  // 7. Verify single-open behavior: click card 2, check that card 1 is closed
  if (triggers.length > 1) {
    console.log('Clicking second route card trigger to verify single expansion...');
    await triggers[1].click();
    await new Promise(r => setTimeout(r, 600));

    const openCards = await page.evaluate(() => {
      return document.querySelectorAll('.rl .rt[data-state="open"]').length;
    });
    console.log('Number of currently open cards after clicking card 2:', openCards);

    const dest7 = path.join(artifactDir, 'transport_single_open_verified.png');
    await page.screenshot({ path: dest7, fullPage: false });
    console.log('Captured single open verification -> ' + dest7);
  }

  // 8. Verify alignment and width equality of cards in columns
  const cardMetrics = await page.evaluate(() => {
    const cards = Array.from(document.querySelectorAll('.rl .rt'));
    return cards.slice(0, 4).map((c, idx) => {
      const rect = c.getBoundingClientRect();
      return { idx, left: Math.round(rect.left), width: Math.round(rect.width) };
    });
  });
  console.log('Card geometry metrics:', JSON.stringify(cardMetrics, null, 2));

  await browser.close();
  console.log('Done capturing all transport screenshots!');
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
