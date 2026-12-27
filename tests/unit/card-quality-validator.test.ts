import { describe, expect, it } from 'vitest';
import {
  CardAuditInput,
  validateFlashcardQuality,
} from '@/domain/vocabulary/card-quality-validator';

const VALID_CARD: CardAuditInput = {
  front_text: 'reliable',
  back_text: 'đáng tin cậy, ổn định',
  part_of_speech: 'adjective',
  ipa: '/rɪˈlaɪ.ə.bəl/',
  example_sentence: 'This morning train is always reliable in heavy rain.',
  example_translation: 'Chuyến tàu sáng này luôn đáng tin cậy khi trời mưa lớn.',
  synonyms: ['dependable', 'trustworthy'],
  usage_note: 'Dùng cho người giữ lời hoặc dịch vụ hoạt động ổn định.',
};

describe('Flashcard Quality Validator (card-quality-validator.ts)', () => {
  it('passes a clean, well-formed bilingual flashcard with zero issues', () => {
    const issues = validateFlashcardQuality(VALID_CARD);
    expect(issues).toEqual([]);
  });

  it('detects missing IPA and malformed IPA without surrounding slashes', () => {
    const missingIpaIssues = validateFlashcardQuality({
      ...VALID_CARD,
      ipa: '',
    });
    expect(missingIpaIssues.some((i) => i.code === 'MISSING_IPA')).toBe(true);

    const noSlashIssues = validateFlashcardQuality({
      ...VALID_CARD,
      ipa: 'rɪˈlaɪ.ə.bəl',
    });
    expect(noSlashIssues.some((i) => i.code === 'IPA_MISSING_SLASHES')).toBe(
      true
    );
  });

  it('detects missing, non-canonical, or mismatched part_of_speech', () => {
    const missingPos = validateFlashcardQuality({
      ...VALID_CARD,
      part_of_speech: '',
    });
    expect(missingPos.some((i) => i.code === 'MISSING_POS')).toBe(true);

    const nonCanonicalPos = validateFlashcardQuality({
      ...VALID_CARD,
      part_of_speech: 'adj.',
    });
    expect(nonCanonicalPos.some((i) => i.code === 'NON_CANONICAL_POS')).toBe(
      true
    );

    const mismatchedPos = validateFlashcardQuality({
      front_text: 'book',
      back_text: 'đặt phòng, đặt vé trước',
      part_of_speech: 'noun',
      ipa: '/bʊk/',
      example_sentence: 'We should book our hotel room before Friday.',
      example_translation: 'Chúng ta nên đặt phòng khách sạn trước thứ Sáu.',
      synonyms: ['reserve'],
    });
    expect(mismatchedPos.some((i) => i.code === 'POS_MEANING_MISMATCH')).toBe(
      true
    );
  });

  it('detects example sentences missing the target word', () => {
    const issues = validateFlashcardQuality({
      ...VALID_CARD,
      example_sentence: 'She arrives at the office early every morning.',
      example_translation: 'Cô ấy đến văn phòng sớm mỗi sáng.',
    });
    expect(issues.some((i) => i.code === 'EXAMPLE_EN_MISSING_WORD')).toBe(true);
  });

  it('detects dirty synonyms (self-reference, comma-joined, duplicates, Vietnamese)', () => {
    const issues = validateFlashcardQuality({
      ...VALID_CARD,
      synonyms: [
        'reliable',
        'dependable, steady',
        'trustworthy',
        'trustworthy',
        'đáng tin',
      ],
    });

    const codes = new Set(issues.map((i) => i.code));
    expect(codes.has('SYNONYM_CONTAINS_SELF')).toBe(true);
    expect(codes.has('SYNONYM_COMMA_JOINED')).toBe(true);
    expect(codes.has('SYNONYM_DUPLICATE')).toBe(true);
    expect(codes.has('SYNONYM_HAS_VIETNAMESE')).toBe(true);
  });
});
