'use client';

import { NavigationMenu } from '@animate-ui/react/primitives/base-ui/navigation-menu';
import { useRef, useState } from 'react';
import type { SceneName } from '../_sections/hero/scene/files';
import { ButtonLink } from '../_ui/button';
import type { HeaderData } from './header-data';
import styles from './menu.module.css';
import { plainPages, soonPages, studioPages } from './menu-pages';
import { SiteCards } from './SiteCards';

type Props = { data: HeaderData; onScene?: (scene: SceneName) => void };

// One picture fills the window, so each step moves the strip by one whole picture.
const onePicture = 100;

function Chevron() {
  return (
    <svg viewBox="0 0 12 12" className={styles.chevron} aria-hidden="true">
      <path d="M3 4.5 6 7.5 9 4.5" />
    </svg>
  );
}

/** A list, and beside it one long strip of pictures that slides to the row under the pointer. */
function StudioPanel({ data }: { data: HeaderData }) {
  const words = data.words.pages;
  const [shown, setShown] = useState(0);
  return (
    <div className={styles.studio}>
      <ul className={styles.list}>
        {studioPages.map(({ name, line, page }, index) => (
          <li key={name}>
            <NavigationMenu.Link
              className={styles.row}
              href={data.paths[page]}
              active={data.page === page}
              data-on={index === shown}
              onPointerEnter={() => setShown(index)}
              onFocus={() => setShown(index)}
            >
              <b>{words[name]}</b>
              <span>{words[line]}</span>
            </NavigationMenu.Link>
          </li>
        ))}
      </ul>
      <div className={styles.window} aria-hidden="true">
        <div style={{ transform: `translateY(${-shown * onePicture}%)` }}>
          {studioPages.map(({ name, picture }) => (
            // biome-ignore lint/performance/noImgElement: the site is plain files, so nothing resizes a picture.
            <img key={name} src={picture} alt="" width={640} height={560} />
          ))}
        </div>
      </div>
    </div>
  );
}

/** The dark bar of a wide screen. It grows into a panel for the name under the pointer. */
export function HeaderMenu({ data, onScene }: Props) {
  const { words } = data;
  const place = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState<string | null>(null);

  function chooseScene(scene: SceneName) {
    setOpen(null);
    onScene?.(scene);
  }

  return (
    <div ref={place} className={styles.menu} data-tone data-appears data-needs-script>
      <NavigationMenu.Root value={open} onValueChange={setOpen} delay={60} closeDelay={160}>
        <div ref={bar} className={styles.bar}>
          <NavigationMenu.List className={styles.names}>
            <NavigationMenu.Item value="studio">
              <NavigationMenu.Trigger className={styles.name}>
                {words.studio}
                <Chevron />
              </NavigationMenu.Trigger>
              <NavigationMenu.Content className={styles.content}>
                <StudioPanel data={data} />
              </NavigationMenu.Content>
            </NavigationMenu.Item>
            <NavigationMenu.Item value="projects">
              <NavigationMenu.Trigger className={styles.name}>
                {words.projects}
                <Chevron />
              </NavigationMenu.Trigger>
              <NavigationMenu.Content className={styles.content}>
                <SiteCards data={data} onScene={onScene && chooseScene} />
              </NavigationMenu.Content>
            </NavigationMenu.Item>
            {plainPages.map(({ name, page }) => (
              <NavigationMenu.Item key={name}>
                <NavigationMenu.Link
                  className={styles.name}
                  href={data.paths[page]}
                  active={data.page === page}
                >
                  {words[name]}
                  {soonPages.includes(page) && <small>{words.soon}</small>}
                </NavigationMenu.Link>
              </NavigationMenu.Item>
            ))}
          </NavigationMenu.List>
          <ButtonLink className={styles.trial} href={data.action.path}>
            {data.action.label}
          </ButtonLink>
        </div>
        <NavigationMenu.Portal container={place}>
          <NavigationMenu.Positioner
            anchor={bar}
            // The panel starts at the top of the bar and lies under it, so the two look like one.
            sideOffset={({ anchor }) => -anchor.height}
            collisionAvoidance={{ side: 'none', align: 'shift', fallbackAxisSide: 'none' }}
            className={styles.place}
          >
            <NavigationMenu.Popup className={styles.panel}>
              <NavigationMenu.Viewport className={styles.view} />
            </NavigationMenu.Popup>
          </NavigationMenu.Positioner>
        </NavigationMenu.Portal>
      </NavigationMenu.Root>
    </div>
  );
}
