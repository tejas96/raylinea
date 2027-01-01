'use client';
import { UI_SOURCE_LOCALE } from '@raylinea/contracts';
import { createDataLayer } from '@raylinea/data';
import { DataProvider } from '@raylinea/data/react';
import { installFormsErrorMap } from '@raylinea/forms';
import { createFormsValidationMessage, createI18nRuntime } from '@raylinea/i18n';
import { inPhoneWebView, ReaderMount, tokenFromPhone } from '@raylinea/studio/host';
import { PortalHost } from '@raylinea/ui';
import { type ReactNode, useState } from 'react';
import { BillingDenialHost } from '../features/billing';
import { API_URL } from '../lib/env';

/**
 * App-wide providers: the shared data layer (transport, repositories, session) plus the
 * Lingui catalog (per-USER language — switching re-renders immediately).
 * No `storage`: the browser owns the session cookie (see TokenStorage in @raylinea/data).
 */
export function Providers({ children }: { children: ReactNode }) {
  /*
   * Built PER MOUNT, never at module scope. The session store holds mutable state in a
   * closure, and Next evaluates this module on the SERVER too, where module scope is
   * shared across every request — one visitor's session would be readable by the next.
   * A module-scope store would be a live identity leak, because the store asks the server
   * who the cookies belong to. Same reason DataProvider builds its QueryClient in a useState
   * initialiser.
   *
   * The i18n runtime is here for the SAME reason and used to be the counter-example: a
   * module-level `setupI18n('en')` meant one shared, mutable active locale for every
   * concurrent server render.
   */
  const [i18nRuntime] = useState(() => {
    const runtime = createI18nRuntime(UI_SOURCE_LOCALE);
    /*
     * zod's error map is a PROCESS GLOBAL, so it cannot be per-request. Installing it here
     * binds it to THIS mount's translator, which is correct on the client: one mount has
     * one active language. Server-side translation uses createTranslator() and never this
     * map (packages/i18n/src/copy/validation.ts states the boundary).
     */
    installFormsErrorMap(createFormsValidationMessage(runtime.t));
    return runtime;
  });
  // Inside the phone app's web view the page is signed in with the token the phone lends it.
  const [dataLayer] = useState(() =>
    createDataLayer({
      baseUrl: API_URL,
      language: () => i18nRuntime.locale,
      ...(inPhoneWebView() ? { borrowed: tokenFromPhone() } : {}),
    }),
  );

  return (
    <DataProvider layer={dataLayer}>
      <ReaderMount runtime={i18nRuntime}>
        {/* The ONE portal host every menu, sheet and modal escapes its screen through. */}
        <PortalHost>
          {children}
          <BillingDenialHost />
        </PortalHost>
      </ReaderMount>
    </DataProvider>
  );
}
