const puppeteer = require('puppeteer');
const path = require('path');

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const artifactDir = 'C:\\Users\\nursa\\.gemini\\antigravity-ide\\brain\\7bd38c6e-9ffb-41a4-a394-b79654519589';

async function dismissPopups(page) {
  await page.evaluate(() => {
    const notNowBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Not Now'));
    if (notNowBtn) notNowBtn.click();
  });
}

async function setLightMode(page) {
  await page.evaluate(() => {
    document.documentElement.classList.remove('dark');
    document.documentElement.setAttribute('data-theme', 'light');
  });
  await new Promise(r => setTimeout(r, 400));
}

async function setDarkMode(page) {
  await page.evaluate(() => {
    document.documentElement.classList.add('dark');
    document.documentElement.setAttribute('data-theme', 'dark');
  });
  await new Promise(r => setTimeout(r, 400));
}

async function run() {
  const browser = await puppeteer.launch({
    executablePath: chromePath,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();

  // Skip splash screen
  await page.evaluateOnNewDocument(() => {
    sessionStorage.setItem('hasSeenSplash', 'true');
  });

  // ---------------------------------------------------------
  // 1. HOME PAGE (T1)
  // ---------------------------------------------------------
  console.log('--- Capturing Home Page (T1) ---');
  await page.goto('http://localhost:3000/', { waitUntil: 'networkidle2', timeout: 30000 });
  await dismissPopups(page);
  await new Promise(r => setTimeout(r, 1000));

  // 1280 Light Top
  await setLightMode(page);
  await page.setViewport({ width: 1280, height: 1100 });
  await page.screenshot({ path: path.join(artifactDir, 'phase3_home_1280_light_top.png') });
  console.log('Captured phase3_home_1280_light_top.png');

  // 1280 Light Services & FAQ
  await page.evaluate(() => window.scrollTo(0, 700));
  await new Promise(r => setTimeout(r, 500));
  await page.screenshot({ path: path.join(artifactDir, 'phase3_home_1280_light_services.png') });
  console.log('Captured phase3_home_1280_light_services.png');

  // 1280 Dark Top
  await page.evaluate(() => window.scrollTo(0, 0));
  await setDarkMode(page);
  await new Promise(r => setTimeout(r, 500));
  await page.screenshot({ path: path.join(artifactDir, 'phase3_home_1280_dark_top.png') });
  console.log('Captured phase3_home_1280_dark_top.png');

  // 768 Tablet Light
  await setLightMode(page);
  await page.setViewport({ width: 768, height: 1024 });
  await new Promise(r => setTimeout(r, 500));
  await page.screenshot({ path: path.join(artifactDir, 'phase3_home_768_light.png') });
  console.log('Captured phase3_home_768_light.png');

  // 390 Mobile Light Top
  await page.setViewport({ width: 390, height: 844 });
  await new Promise(r => setTimeout(r, 500));
  await page.screenshot({ path: path.join(artifactDir, 'phase3_home_390_light_top.png') });
  console.log('Captured phase3_home_390_light_top.png');

  // 390 Mobile Dark Top
  await setDarkMode(page);
  await new Promise(r => setTimeout(r, 500));
  await page.screenshot({ path: path.join(artifactDir, 'phase3_home_390_dark_top.png') });
  console.log('Captured phase3_home_390_dark_top.png');

  // ---------------------------------------------------------
  // 2. TRANSPORT PAGE (T2)
  // ---------------------------------------------------------
  console.log('--- Capturing Transport Page (T2) ---');
  await page.goto('http://localhost:3000/transport', { waitUntil: 'networkidle2', timeout: 30000 });
  await dismissPopups(page);
  await new Promise(r => setTimeout(r, 1000));

  // 1280 Light
  await setLightMode(page);
  await page.setViewport({ width: 1280, height: 1100 });
  await page.screenshot({ path: path.join(artifactDir, 'phase3_transport_1280_light.png') });
  console.log('Captured phase3_transport_1280_light.png');

  // 1280 Dark
  await setDarkMode(page);
  await new Promise(r => setTimeout(r, 500));
  await page.screenshot({ path: path.join(artifactDir, 'phase3_transport_1280_dark.png') });
  console.log('Captured phase3_transport_1280_dark.png');

  // 390 Mobile Light
  await setLightMode(page);
  await page.setViewport({ width: 390, height: 844 });
  await new Promise(r => setTimeout(r, 500));
  await page.screenshot({ path: path.join(artifactDir, 'phase3_transport_390_light.png') });
  console.log('Captured phase3_transport_390_light.png');

  // ---------------------------------------------------------
  // 3. CONTRIBUTORS PAGE (T3)
  // ---------------------------------------------------------
  console.log('--- Capturing Contributors Page (T3) ---');
  await page.goto('http://localhost:3000/contributor', { waitUntil: 'networkidle2', timeout: 30000 });
  await dismissPopups(page);
  await new Promise(r => setTimeout(r, 1000));

  // 1280 Light
  await setLightMode(page);
  await page.setViewport({ width: 1280, height: 1100 });
  await page.screenshot({ path: path.join(artifactDir, 'phase3_contributor_1280_light.png') });
  console.log('Captured phase3_contributor_1280_light.png');

  // 1280 Dark
  await setDarkMode(page);
  await new Promise(r => setTimeout(r, 500));
  await page.screenshot({ path: path.join(artifactDir, 'phase3_contributor_1280_dark.png') });
  console.log('Captured phase3_contributor_1280_dark.png');

  // 390 Mobile Light
  await setLightMode(page);
  await page.setViewport({ width: 390, height: 844 });
  await new Promise(r => setTimeout(r, 500));
  await page.screenshot({ path: path.join(artifactDir, 'phase3_contributor_390_light.png') });
  console.log('Captured phase3_contributor_390_light.png');

  await browser.close();
  console.log('All Phase 3 reference screenshots captured successfully!');
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
