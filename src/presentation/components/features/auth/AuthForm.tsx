'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  LogIn,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import { ProfileTargetGoal } from '@/core/entities/profile.entity';
import { createSupabaseBrowserClient } from '@/infrastructure/supabase/client';
import { Badge } from '@/presentation/components/ui/badge';
import { Button } from '@/presentation/components/ui/button';
import { Card } from '@/presentation/components/ui/card';
import { Input } from '@/presentation/components/ui/input';
import {
  buildAuthHref,
  sanitizeInternalRedirectPath,
} from '@/shared/utils/auth-redirect';

interface AuthFormProps {
  mode: 'login' | 'register';
  redirectTo?: string;
  showRedirectNotice?: boolean;
  initialError?: string | null;
  supabaseConfigured?: boolean;
}

const GOALS: ProfileTargetGoal[] = ['IELTS', 'TOEIC', 'Giao tiếp'];

export function AuthForm({
  mode,
  redirectTo = '/',
  showRedirectNotice = false,
  initialError = null,
  supabaseConfigured = true,
}: AuthFormProps) {
  const router = useRouter();
  const isRegister = mode === 'register';

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [targetGoal, setTargetGoal] = useState<ProfileTargetGoal>('IELTS');
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(initialError);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const safeRedirectTo = sanitizeInternalRedirectPath(redirectTo, '/');
  const switchTargetHref = buildAuthHref(
    isRegister ? '/login' : '/register',
    showRedirectNotice ? safeRedirectTo : null
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!supabaseConfigured) {
      setErrorMsg(
        'Chưa cấu hình NEXT_PUBLIC_SUPABASE_URL và NEXT_PUBLIC_SUPABASE_ANON_KEY trong .env.local.'
      );
      return;
    }

    setIsLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();

      if (isRegister) {
        if (!fullName.trim()) {
          setErrorMsg('Vui lòng nhập họ tên hiển thị.');
          setIsLoading(false);
          return;
        }
        if (password.length < 6) {
          setErrorMsg('Mật khẩu cần có ít nhất 6 ký tự.');
          setIsLoading(false);
          return;
        }

        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback?redirectTo=${encodeURIComponent(safeRedirectTo)}`,
            data: {
              full_name: fullName.trim(),
              target_goal: targetGoal,
            },
          },
        });

        if (error) {
          setErrorMsg(error.message);
          return;
        }

        if (data.session) {
          router.push(safeRedirectTo);
          router.refresh();
          return;
        }

        setSuccessMsg(
          'Đăng ký thành công! Vui lòng kiểm tra hộp thư email để xác nhận tài khoản trước khi đăng nhập.'
        );
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (error) {
          setErrorMsg(
            error.message === 'Invalid login credentials'
              ? 'Email hoặc mật khẩu không chính xác.'
              : error.message
          );
          return;
        }

        router.push(safeRedirectTo);
        router.refresh();
      }
    } catch {
      setErrorMsg('Đã có lỗi xảy ra. Vui lòng thử lại.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    if (!supabaseConfigured) {
      setErrorMsg(
        'Chưa cấu hình NEXT_PUBLIC_SUPABASE_URL và NEXT_PUBLIC_SUPABASE_ANON_KEY trong .env.local.'
      );
      return;
    }

    setIsGoogleLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback?redirectTo=${encodeURIComponent(safeRedirectTo)}`,
        },
      });
      if (error) {
        setErrorMsg(error.message);
        setIsGoogleLoading(false);
      }
    } catch {
      setErrorMsg('Không thể khởi tạo đăng nhập Google.');
      setIsGoogleLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md py-6">
      <Card className="space-y-6 p-7 shadow-md sm:p-8">
        <div className="space-y-2 text-center">
          <Badge className="bg-emerald-50 text-emerald-700 hover:bg-emerald-50 dark:border dark:border-emerald-400/35 dark:bg-emerald-500/20 dark:text-emerald-200">
            <Sparkles className="mr-1.5 h-3.5 w-3.5" />
            LinguaCore Account
          </Badge>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-50">
            {isRegister ? 'Tạo tài khoản học tập' : 'Chào mừng trở lại'}
          </h1>
          <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            {isRegister
              ? 'Lưu chuỗi Streak, lịch ôn Flashcard SM-2 và phân tích tiến độ mỗi ngày.'
              : 'Đăng nhập để tiếp tục giữ chuỗi Streak và đồng bộ tiến độ trên Supabase.'}
          </p>
        </div>

        {showRedirectNotice && (
          <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50/90 px-4 py-3 text-xs font-semibold leading-relaxed text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <span>
              Vui lòng đăng nhập hoặc tạo tài khoản miễn phí để sử dụng tính năng học tập này.
            </span>
          </div>
        )}

        <Button
          type="button"
          variant="outline"
          disabled={isGoogleLoading || isLoading}
          onClick={() => void handleGoogleSignIn()}
          className="h-11 w-full rounded-2xl border-2 font-bold text-slate-800 hover:bg-slate-50 dark:border-white/15 dark:bg-slate-800/80 dark:text-slate-100 dark:hover:bg-slate-800"
        >
          {isGoogleLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
          )}
          Tiếp tục với Google
        </Button>

        <div className="relative flex items-center justify-center">
          <div className="h-px w-full bg-slate-200 dark:bg-white/15" />
          <span className="bg-white px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:bg-slate-900 dark:text-slate-400">
            hoặc Email
          </span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegister && (
            <>
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  Họ và tên
                </label>
                <Input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nguyễn Văn A"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  Mục tiêu học chính
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {GOALS.map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setTargetGoal(g)}
                      className={`rounded-xl border-2 px-2 py-2 text-xs font-bold transition ${
                        targetGoal === g
                          ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-400/50 dark:bg-indigo-500/20 dark:text-indigo-200'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300 dark:hover:border-white/20 dark:hover:bg-slate-800'
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">
              Email
            </label>
            <Input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
              Mật khẩu
            </label>
            <Input
              type="password"
              required
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
            {!isRegister && (
              <div className="flex justify-end pt-0.5">
                <Link
                  href="/forgot-password"
                  className="text-xs font-semibold text-emerald-700 transition hover:underline dark:text-emerald-400"
                >
                  Quên mật khẩu?
                </Link>
              </div>
            )}
          </div>

          {errorMsg && (
            <div className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:border-rose-400/40 dark:bg-rose-500/15 dark:text-rose-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="flex items-start gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800 dark:border-emerald-400/40 dark:bg-emerald-500/15 dark:text-emerald-200">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          <Button
            type="submit"
            disabled={isLoading || isGoogleLoading}
            className="h-11 w-full rounded-2xl bg-emerald-700 font-bold text-white shadow-sm hover:bg-emerald-800 dark:bg-emerald-500 dark:text-emerald-950 dark:hover:bg-emerald-400 [&_svg]:dark:text-emerald-950"
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : isRegister ? (
              <UserPlus className="h-4 w-4" />
            ) : (
              <LogIn className="h-4 w-4" />
            )}
            {isRegister ? 'Tạo tài khoản' : 'Đăng nhập'}
          </Button>
        </form>

        <p className="text-center text-xs text-slate-600 dark:text-slate-400">
          {isRegister ? (
            <>
              Đã có tài khoản?{' '}
              <Link
                href={switchTargetHref}
                className="font-bold text-emerald-600 hover:underline dark:text-emerald-400"
              >
                Đăng nhập ngay
              </Link>
            </>
          ) : (
            <>
              Chưa có tài khoản?{' '}
              <Link
                href={switchTargetHref}
                className="font-bold text-emerald-600 hover:underline dark:text-emerald-400"
              >
                Đăng ký miễn phí
              </Link>
            </>
          )}
        </p>
      </Card>
    </div>
  );
}
