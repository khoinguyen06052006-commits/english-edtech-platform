import type { Metadata, Viewport } from 'next';
import { JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import { isSupabaseConfigured } from '@/infrastructure/supabase/config';
import { createSupabaseServerClient } from '@/infrastructure/supabase/server';
import { CommandPalette } from '@/components/navigation/CommandPalette';
import { TimeboxSessionRail } from '@/components/timebox/TimeboxSessionRail';
import { SiteHeader } from '@/presentation/components/layout/SiteHeader';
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

const plusJakarta = Plus_Jakarta_Sans({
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
          .select('current_streak')
          .eq('id', user.id)
          .maybeSingle();

        if (profile) {
          currentStreak = profile.current_streak;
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
      className={`${plusJakarta.variable} ${jetbrainsMono.variable}`}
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
                    <SiteHeader
                      isAuthenticated={isAuthenticated}
                      currentStreak={currentStreak}
                    />
                    <CommandPalette isAuthenticated={isAuthenticated} />
                    <main className="lc-main-shell relative z-10 mx-auto max-w-6xl px-4 py-6 pb-20 sm:px-6 lg:pb-8">
                      {children}
                    </main>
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
