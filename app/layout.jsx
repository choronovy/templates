import { Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import 'remixicon/fonts/remixicon.css';
import './globals.css';
import { ToastProvider } from '@/components/ui/ToastProvider';

const jakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  display: 'swap'
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  display: 'swap'
});

export const metadata = {
  title: 'chronovyr IG-Bot — Instagram Automation Platform',
  description: 'Platform otomasi Instagram: auto-reply DM, manajemen rule kata kunci, koneksi akun, dan monitoring webhook.'
};

const themeInitScript = `
(function () {
  try {
    var saved = localStorage.getItem('viryo_portfolio_theme');
    var prefersLight = window.matchMedia('(prefers-color-scheme: light)').matches;
    if (saved === 'light' || (!saved && prefersLight)) {
      document.documentElement.setAttribute('data-theme', 'light');
    }
  } catch (e) {}
})();
`;

export default function RootLayout({ children }) {
  return (
    <html
      lang="id"
      suppressHydrationWarning
      style={{
        '--font-sans': `${jakartaSans.style.fontFamily}, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`,
        '--font-mono': `${jetbrainsMono.style.fontFamily}, ui-monospace, SFMono-Regular, Menlo, monospace`
      }}
    >
      <head>
        <link rel="icon" type="image/png" href="/assets/img/chronovyr-icon.png" />
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
