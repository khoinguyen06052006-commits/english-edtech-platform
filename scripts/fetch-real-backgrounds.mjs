#!/usr/bin/env node
/**
 * Fetches 12 free-licensed real-world landscape photographs (6 worlds x dark/light)
 * plus ~480px preview thumbnails from Wikimedia Commons API (0 API keys).
 *
 * Output:
 *  - public/backgrounds/<worldId>-<mode>.(jpg|webp)
 *  - public/backgrounds/thumbs/<worldId>-<mode>.(jpg|webp)
 *  - src/shared/constants/background-assets.ts (manifest + Wikimedia attribution comments)
 *
 * Usage:
 *  - npm run fetch:backgrounds          (skips scenes already cached locally)
 *  - npm run fetch:backgrounds -- --force (re-downloads all 12 scenes)
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..');
const BG_DIR = path.join(PROJECT_ROOT, 'public', 'backgrounds');
const THUMB_DIR = path.join(BG_DIR, 'thumbs');
const MANIFEST_PATH = path.join(
  PROJECT_ROOT,
  'src',
  'shared',
  'constants',
  'background-assets.ts'
);
const FORCE = process.argv.includes('--force');

const USER_AGENT =
  'LinguaCoreBackgroundStudio/2.0 (https://github.com/linguacore-edtech; contact@linguacore.local)';

const EXCLUDED_TITLE_RE =
  /(?:map|diagram|chart|logo|stamp|flag|coat of arms|painting|drawing|engraving|poster|book|page|scan|portrait|collage|screenshot|icon|svg|pdf|tiff|person|people|selfie|man|woman|soldier|wedding|car|bus|train|text|sign)/i;

const SCENE_SPECS = [
  {
    worldId: 'aurora-ribbons',
    mode: 'dark',
    label: 'Cực quang trên rừng thông tuyết & hồ băng Bắc Âu',
    queries: [
      'aurora borealis norway',
      'northern lights snow forest',
      'aurora borealis lake',
      'aurora borealis iceland',
    ],
  },
  {
    worldId: 'aurora-ribbons',
    mode: 'light',
    label: 'Bình minh băng giá vịnh hẹp Bắc Cực ánh lam ngọc dịu',
    queries: [
      'norway fjord winter',
      'glacier lagoon iceland',
      'arctic fjord ice',
      'geirangerfjord winter',
    ],
  },
  {
    worldId: 'starfield-parallax',
    mode: 'dark',
    label: 'Dải Ngân Hà thực tế trên đỉnh núi đêm',
    queries: [
      'milky way mountains',
      'milky way night sky',
      'starry night mountains',
    ],
  },
  {
    worldId: 'starfield-parallax',
    mode: 'light',
    label: 'Biển mây trắng bồng bềnh dưới bầu trời xanh trên đỉnh núi',
    queries: [
      'sea of clouds mountain',
      'clouds mountain blue sky',
      'alpine clouds summit',
    ],
  },
  {
    worldId: 'rainy-window',
    mode: 'dark',
    label: 'Ánh đèn phố đêm nhòe bokeh qua cửa kính mưa',
    queries: [
      'city lights bokeh',
      'night bokeh rain',
      'rainy street night',
      'tokyo rain night',
    ],
  },
  {
    worldId: 'rainy-window',
    mode: 'light',
    label: 'Tán lá xanh mờ dịu sau khung cửa sổ ngày mưa',
    queries: [
      'raindrops green leaves',
      'water drops leaf green',
      'misty green forest',
      'rain forest leaves',
    ],
  },
  {
    worldId: 'floating-glow',
    mode: 'dark',
    label: 'Rừng đêm ven suối tĩnh lặng',
    queries: [
      'forest twilight stream',
      'misty pine forest',
      'dark forest river',
      'forest dusk mist',
    ],
  },
  {
    worldId: 'floating-glow',
    mode: 'light',
    label: 'Ánh nắng sớm xuyên qua tán rừng xanh',
    queries: [
      'sunbeams forest trees',
      'crepuscular rays forest',
      'sunlight woodland morning',
      'forest sun rays',
    ],
  },
  {
    worldId: 'constellation-mesh',
    mode: 'dark',
    label: 'Đường cong Trái Đất & ánh đèn đô thị nhìn từ quỹ đạo',
    queries: [
      'earth night iss',
      'city lights space station',
      'earth horizon night space',
    ],
  },
  {
    worldId: 'constellation-mesh',
    mode: 'light',
    label: 'Đường chân trời khí quyển xanh nhìn từ tầng bình lưu',
    queries: [
      'earth atmosphere horizon iss',
      'earth limb blue space',
      'earth horizon space station',
    ],
  },
  {
    worldId: 'zen-matte',
    mode: 'dark',
    label: 'Không gian bàn gỗ/đá tối ấm dưới ánh đèn học dịu',
    queries: [
      'wooden desk lamp',
      'warm reading lamp',
      'dark wood texture',
      'cozy library lamp',
    ],
  },
  {
    worldId: 'zen-matte',
    mode: 'light',
    label: 'Ánh nắng sáng nghiêng nhẹ trên mặt bàn cạnh cửa sổ',
    queries: [
      'sunlight window shadow',
      'minimalist wooden table',
      'morning light window',
      'zen stone garden calm',
    ],
  },
];

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function stripHtml(raw) {
  if (!raw || typeof raw !== 'string') return '';
  return raw.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
}

function getExtFromMime(mime) {
  if (mime === 'image/webp') return 'webp';
  return 'jpg';
}

async function fetchWithRetry(url, init, attempts = 3) {
  let lastErr = null;
  for (let i = 0; i < attempts; i += 1) {
    try {
      const res = await fetch(url, init);
      if (res.status === 429 || res.status === 503) {
        const retryAfterSec = Number(res.headers.get('retry-after') || '0');
        const waitMs = Math.max(2500 * (i + 1), retryAfterSec * 1000);
        console.warn(`  [rate-limit ${res.status}] waiting ${Math.round(waitMs / 1000)}s...`);
        await sleep(waitMs);
        continue;
      }
      return res;
    } catch (err) {
      lastErr = err;
      await sleep(1200 * (i + 1));
    }
  }
  throw lastErr || new Error(`Failed to fetch ${url}`);
}

async function fetchJson(url) {
  const res = await fetchWithRetry(url, {
    headers: {
      'User-Agent': USER_AGENT,
      Accept: 'application/json',
    },
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} for ${url}`);
  }
  return res.json();
}

async function downloadBinary(url) {
  const res = await fetchWithRetry(url, {
    headers: {
      'User-Agent': USER_AGENT,
    },
    redirect: 'follow',
  });
  if (!res.ok) {
    throw new Error(`Download HTTP ${res.status}`);
  }
  const contentType = (res.headers.get('content-type') || '').toLowerCase();
  if (
    !contentType.includes('image/jpeg') &&
    !contentType.includes('image/webp') &&
    !contentType.includes('image/png')
  ) {
    throw new Error(`Unexpected content-type: ${contentType}`);
  }
  const arr = await res.arrayBuffer();
  if (arr.byteLength < 10_000) {
    throw new Error(`Image too small (${arr.byteLength} bytes)`);
  }
  return Buffer.from(arr);
}

async function searchCandidates(query, thumbWidth) {
  const params = new URLSearchParams({
    action: 'query',
    generator: 'search',
    gsrnamespace: '6',
    gsrlimit: '24',
    gsrsearch: query,
    prop: 'imageinfo',
    iiprop: 'url|mime|size|extmetadata',
    iiurlwidth: String(thumbWidth),
    format: 'json',
    origin: '*',
  });

  const data = await fetchJson(
    `https://commons.wikimedia.org/w/api.php?${params.toString()}`
  );
  const pages = Object.values(data?.query?.pages || {});

  const valid = [];
  for (const page of pages) {
    const title = String(page.title || '');
    if (EXCLUDED_TITLE_RE.test(title)) continue;

    const info = Array.isArray(page.imageinfo) ? page.imageinfo[0] : null;
    if (!info) continue;
    if (info.mime !== 'image/jpeg' && info.mime !== 'image/webp') continue;
    if (!info.width || !info.height) continue;
    if (info.width < 1400) continue;
    if (info.width <= info.height * 1.15) continue; // strict landscape

    const fullUrl = info.thumburl || info.url;
    if (!fullUrl) continue;

    const meta = info.extmetadata || {};
    const license =
      stripHtml(meta.LicenseShortName?.value) || 'Wikimedia Commons Free License';
    const artist = stripHtml(meta.Artist?.value) || 'Wikimedia Commons Contributor';
    const ratio = info.width / info.height;
    // Prefer classic 16:9 / 3:2 landscape ratio (~1.5 - 1.85)
    const ratioPenalty = Math.abs(ratio - 1.65);

    valid.push({
      pageid: page.pageid,
      title,
      mime: info.mime,
      width: info.width,
      height: info.height,
      size: info.size || 0,
      fullUrl,
      originalUrl: info.url,
      descriptionUrl: info.descriptionurl || '',
      license,
      artist,
      score: ratioPenalty,
    });
  }

  valid.sort((a, b) => a.score - b.score);
  return valid;
}

async function fetchThumbUrlForTitle(title, width = 480) {
  const params = new URLSearchParams({
    action: 'query',
    titles: title,
    prop: 'imageinfo',
    iiprop: 'url',
    iiurlwidth: String(width),
    format: 'json',
    origin: '*',
  });
  const data = await fetchJson(
    `https://commons.wikimedia.org/w/api.php?${params.toString()}`
  );
  const page = Object.values(data?.query?.pages || {})[0];
  const info = Array.isArray(page?.imageinfo) ? page.imageinfo[0] : null;
  return info?.thumburl || info?.url || null;
}

async function readExistingAttributions() {
  const map = new Map();
  try {
    const raw = await fs.readFile(MANIFEST_PATH, 'utf8');
    const regex = /^ \* - ([a-z-]+)-(dark|light): (.+?) — (.+?) \[(.+?)\] \((.+?)\)$/gm;
    let m;
    while ((m = regex.exec(raw)) !== null) {
      map.set(`${m[1]}-${m[2]}`, {
        title: m[3],
        artist: m[4],
        license: m[5],
        sourceUrl: m[6],
      });
    }
  } catch {
    // Ignore if manifest does not exist yet
  }
  return map;
}

async function checkCachedScene(spec, existingAttrMap) {
  if (FORCE) return null;
  for (const ext of ['jpg', 'webp']) {
    const baseName = `${spec.worldId}-${spec.mode}.${ext}`;
    const fullPath = path.join(BG_DIR, baseName);
    const thumbPath = path.join(THUMB_DIR, baseName);
    try {
      const [fullStat, thumbStat] = await Promise.all([
        fs.stat(fullPath),
        fs.stat(thumbPath),
      ]);
      if (fullStat.size > 15_000 && thumbStat.size > 3_000) {
        const attr = existingAttrMap.get(`${spec.worldId}-${spec.mode}`);
        return {
          ok: true,
          cached: true,
          worldId: spec.worldId,
          mode: spec.mode,
          fullPath: `/backgrounds/${baseName}`,
          thumbPath: `/backgrounds/thumbs/${baseName}`,
          bytes: fullStat.size,
          thumbBytes: thumbStat.size,
          title: attr?.title || `${spec.worldId}-${spec.mode}`,
          artist: attr?.artist || 'Wikimedia Commons Contributor',
          license: attr?.license || 'Wikimedia Commons Free License',
          sourceUrl: attr?.sourceUrl || 'https://commons.wikimedia.org',
        };
      }
    } catch {
      // Not cached under this extension
    }
  }
  return null;
}

async function fetchScene(spec, usedTitles) {
  for (const query of spec.queries) {
    try {
      const candidates = await searchCandidates(query, 1600);
      for (const candidate of candidates) {
        if (usedTitles.has(candidate.title)) continue;
        try {
          const ext = getExtFromMime(candidate.mime);
          let fullBuf;
          try {
            fullBuf = await downloadBinary(candidate.fullUrl);
          } catch (thumbErr) {
            if (candidate.originalUrl && candidate.size > 0 && candidate.size <= 5_500_000) {
              fullBuf = await downloadBinary(candidate.originalUrl);
            } else {
              throw thumbErr;
            }
          }
          await sleep(750);

          const thumbUrl = await fetchThumbUrlForTitle(candidate.title, 480);
          let thumbBuf = null;
          if (thumbUrl) {
            try {
              thumbBuf = await downloadBinary(thumbUrl);
            } catch {
              thumbBuf = fullBuf;
            }
          } else {
            thumbBuf = fullBuf;
          }

          const baseName = `${spec.worldId}-${spec.mode}.${ext}`;
          const fullOut = path.join(BG_DIR, baseName);
          const thumbOut = path.join(THUMB_DIR, baseName);

          const altExt = ext === 'jpg' ? 'webp' : 'jpg';
          await fs
            .unlink(path.join(BG_DIR, `${spec.worldId}-${spec.mode}.${altExt}`))
            .catch(() => {});
          await fs
            .unlink(
              path.join(THUMB_DIR, `${spec.worldId}-${spec.mode}.${altExt}`)
            )
            .catch(() => {});

          await fs.writeFile(fullOut, fullBuf);
          await fs.writeFile(thumbOut, thumbBuf);

          usedTitles.add(candidate.title);
          return {
            ok: true,
            cached: false,
            worldId: spec.worldId,
            mode: spec.mode,
            fullPath: `/backgrounds/${baseName}`,
            thumbPath: `/backgrounds/thumbs/${baseName}`,
            width: candidate.width,
            height: candidate.height,
            bytes: fullBuf.byteLength,
            thumbBytes: thumbBuf.byteLength,
            title: candidate.title,
            artist: candidate.artist,
            license: candidate.license,
            sourceUrl: candidate.descriptionUrl,
          };
        } catch (dlErr) {
          console.warn(
            `  [skip] ${candidate.title}: ${dlErr instanceof Error ? dlErr.message : String(dlErr)}`
          );
          await sleep(500);
        }
      }
    } catch (searchErr) {
      console.warn(
        `  [query failed] "${query}": ${searchErr instanceof Error ? searchErr.message : String(searchErr)}`
      );
    }
    await sleep(600);
  }

  return {
    ok: false,
    cached: false,
    worldId: spec.worldId,
    mode: spec.mode,
    fullPath: null,
    thumbPath: null,
  };
}

function buildManifestSource(results) {
  const byWorld = {};
  for (const r of results) {
    if (!byWorld[r.worldId]) {
      byWorld[r.worldId] = { dark: null, light: null };
    }
    if (r.ok) {
      byWorld[r.worldId][r.mode] = {
        full: r.fullPath,
        thumb: r.thumbPath,
      };
    }
  }

  const attributionLines = results
    .filter((r) => r.ok)
    .map(
      (r) =>
        ` * - ${r.worldId}-${r.mode}: ${r.title} — ${r.artist} [${r.license}] (${r.sourceUrl})`
    )
    .join('\n');

  const worldsOrder = [
    'aurora-ribbons',
    'starfield-parallax',
    'rainy-window',
    'floating-glow',
    'constellation-mesh',
    'zen-matte',
  ];

  const entries = worldsOrder
    .map((worldId) => {
      const pair = byWorld[worldId] || { dark: null, light: null };
      const fmtVariant = (v) =>
        v
          ? `{ full: ${JSON.stringify(v.full)}, thumb: ${JSON.stringify(v.thumb)} }`
          : 'null';
      return `  ${JSON.stringify(worldId)}: {\n    dark: ${fmtVariant(pair.dark)},\n    light: ${fmtVariant(pair.light)},\n  },`;
    })
    .join('\n');

  return `import type { BackgroundWorldId } from '@/shared/constants/background-worlds';

/**
 * Local real-world background photography manifest (generated by scripts/fetch-real-backgrounds.mjs).
 * All images are locally cached in public/backgrounds/ & public/backgrounds/thumbs/.
 *
 * Wikimedia Commons Attributions:
${attributionLines || ' * - Run `npm run fetch:backgrounds` to populate local Wikimedia Commons photography.'}
 */
export interface BackgroundAssetVariant {
  full: string;
  thumb: string;
}

export interface BackgroundWorldAssetPair {
  dark: BackgroundAssetVariant | null;
  light: BackgroundAssetVariant | null;
}

export const BACKGROUND_ASSETS: Record<
  BackgroundWorldId,
  BackgroundWorldAssetPair
> = {
${entries}
};
`;
}

async function main() {
  await fs.mkdir(BG_DIR, { recursive: true });
  await fs.mkdir(THUMB_DIR, { recursive: true });

  console.log('=== LinguaCore Background Studio — Real Photography Fetcher ===');
  console.log(`Target directory: ${BG_DIR}${FORCE ? ' (FORCE mode)' : ''}\n`);

  const existingAttrMap = await readExistingAttributions();
  const usedTitles = new Set();
  const results = [];

  for (let i = 0; i < SCENE_SPECS.length; i += 1) {
    const spec = SCENE_SPECS[i];
    const cached = await checkCachedScene(spec, existingAttrMap);
    if (cached) {
      usedTitles.add(cached.title);
      results.push(cached);
      console.log(
        `[${i + 1}/${SCENE_SPECS.length}] CACHED -> ${cached.fullPath} (${Math.round(cached.bytes / 1024)} KB) | thumb ${Math.round(cached.thumbBytes / 1024)} KB`
      );
      continue;
    }

    console.log(
      `[${i + 1}/${SCENE_SPECS.length}] Fetching ${spec.worldId}-${spec.mode} (${spec.label})...`
    );
    const res = await fetchScene(spec, usedTitles);
    results.push(res);
    if (res.ok) {
      console.log(
        `  OK -> ${res.fullPath} (${Math.round(res.bytes / 1024)} KB, ${res.width}x${res.height}) | thumb ${Math.round(res.thumbBytes / 1024)} KB | ${res.license}`
      );
    } else {
      console.warn(`  WARN -> Could not fetch ${spec.worldId}-${spec.mode} (will use rich CSS fallback)`);
    }
    await sleep(900);
  }

  const manifestCode = buildManifestSource(results);
  await fs.writeFile(MANIFEST_PATH, manifestCode, 'utf8');

  const okCount = results.filter((r) => r.ok).length;
  console.log(`\n=== Done: ${okCount}/${SCENE_SPECS.length} real backgrounds ready ===`);
  console.log(`Manifest updated: ${MANIFEST_PATH}`);
}

main().catch((err) => {
  console.error('[fetch-real-backgrounds] Fatal error:', err);
  process.exit(1);
});
