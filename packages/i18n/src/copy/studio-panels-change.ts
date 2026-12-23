import type { TranslatedText } from '@raylinea/contracts';
import type { Translator } from '../runtime';

type T = Translator['t'];

/** The layout, or the panel, changed later. */
const CHANGE = {
  layout: /*i18n*/ { id: 'Change the layout?' },
  panel: /*i18n*/ { id: 'Change the panel?' },
  both: /*i18n*/ { id: 'Both roofs' },
  every: /*i18n*/ { id: 'All roofs' },
  forRoofs: /*i18n*/ { id: 'For which roof?' },
  keep: /*i18n*/ { id: 'Keep the rows I changed' },
  keepShort: /*i18n*/ { id: 'Keep my rows' },
  fromTo: /*i18n*/ { id: 'Change {from, number} to {to, number}' },
  same: /*i18n*/ { id: 'Change the layout' },
  yes: /*i18n*/ { id: 'Change' },
  no: /*i18n*/ { id: 'Keep' },
  moved: /*i18n*/ { id: 'Moved by you' },
  mixed: /*i18n*/ { id: 'Two panels in one design.' },
  again: /*i18n*/ { id: 'The rows are placed again.' },
  now: /*i18n*/ { id: 'Now: {panel}' },
  next: /*i18n*/ { id: 'New: {panel}' },
  numbers: /*i18n*/ { id: 'Your catalog has newer numbers for {panel}.' },
  ended: /*i18n*/ { id: '{panel} is no longer sold. This design keeps it.' },
  use: /*i18n*/ { id: 'Use them' },
  openLayout: /*i18n*/ { id: 'Change the layout: {panels}' },
} as const;

export function studioPanelsChangeWords(t: T) {
  return {
    changeTitle: (what: 'layout' | 'panel') => t(CHANGE[what]),
    /** Every roof the panels may stand on: two are both. */
    everyRoof: (count: number) => t(count === 2 ? CHANGE.both : CHANGE.every),
    changeRoofs: t(CHANGE.forRoofs),
    keepRows: (short: boolean) => t(short ? CHANGE.keepShort : CHANGE.keep),
    changeFrom: (from: number, to: number): TranslatedText =>
      from === to ? t(CHANGE.same) : t(CHANGE.fromTo, { from, to }),
    changeYes: t(CHANGE.yes),
    changeNo: t(CHANGE.no),
    movedByYou: t(CHANGE.moved),
    /** What another panel brings: a second model in the design, else new rows. */
    panelBrings: (mixed: boolean) => t(mixed ? CHANGE.mixed : CHANGE.again),
    changeSide: (side: 'now' | 'next', panel: string) => t(CHANGE[side], { panel }),
    news: (what: 'numbers' | 'ended', panel: string) => t(CHANGE[what], { panel }),
    newsUse: t(CHANGE.use),
    openLayout: (panels: string) => t(CHANGE.openLayout, { panels }),
  };
}
