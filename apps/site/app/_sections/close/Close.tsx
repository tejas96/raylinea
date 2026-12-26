'use client';

import { useTransform } from 'motion/react';
import { useRef } from 'react';
import type { Messages } from '../../../i18n/validate';
import type { Action } from '../../../routing/links';
import { Film } from '../../_film/Film';
import { useScrollPlace } from '../../_film/use-scroll-place';
import { ButtonLink } from '../../_ui/button';
import { Order } from '../../_ui/Order';
import { PartWords } from '../../_ui/Part';
import styles from './close.module.css';

type Props = { words: Messages['Home']['close']; action: Action };

/** The page ends where it started: the camera comes down to the lit house. Below it, how to start. */
export function Close({ words, action }: Props) {
  const part = useRef<HTMLDivElement>(null);
  const scroll = useScrollPlace(part, ['start end', 'end end']);
  const position = useTransform(scroll, (place) => 1 - place);
  return (
    <section className={styles.part} data-tone>
      <div ref={part} className={styles.house}>
        <Film
          film="rise"
          position={position}
          still={0}
          label={words.picture}
          className={styles.film}
        />
        <div className={styles.words}>
          <PartWords words={{ title: words.title }} size="big">
            <ButtonLink href={action.path} size="large">
              {action.label}
            </ButtonLink>
          </PartWords>
        </div>
      </div>
      <div className={styles.steps}>
        <Order steps={Object.values(words.steps)} later row />
      </div>
    </section>
  );
}
