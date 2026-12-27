#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const BACKGROUNDS_DIR = path.join(ROOT, 'public', 'backgrounds');
const THUMBS_DIR = path.join(BACKGROUNDS_DIR, 'thumbs');

const FULL_LIMIT_KB = 280;
const THUMB_LIMIT_KB = 45;
const IMAGE_EXT_RE = /\.(?:webp|jpe?g|png|avif)$/i;

function formatKb(bytes) {
  return `${(bytes / 1024).toFixed(1)} KB`;
}

function scanDirectory(dirPath, limitKb, label) {
  if (!fs.existsSync(dirPath)) {
    return {
      label,
      exists: false,
      files: [],
      oversized: [],
      totalBytes: 0,
    };
  }

  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  const files = [];
  const oversized = [];
  let totalBytes = 0;

  for (const entry of entries) {
    if (!entry.isFile() || !IMAGE_EXT_RE.test(entry.name)) continue;
    const fullPath = path.join(dirPath, entry.name);
    const stat = fs.statSync(fullPath);
    const kb = stat.size / 1024;
    totalBytes += stat.size;

    const record = {
      name: entry.name,
      bytes: stat.size,
      kb,
      over: kb > limitKb,
    };
    files.push(record);
    if (record.over) {
      oversized.push(record);
    }
  }

  files.sort((a, b) => b.bytes - a.bytes);
  return {
    label,
    exists: true,
    files,
    oversized,
    totalBytes,
  };
}

function printReport(result, limitKb) {
  console.log(`\n=== ${result.label} (nguong canh bao: ${limitKb} KB) ===`);
  if (!result.exists) {
    console.log('  [INFO] Thu muc chua ton tai.');
    return;
  }
  if (result.files.length === 0) {
    console.log('  [INFO] Khong tim thay tep anh nao.');
    return;
  }

  for (const file of result.files) {
    const status = file.over ? 'WARN (> limit)' : 'OK            ';
    console.log(
      `  [${status}] ${file.name.padEnd(36)} ${formatKb(file.bytes).padStart(10)}`
    );
  }
  console.log(
    `  Tong: ${result.files.length} anh · ${formatKb(result.totalBytes)} · Vuot nguong: ${result.oversized.length}`
  );
}

const fullReport = scanDirectory(
  BACKGROUNDS_DIR,
  FULL_LIMIT_KB,
  'public/backgrounds/ (Anh nen full)'
);
const thumbReport = scanDirectory(
  THUMBS_DIR,
  THUMB_LIMIT_KB,
  'public/backgrounds/thumbs/ (Anh thumbnail)'
);

printReport(fullReport, FULL_LIMIT_KB);
printReport(thumbReport, THUMB_LIMIT_KB);

const totalWarnings =
  fullReport.oversized.length + thumbReport.oversized.length;

console.log('\n------------------------------------------------------------');
if (totalWarnings === 0) {
  console.log(
    'PASS: Tat ca anh nen & thumbnail deu dat chuan dung luong toi uu.'
  );
} else {
  console.log(
    `WARN: Phat hien ${totalWarnings} anh vuot nguong khuyen nghi (${FULL_LIMIT_KB} KB full / ${THUMB_LIMIT_KB} KB thumb).`
  );
  console.log(
    'Goi y toi uu: chuyen sang WebP quality 76-82, resize full <= 1920x1080 va thumb <= 480x270 (hoac chay lai npm run fetch:backgrounds).'
  );
}
console.log('------------------------------------------------------------\n');
