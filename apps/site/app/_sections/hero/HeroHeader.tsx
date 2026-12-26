'use client';

import { Fragment, type RefObject } from 'react';
import { Logo } from '../../_brand/Logo';
import { HeaderMenu } from './HeaderMenu';
import { HeaderMenuSmall } from './HeaderMenuSmall';
import styles from './header.module.css';
import type { LanguageLink } from './LanguageLinks';
import { LanguageMenu } from './LanguageMenu';
import type { SceneName } from './scene/files';
import { useSmallHeader } from './use-screen';
import type { HeroWords } from './words';

type Props = {
  locale: string;
  languages: readonly LanguageLink[];
  words: HeroWords;
  logo: RefObject<HTMLSpanElement | null>;
  named: boolean;
  onScene: (scene: SceneName) => void;
};

export function HeroHeader({ locale, languages, words, logo, named, onScene }: Props) {
  const small = useSmallHeader();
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
      {/* The other bar shows after a turn of the screen, so what was open closes. */}
      <Fragment key={small ? 'small' : 'wide'}>
        <HeaderMenu words={words} onScene={onScene} />
        <LanguageMenu label={words.header.language} links={languages} current={locale} />
        <HeaderMenuSmall words={words} locale={locale} languages={languages} onScene={onScene} />
      </Fragment>
    </header>
  );
}
