'use client';

import { Collapsible } from '@base-ui/react/collapsible';
import type { ReactNode } from 'react';
import styles from './all-in.module.css';

/** A long list, closed until someone wants it. A search in the page also opens it. */
export function AllIn({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Collapsible.Root className={styles.all}>
      <Collapsible.Trigger>
        {label}
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <path d="M10 3v14M3 10h14" />
        </svg>
      </Collapsible.Trigger>
      <Collapsible.Panel hiddenUntilFound className={styles.panel}>
        {children}
      </Collapsible.Panel>
    </Collapsible.Root>
  );
}
