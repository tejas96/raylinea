'use client';
import { LIVE_LANGUAGES, UI_SOURCE_LOCALE } from '@raylinea/domain';
import { documentLanguageOf } from '@raylinea/i18n';
import { LanguageProvider } from '@raylinea/ui';
import { Suspense } from 'react';
import { CrashPage } from './CrashPage';

const nothing = () => undefined;

/** The crash page with a document of its own, in the language the broken one had. */
export function WholeCrash({ onRetry }: { onRetry: () => void }) {
  const shown = typeof document === 'undefined' ? '' : document.documentElement.lang;
  const language = LIVE_LANGUAGES.find((each) => each === shown) ?? UI_SOURCE_LOCALE;
  return (
    <html {...documentLanguageOf(language)}>
      <body>
        <Suspense>
          <LanguageProvider language={language} follow={null} market={null} onChosen={nothing}>
            <CrashPage onRetry={onRetry} />
          </LanguageProvider>
        </Suspense>
      </body>
    </html>
  );
}
