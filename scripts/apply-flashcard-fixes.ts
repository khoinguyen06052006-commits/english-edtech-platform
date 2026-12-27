import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { fetchAllPaginated, loadEnvLocal } from './backup-flashcards';

export interface CardMutableFields {
  front_text: string;
  back_text: string;
  part_of_speech: string | null;
  ipa: string | null;
  example_sentence: string | null;
  example_translation: string | null;
  synonyms: string[];
  usage_note: string | null;
  position: number;
}

export interface CardFixEntry {
  card_id: string;
  deck_id: string;
  deck_slug: string;
  action: 'update' | 'delete_duplicate';
  keep_card_id?: string;
  before: Partial<CardMutableFields>;
  after: Partial<CardMutableFields>;
  reasons: string[];
}

export interface FlashcardFixesFile {
  generated_at: string;
  summary: {
    total_updates: number;
    total_duplicate_deletes: number;
  };
  fixes: Record<string, CardFixEntry>;
}

const MUTABLE_KEYS: Array<keyof CardMutableFields> = [
  'front_text',
  'back_text',
  'part_of_speech',
  'ipa',
  'example_sentence',
  'example_translation',
  'synonyms',
  'usage_note',
  'position',
];

function formatVal(val: unknown): string {
  if (val === null || val === undefined) return '*(trống)*';
  if (Array.isArray(val)) {
    return val.length === 0 ? '`[]`' : `\`[${val.join(', ')}]\``;
  }
  return String(val).replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
}

function valuesDiffer(a: unknown, b: unknown): boolean {
  if (Array.isArray(a) || Array.isArray(b)) {
    const arrA = Array.isArray(a) ? a : [];
    const arrB = Array.isArray(b) ? b : [];
    if (arrA.length !== arrB.length) return true;
    return arrA.some((v, idx) => v !== arrB[idx]);
  }
  return (a ?? null) !== (b ?? null);
}

async function runRollback(backupPath: string): Promise<void> {
  const resolved = path.resolve(process.cwd(), backupPath);
  if (!fs.existsSync(resolved)) {
    throw new Error(`Không tìm thấy file backup: ${resolved}`);
  }

  const raw = JSON.parse(fs.readFileSync(resolved, 'utf-8')) as {
    meta?: { created_at?: string; total_decks?: number; total_cards?: number };
    decks?: Array<Record<string, unknown>>;
    cards?: Array<Record<string, unknown>>;
  };

  if (!Array.isArray(raw.cards) || !Array.isArray(raw.decks)) {
    throw new Error('File backup không đúng cấu trúc (thiếu mảng decks hoặc cards).');
  }

  const { supabaseUrl, serviceRoleKey } = loadEnvLocal();
  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  console.log(`=== ROLLBACK từ ${resolved} ===`);
  console.log(
    `Khôi phục ${raw.cards.length} thẻ và đối soát ${raw.decks.length} bộ thẻ...`
  );

  const batchSize = 100;
  let restoredCards = 0;
  for (let i = 0; i < raw.cards.length; i += batchSize) {
    const batch = raw.cards.slice(i, i + batchSize);
    const { error } = await supabase
      .from('cards')
      .upsert(batch, { onConflict: 'id' });
    if (error) {
      throw new Error(`Lỗi khôi phục cards tại lô ${i}: ${error.message}`);
    }
    restoredCards += batch.length;
    if (restoredCards % 1000 === 0 || restoredCards === raw.cards.length) {
      console.log(`  Đã khôi phục ${restoredCards}/${raw.cards.length} thẻ...`);
    }
  }

  // Restore decks.cards_count
  for (const d of raw.decks) {
    const { error } = await supabase
      .from('decks')
      .update({ cards_count: d.cards_count })
      .eq('id', d.id);
    if (error) {
      console.warn(`  Cảnh báo không cập nhật được deck ${String(d.slug)}: ${error.message}`);
    }
  }

  console.log(`✔ Rollback hoàn tất (${restoredCards} cards).`);
}

function generatePreviewMarkdown(entries: CardFixEntry[]): string {
  const updates = entries.filter((e) => e.action === 'update');
  const deletes = entries.filter((e) => e.action === 'delete_duplicate');

  const fieldCounts: Record<string, number> = {};
  for (const u of updates) {
    for (const k of MUTABLE_KEYS) {
      if (k in u.after && valuesDiffer(u.before[k], u.after[k])) {
        fieldCounts[k] = (fieldCounts[k] ?? 0) + 1;
      }
    }
  }

  const lines: string[] = [
    '# Xem Trước Thay Đổi Flashcards (Dry-Run Diff Preview)',
    '',
    `- **Thời gian tạo preview:** ${new Date().toISOString()}`,
    `- **Tổng số thẻ cập nhật:** ${updates.length}`,
    `- **Tổng số thẻ trùng lặp đề xuất gộp & xóa an toàn:** ${deletes.length}`,
    '',
    '## Thống Kê Số Lần Sửa Theo Từng Cột',
    '',
    '| Cột | Số thẻ thay đổi |',
    '|---|---:|',
    ...Object.entries(fieldCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([k, v]) => `| \`${k}\` | ${v} |`),
    '',
  ];

  if (deletes.length > 0) {
    lines.push('## Danh Sách Thẻ Trùng Lặp Sẽ Gộp An Toàn', '');
    lines.push('| Deck | Từ (`front_text`) | Card xóa | Giữ lại (`keep_card_id`) | Lý do |');
    lines.push('|---|---|---|---|---|');
    for (const d of deletes) {
      lines.push(
        `| \`${d.deck_slug}\` | ${formatVal(d.before.front_text)} | \`${d.card_id}\` | \`${d.keep_card_id ?? '-'}\` | ${d.reasons.join('; ')} |`
      );
    }
    lines.push('');
  }

  lines.push('## Chi Tiết Diff Trước → Sau (Hiển thị tối đa 300 thẻ tiêu biểu đầu tiên)', '');
  const sample = updates.slice(0, 300);
  for (let i = 0; i < sample.length; i += 1) {
    const item = sample[i]!;
    lines.push(
      `### ${i + 1}. \`${item.deck_slug}\` — **${item.before.front_text ?? item.after.front_text ?? item.card_id}** (\`${item.card_id}\`)`
    );
    lines.push(`- **Lý do:** ${item.reasons.join(' · ')}`);
    lines.push('| Cột | Trước | Sau |');
    lines.push('|---|---|---|');
    for (const k of MUTABLE_KEYS) {
      if (k in item.after && valuesDiffer(item.before[k], item.after[k])) {
        lines.push(`| \`${k}\` | ${formatVal(item.before[k])} | ${formatVal(item.after[k])} |`);
      }
    }
    lines.push('');
  }

  return lines.join('\n');
}

async function runApply(entries: CardFixEntry[]): Promise<void> {
  const { supabaseUrl, serviceRoleKey } = loadEnvLocal();
  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const updates = entries.filter((e) => e.action === 'update');
  const deletes = entries.filter((e) => e.action === 'delete_duplicate');
  const affectedDeckIds = new Set<string>();

  console.log(`=== APPLY FLASHCARD FIXES ===`);
  console.log(`- Cập nhật nội dung: ${updates.length} thẻ`);
  console.log(`- Gộp & xóa trùng lặp an toàn: ${deletes.length} thẻ`);

  // 1. Apply updates in concurrent chunks of 50
  const chunkSize = 50;
  let updatedOk = 0;
  for (let i = 0; i < updates.length; i += chunkSize) {
    const chunk = updates.slice(i, i + chunkSize);
    await Promise.all(
      chunk.map(async (entry) => {
        const patch: Record<string, unknown> = {};
        for (const k of MUTABLE_KEYS) {
          if (k in entry.after && valuesDiffer(entry.before[k], entry.after[k])) {
            patch[k] = entry.after[k];
          }
        }
        if (Object.keys(patch).length === 0) return;

        const { error } = await supabase
          .from('cards')
          .update(patch)
          .eq('id', entry.card_id);
        if (error) {
          throw new Error(
            `Lỗi cập nhật card ${entry.card_id} (${entry.deck_slug}): ${error.message}`
          );
        }
        updatedOk += 1;
        affectedDeckIds.add(entry.deck_id);
      })
    );
    if (updatedOk % 200 === 0 || i + chunkSize >= updates.length) {
      console.log(`  Đã cập nhật ${updatedOk}/${updates.length} thẻ...`);
    }
  }

  // 2. Safely merge progress & delete duplicate cards
  let deletedOk = 0;
  for (const dup of deletes) {
    if (!dup.keep_card_id) {
      console.warn(`  Bỏ qua xóa ${dup.card_id} vì thiếu keep_card_id.`);
      continue;
    }

    // Check user_card_progress on the duplicate card
    const { data: dupProgress, error: progErr } = await supabase
      .from('user_card_progress')
      .select('id, user_id, card_id, deck_id, total_reviews')
      .eq('card_id', dup.card_id);

    if (progErr) {
      throw new Error(`Lỗi kiểm tra progress của ${dup.card_id}: ${progErr.message}`);
    }

    for (const p of dupProgress ?? []) {
      // Check if user already has progress on keep_card_id
      const { data: existingKeep } = await supabase
        .from('user_card_progress')
        .select('id, total_reviews')
        .eq('user_id', p.user_id)
        .eq('card_id', dup.keep_card_id)
        .maybeSingle();

      if (!existingKeep) {
        // Transfer progress row safely to kept card
        const { error: moveErr } = await supabase
          .from('user_card_progress')
          .update({ card_id: dup.keep_card_id })
          .eq('id', p.id);
        if (moveErr) {
          throw new Error(
            `Không thể chuyển user_card_progress ${p.id} sang ${dup.keep_card_id}: ${moveErr.message}`
          );
        }
      } else if ((p.total_reviews ?? 0) > (existingKeep.total_reviews ?? 0)) {
        // Keep the higher-progress record by replacing existingKeep
        await supabase.from('user_card_progress').delete().eq('id', existingKeep.id);
        const { error: moveErr } = await supabase
          .from('user_card_progress')
          .update({ card_id: dup.keep_card_id })
          .eq('id', p.id);
        if (moveErr) {
          throw new Error(`Lỗi gộp progress ${p.id}: ${moveErr.message}`);
        }
      } else {
        // Kept card already has >= reviews; safe to remove redundant progress row
        await supabase.from('user_card_progress').delete().eq('id', p.id);
      }
    }

    const { error: delErr } = await supabase
      .from('cards')
      .delete()
      .eq('id', dup.card_id);
    if (delErr) {
      throw new Error(`Lỗi xóa thẻ trùng ${dup.card_id}: ${delErr.message}`);
    }
    deletedOk += 1;
    affectedDeckIds.add(dup.deck_id);
  }

  // 3. Re-normalize positions (1..N) for decks with anomalies + verify decks.cards_count across ALL decks
  console.log('Đang đối soát vị trí (position 1..N) và public.decks.cards_count trên toàn bộ deck...');
  const [allDecks, allCards] = await Promise.all([
    fetchAllPaginated<{ id: string; slug: string; cards_count: number }>(
      async (from, to) => {
        const res = await supabase
          .from('decks')
          .select('id, slug, cards_count')
          .range(from, to);
        return {
          data: res.data as { id: string; slug: string; cards_count: number }[] | null,
          error: res.error,
        };
      }
    ),
    fetchAllPaginated<{ id: string; deck_id: string; position: number; created_at: string }>(
      async (from, to) => {
        const res = await supabase
          .from('cards')
          .select('id, deck_id, position, created_at')
          .order('deck_id', { ascending: true })
          .order('position', { ascending: true })
          .order('created_at', { ascending: true })
          .range(from, to);
        return {
          data: res.data as
            | { id: string; deck_id: string; position: number; created_at: string }[]
            | null,
          error: res.error,
        };
      }
    ),
  ]);

  const cardsByDeck = new Map<
    string,
    Array<{ id: string; position: number }>
  >();
  for (const c of allCards) {
    const arr = cardsByDeck.get(c.deck_id) ?? [];
    arr.push({ id: c.id, position: c.position });
    cardsByDeck.set(c.deck_id, arr);
  }

  let fixedDecksCount = 0;
  let fixedPositions = 0;

  for (const d of allDecks) {
    const list = cardsByDeck.get(d.id) ?? [];
    if (d.cards_count !== list.length) {
      const { error } = await supabase
        .from('decks')
        .update({ cards_count: list.length })
        .eq('id', d.id);
      if (!error) fixedDecksCount += 1;
    }

    // Check if positions need contiguous 1..N normalization
    const needsRenumber =
      affectedDeckIds.has(d.id) ||
      list.some((c, idx) => c.position !== idx + 1);
    if (needsRenumber) {
      const toFix = list
        .map((c, idx) => ({ id: c.id, oldPos: c.position, newPos: idx + 1 }))
        .filter((x) => x.oldPos !== x.newPos);

      for (let i = 0; i < toFix.length; i += 50) {
        const chunk = toFix.slice(i, i + 50);
        await Promise.all(
          chunk.map(async (item) => {
            await supabase
              .from('cards')
              .update({ position: item.newPos })
              .eq('id', item.id);
            fixedPositions += 1;
          })
        );
      }
    }
  }

  console.log('\n✔ ÁP DỤNG HOÀN TẤT:');
  console.log(`  - Thẻ đã cập nhật nội dung: ${updatedOk}`);
  console.log(`  - Thẻ trùng lặp đã gộp & xóa an toàn: ${deletedOk}`);
  console.log(`  - Deck đã đồng bộ cards_count: ${fixedDecksCount}`);
  console.log(`  - Thẻ đã chuẩn hóa position 1..N: ${fixedPositions}`);
}

async function main(): Promise<void> {
  const rollbackArg = process.argv.find((a) => a.startsWith('--rollback='));
  if (rollbackArg) {
    const backupPath = rollbackArg.slice('--rollback='.length);
    await runRollback(backupPath);
    return;
  }

  const isApply = process.argv.includes('--apply');
  const fixesPath = path.resolve(
    process.cwd(),
    'scripts',
    'data',
    'flashcard-fixes.json'
  );

  if (!fs.existsSync(fixesPath)) {
    throw new Error(
      `Chưa có file dữ liệu sửa chữa tại ${fixesPath}. Hãy tạo scripts/data/flashcard-fixes.json trước.`
    );
  }

  const parsed = JSON.parse(
    fs.readFileSync(fixesPath, 'utf-8')
  ) as FlashcardFixesFile;
  const entries = Object.values(parsed.fixes ?? {});

  if (!isApply) {
    const reportsDir = path.resolve(process.cwd(), 'reports');
    fs.mkdirSync(reportsDir, { recursive: true });
    const previewPath = path.join(reportsDir, 'flashcard-fix-preview.md');
    const md = generatePreviewMarkdown(entries);
    fs.writeFileSync(previewPath, md, 'utf-8');

    const updates = entries.filter((e) => e.action === 'update').length;
    const deletes = entries.filter((e) => e.action === 'delete_duplicate').length;
    console.log('=== DRY-RUN PREVIEW (CHƯA GHI VÀO SUPABASE) ===');
    console.log(`- Tổng số thẻ sẽ cập nhật: ${updates}`);
    console.log(`- Tổng số thẻ trùng lặp sẽ gộp & xóa an toàn: ${deletes}`);
    console.log(`✔ Đã xuất file preview chi tiết: ${previewPath}`);
    console.log('Chạy `npm run vocab:fix:apply` để ghi thay đổi lên Supabase.');
    return;
  }

  await runApply(entries);
}

main().catch((err) => {
  console.error('✖ apply-flashcard-fixes lỗi:', err instanceof Error ? err.message : err);
  process.exit(1);
});
