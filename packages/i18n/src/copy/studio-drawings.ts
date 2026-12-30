import type { DrawingsPart, TranslatedText } from '@raylinea/contracts';
import type { DrawingGroup } from '@raylinea/domain';
import type { Translator } from '../runtime';

/** The Drawings window of the Result step, and a sheet over the whole screen. A sheet has words of its own. */
const DRAWINGS = {
  tab: /*i18n*/ { id: 'Drawings' },
  making: /*i18n*/ { id: 'Making the drawings' },
  coming: /*i18n*/ { id: 'Still working it out. The drawings may change.' },
  /** Over the sheets: what of them could not be read, and what they say in its place. */
  unread: /*i18n*/ { id: 'Not read: {what}. The drawings say “–” there.' },
  place: /*i18n*/ { id: 'weather and codes of the place' },
  year: /*i18n*/ { id: 'energy a year' },
  company: /*i18n*/ { id: 'your company' },
  signs: /*i18n*/ { id: 'signs' },
  failed: /*i18n*/ { id: 'The drawings could not be made for this design.' },
  next: /*i18n*/ { id: 'Next drawing' },
  previous: /*i18n*/ { id: 'Previous drawing' },
  howToZoom: /*i18n*/ { id: 'Pinch or double tap to zoom' },
  layout: /*i18n*/ { id: 'Layout' },
  electrical: /*i18n*/ { id: 'Electrical' },
  structure: /*i18n*/ { id: 'Structure' },
  /** Under that name, where the design has no wiring. */
  noWiring: /*i18n*/ { id: 'They come once the panels are wired.' },
  /** Under the name of the structure, where the app has made the steel of no table. */
  noSteel: /*i18n*/ { id: 'They come once the app makes the steel of a table.' },
  /** Under the electrical sheets. */
  noLa: /*i18n*/ { id: 'No LA in this design, so no LA drawing.' },
  nth: /*i18n*/ { id: '{nth, number} of {count, number}' },
  dxf: /*i18n*/ { id: 'DXF' },
  png: /*i18n*/ { id: 'PNG' },
} as const;

export function studioDrawingsWords(t: Translator['t']) {
  return {
    tab: t(DRAWINGS.tab),
    making: t(DRAWINGS.making),
    coming: t(DRAWINGS.coming),
    unread: (what: readonly DrawingsPart[]) =>
      t(DRAWINGS.unread, { what: what.map((part) => t(DRAWINGS[part])).join(', ') }),
    failed: t(DRAWINGS.failed),
    next: t(DRAWINGS.next),
    previous: t(DRAWINGS.previous),
    howToZoom: t(DRAWINGS.howToZoom),
    nth: (nth: number, count: number) => t(DRAWINGS.nth, { nth, count }),
    group: {
      layout: t(DRAWINGS.layout),
      electrical: t(DRAWINGS.electrical),
      structure: t(DRAWINGS.structure),
    } satisfies Readonly<Record<DrawingGroup, TranslatedText>>,
    missing: { wiring: t(DRAWINGS.noWiring), steel: t(DRAWINGS.noSteel), la: t(DRAWINGS.noLa) },
    /** The CAD file of all sheets, and the picture of one. */
    dxf: t(DRAWINGS.dxf),
    png: t(DRAWINGS.png),
  };
}
