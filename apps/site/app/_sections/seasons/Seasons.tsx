'use client';

import { type MotionValue, useMotionValueEvent, useTransform } from 'motion/react';
import { useRef, useState } from 'react';
import type { Messages } from '../../../i18n/validate';
import { Film } from '../../_film/Film';
import { films, tallCrop } from '../../_film/films';
import panels from '../../_film/house-panels.json';
import { Over } from '../../_film/Over';
import { useScrollPlace } from '../../_film/use-scroll-place';
import { ChoiceGroup } from '../../_ui/choice-group';
import { PartWords } from '../../_ui/Part';
import { useCalm } from '../../_ui/use-media';
import styles from './seasons.module.css';
/** The panels with a shadow on them, for each picture of a day. Measured in the pictures. */
import shade from './shade.json';

type Season = 'winter' | 'summer';

/** The first and the last picture of each day, in minutes of sun time. The pictures are for 28 degrees north. */
const days: Record<Season, { from: number; to: number }> = {
  winter: { from: 443, to: 997 },
  summer: { from: 337, to: 1_103 },
};
const seasons: readonly Season[] = ['winter', 'summer'];
/** The day ends soon after the picture stands in the middle of the screen, so its long shadows are seen there. */
const morning = 0.16;
const evening = 0.6;
/** An afternoon, because the tree then throws its shadow on the first panels. */
const stillHour = 0.77;
const inHour = 60;
const step = 10;

function clock(season: Season, place: number) {
  const { from, to } = days[season];
  const minutes = Math.round((from + (to - from) * place) / step) * step;
  const digits = (value: number) => String(value).padStart(2, '0');
  return `${digits(Math.floor(minutes / inHour))}:${digits(minutes % inHour)}`;
}

/** The scroll moves the day. The visitor picks the season, and the same roof shows both. */
export function Seasons({ words }: { words: Messages['Home']['seasons'] }) {
  const part = useRef<HTMLDivElement>(null);
  const [season, setSeason] = useState<Season>('winter');
  const place = useScrollPlace(part, ['start end', 'end start']);
  const position = useTransform(place, [morning, evening], [0, 1]);
  return (
    <section className={styles.part}>
      <PartWords words={words} />
      <div ref={part} className={styles.roof}>
        {seasons.map((name) => (
          <Film
            key={name}
            film={name}
            position={position}
            still={stillHour}
            label={name === season ? words.picture : ''}
            className={`${styles.film} ${name === season ? '' : styles.away}`}
          >
            <Shaded season={name} position={position} />
          </Film>
        ))}
        <Count season={season} position={position} words={words.shaded} />
        <div className={styles.bar}>
          <Clock season={season} position={position} />
          <ChoiceGroup
            label={words.choice}
            value={season}
            choices={seasons.map((name) => ({ value: name, label: words[name] }))}
            onChoose={setSeason}
          />
        </div>
      </div>
    </section>
  );
}

type Day = { season: Season; position: MotionValue<number> };

/** What `read` makes of the place of the day. A new value draws again, not each step of the scroll. */
function useDay<Value>(position: MotionValue<number>, read: (place: number) => Value) {
  const [value, setValue] = useState(() => read(position.get()));
  useMotionValueEvent(position, 'change', (place) => setValue(read(place)));
  return useCalm() ? read(stillHour) : value;
}

function useShaded({ season, position }: Day) {
  const picture = useDay(position, (place) => Math.round(place * (films[season].wide - 1)));
  return shade[season][picture] ?? [];
}

/** The panels that have a shadow on them now. */
function Shaded(day: Day) {
  const shaded = useShaded(day);
  return (
    <Over crop={tallCrop[day.season]}>
      {panels.above.map((points, panel) => (
        <polygon
          key={points}
          className={styles.panel}
          points={points}
          data-on={shaded.includes(panel)}
        />
      ))}
    </Over>
  );
}

function Count({ words, ...day }: Day & { words: string }) {
  const { length } = useShaded(day);
  return (
    <p className={styles.count} data-on={length > 0}>
      {words.replace('{number}', String(length))}
    </p>
  );
}

function Clock({ season, position }: Day) {
  return (
    <span className={styles.clock}>
      {clock(
        season,
        useDay(position, (place) => place),
      )}
    </span>
  );
}
