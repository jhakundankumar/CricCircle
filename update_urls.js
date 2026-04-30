const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, 'frontend/src');

function walk(dir, callback) {
  fs.readdirSync(dir).forEach(f => {
    const dirPath = path.join(dir, f);
    const isDirectory = fs.statSync(dirPath).isDirectory();
    isDirectory ? walk(dirPath, callback) : callback(path.join(dir, f));
  });
}

walk(dir, filePath => {
  if (filePath.endsWith('.tsx') || filePath.endsWith('.ts')) {
    let content = fs.readFileSync(filePath, 'utf8');
    let original = content;

    // Replace backtick usage: `http://localhost:5000/api...` -> `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api...`
    content = content.replace(/`http:\/\/localhost:5000/g, "`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}");

    // Replace single quote usage: 'http://localhost:5000/api...' -> `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api...`
    content = content.replace(/'http:\/\/localhost:5000([^']*)'/g, "`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}$1`");

    if (content !== original) {
      fs.writeFileSync(filePath, content);
      console.log(`Updated ${filePath}`);
    }
  }
});
