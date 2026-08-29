const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const ROOT_DIR = path.join(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const CHROME_DIST = path.join(DIST_DIR, 'chrome');
const FIREFOX_DIST = path.join(DIST_DIR, 'firefox');

console.log('====================================================');
console.log('   PACKAGING EXTENSIONS FOR CHROME & FIREFOX STORES ');
console.log('====================================================\n');

// 1. Run build first
console.log('[1/2] Building latest extension bundles...');
execSync('node scripts/build.js', { cwd: ROOT_DIR, stdio: 'inherit' });

// 2. Create ZIP files
console.log('\n[2/2] Generating Web Store Zip archives...');

const chromeZip = path.join(DIST_DIR, 'discord-rpc-chrome-v1.0.0.zip');
const firefoxZip = path.join(DIST_DIR, 'discord-rpc-firefox-v1.0.0.zip');

if (process.platform === 'win32') {
  try {
    execSync(`powershell -Command "Compress-Archive -Path '${CHROME_DIST}\\*' -DestinationPath '${chromeZip}' -Force"`, { stdio: 'inherit' });
    console.log(`✅ Chrome Web Store ZIP created: ${chromeZip}`);
  } catch (e) {
    console.error('Error creating Chrome zip:', e.message);
  }

  try {
    execSync(`powershell -Command "Compress-Archive -Path '${FIREFOX_DIST}\\*' -DestinationPath '${firefoxZip}' -Force"`, { stdio: 'inherit' });
    console.log(`✅ Firefox AMO ZIP created: ${firefoxZip}`);
  } catch (e) {
    console.error('Error creating Firefox zip:', e.message);
  }
} else {
  try {
    execSync(`cd "${CHROME_DIST}" && zip -r "${chromeZip}" ./*`, { stdio: 'inherit' });
    console.log(`✅ Chrome Web Store ZIP created: ${chromeZip}`);
  } catch (e) {}

  try {
    execSync(`cd "${FIREFOX_DIST}" && zip -r "${firefoxZip}" ./*`, { stdio: 'inherit' });
    console.log(`✅ Firefox AMO ZIP created: ${firefoxZip}`);
  } catch (e) {}
}

console.log('\n====================================================');
console.log('              ALL PACKAGES READY! 📦🎉              ');
console.log('====================================================');
console.log('Ready to upload to Chrome Web Store and Mozilla Add-ons!');
