'use client';
import { UI_SOURCE_LOCALE } from '@raylinea/contracts';
import { createDataLayer } from '@raylinea/data';
import { DataProvider } from '@raylinea/data/react';
import { installFormsErrorMap } from '@raylinea/forms';
import { createFormsValidationMessage, createI18nRuntime } from '@raylinea/i18n';
import { ReaderMount, tokenFromAround } from '@raylinea/studio/host';
import { PortalHost } from '@raylinea/ui';
import { type ReactNode, useState } from 'react';
import { API_URL } from '../lib/env';

/**
 * Both are built per mount and never at module scope: Next runs this module on the server too, where
 * module scope is shared by every request, so one visitor's sign-in would be readable by the next.
 */
export function Providers({ children }: { children: ReactNode }) {
  const [i18n] = useState(() => {
    const runtime = createI18nRuntime(UI_SOURCE_LOCALE, 'studio');
    installFormsErrorMap(createFormsValidationMessage(runtime.t));
    return runtime;
  });
  // No sign-in of its own, and no cookie: whoever shows the page lends it a token.
  const [dataLayer] = useState(() =>
    createDataLayer({
      baseUrl: API_URL,
      language: () => i18n.locale,
      borrowed: tokenFromAround(),
      studio: true,
    }),
  );
  return (
    <DataProvider layer={dataLayer}>
      <ReaderMount runtime={i18n}>
        <PortalHost>{children}</PortalHost>
      </ReaderMount>
    </DataProvider>
  );
}
