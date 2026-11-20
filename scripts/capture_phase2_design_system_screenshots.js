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
  await page.evaluateOnNewDocument(() => {
    sessionStorage.setItem('hasSeenSplash', 'true');
  });

  console.log('Navigating to /design-system page...');
  await page.goto('http://localhost:3000/design-system', { waitUntil: 'networkidle2', timeout: 30000 });
  await page.waitForSelector('.ph', { timeout: 15000 });
  await new Promise(r => setTimeout(r, 1000));

  // Dismiss prompts if any
  await page.evaluate(() => {
    const notNowBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Not Now'));
    if (notNowBtn) notNowBtn.click();
  });

  // 1. Desktop 1280px Light - Top Half (Header, Buttons, Tabs, Fields, Chips, Stats)
  await page.setViewport({ width: 1280, height: 1100 });
  await page.evaluate(() => {
    document.documentElement.classList.remove('dark');
    document.documentElement.setAttribute('data-theme', 'light');
    window.scrollTo(0, 0);
  });
  await new Promise(r => setTimeout(r, 500));
  await page.screenshot({
    path: path.join(artifactDir, 'phase2_design_system_1280_light_top.png')
  });
  console.log('Captured phase2_design_system_1280_light_top.png');

  // 2. Desktop 1280px Light - Bottom Half (ServiceCards, Accordion, Table, CTA, States)
  await page.evaluate(() => {
    window.scrollTo(0, 1100);
  });
  await new Promise(r => setTimeout(r, 500));
  await page.screenshot({
    path: path.join(artifactDir, 'phase2_design_system_1280_light_bottom.png')
  });
  console.log('Captured phase2_design_system_1280_light_bottom.png');

  // 3. Desktop 1280px Dark - Top Half
  await page.evaluate(() => {
    document.documentElement.classList.add('dark');
    document.documentElement.setAttribute('data-theme', 'dark');
    window.scrollTo(0, 0);
  });
  await new Promise(r => setTimeout(r, 500));
  await page.screenshot({
    path: path.join(artifactDir, 'phase2_design_system_1280_dark_top.png')
  });
  console.log('Captured phase2_design_system_1280_dark_top.png');

  // 4. Desktop 1280px Dark - Bottom Half
  await page.evaluate(() => {
    window.scrollTo(0, 1100);
  });
  await new Promise(r => setTimeout(r, 500));
  await page.screenshot({
    path: path.join(artifactDir, 'phase2_design_system_1280_dark_bottom.png')
  });
  console.log('Captured phase2_design_system_1280_dark_bottom.png');

  // 5. Tablet 768px Light
  await page.setViewport({ width: 768, height: 1024 });
  await page.evaluate(() => {
    document.documentElement.classList.remove('dark');
    document.documentElement.setAttribute('data-theme', 'light');
    window.scrollTo(0, 0);
  });
  await new Promise(r => setTimeout(r, 500));
  await page.screenshot({
    path: path.join(artifactDir, 'phase2_design_system_768_light.png')
  });
  console.log('Captured phase2_design_system_768_light.png');

  // 6. Mobile 390px Light - Top
  await page.setViewport({ width: 390, height: 844 });
  await page.evaluate(() => {
    document.documentElement.classList.remove('dark');
    document.documentElement.setAttribute('data-theme', 'light');
    window.scrollTo(0, 0);
  });
  await new Promise(r => setTimeout(r, 500));
  await page.screenshot({
    path: path.join(artifactDir, 'phase2_design_system_390_light_top.png')
  });
  console.log('Captured phase2_design_system_390_light_top.png');

  // 7. Mobile 390px Light - Cards & Table
  await page.evaluate(() => {
    window.scrollTo(0, 750);
  });
  await new Promise(r => setTimeout(r, 500));
  await page.screenshot({
    path: path.join(artifactDir, 'phase2_design_system_390_light_middle.png')
  });
  console.log('Captured phase2_design_system_390_light_middle.png');

  // 8. Mobile 390px Dark
  await page.evaluate(() => {
    document.documentElement.classList.add('dark');
    document.documentElement.setAttribute('data-theme', 'dark');
    window.scrollTo(0, 0);
  });
  await new Promise(r => setTimeout(r, 500));
  await page.screenshot({
    path: path.join(artifactDir, 'phase2_design_system_390_dark_top.png')
  });
  console.log('Captured phase2_design_system_390_dark_top.png');

  await browser.close();
  console.log('All Phase 2 screenshots captured successfully!');
}

run().catch(err => {
  console.error('Error capturing Phase 2 screenshots:', err);
  process.exit(1);
});
