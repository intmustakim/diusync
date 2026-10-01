const fs = require('fs');
const glob = require('glob');

const files = glob.sync('src/app/**/*.tsx');
let count = 0;

files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  let changed = false;

  if (content.includes('import {') && content.includes('/skeletons/')) {
    // Replace import
    content = content.replace(/import\s+\{\s*([A-Za-z0-9_]+Skeleton)\s*\}\s+from\s+["']@\/components\/skeletons\/[A-Za-z0-9_]+["'];?/g, 'import { PageLoader } from "@/components/PageLoader";');
    
    // Replace component usage
    content = content.replace(/<([A-Za-z0-9_]+Skeleton)\s*\/?>(<\/([A-Za-z0-9_]+Skeleton)>)?/g, '<PageLoader />');

    changed = true;
  }

  if (changed) {
    fs.writeFileSync(file, content);
    count++;
    console.log('Updated', file);
  }
});
console.log('Total files updated:', count);
