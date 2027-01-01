import type { UiLanguage } from '@raylinea/contracts';
import { directionOf, type Script, scriptOf } from '@raylinea/domain';

/** What `<html>` says of the reader's language: a screen reader and the styles read it. */
export interface DocumentLanguage {
  readonly lang: UiLanguage;
  readonly dir: 'ltr' | 'rtl';
  /** The theme's letter spacing comes from it (`TIGHT_SCRIPTS` in `packages/theme`). */
  readonly 'data-script': Script;
}

/** For the server's first page: `<html {...documentLanguageOf(language)}>`. The provider keeps it right. */
export function documentLanguageOf(language: UiLanguage): DocumentLanguage {
  return { lang: language, dir: directionOf(language), 'data-script': scriptOf(language) };
}
