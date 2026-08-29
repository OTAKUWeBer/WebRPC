const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const ROOT_DIR = path.join(__dirname, '..');
const SRC_DIR = path.join(ROOT_DIR, 'src');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const CHROME_DIST = path.join(DIST_DIR, 'chrome');
const FIREFOX_DIST = path.join(DIST_DIR, 'firefox');

console.log('====================================================');
console.log('   BUILDING DISCORD RPC BROWSER EXTENSION (MV3)     ');
console.log('====================================================\n');

// 1. Ensure icons and official brand logos are downloaded
const iconPath = path.join(SRC_DIR, 'assets', 'icon-128.png');
const ytIconPath = path.join(SRC_DIR, 'assets', 'youtube.svg');

if (!fs.existsSync(iconPath)) {
  console.log('[1/4] Generating application icons...');
  execSync('node scripts/generate-icons.js', { cwd: ROOT_DIR, stdio: 'inherit' });
}

if (!fs.existsSync(ytIconPath)) {
  console.log('[1/4] Downloading official brand SVGs...');
  execSync('node scripts/download-logos.js', { cwd: ROOT_DIR, stdio: 'inherit' });
} else {
  console.log('[1/4] Official brand icons verified.');
}

// 2. Clean & Prepare dist directories
console.log('[2/4] Preparing output directories...');
if (fs.existsSync(DIST_DIR)) {
  fs.rmSync(DIST_DIR, { recursive: true, force: true });
}
fs.mkdirSync(CHROME_DIST, { recursive: true });
fs.mkdirSync(FIREFOX_DIST, { recursive: true });

// Helper to copy directory recursively
function copyDirSync(src, dest) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true });
  const entries = fs.readdirSync(src, { withFileTypes: true });

  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);

    if (entry.isDirectory()) {
      copyDirSync(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

// 3. Copy shared modules
console.log('[3/4] Packaging extension assets and source files...');
const sharedFolders = ['lib', 'parsers', 'content', 'background', 'popup', 'options', 'assets'];

for (const folder of sharedFolders) {
  const srcFolder = path.join(SRC_DIR, folder);
  copyDirSync(srcFolder, path.join(CHROME_DIST, folder));
  copyDirSync(srcFolder, path.join(FIREFOX_DIST, folder));
}

// 4. Copy respective manifests
console.log('[4/4] Writing browser-specific Manifest V3 files...');
fs.copyFileSync(
  path.join(SRC_DIR, 'manifest.chrome.json'),
  path.join(CHROME_DIST, 'manifest.json')
);

fs.copyFileSync(
  path.join(SRC_DIR, 'manifest.firefox.json'),
  path.join(FIREFOX_DIST, 'manifest.json')
);

console.log('\n====================================================');
console.log('              BUILD SUCCESSFUL! 🎉                  ');
console.log('====================================================');
console.log('Chrome / Edge / Brave output : dist/chrome/');
console.log('Mozilla Firefox output       : dist/firefox/');
console.log('Companion Server             : companion/server.js');
console.log('\n[Quick Load Instructions]');
console.log('1. Chrome: Go to chrome://extensions -> Enable "Developer Mode" -> "Load unpacked" -> Select dist/chrome');
console.log('2. Firefox: Go to about:debugging#/runtime/this-firefox -> "Load Temporary Add-on" -> Select dist/firefox/manifest.json');
console.log('3. Start Companion: Run `npm start` or double-click `start-companion.bat`');
