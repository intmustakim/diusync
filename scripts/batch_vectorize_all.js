const fs = require('fs');
const path = require('path');
const { vectorizeWithGemini } = require('./gemini_vectorizer');

const base = path.join(process.cwd(), 'public', 'figures');

// Deduplicate targets: if q2.png and q2a.png exist in same folder and q2a_isomorphic.svg already exists, copy it!
async function run() {
  // First, handle aliases for 133
  const aliases133 = [
    { from: 'q2a_isomorphic.svg', to: ['q2.svg', 'q2a.svg'] },
    { from: 'q3a_eulerian.svg', to: ['q3.svg', 'q3a.svg'] },
    { from: 'q4a_prim_mst.svg', to: ['q4.svg', 'q4a.svg'] },
    { from: 'q4b_matrix.svg', to: ['q4b.svg'] }
  ];
  aliases133.forEach(a => {
    const src = path.join(base, '133', a.from);
    if (fs.existsSync(src)) {
      a.to.forEach(dest => {
        fs.copyFileSync(src, path.join(base, '133', dest));
      });
    }
  });

  // Handle aliases for 1501
  const aliases1501 = [
    { from: 'q2a_isomorphic.svg', to: ['q2.svg', 'q2a.svg'] }
  ];
  aliases1501.forEach(a => {
    const src = path.join(base, '1501', a.from);
    if (fs.existsSync(src)) {
      a.to.forEach(dest => {
        fs.copyFileSync(src, path.join(base, '1501', dest));
      });
    }
  });

  // Handle aliases for 671
  const aliases671 = [
    { from: 'q2.svg', to: ['q2a.svg'] }
  ];
  aliases671.forEach(a => {
    const src = path.join(base, '671', a.from);
    if (fs.existsSync(src)) {
      a.to.forEach(dest => {
        fs.copyFileSync(src, path.join(base, '671', dest));
      });
    }
  });

  // Collect all unique PNGs that need vectorization
  const items = [];
  fs.readdirSync(base).forEach(d => {
    const dirPath = path.join(base, d);
    if (!fs.statSync(dirPath).isDirectory() || d === 'vectors') return;

    fs.readdirSync(dirPath).forEach(f => {
      if (!f.endsWith('.png')) return;
      const svgPath = path.join(dirPath, f.replace(/\.png$/, '.svg'));
      if (!fs.existsSync(svgPath)) {
        items.push({ qid: d, file: f, png: path.join(dirPath, f), svg: svgPath });
      }
    });
  });

  console.log(`Found ${items.length} figures to vectorize with Gemini Vision.`);

  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    console.log(`[${i + 1}/${items.length}] Vectorizing ${it.qid}/${it.file}...`);
    try {
      const svg = await vectorizeWithGemini(it.png);
      fs.writeFileSync(it.svg, svg, 'utf8');
      console.log(`  -> SUCCESS! Saved ${it.svg} (${svg.length} bytes)`);

      // Also copy to public/figures/vectors/ for global cache
      const globalDest = path.join(base, 'vectors', `${it.qid}_${it.file.replace(/\.png$/, '.svg')}`);
      fs.writeFileSync(globalDest, svg, 'utf8');
    } catch (err) {
      console.error(`  -> FAILED: ${err.message}`);
    }
    // Small 500ms delay between calls
    await new Promise(r => setTimeout(r, 500));
  }

  console.log('Batch vectorization completed!');
}

run();
