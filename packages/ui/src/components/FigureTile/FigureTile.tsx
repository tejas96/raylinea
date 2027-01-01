import { spring, useShouldReduceMotion } from '@animate-ui/react/utils/motion';
import { useT } from '@raylinea/i18n/react';
import { motion } from 'motion/react';
import { useRef } from 'react';
import { isPlainPress } from '../../primitives/plain-press';
import { useLastReady } from '../../primitives/use-last-ready';
import { cn } from '../../shadcn/cn';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { RetryButton } from '../Button/RetryButton';
import { RollingNumber } from '../RollingNumber/RollingNumber';
import type { Figure, FigureChange, FigureTileProps } from './FigureTile.types';

export function FigureTile({ label, glyph, figure: read, none, open }: FigureTileProps) {
  const t = useT();
  const tile = useRef<HTMLElement>(null);
  const figure = useLastReady(read);
  return (
    <section
      ref={tile}
      tabIndex={-1}
      aria-label={label}
      aria-busy={read.kind === 'loading'}
      data-opens={open !== undefined}
      className="rl-figure-tile rl-focus-target relative flex min-w-0 flex-col gap-2 rounded-xl p-4 transition-[background-color] data-[opens=true]:hover:bg-accent!"
    >
      <span className="flex items-center justify-between gap-2 text-sm text-muted-foreground">
        {open === undefined ? (
          label
        ) : (
          <a
            href={open.href}
            className="text-muted-foreground no-underline outline-none! after:absolute after:inset-0 after:rounded-xl focus-visible:after:outline-2 focus-visible:after:outline-ring"
            onClick={(event) => {
              if (!isPlainPress(event)) return;
              event.preventDefault();
              open.onOpen();
            }}
          >
            {label}
          </a>
        )}
        <ShellGlyph name={glyph} size="sm" tone="current" />
      </span>
      {read.kind === 'failed' ? (
        <span className="relative z-1 flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
          {t('chart.failed')}
          <RetryButton onRetry={read.retry} focusAfter={tile} size="sm" />
        </span>
      ) : read.kind === 'empty' ? (
        <span className="text-sm text-muted-foreground">{none}</span>
      ) : figure === null ? (
        <>
          <span className="rl-skeleton my-0.5 block h-7 w-2/3" />
          <span className="block h-7" />
        </>
      ) : (
        <FigureBody {...figure} />
      )}
    </section>
  );
}

function FigureBody({ value, change, past }: Figure) {
  return (
    <>
      <RollingNumber key={value} value={value} variant="figure" />
      <span className="flex min-h-7 items-end justify-between gap-3">
        {change === undefined ? <span /> : <Change {...change} />}
        {past === undefined ? null : <PastBars past={past} />}
      </span>
    </>
  );
}

function Change({ way, good, said }: FigureChange) {
  const tone = good === undefined ? 'neutral' : good ? 'success' : 'danger';
  return (
    <span className="flex min-w-0 items-start gap-1.5 text-xs text-muted-foreground">
      <span data-tone={tone} className="rl-tone grid shrink-0 bg-transparent!">
        <ShellGlyph name={way === 'up' ? 'trend-up' : 'trend-down'} size="sm" tone="current" />
      </span>
      {said}
    </span>
  );
}

/** The way to the figure, with no scale: the figure's own month is lit. Undrawn for a screen reader. */
function PastBars({ past }: { past: readonly number[] }) {
  const calm = useShouldReduceMotion();
  const highest = Math.max(...past);
  return (
    <span aria-hidden="true" className="flex h-7 shrink-0 items-end gap-0.5">
      {past.map((value, at) => (
        <motion.span
          // biome-ignore lint/suspicious/noArrayIndexKey: months in order, each by its place
          key={at}
          initial={calm ? false : { height: '0%' }}
          animate={{ height: highest > 0 ? `${(Math.max(0, value) / highest) * 100}%` : '0%' }}
          transition={calm ? { duration: 0 } : spring.progress}
          className={cn(
            'block w-1 rounded-t-2xs',
            at === past.length - 1 ? 'bg-chart' : 'bg-chart-beside',
          )}
        />
      ))}
    </span>
  );
}
