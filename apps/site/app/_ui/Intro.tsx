import type { ReactNode } from 'react';
import styles from './intro.module.css';

type Props = {
  heading: string;
  line: string;
  /** For a page whose thing does not work yet. */
  soon?: string;
  children?: ReactNode;
};

/** The first words of a page. */
export function Intro({ heading, line, soon, children }: Props) {
  return (
    <div className={styles.intro}>
      <h1>{heading}</h1>
      <p>
        {soon && <span className={styles.soon}>{soon}</span>}
        {line}
      </p>
      {children && <div className={styles.action}>{children}</div>}
    </div>
  );
}
