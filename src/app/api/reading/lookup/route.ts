import { NextResponse } from 'next/server';
import { PartOfSpeech } from '@/core/entities/flashcard.entity';
import { ReadingVocabularyNote } from '@/core/entities/reading.entity';
import { normalizePartOfSpeechTag } from '@/core/services/vocab-sanitization.service';
import { isSupabaseConfigured } from '@/infrastructure/supabase/config';
import { requireApiUser } from '@/infrastructure/supabase/require-auth';
import { createSupabaseServerClient } from '@/infrastructure/supabase/server';

interface FreeDictionaryMeaning {
  partOfSpeech?: string;
  synonyms?: string[];
  definitions?: Array<{
    definition?: string;
    example?: string;
    synonyms?: string[];
  }>;
}

interface FreeDictionaryEntry {
  word?: string;
  phonetic?: string;
  phonetics?: Array<{ text?: string }>;
  meanings?: FreeDictionaryMeaning[];
}

export async function GET(request: Request) {
  const auth = await requireApiUser();
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const rawWord = (searchParams.get('word') ?? '').trim();
  const cleanWord = rawWord
    .replace(/[’‘]/g, "'")
    .replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, '')
    .toLowerCase();

  if (!cleanWord || cleanWord.length > 48) {
    return NextResponse.json({ note: null }, { status: 400 });
  }

  // 1. Check our rich Supabase `cards` vocabulary bank first (has exact bilingual Vietnamese meanings!)
  if (isSupabaseConfigured()) {
    try {
      const supabase = createSupabaseServerClient();
      const candidates = Array.from(
        new Set([
          cleanWord,
          cleanWord.endsWith('s') && cleanWord.length > 3
            ? cleanWord.slice(0, -1)
            : cleanWord,
          cleanWord.endsWith('ed') && cleanWord.length > 4
            ? cleanWord.slice(0, -2)
            : cleanWord,
          cleanWord.endsWith('ing') && cleanWord.length > 5
            ? cleanWord.slice(0, -3)
            : cleanWord,
        ])
      );

      const { data: cards } = await supabase
        .from('cards')
        .select(
          'front_text, back_text, part_of_speech, ipa, example_sentence, example_translation, synonyms'
        )
        .in('front_text', candidates)
        .limit(3);

      const best =
        cards?.find((c) => c.front_text.toLowerCase() === cleanWord) ?? cards?.[0];

      if (best) {
        const note: ReadingVocabularyNote = {
          word: rawWord,
          lemma: best.front_text.toLowerCase(),
          ipa: best.ipa ?? `/${cleanWord}/`,
          part_of_speech: normalizePartOfSpeechTag(
            best.part_of_speech,
            best.front_text
          ) as PartOfSpeech,
          meaning_vi: best.back_text,
          context_meaning_vi: best.back_text,
          example_en: best.example_sentence ?? '',
          example_vi: best.example_translation ?? '',
          synonyms: Array.isArray(best.synonyms) ? best.synonyms.slice(0, 4) : [],
        };
        return NextResponse.json({ note, source: 'supabase_cards' });
      }
    } catch {
      // Non-blocking fallback to Free Dictionary API
    }
  }

  // 2. Fallback to Free Dictionary API for accurate IPA, POS, and English definition
  try {
    const res = await fetch(
      `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(cleanWord)}`,
      { next: { revalidate: 86400 } }
    );
    if (!res.ok) {
      return NextResponse.json({ note: null, source: 'none' });
    }
    const entries = (await res.json()) as FreeDictionaryEntry[];
    const first = entries[0];
    if (!first) {
      return NextResponse.json({ note: null, source: 'none' });
    }

    const ipa =
      first.phonetic ||
      first.phonetics?.find((p) => p.text)?.text ||
      `/${cleanWord}/`;
    const firstMeaning = first.meanings?.[0];
    const firstDef = firstMeaning?.definitions?.[0];
    const synonyms = Array.from(
      new Set([
        ...(firstMeaning?.synonyms ?? []),
        ...(firstDef?.synonyms ?? []),
      ])
    ).slice(0, 4);

    const note: ReadingVocabularyNote = {
      word: rawWord,
      lemma: (first.word ?? cleanWord).toLowerCase(),
      ipa,
      part_of_speech: normalizePartOfSpeechTag(
        firstMeaning?.partOfSpeech,
        cleanWord
      ),
      meaning_vi: firstDef?.definition ?? 'Tra từ điển tiếng Anh',
      context_meaning_vi: firstDef?.definition ?? 'Chưa có chú giải ngữ cảnh cụ thể cho từ này.',
      example_en: firstDef?.example ?? '',
      example_vi: '',
      synonyms,
    };

    return NextResponse.json({ note, source: 'dictionary_api' });
  } catch {
    return NextResponse.json({ note: null, source: 'none' });
  }
}
