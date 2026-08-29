const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const ASSETS_DIR = path.join(__dirname, '..', 'src', 'assets');
if (!fs.existsSync(ASSETS_DIR)) {
  fs.mkdirSync(ASSETS_DIR, { recursive: true });
}

// Master SVG Icon with modern Discord & Browser fusion design
const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#5865F2" />
      <stop offset="50%" stop-color="#4752C4" />
      <stop offset="100%" stop-color="#23272A" />
    </linearGradient>
    <linearGradient id="orbGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#00D2FF" />
      <stop offset="100%" stop-color="#3A7BD5" />
    </linearGradient>
    <linearGradient id="fireGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FF9900" />
      <stop offset="50%" stop-color="#FF5500" />
      <stop offset="100%" stop-color="#FF0055" />
    </linearGradient>
    <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="12" result="blur" />
      <feComposite in="SourceGraphic" in2="blur" operator="over" />
    </filter>
    <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="8" stdDeviation="10" flood-color="#000000" flood-opacity="0.5"/>
    </filter>
  </defs>

  <!-- Background Rounded Squircle -->
  <rect width="512" height="512" rx="115" fill="url(#bgGrad)" />

  <!-- Outer Orbit Ring (Web Browser representation) -->
  <circle cx="256" cy="256" r="180" fill="none" stroke="url(#orbGrad)" stroke-width="14" stroke-dasharray="25 15" opacity="0.85" filter="url(#glow)"/>

  <!-- Firefox Flame Accent Arc -->
  <path d="M 120 256 C 120 180, 180 120, 256 120 C 290 120, 320 132, 345 152" fill="none" stroke="url(#fireGrad)" stroke-width="16" stroke-linecap="round" filter="url(#glow)"/>

  <!-- Inner Discord Gaming Mascot Controller/Face -->
  <g filter="url(#shadow)">
    <!-- Controller Head Outline -->
    <path d="M 368 188 C 342 176 313 168 284 164 C 280 171 276 180 273 187 C 242 182 210 182 179 187 C 176 180 172 171 168 164 C 139 168 110 176 84 188 C 50 239 40 289 45 338 C 64 352 90 364 116 372 C 122 364 128 355 133 346 C 122 342 112 337 103 331 C 105 329 108 327 110 325 C 160 348 214 360 268 360 C 322 360 376 348 426 325 C 428 327 431 329 433 331 C 424 337 414 342 403 346 C 408 355 414 364 420 372 C 446 364 472 352 491 338 C 497 280 478 231 368 188 Z" fill="#FFFFFF" transform="translate(-18, -12) scale(1.07)"/>

    <!-- Eyes (Active Browsing Pulse) -->
    <ellipse cx="215" cy="272" rx="24" ry="28" fill="#5865F2" />
    <ellipse cx="297" cy="272" rx="24" ry="28" fill="#5865F2" />

    <circle cx="218" cy="268" r="8" fill="#00D2FF" />
    <circle cx="300" cy="268" r="8" fill="#00D2FF" />
  </g>

  <!-- Live Pulse Dot (Indicating Active RPC connection) -->
  <circle cx="380" cy="132" r="22" fill="#57F287" filter="url(#glow)" stroke="#FFFFFF" stroke-width="4"/>
</svg>`;

// Write master SVG
fs.writeFileSync(path.join(ASSETS_DIR, 'icon.svg'), svgContent, 'utf8');
console.log('Generated icon.svg');

// Pure Node.js PNG encoder helper
function createPng(width, height, drawFn) {
  const rowSize = width * 4;
  const rawData = Buffer.alloc((rowSize + 1) * height);

  for (let y = 0; y < height; y++) {
    const rowOffset = y * (rowSize + 1);
    rawData[rowOffset] = 0; // Filter type: None
    for (let x = 0; x < width; x++) {
      const pixelOffset = rowOffset + 1 + x * 4;
      const [r, g, b, a] = drawFn(x / width, y / height, x, y, width, height);
      rawData[pixelOffset] = r;
      rawData[pixelOffset + 1] = g;
      rawData[pixelOffset + 2] = b;
      rawData[pixelOffset + 3] = a;
    }
  }

  const compressedData = zlib.deflateSync(rawData);

  // PNG Signature
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  // IHDR chunk
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData[8] = 8; // bit depth
  ihdrData[9] = 6; // color type: RGBA
  ihdrData[10] = 0; // compression
  ihdrData[11] = 0; // filter
  ihdrData[12] = 0; // interlace
  const ihdrChunk = createChunk('IHDR', ihdrData);

  // IDAT chunk
  const idatChunk = createChunk('IDAT', compressedData);

  // IEND chunk
  const iendChunk = createChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
}

function createChunk(type, data) {
  const length = data.length;
  const chunk = Buffer.alloc(8 + length + 4);
  chunk.writeUInt32BE(length, 0);
  chunk.write(type, 4, 4, 'ascii');
  data.copy(chunk, 8);
  const crc = crc32(chunk.subarray(4, 8 + length));
  chunk.writeUInt32BE(crc, 8 + length);
  return chunk;
}

// CRC32 table & calculation
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    if (c & 1) c = 0xedb88320 ^ (c >>> 1);
    else c = c >>> 1;
  }
  crcTable[n] = c;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

// Pixel drawing function reproducing the Discord RPC brand look
function drawIcon(u, v, px, py, width, height) {
  const cx = 0.5;
  const cy = 0.5;
  const dx = u - cx;
  const dy = v - cy;
  const dist = Math.sqrt(dx * dx + dy * dy);

  // Background rounded squircle (approx)
  const qx = Math.abs(u - 0.5) * 2;
  const qy = Math.abs(v - 0.5) * 2;
  const squircle = Math.pow(qx, 3.2) + Math.pow(qy, 3.2);

  if (squircle > 1.05) {
    return [0, 0, 0, 0]; // Transparent outside squircle
  }

  // Base Discord Blurple gradient with Firefox warm undertone
  const gradT = (u + v) / 2;
  let r = Math.round(88 * (1 - gradT) + 35 * gradT);
  let g = Math.round(101 * (1 - gradT) + 39 * gradT);
  let b = Math.round(242 * (1 - gradT) + 42 * gradT);
  let a = 255;

  if (squircle > 0.95) {
    // Soft anti-aliased edge
    const alpha = (1.05 - squircle) / 0.1;
    a = Math.max(0, Math.min(255, Math.round(alpha * 255)));
  }

  // Outer Glowing Orbit Ring
  if (dist > 0.36 && dist < 0.44) {
    // Top-left has warm cyan/fire glow
    r = Math.min(255, r + 90);
    g = Math.min(255, g + 160);
    b = Math.min(255, b + 220);
  }

  // Discord Head Silhouette
  const hx = (u - 0.5) * 2.2;
  const hy = (v - 0.52) * 2.4;
  const headDist = hx * hx * 0.9 + hy * hy;

  if (headDist < 0.28 && hy > -0.4 && hy < 0.35) {
    // Discord white silhouette
    let whiteness = 245;

    // Discord Eyes
    const eye1Dist = Math.hypot(u - 0.42, v - 0.53);
    const eye2Dist = Math.hypot(u - 0.58, v - 0.53);
    if (eye1Dist < 0.055 || eye2Dist < 0.055) {
      r = 88;
      g = 101;
      b = 242;
      return [r, g, b, 255];
    }

    r = whiteness;
    g = whiteness;
    b = whiteness;
  }

  // Active status green dot (top right)
  const statusDist = Math.hypot(u - 0.74, v - 0.26);
  if (statusDist < 0.08) {
    if (statusDist > 0.065) {
      return [255, 255, 255, 255]; // White border
    }
    return [87, 242, 135, 255]; // Discord Green (#57F287)
  }

  return [r, g, b, a];
}

const sizes = [16, 32, 48, 128, 512];
for (const size of sizes) {
  const pngBuffer = createPng(size, size, drawIcon);
  const outPath = path.join(ASSETS_DIR, `icon-${size}.png`);
  fs.writeFileSync(outPath, pngBuffer);
  console.log(`Generated icon-${size}.png (${size}x${size})`);
}

// Generate platform badges for YouTube, GitHub, Twitch, Generic
const platforms = ['youtube', 'twitch', 'github', 'spotify', 'chatgpt', 'netflix', 'generic'];
platforms.forEach(p => {
  const badgeSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
    <circle cx="32" cy="32" r="30" fill="#2B2D31" stroke="#5865F2" stroke-width="2"/>
    <text x="32" y="38" font-size="18" font-family="system-ui, sans-serif" font-weight="bold" fill="#FFFFFF" text-anchor="middle">${p.substring(0, 2).toUpperCase()}</text>
  </svg>`;
  fs.writeFileSync(path.join(ASSETS_DIR, `badge-${p}.svg`), badgeSvg, 'utf8');
});
console.log('Generated platform badges.');
