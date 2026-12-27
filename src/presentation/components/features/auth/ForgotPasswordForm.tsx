'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  Loader2,
  Mail,
} from 'lucide-react';
import { createSupabaseBrowserClient } from '@/infrastructure/supabase/client';
import { Badge } from '@/presentation/components/ui/badge';
import { Button } from '@/presentation/components/ui/button';
import { Card } from '@/presentation/components/ui/card';
import { Input } from '@/presentation/components/ui/input';

interface ForgotPasswordFormProps {
  supabaseConfigured?: boolean;
}

const RESEND_COOLDOWN_SECONDS = 60;

export function ForgotPasswordForm({
  supabaseConfigured = true,
}: ForgotPasswordFormProps) {
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!supabaseConfigured) {
      setErrorMsg(
        'Hệ thống chưa được cấu hình kết nối Supabase. Vui lòng liên hệ quản trị viên.'
      );
      return;
    }

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setErrorMsg('Vui lòng nhập địa chỉ email hợp lệ.');
      return;
    }

    if (cooldown > 0) return;

    setIsSubmitting(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const redirectTo = `${window.location.origin}/auth/callback?next=/reset-password`;
      await supabase.auth.resetPasswordForEmail(trimmedEmail, { redirectTo });

      // Neutral message intentionally avoids revealing whether an email exists in the system
      setSubmittedNotice(
        'Nếu email tồn tại trong hệ thống, liên kết đặt lại mật khẩu đã được gửi. Vui lòng kiểm tra hộp thư đến (và thư mục Spam).'
      );
      setCooldown(RESEND_COOLDOWN_SECONDS);
    } catch {
      setErrorMsg(
        'Không thể gửi yêu cầu lúc này. Vui lòng kiểm tra kết nối mạng và thử lại.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md py-6">
      <Card className="space-y-6 p-7 shadow-sm sm:p-8">
        <div className="space-y-2 text-center">
          <Badge className="bg-emerald-50 text-emerald-800 hover:bg-emerald-50 dark:border dark:border-emerald-400/35 dark:bg-emerald-500/20 dark:text-emerald-200">
            <KeyRound className="mr-1.5 h-3.5 w-3.5" strokeWidth={1.75} />
            Khôi phục mật khẩu
          </Badge>
          <h1 className="font-heading text-2xl font-extrabold text-slate-900 dark:text-slate-50">
            Quên mật khẩu?
          </h1>
          <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            Nhập email tài khoản LinguaCore của bạn để nhận liên kết đặt lại mật
            khẩu an toàn.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="forgot-email"
              className="block text-xs font-bold text-slate-700 dark:text-slate-200"
            >
              Địa chỉ email
            </label>
            <Input
              id="forgot-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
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

          {submittedNotice && (
            <div className="flex items-start gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-xs font-semibold leading-relaxed text-emerald-800 dark:border-emerald-400/40 dark:bg-emerald-500/15 dark:text-emerald-200">
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0"
                strokeWidth={1.75}
              />
              <span>{submittedNotice}</span>
            </div>
          )}

          <Button
            type="submit"
            disabled={isSubmitting || cooldown > 0}
            className="h-11 w-full rounded-2xl bg-emerald-700 font-bold text-white shadow-sm hover:bg-emerald-800 disabled:opacity-60 dark:bg-emerald-500 dark:text-emerald-950 dark:hover:bg-emerald-400 [&_svg]:dark:text-emerald-950"
          >
            {isSubmitting ? (
              <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
            ) : (
              <Mail className="h-4 w-4" strokeWidth={1.75} />
            )}
            {cooldown > 0
              ? `Gửi lại sau ${cooldown} giây`
              : submittedNotice
                ? 'Gửi lại liên kết đặt lại mật khẩu'
                : 'Gửi liên kết đặt lại mật khẩu'}
          </Button>
        </form>

        <div className="text-center">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 transition hover:text-emerald-700 dark:text-slate-300 dark:hover:text-emerald-400"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Quay lại trang đăng nhập</span>
          </Link>
        </div>
      </Card>
    </div>
  );
}
