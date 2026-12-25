import './tokens.css';
import { ThemeProvider } from 'next-themes';
import { language } from '../i18n/catalog';

export function DocumentShell({ locale, children }: { locale: string; children: React.ReactNode }) {
  const { dir } = language(locale, 'Home');
  return (
    <html lang={locale} dir={dir} suppressHydrationWarning>
      <body>
        <ThemeProvider
          attribute="class"
          storageKey="raylinea-site-theme"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
