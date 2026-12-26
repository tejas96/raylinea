import { language, languages } from '../../i18n/catalog';
import type { Messages } from '../../i18n/validate';
import { words } from '../../i18n/words';
import { type Action, defaultLocale, href, type Page, pages } from '../../routing/links';
import { facts } from '../_brand/facts';
import type { LanguageLink } from './LanguageLinks';

export type HeaderData = {
  locale: string;
  page: Page;
  words: Messages['Header'];
  sites: { residential: string; commercial: string; groundMount: string };
  languages: readonly LanguageLink[];
  paths: Record<Page, string>;
  /** The scenes of the hero, for a page that does not have them. */
  scenes: { residential: string; commercial: string };
  /** The main button of every page. */
  action: Action;
  /** For a button that is about a demo, whatever the main button does. */
  demo: Action;
};

/** What the header shows, worked out on the server for one page in one language. */
export function headerData(locale: string, page: Page): HeaderData {
  const header = words(locale, page, 'Header');
  const { translate } = language(locale, page);
  const paths = Object.fromEntries(
    (Object.keys(pages) as Page[]).map((name) => {
      // A page that is not translated yet opens in English.
      const translated = languages(name).some(({ code }) => code === locale);
      return [name, href(translated ? locale : defaultLocale, pages[name])];
    }),
  ) as Record<Page, string>;
  const demo = { label: header.demo, path: paths.Demo };
  return {
    locale,
    page,
    words: header,
    sites: {
      residential: translate('Hero.scenes.residential'),
      commercial: translate('Hero.scenes.commercial'),
      groundMount: header.groundMount,
    },
    languages: languages(page).map(({ code, label }) => ({
      code,
      label,
      path: href(code, pages[page]),
    })),
    paths,
    scenes: { residential: paths.Home, commercial: `${paths.Home}?scene=commercial` },
    action: facts.signUp ? { label: header.trial, path: facts.signUp } : demo,
    demo,
  };
}
