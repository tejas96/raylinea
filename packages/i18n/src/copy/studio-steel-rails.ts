import type { TranslatedText } from '@raylinea/contracts';
import type { Translator } from '../runtime';

type T = Translator['t'];

/**
 * Rails on a sheet or tile roof: the panels turned for rail-less, worked out by the Panels
 * step's own layout before its yes, and a rail's supports, closer in the edge strip where the wind
 * pulls hardest, with the reason and where it comes from. Figures come in the reader's format; never a
 * word that says strong, safe, enough or passed.
 */
const TURN = {
  turned: /*i18n*/ {
    id: 'Rail-less needs the panels turned: now {panels}, {kwp}; turned {turned}, {turnedKwp}.',
  },
  coming: /*i18n*/ {
    id: 'Rail-less needs the panels turned: now {panels}, {kwp}. Working out the turned layout…',
  },
  failed: /*i18n*/ {
    id: 'Rail-less needs the panels turned: now {panels}, {kwp}. The turned layout could not be worked out.',
  },
} as const;

const SUPPORTS = {
  act: /*i18n*/ { id: 'Supports' },
  title: /*i18n*/ { id: 'Rail supports' },
  where: /*i18n*/ { id: '{roof}, row {row}' },
  middle: /*i18n*/ { id: 'Apart in the middle' },
  edges: /*i18n*/ { id: 'Apart near the edges' },
  same: /*i18n*/ { id: 'Same spacing everywhere' },
  why: /*i18n*/ { id: 'Closer near the edges: the wind pulls harder there.' },
  advice: /*i18n*/ { id: 'Take it closer near the edges: the wind pulls harder there.' },
  whyOpen: /*i18n*/ { id: 'Why? The table and its source' },
  stripFrom: /*i18n*/ { id: 'Where the edge strip lies: {source}' },
  spacingFrom: /*i18n*/ { id: 'The spacings: {source}' },
  spacingOwn: /*i18n*/ {
    id: 'The spacings: Raylinea’s own start, not a maker’s table. Your engineer checks them.',
  },
  noStrip: /*i18n*/ { id: 'No edge strip is named for this roof: one spacing everywhere.' },
} as const;

/** The words of rails on a sheet or tile roof, a group of the Structure step's (`studioSteelWords`). */
export function studioSteelRailsWords(t: T) {
  return {
    /**
     * The turning line: `panels` and `kwp` now, already in the reader's words ("56 panels"); the turned
     * panels and their kWp once the layout is in, alike, `null` while it is worked out, `false` where
     * it could not be.
     */
    turn: (
      panels: string,
      kwp: string,
      turned: { readonly panels: string; readonly kwp: string } | null | false,
    ) => {
      if (turned === null) return t(TURN.coming, { panels, kwp });
      if (turned === false) return t(TURN.failed, { panels, kwp });
      return t(TURN.turned, { panels, kwp, turned: turned.panels, turnedKwp: turned.kwp });
    },
    supports: {
      act: t(SUPPORTS.act),
      title: t(SUPPORTS.title),
      /** "Shed roof, row 1": `roof` already the roof's name. */
      where: (roof: TranslatedText, row: number) => t(SUPPORTS.where, { roof, row }),
      middle: t(SUPPORTS.middle),
      edges: t(SUPPORTS.edges),
      same: t(SUPPORTS.same),
      /** Under the edges' spacing: that it is closer, or, while it is not, to take it closer. */
      why: (closer: boolean) => t(closer ? SUPPORTS.why : SUPPORTS.advice),
      whyOpen: t(SUPPORTS.whyOpen),
      stripFrom: (source: string) => t(SUPPORTS.stripFrom, { source }),
      /** Where the spacings come from: a maker's table or a code, else the app's own start. */
      spacingFrom: (source: string | null) =>
        source === null ? t(SUPPORTS.spacingOwn) : t(SUPPORTS.spacingFrom, { source }),
      noStrip: t(SUPPORTS.noStrip),
    },
  };
}
