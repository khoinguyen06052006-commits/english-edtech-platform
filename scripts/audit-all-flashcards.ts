import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { fetchAllPaginated, loadEnvLocal } from './backup-flashcards';
import {
  AuditSeverity,
  CardQualityIssue,
  DictCacheEntry,
  validateFlashcardQuality,
} from '../src/domain/vocabulary/card-quality-validator';

interface DeckRow {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  goal: string;
  topic: string;
  cefr_level: string;
  cards_count: number;
  is_public: boolean;
}

interface CardRow {
  id: string;
  deck_id: string;
  front_text: string;
  back_text: string;
  part_of_speech: string | null;
  ipa: string | null;
  example_sentence: string | null;
  example_translation: string | null;
  synonyms: string[] | null;
  usage_note: string | null;
  position: number;
  created_at: string;
}

interface AuditedCardReport {
  card_id: string;
  deck_id: string;
  deck_slug: string;
  deck_title: string;
  deck_cefr: string;
  has_user_progress: boolean;
  progress_count: number;
  card: {
    front_text: string;
    back_text: string;
    part_of_speech: string | null;
    ipa: string | null;
    example_sentence: string | null;
    example_translation: string | null;
    synonyms: string[];
    usage_note: string | null;
    position: number;
  };
  highest_severity: AuditSeverity;
  issues: CardQualityIssue[];
}

const SEVERITY_RANK: Record<AuditSeverity, number> = {
  CRITICAL: 4,
  HIGH: 3,
  MEDIUM: 2,
  LOW: 1,
};

function sanitizeSlugForFilename(slug: string): string {
  return slug.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120) || 'unknown-deck';
}

function loadDictCache(): Record<string, DictCacheEntry> {
  const cachePath = path.resolve(process.cwd(), 'reports', 'dict-cache.json');
  if (!fs.existsSync(cachePath)) return {};
  try {
    return JSON.parse(fs.readFileSync(cachePath, 'utf-8')) as Record<
      string,
      DictCacheEntry
    >;
  } catch {
    return {};
  }
}

async function main(): Promise<void> {
  const { supabaseUrl, serviceRoleKey } = loadEnvLocal();
  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  console.log('=== LinguaCore 12-Rule Full Flashcard Audit ===');
  console.log('Đang tải 100% decks, cards và user_card_progress từ Supabase...');

  const [decks, cards, progressRows] = await Promise.all([
    fetchAllPaginated<DeckRow>(async (from, to) => {
      const res = await supabase
        .from('decks')
        .select('id, slug, title, description, goal, topic, cefr_level, cards_count, is_public')
        .order('slug', { ascending: true })
        .range(from, to);
      return { data: res.data as DeckRow[] | null, error: res.error };
    }),
    fetchAllPaginated<CardRow>(async (from, to) => {
      const res = await supabase
        .from('cards')
        .select(
          'id, deck_id, front_text, back_text, part_of_speech, ipa, example_sentence, example_translation, synonyms, usage_note, position, created_at'
        )
        .order('deck_id', { ascending: true })
        .order('position', { ascending: true })
        .order('id', { ascending: true })
        .range(from, to);
      return { data: res.data as CardRow[] | null, error: res.error };
    }),
    fetchAllPaginated<{ card_id: string }>(async (from, to) => {
      const res = await supabase
        .from('user_card_progress')
        .select('card_id')
        .range(from, to);
      return { data: res.data as { card_id: string }[] | null, error: res.error };
    }),
  ]);

  const dictCache = loadDictCache();
  const dictCacheSize = Object.keys(dictCache).length;
  console.log(
    `Đã tải ${decks.length} decks, ${cards.length} cards, ${progressRows.length} bản ghi tiến trình (dict-cache: ${dictCacheSize} từ).`
  );

  const progressCountByCard = new Map<string, number>();
  for (const row of progressRows) {
    progressCountByCard.set(
      row.card_id,
      (progressCountByCard.get(row.card_id) ?? 0) + 1
    );
  }

  const deckById = new Map<string, DeckRow>();
  for (const d of decks) deckById.set(d.id, d);

  const cardsByDeck = new Map<string, CardRow[]>();
  const globalWordToDecks = new Map<string, Set<string>>();

  for (const c of cards) {
    const list = cardsByDeck.get(c.deck_id) ?? [];
    list.push(c);
    cardsByDeck.set(c.deck_id, list);

    const key = (c.front_text ?? '').trim().toLowerCase();
    if (key) {
      const deckSlug = deckById.get(c.deck_id)?.slug ?? c.deck_id;
      const set = globalWordToDecks.get(key) ?? new Set<string>();
      set.add(deckSlug);
      globalWordToDecks.set(key, set);
    }
  }

  // Output directories
  const reportsDir = path.resolve(process.cwd(), 'reports');
  const perDeckDir = path.join(reportsDir, 'flashcard-issues-by-deck');
  fs.mkdirSync(perDeckDir, { recursive: true });
  // Clean old per-deck issue JSON files so stale decks don't linger after fixes
  for (const file of fs.readdirSync(perDeckDir)) {
    if (file.endsWith('.json')) {
      fs.unlinkSync(path.join(perDeckDir, file));
    }
  }

  const severityCounts: Record<AuditSeverity, number> = {
    CRITICAL: 0,
    HIGH: 0,
    MEDIUM: 0,
    LOW: 0,
  };
  const issueCodeCounts = new Map<string, { count: number; severity: AuditSeverity }>();
  const deckSummaries: Array<{
    deck_id: string;
    slug: string;
    title: string;
    cefr_level: string;
    db_cards_count: number;
    actual_cards_count: number;
    deck_issues: CardQualityIssue[];
    cards_with_issues: number;
    critical: number;
    high: number;
    medium: number;
    low: number;
    total_issues: number;
  }> = [];

  let totalCardsWithIssues = 0;
  let totalCriticalCards = 0;
  let totalDuplicateGroups = 0;

  for (const deck of decks) {
    const deckCards = cardsByDeck.get(deck.id) ?? [];
    const deckLevelIssues: CardQualityIssue[] = [];

    // Deck-level check: cards_count mismatch
    if (deck.cards_count !== deckCards.length) {
      const issue: CardQualityIssue = {
        code: 'DECK_COUNT_MISMATCH',
        ruleGroup: 1,
        severity: 'CRITICAL',
        field: 'deck',
        message: `decks.cards_count = ${deck.cards_count} lệch với số thẻ thực tế = ${deckCards.length}`,
      };
      deckLevelIssues.push(issue);
      severityCounts.CRITICAL += 1;
      const prev = issueCodeCounts.get(issue.code);
      issueCodeCounts.set(issue.code, {
        count: (prev?.count ?? 0) + 1,
        severity: 'CRITICAL',
      });
    }

    // Check duplicates within deck
    const frontGroups = new Map<string, CardRow[]>();
    for (const c of deckCards) {
      const key = (c.front_text ?? '').trim().toLowerCase();
      if (!key) continue;
      const group = frontGroups.get(key) ?? [];
      group.push(c);
      frontGroups.set(key, group);
    }

    const duplicateCardIds = new Set<string>();
    for (const [, group] of Array.from(frontGroups.entries())) {
      if (group.length > 1) {
        totalDuplicateGroups += 1;
        for (const c of group) duplicateCardIds.add(c.id);
      }
    }

    // Check position sequence (negative, duplicate, non-contiguous)
    const seenPositions = new Set<number>();
    let hasPositionAnomaly = false;
    const sortedPos = deckCards.map((c) => c.position);
    for (let i = 0; i < sortedPos.length; i += 1) {
      const p = sortedPos[i]!;
      if (p < 0 || seenPositions.has(p)) {
        hasPositionAnomaly = true;
        break;
      }
      seenPositions.add(p);
    }
    if (!hasPositionAnomaly && sortedPos.length > 0) {
      const minP = Math.min(...sortedPos);
      const maxP = Math.max(...sortedPos);
      const expectedSpan = sortedPos.length - 1;
      if (!((minP === 0 || minP === 1) && maxP - minP === expectedSpan)) {
        hasPositionAnomaly = true;
      }
    }
    if (hasPositionAnomaly) {
      const issue: CardQualityIssue = {
        code: 'POSITION_SEQUENCE_ANOMALY',
        ruleGroup: 1,
        severity: 'LOW',
        field: 'position',
        message: `Thứ tự position trong deck không liên tục hoặc bị trùng/âm`,
      };
      deckLevelIssues.push(issue);
      severityCounts.LOW += 1;
      const prev = issueCodeCounts.get(issue.code);
      issueCodeCounts.set(issue.code, {
        count: (prev?.count ?? 0) + 1,
        severity: 'LOW',
      });
    }

    const auditedCards: AuditedCardReport[] = [];
    let deckCrit = deckLevelIssues.filter((i) => i.severity === 'CRITICAL').length;
    let deckHigh = deckLevelIssues.filter((i) => i.severity === 'HIGH').length;
    let deckMed = deckLevelIssues.filter((i) => i.severity === 'MEDIUM').length;
    let deckLow = deckLevelIssues.filter((i) => i.severity === 'LOW').length;

    for (const c of deckCards) {
      const frontLower = (c.front_text ?? '').trim().toLowerCase();
      const dictEntry = dictCache[frontLower] ?? null;

      const cardIssues = validateFlashcardQuality(
        {
          id: c.id,
          front_text: c.front_text,
          back_text: c.back_text,
          part_of_speech: c.part_of_speech,
          ipa: c.ipa,
          example_sentence: c.example_sentence,
          example_translation: c.example_translation,
          synonyms: c.synonyms,
          usage_note: c.usage_note,
          position: c.position,
        },
        {
          slug: deck.slug,
          title: deck.title,
          topic: deck.topic,
          cefr_level: deck.cefr_level,
          goal: deck.goal,
        },
        dictEntry
      );

      if (duplicateCardIds.has(c.id)) {
        cardIssues.unshift({
          code: 'DUPLICATE_IN_DECK',
          ruleGroup: 1,
          severity: 'CRITICAL',
          field: 'front_text',
          message: `Trùng lặp từ "${c.front_text}" trong cùng deck "${deck.slug}"`,
        });
      }

      if (cardIssues.length > 0) {
        totalCardsWithIssues += 1;
        let highest: AuditSeverity = 'LOW';
        for (const iss of cardIssues) {
          severityCounts[iss.severity] += 1;
          const prev = issueCodeCounts.get(iss.code);
          issueCodeCounts.set(iss.code, {
            count: (prev?.count ?? 0) + 1,
            severity: iss.severity,
          });
          if (SEVERITY_RANK[iss.severity] > SEVERITY_RANK[highest]) {
            highest = iss.severity;
          }
          if (iss.severity === 'CRITICAL') deckCrit += 1;
          else if (iss.severity === 'HIGH') deckHigh += 1;
          else if (iss.severity === 'MEDIUM') deckMed += 1;
          else deckLow += 1;
        }
        if (highest === 'CRITICAL') totalCriticalCards += 1;

        const progCount = progressCountByCard.get(c.id) ?? 0;
        auditedCards.push({
          card_id: c.id,
          deck_id: deck.id,
          deck_slug: deck.slug,
          deck_title: deck.title,
          deck_cefr: deck.cefr_level,
          has_user_progress: progCount > 0,
          progress_count: progCount,
          card: {
            front_text: c.front_text,
            back_text: c.back_text,
            part_of_speech: c.part_of_speech,
            ipa: c.ipa,
            example_sentence: c.example_sentence,
            example_translation: c.example_translation,
            synonyms: Array.isArray(c.synonyms) ? c.synonyms : [],
            usage_note: c.usage_note,
            position: c.position,
          },
          highest_severity: highest,
          issues: cardIssues,
        });
      }
    }

    const totalIssues = deckCrit + deckHigh + deckMed + deckLow;
    deckSummaries.push({
      deck_id: deck.id,
      slug: deck.slug,
      title: deck.title,
      cefr_level: deck.cefr_level,
      db_cards_count: deck.cards_count,
      actual_cards_count: deckCards.length,
      deck_issues: deckLevelIssues,
      cards_with_issues: auditedCards.length,
      critical: deckCrit,
      high: deckHigh,
      medium: deckMed,
      low: deckLow,
      total_issues: totalIssues,
    });

    if (auditedCards.length > 0 || deckLevelIssues.length > 0) {
      const deckOut = path.join(
        perDeckDir,
        `${sanitizeSlugForFilename(deck.slug)}.json`
      );
      fs.writeFileSync(
        deckOut,
        JSON.stringify(
          {
            deck: {
              id: deck.id,
              slug: deck.slug,
              title: deck.title,
              topic: deck.topic,
              cefr_level: deck.cefr_level,
              db_cards_count: deck.cards_count,
              actual_cards_count: deckCards.length,
            },
            deck_issues: deckLevelIssues,
            cards_with_issues: auditedCards,
          },
          null,
          2
        ),
        'utf-8'
      );
    }
  }

  // Cross-deck heavy overlap check (words appearing in >= 4 different decks)
  const crossDeckHeavy = Array.from(globalWordToDecks.entries())
    .filter(([, set]) => set.size >= 4)
    .sort((a, b) => b[1].size - a[1].size)
    .slice(0, 30);

  // Sort decks from most severe / most issues down
  deckSummaries.sort(
    (a, b) =>
      b.critical - a.critical ||
      b.high - a.high ||
      b.total_issues - a.total_issues ||
      a.slug.localeCompare(b.slug)
  );

  const sortedCodes = Array.from(issueCodeCounts.entries()).sort(
    (a, b) =>
      SEVERITY_RANK[b[1].severity] - SEVERITY_RANK[a[1].severity] ||
      b[1].count - a[1].count
  );

  const mdLines: string[] = [
    '# Báo Cáo Kiểm Định Toàn Diện 100% Flashcards (12 Tiêu Chí)',
    '',
    `- **Thời điểm kiểm định:** ${new Date().toISOString()}`,
    `- **Tổng số bộ thẻ (decks):** ${decks.length}`,
    `- **Tổng số thẻ (cards):** ${cards.length}`,
    `- **Số bản ghi tiến trình học (\`user_card_progress\`):** ${progressRows.length}`,
    `- **Số thẻ có ít nhất 1 cảnh báo:** ${totalCardsWithIssues} / ${cards.length} (${((totalCardsWithIssues / Math.max(1, cards.length)) * 100).toFixed(2)}%)`,
    `- **Số thẻ mức CRITICAL:** ${totalCriticalCards}`,
    `- **Nhóm trùng lặp \`front_text\` trong cùng deck:** ${totalDuplicateGroups}`,
    '',
    '## Tổng Hợp Theo Mức Độ Nghiêm Trọng',
    '',
    '| Mức độ | Tổng số lỗi |',
    '|---|---:|',
    `| CRITICAL | **${severityCounts.CRITICAL}** |`,
    `| HIGH | **${severityCounts.HIGH}** |`,
    `| MEDIUM | **${severityCounts.MEDIUM}** |`,
    `| LOW | **${severityCounts.LOW}** |`,
    '',
    '## Chi Tiết Theo Mã Lỗi',
    '',
    '| Mã lỗi | Mức độ | Số lượng |',
    '|---|---|---:|',
    ...sortedCodes.map(
      ([code, info]) => `| \`${code}\` | ${info.severity} | ${info.count} |`
    ),
    '',
    '## Top Từ Xuất Hiện Ở Nhiều Deck (Kiểm Tra Chéo >= 4 Decks)',
    '',
    ...(crossDeckHeavy.length === 0
      ? ['Không có từ nào lặp ở >= 4 deck khác nhau.']
      : [
          '| Từ (`front_text`) | Số deck | Danh sách deck (tối đa 5) |',
          '|---|---:|---|',
          ...crossDeckHeavy.map(
            ([w, set]) =>
              `| \`${w}\` | ${set.size} | ${Array.from(set).slice(0, 5).join(', ')} |`
          ),
        ]),
    '',
    '## Bảng Chi Tiết Theo Từng Deck (Sắp Xếp Từ Nhiều Lỗi Nhất Xuống Ít Nhất)',
    '',
    '| # | Deck Slug | Cấp độ | Thẻ | Thẻ lỗi | CRITICAL | HIGH | MEDIUM | LOW | Tổng lỗi |',
    '|---:|---|---|---:|---:|---:|---:|---:|---:|---:|',
    ...deckSummaries.map(
      (d, idx) =>
        `| ${idx + 1} | \`${d.slug}\` | ${d.cefr_level} | ${d.actual_cards_count} | ${d.cards_with_issues} | ${d.critical} | ${d.high} | ${d.medium} | ${d.low} | ${d.total_issues} |`
    ),
    '',
  ];

  const summaryPath = path.join(reportsDir, 'flashcard-audit-summary.md');
  fs.writeFileSync(summaryPath, mdLines.join('\n'), 'utf-8');

  // Also write machine-readable stats snapshot for Before/After comparison
  fs.writeFileSync(
    path.join(reportsDir, 'flashcard-audit-stats.json'),
    JSON.stringify(
      {
        timestamp: new Date().toISOString(),
        total_decks: decks.length,
        total_cards: cards.length,
        total_cards_with_issues: totalCardsWithIssues,
        total_critical_cards: totalCriticalCards,
        total_duplicate_groups: totalDuplicateGroups,
        severity_counts: severityCounts,
        issue_codes: Object.fromEntries(sortedCodes),
      },
      null,
      2
    ),
    'utf-8'
  );

  console.log('\n=== KẾT QUẢ KIỂM ĐỊNH ===');
  console.log(`CRITICAL : ${severityCounts.CRITICAL}`);
  console.log(`HIGH     : ${severityCounts.HIGH}`);
  console.log(`MEDIUM   : ${severityCounts.MEDIUM}`);
  console.log(`LOW      : ${severityCounts.LOW}`);
  console.log(`Thẻ có lỗi: ${totalCardsWithIssues} / ${cards.length}`);
  console.log('\nTop mã lỗi:');
  for (const [code, info] of sortedCodes.slice(0, 20)) {
    console.log(`  - [${info.severity.padEnd(8)}] ${code.padEnd(32)}: ${info.count}`);
  }
  console.log(`\n✔ Báo cáo tổng hợp: ${summaryPath}`);
  console.log(`✔ Chi tiết từng deck: ${perDeckDir}`);
}

main().catch((err) => {
  console.error('✖ Kiểm định thất bại:', err instanceof Error ? err.message : err);
  process.exit(1);
});
