import type { DrawingsPart, TranslatedText } from '@raylinea/contracts';
import type { DesignSignKind, DrawingGroup, DrawingReader, ViewsBarred } from '@raylinea/domain';
import type { Translator } from '../runtime';
import { studioProgramsWords } from './studio-programs';

/** The Drawings window of the Result step, and a sheet over the whole screen. A sheet has words of its own. */
const DRAWINGS = {
  tab: /*i18n*/ { id: 'Drawings' },
  fabrication: /*i18n*/ { id: 'Fabrication' },
  making: /*i18n*/ { id: 'Making the drawings' },
  coming: /*i18n*/ { id: 'Still working it out. The drawings may change.' },
  /** Over the sheets: what of them could not be read, and what they say in its place. */
  unread: /*i18n*/ { id: 'Not read: {what}. The drawings say “–” there.' },
  place: /*i18n*/ { id: 'weather and codes of the place' },
  year: /*i18n*/ { id: 'energy a year' },
  company: /*i18n*/ { id: 'your company' },
  signs: /*i18n*/ { id: 'signs' },
  stage: /*i18n*/ { id: 'what the drawings are for' },
  failed: /*i18n*/ { id: 'The drawings could not be made for this design.' },
  /** Over the sheets: this device could not take the pictures of the 3D. */
  noViews: /*i18n*/ { id: 'The 3D views (G-05) could not be made on this device.' },
  viewsComing: /*i18n*/ { id: 'Making the 3D views' },
  next: /*i18n*/ { id: 'Next drawing' },
  previous: /*i18n*/ { id: 'Previous drawing' },
  howToZoom: /*i18n*/ { id: 'Pinch or double tap to zoom' },
  layout: /*i18n*/ { id: 'Layout' },
  electrical: /*i18n*/ { id: 'Electrical' },
  structure: /*i18n*/ { id: 'Structure' },
  /** Over the sheets that the steel is made from. */
  workshop: /*i18n*/ { id: 'For the workshop' },
  /** Over the sheets that a table is put up from. */
  crew: /*i18n*/ { id: 'For the crew' },
  /** Under the electrical name, where the design has no wiring. */
  noWiring: /*i18n*/ { id: 'They come once the panels are wired.' },
  /** Under the name of the structure and of the workshop, where the app has made the steel of no table. */
  noSteel: /*i18n*/ { id: 'They come once the app makes the steel of a table.' },
  /** Under the name of the workshop: the steel of the design is clamps and feet alone. */
  noBars: /*i18n*/ { id: 'The steel of this design has no bar to cut.' },
  /** Under the electrical sheets. */
  noLa: /*i18n*/ { id: 'No LA in this design, so no LA drawing.' },
  nth: /*i18n*/ { id: '{nth, number} of {count, number}' },
  dxf: /*i18n*/ { id: 'DXF' },
  png: /*i18n*/ { id: 'PNG' },
} as const;

/** The page that prints them: who they are for, and what a customer's set waits for. */
const PRINT = {
  back: /*i18n*/ { id: 'Back to the drawings' },
  customer: /*i18n*/ { id: 'Customer' },
  discom: /*i18n*/ { id: 'DISCOM' },
  crew: /*i18n*/ { id: 'Crew' },
  workshop: /*i18n*/ { id: 'Workshop' },
  engineer: /*i18n*/ { id: 'Engineer' },
  all: /*i18n*/ { id: 'All papers' },
  steel: /*i18n*/ {
    id: 'The customer gets the drawings after both signs. The steel needs a sign.',
  },
  electric: /*i18n*/ {
    id: 'The customer gets the drawings after both signs. The wiring needs a sign.',
  },
  both: /*i18n*/ {
    id: 'The customer gets the drawings after both signs. The steel and the wiring need a sign.',
  },
  toSign: /*i18n*/ { id: 'Go to the sign' },
  someNotSigned: /*i18n*/ { id: 'Some papers have no sign that counts' },
  signsUnread: /*i18n*/ { id: 'The signs could not be read.' },
  viewsFailed: /*i18n*/ { id: 'The 3D views (G-05) are not in this paper.' },
  viewsNotTheirs: /*i18n*/ {
    id: 'The 3D views (G-05) are not in this paper. A person who can change the design must print the drawings first.',
  },
  viewsNoUploads: /*i18n*/ {
    id: 'The 3D views (G-05) are not in this paper. New file uploads are paused for your company.',
  },
  unpictured: /*i18n*/ { id: 'The picture of the 3D is not on the saved sheet.' },
} as const;

function printWords(t: Translator['t']) {
  return {
    back: t(PRINT.back),
    reader: {
      customer: t(PRINT.customer),
      discom: t(PRINT.discom),
      crew: t(PRINT.crew),
      workshop: t(PRINT.workshop),
      engineer: t(PRINT.engineer),
      all: t(PRINT.all),
    } satisfies Readonly<Record<DrawingReader, TranslatedText>>,
    /** Why a customer's set waits: the signs that are missing. */
    awaits: ([one, ...more]: readonly [DesignSignKind, ...DesignSignKind[]]) =>
      t(more.length > 0 ? PRINT.both : PRINT[one]),
    toSign: t(PRINT.toSign),
    someNotSigned: t(PRINT.someNotSigned),
    signsUnread: t(PRINT.signsUnread),
    /** Why a paper has not the 3D views of its set: they could not be kept, or this device keeps none. */
    viewsLeftOut: {
      failed: t(PRINT.viewsFailed),
      not_theirs: t(PRINT.viewsNotTheirs),
      no_uploads: t(PRINT.viewsNoUploads),
    } satisfies Readonly<Record<'failed' | ViewsBarred, TranslatedText>>,
    unpictured: t(PRINT.unpictured),
  };
}

export function studioDrawingsWords(t: Translator['t']) {
  return {
    tabs: {
      drawings: t(DRAWINGS.tab),
      fabrication: t(DRAWINGS.fabrication),
    },
    making: t(DRAWINGS.making),
    coming: t(DRAWINGS.coming),
    unread: (what: readonly DrawingsPart[]) =>
      t(DRAWINGS.unread, { what: what.map((part) => t(DRAWINGS[part])).join(', ') }),
    ...{ failed: t(DRAWINGS.failed), noViews: t(DRAWINGS.noViews) },
    viewsComing: t(DRAWINGS.viewsComing),
    next: t(DRAWINGS.next),
    previous: t(DRAWINGS.previous),
    howToZoom: t(DRAWINGS.howToZoom),
    nth: (nth: number, count: number) => t(DRAWINGS.nth, { nth, count }),
    group: {
      layout: t(DRAWINGS.layout),
      electrical: t(DRAWINGS.electrical),
      structure: t(DRAWINGS.structure),
      workshop: t(DRAWINGS.workshop),
      crew: t(DRAWINGS.crew),
    } satisfies Readonly<Record<DrawingGroup, TranslatedText>>,
    missing: {
      ...{ wiring: t(DRAWINGS.noWiring), la: t(DRAWINGS.noLa) },
      ...{ steel: t(DRAWINGS.noSteel), bars: t(DRAWINGS.noBars) },
    },
    /** The CAD file of all sheets, and the picture of one. */
    dxf: t(DRAWINGS.dxf),
    png: t(DRAWINGS.png),
    print: printWords(t),
    programs: studioProgramsWords(t),
  };
}
