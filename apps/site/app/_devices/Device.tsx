import type { ReactNode } from 'react';
import styles from './device.module.css';

const frames = {
  phone: { src: '/devices/v1/phone.webp', width: 760, height: 1560 },
  tablet: { src: '/devices/v1/tablet.webp', width: 1770, height: 1260 },
};

type Props = {
  kind: keyof typeof frames;
  className: string | undefined;
  /** At the top of a page, where the frame must not come late. */
  first?: boolean;
  children: ReactNode;
};

/**
 * A rendered phone or tablet with a hole where its screen is. A live screen stands behind the hole, so
 * its words stay sharp and come in every language. Inside, `--pt` is one point of the real screen.
 */
export function Device({ kind, className, first = false, children }: Props) {
  return (
    <div className={`${styles.device} ${className}`} data-kind={kind} data-tone>
      <div className={styles.screen}>
        <div className={styles.points}>{children}</div>
      </div>
      {/* biome-ignore lint/performance/noImgElement: the site is plain files, so nothing resizes a picture. */}
      <img {...frames[kind]} alt="" loading={first ? 'eager' : 'lazy'} className={styles.frame} />
    </div>
  );
}

/** The top line of a phone. */
export function StatusBar({ light = false }: { light?: boolean }) {
  return (
    <div className={styles.status} data-light={light} aria-hidden="true">
      <span>9:41</span>
      <svg viewBox="0 0 78 14" aria-hidden="true">
        <rect x="0" y="8.5" width="3.2" height="4.5" rx="1" />
        <rect x="5" y="6" width="3.2" height="7" rx="1" />
        <rect x="10" y="3.3" width="3.2" height="9.7" rx="1" />
        <rect x="15" y="0.8" width="3.2" height="12.2" rx="1" />
        <path d="M33.5 13l2.9-3.2a4.2 4.2 0 0 0-5.8 0ZM28.3 7.3l1.6 1.7a5.4 5.4 0 0 1 7.2 0l1.6-1.7a7.6 7.6 0 0 0-10.4 0ZM25.6 4.4l1.5 1.7a9.2 9.2 0 0 1 12.8 0l1.5-1.7a11.5 11.5 0 0 0-15.8 0Z" />
        <rect
          x="48.6"
          y="1.6"
          width="23"
          height="11"
          rx="3.4"
          fill="none"
          stroke="currentColor"
          opacity=".45"
        />
        <rect x="50.3" y="3.3" width="19.6" height="7.6" rx="2" />
        <path d="M73.2 5.2v3.8c.9-.3 1.4-1 1.4-1.9s-.5-1.6-1.4-1.9Z" opacity=".5" />
      </svg>
    </div>
  );
}
