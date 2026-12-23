import { UI_SOURCE_LOCALE, type UiLanguage } from '@raylinea/contracts';
import { createDataLayer } from '@raylinea/data';
import { DataProvider, useSession } from '@raylinea/data/react';
import { uiLanguageOfTag } from '@raylinea/domain';
import { installFormsErrorMap } from '@raylinea/forms';
import { disclosureWords, type I18nRuntime, provenanceWords } from '@raylinea/i18n';
import {
  DisclosureWordsProvider,
  KeyboardHost,
  MarketProvider,
  PortalHost,
  ProvenanceWordsProvider,
} from '@raylinea/ui';
import { type ReactNode, useCallback, useState } from 'react';
import { LogBox } from 'react-native';
import { getVersion } from 'react-native-device-info';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppearanceHost } from './src/appearance';
import { keychainStorage } from './src/auth/keychain-storage';
import { API_URL } from './src/env';
import {
  createFormsValidationMessage,
  createI18nRuntime,
  deviceLanguageTag,
  LanguageFollowsUser,
  useI18n,
} from './src/i18n';
import { AppNavigation } from './src/navigation';
import { thisPlatform } from './src/push/messaging';
import { ReactQueryHost } from './src/react-query-host';

/* Reanimated notes, in development only, that the device asks for reduced motion. The app already
   honours it (`useReducedMotion`), and the note's box sits over the act at the screen's
   foot on CI's emulator, where animations are off, so a flow's tap lands on the note instead. */
LogBox.ignoreLogs(['[Reanimated] Reduced motion setting is enabled']);

/**
 * App entry: composes providers and renders the navigator — nothing else.
 *
 * It must NEVER import a screen (dependency-cruiser `mobile-app-entry-thin`). The session
 * gate and every route live in `src/navigation/`; this file used to be a
 * 216-line hand-rolled router with a screen defined inline.
 *
 * `storage`, `appVersion` and `storePlatform` are the ONLY platform-specific pieces of the data path — everything above them
 * (transport, client, repositories, session) is the same code web runs.
 */
export default function App() {
  /*
   * Per MOUNT, matching web — the i18n runtime is mutable state, and a module-scope
   * instance is the shape that made one shared active locale possible. On a device there is
   * only ever one mount, so this buys nothing here; it buys ONE provider contract across
   * both platforms, which is what Law 11 is about.
   */
  const [i18nRuntime] = useState(() => {
    const runtime = createI18nRuntime(UI_SOURCE_LOCALE);
    // zod's error map is a process global — bound to this mount's translator. See
    // packages/i18n/src/copy/validation.ts for why that boundary is safe on a client.
    installFormsErrorMap(createFormsValidationMessage(runtime.t));
    return runtime;
  });
  const [dataLayer] = useState(() =>
    createDataLayer({
      baseUrl: API_URL,
      language: () => i18nRuntime.locale,
      storage: keychainStorage,
      // The store version — Android's versionName, iOS's MARKETING_VERSION — which a person
      // compares against the one a too-old refusal names.
      appVersion: getVersion(),
      // The store this build updates from, whose link a too-old refusal's button opens — the same
      // platform push registers as, read once.
      storePlatform: thisPlatform,
    }),
  );
  // The device's first language where the set holds it, else null — never the source
  // language in its place: the language step says when English was chosen for a device outside the set.
  const [device] = useState(() => uiLanguageOfTag(deviceLanguageTag()));

  return (
    <DataProvider layer={dataLayer}>
      <ReactQueryHost />
      <SessionLanguage runtime={i18nRuntime} device={device}>
        {/* The launch market until a tenant's pack is read: the door runs before any tenant
            exists, and its phone field reads the dial code and the number's length from here. */}
        <ReaderMarket>
          <SafeAreaProvider>
            {/* The ONE keyboard host, above every page, door and sheet that holds a field. */}
            <KeyboardHost>
              {/* The ONE portal host, above navigation: every menu, sheet and modal escapes its
                screen through here; without it a Portal renders in place (Portal.native). */}
              <InsetPortalHost>
                {/* The appearance, and the status bar it sets: transparent, its icons per scheme; each
                  screen keeps clear of the top inset itself. */}
                <AppearanceHost>
                  <AppNavigation />
                </AppearanceHost>
              </InsetPortalHost>
            </KeyboardHost>
          </SafeAreaProvider>
        </ReaderMarket>
      </SessionLanguage>
    </DataProvider>
  );
}

/**
 * The market's formats in the reader's words: the language the mount follows names a date's month
 * and weekday. Inside the language provider, because only it knows the active language.
 * Every provenance label's words, and every disclosure line's (a proposal page's basis line), are
 * mounted here too, once: neither has English of its own and each throws without them. Built on each render of this mount, which a language change
 * causes, so every label redraws in the new language.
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

/**
 * The portal host, told how tall the home-indicator band is: every sheet docked to the bottom edge
 * renders through it and lifts its last line above the band. `packages/ui` holds no safe-area
 * library, so the app — which does — supplies the fact.
 */
function InsetPortalHost({ children }: { children: ReactNode }) {
  const { bottom } = useSafeAreaInsets();
  return <PortalHost bottomInset={bottom}>{children}</PortalHost>;
}

/**
 * The mount follows the signed-in person's language and persists a choice made here.
 * The FOLLOW itself is `@raylinea/i18n/react`'s and shared with the web; this holds
 * only the session read, because `packages/i18n` may not import `packages/data`. The phone has
 * no document, so it passes no `onDocumentLanguage` — that half is web's alone.
 */
function SessionLanguage({
  runtime,
  device,
  children,
}: {
  runtime: I18nRuntime;
  device: UiLanguage | null;
  children: ReactNode;
}) {
  const { user, setInterfaceLanguage } = useSession();
  const onChosen = useCallback(
    (next: UiLanguage) => void setInterfaceLanguage(next),
    [setInterfaceLanguage],
  );
  return (
    <LanguageFollowsUser
      runtime={runtime}
      follow={user?.interfaceLanguage ?? null}
      device={device}
      onChosen={onChosen}
    >
      {children}
    </LanguageFollowsUser>
  );
}
