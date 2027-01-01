'use client';
import { useDeviceLanguage, useSession } from '@raylinea/data/react';
import { disclosureWords, type I18nRuntime, provenanceWords } from '@raylinea/i18n';
import { LanguageFollowsUser, type LocaleChange, useI18n } from '@raylinea/i18n/react';
import { DisclosureWordsProvider, MarketProvider, ProvenanceWordsProvider } from '@raylinea/ui';
import type { ReactNode } from 'react';

/**
 * What an app puts between its data layer and its pages: the signed-in person's language, and the
 * market and the shared words in it. Inside `DataProvider`, as only the session knows who that is.
 */
export function ReaderMount({ runtime, children }: { runtime: I18nRuntime; children: ReactNode }) {
  const { user, setInterfaceLanguage } = useSession();
  const device = useDeviceLanguage(firstTag);
  return (
    <LanguageFollowsUser
      runtime={runtime}
      follow={user?.interfaceLanguage ?? null}
      device={device}
      onChosen={(next) => void setInterfaceLanguage(next)}
      onDocumentLanguage={nameDocumentLanguage}
    >
      <ReaderMarket>{children}</ReaderMarket>
    </LanguageFollowsUser>
  );
}

/** `<html lang>` and `dir`, which the server wrote for the source locale and a screen reader reads. */
function nameDocumentLanguage({ locale, meta }: LocaleChange): void {
  document.documentElement.lang = locale;
  document.documentElement.dir = meta.dir;
}

/**
 * The server has no browser to ask, so the first paint is the server's English either way; the mount
 * moves to the device's language once it is mounted.
 */
const firstTag = () => (typeof navigator === 'undefined' ? undefined : navigator.languages[0]);

/**
 * The market's formats in the reader's words: the language the mount follows names a date's month
 * and weekday — the launch market until a tenant's pack is read.
 * Every provenance label's words and every disclosure line's are mounted here too, once: neither
 * has English of its own, and each throws without them. Built on each render of this mount, which a
 * language change causes, so every label redraws in the new language.
 */
function ReaderMarket({ children }: { children: ReactNode }) {
  const { locale, t } = useI18n();
  return (
    <MarketProvider language={locale}>
      <ProvenanceWordsProvider value={provenanceWords(t)}>
        <DisclosureWordsProvider value={disclosureWords(t)}>{children}</DisclosureWordsProvider>
      </ProvenanceWordsProvider>
    </MarketProvider>
  );
}
