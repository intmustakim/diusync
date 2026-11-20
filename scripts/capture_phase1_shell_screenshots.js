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

  // Skip splash screen
  await page.evaluateOnNewDocument(() => {
    sessionStorage.setItem('hasSeenSplash', 'true');
  });

  console.log('Navigating to home page...');
  await page.goto('http://localhost:3000/', { waitUntil: 'networkidle2', timeout: 30000 });
  await page.waitForSelector('header', { timeout: 15000 });
  await new Promise(r => setTimeout(r, 1000));

  // Dismiss prompts if any
  await page.evaluate(() => {
    const notNowBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Not Now'));
    if (notNowBtn) notNowBtn.click();
  });

  // 1. 1280px Desktop Light - Header & Nav
  await page.setViewport({ width: 1280, height: 900 });
  await page.evaluate(() => {
    document.documentElement.classList.remove('dark');
    document.documentElement.setAttribute('data-theme', 'light');
    window.scrollTo(0, 0);
  });
  await new Promise(r => setTimeout(r, 500));
  await page.screenshot({
    path: path.join(artifactDir, 'phase1_shell_1280_light_header.png'),
    clip: { x: 0, y: 0, width: 1280, height: 500 }
  });
  console.log('Captured phase1_shell_1280_light_header.png');

  // 2. 1280px Desktop Light - Footer & Wordmark
  await page.evaluate(() => {
    window.scrollTo(0, document.body.scrollHeight);
  });
  await new Promise(r => setTimeout(r, 600));
  await page.screenshot({
    path: path.join(artifactDir, 'phase1_shell_1280_light_footer.png')
  });
  console.log('Captured phase1_shell_1280_light_footer.png');

  // 3. 1280px Desktop Dark - Header & Footer
  await page.evaluate(() => {
    document.documentElement.classList.add('dark');
    document.documentElement.setAttribute('data-theme', 'dark');
    window.scrollTo(0, 0);
  });
  await new Promise(r => setTimeout(r, 500));
  await page.screenshot({
    path: path.join(artifactDir, 'phase1_shell_1280_dark_header.png'),
    clip: { x: 0, y: 0, width: 1280, height: 500 }
  });
  console.log('Captured phase1_shell_1280_dark_header.png');

  await page.evaluate(() => {
    window.scrollTo(0, document.body.scrollHeight);
  });
  await new Promise(r => setTimeout(r, 600));
  await page.screenshot({
    path: path.join(artifactDir, 'phase1_shell_1280_dark_footer.png')
  });
  console.log('Captured phase1_shell_1280_dark_footer.png');

  // 4. 1280px Desktop - MenuSheet Open
  await page.evaluate(() => {
    window.scrollTo(0, 0);
    const menuBtn = document.querySelector('header .links button.mb');
    if (menuBtn) menuBtn.click();
  });
  await new Promise(r => setTimeout(r, 600));
  await page.screenshot({
    path: path.join(artifactDir, 'phase1_shell_1280_menusheet.png'),
    clip: { x: 0, y: 0, width: 1280, height: 650 }
  });
  console.log('Captured phase1_shell_1280_menusheet.png');

  // Close MenuSheet
  await page.keyboard.press('Escape');
  await new Promise(r => setTimeout(r, 400));

  // 5. 768px Tablet Light
  await page.setViewport({ width: 768, height: 1024 });
  await page.evaluate(() => {
    document.documentElement.classList.remove('dark');
    document.documentElement.setAttribute('data-theme', 'light');
    window.scrollTo(0, 0);
  });
  await new Promise(r => setTimeout(r, 500));
  await page.screenshot({
    path: path.join(artifactDir, 'phase1_shell_768_light.png'),
    clip: { x: 0, y: 0, width: 768, height: 600 }
  });
  console.log('Captured phase1_shell_768_light.png');

  // 6. 390px Mobile Light - Header & Bottom Tab Bar
  await page.setViewport({ width: 390, height: 844 });
  await page.evaluate(() => {
    document.documentElement.classList.remove('dark');
    document.documentElement.setAttribute('data-theme', 'light');
    window.scrollTo(0, 0);
  });
  await new Promise(r => setTimeout(r, 500));
  await page.screenshot({
    path: path.join(artifactDir, 'phase1_shell_390_light.png')
  });
  console.log('Captured phase1_shell_390_light.png');

  // 7. 390px Mobile Dark - Header & Tab Bar
  await page.evaluate(() => {
    document.documentElement.classList.add('dark');
    document.documentElement.setAttribute('data-theme', 'dark');
  });
  await new Promise(r => setTimeout(r, 500));
  await page.screenshot({
    path: path.join(artifactDir, 'phase1_shell_390_dark.png')
  });
  console.log('Captured phase1_shell_390_dark.png');

  // 8. 390px Mobile MenuSheet Open
  await page.evaluate(() => {
    const mobileMenuBtn = document.querySelector('.tb button.mb');
    if (mobileMenuBtn) mobileMenuBtn.click();
  });
  await new Promise(r => setTimeout(r, 600));
  await page.screenshot({
    path: path.join(artifactDir, 'phase1_shell_390_menusheet.png')
  });
  console.log('Captured phase1_shell_390_menusheet.png');

  // Close MenuSheet via Escape
  await page.keyboard.press('Escape');
  await new Promise(r => setTimeout(r, 400));

  // 9. 390px Mobile Scrolled to Footer with DIUSync wordmark
  await page.evaluate(() => {
    window.scrollTo(0, document.body.scrollHeight);
  });
  await new Promise(r => setTimeout(r, 600));
  await page.screenshot({
    path: path.join(artifactDir, 'phase1_shell_390_footer.png')
  });
  console.log('Captured phase1_shell_390_footer.png');

  await browser.close();
  console.log('All Phase 1 screenshots captured successfully!');
}

run().catch(err => {
  console.error('Error capturing screenshots:', err);
  process.exit(1);
});
