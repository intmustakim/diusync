const puppeteer = require('puppeteer');
const path = require('path');

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const artifactDir = 'C:\\Users\\nursa\\.gemini\\antigravity-ide\\brain\\7bd38c6e-9ffb-41a4-a394-b79654519589';

async function setInputValue(page, selector, value) {
  await page.evaluate(({ selector, value }) => {
    const input = document.querySelector(selector);
    if (!input) return;
    const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
    nativeSetter.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }, { selector, value });
}

async function clickTab(page, tabIndex) {
  await page.evaluate((index) => {
    const tabs = document.querySelectorAll('.tl .seg button');
    if (tabs[index]) tabs[index].click();
  }, tabIndex);
}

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

  console.log('Navigating to /contributor page...');
  await page.goto('http://localhost:3000/contributor', { waitUntil: 'networkidle2', timeout: 30000 });

  // Wait for main content to render
  await page.waitForSelector('.ph', { timeout: 15000 });
  await page.waitForSelector('.st4', { timeout: 15000 });
  await page.waitForSelector('.tl', { timeout: 15000 });
  await page.waitForSelector('.lead', { timeout: 15000 });
  await new Promise(r => setTimeout(r, 1200));

  // Dismiss any notification / update prompts if present
  await page.evaluate(() => {
    const notNowBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Not Now'));
    if (notNowBtn) notNowBtn.click();
  });

  // 1. Desktop 1280px Light (Hero + Stats + Lead)
  await page.evaluate(() => {
    document.documentElement.classList.remove('dark');
    document.documentElement.setAttribute('data-theme', 'light');
  });
  await page.setViewport({ width: 1280, height: 1100 });
  await new Promise(r => setTimeout(r, 500));
  const dest1 = path.join(artifactDir, 'contributor_1280_light.png');
  await page.screenshot({ path: dest1, fullPage: false });
  console.log('Captured 1280 light -> ' + dest1);

  // 2. Desktop 1280px Dark
  await page.evaluate(() => {
    document.documentElement.classList.add('dark');
    document.documentElement.setAttribute('data-theme', 'dark');
  });
  await new Promise(r => setTimeout(r, 500));
  const dest2 = path.join(artifactDir, 'contributor_1280_dark.png');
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
  const dest3 = path.join(artifactDir, 'contributor_768_light.png');
  await page.screenshot({ path: dest3, fullPage: false });
  console.log('Captured 768 light -> ' + dest3);

  // 4. Mobile 390px Light
  await page.setViewport({ width: 390, height: 844 });
  await new Promise(r => setTimeout(r, 500));
  const dest4 = path.join(artifactDir, 'contributor_390_light.png');
  await page.screenshot({ path: dest4, fullPage: false });
  console.log('Captured 390 light -> ' + dest4);

  // 5. Mobile 390px Dark
  await page.evaluate(() => {
    document.documentElement.classList.add('dark');
    document.documentElement.setAttribute('data-theme', 'dark');
  });
  await new Promise(r => setTimeout(r, 500));
  const dest5 = path.join(artifactDir, 'contributor_390_dark.png');
  await page.screenshot({ path: dest5, fullPage: false });
  console.log('Captured 390 dark -> ' + dest5);

  // Switch back to 1280px Light for interaction tests
  await page.setViewport({ width: 1280, height: 1100 });
  await page.evaluate(() => {
    document.documentElement.classList.remove('dark');
    document.documentElement.setAttribute('data-theme', 'light');
    window.scrollTo(0, 0);
  });

  // 6. Test Tab Filter: Click "Advisors" tab (index 2)
  console.log('Clicking Advisors tab (index 2)...');
  await clickTab(page, 2);
  await new Promise(r => setTimeout(r, 600));
  const dest6 = path.join(artifactDir, 'contributor_tab_advisors.png');
  await page.screenshot({ path: dest6, fullPage: false });
  console.log('Captured Advisors tab filtered -> ' + dest6);

  // 7. Test Tab Filter: Click "Contributors" tab (index 3)
  console.log('Clicking Contributors tab (index 3)...');
  await clickTab(page, 3);
  await new Promise(r => setTimeout(r, 600));
  const dest7 = path.join(artifactDir, 'contributor_tab_team.png');
  await page.screenshot({ path: dest7, fullPage: false });
  console.log('Captured Contributors tab filtered -> ' + dest7);

  // 8. Reset tab to "All" (index 0) and test search for "Mustakim"
  console.log('Resetting to All tab and searching for "Mustakim"...');
  await clickTab(page, 0);
  await setInputValue(page, '.tl .fl input', 'Mustakim');
  await new Promise(r => setTimeout(r, 600));
  const dest8 = path.join(artifactDir, 'contributor_search_mustakim.png');
  await page.screenshot({ path: dest8, fullPage: false });
  console.log('Captured search Mustakim -> ' + dest8);

  // 9. Test Empty State: search for nonexistent string
  console.log('Searching for nonexistent contributor...');
  await setInputValue(page, '.tl .fl input', 'NonexistentDeveloperXYZ');
  await new Promise(r => setTimeout(r, 600));
  const dest9 = path.join(artifactDir, 'contributor_empty_state.png');
  await page.screenshot({ path: dest9, fullPage: false });
  console.log('Captured empty state -> ' + dest9);

  // 10. Clear search input and capture scrolled view of All contributors
  console.log('Clearing search input and capturing scrolled grid...');
  await setInputValue(page, '.tl .fl input', '');
  await new Promise(r => setTimeout(r, 600));

  await page.evaluate(() => window.scrollTo(0, 500));
  await new Promise(r => setTimeout(r, 500));
  const dest10 = path.join(artifactDir, 'contributor_scrolled_all.png');
  await page.screenshot({ path: dest10, fullPage: false });
  console.log('Captured scrolled grid view -> ' + dest10);

  // Measure card geometry in person grid (.pg)
  const cardMetrics = await page.evaluate(() => {
    const cards = Array.from(document.querySelectorAll('.pg .pc'));
    return cards.map((c, idx) => {
      const rect = c.getBoundingClientRect();
      const name = c.querySelector('b')?.textContent || '';
      return {
        idx,
        name,
        left: Math.round(rect.left),
        width: Math.round(rect.width),
        height: Math.round(rect.height)
      };
    });
  });
  console.log('Person card geometry metrics:', JSON.stringify(cardMetrics, null, 2));

  // Check tab counts derived from data
  const tabCounts = await page.evaluate(() => {
    const ems = Array.from(document.querySelectorAll('.tl .seg em')).map(e => e.textContent.trim());
    const stats = Array.from(document.querySelectorAll('.st4 b')).map(b => b.textContent.trim());
    return { ems, stats };
  });
  console.log('Derived tab & stats counts:', JSON.stringify(tabCounts, null, 2));

  await browser.close();
  console.log('Done capturing all contributor screenshots!');
}

run().catch(err => {
  console.error('Error during screenshot capture:', err);
  process.exit(1);
});
