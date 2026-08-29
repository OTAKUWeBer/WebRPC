const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.join(__dirname, '..');
const SRC_ASSETS = path.join(ROOT_DIR, 'src', 'assets');
const YUMEZONE_STATIC = 'x:/Codes/Projects/Yumezone/apps/web/static';

// Copy real Yumezone logos
const sourceLogoIcon = path.join(YUMEZONE_STATIC, 'logo-icon.png');
const sourceLogoFull = path.join(YUMEZONE_STATIC, 'no-background-logo.png');

if (fs.existsSync(sourceLogoIcon)) {
  fs.copyFileSync(sourceLogoIcon, path.join(SRC_ASSETS, 'yumezone.png'));
  console.log('Copied real Yumezone logo-icon.png -> src/assets/yumezone.png');
}

if (fs.existsSync(sourceLogoFull)) {
  fs.copyFileSync(sourceLogoFull, path.join(SRC_ASSETS, 'yumezone-full.png'));
  console.log('Copied real Yumezone no-background-logo.png -> src/assets/yumezone-full.png');
}

// Remove unneeded badge SVGs
const unneededFiles = [
  'badge-chatgpt.svg',
  'badge-generic.svg',
  'badge-github.svg',
  'badge-netflix.svg',
  'badge-spotify.svg',
  'badge-twitch.svg',
  'badge-youtube.svg',
  'yumezone.svg' // replaced with real official yumezone.png
];

for (const file of unneededFiles) {
  const filePath = path.join(SRC_ASSETS, file);
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
    console.log(`Removed unneeded asset: ${file}`);
  }
}
