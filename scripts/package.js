const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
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

// 2. Pure Node.js Standard Zip Creator with POSIX forward slashes (AMO / Chrome Web Store compliant)
function createZipFromDir(dirPath, zipFilePath) {
  const files = [];

  function walk(currentDir, relativeDir = '') {
    const entries = fs.readdirSync(currentDir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(currentDir, entry.name);
      // STRICT POSIX FORWARD SLASHES FOR MOZILLA AMO COMPLIANCE
      const relPath = relativeDir ? `${relativeDir}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        walk(fullPath, relPath);
      } else {
        files.push({ fullPath, relPath });
      }
    }
  }

  walk(dirPath);

  // Calculate CRC32
  function crc32(buf) {
    let crc = 0 ^ (-1);
    for (let i = 0; i < buf.length; i++) {
      let byte = buf[i];
      for (let j = 0; j < 8; j++) {
        if ((crc ^ byte) & 1) {
          crc = (crc >>> 1) ^ 0xEDB88320;
        } else {
          crc = (crc >>> 1);
        }
        byte = byte >>> 1;
      }
    }
    return (crc ^ (-1)) >>> 0;
  }

  const localHeaders = [];
  const centralHeaders = [];
  let currentOffset = 0;

  for (const file of files) {
    const rawData = fs.readFileSync(file.fullPath);
    const compressedData = zlib.deflateRawSync(rawData);
    const isCompressed = compressedData.length < rawData.length;
    const dataToWrite = isCompressed ? compressedData : rawData;
    const compMethod = isCompressed ? 8 : 0; // 8 = Deflate, 0 = Stored

    const fileCrc = crc32(rawData);
    const nameBuf = Buffer.from(file.relPath.replace(/\\/g, '/'), 'utf8');

    // Local Header (30 bytes + nameBuf.length)
    const localHdr = Buffer.alloc(30);
    localHdr.writeUInt32LE(0x04034b50, 0); // Signature
    localHdr.writeUInt16LE(20, 4);          // Min version
    localHdr.writeUInt16LE(0, 6);           // Flags
    localHdr.writeUInt16LE(compMethod, 8);  // Method
    localHdr.writeUInt16LE(0, 10);          // Mod time
    localHdr.writeUInt16LE(0, 12);          // Mod date
    localHdr.writeUInt32LE(fileCrc, 14);    // CRC32
    localHdr.writeUInt32LE(dataToWrite.length, 18); // Compressed size
    localHdr.writeUInt32LE(rawData.length, 22);     // Uncompressed size
    localHdr.writeUInt16LE(nameBuf.length, 26);     // File name len
    localHdr.writeUInt16LE(0, 28);                  // Extra field len

    localHeaders.push(localHdr, nameBuf, dataToWrite);

    // Central Directory Header (46 bytes + nameBuf.length)
    const centralHdr = Buffer.alloc(46);
    centralHdr.writeUInt32LE(0x02014b50, 0); // Signature
    centralHdr.writeUInt16LE(20, 4);          // Version made by
    centralHdr.writeUInt16LE(20, 6);          // Min version
    centralHdr.writeUInt16LE(0, 8);           // Flags
    centralHdr.writeUInt16LE(compMethod, 10); // Method
    centralHdr.writeUInt16LE(0, 12);          // Mod time
    centralHdr.writeUInt16LE(0, 14);          // Mod date
    centralHdr.writeUInt32LE(fileCrc, 16);    // CRC32
    centralHdr.writeUInt32LE(dataToWrite.length, 20); // Compressed size
    centralHdr.writeUInt32LE(rawData.length, 24);     // Uncompressed size
    centralHdr.writeUInt16LE(nameBuf.length, 28);     // File name len
    centralHdr.writeUInt16LE(0, 30);                  // Extra field len
    centralHdr.writeUInt16LE(0, 32);                  // Comment len
    centralHdr.writeUInt16LE(0, 34);                  // Disk num
    centralHdr.writeUInt16LE(0, 36);                  // Internal attrs
    centralHdr.writeUInt32LE(0, 38);                  // External attrs
    centralHdr.writeUInt32LE(currentOffset, 42);      // Offset of local header

    centralHeaders.push(centralHdr, nameBuf);

    currentOffset += localHdr.length + nameBuf.length + dataToWrite.length;
  }

  const centralDirOffset = currentOffset;
  const centralDirSize = centralHeaders.reduce((acc, b) => acc + b.length, 0);

  // End of Central Directory Record (22 bytes)
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);           // Signature
  eocd.writeUInt16LE(0, 4);                    // Disk num
  eocd.writeUInt16LE(0, 6);                    // Start disk
  eocd.writeUInt16LE(files.length, 8);         // Total entries disk
  eocd.writeUInt16LE(files.length, 10);        // Total entries central dir
  eocd.writeUInt32LE(centralDirSize, 12);      // Size of central dir
  eocd.writeUInt32LE(centralDirOffset, 16);    // Offset of central dir
  eocd.writeUInt16LE(0, 20);                   // Comment len

  const fullZip = Buffer.concat([...localHeaders, ...centralHeaders, eocd]);
  fs.writeFileSync(zipFilePath, fullZip);
}

console.log('\n[2/2] Generating Web Store Zip archives (Strict POSIX forward-slash headers)...');

const chromeZip = path.join(DIST_DIR, 'discord-rpc-chrome-v1.0.0.zip');
const firefoxZip = path.join(DIST_DIR, 'discord-rpc-firefox-v1.0.0.zip');

createZipFromDir(CHROME_DIST, chromeZip);
console.log(`✅ Chrome Web Store ZIP created: ${chromeZip}`);

createZipFromDir(FIREFOX_DIST, firefoxZip);
console.log(`✅ Firefox AMO ZIP created: ${firefoxZip}`);

console.log('\n====================================================');
console.log('              ALL PACKAGES READY! 📦🎉              ');
console.log('====================================================');
