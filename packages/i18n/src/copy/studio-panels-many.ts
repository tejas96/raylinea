import type { TranslatedText } from '@raylinea/contracts';
import type { PanelAdd } from '@raylinea/domain';
import type { Translator } from '../runtime';

type T = Translator['t'];

/** Many rows at once: the list of them all, several picked, and panels added. */
const MANY = {
  all: /*i18n*/ { id: 'All rows' },
  allCount: /*i18n*/ { id: 'All rows: {count, number}' },
  sun: /*i18n*/ { id: '{count, plural, one {# panel} other {# panels}}, {sun} of their sun' },
  figuresOnly: /*i18n*/ { id: '{count, plural, one {# panel} other {# panels}}' },
  lockedRow: /*i18n*/ { id: '{row}, locked' },
  share: /*i18n*/ { id: '{share}\u00a0%' },
  pick: /*i18n*/ { id: 'Pick many rows' },
  ask: /*i18n*/ { id: 'Drag a box over the rows, or tap them' },
  askShort: /*i18n*/ { id: 'Drag a box over the rows' },
  pickAll: /*i18n*/ { id: 'Pick all' },
  of: /*i18n*/ { id: '{count, number} rows' },
  figures: /*i18n*/ { id: '{count, plural, one {# panel} other {# panels}}, {kwp}\u00a0kWp' },
  delete: /*i18n*/ { id: 'Delete the rows' },
  add: /*i18n*/ { id: 'Add panels' },
  slide: /*i18n*/ { id: 'Slide over the squares' },
  block: /*i18n*/ { id: '{up} × {across} = {count, number} panels' },
  square: /*i18n*/ { id: '{up} × {across}' },
  missed: /*i18n*/ { id: 'There is no free place there.' },
  areaNone: /*i18n*/ { id: 'No panel fits in this area.' },
} as const;

const ADD: Readonly<Record<PanelAdd, { id: string }>> = {
  one: /*i18n*/ { id: 'One panel' },
  block: /*i18n*/ { id: 'A group' },
  area: /*i18n*/ { id: 'Draw an area' },
};

/** What the roof waits for. */
const ASK: Readonly<Record<PanelAdd, { id: string }>> = {
  one: /*i18n*/ { id: 'Tap the roof where the panel goes.' },
  block: /*i18n*/ { id: 'Then tap the roof where the group goes.' },
  area: /*i18n*/ { id: 'Drag over the roof.' },
};

export function studioPanelsManyWords(t: T) {
  return {
    allRows: t(MANY.all),
    allRowsCount: (count: number) => t(MANY.allCount, { count }),
    /** A share of the sun, in whole percent. */
    sunShare: (share: string) => t(MANY.share, { share }),
    /** One row as a screen reader says it: its panels, and the share of their sun they keep. */
    rowSaid: (count: number, sun: string | null, locked: boolean): TranslatedText => {
      const said = sun === null ? t(MANY.figuresOnly, { count }) : t(MANY.sun, { count, sun });
      return locked ? t(MANY.lockedRow, { row: said }) : said;
    },
    pickMany: t(MANY.pick),
    pickAsk: (short: boolean) => t(short ? MANY.askShort : MANY.ask),
    pickAll: t(MANY.pickAll),
    rowsOf: (count: number) => t(MANY.of, { count }),
    rowsFigures: (count: number, kwp: string) => t(MANY.figures, { count, kwp }),
    rowsDelete: t(MANY.delete),
    addPanels: t(MANY.add),
    addName: (what: PanelAdd) => t(ADD[what]),
    addAsk: (what: PanelAdd) => t(ASK[what]),
    addSlide: t(MANY.slide),
    addBlock: (up: number, across: number) => t(MANY.block, { up, across, count: up * across }),
    addSquare: (up: number, across: number) => t(MANY.square, { up, across }),
    addMissed: t(MANY.missed),
    addNone: t(MANY.areaNone),
  };
}
