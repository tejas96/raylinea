import {
  isUiLanguage,
  LOOKS,
  type Look,
  MENU_LOOKS,
  type MenuLook,
  type UiLanguage,
} from '@raylinea/domain';
import { MAIN_COLOUR_START, MAIN_COLOURS, type MainColourName } from '@raylinea/theme';

/**
 * What this browser keeps for the next visit, in cookies and not in its storage: the server reads them
 * and draws the first page in the right look and language, with no flash.
 */
const YEAR_SECONDS = 31_536_000;
const LANGUAGE = 'raylinea_language';
const LOOK = 'raylinea_look';
const COLOUR = 'raylinea_colour';
const MENU = 'raylinea_menu';
const FOLDED = 'folded';
const LEADS = 'raylinea_leads';
const MENU_LOOK = 'raylinea_menu_look';

export const COLOUR_NAMES = Object.keys(MAIN_COLOURS) as readonly MainColourName[];

/** The leads as columns of stages, as rows, on the land, or as figures. */
export const LEAD_LOOKS = ['board', 'list', 'map', 'figures'] as const;
export type LeadLook = (typeof LEAD_LOOKS)[number];

export interface Kept {
  readonly language: UiLanguage | null;
  readonly look: Look;
  readonly colour: MainColourName;
  readonly isMenuFolded: boolean;
  /** How the leads were last looked at; `null`: nobody chose on this device yet. */
  readonly leadLook: LeadLook | null;
  /** `null`: nobody chose on this device yet. */
  readonly menuLook: MenuLook | null;
}

/** From what the browser sent; a cookie is typed by anybody, so an unknown value is no value. */
export function keptFrom(cookie: (name: string) => string | undefined): Kept {
  const language = cookie(LANGUAGE) ?? '';
  const look = LOOKS.find((each) => each === cookie(LOOK));
  return {
    language: isUiLanguage(language) ? language : null,
    look: look ?? 'device',
    colour: COLOUR_NAMES.find((each) => each === cookie(COLOUR)) ?? MAIN_COLOUR_START,
    isMenuFolded: cookie(MENU) === FOLDED,
    leadLook: LEAD_LOOKS.find((each) => each === cookie(LEADS)) ?? null,
    menuLook: MENU_LOOKS.find((each) => each === cookie(MENU_LOOK)) ?? null,
  };
}

function write(name: string, value: string): void {
  // biome-ignore lint/suspicious/noDocumentCookie: the other way, the Cookie Store, is not in every browser
  document.cookie = `${name}=${value}; path=/; max-age=${YEAR_SECONDS}; samesite=lax`;
}

export const keepLeadLook = (look: LeadLook) => write(LEADS, look);
/** Whether somebody, or the browser for them, has settled on a language in this browser. */
export const hasKeptLanguage = () =>
  document.cookie.split('; ').some((each) => each.startsWith(`${LANGUAGE}=`));

export const keepLanguage = (language: UiLanguage) => write(LANGUAGE, language);
export const keepMenuLook = (look: MenuLook) => write(MENU_LOOK, look);
export const keepMenuFolded = (isFolded: boolean) => write(MENU, isFolded ? FOLDED : 'open');

/** Puts the main colour on the page and keeps it. The first one is the page's own and needs no mark. */
export function keepColour(colour: MainColourName): void {
  write(COLOUR, colour);
  if (colour === MAIN_COLOUR_START) delete document.documentElement.dataset.colour;
  else document.documentElement.dataset.colour = colour;
}

/** The main colour on the page now. */
export const shownColour = (): MainColourName =>
  COLOUR_NAMES.find((each) => each === document.documentElement.dataset.colour) ??
  MAIN_COLOUR_START;

/** Puts the look on the page and keeps it. `device` leaves the page to what the device is set to. */
export function keepLook(look: Look): void {
  write(LOOK, look);
  if (look === 'device') delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = look;
}
