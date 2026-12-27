'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { createSupabaseBrowserClient } from '@/infrastructure/supabase/client';
import { Badge } from '@/presentation/components/ui/badge';
import { Button } from '@/presentation/components/ui/button';
import { Card } from '@/presentation/components/ui/card';
import { Input } from '@/presentation/components/ui/input';

interface ResetPasswordFormProps {
  supabaseConfigured?: boolean;
}

const MIN_PASSWORD_LENGTH = 8;

export function ResetPasswordForm({
  supabaseConfigured = true,
}: ResetPasswordFormProps) {
  const router = useRouter();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [checkingSession, setCheckingSession] = useState(true);
  const [hasValidSession, setHasValidSession] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!supabaseConfigured) {
      setCheckingSession(false);
      setHasValidSession(false);
      return;
    }

    const supabase = createSupabaseBrowserClient();
    let active = true;

    void supabase.auth.getUser().then(({ data }) => {
      if (!active) return;
      setHasValidSession(Boolean(data.user));
      setCheckingSession(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (
        event === 'PASSWORD_RECOVERY' ||
        event === 'SIGNED_IN' ||
        Boolean(session?.user)
      ) {
        setHasValidSession(true);
        setCheckingSession(false);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [supabaseConfigured]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!supabaseConfigured) {
      setErrorMsg('Hệ thống chưa cấu hình Supabase.');
      return;
    }

    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      setErrorMsg(
        `Mật khẩu mới cần có tối thiểu ${MIN_PASSWORD_LENGTH} ký tự.`
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMsg('Mật khẩu xác nhận không khớp. Vui lòng kiểm tra lại.');
      return;
    }

    setIsSubmitting(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) {
        setErrorMsg(
          error.message ||
            'Không thể cập nhật mật khẩu. Liên kết có thể đã hết hạn.'
        );
        return;
      }

      setSuccessMsg(
        'Đặt lại mật khẩu thành công! Đang chuyển hướng về trang học tập...'
      );
      window.setTimeout(() => {
        router.push('/dashboard');
        router.refresh();
      }, 1200);
    } catch {
      setErrorMsg('Đã có lỗi xảy ra khi cập nhật mật khẩu. Vui lòng thử lại.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md py-6">
      <Card className="space-y-6 p-7 shadow-sm sm:p-8">
        <div className="space-y-2 text-center">
          <Badge className="bg-emerald-50 text-emerald-800 hover:bg-emerald-50 dark:border dark:border-emerald-400/35 dark:bg-emerald-500/20 dark:text-emerald-200">
            <ShieldCheck className="mr-1.5 h-3.5 w-3.5" strokeWidth={1.75} />
            Bảo mật tài khoản
          </Badge>
          <h1 className="font-heading text-2xl font-extrabold text-slate-900 dark:text-slate-50">
            Đặt mật khẩu mới
          </h1>
          <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            Chọn mật khẩu mạnh tối thiểu {MIN_PASSWORD_LENGTH} ký tự để bảo vệ
            tiến độ học tập của bạn.
          </p>
        </div>

        {checkingSession ? (
          <div className="flex flex-col items-center justify-center gap-2 py-8 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <Loader2
              className="h-5 w-5 animate-spin text-emerald-700 dark:text-emerald-400"
              strokeWidth={1.75}
            />
            <span>Đang xác thực phiên khôi phục...</span>
          </div>
        ) : !hasValidSession ? (
          <div className="space-y-4">
            <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold leading-relaxed text-amber-900 dark:border-amber-400/35 dark:bg-amber-500/15 dark:text-amber-200">
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0"
                strokeWidth={1.75}
              />
              <span>
                Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn. Vui lòng
                gửi lại yêu cầu khôi phục mật khẩu mới.
              </span>
            </div>
            <div className="flex flex-col gap-2.5">
              <Link
                href="/forgot-password"
                className="inline-flex h-11 w-full items-center justify-center rounded-2xl bg-emerald-700 px-4 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-800 dark:bg-emerald-500 dark:text-emerald-950 dark:hover:bg-emerald-400"
              >
                Gửi lại liên kết đặt lại mật khẩu
              </Link>
              <Link
                href="/login"
                className="inline-flex h-10 w-full items-center justify-center rounded-2xl border border-slate-200/90 bg-slate-50 px-4 text-xs font-bold text-slate-700 transition hover:bg-slate-100 dark:border-white/15 dark:bg-slate-800/75 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Quay về trang đăng nhập
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="reset-new-password"
                className="block text-xs font-bold text-slate-700 dark:text-slate-200"
              >
                Mật khẩu mới (tối thiểu {MIN_PASSWORD_LENGTH} ký tự)
              </label>
              <div className="relative">
                <Input
                  id="reset-new-password"
                  type={showNewPassword ? 'text' : 'password'}
                  required
                  minLength={MIN_PASSWORD_LENGTH}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Nhập mật khẩu mới..."
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword((prev) => !prev)}
                  aria-label={
                    showNewPassword ? 'Ẩn mật khẩu mới' : 'Hiện mật khẩu mới'
                  }
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-500 transition hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100"
                >
                  {showNewPassword ? (
                    <EyeOff className="h-4 w-4" strokeWidth={1.75} />
                  ) : (
                    <Eye className="h-4 w-4" strokeWidth={1.75} />
                  )}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="reset-confirm-password"
                className="block text-xs font-bold text-slate-700 dark:text-slate-200"
              >
                Xác nhận mật khẩu mới
              </label>
              <div className="relative">
                <Input
                  id="reset-confirm-password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  required
                  minLength={MIN_PASSWORD_LENGTH}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Nhập lại mật khẩu mới..."
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={
                    showConfirmPassword
                      ? 'Ẩn mật khẩu xác nhận'
                      : 'Hiện mật khẩu xác nhận'
                  }
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-500 transition hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-4 w-4" strokeWidth={1.75} />
                  ) : (
                    <Eye className="h-4 w-4" strokeWidth={1.75} />
                  )}
                </button>
              </div>
            </div>

            {errorMsg && (
              <div className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:border-rose-400/40 dark:bg-rose-500/15 dark:text-rose-200">
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0"
                  strokeWidth={1.75}
                />
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div className="flex items-start gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800 dark:border-emerald-400/40 dark:bg-emerald-500/15 dark:text-emerald-200">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0"
                  strokeWidth={1.75}
                />
                <span>{successMsg}</span>
              </div>
            )}

            <Button
              type="submit"
              disabled={isSubmitting || Boolean(successMsg)}
              className="h-11 w-full rounded-2xl bg-emerald-700 font-bold text-white shadow-sm hover:bg-emerald-800 disabled:opacity-60 dark:bg-emerald-500 dark:text-emerald-950 dark:hover:bg-emerald-400 [&_svg]:dark:text-emerald-950"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
              ) : (
                <Lock className="h-4 w-4" strokeWidth={1.75} />
              )}
              {isSubmitting ? 'Đang cập nhật...' : 'Cập nhật mật khẩu mới'}
            </Button>
          </form>
        )}
      </Card>
    </div>
  );
}
