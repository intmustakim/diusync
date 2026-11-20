const fs = require('fs');
const path = require('path');
const { scanPaperWithGemini } = require('./scan_full_paper_gemini');

async function main() {
  const qids = ['1951', '2023', '2033'];
  for (const qid of qids) {
    const outPath = path.join(process.cwd(), 'public', 'scanned_papers', `${qid}.json`);
    if (fs.existsSync(outPath)) {
      console.log(`Q${qid} already scanned, skipping...`);
      continue;
    }
    const p1 = `q${qid}_page_1_highres.png`;
    const p2 = `q${qid}_page_2_highres.png`;
    const files = [p1, p2].filter(f => fs.existsSync(f));
    console.log(`Scanning Q${qid} (${files.length} pages)...`);
    try {
      const result = await scanPaperWithGemini(files);
      fs.writeFileSync(outPath, JSON.stringify(result, null, 2), 'utf-8');
      console.log(`Successfully scanned and saved Q${qid}!`);
    } catch (err) {
      console.error(`Failed to scan Q${qid}:`, err.message);
    }
  }
}

main().then(() => console.log('Batch scan finished!'));

