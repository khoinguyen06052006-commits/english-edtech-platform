import fs from 'node:fs';
import path from 'node:path';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { CEFRLevel } from '../src/core/entities/flashcard.entity';
import {
  READING_CATEGORIES,
  ReadingCategory,
  ReadingPassage,
} from '../src/core/entities/reading.entity';
import {
  generateReadingPassageWithGemini,
  hasValidGeminiApiKey,
  slugifyReadingTitle,
} from '../src/infrastructure/ai/ai-reading.service';
import { Database, Json } from '../src/infrastructure/supabase/database.types';
import { CURATED_READING_PASSAGES } from '../src/shared/data/graded-reading-passages';
import { buildOfflineGradedPassage } from '../src/shared/data/offline-reading-builder';
import {
  READING_AI_TOPIC_BANK_204,
  ReadingTopicPromptSpec,
} from '../src/shared/data/reading-topic-bank-240';
import { attachGrammarLinksToHighlights } from '../src/shared/utils/grammar-matcher';

const ALL_LEVELS: CEFRLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

function loadEnvLocal(): void {
  for (const filename of ['.env.local', '.env']) {
    const filePath = path.resolve(process.cwd(), filename);
    if (!fs.existsSync(filePath)) continue;
    const raw = fs.readFileSync(filePath, 'utf-8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx === -1) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      let val = trimmed.slice(eqIdx + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  }
}

interface CliArgs {
  perLevel: number;
  levelFilter: CEFRLevel | null;
  dryRun: boolean;
  offlineFallback: boolean;
}

function parseCliArgs(argv: string[]): CliArgs {
  let perLevel = 40;
  let levelFilter: CEFRLevel | null = null;
  let dryRun = false;
  let offlineFallback = false;

  for (const arg of argv) {
    if (arg === '--dry-run') {
      dryRun = true;
    } else if (arg === '--offline-fallback') {
      offlineFallback = true;
    } else if (arg.startsWith('--per-level=')) {
      const parsed = Number(arg.slice('--per-level='.length));
      if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 100) {
        perLevel = Math.floor(parsed);
      }
    } else if (arg.startsWith('--level=')) {
      const raw = arg.slice('--level='.length).trim().toUpperCase();
      if (ALL_LEVELS.includes(raw as CEFRLevel)) {
        levelFilter = raw as CEFRLevel;
      } else {
        throw new Error(`Invalid --level="${raw}". Allowed: ${ALL_LEVELS.join(', ')}`);
      }
    }
  }

  return { perLevel, levelFilter, dryRun, offlineFallback };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function toDbInsertRow(
  passage: ReadingPassage
): Database['public']['Tables']['reading_passages']['Insert'] {
  const enrichedHighlights = attachGrammarLinksToHighlights(
    passage.grammarHighlights,
    passage.cefrLevel
  );

  return {
    slug: passage.slug,
    title: passage.title,
    title_vi: passage.titleVi,
    cefr_level: passage.cefrLevel,
    category: passage.category,
    summary_vi: passage.summaryVi,
    estimated_minutes: passage.estimatedMinutes,
    word_count: passage.wordCount,
    paragraphs: passage.paragraphs as unknown as Json,
    vocabulary_notes: passage.vocabularyNotes as unknown as Json,
    grammar_highlights: enrichedHighlights as unknown as Json,
    comprehension_questions: passage.comprehensionQuestions as unknown as Json,
    is_public: passage.isPublic,
  };
}

async function generateWithRetry(
  level: CEFRLevel,
  category: ReadingCategory,
  topic: string,
  existingSlugs: Set<string>,
  slugTag: string
): Promise<ReadingPassage> {
  const maxAttempts = 3;
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await generateReadingPassageWithGemini({
        level,
        category,
        topicHint: topic,
        existingSlugs,
        slugPrefix: slugTag,
      });
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isRateLimit = msg.includes('429') || msg.toLowerCase().includes('quota');
      const backoffMs = isRateLimit ? 10000 * attempt : 3000 * attempt;
      console.warn(
        `  [Retry ${attempt}/${maxAttempts}] ${level} "${topic}": ${msg}. Sleeping ${backoffMs}ms...`
      );
      await sleep(backoffMs);
    }
  }
  throw lastError;
}

async function main(): Promise<void> {
  loadEnvLocal();
  const args = parseCliArgs(process.argv.slice(2));
  const targetLevels = args.levelFilter ? [args.levelFilter] : ALL_LEVELS;

  console.log('=== Graded Reading 240-Passage Seeder (A1–C2) ===');
  console.log(
    `Mode: ${args.dryRun ? 'DRY-RUN (no DB writes)' : 'LIVE DB UPSERT'} | ` +
      `Offline fallback only: ${args.offlineFallback} | Target per level: ${args.perLevel} (${args.perLevel * targetLevels.length} passages total across target levels)`
  );
  console.log(`Target levels: ${targetLevels.join(', ')}`);

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const canConnectDb = Boolean(supabaseUrl && serviceKey);

  let supabase: SupabaseClient<Database> | null = null;
  if (canConnectDb) {
    supabase = createClient<Database>(supabaseUrl!, serviceKey!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
  } else if (!args.dryRun) {
    throw new Error(
      'Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local'
    );
  } else {
    console.log('[Dry-run] Supabase env not found — running pure local validation.');
  }

  // 1. Load existing slugs, per-level counts & per-category counts for Resumable skipping
  const existingSlugs = new Set<string>();
  const existingCountByLevel = new Map<CEFRLevel, number>(
    ALL_LEVELS.map((l) => [l, 0])
  );
  const existingCategoryByLevel = new Map<
    CEFRLevel,
    Map<ReadingCategory, number>
  >(
    ALL_LEVELS.map((l) => [
      l,
      new Map(READING_CATEGORIES.map((c) => [c, 0])),
    ])
  );

  if (supabase) {
    const { data: rows, error } = await supabase
      .from('reading_passages')
      .select('slug, cefr_level, category');

    if (error) {
      if (args.dryRun) {
        console.warn(
          `[Dry-run Notice] Table public.reading_passages chưa tồn tại trên Supabase (${error.message}). Tiếp tục kiểm tra dry-run cục bộ...`
        );
      } else {
        throw new Error(
          `Failed querying reading_passages (did you run supabase/migrations/0004_graded_reading_system.sql?): ${error.message}`
        );
      }
    } else {
      for (const row of rows ?? []) {
        existingSlugs.add(row.slug);
        const lvl = row.cefr_level as CEFRLevel;
        const cat = row.category as ReadingCategory;
        existingCountByLevel.set(lvl, (existingCountByLevel.get(lvl) ?? 0) + 1);
        const catMap = existingCategoryByLevel.get(lvl);
        if (catMap && READING_CATEGORIES.includes(cat)) {
          catMap.set(cat, (catMap.get(cat) ?? 0) + 1);
        }
      }
      console.log(`Loaded ${existingSlugs.size} existing passages from Supabase.`);
    }
  }

  // 2. Seed Curated Baseline Passages (36 passages across A1-C2)
  const curatedTargets = CURATED_READING_PASSAGES.filter((p) =>
    targetLevels.includes(p.cefrLevel)
  );

  let insertedCurated = 0;
  let skippedCurated = 0;

  for (const passage of curatedTargets) {
    if (existingSlugs.has(passage.slug)) {
      skippedCurated++;
      continue;
    }

    // Validate curated grammar highlights match their paragraph text
    const paraMap = new Map(passage.paragraphs.map((pr) => [pr.id, pr.text]));
    const brokenHighlights = passage.grammarHighlights.filter((gh) => {
      const pText = paraMap.get(gh.paragraph_id);
      return !pText || !pText.includes(gh.phrase);
    });
    if (brokenHighlights.length > 0) {
      console.warn(
        `  [Warn] Passage ${passage.slug} has ${brokenHighlights.length} unmatched grammar phrase(s): ${brokenHighlights
          .map((b) => b.phrase)
          .join(' | ')}`
      );
    }

    if (args.dryRun) {
      console.log(
        `  [Dry-Run Curated] ${passage.cefrLevel} | ${passage.category} | ${passage.slug} (${passage.wordCount} words, ${passage.vocabularyNotes.length} notes, ${passage.grammarHighlights.length} grammar)`
      );
      insertedCurated++;
      existingSlugs.add(passage.slug);
      existingCountByLevel.set(
        passage.cefrLevel,
        (existingCountByLevel.get(passage.cefrLevel) ?? 0) + 1
      );
      const dryCatMap = existingCategoryByLevel.get(passage.cefrLevel);
      if (dryCatMap) {
        dryCatMap.set(
          passage.category,
          (dryCatMap.get(passage.category) ?? 0) + 1
        );
      }
      continue;
    }

    const { error } = await supabase!
      .from('reading_passages')
      .insert(toDbInsertRow(passage));

    if (error) {
      console.error(`  [Error] Insert failed for ${passage.slug}: ${error.message}`);
    } else {
      insertedCurated++;
      existingSlugs.add(passage.slug);
      existingCountByLevel.set(
        passage.cefrLevel,
        (existingCountByLevel.get(passage.cefrLevel) ?? 0) + 1
      );
      const liveCatMap = existingCategoryByLevel.get(passage.cefrLevel);
      if (liveCatMap) {
        liveCatMap.set(
          passage.category,
          (liveCatMap.get(passage.category) ?? 0) + 1
        );
      }
      console.log(`  [Inserted Curated] ${passage.cefrLevel} | ${passage.slug}`);
    }
  }

  console.log(
    `Curated baseline done: ${insertedCurated} inserted/validated, ${skippedCurated} skipped (already present).`
  );

  // 3. Expand remaining passages up to --per-level (default 40/level = 240 total)
  // Uses Gemini Structured JSON when valid GEMINI_API_KEY is present (falling back safely on 429),
  // or deterministic graded CEFR builder when --offline-fallback or no key is set.
  const useAiGeneration = !args.offlineFallback && hasValidGeminiApiKey();
  if (!useAiGeneration) {
    console.log(
      `[Offline Builder Mode] ${
        args.offlineFallback
          ? '--offline-fallback enabled.'
          : 'No valid GEMINI_API_KEY detected.'
      } Synthesizing remaining CEFR-compliant passages locally up to ${args.perLevel}/level...`
    );
  }

  let totalExpanded = 0;
  for (const level of targetLevels) {
    const currentCount = existingCountByLevel.get(level) ?? 0;
    const needed = Math.max(0, args.perLevel - currentCount);

    if (needed === 0) {
      console.log(`[Skip Level ${level}] Already has ${currentCount}/${args.perLevel} passages.`);
      continue;
    }

    const levelTopics = READING_AI_TOPIC_BANK_204[level] ?? [];
    const catCounts =
      existingCategoryByLevel.get(level) ??
      new Map<ReadingCategory, number>(READING_CATEGORIES.map((c) => [c, 0]));

    // Build resumable list of unused topic candidates scoped strictly to current CEFR level
    const levelPrefix = `${level.toLowerCase()}-`;
    const levelSlugList = Array.from(existingSlugs).filter((s) =>
      s.startsWith(levelPrefix)
    );
    const availableTopicSpecs = levelTopics
      .map((spec, idx) => ({ spec, tag: `t${idx + 1}` }))
      .filter(({ spec, tag }) => {
        const expectedTopicSlug = slugifyReadingTitle(`${level}-${spec.topic}`).slice(0, 28);
        return !levelSlugList.some(
          (s) => s.endsWith(`-${tag}`) || s.startsWith(expectedTopicSlug)
        );
      });

    console.log(
      `\n[Level ${level}] Has ${currentCount}/${args.perLevel}. Expanding ${needed} passage(s)...`
    );

    let levelDrySamples = 0;
    for (let i = 0; i < needed; i++) {
      // Pick the category with fewest passages so far to guarantee balanced 6-7 passages/category
      let chosenCategory = READING_CATEGORIES[i % READING_CATEGORIES.length]!;
      let minCategoryCount = Number.MAX_SAFE_INTEGER;
      for (const cat of READING_CATEGORIES) {
        const cnt = catCounts.get(cat) ?? 0;
        if (cnt < minCategoryCount) {
          minCategoryCount = cnt;
          chosenCategory = cat;
        }
      }

      const poolMatchIdx = availableTopicSpecs.findIndex(
        (item) => item.spec.category === chosenCategory
      );
      const pickedEntry =
        poolMatchIdx !== -1
          ? availableTopicSpecs.splice(poolMatchIdx, 1)[0]!
          : availableTopicSpecs.shift() ?? {
              spec: {
                category: chosenCategory,
                topic: `Inspiring ${level} ${chosenCategory.replace('_', ' ')} Passage #${currentCount + i + 1}`,
              } satisfies ReadingTopicPromptSpec,
              tag: `g${currentCount + i + 1}`,
            };

      let passage: ReadingPassage;
      if (useAiGeneration) {
        if (args.dryRun && levelDrySamples >= 1) {
          console.log(`  [Dry-Run AI] Stopping live Gemini preview after 1 sample for ${level}.`);
          break;
        }
        try {
          passage = await generateWithRetry(
            level,
            pickedEntry.spec.category,
            pickedEntry.spec.topic,
            existingSlugs,
            pickedEntry.tag
          );
        } catch (aiErr) {
          console.warn(
            `  [Fallback -> Offline] Gemini failed for ${level} "${pickedEntry.spec.topic}" (${aiErr instanceof Error ? aiErr.message : String(aiErr)}). Using deterministic builder.`
          );
          passage = buildOfflineGradedPassage({
            level,
            category: pickedEntry.spec.category,
            topic: pickedEntry.spec.topic,
            slugTag: pickedEntry.tag,
            existingSlugs,
          });
        }
      } else {
        passage = buildOfflineGradedPassage({
          level,
          category: pickedEntry.spec.category,
          topic: pickedEntry.spec.topic,
          slugTag: pickedEntry.tag,
          existingSlugs,
        });
      }

      catCounts.set(
        pickedEntry.spec.category,
        (catCounts.get(pickedEntry.spec.category) ?? 0) + 1
      );

      if (args.dryRun) {
        existingSlugs.add(passage.slug);
        totalExpanded++;
        levelDrySamples++;
        if (levelDrySamples <= 2 || i === needed - 1) {
          console.log(
            `  [Dry-Run Expanded ${i + 1}/${needed}] ${passage.cefrLevel} | ${passage.category} | ${passage.slug} (${passage.wordCount} words, ${passage.grammarHighlights.length} grammar)`
          );
        }
        continue;
      }

      const { error } = await supabase!
        .from('reading_passages')
        .insert(toDbInsertRow(passage));

      if (error) {
        console.error(
          `  [Error] Failed saving passage ${passage.slug}: ${error.message}`
        );
      } else {
        existingSlugs.add(passage.slug);
        totalExpanded++;
        console.log(
          `  [Inserted ${i + 1}/${needed}] ${passage.cefrLevel} | ${passage.category} | ${passage.slug} (${passage.wordCount} words)`
        );
      }

      // Gentle throttle between Gemini requests to prevent 429 rate limits
      if (useAiGeneration && i + 1 < needed) {
        await sleep(1800);
      }
    }
  }

  console.log(`\n=== Seeding Complete! Curated: ${insertedCurated}, Expanded: ${totalExpanded}, Grand Total Targeted: ${insertedCurated + totalExpanded} ===`);
}

main().catch((err) => {
  console.error('[Seed Reading Fatal Error]', err);
  process.exit(1);
});
