const puppeteer = require('puppeteer');
const fs = require('fs');

(async () => {
  const browser = await puppeteer.launch();
  const page = await browser.newPage();
  
  const requests = [];
  page.on('response', async (response) => {
    const url = response.url();
    if (url.includes('api') || url.includes('json') || url.includes('transport')) {
      try {
        const text = await response.text();
        if (text.includes('Dhanmondi') || text.includes('DSC') || text.includes('Transport') || text.includes('schedule')) {
          console.log("Found relevant response at: ", url);
          fs.writeFileSync('transport_api_response.json', text);
        }
      } catch (e) {
        // Ignore
      }
    }
  });

  await page.goto('https://daffodilvarsity.edu.bd/transport', { waitUntil: 'networkidle2' });
  
  // also dump the fully rendered html
  const html = await page.content();
  fs.writeFileSync('transport_rendered.html', html);
  
  await browser.close();
  console.log("Done");
})();
