'use client';

import { useState } from 'react';
import { Button } from '../../_ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '../../_ui/popover';
import { Globe } from './Globe';
import { type LanguageLink, LanguageLinks } from './LanguageLinks';
import language from './language.module.css';
import styles from './menu.module.css';
import { studioPages } from './menu-pages';
import { SiteCards } from './SiteCards';
import type { SceneName } from './scene/files';
import type { HeroWords } from './words';

type Props = {
  words: HeroWords;
  locale: string;
  languages: readonly LanguageLink[];
  onScene: (scene: SceneName) => void;
};

/** The same dark bar for a phone: the trial, and one button that opens everything. */
export function HeaderMenuSmall({ words, locale, languages, onScene }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`${styles.bar} ${styles.small}`} data-tone data-appears>
      <Button className={styles.trial}>{words.header.trial}</Button>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger aria-label={words.header.menu} className={styles.toggle} data-needs-script>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 8.5h16" />
            <path d="M4 15.5h16" />
          </svg>
        </PopoverTrigger>
        <PopoverContent data-tone className={styles.sheet}>
          <p className={styles.group}>{words.header.studio}</p>
          <ul>
            {studioPages.map(({ name, line, picture }) => (
              <li key={name} className={styles.entry}>
                {/* biome-ignore lint/performance/noImgElement: the site is plain files, so nothing resizes a picture. */}
                <img src={picture} alt="" width={640} height={560} loading="lazy" />
                <span>
                  <b>{words.pages[name]}</b>
                  <span>{words.pages[line]}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className={styles.group}>{words.header.projects}</p>
          <SiteCards
            small
            words={words}
            onScene={(scene) => {
              setOpen(false);
              onScene(scene);
            }}
          />
          <ul className={styles.last}>
            <li>{words.header.plants}</li>
            <li>{words.header.pricing}</li>
          </ul>
          <nav className={language.row} aria-label={words.header.language}>
            <Globe />
            <LanguageLinks links={languages} current={locale} />
          </nav>
        </PopoverContent>
      </Popover>
    </div>
  );
}
