const fs = require('fs');
const path = require('path');

function walkDir(dir, callback) {
  fs.readdirSync(dir).forEach(f => {
    let dirPath = path.join(dir, f);
    let isDirectory = fs.statSync(dirPath).isDirectory();
    isDirectory ? walkDir(dirPath, callback) : callback(path.join(dir, f));
  });
}

walkDir('src/components', function(filePath) {
  if (filePath.endsWith('.tsx') || filePath.endsWith('.ts')) {
    let content = fs.readFileSync(filePath, 'utf8');
    let changed = false;
    
    if (content.includes('@tanstack/react-router')) {
      content = content.replace(/from\s+['"]@tanstack\/react-router['"]/g, 'from "next/link"');
      changed = true;
    }
    
    if (content.includes(' to=')) {
      content = content.replace(/ to=/g, ' href=');
      changed = true;
    }

    if (content.includes('useNavigate(')) {
      content = content.replace(/from "next\/link"/, 'from "next/navigation"');
      content = content.replace(/useNavigate\(\)/g, 'useRouter()');
      changed = true;
    }

    if (changed) {
      fs.writeFileSync(filePath, content, 'utf8');
      console.log('Updated', filePath);
    }
  }
});
