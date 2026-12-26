import { Logo } from '../_brand/Logo';
import { HeaderBar } from './HeaderBar';
import type { HeaderData } from './header-data';
import styles from './page-header.module.css';

/** The dark bar stays with the visitor. It takes no room, so the page starts at the top. */
export function FloatingBar({ data }: { data: HeaderData }) {
  return (
    <div className={styles.floating} data-night="true">
      <div>
        <HeaderBar data={data} />
      </div>
    </div>
  );
}

/** The top of every page but Home: the logo leads home and goes away with the page. */
export function PageHeader({ data }: { data: HeaderData }) {
  return (
    <>
      <FloatingBar data={data} />
      <header className={styles.header}>
        <a href={data.paths.Home} className={styles.logo}>
          <Logo width={150} tone="ink" />
        </a>
      </header>
    </>
  );
}
