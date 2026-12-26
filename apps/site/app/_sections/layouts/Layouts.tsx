'use client';

import { useState } from 'react';
import type { Messages } from '../../../i18n/validate';
import { stillUrl, tallFilm } from '../../_film/films';
import { ButtonLink } from '../../_ui/button';
import { ChoiceGroup } from '../../_ui/choice-group';
import { PartWords } from '../../_ui/Part';
import styles from './layouts.module.css';
import sizes from './sizes.json';

type Layout = keyof typeof sizes;
const layouts: readonly Layout[] = ['more', 'sun'];

type Props = { words: Messages['Home']['layouts']; action: string };

/** The same large roof with two layouts. The visitor changes them and sees what each one gives. */
export function Layouts({ words, action }: Props) {
  const [layout, setLayout] = useState<Layout>('more');
  const { panels, kw } = sizes[layout];
  return (
    <section className={styles.part}>
      <div className={styles.roof} role="img" aria-label={words.picture}>
        {layouts.map((name) => (
          <picture key={name} data-on={name === layout}>
            <source media={tallFilm} srcSet={stillUrl(`layout-${name}-tall`)} />
            <img src={stillUrl(`layout-${name}`)} alt="" loading="lazy" />
          </picture>
        ))}
      </div>
      <div className={styles.under}>
        <PartWords words={words}>
          <ButtonLink href={action} variant="quiet" size="large">
            {words.action}
          </ButtonLink>
        </PartWords>
        <div className={styles.choice}>
          <ChoiceGroup
            label={words.choice}
            value={layout}
            choices={layouts.map((name) => ({ value: name, label: words[name] }))}
            onChoose={setLayout}
          />
          <p aria-live="polite">
            <strong>{kw.toLocaleString('en-IN')} kW</strong>
            <span>{words.panels.replace('{number}', panels.toLocaleString('en-IN'))}</span>
          </p>
        </div>
      </div>
    </section>
  );
}
