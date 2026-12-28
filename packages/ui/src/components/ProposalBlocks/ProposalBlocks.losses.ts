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
  /** How much the line takes, as `customerLosses` counts it; `null` at the two ends. */
  readonly percent: string | null;
  readonly kept: number;
  /** 0 where a cold place adds to the year. */
  readonly lost: number;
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
  const lines = customerLosses(losses);
  const longest = Math.max(1, losses.startKwh, ...lines.map(({ leftKwh }) => leftKwh));
  const share = (kwh: number) => (100 * Math.max(0, kwh)) / longest;
  const whole = (kwh: number) => format.number(kwh, { maximumFractionDigits: 0 });
  const end = { percent: null, lost: 0 };
  return {
    rows: [
      {
        ...{ key: 'start', tone: 'start', name: words.start(losses), ...end },
        ...{ kwh: whole(losses.startKwh), kept: share(losses.startKwh) },
      },
      ...lines.map(({ name, kwh, percent, leftKwh }) => ({
        ...{ key: name, tone: 'left' as const, name: words.loss(name), kwh: whole(-kwh) },
        percent: `${format.number(percent, { maximumFractionDigits: 1 })}%`,
        ...{ kept: share(leftKwh), lost: share(kwh) },
      })),
      {
        ...{ key: 'get', tone: 'get', name: words.get, ...end },
        ...{ kwh: whole(yearlyKwh), kept: share(yearlyKwh) },
      },
    ],
    note: words.note(losses),
  };
}
