import styles from './language.module.css';

/** One published language and the address of this page in it. */
export type LanguageLink = { code: string; label: string; path: string };

type Props = { links: readonly LanguageLink[]; current: string };

/** Each language by its own name, as a real link. */
export function LanguageLinks({ links, current }: Props) {
  return (
    <ul className={styles.links}>
      {links.map(({ code, label, path }) => (
        <li key={code}>
          <a
            href={path}
            lang={code}
            hrefLang={code}
            aria-current={code === current ? 'true' : undefined}
          >
            {label}
          </a>
        </li>
      ))}
    </ul>
  );
}
