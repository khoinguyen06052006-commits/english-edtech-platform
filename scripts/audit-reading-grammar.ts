import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { fetchAllPaginated, loadEnvLocal } from './backup-flashcards';
import {
  AuditSeverity,
  findUntranslatedEnglishRuns,
} from '../src/domain/vocabulary/card-quality-validator';
import { RAW_GRAMMAR_CURRICULUM_ROWS } from '../src/shared/data/grammar-curriculum-116';

interface ReadingParagraph {
  id?: string;
  text?: string;
  translation_vi?: string;
}

interface ReadingVocabNote {
  word?: string;
  lemma?: string;
  ipa?: string;
  part_of_speech?: string;
  meaning_vi?: string;
  context_meaning_vi?: string;
  example_en?: string;
  example_vi?: string;
  synonyms?: string[];
}

interface ReadingGrammarHighlight {
  id?: string;
  paragraph_id?: string;
  phrase?: string;
  grammar_point?: string;
  grammar_code?: string;
  grammar_slug?: string;
  formula?: string;
  explanation_vi?: string;
  examples?: Array<{ en?: string; vi?: string }>;
  color_tag?: string;
}

interface ReadingQuestion {
  id?: string;
  prompt?: string;
  options?: Array<{ id?: string; text?: string } | string>;
  correctOptionId?: string;
  correctIndex?: number;
  explanation_vi?: string;
}

interface ReadingPassageRow {
  id: string;
  slug: string;
  title: string;
  title_vi: string;
  cefr_level: string;
  category: string;
  summary_vi: string;
  estimated_minutes: number;
  word_count: number;
  paragraphs: ReadingParagraph[] | null;
  vocabulary_notes: ReadingVocabNote[] | null;
  grammar_highlights: ReadingGrammarHighlight[] | null;
  comprehension_questions: ReadingQuestion[] | null;
  is_public: boolean;
}

interface GrammarExample {
  en?: string;
  vi?: string;
  highlight_phrase?: string;
}

interface GrammarExercise {
  id?: string;
  type?: string;
  prompt?: string;
  options?: string[];
  correct_answer?: string;
  explanation_vi?: string;
}

interface GrammarTopicRow {
  id: string;
  code: string;
  cefr_level: string;
  category: string;
  slug: string;
  title_en: string;
  title_vi: string;
  formula: string;
  explanation_vi: string;
  examples: GrammarExample[] | null;
  common_mistakes: string;
  exercises: GrammarExercise[] | null;
  related_vocab_slugs: string[] | null;
  position: number;
  is_public: boolean;
}

export interface ContentIssue {
  code: string;
  severity: AuditSeverity;
  field: string;
  message: string;
}

interface ReadingAuditItem {
  id: string;
  slug: string;
  title: string;
  cefr_level: string;
  category: string;
  has_user_progress: boolean;
  highest_severity: AuditSeverity;
  issues: ContentIssue[];
}

interface GrammarAuditItem {
  id: string;
  code: string;
  slug: string;
  title_en: string;
  title_vi: string;
  cefr_level: string;
  position: number;
  has_user_progress: boolean;
  highest_severity: AuditSeverity;
  issues: ContentIssue[];
}

const VALID_CEFR = new Set(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']);
const MOJIBAKE_RE = /Ã[\x80-\xBF]|Â[\x80-\xBF]|â€|ï¿½|\uFFFD|<\/?[a-z]+[^>]*>|\?\?\?/i;
const SEVERITY_RANK: Record<AuditSeverity, number> = {
  CRITICAL: 4,
  HIGH: 3,
  MEDIUM: 2,
  LOW: 1,
};

function normalizeSearchText(raw: string): string {
  return raw
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function highestSeverity(issues: ContentIssue[]): AuditSeverity {
  let top: AuditSeverity = 'LOW';
  for (const i of issues) {
    if (SEVERITY_RANK[i.severity] > SEVERITY_RANK[top]) top = i.severity;
  }
  return top;
}

function auditReadingPassage(
  row: ReadingPassageRow,
  duplicateSlugs: Set<string>,
  grammarSlugs: Set<string>
): ContentIssue[] {
  const issues: ContentIssue[] = [];
  const paragraphs = Array.isArray(row.paragraphs) ? row.paragraphs : [];
  const vocabNotes = Array.isArray(row.vocabulary_notes) ? row.vocabulary_notes : [];
  const grammarHighlights = Array.isArray(row.grammar_highlights)
    ? row.grammar_highlights
    : [];
  const questions = Array.isArray(row.comprehension_questions)
    ? row.comprehension_questions
    : [];

  // 1. Core metadata integrity
  if (!row.title?.trim()) {
    issues.push({
      code: 'READING_EMPTY_TITLE',
      severity: 'CRITICAL',
      field: 'title',
      message: 'Thiếu tiêu đề tiếng Anh (title)',
    });
  }
  if (!row.title_vi?.trim()) {
    issues.push({
      code: 'READING_EMPTY_TITLE_VI',
      severity: 'CRITICAL',
      field: 'title_vi',
      message: 'Thiếu tiêu đề tiếng Việt (title_vi)',
    });
  }
  if (!row.slug?.trim()) {
    issues.push({
      code: 'READING_EMPTY_SLUG',
      severity: 'CRITICAL',
      field: 'slug',
      message: 'Thiếu slug bài đọc',
    });
  } else if (duplicateSlugs.has(row.slug.trim().toLowerCase())) {
    issues.push({
      code: 'READING_DUPLICATE_SLUG',
      severity: 'CRITICAL',
      field: 'slug',
      message: `Trùng slug "${row.slug}"`,
    });
  }
  if (!VALID_CEFR.has(row.cefr_level)) {
    issues.push({
      code: 'READING_INVALID_CEFR',
      severity: 'CRITICAL',
      field: 'cefr_level',
      message: `Cấp độ CEFR không hợp lệ: "${row.cefr_level}"`,
    });
  }

  for (const [field, val] of [
    ['title', row.title],
    ['title_vi', row.title_vi],
    ['summary_vi', row.summary_vi],
  ] as const) {
    if (val && MOJIBAKE_RE.test(val)) {
      issues.push({
        code: 'READING_ENCODING_OR_HTML',
        severity: 'CRITICAL',
        field,
        message: `${field} chứa lỗi mã hóa UTF-8, thẻ HTML rác hoặc "???"`,
      });
    }
  }

  // 2. Paragraphs & Bilingual Translation checks
  if (paragraphs.length === 0) {
    issues.push({
      code: 'READING_EMPTY_PARAGRAPHS',
      severity: 'CRITICAL',
      field: 'paragraphs',
      message: 'Bài đọc không có đoạn văn nào (paragraphs rỗng)',
    });
  }

  const paraById = new Map<string, string>();
  const fullNormalizedParts: string[] = [];
  let computedWords = 0;

  paragraphs.forEach((p, idx) => {
    const en = (p.text ?? '').trim();
    const vi = (p.translation_vi ?? '').trim();
    const pid = (p.id ?? `p${idx + 1}`).trim();
    if (en) {
      paraById.set(pid, normalizeSearchText(en));
      fullNormalizedParts.push(normalizeSearchText(en));
      computedWords += en.split(/\s+/).filter(Boolean).length;
    } else {
      issues.push({
        code: 'READING_EMPTY_PARAGRAPH_EN',
        severity: 'CRITICAL',
        field: `paragraphs[${idx}].text`,
        message: `Đoạn ${pid} bị rỗng nội dung tiếng Anh`,
      });
    }

    if (!vi) {
      issues.push({
        code: 'READING_MISSING_PARAGRAPH_VI',
        severity: 'CRITICAL',
        field: `paragraphs[${idx}].translation_vi`,
        message: `Đoạn ${pid} thiếu bản dịch tiếng Việt`,
      });
    } else {
      if (MOJIBAKE_RE.test(vi) || (en && MOJIBAKE_RE.test(en))) {
        issues.push({
          code: 'READING_PARAGRAPH_MOJIBAKE',
          severity: 'CRITICAL',
          field: `paragraphs[${idx}]`,
          message: `Đoạn ${pid} chứa lỗi mã hóa / thẻ HTML / "???"`,
        });
      }
      if (en && normalizeSearchText(vi) === normalizeSearchText(en)) {
        issues.push({
          code: 'READING_PARAGRAPH_UNTRANSLATED',
          severity: 'CRITICAL',
          field: `paragraphs[${idx}].translation_vi`,
          message: `Đoạn ${pid} bản dịch tiếng Việt lặp y nguyên tiếng Anh`,
        });
      } else if (en) {
        const untranslated = findUntranslatedEnglishRuns(vi);
        // Only flag long untranslated runs (>= 2 suspicious runs or multi-word English phrase)
        const multiWordRuns = untranslated.filter((u) => u.includes(' '));
        if (multiWordRuns.length > 0 || untranslated.length >= 4) {
          issues.push({
            code: 'READING_TRANSLATION_LEFTOVER_EN',
            severity: 'HIGH',
            field: `paragraphs[${idx}].translation_vi`,
            message: `Đoạn ${pid} dịch còn sót cụm tiếng Anh: ${(multiWordRuns[0] ?? untranslated.slice(0, 3).join(', '))}`,
          });
        }
        const ratio = vi.length / Math.max(1, en.length);
        const minRatio = en.length >= 250 ? 0.30 : 0.42;
        if (en.length >= 80 && (ratio < minRatio || ratio > 2.4)) {
          issues.push({
            code: 'READING_TRANSLATION_LENGTH_RATIO',
            severity: 'MEDIUM',
            field: `paragraphs[${idx}].translation_vi`,
            message: `Đoạn ${pid} tỷ lệ độ dài dịch lệch bất thường (${ratio.toFixed(2)}x)`,
          });
        }
      }
    }
  });

  if (computedWords > 0 && Math.abs((row.word_count ?? 0) - computedWords) > Math.max(25, computedWords * 0.25)) {
    issues.push({
      code: 'READING_WORD_COUNT_MISMATCH',
      severity: 'LOW',
      field: 'word_count',
      message: `word_count=${row.word_count} lệch nhiều so với số từ thực tế (${computedWords})`,
    });
  }

  const fullTextNorm = fullNormalizedParts.join(' ');

  // 3. Vocabulary notes highlight match check
  vocabNotes.forEach((v, idx) => {
    const word = (v.word ?? '').trim();
    const lemma = (v.lemma ?? '').trim();
    const wordNorm = normalizeSearchText(word);
    const lemmaNorm = normalizeSearchText(lemma);
    if (!word) {
      issues.push({
        code: 'READING_VOCAB_EMPTY_WORD',
        severity: 'HIGH',
        field: `vocabulary_notes[${idx}]`,
        message: 'Mục vocabulary_notes bị rỗng trường word',
      });
      return;
    }
    if (!v.meaning_vi?.trim() && !v.context_meaning_vi?.trim()) {
      issues.push({
        code: 'READING_VOCAB_EMPTY_MEANING',
        severity: 'HIGH',
        field: `vocabulary_notes[${idx}]`,
        message: `Chú giải từ "${word}" thiếu nghĩa tiếng Việt`,
      });
    }
    if (
      fullTextNorm &&
      !fullTextNorm.includes(wordNorm) &&
      (!lemmaNorm || !fullTextNorm.includes(lemmaNorm))
    ) {
      issues.push({
        code: 'READING_VOCAB_NOT_IN_PASSAGE',
        severity: 'HIGH',
        field: `vocabulary_notes[${idx}].word`,
        message: `Từ chú giải "${word}" không xuất hiện trong văn bản bài đọc (bấm không sáng)`,
      });
    }
  });

  // 4. Grammar highlights match check
  grammarHighlights.forEach((g, idx) => {
    const phrase = (g.phrase ?? '').trim();
    const pid = (g.paragraph_id ?? '').trim();
    if (!phrase) {
      issues.push({
        code: 'READING_GRAMMAR_EMPTY_PHRASE',
        severity: 'HIGH',
        field: `grammar_highlights[${idx}]`,
        message: 'Mục grammar_highlights bị rỗng phrase',
      });
      return;
    }
    const phraseNorm = normalizeSearchText(phrase);
    const paraText = pid ? paraById.get(pid) : undefined;
    const inTargetPara = paraText ? paraText.includes(phraseNorm) : false;
    const inAnyPara = fullTextNorm.includes(phraseNorm);

    if (!inAnyPara) {
      issues.push({
        code: 'READING_GRAMMAR_PHRASE_NOT_FOUND',
        severity: 'HIGH',
        field: `grammar_highlights[${idx}].phrase`,
        message: `Cụm ngữ pháp "${phrase}" không khớp trong bài đọc (không thể highlight)`,
      });
    } else if (pid && !inTargetPara) {
      issues.push({
        code: 'READING_GRAMMAR_WRONG_PARAGRAPH_ID',
        severity: 'MEDIUM',
        field: `grammar_highlights[${idx}].paragraph_id`,
        message: `Cụm "${phrase}" tồn tại trong bài nhưng không nằm ở paragraph_id="${pid}"`,
      });
    }

    if (g.grammar_slug && grammarSlugs.size > 0 && !grammarSlugs.has(g.grammar_slug)) {
      issues.push({
        code: 'READING_GRAMMAR_DEAD_SLUG',
        severity: 'MEDIUM',
        field: `grammar_highlights[${idx}].grammar_slug`,
        message: `Liên kết grammar_slug="${g.grammar_slug}" không tồn tại trong grammar_topics`,
      });
    }
  });

  // 5. Comprehension questions checks
  if (questions.length === 0) {
    issues.push({
      code: 'READING_NO_QUESTIONS',
      severity: 'CRITICAL',
      field: 'comprehension_questions',
      message: 'Bài đọc thiếu hoàn toàn câu hỏi đọc hiểu',
    });
  }

  questions.forEach((q, qIdx) => {
    const prompt = (q.prompt ?? '').trim();
    if (!prompt) {
      issues.push({
        code: 'READING_QUESTION_EMPTY_PROMPT',
        severity: 'CRITICAL',
        field: `comprehension_questions[${qIdx}].prompt`,
        message: `Câu hỏi #${qIdx + 1} bị rỗng nội dung`,
      });
    }

    const rawOpts = Array.isArray(q.options) ? q.options : [];
    if (rawOpts.length < 3) {
      issues.push({
        code: 'READING_QUESTION_TOO_FEW_OPTIONS',
        severity: 'CRITICAL',
        field: `comprehension_questions[${qIdx}].options`,
        message: `Câu hỏi #${qIdx + 1} chỉ có ${rawOpts.length} lựa chọn (< 3)`,
      });
    }

    const optIds: string[] = [];
    const seenOptText = new Set<string>();
    let hasDuplicateOption = false;

    for (const o of rawOpts) {
      const id = typeof o === 'string' ? o : (o.id ?? '').trim();
      const txt = typeof o === 'string' ? o.trim() : (o.text ?? '').trim();
      if (id) optIds.push(id);
      const normTxt = normalizeSearchText(txt);
      if (!normTxt) {
        issues.push({
          code: 'READING_QUESTION_EMPTY_OPTION',
          severity: 'CRITICAL',
          field: `comprehension_questions[${qIdx}].options`,
          message: `Câu hỏi #${qIdx + 1} có lựa chọn bị rỗng`,
        });
      } else if (seenOptText.has(normTxt)) {
        hasDuplicateOption = true;
      }
      seenOptText.add(normTxt);
    }

    if (hasDuplicateOption) {
      issues.push({
        code: 'READING_QUESTION_DUPLICATE_OPTIONS',
        severity: 'CRITICAL',
        field: `comprehension_questions[${qIdx}].options`,
        message: `Câu hỏi #${qIdx + 1} có 2 lựa chọn trùng hệt nhau`,
      });
    }

    if (typeof q.correctIndex === 'number') {
      if (q.correctIndex < 0 || q.correctIndex >= rawOpts.length) {
        issues.push({
          code: 'READING_QUESTION_INVALID_CORRECT_INDEX',
          severity: 'CRITICAL',
          field: `comprehension_questions[${qIdx}].correctIndex`,
          message: `Câu hỏi #${qIdx + 1} có correctIndex=${q.correctIndex} vượt ngoài mảng lựa chọn`,
        });
      }
    } else {
      const cid = (q.correctOptionId ?? '').trim();
      if (!cid || !optIds.includes(cid)) {
        issues.push({
          code: 'READING_QUESTION_INVALID_CORRECT_ID',
          severity: 'CRITICAL',
          field: `comprehension_questions[${qIdx}].correctOptionId`,
          message: `Câu hỏi #${qIdx + 1} có correctOptionId="${cid}" không khớp với danh sách lựa chọn [${optIds.join(', ')}]`,
        });
      }
    }

    if (!q.explanation_vi?.trim()) {
      issues.push({
        code: 'READING_QUESTION_MISSING_EXPLANATION',
        severity: 'HIGH',
        field: `comprehension_questions[${qIdx}].explanation_vi`,
        message: `Câu hỏi #${qIdx + 1} thiếu giải thích tiếng Việt`,
      });
    }
  });

  return issues;
}

function auditGrammarTopic(
  row: GrammarTopicRow,
  duplicateSlugs: Set<string>,
  duplicateCodes: Set<string>,
  duplicatePositions: Set<number>
): ContentIssue[] {
  const issues: ContentIssue[] = [];
  const examples = Array.isArray(row.examples) ? row.examples : [];
  const exercises = Array.isArray(row.exercises) ? row.exercises : [];

  // 1. Metadata & required fields
  if (!row.code?.trim() || !/^GR-/i.test(row.code.trim())) {
    issues.push({
      code: 'GRAMMAR_INVALID_CODE',
      severity: 'CRITICAL',
      field: 'code',
      message: `Mã chủ điểm ngữ pháp không hợp lệ (phải bắt đầu bằng GR-): "${row.code ?? ''}"`,
    });
  } else if (duplicateCodes.has(row.code.trim().toLowerCase())) {
    issues.push({
      code: 'GRAMMAR_DUPLICATE_CODE',
      severity: 'CRITICAL',
      field: 'code',
      message: `Trùng mã bài "${row.code}"`,
    });
  }

  if (!row.slug?.trim()) {
    issues.push({
      code: 'GRAMMAR_EMPTY_SLUG',
      severity: 'CRITICAL',
      field: 'slug',
      message: 'Thiếu slug chủ điểm ngữ pháp',
    });
  } else if (duplicateSlugs.has(row.slug.trim().toLowerCase())) {
    issues.push({
      code: 'GRAMMAR_DUPLICATE_SLUG',
      severity: 'CRITICAL',
      field: 'slug',
      message: `Trùng slug "${row.slug}"`,
    });
  }

  if (!VALID_CEFR.has(row.cefr_level)) {
    issues.push({
      code: 'GRAMMAR_INVALID_CEFR',
      severity: 'CRITICAL',
      field: 'cefr_level',
      message: `CEFR level không hợp lệ: "${row.cefr_level}"`,
    });
  }

  if (!row.formula?.trim()) {
    issues.push({
      code: 'GRAMMAR_MISSING_FORMULA',
      severity: 'CRITICAL',
      field: 'formula',
      message: 'Thiếu công thức cốt lõi (formula)',
    });
  }
  if (!row.explanation_vi?.trim()) {
    issues.push({
      code: 'GRAMMAR_MISSING_EXPLANATION',
      severity: 'CRITICAL',
      field: 'explanation_vi',
      message: 'Thiếu giải thích tiếng Việt (explanation_vi)',
    });
  }
  if (!row.common_mistakes?.trim()) {
    issues.push({
      code: 'GRAMMAR_MISSING_COMMON_MISTAKES',
      severity: 'HIGH',
      field: 'common_mistakes',
      message: 'Thiếu cảnh báo bẫy lỗi người Việt (common_mistakes)',
    });
  }

  if (row.position < 0 || duplicatePositions.has(row.position)) {
    issues.push({
      code: 'GRAMMAR_POSITION_ISSUE',
      severity: 'MEDIUM',
      field: 'position',
      message: `position=${row.position} bị âm hoặc trùng với chủ điểm khác`,
    });
  }

  for (const [field, val] of [
    ['title_en', row.title_en],
    ['title_vi', row.title_vi],
    ['formula', row.formula],
    ['explanation_vi', row.explanation_vi],
    ['common_mistakes', row.common_mistakes],
  ] as const) {
    if (val && MOJIBAKE_RE.test(val)) {
      issues.push({
        code: 'GRAMMAR_ENCODING_OR_HTML',
        severity: 'CRITICAL',
        field,
        message: `${field} chứa lỗi mã hóa UTF-8, thẻ HTML rác hoặc "???"`,
      });
    }
  }

  // 2. Examples checks
  if (examples.length === 0) {
    issues.push({
      code: 'GRAMMAR_NO_EXAMPLES',
      severity: 'CRITICAL',
      field: 'examples',
      message: 'Chủ điểm thiếu hoàn toàn ví dụ minh họa (examples rỗng)',
    });
  } else {
    examples.forEach((ex, idx) => {
      const en = (ex.en ?? '').trim();
      const vi = (ex.vi ?? '').trim();
      const hl = (ex.highlight_phrase ?? '').trim();
      if (!en || !vi) {
        issues.push({
          code: 'GRAMMAR_EXAMPLE_INCOMPLETE',
          severity: 'HIGH',
          field: `examples[${idx}]`,
          message: `Ví dụ #${idx + 1} thiếu câu tiếng Anh hoặc bản dịch tiếng Việt`,
        });
      } else {
        if (!/^[A-Z"“'(\d]/.test(en) || !/[.!?]["”']?$/.test(en)) {
          issues.push({
            code: 'GRAMMAR_EXAMPLE_PUNCTUATION',
            severity: 'LOW',
            field: `examples[${idx}].en`,
            message: `Ví dụ #${idx + 1} thiếu viết hoa đầu câu hoặc dấu kết câu: "${en}"`,
          });
        }
        if (hl && !normalizeSearchText(en).includes(normalizeSearchText(hl))) {
          issues.push({
            code: 'GRAMMAR_EXAMPLE_HIGHLIGHT_MISMATCH',
            severity: 'MEDIUM',
            field: `examples[${idx}].highlight_phrase`,
            message: `highlight_phrase "${hl}" không xuất hiện trong câu ví dụ "${en}"`,
          });
        }
      }
    });
  }

  // 3. Exercises checks (>= 5 exercises, unique options, valid correct_answer, blank placeholder, explanation_vi)
  if (exercises.length < 5) {
    issues.push({
      code: 'GRAMMAR_TOO_FEW_EXERCISES',
      severity: 'HIGH',
      field: 'exercises',
      message: `Chỉ có ${exercises.length} câu hỏi thực hành (< 5 câu tối thiểu)`,
    });
  }

  exercises.forEach((ex, idx) => {
    const type = (ex.type ?? '').trim();
    const prompt = (ex.prompt ?? '').trim();
    const opts = Array.isArray(ex.options) ? ex.options : [];
    const ans = (ex.correct_answer ?? '').trim();
    const exp = (ex.explanation_vi ?? '').trim();

    if (!prompt) {
      issues.push({
        code: 'GRAMMAR_EX_EMPTY_PROMPT',
        severity: 'CRITICAL',
        field: `exercises[${idx}].prompt`,
        message: `Bài tập #${idx + 1} rỗng đề bài`,
      });
    }
    if (!ans) {
      issues.push({
        code: 'GRAMMAR_EX_EMPTY_ANSWER',
        severity: 'CRITICAL',
        field: `exercises[${idx}].correct_answer`,
        message: `Bài tập #${idx + 1} thiếu correct_answer`,
      });
    }
    if (!exp) {
      issues.push({
        code: 'GRAMMAR_EX_MISSING_EXPLANATION',
        severity: 'HIGH',
        field: `exercises[${idx}].explanation_vi`,
        message: `Bài tập #${idx + 1} thiếu giải thích tiếng Việt`,
      });
    }

    if (type === 'fill_blank' || type === 'error_correction') {
      if (type === 'fill_blank' && !/_{2,}|\[___\]|\(\.\.\.\)/.test(prompt)) {
        issues.push({
          code: 'GRAMMAR_EX_MISSING_BLANK',
          severity: 'HIGH',
          field: `exercises[${idx}].prompt`,
          message: `Bài tập điền từ #${idx + 1} thiếu chỗ trống "___" trong prompt`,
        });
      }
      if (opts.length < 2) {
        issues.push({
          code: 'GRAMMAR_EX_TOO_FEW_OPTIONS',
          severity: 'CRITICAL',
          field: `exercises[${idx}].options`,
          message: `Bài tập #${idx + 1} có ít hơn 2 lựa chọn`,
        });
      } else {
        const normOpts = opts.map((o) => normalizeSearchText(String(o ?? '')));
        const uniqueOpts = new Set(normOpts);
        if (uniqueOpts.size !== normOpts.length) {
          issues.push({
            code: 'GRAMMAR_EX_DUPLICATE_OPTIONS',
            severity: 'CRITICAL',
            field: `exercises[${idx}].options`,
            message: `Bài tập #${idx + 1} có 2 lựa chọn trùng hệt nhau: [${opts.join(' | ')}]`,
          });
        }
        if (ans && !normOpts.includes(normalizeSearchText(ans))) {
          issues.push({
            code: 'GRAMMAR_EX_ANSWER_NOT_IN_OPTIONS',
            severity: 'CRITICAL',
            field: `exercises[${idx}].correct_answer`,
            message: `Bài tập #${idx + 1}: đáp án đúng "${ans}" không nằm trong options [${opts.join(' | ')}]`,
          });
        }
      }
    } else if (type === 'sentence_order') {
      if (opts.length < 3) {
        issues.push({
          code: 'GRAMMAR_EX_ORDER_TOO_FEW_TOKENS',
          severity: 'CRITICAL',
          field: `exercises[${idx}].options`,
          message: `Bài tập sắp xếp câu #${idx + 1} có quá ít mảnh ghép (${opts.length})`,
        });
      }
    }
  });

  return issues;
}

async function main(): Promise<void> {
  const { supabaseUrl, serviceRoleKey } = loadEnvLocal();
  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  console.log('=== LinguaCore Reading & Grammar Full Audit ===');
  console.log('Đang tải 100% public.reading_passages & public.grammar_topics (phân trang)...');

  const [readingRows, grammarRows, readingProg, grammarProg] = await Promise.all([
    fetchAllPaginated<ReadingPassageRow>(async (from, to) => {
      const res = await supabase
        .from('reading_passages')
        .select('*')
        .order('cefr_level', { ascending: true })
        .order('slug', { ascending: true })
        .range(from, to);
      return { data: res.data as ReadingPassageRow[] | null, error: res.error };
    }),
    fetchAllPaginated<GrammarTopicRow>(async (from, to) => {
      const res = await supabase
        .from('grammar_topics')
        .select('*')
        .order('position', { ascending: true })
        .order('code', { ascending: true })
        .range(from, to);
      return { data: res.data as GrammarTopicRow[] | null, error: res.error };
    }),
    fetchAllPaginated<{ passage_id: string }>(async (from, to) => {
      const res = await supabase
        .from('user_reading_progress')
        .select('passage_id')
        .range(from, to);
      return { data: res.data as { passage_id: string }[] | null, error: res.error };
    }),
    fetchAllPaginated<{ topic_id: string }>(async (from, to) => {
      const res = await supabase
        .from('user_grammar_progress')
        .select('topic_id')
        .range(from, to);
      return { data: res.data as { topic_id: string }[] | null, error: res.error };
    }),
  ]);

  console.log(
    `Đã tải ${readingRows.length} bài đọc, ${grammarRows.length} chủ điểm ngữ pháp (${readingProg.length} reading progress, ${grammarProg.length} grammar progress).`
  );

  const readingProgressIds = new Set(readingProg.map((p) => p.passage_id));
  const grammarProgressIds = new Set(grammarProg.map((p) => p.topic_id));

  // Detect duplicate slugs/codes/positions
  const countMap = (vals: string[]) => {
    const m = new Map<string, number>();
    for (const v of vals) {
      const k = v.trim().toLowerCase();
      if (k) m.set(k, (m.get(k) ?? 0) + 1);
    }
    return new Set(
      Array.from(m.entries())
        .filter(([, c]) => c > 1)
        .map(([k]) => k)
    );
  };

  const dupReadingSlugs = countMap(readingRows.map((r) => r.slug ?? ''));
  const dupGrammarSlugs = countMap(grammarRows.map((g) => g.slug ?? ''));
  const dupGrammarCodes = countMap(grammarRows.map((g) => g.code ?? ''));
  const grammarSlugSet = new Set([
    ...grammarRows.map((g) => g.slug),
    ...RAW_GRAMMAR_CURRICULUM_ROWS.map((g) => g.slug),
  ]);

  const posCounts = new Map<number, number>();
  for (const g of grammarRows) {
    posCounts.set(g.position, (posCounts.get(g.position) ?? 0) + 1);
  }
  const dupGrammarPositions = new Set(
    Array.from(posCounts.entries())
      .filter(([, c]) => c > 1)
      .map(([p]) => p)
  );

  const readingIssuesList: ReadingAuditItem[] = [];
  const grammarIssuesList: GrammarAuditItem[] = [];

  const readingSev: Record<AuditSeverity, number> = { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0 };
  const grammarSev: Record<AuditSeverity, number> = { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0 };
  const readingCodeCounts = new Map<string, { severity: AuditSeverity; count: number }>();
  const grammarCodeCounts = new Map<string, { severity: AuditSeverity; count: number }>();
  const readingByLevel: Record<string, { total: number; flagged: number; critical: number; high: number }> = {};
  const grammarByLevel: Record<string, { total: number; flagged: number; critical: number; high: number }> = {};

  for (const lvl of ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']) {
    readingByLevel[lvl] = { total: 0, flagged: 0, critical: 0, high: 0 };
    grammarByLevel[lvl] = { total: 0, flagged: 0, critical: 0, high: 0 };
  }

  for (const r of readingRows) {
    const lvlBucket = readingByLevel[r.cefr_level] ?? { total: 0, flagged: 0, critical: 0, high: 0 };
    lvlBucket.total += 1;
    readingByLevel[r.cefr_level] = lvlBucket;

    const issues = auditReadingPassage(r, dupReadingSlugs, grammarSlugSet);
    if (issues.length > 0) {
      lvlBucket.flagged += 1;
      for (const i of issues) {
        readingSev[i.severity] += 1;
        if (i.severity === 'CRITICAL') lvlBucket.critical += 1;
        if (i.severity === 'HIGH') lvlBucket.high += 1;
        const prev = readingCodeCounts.get(i.code);
        readingCodeCounts.set(i.code, { severity: i.severity, count: (prev?.count ?? 0) + 1 });
      }
      readingIssuesList.push({
        id: r.id,
        slug: r.slug,
        title: r.title,
        cefr_level: r.cefr_level,
        category: r.category,
        has_user_progress: readingProgressIds.has(r.id),
        highest_severity: highestSeverity(issues),
        issues,
      });
    }
  }

  for (const g of grammarRows) {
    const lvlBucket = grammarByLevel[g.cefr_level] ?? { total: 0, flagged: 0, critical: 0, high: 0 };
    lvlBucket.total += 1;
    grammarByLevel[g.cefr_level] = lvlBucket;

    const issues = auditGrammarTopic(g, dupGrammarSlugs, dupGrammarCodes, dupGrammarPositions);
    if (issues.length > 0) {
      lvlBucket.flagged += 1;
      for (const i of issues) {
        grammarSev[i.severity] += 1;
        if (i.severity === 'CRITICAL') lvlBucket.critical += 1;
        if (i.severity === 'HIGH') lvlBucket.high += 1;
        const prev = grammarCodeCounts.get(i.code);
        grammarCodeCounts.set(i.code, { severity: i.severity, count: (prev?.count ?? 0) + 1 });
      }
      grammarIssuesList.push({
        id: g.id,
        code: g.code,
        slug: g.slug,
        title_en: g.title_en,
        title_vi: g.title_vi,
        cefr_level: g.cefr_level,
        position: g.position,
        has_user_progress: grammarProgressIds.has(g.id),
        highest_severity: highestSeverity(issues),
        issues,
      });
    }
  }

  const reportsDir = path.resolve(process.cwd(), 'reports');
  fs.mkdirSync(reportsDir, { recursive: true });

  fs.writeFileSync(
    path.join(reportsDir, 'reading-issues.json'),
    JSON.stringify(
      {
        audited_at: new Date().toISOString(),
        total_passages: readingRows.length,
        flagged_passages: readingIssuesList.length,
        severity_counts: readingSev,
        items: readingIssuesList,
      },
      null,
      2
    ),
    'utf-8'
  );

  fs.writeFileSync(
    path.join(reportsDir, 'grammar-issues.json'),
    JSON.stringify(
      {
        audited_at: new Date().toISOString(),
        total_topics: grammarRows.length,
        flagged_topics: grammarIssuesList.length,
        severity_counts: grammarSev,
        items: grammarIssuesList,
      },
      null,
      2
    ),
    'utf-8'
  );

  const sortCodes = (m: Map<string, { severity: AuditSeverity; count: number }>) =>
    Array.from(m.entries()).sort(
      (a, b) =>
        SEVERITY_RANK[b[1].severity] - SEVERITY_RANK[a[1].severity] ||
        b[1].count - a[1].count
    );

  const mdLines: string[] = [
    '# Báo Cáo Kiểm Định Toàn Diện Bài Đọc & Kho Ngữ Pháp',
    '',
    `- **Thời điểm kiểm định:** ${new Date().toISOString()}`,
    `- **Tổng số bài đọc (\`public.reading_passages\`):** ${readingRows.length} (có cảnh báo: ${readingIssuesList.length})`,
    `- **Tổng số chủ điểm ngữ pháp (\`public.grammar_topics\`):** ${grammarRows.length} (có cảnh báo: ${grammarIssuesList.length})`,
    '',
    '## 1. Tổng Hợp Mức Độ Lỗi Theo Bảng',
    '',
    '| Bảng dữ liệu | Tổng bản ghi | Bản ghi có cảnh báo | CRITICAL | HIGH | MEDIUM | LOW |',
    '|---|---:|---:|---:|---:|---:|---:|',
    `| \`reading_passages\` | ${readingRows.length} | ${readingIssuesList.length} | **${readingSev.CRITICAL}** | **${readingSev.HIGH}** | ${readingSev.MEDIUM} | ${readingSev.LOW} |`,
    `| \`grammar_topics\` | ${grammarRows.length} | ${grammarIssuesList.length} | **${grammarSev.CRITICAL}** | **${grammarSev.HIGH}** | ${grammarSev.MEDIUM} | ${grammarSev.LOW} |`,
    '',
    '## 2. Phân Bổ Theo Cấp Độ CEFR (A1–C2)',
    '',
    '| Cấp độ | Bài đọc (Lỗi / Tổng) | Reading CRIT / HIGH | Ngữ pháp (Lỗi / Tổng) | Grammar CRIT / HIGH |',
    '|---|---|---|---|---|',
    ...['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].map((lvl) => {
      const r = readingByLevel[lvl]!;
      const g = grammarByLevel[lvl]!;
      return `| **${lvl}** | ${r.flagged} / ${r.total} | ${r.critical} / ${r.high} | ${g.flagged} / ${g.total} | ${g.critical} / ${g.high} |`;
    }),
    '',
    '## 3. Chi Tiết Mã Lỗi `public.reading_passages`',
    '',
    ...(readingCodeCounts.size === 0
      ? ['Không phát hiện lỗi nào trên `reading_passages`.']
      : [
          '| Mã lỗi | Mức độ | Số lượng |',
          '|---|---|---:|',
          ...sortCodes(readingCodeCounts).map(
            ([code, info]) => `| \`${code}\` | ${info.severity} | ${info.count} |`
          ),
        ]),
    '',
    '## 4. Chi Tiết Mã Lỗi `public.grammar_topics`',
    '',
    ...(grammarCodeCounts.size === 0
      ? ['Không phát hiện lỗi nào trên `grammar_topics`.']
      : [
          '| Mã lỗi | Mức độ | Số lượng |',
          '|---|---|---:|',
          ...sortCodes(grammarCodeCounts).map(
            ([code, info]) => `| \`${code}\` | ${info.severity} | ${info.count} |`
          ),
        ]),
    '',
  ];

  const summaryPath = path.join(reportsDir, 'content-audit-summary.md');
  fs.writeFileSync(summaryPath, mdLines.join('\n'), 'utf-8');

  console.log('\n=== KẾT QUẢ KIỂM ĐỊNH READING ===');
  console.log(readingSev);
  for (const [code, info] of sortCodes(readingCodeCounts)) {
    console.log(`  - [${info.severity.padEnd(8)}] ${code.padEnd(38)}: ${info.count}`);
  }

  console.log('\n=== KẾT QUẢ KIỂM ĐỊNH GRAMMAR ===');
  console.log(grammarSev);
  for (const [code, info] of sortCodes(grammarCodeCounts)) {
    console.log(`  - [${info.severity.padEnd(8)}] ${code.padEnd(38)}: ${info.count}`);
  }

  console.log(`\n✔ Báo cáo tổng hợp: ${summaryPath}`);
  console.log(`✔ Chi tiết reading: ${path.join(reportsDir, 'reading-issues.json')}`);
  console.log(`✔ Chi tiết grammar: ${path.join(reportsDir, 'grammar-issues.json')}`);
}

main().catch((err) => {
  console.error('✖ Kiểm định thất bại:', err instanceof Error ? err.message : err);
  process.exit(1);
});
