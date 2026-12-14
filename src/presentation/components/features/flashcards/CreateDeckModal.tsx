'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  Globe,
  Loader2,
  Lock,
  Plus,
} from 'lucide-react';
import { DeckCategory } from '@/application/dtos/flashcard.dto';
import { CEFRLevel } from '@/core/entities/flashcard.entity';
import { createDeckAction } from '@/presentation/actions/flashcard.actions';
import { Button } from '@/presentation/components/ui/button';
import { Input } from '@/presentation/components/ui/input';
import { Modal } from '@/presentation/components/ui/modal';
import { Textarea } from '@/presentation/components/ui/textarea';

interface CreateDeckModalProps {
  onCreated?: (deckId: string) => void;
}

const LEVELS: CEFRLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
const CATEGORIES: DeckCategory[] = ['IELTS', 'TOEIC', 'Giao tiếp', 'Cá nhân'];

export function CreateDeckModal({ onCreated }: CreateDeckModalProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [cefrLevel, setCefrLevel] = useState<CEFRLevel>('B1');
  const [category, setCategory] = useState<DeckCategory>('Cá nhân');
  const [isPublic, setIsPublic] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setCefrLevel('B1');
    setCategory('Cá nhân');
    setIsPublic(false);
    setErrorMsg(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setErrorMsg(null);
    setIsSubmitting(true);

    const result = await createDeckAction({
      title,
      description,
      cefrLevel,
      category,
      isPublic,
    });

    setIsSubmitting(false);

    if (!result.ok) {
      setErrorMsg(result.error);
      return;
    }

    const createdDeckId = result.data.id;
    setOpen(false);
    resetForm();

    if (onCreated) {
      onCreated(createdDeckId);
    } else {
      router.push(`/flashcards/${createdDeckId}`);
      router.refresh();
    }
  };

  return (
    <>
      <Button
        type="button"
        onClick={() => setOpen(true)}
        className="border-b-4 border-emerald-700 bg-emerald-500 font-extrabold text-white hover:bg-emerald-600 active:translate-y-0.5 active:border-b-2"
      >
        <Plus className="h-4 w-4 stroke-[2.5]" />
        Tạo bộ thẻ mới
      </Button>

      <Modal
        open={open}
        onOpenChange={(nextOpen) => {
          setOpen(nextOpen);
          if (!nextOpen) setErrorMsg(null);
        }}
        title="Tạo bộ Flashcard mới"
        description="Thiết lập thông tin bộ thẻ để bắt đầu thêm từ vựng và ôn tập theo thuật toán SM-2."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">
              Tên bộ thẻ <span className="text-rose-500">*</span>
            </label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="VD: Từ vựng IELTS Chủ đề Môi trường"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">
              Mô tả ngắn
            </label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Mục tiêu hoặc ghi chú nhanh cho bộ thẻ này..."
              rows={2}
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">
              Danh mục
            </label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`rounded-xl border-2 px-3 py-2 text-xs font-bold transition ${
                    category === cat
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-400/50 dark:bg-indigo-500/20 dark:text-indigo-200'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300 dark:hover:border-white/20 dark:hover:bg-slate-800'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">
              Trình độ (CEFR)
            </label>
            <div className="grid grid-cols-6 gap-2">
              {LEVELS.map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setCefrLevel(lvl)}
                  className={`rounded-xl border-2 py-2 font-mono text-xs font-extrabold transition ${
                    cefrLevel === lvl
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300 dark:hover:border-white/20 dark:hover:bg-slate-800'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">
              Quyền riêng tư
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setIsPublic(false)}
                className={`flex items-center gap-2.5 rounded-2xl border-2 p-3 text-left transition ${
                  !isPublic
                    ? 'border-indigo-500 bg-indigo-50/70 text-indigo-900 dark:border-indigo-400/50 dark:bg-indigo-500/20 dark:text-indigo-200'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300 dark:hover:border-white/20 dark:hover:bg-slate-800'
                }`}
              >
                <Lock className="h-4 w-4 shrink-0" />
                <div>
                  <p className="text-xs font-extrabold">Riêng tư</p>
                  <p className="text-[11px] opacity-80">Chỉ mình tôi xem</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setIsPublic(true)}
                className={`flex items-center gap-2.5 rounded-2xl border-2 p-3 text-left transition ${
                  isPublic
                    ? 'border-emerald-500 bg-emerald-50/70 text-emerald-900 dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300 dark:hover:border-white/20 dark:hover:bg-slate-800'
                }`}
              >
                <Globe className="h-4 w-4 shrink-0" />
                <div>
                  <p className="text-xs font-extrabold">Công khai</p>
                  <p className="text-[11px] opacity-80">Mọi người cùng học</p>
                </div>
              </button>
            </div>
          </div>

          {errorMsg && (
            <div className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:border-rose-400/40 dark:bg-rose-500/15 dark:text-rose-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4 dark:border-white/10">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              Hủy
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="border-b-4 border-emerald-700 bg-emerald-500 font-extrabold text-white hover:bg-emerald-600"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Đang tạo...
                </>
              ) : (
                'Tạo bộ thẻ'
              )}
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
