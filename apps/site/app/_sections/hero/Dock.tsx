import type { ReactNode, Ref } from 'react';
import styles from './dock.module.css';

type Props = {
  title: string;
  clock?: Ref<HTMLSpanElement>;
  power: Ref<HTMLSpanElement>;
  design: Ref<HTMLParagraphElement>;
  emptyDesign: string;
  children: ReactNode;
};

/** The power of the design on the left, and what to look at on the right. The scene writes the numbers. */
export function Dock({ title, clock, power, design, emptyDesign, children }: Props) {
  return (
    <div className={styles.dock} data-tone>
      <div className={`${styles.numbers} rounded-card bg-card shadow-card`}>
        <p className={styles.top}>
          <span>{title}</span>
          <span ref={clock} />
        </p>
        <p className={styles.power}>
          <span ref={power}>0</span>
          <span className={styles.unit}>kW</span>
        </p>
        <p ref={design} className={styles.design}>
          {emptyDesign}
        </p>
      </div>
      <div className={`${styles.choices} rounded-card bg-card shadow-card`}>{children}</div>
    </div>
  );
}
