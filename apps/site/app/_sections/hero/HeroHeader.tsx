'use client';

import type { RefObject } from 'react';
import { Logo } from '../../_brand/Logo';
import { HeaderBar } from '../../_header/HeaderBar';
import styles from '../../_header/header.module.css';
import type { HeaderData } from '../../_header/header-data';
import type { SceneName } from './scene/files';

type Props = {
  data: HeaderData;
  logo: RefObject<HTMLSpanElement | null>;
  named: boolean;
  onScene: (scene: SceneName) => void;
};

export function HeroHeader({ data, logo, named, onScene }: Props) {
  return (
    <header className={styles.header}>
      <span
        ref={logo}
        className={`${styles.logo} ${styles.mark}`}
        data-on={named}
        data-appears
        data-header-mark
      >
        <Logo width={150} tone="navy" />
        <span aria-hidden="true">
          <Logo width={150} tone="white" />
        </span>
      </span>
      <HeaderBar data={data} onScene={onScene} />
    </header>
  );
}
