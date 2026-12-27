'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Shield,
  Trash2,
} from 'lucide-react';
import { createSupabaseBrowserClient } from '@/infrastructure/supabase/client';
import { Button } from '@/presentation/components/ui/button';
import { Card } from '@/presentation/components/ui/card';
import { Input } from '@/presentation/components/ui/input';
import { Modal } from '@/presentation/components/ui/modal';

const MIN_PASSWORD_LENGTH = 8;
const DELETE_CONFIRMATION_TEXT = 'XOA TAI KHOAN';

interface AccountManagementPanelProps {
  userEmail: string | null;
}

export function AccountManagementPanel({
  userEmail,
}: AccountManagementPanelProps) {
  const router = useRouter();

  // Direct password change state
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [showConfirmPwd, setShowConfirmPwd] = useState(false);
  const [isUpdatingPwd, setIsUpdatingPwd] = useState(false);
  const [pwdFeedback, setPwdFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Export JSON state
  const [isExporting, setIsExporting] = useState(false);
  const [exportFeedback, setExportFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Account deletion 2-step confirmation modal state
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteConfirmInput, setDeleteConfirmInput] = useState('');
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const canConfirmDelete =
    deleteConfirmInput.trim() === DELETE_CONFIRMATION_TEXT &&
    !isDeletingAccount;

  const handlePasswordChange = async (e: FormEvent) => {
    e.preventDefault();
    setPwdFeedback(null);

    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      setPwdFeedback({
        type: 'error',
        text: `Mật khẩu mới cần có tối thiểu ${MIN_PASSWORD_LENGTH} ký tự.`,
      });
      return;
    }

    if (newPassword !== confirmPassword) {
      setPwdFeedback({
        type: 'error',
        text: 'Mật khẩu xác nhận không khớp. Vui lòng kiểm tra lại.',
      });
      return;
    }

    setIsUpdatingPwd(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) {
        setPwdFeedback({
          type: 'error',
          text:
            error.message ||
            'Không thể đổi mật khẩu lúc này. Vui lòng thử đăng nhập lại rồi thao tác.',
        });
        return;
      }

      setNewPassword('');
      setConfirmPassword('');
      setPwdFeedback({
        type: 'success',
        text: 'Đã cập nhật mật khẩu mới thành công!',
      });
    } catch {
      setPwdFeedback({
        type: 'error',
        text: 'Đã xảy ra lỗi khi đổi mật khẩu. Vui lòng thử lại.',
      });
    } finally {
      setIsUpdatingPwd(false);
    }
  };

  const handleExportJson = async () => {
    setIsExporting(true);
    setExportFeedback(null);

    try {
      const response = await fetch('/api/account/export', {
        method: 'GET',
        cache: 'no-store',
      });

      if (!response.ok) {
        let errText = 'Không thể tải dữ liệu cá nhân lúc này.';
        try {
          const payload = (await response.json()) as { error?: string };
          if (payload?.error) errText = payload.error;
        } catch {
          // Use default error text
        }
        setExportFeedback({ type: 'error', text: errText });
        return;
      }

      const blob = await response.blob();
      const today = new Date().toISOString().slice(0, 10);
      const url = window.URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `linguacore-my-data-${today}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.URL.revokeObjectURL(url);

      setExportFeedback({
        type: 'success',
        text: `Đã tải xuống tệp linguacore-my-data-${today}.json thành công.`,
      });
    } catch {
      setExportFeedback({
        type: 'error',
        text: 'Không thể kết nối máy chủ để xuất dữ liệu. Vui lòng kiểm tra mạng.',
      });
    } finally {
      setIsExporting(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!canConfirmDelete) return;
    setIsDeletingAccount(true);
    setDeleteError(null);

    try {
      const response = await fetch('/api/account/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          confirmation: deleteConfirmInput.trim(),
        }),
      });

      if (!response.ok) {
        let errText = 'Không thể xóa tài khoản lúc này.';
        try {
          const payload = (await response.json()) as { error?: string };
          if (payload?.error) errText = payload.error;
        } catch {
          // Use default error text
        }
        setDeleteError(errText);
        setIsDeletingAccount(false);
        return;
      }

      // Clean up local LinguaCore caches on this device
      if (typeof window !== 'undefined') {
        try {
          const keysToRemove: string[] = [];
          for (let i = 0; i < window.localStorage.length; i += 1) {
            const k = window.localStorage.key(i);
            if (k && (k.startsWith('linguacore_') || k.startsWith('lc_'))) {
              keysToRemove.push(k);
            }
          }
          keysToRemove.forEach((k) => window.localStorage.removeItem(k));
        } catch {
          // Ignore storage errors
        }
      }

      setDeleteModalOpen(false);
      router.push('/');
      router.refresh();
    } catch {
      setDeleteError('Lỗi kết nối mạng khi xóa tài khoản. Vui lòng thử lại.');
      setIsDeletingAccount(false);
    }
  };

  return (
    <>
      <Card className="space-y-6 p-6">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:border dark:border-emerald-400/30 dark:bg-emerald-500/20 dark:text-emerald-300">
            <Shield className="h-5 w-5" strokeWidth={1.75} />
          </span>
          <div>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
              Tài khoản &amp; Dữ liệu cá nhân
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Đổi mật khẩu trực tiếp, sao lưu toàn bộ lịch sử học (JSON) hoặc
              quản lý quyền riêng tư tài khoản
            </p>
          </div>
        </div>

        {/* 1. Direct Password Change */}
        <form
          onSubmit={handlePasswordChange}
          className="space-y-4 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 sm:p-5 dark:border-white/10 dark:bg-slate-800/75"
        >
          <div className="flex items-center gap-2">
            <KeyRound
              className="h-4 w-4 text-emerald-700 dark:text-emerald-400"
              strokeWidth={1.75}
            />
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Đổi mật khẩu trực tiếp
            </h3>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="profile-new-password"
                className="block text-xs font-bold text-slate-700 dark:text-slate-200"
              >
                Mật khẩu mới (tối thiểu {MIN_PASSWORD_LENGTH} ký tự)
              </label>
              <div className="relative">
                <Input
                  id="profile-new-password"
                  type={showNewPwd ? 'text' : 'password'}
                  minLength={MIN_PASSWORD_LENGTH}
                  required
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPwd((prev) => !prev)}
                  aria-label={showNewPwd ? 'Ẩn mật khẩu mới' : 'Hiện mật khẩu mới'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100"
                >
                  {showNewPwd ? (
                    <EyeOff className="h-4 w-4" strokeWidth={1.75} />
                  ) : (
                    <Eye className="h-4 w-4" strokeWidth={1.75} />
                  )}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="profile-confirm-password"
                className="block text-xs font-bold text-slate-700 dark:text-slate-200"
              >
                Xác nhận mật khẩu mới
              </label>
              <div className="relative">
                <Input
                  id="profile-confirm-password"
                  type={showConfirmPwd ? 'text' : 'password'}
                  minLength={MIN_PASSWORD_LENGTH}
                  required
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPwd((prev) => !prev)}
                  aria-label={
                    showConfirmPwd
                      ? 'Ẩn mật khẩu xác nhận'
                      : 'Hiện mật khẩu xác nhận'
                  }
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100"
                >
                  {showConfirmPwd ? (
                    <EyeOff className="h-4 w-4" strokeWidth={1.75} />
                  ) : (
                    <Eye className="h-4 w-4" strokeWidth={1.75} />
                  )}
                </button>
              </div>
            </div>
          </div>

          {pwdFeedback && (
            <div
              className={`flex items-center gap-2 rounded-2xl border px-3.5 py-2.5 text-xs font-semibold ${
                pwdFeedback.type === 'success'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-400/40 dark:bg-emerald-500/15 dark:text-emerald-200'
                  : 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-400/40 dark:bg-rose-500/15 dark:text-rose-200'
              }`}
            >
              {pwdFeedback.type === 'success' ? (
                <CheckCircle2
                  className="h-4 w-4 shrink-0"
                  strokeWidth={1.75}
                />
              ) : (
                <AlertCircle
                  className="h-4 w-4 shrink-0"
                  strokeWidth={1.75}
                />
              )}
              <span>{pwdFeedback.text}</span>
            </div>
          )}

          <div className="flex justify-end">
            <Button
              type="submit"
              disabled={isUpdatingPwd}
              className="rounded-xl bg-emerald-700 px-5 font-bold text-white shadow-sm hover:bg-emerald-800 dark:bg-emerald-500 dark:text-emerald-950 dark:hover:bg-emerald-400 [&_svg]:dark:text-emerald-950"
            >
              {isUpdatingPwd ? (
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
              ) : (
                <KeyRound className="h-4 w-4" strokeWidth={1.75} />
              )}
              {isUpdatingPwd ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}
            </Button>
          </div>
        </form>

        {/* 2. Export Personal Data (JSON) */}
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 sm:flex-row sm:items-center sm:p-5 dark:border-white/10 dark:bg-slate-800/75">
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Xuất toàn bộ dữ liệu học tập cá nhân (JSON)
            </h3>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Tải bản sao lưu đầy đủ gồm hồ sơ, tiến độ Flashcard SM-2/FSRS, nhật
              ký ngày, lịch sử bài Test, tiến độ Bài Đọc &amp; Ngữ Pháp, Nhật ký
              học và Báo lỗi nội dung của riêng bạn.
            </p>
            {exportFeedback && (
              <p
                className={`pt-1 text-xs font-semibold ${
                  exportFeedback.type === 'success'
                    ? 'text-emerald-700 dark:text-emerald-300'
                    : 'text-rose-700 dark:text-rose-300'
                }`}
              >
                {exportFeedback.text}
              </p>
            )}
          </div>

          <Button
            type="button"
            variant="outline"
            disabled={isExporting}
            onClick={() => void handleExportJson()}
            className="shrink-0 rounded-xl border-slate-300 bg-white font-bold text-slate-800 shadow-sm hover:bg-slate-50 dark:border-white/15 dark:bg-slate-900/80 dark:text-slate-100 dark:hover:bg-slate-900"
          >
            {isExporting ? (
              <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
            ) : (
              <Download className="h-4 w-4" strokeWidth={1.75} />
            )}
            {isExporting ? 'Đang xuất JSON...' : 'Tải dữ liệu cá nhân (JSON)'}
          </Button>
        </div>

        {/* 3. Danger Zone: Permanent Account Deletion */}
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-rose-200/90 bg-rose-50/45 p-4 sm:flex-row sm:items-center sm:p-5 dark:border-rose-400/35 dark:bg-rose-500/10">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-rose-700 dark:text-rose-300">
              <AlertTriangle className="h-4 w-4" strokeWidth={1.75} />
              <h3 className="text-sm font-bold">
                Xóa vĩnh viễn tài khoản LinguaCore
              </h3>
            </div>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Xóa hoàn toàn tài khoản{' '}
              <span className="font-semibold text-slate-800 dark:text-slate-100">
                {userEmail || 'hiện tại'}
              </span>{' '}
              cùng toàn bộ dữ liệu học tập gắn với tài khoản trên Supabase. Thao
              tác này không thể khôi phục.
            </p>
          </div>

          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setDeleteConfirmInput('');
              setDeleteError(null);
              setDeleteModalOpen(true);
            }}
            className="shrink-0 rounded-xl border-rose-300 bg-white font-bold text-rose-700 shadow-sm hover:bg-rose-50 hover:text-rose-800 dark:border-rose-400/45 dark:bg-rose-500/20 dark:text-rose-200 dark:hover:bg-rose-500/30"
          >
            <Trash2 className="h-4 w-4" strokeWidth={1.75} />
            Xóa tài khoản
          </Button>
        </div>
      </Card>

      {/* 2-Step Account Deletion Confirmation Modal */}
      <Modal
        open={deleteModalOpen}
        onOpenChange={(open) => {
          if (!isDeletingAccount) {
            setDeleteModalOpen(open);
          }
        }}
        title="Xác nhận xóa vĩnh viễn tài khoản?"
        description="Hành động này sẽ xóa hoàn toàn tài khoản và mọi tiến độ học tập liên quan. Bạn nên tải bản sao lưu JSON trước khi tiếp tục."
      >
        <div className="space-y-4">
          <div className="rounded-2xl border border-rose-200 bg-rose-50/75 p-4 text-xs leading-relaxed text-rose-900 dark:border-rose-400/35 dark:bg-rose-500/15 dark:text-rose-200">
            <p className="font-bold">Dữ liệu sẽ bị xóa vĩnh viễn (ON DELETE CASCADE):</p>
            <ul className="mt-1.5 list-disc space-y-1 pl-4">
              <li>Tài khoản đăng nhập &amp; Hồ sơ cá nhân</li>
              <li>Toàn bộ tiến độ Flashcard SM-2/FSRS, Bài Đọc &amp; Ngữ Pháp</li>
              <li>Nhật ký học hằng ngày, chuỗi Streak, bài Test &amp; Nhật ký viết</li>
            </ul>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="delete-account-confirm-input"
              className="block text-xs font-bold text-slate-700 dark:text-slate-200"
            >
              Nhập chính xác cụm từ{' '}
              <span className="rounded bg-rose-100 px-1.5 py-0.5 font-mono text-rose-800 dark:bg-rose-500/25 dark:text-rose-200">
                {DELETE_CONFIRMATION_TEXT}
              </span>{' '}
              để mở khóa nút xóa:
            </label>
            <Input
              id="delete-account-confirm-input"
              type="text"
              autoComplete="off"
              value={deleteConfirmInput}
              onChange={(e) => setDeleteConfirmInput(e.target.value)}
              placeholder={DELETE_CONFIRMATION_TEXT}
            />
          </div>

          {deleteError && (
            <div className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:border-rose-400/40 dark:bg-rose-500/15 dark:text-rose-200">
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0"
                strokeWidth={1.75}
              />
              <span>{deleteError}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <Button
              type="button"
              variant="outline"
              disabled={isDeletingAccount}
              onClick={() => setDeleteModalOpen(false)}
            >
              Hủy
            </Button>
            <Button
              type="button"
              disabled={!canConfirmDelete}
              onClick={() => void handleDeleteAccount()}
              className="rounded-xl bg-rose-600 font-bold text-white shadow-sm hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isDeletingAccount ? (
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
              ) : (
                <Trash2 className="h-4 w-4" strokeWidth={1.75} />
              )}
              {isDeletingAccount ? 'Đang xóa tài khoản...' : 'Xóa vĩnh viễn'}
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
