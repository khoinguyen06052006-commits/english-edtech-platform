import fs from 'node:fs';
import path from 'node:path';
import { GoogleGenerativeAI, SchemaType } from '@google/generative-ai';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';
import {
  PART_OF_SPEECH_VALUES,
  PartOfSpeech,
} from '../src/core/entities/flashcard.entity';
import {
  cleanSynonymsForCard,
  inferPartOfSpeechFromCard,
  normalizePartOfSpeechTag,
} from '../src/core/services/vocab-sanitization.service';
import { Database } from '../src/infrastructure/supabase/database.types';
import {
  ALL_MINDMAP_LEAF_TOPICS,
  ALL_MINDMAP_SUB_BRANCHES,
  MindmapLeafTopic,
  VOCABULARY_MINDMAP_BRANCHES,
} from '../src/shared/constants/vocabulary-tree-taxonomy';
import {
  MINDMAP_TOPIC_SEEDS,
  SeedTopicWordEntry,
} from '../src/shared/constants/vocabulary-tree-seeds';

interface ParsedManhminnoEntry {
  ipa: string | null;
  viMean: string | null;
  exampleEn: string | null;
  exampleVi: string | null;
}

interface DictionaryApiMeaning {
  partOfSpeech?: string;
  synonyms?: string[];
  definitions?: Array<{
    definition?: string;
    example?: string;
    synonyms?: string[];
  }>;
}

interface DictionaryApiResponseItem {
  phonetic?: string;
  phonetics?: Array<{ text?: string; audio?: string }>;
  meanings?: DictionaryApiMeaning[];
}

interface PreparedCardPayload {
  front_text: string;
  back_text: string;
  part_of_speech: PartOfSpeech;
  ipa: string | null;
  example_sentence: string;
  example_translation: string;
  synonyms: string[];
  usage_note: string;
  audio_url: string | null;
}

const GeminiCardSchema = z.object({
  front_text: z.string().trim().min(1),
  back_text: z.string().trim().min(1),
  part_of_speech: z.enum(PART_OF_SPEECH_VALUES),
  ipa: z.string().trim().min(1),
  example_sentence: z.string().trim().min(5),
  example_translation: z.string().trim().min(5),
  synonyms: z.array(z.string().trim().min(1)).default([]),
  usage_note: z.string().trim().min(3),
});

const GeminiResponseSchema = z.object({
  cards: z.array(GeminiCardSchema).min(1),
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

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function formatIpa(raw: string | undefined | null): string | null {
  if (!raw) return null;
  const first = raw.trim().split(',')[0]?.trim().replace(/'/g, 'ˈ');
  if (!first) return null;
  const unwrapped = first.replace(/^\/+|\/+$/g, '').trim();
  return unwrapped ? `/${unwrapped}/` : null;
}

function loadCachedManhminnoDict(): Map<string, ParsedManhminnoEntry> {
  const dictPath = path.resolve(
    process.cwd(),
    'scripts/.cache/english-vietnamese.txt'
  );
  const dict = new Map<string, ParsedManhminnoEntry>();
  if (!fs.existsSync(dictPath)) return dict;

  const rawText = fs.readFileSync(dictPath, 'utf-8');
  let currentKey: string | null = null;
  let currentEntry: ParsedManhminnoEntry | null = null;

  const commit = () => {
    if (!currentKey || !currentEntry) return;
    if (!dict.has(currentKey)) {
      dict.set(currentKey, currentEntry);
      return;
    }
    const existing = dict.get(currentKey)!;
    if (!existing.ipa && currentEntry.ipa) existing.ipa = currentEntry.ipa;
    if (!existing.viMean && currentEntry.viMean) {
      existing.viMean = currentEntry.viMean;
    }
    if (!existing.exampleEn && currentEntry.exampleEn) {
      existing.exampleEn = currentEntry.exampleEn;
      existing.exampleVi = currentEntry.exampleVi;
    }
  };

  for (const rawLine of rawText.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;

    if (line.startsWith('@')) {
      commit();
      const afterAt = line.slice(1).trim();
      const slashIdx = afterAt.indexOf('/');
      const head = (slashIdx >= 0 ? afterAt.slice(0, slashIdx) : afterAt)
        .trim()
        .toLowerCase();
      const ipaRaw = slashIdx >= 0 ? afterAt.slice(slashIdx).trim() : null;
      if (head.length >= 2 && head.length <= 45) {
        currentKey = head;
        currentEntry = {
          ipa: formatIpa(ipaRaw),
          viMean: null,
          exampleEn: null,
          exampleVi: null,
        };
      } else {
        currentKey = null;
        currentEntry = null;
      }
      continue;
    }

    if (!currentEntry) continue;

    if (line.startsWith('-') && !currentEntry.viMean) {
      const cleaned = line
        .replace(/^-\s*/, '')
        .replace(/\([^)]*\)/g, '')
        .split(';')[0]
        ?.trim();
      if (cleaned && cleaned.length >= 2 && cleaned.length <= 85) {
        currentEntry.viMean = cleaned;
      }
      continue;
    }

    if (line.startsWith('=') && !currentEntry.exampleEn) {
      const plusIdx = line.indexOf('+');
      if (plusIdx > 1) {
        const en = line.slice(1, plusIdx).trim();
        const vi = line.slice(plusIdx + 1).trim();
        if (en.length >= 8 && vi.length >= 6) {
          currentEntry.exampleEn = en.endsWith('.') ? en : `${en}.`;
          currentEntry.exampleVi = vi.endsWith('.') ? vi : `${vi}.`;
        }
      }
    }
  }
  commit();
  return dict;
}

function loadCachedDnizforDict(): Map<string, string> {
  const filePath = path.resolve(
    process.cwd(),
    'scripts/.cache/dnizfor-data.json'
  );
  const map = new Map<string, string>();
  if (!fs.existsSync(filePath)) return map;

  try {
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf-8')) as Array<{
      word?: string;
      meaning?: string;
      vi?: string;
    }>;
    if (Array.isArray(parsed)) {
      for (const item of parsed) {
        const k = item.word?.trim().toLowerCase();
        const v = (item.vi ?? item.meaning ?? '').trim();
        if (k && v && !map.has(k)) {
          map.set(k, v);
        }
      }
    }
  } catch {
    // Non-fatal fallback
  }
  return map;
}

async function fetchFreeDictionaryApi(
  word: string
): Promise<DictionaryApiResponseItem[] | null> {
  const clean = word.trim().toLowerCase();
  if (!clean || clean.includes(' ') || !/^[a-z\-']+$/i.test(clean)) {
    return null;
  }

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      const res = await fetch(
        `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(clean)}`,
        { signal: controller.signal }
      );
      clearTimeout(timer);

      if (res.status === 404) return null;
      if (res.status === 429) {
        await sleep(800 * (attempt + 1));
        continue;
      }
      if (!res.ok) return null;
      const json = (await res.json()) as unknown;
      return Array.isArray(json) ? (json as DictionaryApiResponseItem[]) : null;
    } catch {
      await sleep(300);
    }
  }
  return null;
}

function synthesizeIpaFallback(word: string): string {
  const parts = word
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((tok) => {
      let s = tok.replace(/[^a-z']/g, '');
      s = s
        .replace(/tion$/g, 'ʃən')
        .replace(/sion$/g, 'ʒən')
        .replace(/ment$/g, 'mənt')
        .replace(/ness$/g, 'nəs')
        .replace(/able$|ible$/g, 'ə.bəl')
        .replace(/ing$/g, 'ɪŋ')
        .replace(/ly$/g, 'li')
        .replace(/er$|or$/g, 'ɚ')
        .replace(/sh/g, 'ʃ')
        .replace(/ch/g, 'tʃ')
        .replace(/th/g, 'θ')
        .replace(/ng/g, 'ŋ')
        .replace(/ee|ea/g, 'iː')
        .replace(/oo/g, 'uː')
        .replace(/ai|ay/g, 'eɪ')
        .replace(/ou|ow/g, 'aʊ')
        .replace(/ar/g, 'ɑːr')
        .replace(/ir|ur/g, 'ɝː')
        .replace(/a(?![ɪʊː])/g, 'æ')
        .replace(/e(?![ɪː])/g, 'ɛ')
        .replace(/i(?![ː])/g, 'ɪ')
        .replace(/o(?![ʊɪː])/g, 'ɑː')
        .replace(/u(?![ː])/g, 'ʌ');
      return s.length >= 4 && !s.includes('ˈ') ? `ˈ${s}` : s;
    });
  return `/${parts.join(' ')}/`;
}

function buildFallbackSentence(
  word: string,
  pos: PartOfSpeech,
  meaningVi: string
): { en: string; vi: string } {
  const cleanVi = meaningVi.replace(/\([^)]*\)/g, '').split(/[;,]/)[0]?.trim() || meaningVi;
  if (pos === 'preposition') {
    return {
      en: `You will hear "${word}" used naturally in everyday conversations.`,
      vi: `Bạn sẽ bắt gặp cách dùng "${cleanVi}" rất tự nhiên trong giao tiếp hằng ngày.`,
    };
  }
  if (pos === 'adverb') {
    return {
      en: `The speaker expressed the point ${word} during the discussion.`,
      vi: `Người nói đã diễn đạt ý tưởng ${cleanVi} trong buổi thảo luận.`,
    };
  }
  if (pos === 'conjunction') {
    return {
      en: `Practice connecting two clauses naturally using "${word}".`,
      vi: `Luyện tập nối hai mệnh đề tự nhiên với liên từ mang nghĩa "${cleanVi}".`,
    };
  }
  if (pos === 'verb' || pos === 'phrasal_verb') {
    return {
      en: `We plan to ${word} carefully before making our next move.`,
      vi: `Chúng tôi dự định sẽ ${cleanVi} cẩn thận trước khi thực hiện bước tiếp theo.`,
    };
  }
  if (pos === 'adjective') {
    return {
      en: `Everyone noticed how ${word} the situation felt that day.`,
      vi: `Mọi người đều nhận thấy tình huống hôm đó thật ${cleanVi}.`,
    };
  }
  if (pos === 'idiom' || pos === 'collocation' || pos === 'phrase') {
    return {
      en: `In real conversations, native speakers often say "${word}" to make their point clearly.`,
      vi: `Trong giao tiếp thực tế, người bản xứ thường diễn đạt ý "${cleanVi}" để làm rõ quan điểm.`,
    };
  }
  return {
    en: `They spent ten minutes discussing the ${word} before finalizing the plan.`,
    vi: `Họ đã dành mười phút trao đổi về ${cleanVi} trước khi chốt kế hoạch.`,
  };
}

async function generateCardsWithGemini(params: {
  genAI: GoogleGenerativeAI;
  topic: MindmapLeafTopic;
  neededCount: number;
  existingWords: Set<string>;
}): Promise<PreparedCardPayload[]> {
  const modelName = process.env.GEMINI_MODEL ?? 'gemini-2.5-flash';
  const model = params.genAI.getGenerativeModel({
    model: modelName,
    generationConfig: {
      temperature: 0.3,
      responseMimeType: 'application/json',
      responseSchema: {
        type: SchemaType.OBJECT,
        properties: {
          cards: {
            type: SchemaType.ARRAY,
            items: {
              type: SchemaType.OBJECT,
              properties: {
                front_text: { type: SchemaType.STRING },
                back_text: { type: SchemaType.STRING },
                part_of_speech: {
                  type: SchemaType.STRING,
                  format: 'enum',
                  enum: Array.from(PART_OF_SPEECH_VALUES),
                },
                ipa: { type: SchemaType.STRING },
                example_sentence: { type: SchemaType.STRING },
                example_translation: { type: SchemaType.STRING },
                synonyms: {
                  type: SchemaType.ARRAY,
                  items: { type: SchemaType.STRING },
                },
                usage_note: { type: SchemaType.STRING },
              },
              required: [
                'front_text',
                'back_text',
                'part_of_speech',
                'ipa',
                'example_sentence',
                'example_translation',
                'synonyms',
                'usage_note',
              ],
            },
          },
        },
        required: ['cards'],
      },
    },
  });

  const excludeList = Array.from(params.existingWords).slice(-120).join(', ');
  const prompt = [
    `Bạn là chuyên gia ngôn ngữ học tiếng Anh (CEFR ${params.topic.cefrLevel}).`,
    `Hãy tạo đúng ${params.neededCount} thẻ từ vựng tiếng Anh chất lượng cao, đa dạng và KHÔNG trùng lặp cho chủ đề "${params.topic.title}" (nhánh ${params.topic.branchId}).`,
    excludeList ? `TUYỆT ĐỐI KHÔNG lặp lại bất kỳ từ nào đã có sau: ${excludeList}.` : '',
    'YÊU CẦU NGHIÊM NGẶT:',
    '1. part_of_speech PHẢI khớp 100% với back_text (nghĩa tiếng Việt) và câu ví dụ, chỉ dùng 1 trong 13 nhãn: noun, verb, adjective, adverb, preposition, conjunction, pronoun, interjection, determiner, phrase, phrasal_verb, collocation, idiom.',
    '2. ipa theo chuẩn Anh-Mỹ dạng /.../.',
    '3. synonyms chỉ chứa từ/cụm đồng nghĩa ngắn gọn CÙNG loại từ, KHÔNG chứa front_text, KHÔNG chứa ký tự lạ.',
    '4. example_sentence tự nhiên chứa front_text kèm example_translation tiếng Việt mượt mà và usage_note ngắn gọn.',
    '5. Không nhồi từ vô nghĩa hay bịa từ lạ nếu chủ đề đã hết từ cốt lõi.',
  ]
    .filter(Boolean)
    .join('\n');

  const result = await model.generateContent(prompt);
  const parsed = GeminiResponseSchema.parse(JSON.parse(result.response.text()));

  const seen = new Set<string>(params.existingWords);
  const out: PreparedCardPayload[] = [];

  for (const raw of parsed.cards) {
    const key = raw.front_text.trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);

    const validatedPos = inferPartOfSpeechFromCard({
      frontText: raw.front_text,
      backText: raw.back_text,
      partOfSpeech: raw.part_of_speech,
      exampleSentence: raw.example_sentence,
    });

    const cleanedSyns = cleanSynonymsForCard({
      frontText: raw.front_text,
      partOfSpeech: validatedPos,
      synonyms: raw.synonyms,
    });

    out.push({
      front_text: raw.front_text.trim(),
      back_text: raw.back_text.trim(),
      part_of_speech: validatedPos,
      ipa: formatIpa(raw.ipa) ?? synthesizeIpaFallback(raw.front_text),
      example_sentence: raw.example_sentence.trim(),
      example_translation: raw.example_translation.trim(),
      synonyms: cleanedSyns,
      usage_note: raw.usage_note.trim(),
      audio_url: null,
    });

    if (out.length >= params.neededCount) break;
  }

  return out;
}

async function generateCardsWithGeminiBatched(params: {
  genAI: GoogleGenerativeAI;
  topic: MindmapLeafTopic;
  neededCount: number;
  existingWords: Set<string>;
}): Promise<PreparedCardPayload[]> {
  const BATCH_SIZE = 28;
  const cumulativeSeen = new Set<string>(params.existingWords);
  const collected: PreparedCardPayload[] = [];
  let emptyPasses = 0;

  while (collected.length < params.neededCount && emptyPasses < 2) {
    const remaining = params.neededCount - collected.length;
    const batchTarget = Math.min(BATCH_SIZE, remaining);

    if (params.neededCount >= 35) {
      console.log(
        `   🤖 Sinh lô AI (${collected.length}/${params.neededCount}, lượt +${batchTarget} từ) cho "${params.topic.title}"...`
      );
    }

    const batch = await generateCardsWithGemini({
      genAI: params.genAI,
      topic: params.topic,
      neededCount: batchTarget,
      existingWords: cumulativeSeen,
    });

    if (batch.length === 0) {
      emptyPasses++;
      continue;
    }

    emptyPasses = 0;
    for (const item of batch) {
      cumulativeSeen.add(item.front_text.trim().toLowerCase());
      collected.push(item);
      if (collected.length >= params.neededCount) break;
    }

    if (collected.length < params.neededCount) {
      await sleep(300);
    }
  }

  return collected;
}

async function generateCardsOfflineDualSource(params: {
  topic: MindmapLeafTopic;
  neededCount: number;
  existingWords: Set<string>;
  manhminno: Map<string, ParsedManhminnoEntry>;
  dnizfor: Map<string, string>;
  skipExternalApi?: boolean;
}): Promise<PreparedCardPayload[]> {
  const seeds: SeedTopicWordEntry[] = MINDMAP_TOPIC_SEEDS[params.topic.slug] ?? [];
  const seen = new Set<string>(params.existingWords);
  const out: PreparedCardPayload[] = [];

  for (const seed of seeds) {
    if (out.length >= params.neededCount) break;
    const key = seed.word.trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);

    const localEntry = params.manhminno.get(key);
    const dnizMeaning = params.dnizfor.get(key);

    const shouldCallDictApi =
      !params.skipExternalApi &&
      !key.includes(' ') &&
      (!localEntry?.ipa || !seed.synonyms || !seed.exampleEn);

    let dictIpa: string | null = null;
    let dictAudioUrl: string | null = null;
    let dictExampleEn: string | null = null;
    let dictSyns: string[] = [];

    if (shouldCallDictApi) {
      const apiEntries = await fetchFreeDictionaryApi(key);
      if (apiEntries && apiEntries.length > 0) {
        for (const item of apiEntries) {
          if (!dictIpa && item.phonetic) dictIpa = formatIpa(item.phonetic);
          for (const ph of item.phonetics ?? []) {
            if (!dictIpa && ph.text) dictIpa = formatIpa(ph.text);
            if (!dictAudioUrl && ph.audio?.startsWith('https://')) {
              dictAudioUrl = ph.audio;
            }
          }
          for (const m of item.meanings ?? []) {
            const mPos = normalizePartOfSpeechTag(m.partOfSpeech, key);
            if (mPos === seed.pos || !dictExampleEn) {
              for (const def of m.definitions ?? []) {
                if (!dictExampleEn && def.example?.trim()) {
                  dictExampleEn = def.example.trim();
                }
                if (mPos === seed.pos) {
                  dictSyns.push(...(def.synonyms ?? []));
                }
              }
              if (mPos === seed.pos) {
                dictSyns.push(...(m.synonyms ?? []));
              }
            }
          }
        }
      }
      await sleep(80);
    }

    const backText =
      seed.meaningVi?.trim() ??
      localEntry?.viMean ??
      dnizMeaning ??
      seed.word;

    const fallbackEx = buildFallbackSentence(seed.word, seed.pos, backText);
    const exampleSentence =
      seed.exampleEn ?? localEntry?.exampleEn ?? dictExampleEn ?? fallbackEx.en;
    const exampleTranslation =
      seed.exampleVi ?? localEntry?.exampleVi ?? fallbackEx.vi;

    // Cross-validate POS while honoring explicit closed-class tags like determiner/preposition
    const closedTags = new Set<PartOfSpeech>([
      'preposition',
      'conjunction',
      'pronoun',
      'interjection',
      'determiner',
      'phrasal_verb',
      'collocation',
      'idiom',
    ]);
    const finalPos: PartOfSpeech = closedTags.has(seed.pos)
      ? seed.pos
      : inferPartOfSpeechFromCard({
          frontText: seed.word,
          backText,
          partOfSpeech: seed.pos,
          exampleSentence,
        });

    const cleanedSyns = cleanSynonymsForCard({
      frontText: seed.word,
      partOfSpeech: finalPos,
      synonyms: [...(seed.synonyms ?? []), ...dictSyns],
    });

    const ipa =
      formatIpa(seed.ipa) ??
      dictIpa ??
      localEntry?.ipa ??
      synthesizeIpaFallback(seed.word);

    const usageNote =
      seed.usageNote ??
      `Chủ đề ${params.topic.title} · Trình độ ${params.topic.cefrLevel} (${finalPos}).`;

    out.push({
      front_text: seed.word.trim(),
      back_text: backText,
      part_of_speech: finalPos,
      ipa,
      example_sentence: exampleSentence,
      example_translation: exampleTranslation,
      synonyms: cleanedSyns,
      usage_note: usageNote,
      audio_url: dictAudioUrl,
    });
  }

  return out;
}

async function ensureDeckExists(params: {
  supabase: SupabaseClient<Database>;
  topic: MindmapLeafTopic;
  subBranchTitle: string;
  branchTitle: string;
}): Promise<{
  id: string;
  existingWords: Set<string>;
  existingCount: number;
  maxPosition: number;
}> {
  const { supabase, topic, subBranchTitle, branchTitle } = params;

  const { data: existingDeck, error: fetchErr } = await supabase
    .from('decks')
    .select('id, cards_count')
    .eq('slug', topic.slug)
    .maybeSingle();

  if (fetchErr) {
    throw new Error(`Lỗi truy vấn deck ${topic.slug}: ${fetchErr.message}`);
  }

  let deckId = existingDeck?.id;

  if (!deckId) {
    const { data: inserted, error: insertErr } = await supabase
      .from('decks')
      .insert({
        slug: topic.slug,
        title: topic.title,
        description: `${branchTitle} → ${subBranchTitle} · Kho từ vựng mục tiêu ${topic.targetWordCount} từ (CEFR ${topic.cefrLevel}).`,
        goal: topic.goal,
        topic: topic.title,
        cefr_level: topic.cefrLevel,
        exam_tag:
          topic.goal === 'exam_prep'
            ? topic.cefrLevel === 'C1' || topic.cefrLevel === 'B2'
              ? 'IELTS'
              : 'TOEIC'
            : null,
        is_public: true,
        cards_count: 0,
      })
      .select('id')
      .single();

    if (insertErr || !inserted) {
      throw new Error(
        `Lỗi tạo deck ${topic.slug}: ${insertErr?.message ?? 'unknown'}`
      );
    }
    deckId = inserted.id;
  } else {
    // Keep deck metadata aligned with Mindmap Taxonomy without touching user progress
    await supabase
      .from('decks')
      .update({
        title: topic.title,
        topic: topic.title,
        description: `${branchTitle} → ${subBranchTitle} · Kho từ vựng mục tiêu ${topic.targetWordCount} từ (CEFR ${topic.cefrLevel}).`,
        cefr_level: topic.cefrLevel,
        is_public: true,
      })
      .eq('id', deckId);
  }

  const { data: cardRows, error: cardsErr } = await supabase
    .from('cards')
    .select('front_text, position')
    .eq('deck_id', deckId);

  if (cardsErr) {
    throw new Error(`Lỗi tải cards của deck ${deckId}: ${cardsErr.message}`);
  }

  const existingWords = new Set<string>();
  let maxPosition = 0;
  for (const row of cardRows ?? []) {
    if (row.front_text) {
      existingWords.add(row.front_text.trim().toLowerCase());
    }
    if (typeof row.position === 'number' && row.position > maxPosition) {
      maxPosition = row.position;
    }
  }

  return {
    id: deckId,
    existingWords,
    existingCount: cardRows?.length ?? 0,
    maxPosition,
  };
}

async function main() {
  loadEnvLocal();

  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const offlineFlag = args.includes('--offline-fallback');
  const expandExisting = args.includes('--expand-existing');

  const branchArg = args.find((a) => a.startsWith('--branch='))?.split('=')[1];
  const topicArg = args.find((a) => a.startsWith('--topic='))?.split('=')[1];
  const limitArg = args.find((a) => a.startsWith('--limit='))?.split('=')[1];
  const parsedLimit = limitArg ? Number(limitArg) : undefined;

  if (branchArg) {
    const validBranch = VOCABULARY_MINDMAP_BRANCHES.some(
      (b) => b.id === branchArg
    );
    if (!validBranch) {
      console.error(
        `❌ Nhánh không hợp lệ: "${branchArg}". Các nhánh hợp lệ: ${VOCABULARY_MINDMAP_BRANCHES.map((b) => b.id).join(', ')}`
      );
      process.exit(1);
    }
  }

  let targetTopics = branchArg
    ? ALL_MINDMAP_LEAF_TOPICS.filter((t) => t.branchId === branchArg)
    : [...ALL_MINDMAP_LEAF_TOPICS];

  if (topicArg) {
    const cleanTopic = topicArg.trim().toLowerCase();
    targetTopics = targetTopics.filter(
      (t) =>
        t.slug.toLowerCase() === cleanTopic ||
        t.slug.toLowerCase() === `mm-${cleanTopic}`
    );
    if (targetTopics.length === 0) {
      console.error(`❌ Không tìm thấy chủ đề khớp với --topic=${topicArg}`);
      process.exit(1);
    }
  }

  if (dryRun) {
    const sampleSlugs = [
      'mm-fruits',
      'mm-numbers-measurements',
      'mm-complex-prepositions',
    ];
    if (!branchArg && !topicArg && !parsedLimit) {
      targetTopics = ALL_MINDMAP_LEAF_TOPICS.filter((t) =>
        sampleSlugs.includes(t.slug)
      );
    } else if (!topicArg) {
      targetTopics = targetTopics.slice(0, parsedLimit ?? 3);
    }
  } else if (parsedLimit && Number.isFinite(parsedLimit) && parsedLimit > 0) {
    targetTopics = targetTopics.slice(0, parsedLimit);
  }

  const branchById = new Map(VOCABULARY_MINDMAP_BRANCHES.map((b) => [b.id, b]));
  const subBranchById = new Map(
    ALL_MINDMAP_SUB_BRANCHES.map((sb) => [sb.id, sb])
  );

  const geminiKey = process.env.GEMINI_API_KEY?.trim() ?? '';
  let canUseGemini =
    !offlineFlag && geminiKey.startsWith('AIzaSy') && geminiKey.length > 20;
  const genAI = canUseGemini ? new GoogleGenerativeAI(geminiKey) : null;

  let supabase: SupabaseClient<Database> | null = null;
  if (!dryRun) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !serviceKey) {
      console.error(
        '❌ Thiếu NEXT_PUBLIC_SUPABASE_URL hoặc SUPABASE_SERVICE_ROLE_KEY trong .env.local'
      );
      process.exit(1);
    }
    supabase = createClient<Database>(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }

  console.log(
    `🌳 Bắt đầu nạp Vocabulary Mindmap Tree (${targetTopics.length} chủ đề | Chế độ: ${
      dryRun ? 'DRY RUN' : 'LIVE SUPABASE'
    } | Mở rộng bộ cũ: ${expandExisting ? 'CÓ (--expand-existing)' : 'KHÔNG'} | Nguồn AI: ${
      canUseGemini ? 'Gemini Batched + Dual Fallback' : 'Offline Open Dictionary & Seeds'
    })...`
  );

  const manhminno = loadCachedManhminnoDict();
  const dnizfor = loadCachedDnizforDict();
  console.log(
    `📖 Từ điển cục bộ: Manhminno (${manhminno.size} mục) · Dnizfor (${dnizfor.size} mục)`
  );

  let skippedCount = 0;
  let updatedDecks = 0;
  let totalInsertedCards = 0;

  for (let i = 0; i < targetTopics.length; i++) {
    const topic = targetTopics[i]!;
    const branchTitle = branchById.get(topic.branchId)?.title ?? topic.branchId;
    const subBranchTitle =
      subBranchById.get(topic.subBranchId)?.title ?? topic.subBranchId;

    let deckId: string | null = null;
    let existingWords = new Set<string>();
    let existingCount = 0;
    let maxPosition = 0;

    // Allow -3 word tolerance so narrow/exhaustive topics never pad artificial filler words
    const effectiveTarget = Math.max(1, topic.targetWordCount - 3);

    if (!dryRun && supabase) {
      const deckState = await ensureDeckExists({
        supabase,
        topic,
        subBranchTitle,
        branchTitle,
      });
      deckId = deckState.id;
      existingWords = deckState.existingWords;
      existingCount = deckState.existingCount;
      maxPosition = deckState.maxPosition;

      if (existingCount >= effectiveTarget) {
        skippedCount++;
        console.log(
          `[${i + 1}/${targetTopics.length}] ⏭️ Skip "${topic.title}" (${existingCount}/${topic.targetWordCount} thẻ đã đạt mục tiêu)`
        );
        continue;
      }

      if (existingCount > 0 && !expandExisting) {
        skippedCount++;
        console.log(
          `[${i + 1}/${targetTopics.length}] ⏭️ Skip "${topic.title}" (đã có ${existingCount}/${topic.targetWordCount} thẻ — thêm --expand-existing để nạp bổ sung)`
        );
        continue;
      }
    }

    const neededCount = Math.max(0, topic.targetWordCount - existingCount);
    let generated: PreparedCardPayload[] = [];

    if (canUseGemini && genAI && neededCount > 0) {
      try {
        generated = await generateCardsWithGeminiBatched({
          genAI,
          topic,
          neededCount,
          existingWords,
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        console.warn(
          `⚠️ Gemini API gặp lỗi (${msg.slice(0, 80)}). Chuyển tự động sang nguồn mở cho "${topic.title}"...`
        );
        if (msg.includes('429') || msg.toLowerCase().includes('quota')) {
          canUseGemini = false;
        }
      }
    }

    // Fill remaining gap with Offline Dual Source (Curated Extended Seeds + Open Dictionaries)
    if (generated.length < neededCount) {
      const combinedExisting = new Set<string>(existingWords);
      for (const c of generated) {
        combinedExisting.add(c.front_text.toLowerCase());
      }
      const fallbackCards = await generateCardsOfflineDualSource({
        topic,
        neededCount: neededCount - generated.length,
        existingWords: combinedExisting,
        manhminno,
        dnizfor,
        skipExternalApi: args.includes('--no-network'),
      });
      generated.push(...fallbackCards);
    }

    if (dryRun) {
      console.log(
        `\n--- [${i + 1}/${targetTopics.length}] ${topic.slug} · ${topic.title} (${topic.cefrLevel}) — Mục tiêu ${topic.targetWordCount} từ · Sinh được ${generated.length} thẻ ---`
      );
      for (const card of generated.slice(0, 5)) {
        console.log(
          `  • ${card.front_text} (${card.part_of_speech}) ${card.ipa ?? ''} => ${card.back_text} | syn: [${card.synonyms.join(', ')}]`
        );
      }
      continue;
    }

    if (supabase && deckId && generated.length > 0) {
      const rowsToInsert = generated.map((card, idx) => ({
        deck_id: deckId!,
        front_text: card.front_text,
        back_text: card.back_text,
        part_of_speech: card.part_of_speech,
        ipa: card.ipa,
        example_sentence: card.example_sentence,
        example_translation: card.example_translation,
        synonyms: card.synonyms,
        usage_note: card.usage_note,
        audio_url: card.audio_url,
        position: maxPosition + idx + 1,
      }));

      const { error: insertErr } = await supabase
        .from('cards')
        .insert(rowsToInsert);

      if (insertErr) {
        throw new Error(
          `Lỗi nạp thẻ cho deck ${topic.slug}: ${insertErr.message}`
        );
      }

      const nextTotal = existingCount + rowsToInsert.length;
      // Note: public.trg_cards_sync_deck_count automatically recalculates decks.cards_count on insert.

      totalInsertedCards += rowsToInsert.length;
      updatedDecks++;
      console.log(
        `[${i + 1}/${targetTopics.length}] ✅ "${topic.title}" (+${rowsToInsert.length} thẻ → Tổng ${nextTotal}/${topic.targetWordCount})`
      );
    } else if (existingCount > 0) {
      console.log(
        `[${i + 1}/${targetTopics.length}] ℹ️ "${topic.title}" không còn từ mới khác biệt (${existingCount}/${topic.targetWordCount} thẻ hiện có được giữ nguyên).`
      );
    }
  }

  console.log(
    `\n🎉 Hoàn tất! Đã xử lý ${targetTopics.length} chủ đề | Skip: ${skippedCount} | Cập nhật/Tạo mới: ${updatedDecks} deck | Nạp mới: ${totalInsertedCards} thẻ.`
  );
}

main().catch((err) => {
  console.error('❌ Lỗi nghiêm trọng khi chạy seed-mindmap-110-topics:', err);
  process.exit(1);
});
