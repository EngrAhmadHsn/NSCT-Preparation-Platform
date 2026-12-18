import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import { getFramework } from '@/lib/content/server';
import { AppHeader } from '@/components/app-header';
import { AuthProvider } from '@/components/AuthProvider';
import { AnalyticsTracker } from '@/components/AnalyticsTracker';
import { FeedbackProvider, FeedbackTrigger } from '@/components/FeedbackDrawer';
import { ThemeApplier } from '@/components/theme-applier';
import { RouteFocus } from '@/components/route-focus';
import './globals.css';

export const metadata: Metadata = {
  referrer: 'same-origin',
  metadataBase: new URL('https://engrahmadhsn.github.io/NSCT-Preparation-Platform/'),
  title: {
    default: 'NSCT 2027 Prep',
    template: '%s · NSCT 2027 Prep',
  },
  description:
    'Prepare for NSCT 2027 with course notes, adaptive practice and timed Mini and Full Mocks. Study as a guest or sign in for private practice sync and public mock rankings.',
  openGraph: {
    title: 'NSCT 2027 Prep',
    description:
      '40-course NSCT prep: handouts, notes, source-grounded AI tutor, offline quizzes, spaced repetition and blueprint-timed mocks. Bring your own API key.',
    type: 'website',
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f9faf6' },
    { media: '(prefers-color-scheme: dark)', color: '#17252b' },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta
          httpEquiv="Content-Security-Policy"
          content="base-uri 'none'; object-src 'none'; form-action 'self'; script-src-attr 'none'"
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var s=JSON.parse(localStorage.getItem('nsct-prep:settings:v1')||'{}');var t=s&&s.ui&&s.ui.theme;var dark=t==='dark'||((t!=='light')&&window.matchMedia('(prefers-color-scheme: dark)').matches);if(dark){document.documentElement.classList.add('dark')}if(s&&s.ui&&s.ui.reduceMotion){document.documentElement.classList.add('reduce-motion')}}catch(e){}})();`,
          }}
        />
      </head>
      <body className="min-h-dvh bg-background text-foreground antialiased" suppressHydrationWarning>
        <AuthProvider>
          <FeedbackProvider>
            <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-card focus:px-3 focus:py-2 focus:text-sm">
              Skip to main content
            </a>
            <ThemeApplier />
            <RouteFocus />
            <AnalyticsTracker />
            <AppHeader programmes={getFramework().sectionII.programmes.map(({ name }) => name)} />
            {children}
            <footer className="site-width pb-6"><FeedbackTrigger /></footer>
          </FeedbackProvider>
        </AuthProvider>
        {process.env.NEXT_PUBLIC_CF_BEACON_TOKEN ? <Script src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon={JSON.stringify({ token: process.env.NEXT_PUBLIC_CF_BEACON_TOKEN })} strategy="afterInteractive" /> : null}
      </body>
    </html>
  );
}
