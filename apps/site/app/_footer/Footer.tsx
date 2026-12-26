import type { Messages } from '../../i18n/validate';
import { words } from '../../i18n/words';
import type { Page } from '../../routing/links';
import { Logo } from '../_brand/Logo';
import type { HeaderData } from '../_header/header-data';
import { LanguageLinks } from '../_header/LanguageLinks';
import { soonPages } from '../_header/menu-pages';
import { Appearance } from './Appearance';
import styles from './footer.module.css';

type Name = keyof Messages['Footer']['pages'];

const columns = [
  { name: 'product', pages: ['Studio', 'Papers', 'Proposals', 'Crm', 'GroundMount', 'Operations'] },
  { name: 'start', pages: ['Pricing', 'Demo', 'Company'] },
  { name: 'legal', pages: ['Privacy', 'Terms', 'Refunds'] },
] as const satisfies readonly { name: keyof Messages['Footer']; pages: readonly (Page & Name)[] }[];

export function Footer({ header }: { header: HeaderData }) {
  const { locale, page, paths, languages } = header;
  const footer = words(locale, page, 'Footer');
  return (
    <footer className={styles.footer}>
      <div className={styles.columns}>
        <p className={styles.line}>{footer.line}</p>
        {columns.map(({ name, pages }) => (
          <nav key={name} aria-label={footer[name]}>
            <h2>{footer[name]}</h2>
            <ul>
              {pages.map((target) => (
                <li key={target}>
                  <a href={paths[target]} aria-current={target === page ? 'page' : undefined}>
                    {footer.pages[target]}
                    {soonPages.includes(target) && <small>{header.words.soon}</small>}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className={styles.settings}>
        <nav aria-label={header.words.language}>
          <LanguageLinks
            links={languages}
            current={locale}
            page={page}
            className={styles.languages}
          />
        </nav>
        <Appearance words={words(locale, page, 'Appearance')} />
      </div>
      <a href={paths.Home} className={styles.name}>
        <Logo width={1474} tone="ink" />
      </a>
    </footer>
  );
}
