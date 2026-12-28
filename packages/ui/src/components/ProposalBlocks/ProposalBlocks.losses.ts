import type { TranslatedText } from '@raylinea/contracts';
import { customerLosses } from '@raylinea/domain';
import type { MarketFormat } from '../../utils/format';
import type { ProposalLossesBlockProps } from './ProposalBlocks.types';

/** One line: what is left in a bar, and beside it the piece that is lost, each as percent of the longest bar. */
export interface LossRowView {
  readonly key: string;
  /** `start` and `get` are the two ends of the list. */
  readonly tone: 'start' | 'left' | 'get';
  readonly name: TranslatedText;
  readonly kwh: string;
  /** How much the line takes; `null` at the two ends. */
  readonly percent: string | null;
  readonly kept: number;
  /** 0 where a cold place adds to the year. */
  readonly lost: number;
}

/** One end of the list: its name, and its kWh. */
interface LossEnd {
  readonly name: TranslatedText;
  readonly kwh: number;
}

interface LossLine extends LossEnd {
  readonly key: string;
  readonly percent: number;
  /** What is left after it. */
  readonly leftKwh: number;
}

/** The lines of a list of losses, from its start to what is left. */
export function lossRowsOf(
  {
    start,
    lines,
    get,
  }: { readonly start: LossEnd; readonly lines: readonly LossLine[]; readonly get: LossEnd },
  format: MarketFormat,
): readonly LossRowView[] {
  const longest = Math.max(1, start.kwh, ...lines.map(({ leftKwh }) => leftKwh));
  const share = (kwh: number) => (100 * Math.max(0, kwh)) / longest;
  const whole = (kwh: number) => format.number(kwh, { maximumFractionDigits: 0 });
  const endOf = (tone: 'start' | 'get', { name, kwh }: LossEnd): LossRowView => ({
    ...{ key: tone, tone, name, kwh: whole(kwh) },
    ...{ percent: null, kept: share(kwh), lost: 0 },
  });
  return [
    endOf('start', start),
    ...lines.map(
      ({ key, name, kwh, percent, leftKwh }): LossRowView => ({
        // A line that takes nothing says 0, and not a zero below zero.
        ...{ key, tone: 'left', name, kwh: whole(kwh === 0 ? 0 : -kwh) },
        percent: `${format.number(percent, { maximumFractionDigits: 1 })}%`,
        ...{ kept: share(leftKwh), lost: share(kwh) },
      }),
    ),
    endOf('get', get),
  ];
}

export interface LossesView {
  readonly rows: readonly LossRowView[];
  readonly note: TranslatedText;
}

/** Where the sun's energy goes, read once for both platform halves. */
export function lossesView(
  { losses, yearlyKwh, words }: Omit<ProposalLossesBlockProps, 'mode'>,
  format: MarketFormat,
): LossesView {
  return {
    rows: lossRowsOf(
      {
        start: { name: words.start(losses), kwh: losses.startKwh },
        lines: customerLosses(losses).map((line) => ({
          ...line,
          ...{ key: line.name, name: words.loss(line.name) },
        })),
        get: { name: words.get, kwh: yearlyKwh },
      },
      format,
    ),
    note: words.note(losses),
  };
}
