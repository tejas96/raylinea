/**
 * The words round every page (`packages/ui`'s `AppFrameWords`) and of the search over everything
 * (`SearchPaletteWords`). A page's own name and its lines in the menu are its module's.
 */
import type { Translator } from '../runtime';

const FRAME = {
  menu: /*i18n*/ { id: 'Main menu' },
  foldMenu: /*i18n*/ { id: 'Make the menu narrow' },
  unfoldMenu: /*i18n*/ { id: 'Make the menu wide' },
  openMenu: /*i18n*/ { id: 'Open the menu' },
  closeMenu: /*i18n*/ { id: 'Close the menu' },
  trail: /*i18n*/ { id: 'Breadcrumb' },
  search: /*i18n*/ { id: 'Search' },
  skip: /*i18n*/ { id: 'Go to the page' },
} as const;

const SEARCH = {
  title: /*i18n*/ { id: 'Search everything' },
  close: /*i18n*/ { id: 'Close' },
  placeholder: /*i18n*/ { id: 'Search a name, a phone number or a page' },
  move: /*i18n*/ { id: 'to move' },
  open: /*i18n*/ { id: 'to open' },
  count: /*i18n*/ { id: '{count, plural, one {# result} other {# results}}' },
  waiting: /*i18n*/ { id: 'Searching' },
  none: /*i18n*/ { id: 'Nothing found for “{query}”' },
  noneHint: /*i18n*/ { id: 'Try fewer letters, or a phone number.' },
  failed: /*i18n*/ { id: 'The search did not answer' },
  retry: /*i18n*/ { id: 'Try again' },
} as const;

export function appFrameWords(t: Translator['t']) {
  return {
    menu: t(FRAME.menu),
    foldMenu: t(FRAME.foldMenu),
    unfoldMenu: t(FRAME.unfoldMenu),
    openMenu: t(FRAME.openMenu),
    closeMenu: t(FRAME.closeMenu),
    trail: t(FRAME.trail),
    search: t(FRAME.search),
    skip: t(FRAME.skip),
  };
}

export function searchPaletteWords(t: Translator['t']) {
  return {
    title: t(SEARCH.title),
    placeholder: t(SEARCH.placeholder),
    close: t(SEARCH.close),
    move: t(SEARCH.move),
    open: t(SEARCH.open),
    count: (count: number) => t(SEARCH.count, { count }),
    waiting: t(SEARCH.waiting),
    none: (query: string) => t(SEARCH.none, { query }),
    noneHint: t(SEARCH.noneHint),
    failed: t(SEARCH.failed),
    retry: t(SEARCH.retry),
  };
}
