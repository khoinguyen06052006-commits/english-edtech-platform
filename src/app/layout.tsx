import type { Metadata, Viewport } from 'next';
import { Be_Vietnam_Pro, Inter, JetBrains_Mono } from 'next/font/google';
import { getCachedUserSessionSummary } from '@/infrastructure/queries/session.queries';
import {
  getSiteUrl,
  SITE_DEFAULT_TITLE,
  SITE_DESCRIPTION,
  SITE_NAME,
} from '@/shared/seo/site-config';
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
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: SITE_DEFAULT_TITLE,
    template: '%s | LinguaCore',
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: [
    'học tiếng Anh',
    'tự học tiếng Anh A1-C2',
    'từ vựng tiếng Anh',
    'flashcard tiếng Anh',
    'cây từ vựng mindmap',
    'bài đọc tiếng Anh phân cấp',
    'ngữ pháp tiếng Anh',
    'luyện thi IELTS',
    'luyện thi TOEIC',
    'phát âm 44 âm IPA',
    'LinguaCore',
  ],
  openGraph: {
    type: 'website',
    locale: 'vi_VN',
    url: '/',
    siteName: SITE_NAME,
    title: SITE_DEFAULT_TITLE,
    description: SITE_DESCRIPTION,
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE_DEFAULT_TITLE,
    description: SITE_DESCRIPTION,
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: SITE_NAME,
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
  const session = await getCachedUserSessionSummary();
  const isAuthenticated = session.isAuthenticated;
  const currentStreak = session.currentStreak;
  const userDisplayName = session.displayName;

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
