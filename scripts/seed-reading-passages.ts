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
} from '../src/infrastructure/ai/ai-reading.service';
import { Database, Json } from '../src/infrastructure/supabase/database.types';
import { CURATED_READING_PASSAGES } from '../src/shared/data/graded-reading-passages';

const ALL_LEVELS: CEFRLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

const AI_TOPIC_BANK: Record<CEFRLevel, Array<{ category: ReadingCategory; topic: string }>> = {
  A1: [
    { category: 'short_story', topic: 'A Friendly Stray Cat in Our Neighborhood' },
    { category: 'culture_travel', topic: 'Buying Fresh Fruit at a Night Market' },
    { category: 'science_tech', topic: 'How Rainbows Form After Summer Rain' },
    { category: 'psychology_mindset', topic: 'Why Drinking Water Every Morning Helps' },
    { category: 'business_economics', topic: 'My First Job at a Small Bakery' },
    { category: 'exam_prep', topic: 'A Library Welcome Sign and Study Rules' },
    { category: 'short_story', topic: 'Sunday Cycling Along the River Park' },
    { category: 'culture_travel', topic: 'Packing a Backpack for a Day Trip' },
    { category: 'science_tech', topic: 'Why Stars Shine Brighter Outside the City' },
    { category: 'psychology_mindset', topic: 'Making a Simple To-Do List Before Bed' },
    { category: 'business_economics', topic: 'Saving Coins in a Jar for a New Bike' },
    { category: 'exam_prep', topic: 'A Bus Schedule Note for Weekend Visitors' },
    { category: 'short_story', topic: 'Cooking Vegetable Soup With Grandmother' },
    { category: 'culture_travel', topic: 'Greeting Neighbors Around the World' },
  ],
  A2: [
    { category: 'short_story', topic: 'Finding a Lost Wallet on the Evening Train' },
    { category: 'culture_travel', topic: 'Riding a Ferry Across a Coastal Harbor' },
    { category: 'science_tech', topic: 'How Solar Streetlights Keep Neighborhoods Safe' },
    { category: 'psychology_mindset', topic: 'Learning Guitar Twenty Minutes Every Evening' },
    { category: 'business_economics', topic: 'Opening a Weekend Lemonade and Snack Stand' },
    { category: 'exam_prep', topic: 'Understanding Hotel Check-In Announcements' },
    { category: 'short_story', topic: 'Volunteering to Plant Trees at a Local School' },
    { category: 'culture_travel', topic: 'Lantern Festivals in Autumn Across East Asia' },
    { category: 'science_tech', topic: 'Why Honeybees Navigate Using Sunlight' },
    { category: 'psychology_mindset', topic: 'Taking a Screen-Free Walk After Dinner' },
    { category: 'business_economics', topic: 'Why Small Coffee Shops Offer Loyalty Cards' },
    { category: 'exam_prep', topic: 'Comparing Two Weekend Cooking Workshop Flyers' },
    { category: 'short_story', topic: 'Borrowing an Old Camera From an Uncle' },
    { category: 'culture_travel', topic: 'Street Food Etiquette for Curious Travelers' },
  ],
  B1: [
    { category: 'short_story', topic: 'Rebuilding a Community Bookshop After a Flood' },
    { category: 'culture_travel', topic: 'Slow Train Journeys Through Mountain Villages' },
    { category: 'science_tech', topic: 'Converting Plastic Waste Into Durable Park Benches' },
    { category: 'psychology_mindset', topic: 'Overcoming Fear of Speaking Up in Class' },
    { category: 'business_economics', topic: 'How Zero-Waste Refill Stores Attract Young Shoppers' },
    { category: 'exam_prep', topic: 'Balanced Schedule Tips for University Freshmen' },
    { category: 'short_story', topic: 'Preparing a Surprise Cultural Night at Campus' },
    { category: 'culture_travel', topic: 'Why Traditional Boat Markets Thrive at Dawn' },
    { category: 'science_tech', topic: 'Smart Irrigation Sensors for Small Family Farms' },
    { category: 'psychology_mindset', topic: 'The Quiet Benefits of Keeping a Handwritten Journal' },
    { category: 'business_economics', topic: 'How Fair-Trade Packaging Builds Customer Trust' },
    { category: 'exam_prep', topic: 'Evaluating Part-Time Internships vs Campus Clubs' },
    { category: 'short_story', topic: 'Teaching Elderly Neighbors How to Video Call' },
    { category: 'culture_travel', topic: 'Preserving Historic Wooden Shophouses in Old Towns' },
  ],
  B2: [
    { category: 'short_story', topic: 'An Urban Architect Redesigning Forgotten Alleys' },
    { category: 'culture_travel', topic: 'Dark-Sky Tourism in Remote Desert Reserves' },
    { category: 'science_tech', topic: 'Bio-Inspired Cooling Facades in Tropical High-Rises' },
    { category: 'psychology_mindset', topic: 'Why Boredom Sparks Unexpected Creative Breakthroughs' },
    { category: 'business_economics', topic: 'The Shift From Ownership to Access in Consumer Goods' },
    { category: 'exam_prep', topic: 'Urban Wildlife Corridors and Biodiversity Recovery' },
    { category: 'short_story', topic: 'Two Generations Debating the Sale of a Family Orchard' },
    { category: 'culture_travel', topic: 'Reviving Endangered Regional Folk Instruments' },
    { category: 'science_tech', topic: 'Acoustic Monitoring of Coral Reef Restoration' },
    { category: 'psychology_mindset', topic: 'Distinguishing Productive Perfectionism From Paralysis' },
    { category: 'business_economics', topic: 'Reshoring Supply Chains vs Regional Specialization' },
    { category: 'exam_prep', topic: 'Evaluating Micro-Credentials in Modern Higher Education' },
    { category: 'short_story', topic: 'A Translator Working on an Unfinished Memoir' },
    { category: 'culture_travel', topic: 'Public Bathhouses as Civic Third Places' },
  ],
  C1: [
    { category: 'short_story', topic: 'Restoring an Abandoned Observatory Before Its Demolition' },
    { category: 'culture_travel', topic: 'Geotourism Ethics Around Fragile Glacial Valleys' },
    { category: 'science_tech', topic: 'Neuromorphic Chips and Ultra-Low-Power Edge Inference' },
    { category: 'psychology_mindset', topic: 'Cognitive Offloading in an Era of Instant Search' },
    { category: 'business_economics', topic: 'Sovereign Green Bonds and Long-Horizon Infrastructure' },
    { category: 'exam_prep', topic: 'Linguistic Relativity and Spatial Framing Across Languages' },
    { category: 'short_story', topic: 'A Cartographer Mapping Disappearing Tidal Islands' },
    { category: 'culture_travel', topic: 'Museum Repatriation Dialogues and Shared Stewardship' },
    { category: 'science_tech', topic: 'Direct Air Capture Economics and Geological Storage' },
    { category: 'psychology_mindset', topic: 'Attentional Fragmentation and Deep Deliberate Practice' },
    { category: 'business_economics', topic: 'Algorithmic Pricing Transparency in Digital Marketplaces' },
    { category: 'exam_prep', topic: 'Historiography of Maritime Trade in the Indian Ocean' },
    { category: 'short_story', topic: 'Letters Found Inside a Restored Conservatory Piano' },
    { category: 'culture_travel', topic: 'Architectural Acoustics in Ancient Open-Air Amphitheaters' },
  ],
  C2: [
    { category: 'short_story', topic: 'An Archivist Confronting Silences in Colonial Port Ledgers' },
    { category: 'culture_travel', topic: 'Vernacular Stone Masonry as Living Ecological Memory' },
    { category: 'science_tech', topic: 'Epistemic Limits of Mechanistic Interpretability in AI' },
    { category: 'psychology_mindset', topic: 'Moral Remainder and Tragic Trade-Offs in Deliberation' },
    { category: 'business_economics', topic: 'Systemic Fragility Under Just-In-Time Liquidity Regimes' },
    { category: 'exam_prep', topic: 'Phenomenology of Aesthetic Experience vs Empiricist Reduction' },
    { category: 'short_story', topic: 'Two Watchmakers Arguing Over Temporal Precision and Craft' },
    { category: 'culture_travel', topic: 'Translation Untranslatability and Polyphonic Cultural Texts' },
    { category: 'science_tech', topic: 'Paleoclimate Proxies and Non-Linear Tipping Cascades' },
    { category: 'psychology_mindset', topic: 'Narrative Identity Reconstruction After Vocational Disruption' },
    { category: 'business_economics', topic: 'Antitrust Governance in Vertically Integrated Data Monopolies' },
    { category: 'exam_prep', topic: 'Jurisprudential Tension Between Formalism and Pragmatism' },
    { category: 'short_story', topic: 'A Botanist Cataloging Seed Banks in an Alpine Vault' },
    { category: 'culture_travel', topic: 'The Politics of Monument Preservation in Post-Industrial Ports' },
  ],
};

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
  let perLevel = 15;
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
      if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 50) {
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
    grammar_highlights: passage.grammarHighlights as unknown as Json,
    comprehension_questions: passage.comprehensionQuestions as unknown as Json,
    is_public: passage.isPublic,
  };
}

async function generateWithRetry(
  level: CEFRLevel,
  category: ReadingCategory,
  topic: string,
  existingSlugs: Set<string>,
  idx: number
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
        slugPrefix: `g${idx}`,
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

  console.log('=== Graded Reading Seeder (A1–C2) ===');
  console.log(
    `Mode: ${args.dryRun ? 'DRY-RUN (no DB writes)' : 'LIVE DB UPSERT'} | ` +
      `Offline fallback only: ${args.offlineFallback} | Target per level: ${args.perLevel}`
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

  // 1. Load existing slugs & per-level counts for Resumable skipping
  const existingSlugs = new Set<string>();
  const existingCountByLevel = new Map<CEFRLevel, number>(
    ALL_LEVELS.map((l) => [l, 0])
  );

  if (supabase) {
    const { data: rows, error } = await supabase
      .from('reading_passages')
      .select('slug, cefr_level');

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
        existingCountByLevel.set(lvl, (existingCountByLevel.get(lvl) ?? 0) + 1);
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
      console.log(`  [Inserted Curated] ${passage.cefrLevel} | ${passage.slug}`);
    }
  }

  console.log(
    `Curated baseline done: ${insertedCurated} inserted/validated, ${skippedCurated} skipped (already present).`
  );

  // 3. Generate Additional Passages with Gemini up to --per-level if enabled
  const geminiReady = hasValidGeminiApiKey();
  if (args.offlineFallback || !geminiReady) {
    if (!args.offlineFallback && !geminiReady) {
      console.log(
        '[Notice] No valid GEMINI_API_KEY (AIza...) detected. Skipping AI expansion beyond the 36 curated passages.'
      );
    } else {
      console.log('[Offline Fallback] Skipping AI generation per --offline-fallback.');
    }
    return;
  }

  let totalGenerated = 0;
  for (const level of targetLevels) {
    const currentCount = existingCountByLevel.get(level) ?? 0;
    const needed = Math.max(0, args.perLevel - currentCount);

    if (needed === 0) {
      console.log(`[Skip Level ${level}] Already has ${currentCount}/${args.perLevel} passages.`);
      continue;
    }

    const levelTopics = AI_TOPIC_BANK[level] ?? [];
    console.log(
      `\n[Level ${level}] Has ${currentCount}/${args.perLevel}. Generating ${needed} new passage(s)...`
    );

    for (let i = 0; i < needed; i++) {
      if (args.dryRun && i >= 1) {
        console.log(`  [Dry-Run] Stopping after 1 sample preview for ${level}.`);
        break;
      }

      const topicSpec = levelTopics[i % levelTopics.length] ?? {
        category: READING_CATEGORIES[i % READING_CATEGORIES.length]!,
        topic: `Inspiring ${level} Reading Topic #${currentCount + i + 1}`,
      };

      const generated = await generateWithRetry(
        level,
        topicSpec.category,
        topicSpec.topic,
        existingSlugs,
        currentCount + i + 1
      );

      if (args.dryRun) {
        console.log(
          `  [Dry-Run AI] ${generated.cefrLevel} | ${generated.slug} | ${generated.wordCount} words | ${generated.grammarHighlights.length} grammar`
        );
        totalGenerated++;
        continue;
      }

      const { error } = await supabase!
        .from('reading_passages')
        .insert(toDbInsertRow(generated));

      if (error) {
        console.error(
          `  [Error] Failed saving AI passage ${generated.slug}: ${error.message}`
        );
      } else {
        existingSlugs.add(generated.slug);
        totalGenerated++;
        console.log(
          `  [AI Inserted ${i + 1}/${needed}] ${generated.cefrLevel} | ${generated.slug} (${generated.wordCount} words)`
        );
      }

      // Gentle throttle between Gemini requests to prevent 429 rate limits
      if (i + 1 < needed) {
        await sleep(1800);
      }
    }
  }

  console.log(`\n=== Seeding Complete! Curated: ${insertedCurated}, AI Generated: ${totalGenerated} ===`);
}

main().catch((err) => {
  console.error('[Seed Reading Fatal Error]', err);
  process.exit(1);
});
