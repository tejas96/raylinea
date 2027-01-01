import { isUiLanguage, LOOKS, type Look, type UiLanguage } from '@raylinea/domain';

/**
 * What this browser keeps for the next visit, in cookies and not in its storage: the server reads them
 * and draws the first page in the right look and language, with no flash.
 */
const YEAR_SECONDS = 31_536_000;
const LANGUAGE = 'raylinea_language';
const LOOK = 'raylinea_look';
const MENU = 'raylinea_menu';
const FOLDED = 'folded';

export interface Kept {
  readonly language: UiLanguage | null;
  readonly look: Look;
  readonly isMenuFolded: boolean;
}

/** From what the browser sent; a cookie is typed by anybody, so an unknown value is no value. */
export function keptFrom(cookie: (name: string) => string | undefined): Kept {
  const language = cookie(LANGUAGE) ?? '';
  const look = LOOKS.find((each) => each === cookie(LOOK));
  return {
    language: isUiLanguage(language) ? language : null,
    look: look ?? 'device',
    isMenuFolded: cookie(MENU) === FOLDED,
  };
}

function write(name: string, value: string): void {
  // biome-ignore lint/suspicious/noDocumentCookie: the other way, the Cookie Store, is not in every browser
  document.cookie = `${name}=${value}; path=/; max-age=${YEAR_SECONDS}; samesite=lax`;
}

export const keepLanguage = (language: UiLanguage) => write(LANGUAGE, language);
export const keepMenuFolded = (isFolded: boolean) => write(MENU, isFolded ? FOLDED : 'open');

/** Puts the look on the page and keeps it. `device` leaves the page to what the device is set to. */
export function keepLook(look: Look): void {
  write(LOOK, look);
  if (look === 'device') delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = look;
}
