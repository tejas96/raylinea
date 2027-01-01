import { useT } from '@raylinea/i18n/react';
import { cn } from '../../shadcn/cn';
import { ReadFrame } from '../ReadFrame/ReadFrame';
import { ChartPlot } from './ChartPlot';
import type { ChartColumn, ColumnChartProps } from './ColumnChart.types';
import { SERIES_FILL } from './chart-fill';

/** How high the bars of a wait stand, %. */
const WAITING = [40, 62, 34, 78, 55, 70, 46, 88, 60, 74, 52, 66];

export function ColumnChart<Key extends string>({
  columns: read,
  empty,
  ...chart
}: ColumnChartProps<Key>) {
  const t = useT();
  return (
    <ReadFrame read={read} isNone={isNone} empty={empty} failed={t('chart.failed')}>
      {(columns, waiting) =>
        columns === null ? (
          <WaitingChart label={chart.label} series={chart.series} />
        ) : (
          <figure
            className={cn('m-0 transition-opacity', waiting && 'opacity-60')}
            aria-label={chart.label}
            aria-busy={waiting}
          >
            <Legend series={chart.series} />
            <ChartPlot {...chart} columns={columns} />
            <SpokenTable {...chart} columns={columns} />
          </figure>
        )
      }
    </ReadFrame>
  );
}

const isNone = (columns: readonly unknown[]) => columns.length === 0;

/** What each ink stands for. One series needs none: the chart's own title names it. */
function Legend({ series }: Pick<ColumnChartProps<string>, 'series'>) {
  if (series.length === 1) return null;
  return (
    <ul className="m-0 mb-4 flex list-none flex-wrap gap-x-4 gap-y-1 p-0">
      {series.map(({ key, label }, at) => (
        <li key={key} className="flex items-center gap-2 text-sm text-muted-foreground">
          <span aria-hidden="true" className={cn('size-3 rounded-2xs', SERIES_FILL[at])} />
          {label}
        </li>
      ))}
    </ul>
  );
}

/** The same figures for a screen reader, which cannot read a bar. */
function SpokenTable<Key extends string>({
  label,
  columns,
  series,
  by,
  write,
}: Pick<ColumnChartProps<Key>, 'label' | 'series' | 'by' | 'write'> & {
  columns: readonly ChartColumn<Key>[];
}) {
  return (
    <div className="rl-spoken-only">
      <table>
        <caption>{label}</caption>
        <thead>
          <tr>
            <th scope="col">{by}</th>
            {series.map((each) => (
              <th key={each.key} scope="col">
                {each.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {columns.map(({ key, title, values }) => (
            <tr key={key}>
              <th scope="row">{title}</th>
              {series.map((each) => (
                <td key={each.key}>{write.full(values[each.key])}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function WaitingChart({ label, series }: Pick<ColumnChartProps<string>, 'label' | 'series'>) {
  return (
    <section aria-label={label} aria-busy="true">
      <Legend series={series} />
      <div className="flex h-59 items-end gap-3 pb-7">
        {WAITING.map((height) => (
          <span
            key={height}
            className="rl-skeleton block flex-1 rounded-xs"
            style={{ height: `${height}%` }}
          />
        ))}
      </div>
    </section>
  );
}
