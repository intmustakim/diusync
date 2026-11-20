const puppeteer = require('puppeteer');
const path = require('path');
const fs = require('fs');

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const workspaceDir = 'C:\\Users\\nursa\\.gemini\\antigravity-ide\\scratch\\diusync';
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

  console.log('Navigating to /faculty page...');
  await page.goto('http://localhost:3000/faculty', { waitUntil: 'networkidle2', timeout: 30000 });

  // Wait for faculty cards or grid to be rendered
  await page.waitForSelector('.fgd', { timeout: 15000 });
  // Wait for real faculty cards to appear
  await page.waitForSelector('.fc', { timeout: 15000 });
  await new Promise(r => setTimeout(r, 1500)); // allow layout to settle

  // 1. Desktop 1280px Light
  await page.evaluate(() => {
    document.documentElement.classList.remove('dark');
    document.documentElement.setAttribute('data-theme', 'light');
    const notNowBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Not Now'));
    if (notNowBtn) notNowBtn.click();
  });
  await new Promise(r => setTimeout(r, 500));
  await page.setViewport({ width: 1280, height: 1000 });

  const dest1 = path.join(artifactDir, 'faculty_1280_light.png');
  await page.screenshot({ path: dest1, fullPage: false });
  console.log('Captured 1280 light -> ' + dest1);

  // 2. Desktop 1280px Dark
  await page.evaluate(() => {
    document.documentElement.classList.add('dark');
    document.documentElement.setAttribute('data-theme', 'dark');
  });
  await new Promise(r => setTimeout(r, 500));
  const dest2 = path.join(artifactDir, 'faculty_1280_dark.png');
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
  const dest3 = path.join(artifactDir, 'faculty_768_light.png');
  await page.screenshot({ path: dest3, fullPage: false });
  console.log('Captured 768 light -> ' + dest3);

  // 4. Mobile 390px Light
  await page.setViewport({ width: 390, height: 844 });
  await new Promise(r => setTimeout(r, 500));
  const dest4 = path.join(artifactDir, 'faculty_390_light.png');
  await page.screenshot({ path: dest4, fullPage: false });
  console.log('Captured 390 light -> ' + dest4);

  // 5. Mobile 390px Dark
  await page.evaluate(() => {
    document.documentElement.classList.add('dark');
    document.documentElement.setAttribute('data-theme', 'dark');
  });
  await new Promise(r => setTimeout(r, 500));
  const dest5 = path.join(artifactDir, 'faculty_390_dark.png');
  await page.screenshot({ path: dest5, fullPage: false });
  console.log('Captured 390 dark -> ' + dest5);

  // 6. Test Search Filter on 1280px Light
  await page.setViewport({ width: 1280, height: 1000 });
  await page.evaluate(() => {
    document.documentElement.classList.remove('dark');
    document.documentElement.setAttribute('data-theme', 'light');
  });
  await page.type('#q', 'Dr. Md.', { delay: 50 });
  await new Promise(r => setTimeout(r, 600)); // debounce wait
  const dest6 = path.join(artifactDir, 'faculty_search_filtered.png');
  await page.screenshot({ path: dest6, fullPage: false });
  console.log('Captured search filtered -> ' + dest6);

  // 7. Test Empty State on 1280px Light
  await page.click('#q', { clickCount: 3 });
  await page.keyboard.press('Backspace');
  await page.type('#q', 'xyznonexistentteacher999', { delay: 30 });
  await new Promise(r => setTimeout(r, 800)); // debounce wait
  const dest7 = path.join(artifactDir, 'faculty_empty_state.png');
  await page.screenshot({ path: dest7, fullPage: false });
  console.log('Captured empty state -> ' + dest7);

  await browser.close();
  console.log('Done capturing all faculty screenshots!');
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
