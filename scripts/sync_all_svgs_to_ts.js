const fs = require('fs');
const path = require('path');

const baseDir = path.resolve('public/figures');
const svgDataPath = path.resolve('src/lib/gemini-svg-data.ts');
const tsModule = require(svgDataPath);
const data = tsModule.GEMINI_SVG_DATA || {};

let addedCount = 0;

function walk(dir) {
  const items = fs.readdirSync(dir);
  for (const item of items) {
    const fullPath = path.join(dir, item);
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      if (item !== 'vectors') walk(fullPath);
    } else if (item.endsWith('.svg')) {
      const rel = path.relative(baseDir, fullPath);
      const parts = rel.split(path.sep);
      if (parts.length === 2) {
        const qid = parts[0];
        const baseName = parts[1].replace('.svg', '');
        const key = qid + '_' + baseName;
        const svgContent = fs.readFileSync(fullPath, 'utf8');
        data[key] = svgContent;
        addedCount++;
      }
    }
  }
}

walk(baseDir);

const newTsContent = '/**\n * Precompiled 1:1 Vector SVG Database generated via Gemini Vision from Authentic Exam Scans\n */\nexport const GEMINI_SVG_DATA: Record<string, string> = ' + JSON.stringify(data, null, 2) + ';\n';
fs.writeFileSync(svgDataPath, newTsContent, 'utf8');
console.log('Successfully synchronized', addedCount, 'SVG entries into GEMINI_SVG_DATA in gemini-svg-data.ts!');

