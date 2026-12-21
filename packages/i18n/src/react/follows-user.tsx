import type { UiLanguage } from '@raylinea/contracts';
import type { ReactNode } from 'react';
import { useCallback } from 'react';
import type { I18nRuntime } from '../runtime';
import { type LocaleChange, RaylineaI18nProvider } from './provider';

/**
 * The mount follows the signed-in person's language (`F3-02`), and a language the person chooses
 * HERE is persisted through the one path both platforms share (`F3-04`).
 *
 * Both apps wrote this, and the two copies differed only by web's `<html lang>` half. It lives
 * here rather than in `packages/data` because a provider is i18n's, and the SESSION is passed in
 * rather than read here because `packages/i18n` may not import `data` (`architecture.md` §2:
 * allowed deps are contracts, domain and config). That boundary is why `follow` and `onChosen`
 * are props: each app still asks its own `useSession()`, which is two lines rather than twenty.
 */
export interface LanguageFollowsUserProps {
  /** The mount's runtime, built in a `useState` initialiser — never at module scope. */
  runtime: I18nRuntime;
  /** The signed-in person's own language, or null when nobody is signed in. */
  follow: UiLanguage | null;
  /**
   * The device's own language where the set holds it (`F3-03`), else null — never the source
   * language in its place: a screen must be able to tell the two apart.
   * Required: an app that forgets it would open in English on every device and still compile.
   */
  device: UiLanguage | null;
  /** Persist a language the person chose on THIS mount. Never called for a followed change. */
  onChosen: (next: UiLanguage) => void;
  /**
   * What only web has: `<html lang>` and `dir`, which the server wrote for the source locale and
   * which assistive technology reads on every switch. Absent on the phone, which has no document.
   */
  onDocumentLanguage?: (change: LocaleChange) => void;
  children: ReactNode;
}

export function LanguageFollowsUser({
  runtime,
  follow,
  device,
  onChosen,
  onDocumentLanguage,
  children,
}: LanguageFollowsUserProps) {
  const onLocaleChange = useCallback(
    (change: LocaleChange) => {
      onDocumentLanguage?.(change);
      if (change.source === 'user') onChosen(change.locale);
    },
    [onChosen, onDocumentLanguage],
  );
  return (
    <RaylineaI18nProvider
      runtime={runtime}
      follow={follow}
      device={device}
      onLocaleChange={onLocaleChange}
    >
      {children}
    </RaylineaI18nProvider>
  );
}
