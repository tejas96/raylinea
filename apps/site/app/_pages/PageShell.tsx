import type { ReactNode } from 'react';
import type { Page } from '../../routing/links';
import { Footer } from '../_footer/Footer';
import { headerData } from '../_header/header-data';
import { PageHeader } from '../_header/PageHeader';
import { SkipLink } from '../_ui/SkipLink';

type Props = { locale: string; page: Page; children: ReactNode };

/** What every page but Home has around it. */
export function PageShell({ locale, page, children }: Props) {
  const header = headerData(locale, page);
  return (
    <>
      <SkipLink locale={locale} />
      <PageHeader data={header} />
      <main id="main">{children}</main>
      <Footer header={header} />
    </>
  );
}
