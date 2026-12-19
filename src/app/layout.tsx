import type { Metadata, Viewport } from 'next';
import { Be_Vietnam_Pro, Inter, JetBrains_Mono } from 'next/font/google';
import { isSupabaseConfigured } from '@/infrastructure/supabase/config';
import { createSupabaseServerClient } from '@/infrastructure/supabase/server';
import { CommandPalette } from '@/components/navigation/CommandPalette';
import { TimeboxSessionRail } from '@/components/timebox/TimeboxSessionRail';
import { AppShell } from '@/presentation/components/layout/AppShell';
import { PersistentStudyMiniDock } from '@/presentation/components/layout/PersistentStudyMiniDock';
import { AccentPreferenceProvider } from '@/presentation/components/providers/AccentPreferenceProvider';
import { BackgroundStudioProvider } from '@/presentation/components/providers/BackgroundStudioProvider';
import { ExperiencePreferencesProvider } from '@/presentation/components/providers/ExperiencePreferencesProvider';
import { FocusModeProvider } from '@/presentation/components/providers/FocusModeProvider';
import { GlobalStudyDockProvider } from '@/presentation/components/providers/GlobalStudyDockProvider';
import { LocalAiProvider } from '@/presentation/components/providers/LocalAiProvider';
import { PwaRegister } from '@/presentation/components/shared/PwaRegister';
import { OfflineSyncDaemon } from '@/presentation/components/shared/OfflineSyncDaemon';
import { BackgroundStudioRoot } from '@/presentation/components/shared/BackgroundStudioRoot';
import './globals.css';

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ['latin', 'vietnamese'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-heading',
});

const inter = Inter({
  subsets: ['latin', 'vietnamese'],
  variable: '--font-sans',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
});

export const metadata: Metadata = {
  title: 'LinguaCore — Nền Tảng Học Tiếng Anh Thông Minh',
  description:
    'Học từ vựng, ngữ pháp và luyện thi IELTS/TOEIC với Flashcard SRS 3D, Bài Đọc, Ngữ Pháp, Bài Test Từ Vựng và Hồ sơ phân tích tiến độ.',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'LinguaCore',
  },
};

export const viewport: Viewport = {
  themeColor: '#0B1120',
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  let isAuthenticated = false;
  let currentStreak = 0;
  let userDisplayName: string | null = null;

  if (isSupabaseConfigured()) {
    try {
      const supabase = createSupabaseServerClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        isAuthenticated = true;
        const { data: profile } = await supabase
          .from('profiles')
          .select('current_streak, full_name')
          .eq('id', user.id)
          .maybeSingle();

        if (profile) {
          currentStreak = profile.current_streak;
          userDisplayName = profile.full_name;
        }
        if (!userDisplayName) {
          userDisplayName =
            typeof user.user_metadata?.full_name === 'string'
              ? user.user_metadata.full_name
              : user.email?.split('@')[0] ?? null;
        }
      }
    } catch {
      // Safe fallback when cookies/Supabase are unavailable
    }
  }

  return (
    <html
      lang="vi"
      suppressHydrationWarning
      className={`${beVietnamPro.variable} ${inter.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen font-sans">
        <ExperiencePreferencesProvider>
          <BackgroundStudioProvider>
            <FocusModeProvider>
              <GlobalStudyDockProvider>
                <AccentPreferenceProvider>
                  <LocalAiProvider>
                    <PwaRegister />
                    <OfflineSyncDaemon />
                    <BackgroundStudioRoot />
                    <AppShell
                      isAuthenticated={isAuthenticated}
                      currentStreak={currentStreak}
                      userDisplayName={userDisplayName}
                    >
                      {children}
                    </AppShell>
                    <CommandPalette isAuthenticated={isAuthenticated} />
                    <PersistentStudyMiniDock isAuthenticated={isAuthenticated} />
                    <TimeboxSessionRail />
                  </LocalAiProvider>
                </AccentPreferenceProvider>
              </GlobalStudyDockProvider>
            </FocusModeProvider>
          </BackgroundStudioProvider>
        </ExperiencePreferencesProvider>
      </body>
    </html>
  );
}
