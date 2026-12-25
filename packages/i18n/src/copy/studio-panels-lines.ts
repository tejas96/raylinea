import type { TranslatedText } from '@raylinea/contracts';
import type { PanelLineSaid } from '@raylinea/domain';
import type { Translator } from '../runtime';
import { roofMaterialWord } from './studio-roof-list';

type T = Translator['t'];

/** What the card that offers a layout says of it, one line each (`panelLinesOf`). */
const LINE = {
  openEdge: /*i18n*/ { id: 'No safe wall at the edge. Plan a rail.' },
  openEdgeShort: /*i18n*/ { id: 'No safe wall at the edge' },
  checkWall: /*i18n*/ { id: 'Check the parapet height on site.' },
  checkWallShort: /*i18n*/ { id: 'Check the parapet height' },
  checkHeight: /*i18n*/ { id: 'The roof’s height may be off, and with it the shade.' },
  checkHeightShort: /*i18n*/ { id: 'Roof height may be off' },
  shut: /*i18n*/ {
    id: '{count, plural, one {# panel cannot be reached.} other {# panels cannot be reached.}}',
  },
  engineer: /*i18n*/ {
    id: '{count, plural, one {# panel stands {high} up. An engineer must sign the frame.} other {# panels stand {high} up. An engineer must sign the frame.}}',
  },
  engineerShort: /*i18n*/ {
    id: '{count, plural, one {# panel stands {high} up: an engineer signs} other {# panels stand {high} up: an engineer signs}}',
  },
  lifeline: /*i18n*/ { id: 'No wall at the edge. Plan a lifeline.' },
  wind: /*i18n*/ { id: 'Blocks or weights hold it: have the wind and the roof load checked.' },
  windShort: /*i18n*/ { id: 'Have the wind and the roof load checked' },
  bolts: /*i18n*/ {
    id: 'Bolts go through the roof: seal every hole. Have the wind and the roof load checked.',
  },
  boltsShort: /*i18n*/ { id: 'Bolts go through the roof: seal every hole' },
  sheet: /*i18n*/ { id: 'Have the roof, what carries it and the wind checked.' },
  fragile: /*i18n*/ { id: '{material} breaks under a foot. Plan a walk board.' },
  asbestos: /*i18n*/ {
    id: '{material} breaks under a foot, and drilling it frees asbestos dust.',
  },
  check: /*i18n*/ {
    id: 'Over {kw}\u00a0kW. The power company must check first, up to {days} days.',
  },
  checkShort: /*i18n*/ { id: 'Over {kw}\u00a0kW: the power company checks first' },
  checkLoad: /*i18n*/ {
    id: '{kw}\u00a0kW on a {load}\u00a0kW connection. The power company must check first, up to {days} days.',
  },
  checkLoadShort: /*i18n*/ {
    id: '{kw}\u00a0kW on a {load}\u00a0kW connection: the power company checks first',
  },
  nowhereShort: /*i18n*/ { id: 'No {mark} mark in your catalog' },
  noMark: /*i18n*/ { id: 'This panel has no {mark} mark. Net metering needs one.' },
  noIncentive: /*i18n*/ { id: 'No {mark} mark. The subsidy asks for one.' },
  loadUp: /*i18n*/ { id: 'The load goes from {from} to {to}\u00a0kW. The fixed charge can go up.' },
  side: /*i18n*/ { id: 'This side gets {percent}\u00a0% of the best sun.' },
  stringsGo: /*i18n*/ {
    id: '{count, plural, one {# string goes. Wiring makes a new one.} other {# strings go. Wiring makes new ones.}}',
  },
  stringsLeave: /*i18n*/ {
    id: '{count, plural, one {# string goes. The new panels need one in Wiring.} other {# strings go. The new panels need new ones in Wiring.}}',
  },
  stringsLeaveShort: /*i18n*/ {
    id: '{count, plural, one {# string goes} other {# strings go}}',
  },
  stringsGoShort: /*i18n*/ {
    id: '{count, plural, one {# string is made new} other {# strings are made new}}',
  },
  ladder: /*i18n*/ { id: 'Cleaning needs a ladder or a walkway.' },
  flatRain: /*i18n*/ { id: 'Rain does not clean a flat panel.' },
  wayUp: /*i18n*/ { id: 'Show where people come up' },
} as const;

/** A roof's height is in doubt, and with it its shade. */
export const roofHeightOffWord = (t: T): TranslatedText => t(LINE.checkHeight);

/** The figures a line holds: the market's own numbers, and when a panel's cells need a mark too. */
export interface LineFigures {
  readonly number: (value: number) => string;
  /** A height, in the studio's unit. */
  readonly metres: (value: number) => string;
  readonly date: string | null;
}

/** "2 panels cannot be reached." */
export const panelsShutWord = (t: T, count: number): TranslatedText => t(LINE.shut, { count });

/** The lines that say the same of every design: in full, and for a phone's one line. */
const PLAIN = {
  open_edge: [LINE.openEdge, LINE.openEdgeShort],
  check_wall: [LINE.checkWall, LINE.checkWallShort],
  check_height: [LINE.checkHeight, LINE.checkHeightShort],
  lifeline: [LINE.lifeline, LINE.lifeline],
  ladder: [LINE.ladder, LINE.ladder],
  flat_rain: [LINE.flatRain, LINE.flatRain],
  wind: [LINE.wind, LINE.windShort],
  bolts: [LINE.bolts, LINE.boltsShort],
  sheet: [LINE.sheet, LINE.sheet],
  way_up: [LINE.wayUp, LINE.wayUp],
} as const;

const isPlain = (kind: PanelLineSaid['kind']): kind is keyof typeof PLAIN => kind in PLAIN;

export function panelLineWord(
  t: T,
  unmarked: (mark: string, date: string | null) => TranslatedText,
  line: PanelLineSaid,
  figures: LineFigures,
  short: boolean,
): TranslatedText {
  if (isPlain(line.kind)) return t(PLAIN[line.kind][short ? 1 : 0]);
  return lineWithFigures(t, unmarked, line as LineWithFigures, figures, short);
}

/** A size the power company checks first: with the connection it is too big for, where that is known. */
function powerCheckSaid(
  t: T,
  { upToKw, days, over }: Extract<PanelLineSaid, { kind: 'power_check' }>,
  { number }: LineFigures,
  short: boolean,
): TranslatedText {
  if (over === null) return t(short ? LINE.checkShort : LINE.check, { kw: number(upToKw), days });
  return t(short ? LINE.checkLoadShort : LINE.checkLoad, {
    kw: number(over.kw),
    load: number(over.loadKw),
    days,
  });
}

/** The strings of the rows that go; where some stay, no new wiring is offered for the new panels. */
function stringsSaid(
  t: T,
  { count, all }: Extract<PanelLineSaid, { kind: 'strings_go' }>,
  short: boolean,
): TranslatedText {
  if (all) return t(short ? LINE.stringsGoShort : LINE.stringsGo, { count });
  return t(short ? LINE.stringsLeaveShort : LINE.stringsLeave, { count });
}

type LineWithFigures = Exclude<PanelLineSaid, { kind: keyof typeof PLAIN }>;

function lineWithFigures(
  t: T,
  unmarked: (mark: string, date: string | null) => TranslatedText,
  line: LineWithFigures,
  figures: LineFigures,
  short: boolean,
): TranslatedText {
  switch (line.kind) {
    case 'shut':
      return t(LINE.shut, { count: line.count });
    case 'engineer':
      return t(short ? LINE.engineerShort : LINE.engineer, {
        count: line.count,
        high: figures.metres(line.lowM),
      });
    case 'fragile':
      return t(line.material === 'ac_sheet' ? LINE.asbestos : LINE.fragile, {
        material: roofMaterialWord(t, line.material),
      });
    case 'power_check':
      return powerCheckSaid(t, line, figures, short);
    case 'no_mark':
      if (!line.nowhere) return t(LINE.noMark, { mark: line.mark });
      return short ? t(LINE.nowhereShort, { mark: line.mark }) : unmarked(line.mark, figures.date);
    case 'no_incentive_mark':
      return t(LINE.noIncentive, { mark: line.mark });
    case 'load_goes_up':
      return t(LINE.loadUp, {
        from: figures.number(line.fromKw),
        to: figures.number(line.toKw),
      });
    case 'side_sun':
      return t(LINE.side, { percent: line.percent });
    case 'strings_go':
      return stringsSaid(t, line, short);
  }
}
