'use client';

import { useState } from 'react';
import type { SceneName } from '../_sections/hero/scene/files';
import { ButtonLink } from '../_ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '../_ui/popover';
import { Globe } from './Globe';
import type { HeaderData } from './header-data';
import { LanguageLinks } from './LanguageLinks';
import language from './language.module.css';
import styles from './menu.module.css';
import { plainPages, soonPages, studioPages } from './menu-pages';
import { SiteCards } from './SiteCards';

type Props = { data: HeaderData; onScene?: (scene: SceneName) => void };

/** The same dark bar for a phone: the main button, and one that opens everything. */
export function HeaderMenuSmall({ data, onScene }: Props) {
  const { words } = data;
  const [open, setOpen] = useState(false);
  return (
    <div className={`${styles.bar} ${styles.small}`} data-tone data-appears>
      <ButtonLink className={styles.trial} href={data.action.path}>
        {data.action.label}
      </ButtonLink>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger aria-label={words.menu} className={styles.toggle} data-needs-script>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 8.5h16" />
            <path d="M4 15.5h16" />
          </svg>
        </PopoverTrigger>
        <PopoverContent data-tone className={styles.sheet}>
          <p className={styles.group}>{words.studio}</p>
          <ul>
            {studioPages.map(({ name, line, page, picture }) => (
              <li key={name}>
                <a
                  className={styles.entry}
                  href={data.paths[page]}
                  aria-current={data.page === page ? 'page' : undefined}
                >
                  {/* biome-ignore lint/performance/noImgElement: the site is plain files, so nothing resizes a picture. */}
                  <img src={picture} alt="" width={640} height={560} loading="lazy" />
                  <span>
                    <b>{words.pages[name]}</b>
                    <span>{words.pages[line]}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
          <p className={styles.group}>{words.projects}</p>
          <SiteCards
            small
            data={data}
            onScene={
              onScene &&
              ((scene) => {
                setOpen(false);
                onScene(scene);
              })
            }
          />
          <ul className={styles.last}>
            {plainPages.map(({ name, page }) => (
              <li key={name}>
                <a href={data.paths[page]} aria-current={data.page === page ? 'page' : undefined}>
                  {words[name]}
                  {soonPages.includes(page) && <small>{words.soon}</small>}
                </a>
              </li>
            ))}
          </ul>
          <nav className={language.row} aria-label={words.language}>
            <Globe />
            <LanguageLinks
              links={data.languages}
              current={data.locale}
              page={data.page}
              className={language.links}
            />
          </nav>
        </PopoverContent>
      </Popover>
    </div>
  );
}
