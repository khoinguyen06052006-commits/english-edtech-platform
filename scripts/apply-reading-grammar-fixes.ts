import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { loadEnvLocal } from './backup-flashcards';
import {
  ContentFixEntry,
  ReadingGrammarFixesFile,
} from './build-reading-grammar-fixes';

function summarizeValue(val: unknown): string {
  if (val === null || val === undefined) return '*(trống)*';
  const str = typeof val === 'string' ? val : JSON.stringify(val);
  const clean = str.replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
  return clean.length > 180 ? `${clean.slice(0, 177)}...` : clean;
}

async function runRollback(backupPath: string): Promise<void> {
  const resolved = path.resolve(process.cwd(), backupPath);
  if (!fs.existsSync(resolved)) {
    throw new Error(`Không tìm thấy file backup: ${resolved}`);
  }

  const raw = JSON.parse(fs.readFileSync(resolved, 'utf-8')) as {
    reading_passages?: Array<Record<string, unknown>>;
    grammar_topics?: Array<Record<string, unknown>>;
  };

  if (!Array.isArray(raw.reading_passages) || !Array.isArray(raw.grammar_topics)) {
    throw new Error(
      'File backup không hợp lệ (thiếu mảng reading_passages hoặc grammar_topics).'
    );
  }

  const { supabaseUrl, serviceRoleKey } = loadEnvLocal();
  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  console.log(`=== ROLLBACK READING & GRAMMAR từ ${resolved} ===`);
  const batchSize = 50;

  for (let i = 0; i < raw.reading_passages.length; i += batchSize) {
    const batch = raw.reading_passages.slice(i, i + batchSize);
    const { error } = await supabase
      .from('reading_passages')
      .upsert(batch, { onConflict: 'id' });
    if (error) {
      throw new Error(`Lỗi rollback reading_passages lô ${i}: ${error.message}`);
    }
  }

  for (let i = 0; i < raw.grammar_topics.length; i += batchSize) {
    const batch = raw.grammar_topics.slice(i, i + batchSize);
    const { error } = await supabase
      .from('grammar_topics')
      .upsert(batch, { onConflict: 'id' });
    if (error) {
      throw new Error(`Lỗi rollback grammar_topics lô ${i}: ${error.message}`);
    }
  }

  console.log(
    `✔ Rollback hoàn tất: ${raw.reading_passages.length} reading_passages, ${raw.grammar_topics.length} grammar_topics.`
  );
}

function buildPreviewMarkdown(data: ReadingGrammarFixesFile): string {
  const lines: string[] = [
    '# Xem Trước Thay Đổi Bài Đọc & Ngữ Pháp (Dry-Run Diff Preview)',
    '',
    `- **Thời gian tạo preview:** ${new Date().toISOString()}`,
    `- **Bài đọc sẽ cập nhật (\`reading_passages\`):** ${data.reading_fixes.length}`,
    `- **Chủ điểm ngữ pháp sẽ cập nhật (\`grammar_topics\`):** ${data.grammar_fixes.length}`,
    '',
  ];

  const renderSection = (title: string, items: ContentFixEntry[], maxShow: number) => {
    lines.push(`## ${title} (${items.length} bản ghi)`, '');
    const sample = items.slice(0, maxShow);
    for (let i = 0; i < sample.length; i += 1) {
      const item = sample[i]!;
      lines.push(`### ${i + 1}. \`${item.slug}\` — ${item.label}`);
      lines.push(`- **Lý do:** ${item.reasons.join(' · ')}`);
      lines.push('| Cột | Trước | Sau |');
      lines.push('|---|---|---|');
      for (const key of Object.keys(item.after)) {
        lines.push(
          `| \`${key}\` | ${summarizeValue(item.before[key])} | ${summarizeValue(item.after[key])} |`
        );
      }
      lines.push('');
    }
    if (items.length > maxShow) {
      lines.push(
        `*... và còn ${items.length - maxShow} bản ghi tương tự khác trong \`scripts/data/reading-grammar-fixes.json\`.*`,
        ''
      );
    }
  };

  renderSection('1. Thay đổi trên `public.grammar_topics`', data.grammar_fixes, 30);
  renderSection('2. Thay đổi trên `public.reading_passages`', data.reading_fixes, 40);

  return lines.join('\n');
}

async function runApply(data: ReadingGrammarFixesFile): Promise<void> {
  const { supabaseUrl, serviceRoleKey } = loadEnvLocal();
  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  console.log('=== APPLY READING & GRAMMAR FIXES ===');
  console.log(`- Cập nhật reading_passages: ${data.reading_fixes.length} bản ghi`);
  console.log(`- Cập nhật grammar_topics: ${data.grammar_fixes.length} bản ghi`);

  const chunkSize = 25;
  let readingOk = 0;
  for (let i = 0; i < data.reading_fixes.length; i += chunkSize) {
    const chunk = data.reading_fixes.slice(i, i + chunkSize);
    await Promise.all(
      chunk.map(async (item) => {
        const { error } = await supabase
          .from('reading_passages')
          .update(item.after)
          .eq('id', item.id);
        if (error) {
          throw new Error(
            `Lỗi cập nhật reading_passages ${item.slug}: ${error.message}`
          );
        }
        readingOk += 1;
      })
    );
    if (readingOk % 50 === 0 || i + chunkSize >= data.reading_fixes.length) {
      console.log(`  reading_passages: ${readingOk}/${data.reading_fixes.length}...`);
    }
  }

  let grammarOk = 0;
  for (let i = 0; i < data.grammar_fixes.length; i += chunkSize) {
    const chunk = data.grammar_fixes.slice(i, i + chunkSize);
    await Promise.all(
      chunk.map(async (item) => {
        const { error } = await supabase
          .from('grammar_topics')
          .update(item.after)
          .eq('id', item.id);
        if (error) {
          throw new Error(
            `Lỗi cập nhật grammar_topics ${item.slug}: ${error.message}`
          );
        }
        grammarOk += 1;
      })
    );
  }

  console.log('\n✔ ÁP DỤNG HOÀN TẤT:');
  console.log(`  - reading_passages đã cập nhật: ${readingOk}`);
  console.log(`  - grammar_topics đã cập nhật: ${grammarOk}`);
}

async function main(): Promise<void> {
  const rollbackArg = process.argv.find((a) => a.startsWith('--rollback='));
  if (rollbackArg) {
    await runRollback(rollbackArg.slice('--rollback='.length));
    return;
  }

  const isApply = process.argv.includes('--apply');
  const fixesPath = path.resolve(
    process.cwd(),
    'scripts',
    'data',
    'reading-grammar-fixes.json'
  );

  if (!fs.existsSync(fixesPath)) {
    throw new Error(
      `Chưa có file ${fixesPath}. Hãy chạy \`npx tsx scripts/build-reading-grammar-fixes.ts\` trước.`
    );
  }

  const data = JSON.parse(
    fs.readFileSync(fixesPath, 'utf-8')
  ) as ReadingGrammarFixesFile;

  if (!isApply) {
    const reportsDir = path.resolve(process.cwd(), 'reports');
    fs.mkdirSync(reportsDir, { recursive: true });
    const previewPath = path.join(reportsDir, 'content-fix-preview.md');
    fs.writeFileSync(previewPath, buildPreviewMarkdown(data), 'utf-8');

    console.log('=== DRY-RUN PREVIEW (CHƯA GHI VÀO SUPABASE) ===');
    console.log(`- reading_passages sẽ cập nhật: ${data.reading_fixes.length}`);
    console.log(`- grammar_topics sẽ cập nhật: ${data.grammar_fixes.length}`);
    console.log(`✔ Đã xuất bảng so sánh Trước → Sau: ${previewPath}`);
    console.log('Chạy `npm run content:fix:apply` để ghi lên Supabase.');
    return;
  }

  await runApply(data);
}

main().catch((err) => {
  console.error(
    '✖ apply-reading-grammar-fixes lỗi:',
    err instanceof Error ? err.message : err
  );
  process.exit(1);
});
