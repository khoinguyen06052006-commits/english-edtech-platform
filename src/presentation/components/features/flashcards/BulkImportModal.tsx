'use client';

import { ChangeEvent, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  Loader2,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  Card as FlashcardEntity,
  PART_OF_SPEECH_LABELS,
  PART_OF_SPEECH_VALUES,
} from '@/core/entities/flashcard.entity';
import { bulkAddCardsToDeckAction } from '@/presentation/actions/flashcard.actions';
import { Badge } from '@/presentation/components/ui/badge';
import { Button } from '@/presentation/components/ui/button';
import { Input } from '@/presentation/components/ui/input';
import { Modal } from '@/presentation/components/ui/modal';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/presentation/components/ui/tabs';
import { Textarea } from '@/presentation/components/ui/textarea';
import {
  parseCsvVocabulary,
  ParsedImportRow,
  parsePastedVocabularyLines,
} from '@/shared/utils/vocab-import-parser';

interface BulkImportModalProps {
  deckId: string;
  deckTopic: string;
  deckLevel: string;
  existingWords: string[];
  onCardsAdded: (cards: FlashcardEntity[], skippedCount: number) => void;
}

interface EditablePreviewRow {
  rowId: string;
  word: string;
  ipa: string;
  partOfSpeech: string;
  meaningVi: string;
  exampleEn: string;
  exampleVi: string;
  synonymsText: string;
}

const MAX_BULK_ITEMS = 30;

const SAMPLE_PASTE_TEXT = `ubiquitous
mitigate - làm giảm nhẹ tác động xấu
follow up - theo dõi, hỏi cập nhật tiến độ
resilient
streamline`;

const PART_OF_SPEECH_LIST = PART_OF_SPEECH_VALUES;

export function BulkImportModal({
  deckId,
  deckTopic,
  deckLevel,
  existingWords,
  onCardsAdded,
}: BulkImportModalProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<'input' | 'preview'>('input');
  const [activeTab, setActiveTab] = useState<'paste' | 'csv'>('paste');

  // Input phase states
  const [pasteText, setPasteText] = useState('');
  const [csvFileName, setCsvFileName] = useState<string | null>(null);
  const [csvRows, setCsvRows] = useState<ParsedImportRow[]>([]);

  // Preview table states
  const [previewRows, setPreviewRows] = useState<EditablePreviewRow[]>([]);

  const [isEnriching, setIsEnriching] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [statusBanner, setStatusBanner] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const existingWordSet = useMemo(
    () => new Set(existingWords.map((w) => w.trim().toLowerCase())),
    [existingWords]
  );

  const pastedRows = useMemo(
    () => parsePastedVocabularyLines(pasteText),
    [pasteText]
  );

  const activeParsedRows = activeTab === 'paste' ? pastedRows : csvRows;
  const exceedsLimit = activeParsedRows.length > MAX_BULK_ITEMS;

  const handleDownloadSampleCsv = () => {
    const sampleCsv = [
      'word,meaning_vi,ipa,part_of_speech,example_en,example_vi,synonyms',
      'ubiquitous,"có mặt ở khắp mọi nơi",,,,',
      'mitigate,"làm giảm nhẹ",,,,,',
      'deadline,"hạn chót hoàn thành","/ˈded.laɪn/",noun,"We must meet Friday\'s deadline.","Chúng ta phải kịp hạn thứ Sáu.","due date;cutoff"',
    ].join('\n');

    const blob = new Blob([`\uFEFF${sampleCsv}`], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'sample-vocabulary-import.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleCsvFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setCsvFileName(file.name);
    setStatusBanner(null);

    try {
      const content = await file.text();
      const parsed = parseCsvVocabulary(content);
      setCsvRows(parsed);
      if (parsed.length === 0) {
        setStatusBanner({
          type: 'error',
          text: 'Không đọc được từ vựng nào từ file CSV. Hãy kiểm tra định dạng cột.',
        });
      }
    } catch {
      setStatusBanner({
        type: 'error',
        text: 'Không thể đọc nội dung file CSV.',
      });
    }
  };

  const handleTrimToLimit = () => {
    if (activeTab === 'paste') {
      const keptLines = pasteText
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean)
        .slice(0, MAX_BULK_ITEMS);
      setPasteText(keptLines.join('\n'));
    } else {
      setCsvRows((prev) => prev.slice(0, MAX_BULK_ITEMS));
    }
    setStatusBanner(null);
  };

  const mapRowsToEditablePreview = (
    items: Array<{
      word: string;
      ipa?: string;
      partOfSpeech?: string;
      part_of_speech?: string;
      meaningVi?: string;
      meaning_vi?: string;
      exampleEn?: string;
      example_en?: string;
      exampleVi?: string;
      example_vi?: string;
      synonyms?: string[];
    }>
  ): EditablePreviewRow[] => {
    return items.map((item, idx) => ({
      rowId: `bulk-row-${Date.now()}-${idx}`,
      word: item.word,
      ipa: item.ipa ?? '',
      partOfSpeech: item.partOfSpeech ?? item.part_of_speech ?? 'noun',
      meaningVi: item.meaningVi ?? item.meaning_vi ?? '',
      exampleEn: item.exampleEn ?? item.example_en ?? '',
      exampleVi: item.exampleVi ?? item.example_vi ?? '',
      synonymsText: (item.synonyms ?? []).join(', '),
    }));
  };

  const handleEnrichWithAI = async () => {
    if (activeParsedRows.length === 0 || isEnriching) return;
    if (exceedsLimit) {
      setStatusBanner({
        type: 'error',
        text: `Chỉ được nhập tối đa ${MAX_BULK_ITEMS} từ/lần (hiện có ${activeParsedRows.length} từ).`,
      });
      return;
    }

    setIsEnriching(true);
    setStatusBanner(null);

    try {
      const response = await fetch('/api/vocabulary/bulk-enrich', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contextTopic: deckTopic,
          targetLevel: deckLevel,
          items: activeParsedRows,
        }),
      });

      const data = (await response.json()) as {
        items?: Array<{
          word: string;
          ipa: string;
          partOfSpeech: string;
          meaningVi: string;
          exampleEn: string;
          exampleVi: string;
          synonyms: string[];
        }>;
        error?: string;
      };

      if (!response.ok || !data.items) {
        setStatusBanner({
          type: 'error',
          text: data.error ?? 'Không thể phân tích từ vựng bằng AI.',
        });
        return;
      }

      setPreviewRows(mapRowsToEditablePreview(data.items));
      setStep('preview');
    } catch {
      setStatusBanner({
        type: 'error',
        text: 'Lỗi kết nối tới /api/vocabulary/bulk-enrich.',
      });
    } finally {
      setIsEnriching(false);
    }
  };

  const handleSkipAiToPreview = () => {
    if (activeParsedRows.length === 0 || exceedsLimit) return;
    setPreviewRows(mapRowsToEditablePreview(activeParsedRows));
    setStatusBanner(null);
    setStep('preview');
  };

  const updatePreviewCell = (
    rowId: string,
    field: keyof EditablePreviewRow,
    value: string
  ) => {
    setPreviewRows((prev) =>
      prev.map((row) => (row.rowId === rowId ? { ...row, [field]: value } : row))
    );
  };

  const removePreviewRow = (rowId: string) => {
    setPreviewRows((prev) => prev.filter((row) => row.rowId !== rowId));
  };

  const rowStatuses = useMemo(() => {
    const batchWordCounts = new Map<string, number>();
    for (const r of previewRows) {
      const k = r.word.trim().toLowerCase();
      if (k) batchWordCounts.set(k, (batchWordCounts.get(k) ?? 0) + 1);
    }

    return previewRows.map((row) => {
      const normalizedWord = row.word.trim().toLowerCase();
      const missingWord = !normalizedWord;
      const missingMeaning = !row.meaningVi.trim();
      const isDuplicateInDeck =
        Boolean(normalizedWord) && existingWordSet.has(normalizedWord);
      const isDuplicateInBatch =
        Boolean(normalizedWord) && (batchWordCounts.get(normalizedWord) ?? 0) > 1;

      const hasError = missingWord || missingMeaning;
      const isWarning = isDuplicateInDeck || isDuplicateInBatch;

      let reason: string | null = null;
      if (missingWord) reason = 'Thiếu từ';
      else if (missingMeaning) reason = 'Thiếu nghĩa';
      else if (isDuplicateInDeck) reason = 'Đã có trong deck';
      else if (isDuplicateInBatch) reason = 'Trùng trong danh sách';

      return { rowId: row.rowId, hasError, isWarning, reason };
    });
  }, [existingWordSet, previewRows]);

  const validSaveableRows = previewRows.filter((_, idx) => {
    const status = rowStatuses[idx];
    return status && !status.hasError && !status.isWarning;
  });

  const handleRemoveInvalidOrDuplicateRows = () => {
    setPreviewRows((prev) =>
      prev.filter((_, idx) => {
        const status = rowStatuses[idx];
        return status && !status.hasError && !status.isWarning;
      })
    );
  };

  const handleSaveAllToDeck = async () => {
    if (isSaving || validSaveableRows.length === 0) return;

    setIsSaving(true);
    setStatusBanner(null);

    const payloadCards = validSaveableRows.map((row) => ({
      word: row.word.trim(),
      ipa: row.ipa.trim(),
      partOfSpeech: row.partOfSpeech.trim() || 'noun',
      meaningVi: row.meaningVi.trim(),
      exampleEn: row.exampleEn.trim(),
      exampleVi: row.exampleVi.trim(),
      synonyms: row.synonymsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    }));

    const result = await bulkAddCardsToDeckAction({
      deckId,
      cards: payloadCards,
    });

    setIsSaving(false);

    if (!result.ok) {
      setStatusBanner({ type: 'error', text: result.error });
      return;
    }

    if (result.data.inserted.length === 0) {
      setStatusBanner({
        type: 'error',
        text: `Không có thẻ mới nào được thêm (đã bỏ qua ${result.data.skippedCount} từ trùng lặp).`,
      });
      return;
    }

    onCardsAdded(result.data.inserted, result.data.skippedCount);
    router.refresh();

    setOpen(false);
    setStep('input');
    setPasteText('');
    setCsvRows([]);
    setCsvFileName(null);
    setPreviewRows([]);
  };

  return (
    <>
      <Button
        type="button"
        variant="outline"
        onClick={() => {
          setOpen(true);
          setStatusBanner(null);
        }}
        className="border-indigo-200 bg-indigo-50/80 font-bold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-400/40 dark:bg-indigo-500/20 dark:text-indigo-200 dark:hover:bg-indigo-500/30"
      >
        <FileSpreadsheet className="h-4 w-4" />
        Nhập hàng loạt (Bulk Import)
      </Button>

      <Modal
        open={open}
        onOpenChange={(nextOpen) => {
          setOpen(nextOpen);
          if (!nextOpen) {
            setStatusBanner(null);
          }
        }}
        className={step === 'preview' ? 'max-w-5xl' : 'max-w-2xl'}
        title={
          step === 'input'
            ? 'Nhập từ vựng hàng loạt (tối đa 30 từ/lần)'
            : `Xem trước & Chỉnh sửa (${previewRows.length} thẻ)`
        }
        description={
          step === 'input'
            ? 'Dán danh sách văn bản hoặc tải lên file .csv, sau đó để AI tự bổ sung phiên âm IPA, từ loại, nghĩa và ví dụ.'
            : 'Kiểm tra, sửa nhanh trực tiếp trên bảng hoặc xóa các dòng lỗi/trùng lặp trước khi lưu vào Supabase.'
        }
      >
        {step === 'input' ? (
          <div className="space-y-4">
            <Tabs
              value={activeTab}
              onValueChange={(v) => {
                setActiveTab(v as 'paste' | 'csv');
                setStatusBanner(null);
              }}
            >
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="paste">
                  <FileText className="h-3.5 w-3.5" />
                  Dán danh sách văn bản
                </TabsTrigger>
                <TabsTrigger value="csv">
                  <Upload className="h-3.5 w-3.5" />
                  Tải lên file .csv
                </TabsTrigger>
              </TabsList>

              <TabsContent value="paste" className="space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>
                    Mỗi dòng 1 từ hoặc{' '}
                    <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono dark:border dark:border-white/10 dark:bg-slate-800/80 dark:text-indigo-200">
                      từ tiếng Anh - nghĩa tiếng Việt
                    </code>
                  </span>
                  <button
                    type="button"
                    onClick={() => setPasteText(SAMPLE_PASTE_TEXT)}
                    className="font-bold text-indigo-600 hover:underline"
                  >
                    Chèn mẫu thử
                  </button>
                </div>

                <Textarea
                  value={pasteText}
                  onChange={(e) => setPasteText(e.target.value)}
                  rows={8}
                  placeholder={`ubiquitous\nmitigate - làm giảm nhẹ tác động xấu\nfollow up - theo dõi tiếp`}
                  className="font-mono text-xs leading-relaxed"
                />
              </TabsContent>

              <TabsContent value="csv" className="space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>
                    Cột hỗ trợ: <code className="font-mono">word, meaning_vi, ipa, part_of_speech, example_en, example_vi</code>
                  </span>
                  <button
                    type="button"
                    onClick={handleDownloadSampleCsv}
                    className="inline-flex items-center gap-1 font-bold text-indigo-600 hover:underline"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Tải CSV mẫu
                  </button>
                </div>

                <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/70 px-4 py-8 text-center transition hover:border-indigo-400 hover:bg-indigo-50/30 dark:border-white/15 dark:bg-slate-800/75 dark:hover:border-indigo-400/50 dark:hover:bg-slate-800">
                  <Upload className="mb-2 h-8 w-8 text-indigo-500 dark:text-indigo-300" />
                  <span className="text-sm font-bold text-slate-800 dark:text-slate-100">
                    {csvFileName
                      ? `Đã chọn: ${csvFileName}`
                      : 'Chọn hoặc kéo thả file .csv vào đây'}
                  </span>
                  <span className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Hỗ trợ file UTF-8 xuất từ Excel / Google Sheets
                  </span>
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    onChange={(e) => void handleCsvFileChange(e)}
                    className="hidden"
                  />
                </label>
              </TabsContent>
            </Tabs>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-100 bg-slate-50 px-4 py-2.5 text-xs dark:border-white/10 dark:bg-slate-800/75">
              <span className="font-semibold text-slate-600 dark:text-slate-300">
                Số lượng đã nhận diện:{' '}
                <strong
                  className={
                    exceedsLimit
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-indigo-700 dark:text-indigo-300'
                  }
                >
                  {activeParsedRows.length} / {MAX_BULK_ITEMS} từ
                </strong>
              </span>

              {exceedsLimit && (
                <button
                  type="button"
                  onClick={handleTrimToLimit}
                  className="font-bold text-rose-600 hover:underline dark:text-rose-400"
                >
                  Cắt lấy 30 dòng đầu
                </button>
              )}
            </div>

            {statusBanner && (
              <div
                className={`flex items-start gap-2 rounded-2xl border px-3.5 py-2.5 text-xs font-semibold ${
                  statusBanner.type === 'error'
                    ? 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-400/40 dark:bg-rose-500/15 dark:text-rose-200'
                    : 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-400/40 dark:bg-emerald-500/15 dark:text-emerald-200'
                }`}
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{statusBanner.text}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-100 pt-4 dark:border-white/10">
              <Button
                type="button"
                variant="outline"
                disabled={activeParsedRows.length === 0 || exceedsLimit || isEnriching}
                onClick={handleSkipAiToPreview}
              >
                Xem trước không dùng AI
              </Button>

              <Button
                type="button"
                disabled={activeParsedRows.length === 0 || exceedsLimit || isEnriching}
                onClick={() => void handleEnrichWithAI()}
                className="border-b-4 border-indigo-800 bg-indigo-600 font-extrabold text-white hover:bg-indigo-700"
              >
                {isEnriching ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Đang phân tích bằng AI...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Phân tích &amp; Bổ sung thông tin bằng AI
                  </>
                )}
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Preview Table Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <Badge className="bg-emerald-50 text-emerald-700 hover:bg-emerald-50 dark:border dark:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-200">
                  {validSaveableRows.length} thẻ hợp lệ sẵn sàng lưu
                </Badge>
                {previewRows.length > validSaveableRows.length && (
                  <button
                    type="button"
                    onClick={handleRemoveInvalidOrDuplicateRows}
                    className="font-bold text-rose-600 hover:underline dark:text-rose-400"
                  >
                    Xóa nhanh {previewRows.length - validSaveableRows.length} dòng lỗi/trùng
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setStep('input')}
                className="inline-flex items-center gap-1 font-bold text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-100"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Quay lại sửa danh sách
              </button>
            </div>

            {/* Editable Preview Table */}
            <div className="max-h-[52vh] overflow-auto rounded-2xl border border-slate-200 dark:border-white/10">
              <table className="w-full min-w-[920px] border-collapse text-left text-xs">
                <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase text-slate-500 dark:border-white/10 dark:bg-slate-800/95 dark:text-slate-300">
                  <tr>
                    <th className="px-3 py-2.5">#</th>
                    <th className="px-3 py-2.5">Từ vựng</th>
                    <th className="px-3 py-2.5">IPA</th>
                    <th className="px-3 py-2.5">Từ loại</th>
                    <th className="px-3 py-2.5">Nghĩa tiếng Việt *</th>
                    <th className="px-3 py-2.5">Ví dụ (EN)</th>
                    <th className="px-3 py-2.5">Dịch (VI)</th>
                    <th className="px-3 py-2.5">Đồng nghĩa</th>
                    <th className="px-2 py-2.5 text-center">Xóa</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white dark:divide-white/10 dark:bg-slate-900/80">
                  {previewRows.map((row, idx) => {
                    const status = rowStatuses[idx];
                    const rowTone = status?.hasError
                      ? 'bg-rose-50/60 dark:bg-rose-500/15'
                      : status?.isWarning
                      ? 'bg-amber-50/60 dark:bg-amber-500/15'
                      : '';

                    return (
                      <tr key={row.rowId} className={rowTone}>
                        <td className="px-3 py-2 align-top font-mono text-slate-400">
                          <div>{idx + 1}</div>
                          {status?.reason && (
                            <span
                              className={`mt-1 inline-block rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                status.hasError
                                  ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/25 dark:text-rose-200'
                                  : 'bg-amber-100 text-amber-800 dark:bg-amber-500/25 dark:text-amber-200'
                              }`}
                            >
                              {status.reason}
                            </span>
                          )}
                        </td>
                        <td className="px-2 py-2 align-top">
                          <Input
                            value={row.word}
                            onChange={(e) =>
                              updatePreviewCell(row.rowId, 'word', e.target.value)
                            }
                            className="h-8 min-w-[120px] px-2 text-xs font-bold"
                          />
                        </td>
                        <td className="px-2 py-2 align-top">
                          <Input
                            value={row.ipa}
                            onChange={(e) =>
                              updatePreviewCell(row.rowId, 'ipa', e.target.value)
                            }
                            className="h-8 min-w-[110px] px-2 font-mono text-xs"
                          />
                        </td>
                        <td className="px-2 py-2 align-top">
                          <select
                            value={row.partOfSpeech}
                            onChange={(e) =>
                              updatePreviewCell(
                                row.rowId,
                                'partOfSpeech',
                                e.target.value
                              )
                            }
                            className="h-8 rounded-lg border border-input bg-white px-2 text-xs dark:border-white/15 dark:bg-slate-800 dark:text-slate-100"
                          >
                            {PART_OF_SPEECH_LIST.map((pos) => (
                              <option key={pos} value={pos} className="dark:bg-slate-900 dark:text-slate-100">
                                {PART_OF_SPEECH_LABELS[pos]}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-2 py-2 align-top">
                          <Input
                            value={row.meaningVi}
                            onChange={(e) =>
                              updatePreviewCell(
                                row.rowId,
                                'meaningVi',
                                e.target.value
                              )
                            }
                            className="h-8 min-w-[150px] px-2 text-xs"
                          />
                        </td>
                        <td className="px-2 py-2 align-top">
                          <Input
                            value={row.exampleEn}
                            onChange={(e) =>
                              updatePreviewCell(
                                row.rowId,
                                'exampleEn',
                                e.target.value
                              )
                            }
                            className="h-8 min-w-[180px] px-2 text-xs"
                          />
                        </td>
                        <td className="px-2 py-2 align-top">
                          <Input
                            value={row.exampleVi}
                            onChange={(e) =>
                              updatePreviewCell(
                                row.rowId,
                                'exampleVi',
                                e.target.value
                              )
                            }
                            className="h-8 min-w-[160px] px-2 text-xs"
                          />
                        </td>
                        <td className="px-2 py-2 align-top">
                          <Input
                            value={row.synonymsText}
                            onChange={(e) =>
                              updatePreviewCell(
                                row.rowId,
                                'synonymsText',
                                e.target.value
                              )
                            }
                            className="h-8 min-w-[130px] px-2 text-xs"
                          />
                        </td>
                        <td className="px-2 py-2 text-center align-top">
                          <button
                            type="button"
                            onClick={() => removePreviewRow(row.rowId)}
                            title="Xóa dòng này"
                            className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-500/20 dark:hover:text-rose-300"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {statusBanner && (
              <div className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:border-rose-400/40 dark:bg-rose-500/15 dark:text-rose-200">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{statusBanner.text}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-white/10">
              <p className="text-[11px] text-slate-500">
                Các dòng trùng với từ đã có trong bộ thẻ sẽ được tự động bỏ qua khi lưu.
              </p>

              <Button
                type="button"
                disabled={isSaving || validSaveableRows.length === 0}
                onClick={() => void handleSaveAllToDeck()}
                className="border-b-4 border-emerald-700 bg-emerald-500 px-6 font-extrabold text-white hover:bg-emerald-600"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Đang lưu vào Supabase...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    Lưu tất cả vào bộ thẻ ({validSaveableRows.length})
                  </>
                )}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
