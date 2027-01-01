import { spring, useShouldReduceMotion } from '@animate-ui/react/utils/motion';
import { useT } from '@raylinea/i18n/react';
import { motion } from 'motion/react';
import { isPlainPress } from '../../primitives/plain-press';
import { cn } from '../../shadcn/cn';
import { ReadFrame } from '../ReadFrame/ReadFrame';
import type { RankedBarsProps, RankedRow } from './RankedBars.types';

/** How wide the bars of a wait are, %. */
const WAITING = [90, 64, 48, 30];

export function RankedBars({ label, rows: read, write, open, empty }: RankedBarsProps) {
  const t = useT();
  return (
    <ReadFrame read={read} isNone={isNone} empty={empty} failed={t('chart.failed')}>
      {(rows, waiting) =>
        rows === null ? (
          <WaitingRows label={label} />
        ) : (
          <ol
            aria-label={label}
            aria-busy={waiting}
            className={cn(
              '-mx-2 my-0 grid list-none gap-1 p-0 transition-opacity',
              waiting && 'opacity-60',
            )}
          >
            {rows.map((row) => (
              <Row
                key={row.key}
                row={row}
                share={shareOf(row, rows)}
                said={write(row.value)}
                open={open}
              />
            ))}
          </ol>
        )
      }
    </ReadFrame>
  );
}

const isNone = (rows: readonly unknown[]) => rows.length === 0;

/** Its part of the largest, whose bar takes the whole width. */
function shareOf({ value }: RankedRow, rows: readonly RankedRow[]): number {
  const largest = Math.max(...rows.map((row) => row.value));
  return largest > 0 ? value / largest : 0;
}

interface RowProps extends Pick<RankedBarsProps, 'open'> {
  row: RankedRow;
  share: number;
  said: string;
}

function Row({ row: { key, name }, share, said, open }: RowProps) {
  const calm = useShouldReduceMotion();
  const width = `${share * 100}%`;
  return (
    <li
      data-opens={open !== undefined}
      className="relative grid gap-1.5 rounded-md px-2 py-1.5 text-sm transition-[background-color] data-[opens=true]:hover:bg-accent"
    >
      <span className="flex items-baseline justify-between gap-3">
        {open === undefined ? (
          <span className="min-w-0 wrap-break-word text-foreground">{name}</span>
        ) : (
          <a
            href={open.hrefOf(key)}
            className="min-w-0 wrap-break-word text-foreground no-underline outline-none! after:absolute after:inset-0 after:rounded-md focus-visible:after:outline-2 focus-visible:after:outline-ring"
            onClick={(event) => {
              if (!isPlainPress(event)) return;
              event.preventDefault();
              open.onOpen(key);
            }}
          >
            {name}
          </a>
        )}
        <span className="shrink-0 font-medium text-foreground tabular-nums">{said}</span>
      </span>
      <span aria-hidden="true" className="flex h-2">
        <motion.span
          initial={calm ? false : { width: '0%' }}
          animate={{ width }}
          transition={calm ? { duration: 0 } : spring.progress}
          className="block rounded-e-2xs bg-chart"
        />
      </span>
    </li>
  );
}

function WaitingRows({ label }: Pick<RankedBarsProps, 'label'>) {
  return (
    <section aria-label={label} aria-busy="true" className="grid gap-5 py-1.5">
      {WAITING.map((width) => (
        <span key={width} className="grid gap-2">
          <span className="rl-skeleton block h-3.5 w-1/3" />
          <span className="rl-skeleton block h-2" style={{ width: `${width}%` }} />
        </span>
      ))}
    </section>
  );
}
