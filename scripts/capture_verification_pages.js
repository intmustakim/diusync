const puppeteer = require('puppeteer');
const path = require('path');

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const outputDir = 'C:\\Users\\nursa\\.gemini\\antigravity-ide\\brain\\7bd38c6e-9ffb-41a4-a394-b79654519589';

async function capture() {
  const browser = await puppeteer.launch({
    executablePath: chromePath,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 900 });

  await page.evaluateOnNewDocument(() => {
    sessionStorage.setItem('hasSeenSplash', 'true');
  });

  const pagesToTest = [
    { url: 'http://localhost:3000/', filename: 'home_logo_verified.png' },
    { url: 'http://localhost:3000/routine/swe/48/k', filename: 'routine_logo_verified.png' }
  ];

  for (const item of pagesToTest) {
    console.log(`Navigating to ${item.url}...`);
    try {
      await page.goto(item.url, { waitUntil: 'networkidle2', timeout: 30000 });
      if (item.url.includes('empty-rooms')) {
        await new Promise(r => setTimeout(r, 5000));
      } else {
        await new Promise(r => setTimeout(r, 1500));
      }
      const targetPath = path.join(outputDir, item.filename);
      await page.screenshot({ path: targetPath, fullPage: false });
      console.log(`Saved screenshot to ${targetPath}`);

      if (item.url === 'http://localhost:3000/') {
        await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
        await new Promise(r => setTimeout(r, 800));
        await page.screenshot({ path: path.join(outputDir, 'footer_logo_verified.png'), fullPage: false });
        console.log('Saved footer screenshot');
      }
    } catch (err) {
      console.error(`Error capturing ${item.url}:`, err.message);
    }
  }

  await browser.close();
}

capture();
