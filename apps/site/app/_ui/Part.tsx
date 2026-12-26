import type { ReactNode } from 'react';
import styles from './part.module.css';

type Words = {
  title: string;
  line?: string;
  /** A fact in one short line. It stands before the note. */
  thread?: string;
  /** What is not true yet, or what stays the work of another person. */
  note?: string;
};

/** The words of a part. `big` is for a picture from edge to edge, `small` for a quiet part. */
export function PartWords({
  words: { title, line, thread, note },
  size = 'normal',
  first = false,
  children,
}: {
  words: Words;
  size?: 'big' | 'normal' | 'small';
  /** The first words of a page. */
  first?: boolean;
  children?: ReactNode;
}) {
  const Title = first ? 'h1' : 'h2';
  return (
    <div className={styles.words} data-size={size}>
      <Title>{title}</Title>
      {line && <p>{line}</p>}
      {thread && <p className={styles.small}>{thread}</p>}
      {note && <p className={styles.small}>{note}</p>}
      {children && <div className={styles.action}>{children}</div>}
    </div>
  );
}
