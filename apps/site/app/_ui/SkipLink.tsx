import { language } from '../../i18n/catalog';

/** The first stop of the Tab key: it jumps over the menu. Only the keyboard shows it. */
export function SkipLink({ locale }: { locale: string }) {
  return (
    <a
      href="#main"
      className="fixed top-4 left-4 z-50 rounded-md bg-primary px-4 py-3 text-primary-foreground not-focus:sr-only"
    >
      {language(locale, 'Home').translate('Accessibility.skip')}
    </a>
  );
}
