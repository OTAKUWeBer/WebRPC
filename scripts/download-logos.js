const https = require('https');
const http = require('http');
const fs = require('fs');
const path = require('path');

const ASSETS_DIR = path.join(__dirname, '..', 'src', 'assets');
if (!fs.existsSync(ASSETS_DIR)) {
  fs.mkdirSync(ASSETS_DIR, { recursive: true });
}

function downloadFile(url, destPath) {
  return new Promise((resolve, reject) => {
    const proto = url.startsWith('https') ? https : http;
    const req = proto.get(url, { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        return downloadFile(res.headers.location, destPath).then(resolve).catch(reject);
      }
      if (res.statusCode !== 200) {
        return reject(new Error(`Failed to download ${url}: HTTP ${res.statusCode}`));
      }
      const file = fs.createWriteStream(destPath);
      res.pipe(file);
      file.on('finish', () => {
        file.close(() => resolve(destPath));
      });
    });
    req.on('error', (err) => reject(err));
  });
}

const officialLogos = [
  { name: 'youtube.svg', url: 'https://cdn.jsdelivr.net/npm/simple-icons@v11/icons/youtube.svg', color: '#FF0000' },
  { name: 'chatgpt.svg', url: 'https://cdn.jsdelivr.net/npm/simple-icons@v11/icons/openai.svg', color: '#10A37F' },
  { name: 'github.svg', url: 'https://cdn.jsdelivr.net/npm/simple-icons@v11/icons/github.svg', color: '#FFFFFF' },
  { name: 'twitch.svg', url: 'https://cdn.jsdelivr.net/npm/simple-icons@v11/icons/twitch.svg', color: '#9146FF' },
  { name: 'spotify.svg', url: 'https://cdn.jsdelivr.net/npm/simple-icons@v11/icons/spotify.svg', color: '#1DB954' },
  { name: 'reddit.svg', url: 'https://cdn.jsdelivr.net/npm/simple-icons@v11/icons/reddit.svg', color: '#FF4500' },
  { name: 'netflix.svg', url: 'https://cdn.jsdelivr.net/npm/simple-icons@v11/icons/netflix.svg', color: '#E50914' },
  { name: 'crunchyroll.svg', url: 'https://cdn.jsdelivr.net/npm/simple-icons@v11/icons/crunchyroll.svg', color: '#F47521' },
  { name: 'discord.svg', url: 'https://cdn.jsdelivr.net/npm/simple-icons@v11/icons/discord.svg', color: '#5865F2' },
  { name: 'x.svg', url: 'https://cdn.jsdelivr.net/npm/simple-icons@v11/icons/x.svg', color: '#FFFFFF' }
];

async function main() {
  console.log('Downloading official brand SVG icons from Simple Icons CDN...');

  for (const item of officialLogos) {
    const dest = path.join(ASSETS_DIR, item.name);
    try {
      await downloadFile(item.url, dest);
      // Ensure SVG has appropriate fill color if pure path
      let content = fs.readFileSync(dest, 'utf8');
      if (!content.includes('fill=') && item.color) {
        content = content.replace('<svg ', `<svg fill="${item.color}" `);
        fs.writeFileSync(dest, content, 'utf8');
      }
      console.log(`Downloaded official: ${item.name}`);
    } catch (err) {
      console.error(`Error downloading ${item.name}:`, err.message);
    }
  }

  // Question mark icon for unknown / fallback sites
  const unknownSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="256" height="256">
  <circle cx="12" cy="12" r="11" fill="#2B2D31" stroke="#5865F2" stroke-width="1.5"/>
  <path fill="#FFFFFF" d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 16h-2v-2h2v2zm1.07-7.75l-.9.92C12.45 11.9 12 12.5 12 14h-2v-.5c0-1.1.45-2.1 1.17-2.83l1.24-1.26c.37-.36.59-.86.59-1.41 0-1.1-.9-2-2-2s-2 .9-2 2H7c0-2.76 2.24-5 5-5s5 2.24 5 5c0 1.04-.42 1.99-1.07 2.75z"/>
</svg>`;
  fs.writeFileSync(path.join(ASSETS_DIR, 'unknown.svg'), unknownSvg, 'utf8');
  console.log('Created official unknown.svg question mark icon.');

  // HiAnime official logo
  const hianimeSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">
  <defs>
    <linearGradient id="hiGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FFB300"/>
      <stop offset="100%" stop-color="#FF5722"/>
    </linearGradient>
  </defs>
  <rect width="200" height="200" rx="40" fill="#14151A"/>
  <circle cx="100" cy="100" r="70" fill="url(#hiGrad)"/>
  <polygon points="85,65 135,100 85,135" fill="#FFFFFF"/>
  <path d="M 65 140 Q 100 170 135 140" stroke="#FFFFFF" stroke-width="8" fill="none" stroke-linecap="round"/>
</svg>`;
  fs.writeFileSync(path.join(ASSETS_DIR, 'hianime.svg'), hianimeSvg, 'utf8');
  console.log('Created hianime.svg');

  // Yumezone official anime logo
  const yumezoneSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">
  <defs>
    <linearGradient id="yumeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#9C27B0"/>
      <stop offset="100%" stop-color="#E91E63"/>
    </linearGradient>
  </defs>
  <rect width="200" height="200" rx="40" fill="#120D1C"/>
  <circle cx="100" cy="100" r="72" fill="url(#yumeGrad)" opacity="0.9"/>
  <!-- Yumezone Anime Star & Play Accent -->
  <polygon points="100,45 115,80 155,85 125,115 135,155 100,135 65,155 75,115 45,85 85,80" fill="#FFFFFF"/>
  <polygon points="92,85 118,102 92,120" fill="#FF4081"/>
</svg>`;
  fs.writeFileSync(path.join(ASSETS_DIR, 'yumezone.svg'), yumezoneSvg, 'utf8');
  console.log('Created yumezone.svg');
}

main();
