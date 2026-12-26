import type { Metadata } from 'next';
import { languages } from '../i18n/catalog';
import { words } from '../i18n/words';
import { defaultLocale, href, pages } from '../routing/links';
import { DocumentShell } from './_document-shell';
import { pictureAt } from './_film/films';
import { PageShell } from './_pages/PageShell';
import { Banner } from './_ui/Banner';
import { ButtonLink } from './_ui/button';
import styles from './not-found.module.css';

export const metadata: Metadata = { title: words(defaultLocale, 'Home', 'Missing').title };

/** One file answers every wrong address, so it speaks all languages of the site. */
export default function NotFound() {
  return (
    <DocumentShell locale={defaultLocale}>
      <PageShell locale={defaultLocale} page="Home">
        <div className={styles.languages}>
          {languages('Home').map(({ code }) => {
            const { title, line, home } = words(code, 'Home', 'Missing');
            const Title = code === defaultLocale ? 'h1' : 'h2';
            return (
              <section key={code} lang={code}>
                <Title>{title}</Title>
                <p>{line}</p>
                <ButtonLink href={href(code, pages.Home)} variant="quiet">
                  {home}
                </ButtonLink>
              </section>
            );
          })}
        </div>
        <Banner wide={pictureAt('roof', 'wide', 0)} tall={pictureAt('roof', 'tall', 0)} />
      </PageShell>
    </DocumentShell>
  );
}
