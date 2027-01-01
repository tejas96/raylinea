import { spring, useShouldReduceMotion } from '@animate-ui/react/utils/motion';
import { useDirection } from '@base-ui/react/direction-provider';
import { motion } from 'motion/react';
import { type KeyboardEvent, type PointerEvent, useRef, useState } from 'react';
import { alongLine, fromStart } from '../../primitives/along-line';
import { rovingTargetOf } from '../../primitives/press-keys';
import { useOwnWidth } from '../../primitives/use-own-width';
import { cn } from '../../shadcn/cn';
import { Tooltip, TooltipContent } from '../../shadcn/tooltip';
import { columnAt, saysName, scaleOf } from './ColumnChart.logic';
import type { ChartColumn, ColumnChartProps } from './ColumnChart.types';
import { SERIES_FILL } from './chart-fill';

type ChartPlotProps<Key extends string> = Pick<
  ColumnChartProps<Key>,
  'label' | 'series' | 'write' | 'whole'
> & { columns: readonly ChartColumn<Key>[] };

/** How much later each bar starts to grow than the one before it, s. */
const STEP = 0.025;

/** The bars on their grid. The plot is one stop of the Tab key, and the arrows read it column by column. */
export function ChartPlot<Key extends string>({
  label,
  columns,
  series,
  write,
  whole = false,
}: ChartPlotProps<Key>) {
  const [plot, width] = useOwnWidth();
  const [at, setAt] = useState<number | null>(null);
  const direction = useDirection();
  const bands = useRef<(HTMLDivElement | null)[]>([]);
  const highest = Math.max(0, ...columns.flatMap(({ values }) => series.map((s) => values[s.key])));
  const { top, ticks } = scaleOf(highest, whole);
  const read = at === null ? undefined : columns[at];
  const last = columns.length - 1;
  const labels = columns.map((column) => column.label);

  const saidOf = (index: number) => {
    const column = columns[index];
    if (column === undefined) return undefined;
    const figures = series.map(
      ({ key, label: name }) => `${name} ${write.full(column.values[key])}`,
    );
    return [column.title, ...figures].join(', ');
  };
  const point = ({ clientX, currentTarget }: PointerEvent<HTMLElement>) => {
    const box = currentTarget.getBoundingClientRect();
    setAt(columnAt(fromStart(box, clientX, direction), box.width, columns.length));
  };
  const walk = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && at !== null) {
      // The column's figures close first, and only then what the chart stands in.
      event.stopPropagation();
      setAt(null);
      return;
    }
    const key = alongLine(event.key, direction);
    // From none, the arrow that goes on reads the first column, and the one that goes back the last.
    const from = at ?? (key === 'ArrowRight' ? -1 : columns.length);
    const target = rovingTargetOf(key, from, columns.length, 'row');
    if (target === null) return;
    event.preventDefault();
    setAt(target);
  };

  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-2">
      <div aria-hidden="true" className="grid h-52">
        {ticks.map((tick) => (
          <span
            key={tick}
            style={{ bottom: `${(tick / top) * 100}%` }}
            className="relative col-start-1 row-start-1 translate-y-1/2 self-end text-end text-xs text-muted-foreground tabular-nums"
          >
            {write.short(tick)}
          </span>
        ))}
      </div>
      <div
        ref={plot}
        role="slider"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={last}
        aria-valuenow={at ?? last}
        aria-valuetext={saidOf(at ?? last)}
        tabIndex={0}
        className="relative flex h-52 touch-pan-y rounded-xs outline-offset-4 focus-visible:outline-2 focus-visible:outline-ring"
        onKeyDown={walk}
        onPointerMove={point}
        onPointerDown={point}
        onPointerLeave={({ pointerType }) => {
          // A finger that lifts leaves too, and what it asked for stays to be read.
          if (pointerType === 'mouse') setAt(null);
        }}
        // The finger scrolls the page: it asked for no column.
        onPointerCancel={() => setAt(null)}
        onBlur={() => setAt(null)}
      >
        {ticks.map((tick) => (
          <span
            key={tick}
            aria-hidden="true"
            style={{ bottom: `${(tick / top) * 100}%` }}
            className="absolute inset-x-0 h-px bg-chart-gridline"
          />
        ))}
        {columns.map((column, index) => (
          <div
            key={column.key}
            ref={(band) => {
              bands.current[index] = band;
            }}
            aria-hidden="true"
            data-read={index === at}
            className="relative flex min-w-0 flex-1 items-end justify-center gap-0.5 rounded-xs px-px transition-[background-color] data-[read=true]:bg-accent md:px-1"
          >
            {series.map(({ key }, which) => (
              <Bar
                key={key}
                share={column.values[key] / top}
                after={index * STEP}
                className={cn(SERIES_FILL[which], column.running && 'opacity-50')}
              />
            ))}
          </div>
        ))}
      </div>
      <div aria-hidden="true" className="col-start-2 flex h-5">
        {columns.map((column, index) => (
          <span
            key={column.key}
            className="flex min-w-0 flex-1 justify-center text-xs whitespace-nowrap text-muted-foreground"
          >
            {saysName(index, labels, width) ? column.label : null}
          </span>
        ))}
      </div>
      <Tooltip open={read !== undefined}>
        <TooltipContent
          anchor={at === null ? null : bands.current[at]}
          aria-hidden="true"
          className="grid gap-1"
        >
          {read === undefined ? null : (
            <>
              <span className="font-normal">{read.title}</span>
              {series.map(({ key, label: name }, which) => (
                <span key={key} className="flex items-center gap-2 font-normal">
                  {series.length === 1 ? null : (
                    <span className={cn('h-0.5 w-3 rounded-full', SERIES_FILL[which])} />
                  )}
                  <span className="font-medium tabular-nums">{write.full(read.values[key])}</span>
                  {series.length === 1 ? null : name}
                </span>
              ))}
            </>
          )}
        </TooltipContent>
      </Tooltip>
    </div>
  );
}

/** It grows from the ground as the chart opens, and to its new height when its figure changes. */
function Bar({ share, after, className }: { share: number; after: number; className: string }) {
  const calm = useShouldReduceMotion();
  const height = `${Math.max(0, share) * 100}%`;
  return (
    <motion.span
      initial={calm ? false : { height: '0%' }}
      animate={{ height }}
      transition={calm ? { duration: 0 } : { ...spring.progress, delay: after }}
      className={cn('block w-full max-w-6 rounded-t-2xs', className)}
    />
  );
}
