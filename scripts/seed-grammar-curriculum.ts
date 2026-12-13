import fs from 'node:fs';
import path from 'node:path';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import * as XLSX from 'xlsx';
import { z } from 'zod';
import { CEFRLevel } from '../src/core/entities/flashcard.entity';
import {
  GrammarExample,
  GrammarExercise,
} from '../src/core/entities/grammar.entity';
import {
  buildDeterministicGrammarContent,
  normalizeCefrLevel,
  normalizeGrammarCategory,
  RawGrammarExcelRow,
} from '../src/core/services/grammar-exercise-builder.service';
import { Database, Json } from '../src/infrastructure/supabase/database.types';

const ALL_LEVELS: CEFRLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

const SHEET_NAME = 'Lộ Trình Ngữ Pháp';

const GeminiGrammarPayloadSchema = z.object({
  examples: z
    .array(
      z.object({
        en: z.string().trim().min(5),
        vi: z.string().trim().min(5),
        highlight_phrase: z.string().trim().min(1),
      })
    )
    .min(2)
    .max(4),
  exercises: z
    .array(
      z.object({
        id: z.string().trim().min(1),
        type: z.enum(['fill_blank', 'error_correction', 'sentence_order']),
        prompt: z.string().trim().min(5),
        options: z.array(z.string().trim().min(1)).min(3).max(8),
        correct_answer: z.string().trim().min(1),
        explanation_vi: z.string().trim().min(8),
      })
    )
    .min(5)
    .max(8),
});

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

function hasValidGeminiApiKey(): boolean {
  const key = (process.env.GEMINI_API_KEY ?? '').trim();
  if (!key) return false;
  if (key.includes('your_') || key.includes('placeholder')) return false;
  return key.startsWith('AIza') && key.length >= 25;
}

interface CliArgs {
  dryRun: boolean;
  offlineFallback: boolean;
  forceUpdate: boolean;
  levelFilter: CEFRLevel | null;
}

function parseCliArgs(argv: string[]): CliArgs {
  let dryRun = false;
  let offlineFallback = false;
  let forceUpdate = false;
  let levelFilter: CEFRLevel | null = null;

  for (const arg of argv) {
    if (arg === '--dry-run') {
      dryRun = true;
    } else if (arg === '--offline-fallback') {
      offlineFallback = true;
    } else if (arg === '--force-update') {
      forceUpdate = true;
    } else if (arg.startsWith('--level=')) {
      const raw = arg.slice('--level='.length).trim().toUpperCase();
      if (ALL_LEVELS.includes(raw as CEFRLevel)) {
        levelFilter = raw as CEFRLevel;
      } else {
        throw new Error(`Invalid --level="${raw}". Allowed: ${ALL_LEVELS.join(', ')}`);
      }
    }
  }

  return { dryRun, offlineFallback, forceUpdate, levelFilter };
}

function findExcelWorkbookPath(): string {
  const candidates = [
    path.resolve(process.cwd(), 'english_grammar_a1_c2_curriculum.xlsx'),
    path.resolve(process.cwd(), 'data/english_grammar_a1_c2_curriculum.xlsx'),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error(
    `Không tìm thấy file english_grammar_a1_c2_curriculum.xlsx tại:\n- ${candidates.join('\n- ')}`
  );
}

function readCurriculumRowsFromExcel(filePath: string): RawGrammarExcelRow[] {
  const workbook = XLSX.readFile(filePath);
  const sheet = workbook.Sheets[SHEET_NAME];
  if (!sheet) {
    throw new Error(
      `Không tìm thấy Sheet "${SHEET_NAME}". Các sheet hiện có: ${workbook.SheetNames.join(', ')}`
    );
  }

  const rawRecords = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: '',
  });

  return rawRecords
    .map((r, idx): RawGrammarExcelRow | null => {
      const code = String(r['Mã chủ điểm'] ?? '').trim();
      const slug = String(r['Slug (URL Web)'] ?? '').trim();
      const titleEn = String(r['Chủ điểm (EN)'] ?? '').trim();
      if (!code || !slug || !titleEn) return null;

      return {
        code,
        cefrLevel: normalizeCefrLevel(String(r['Cấp độ CEFR'] ?? 'B1')),
        category: normalizeGrammarCategory(String(r['Nhóm kiến thức'] ?? '')),
        slug,
        titleEn,
        titleVi: String(r['Tên bài học (VI)'] ?? titleEn).trim(),
        formula: String(r['Công thức / Cấu trúc cốt lõi'] ?? '').trim(),
        explanationVi: String(
          r['Cách dùng & Lưu ý trọng tâm (VI)'] ?? ''
        ).trim(),
        exampleEn: String(r['Ví dụ (EN)'] ?? '').trim(),
        exampleVi: String(r['Dịch nghĩa (VI)'] ?? '').trim(),
        commonMistakes: String(
          r['Lỗi sai thường gặp cần tránh'] ?? ''
        ).trim(),
        position: idx + 1,
      };
    })
    .filter((item): item is RawGrammarExcelRow => item !== null);
}

function stripJsonFences(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed.startsWith('```')) return trimmed;
  return trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function generateExercisesWithGemini(
  row: RawGrammarExcelRow
): Promise<{ examples: GrammarExample[]; exercises: GrammarExercise[] }> {
  const apiKey = process.env.GEMINI_API_KEY!.trim();
  const modelName = process.env.GEMINI_MODEL ?? 'gemini-2.5-flash';
  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({
    model: modelName,
    generationConfig: {
      temperature: 0.45,
      responseMimeType: 'application/json',
    },
  });

  const prompt = `You are a senior English grammar curriculum designer for Vietnamese learners.

Topic Code: ${row.code} (${row.cefrLevel})
Category: ${row.category}
English Title: ${row.titleEn}
Vietnamese Title: ${row.titleVi}
Core Formula: ${row.formula}
Explanation (VI): ${row.explanationVi}
Seed Example (EN): ${row.exampleEn}
Seed Translation (VI): ${row.exampleVi}
Common Mistakes to Trap: ${row.commonMistakes}

Generate JSON containing:
1. "examples": 2 to 3 natural English-Vietnamese sentence pairs demonstrating this grammar point clearly. Every "highlight_phrase" MUST appear verbatim inside its "en" sentence.
2. "exercises": 6 interactive practice questions:
   - 2 "fill_blank" questions (prompt contains "_____", options = 4 strings, correct_answer is in options)
   - 2 "error_correction" questions testing the common mistake trap (options = 4 candidate sentences/corrections, correct_answer is in options)
   - 2 "sentence_order" questions (options = 4 to 6 exact word/clause chunks in SHUFFLED order, correct_answer = exact joined sentence with spaces)
Every "explanation_vi" must be clear Vietnamese explaining why the answer fits the formula and avoids common mistakes.

Return ONLY valid JSON:
{
  "examples": [{ "en": "...", "vi": "...", "highlight_phrase": "..." }],
  "exercises": [{ "id": "q1", "type": "fill_blank", "prompt": "...", "options": ["..."], "correct_answer": "...", "explanation_vi": "..." }]
}`;

  const result = await model.generateContent(prompt);
  const text = result.response.text();
  if (!text) throw new Error('Gemini returned empty text');
  const parsed = GeminiGrammarPayloadSchema.parse(JSON.parse(stripJsonFences(text)));

  // Normalize highlight_phrase verbatim match & ensure correct_answer exists in options
  const examples: GrammarExample[] = parsed.examples.map((ex) => {
    let hp = ex.highlight_phrase;
    if (!ex.en.includes(hp)) {
      const idx = ex.en.toLowerCase().indexOf(hp.toLowerCase());
      hp = idx !== -1 ? ex.en.slice(idx, idx + hp.length) : ex.en.split(/\s+/).slice(0, 2).join(' ');
    }
    return { en: ex.en, vi: ex.vi, highlight_phrase: hp };
  });

  const exercises: GrammarExercise[] = parsed.exercises
    .map((ex, i) => ({
      ...ex,
      id: ex.id || `q${i + 1}`,
      options:
        ex.type === 'sentence_order'
          ? ex.options
          : ex.options.includes(ex.correct_answer)
          ? ex.options
          : [ex.correct_answer, ...ex.options.slice(0, 3)],
    }))
    .slice(0, 8);

  return { examples, exercises };
}

async function main(): Promise<void> {
  loadEnvLocal();
  const args = parseCliArgs(process.argv.slice(2));
  const workbookPath = findExcelWorkbookPath();
  const allRows = readCurriculumRowsFromExcel(workbookPath);
  const targetRows = args.levelFilter
    ? allRows.filter((r) => r.cefrLevel === args.levelFilter)
    : allRows;

  console.log('=== Grammar Mastery Studio Seeder (Excel -> Supabase) ===');
  console.log(`Workbook: ${workbookPath}`);
  console.log(
    `Sheet: "${SHEET_NAME}" | Rows read: ${allRows.length} | Filtered: ${targetRows.length}`
  );
  console.log(
    `Mode: ${args.dryRun ? 'DRY-RUN' : 'LIVE UPSERT'} | Offline fallback: ${args.offlineFallback} | Force update: ${args.forceUpdate}`
  );

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  let supabase: SupabaseClient<Database> | null = null;

  if (supabaseUrl && serviceKey) {
    supabase = createClient<Database>(supabaseUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
  } else if (!args.dryRun) {
    throw new Error(
      'Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local'
    );
  }

  const existingSlugs = new Set<string>();
  if (supabase) {
    const { data: rows, error } = await supabase
      .from('grammar_topics')
      .select('slug');
    if (error) {
      if (args.dryRun) {
        console.warn(
          `[Dry-run Notice] Bảng public.grammar_topics chưa tồn tại trên Supabase (${error.message}). Tiếp tục dry-run cục bộ...`
        );
      } else {
        throw new Error(
          `Failed querying grammar_topics (did you run supabase/migrations/0005_grammar_mastery_system.sql?): ${error.message}`
        );
      }
    } else {
      for (const r of rows ?? []) {
        existingSlugs.add(r.slug);
      }
      console.log(`Loaded ${existingSlugs.size} existing grammar topics from DB.`);
    }
  }

  const useGemini = !args.offlineFallback && hasValidGeminiApiKey();
  if (!useGemini) {
    console.log(
      '[Rule Engine] Using built-in deterministic exercise generator (formula + common mistakes + clause order).'
    );
  }

  let processed = 0;
  let skipped = 0;
  let aiEnriched = 0;

  for (const row of targetRows) {
    if (!args.forceUpdate && existingSlugs.has(row.slug)) {
      skipped++;
      continue;
    }

    const baseContent = buildDeterministicGrammarContent(row);
    let finalExamples = baseContent.examples;
    let finalExercises = baseContent.exercises;

    if (useGemini && (!args.dryRun || processed < 2)) {
      try {
        const ai = await generateExercisesWithGemini(row);
        finalExamples = ai.examples;
        finalExercises = ai.exercises;
        aiEnriched++;
        await sleep(1200);
      } catch (err) {
        console.warn(
          `  [AI Fallback -> Deterministic] ${row.code}: ${err instanceof Error ? err.message : String(err)}`
        );
      }
    }

    const payload: Database['public']['Tables']['grammar_topics']['Insert'] = {
      code: row.code,
      cefr_level: row.cefrLevel,
      category: row.category,
      slug: row.slug,
      title_en: row.titleEn,
      title_vi: row.titleVi,
      formula: row.formula,
      explanation_vi: row.explanationVi,
      examples: finalExamples as unknown as Json,
      common_mistakes: row.commonMistakes,
      exercises: finalExercises as unknown as Json,
      related_vocab_slugs: baseContent.relatedVocabSlugs,
      position: row.position,
      is_public: true,
    };

    if (args.dryRun) {
      if (processed < 5 || processed === targetRows.length - 1) {
        console.log(
          `  [Dry-Run] ${row.code} (${row.cefrLevel}) | ${row.slug} | ${finalExamples.length} ex | ${finalExercises.length} drills`
        );
      }
      processed++;
      continue;
    }

    const { error } = await supabase!
      .from('grammar_topics')
      .upsert(payload, { onConflict: 'slug' });

    if (error) {
      console.error(`  [Error] ${row.code} (${row.slug}): ${error.message}`);
    } else {
      processed++;
      console.log(
        `  [Upserted ${processed}] ${row.code} (${row.cefrLevel}) | ${row.slug} (${finalExercises.length} exercises)`
      );
    }
  }

  console.log(
    `\n=== Grammar Seeding Done! Upserted/Validated: ${processed}, Skipped: ${skipped}, AI Enriched: ${aiEnriched} ===`
  );
}

main().catch((err) => {
  console.error('[Seed Grammar Fatal Error]', err);
  process.exit(1);
});
