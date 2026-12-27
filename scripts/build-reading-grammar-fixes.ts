import fs from 'node:fs';
import path from 'node:path';
import { ADVANCED_GRAMMAR_TOPICS } from '../src/data/grammar-advanced';

export interface ContentFixEntry {
  table: 'reading_passages' | 'grammar_topics';
  id: string;
  slug: string;
  label: string;
  before: Record<string, unknown>;
  after: Record<string, unknown>;
  reasons: string[];
}

export interface ReadingGrammarFixesFile {
  generated_at: string;
  summary: {
    reading_updates: number;
    grammar_updates: number;
  };
  reading_fixes: ContentFixEntry[];
  grammar_fixes: ContentFixEntry[];
}

interface BackupReadingRow {
  id: string;
  slug: string;
  title: string;
  title_vi: string;
  cefr_level: string;
  category: string;
  summary_vi: string;
  word_count: number;
  paragraphs: Array<{ id: string; text: string; translation_vi: string }>;
  comprehension_questions: Array<{
    id: string;
    prompt: string;
    options: Array<{ id: string; text: string }>;
    correctOptionId: string;
    explanation_vi: string;
  }>;
}

interface BackupGrammarRow {
  id: string;
  code: string;
  slug: string;
  title_en: string;
  title_vi: string;
  examples: Array<{ en: string; vi: string; highlight_phrase: string }>;
  exercises: Array<{
    id: string;
    type: string;
    prompt: string;
    options: string[];
    correct_answer: string;
    explanation_vi: string;
  }>;
}

function getLatestBackupPath(): string {
  const dir = path.resolve(process.cwd(), 'backups');
  const files = fs
    .readdirSync(dir)
    .filter((f) => f.startsWith('reading-grammar-backup-') && f.endsWith('.json'))
    .sort();
  if (files.length === 0) {
    throw new Error(
      'Chưa có bản sao lưu trong backups/. Hãy chạy npm run content:backup trước.'
    );
  }
  return path.join(dir, files[files.length - 1]!);
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function replaceUntranslatedTopicTitleInVi(
  viText: string,
  enTitle: string
): string {
  if (!viText || !enTitle) return viText;
  const escaped = escapeRegExp(enTitle.trim());
  let out = viText;

  // Replace common patterns where offline-reading-builder interpolated English topic directly into Vietnamese
  out = out.replace(
    new RegExp(`chủ đề\\s+"${escaped}"`, 'gi'),
    'chủ đề bài đọc này'
  );
  out = out.replace(
    new RegExp(`về\\s+"${escaped}"`, 'gi'),
    'về chủ đề này'
  );
  out = out.replace(
    new RegExp(`khám phá\\s+"${escaped}"`, 'gi'),
    'khám phá chủ đề này'
  );
  out = out.replace(
    new RegExp(`xoay quanh\\s+"${escaped}"`, 'gi'),
    'xoay quanh chủ đề này'
  );
  out = out.replace(
    new RegExp(`quanh\\s+"${escaped}"`, 'gi'),
    'quanh chủ đề này'
  );
  out = out.replace(
    new RegExp(`đến\\s+"${escaped}"`, 'gi'),
    'đến chủ đề này'
  );
  out = out.replace(
    new RegExp(`xem xét\\s+"${escaped}"`, 'gi'),
    'xem xét chủ đề này'
  );
  out = out.replace(
    new RegExp(`nghiên cứu\\s+"${escaped}"`, 'gi'),
    'nghiên cứu chủ đề này'
  );
  out = out.replace(
    new RegExp(`"${escaped}"\\s+đã`, 'gi'),
    'chủ đề này đã'
  );
  // Catch-all if quoted title still remains inside Vietnamese prose
  out = out.replace(new RegExp(`"${escaped}"`, 'gi'), 'chủ đề bài đọc này');
  return out;
}

async function main(): Promise<void> {
  const backupPath = getLatestBackupPath();
  console.log(`Đang đọc bản sao lưu: ${backupPath}`);
  const backup = JSON.parse(fs.readFileSync(backupPath, 'utf-8')) as {
    reading_passages: BackupReadingRow[];
    grammar_topics: BackupGrammarRow[];
  };

  const readingFixes: ContentFixEntry[] = [];
  const grammarFixes: ContentFixEntry[] = [];

  // ── 1. Build Reading Passage Fixes ──
  for (const row of backup.reading_passages) {
    const reasons: string[] = [];
    const before: Record<string, unknown> = {};
    const after: Record<string, unknown> = {};

    let paragraphsChanged = false;
    const nextParagraphs = (row.paragraphs ?? []).map((p) => {
      let text = p.text;
      let translationVi = p.translation_vi;

      // Curated fix for a1-smiling-makes-us-happy ("mood" vocab highlight match)
      if (
        row.slug === 'a1-smiling-makes-us-happy' &&
        p.id === 'p1' &&
        !/\bmood\b/i.test(text)
      ) {
        text = text.replace(
          'make your brain feel happier even on a tiring Monday morning?',
          'make your brain feel happier and lift your mood even on a tiring Monday morning?'
        );
        translationVi = translationVi.replace(
          'giúp não bộ thấy vui hơn ngay cả vào sáng thứ Hai mệt mỏi không?',
          'giúp não bộ thấy vui hơn và nâng cao tâm trạng ngay cả vào sáng thứ Hai mệt mỏi không?'
        );
        paragraphsChanged = true;
        reasons.push(
          'Bổ sung cụm "and lift your mood" vào đoạn p1 để khớp 100% từ chú giải "mood"'
        );
      }

      // Clean leftover English topic title inside Vietnamese translation
      const cleanedVi = replaceUntranslatedTopicTitleInVi(
        translationVi,
        row.title
      );
      if (cleanedVi !== translationVi) {
        translationVi = cleanedVi;
        paragraphsChanged = true;
        reasons.push(
          'Thay tiêu đề tiếng Anh sót trong bản dịch đoạn văn sang tiếng Việt tự nhiên'
        );
      }

      return { ...p, text, translation_vi: translationVi };
    });

    if (paragraphsChanged) {
      before.paragraphs = row.paragraphs;
      after.paragraphs = nextParagraphs;
      const newWordCount = nextParagraphs.reduce(
        (sum, p) => sum + p.text.trim().split(/\s+/).filter(Boolean).length,
        0
      );
      if (newWordCount !== row.word_count) {
        before.word_count = row.word_count;
        after.word_count = newWordCount;
      }
    }

    // Also clean comprehension_questions explanation_vi if it embeds raw English topic title
    let questionsChanged = false;
    const nextQuestions = (row.comprehension_questions ?? []).map((q) => {
      const cleanedExp = replaceUntranslatedTopicTitleInVi(
        q.explanation_vi ?? '',
        row.title
      );
      if (cleanedExp !== (q.explanation_vi ?? '')) {
        questionsChanged = true;
        return { ...q, explanation_vi: cleanedExp };
      }
      return q;
    });
    if (questionsChanged) {
      before.comprehension_questions = row.comprehension_questions;
      after.comprehension_questions = nextQuestions;
      reasons.push('Làm sạch tiêu đề tiếng Anh sót trong giải thích câu hỏi');
    }

    if (Object.keys(after).length > 0) {
      readingFixes.push({
        table: 'reading_passages',
        id: row.id,
        slug: row.slug,
        label: `[${row.cefr_level}] ${row.title}`,
        before,
        after,
        reasons: Array.from(new Set(reasons)),
      });
    }
  }

  // ── 2. Build Grammar Topic Fixes (synced with curated ADVANCED_GRAMMAR_TOPICS) ──
  const advBySlug = new Map(ADVANCED_GRAMMAR_TOPICS.map((t) => [t.slug, t]));

  for (const row of backup.grammar_topics) {
    const curated = advBySlug.get(row.slug);
    if (!curated) continue;

    const before: Record<string, unknown> = {};
    const after: Record<string, unknown> = {};
    const reasons: string[] = [];

    if (JSON.stringify(row.examples) !== JSON.stringify(curated.examples)) {
      before.examples = row.examples;
      after.examples = curated.examples;
      reasons.push(
        'Chuẩn hóa highlight_phrase thành cụm liên tục khớp 100% câu ví dụ'
      );
    }

    if (JSON.stringify(row.exercises) !== JSON.stringify(curated.exercises)) {
      before.exercises = row.exercises;
      after.exercises = curated.exercises;
      reasons.push(
        'Bổ sung chỗ trống "___" rõ ràng cho câu hỏi fill_blank bị thiếu blank'
      );
    }

    if (Object.keys(after).length > 0) {
      grammarFixes.push({
        table: 'grammar_topics',
        id: row.id,
        slug: row.slug,
        label: `[${row.code}] ${row.title_vi}`,
        before,
        after,
        reasons,
      });
    }
  }

  const outDir = path.resolve(process.cwd(), 'scripts', 'data');
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, 'reading-grammar-fixes.json');

  const payload: ReadingGrammarFixesFile = {
    generated_at: new Date().toISOString(),
    summary: {
      reading_updates: readingFixes.length,
      grammar_updates: grammarFixes.length,
    },
    reading_fixes: readingFixes,
    grammar_fixes: grammarFixes,
  };

  fs.writeFileSync(outPath, JSON.stringify(payload, null, 2), 'utf-8');
  console.log(`✔ Đã xuất bộ sửa chuẩn: ${outPath}`);
  console.log(`  - reading_passages cần cập nhật: ${readingFixes.length}`);
  console.log(`  - grammar_topics cần cập nhật: ${grammarFixes.length}`);
}

main().catch((err) => {
  console.error('✖ build-reading-grammar-fixes lỗi:', err);
  process.exit(1);
});
