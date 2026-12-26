import type { TranslatedText } from '@raylinea/contracts';
import type { SteelClashSaid } from '@raylinea/domain';
import type { Translator } from '../runtime';
import { assembled } from './assembled';
import { nameInLine } from './in-line';
import { listOf } from './list-of';
import { saidRowsOf } from './studio-steel-rows-named';

type T = Translator['t'];

/**
 * The Structure step's sheets for a maker's table, the legs that met a thing, a pergola and the
 * rail-less points with no rib, and More's items for them. mm, kg, m², ° and MNRE are
 * never translated.
 */

/** These sheets' roof frames by the one name the card's tiles call them too (`studio-steel-roofs.ts`). */
export const KIT_FRAME = {
  cable: /*i18n*/ { id: 'Cable frame' },
  in_roof: /*i18n*/ { id: 'In-roof kit' },
  railless: /*i18n*/ { id: 'Rail-less' },
  pergola: /*i18n*/ { id: 'Pergola' },
} as const;

const MAKER = {
  title: /*i18n*/ { id: 'Add a maker' },
  from: /*i18n*/ { id: 'From the maker’s own sheet.' },
  cable: KIT_FRAME.cable,
  inRoof: KIT_FRAME.in_roof,
  name: /*i18n*/ { id: 'Maker and system' },
  mostDeg: /*i18n*/ { id: 'Most slope, °' },
  kgM2: /*i18n*/ { id: 'kg a m²' },
  anchorGap: /*i18n*/ { id: 'Anchors apart, mm' },
  leastDeg: /*i18n*/ { id: 'Least slope, °' },
  edge: /*i18n*/ { id: 'Margin to the edges, mm' },
  join: /*i18n*/ { id: 'Gap between panels, mm' },
  low: /*i18n*/ { id: 'Low edge in the kit, mm' },
  longLeast: /*i18n*/ { id: 'Least long side of a panel, mm' },
  longMost: /*i18n*/ { id: 'Most long side of a panel, mm' },
  shortLeast: /*i18n*/ { id: 'Least short side of a panel, mm' },
  shortMost: /*i18n*/ { id: 'Most short side of a panel, mm' },
  waits: /*i18n*/ { id: 'Fill each box from the maker’s own sheet to keep it.' },
  parts: /*i18n*/ { id: 'Parts, each by what it counts' },
  part: /*i18n*/ { id: 'Part' },
  per: /*i18n*/ { id: 'For each' },
  n: /*i18n*/ { id: 'How many' },
  anchorPart: /*i18n*/ { id: 'Others count per this one' },
  addPart: /*i18n*/ { id: 'Add another part' },
  dropPart: /*i18n*/ { id: 'Take out {part}' },
  notNow: /*i18n*/ { id: 'Not now' },
  keep: /*i18n*/ { id: 'Keep this maker' },
  failed: /*i18n*/ { id: 'Could not keep it. Try again.' },
  noneCable: /*i18n*/ { id: 'Add your cable frame’s maker first' },
  noneKit: /*i18n*/ { id: 'Add your in-roof kit’s maker first' },
  cableTitle: KIT_FRAME.cable,
  typedBy: /*i18n*/ { id: 'From a maker your company typed' },
  kitTitle: /*i18n*/ { id: 'No frame: these panels are the roof' },
  kitScope: /*i18n*/ { id: 'Old cover off, roof made good' },
  otherFrames: /*i18n*/ { id: 'Other frames' },
  counted: /*i18n*/ { id: '{counted}, from the table your company typed' },
  lines: /*i18n*/ { id: '{count, plural, one {# cable line} other {# cable lines}}' },
  partCounted: /*i18n*/ { id: '{n} {name}' },
  partOpen: /*i18n*/ { id: '{name}: not counted' },
  moveThem: /*i18n*/ { id: 'Move them in Panels' },
  // The card's own word for it (`READY_SAYS.engineer_draws`): one message, read from here without a cycle.
  engineerDraws: /*i18n*/ { id: 'An engineer draws it' },
  closeUp: /*i18n*/ { id: 'Close them up in Panels' },
} as const;

const FEET = {
  moved: /*i18n*/ {
    id: '{count, plural, one {# line of legs moved {by} along the row, off {thing}} other {# lines of legs moved off things; the first {by}, off {thing}}}',
  },
  stuck: /*i18n*/ {
    id: '{rows}: {count, plural, one {# leg stands on {thing}} other {# legs stand on {thing}}}',
  },
  stuckWhy: /*i18n*/ {
    id: '{count, plural, one {A beam over it can stand on the two legs beside it: an engineer sizes it. Your engineer sees this place in a list.} other {A beam over the first can stand on the two legs beside it: an engineer sizes it. Your engineer sees each place in a list.}}',
  },
  stuckEnd: /*i18n*/ {
    id: '{count, plural, one {It stands at the row’s end: move the row in Panels.} other {The first stands at the row’s end: move the row in Panels.}}',
  },
  show: /*i18n*/ { id: 'Show' },
  moveRow: /*i18n*/ { id: 'Move this row' },
  beam: /*i18n*/ { id: 'Put a beam over it' },
} as const;

export const FEET_THING = {
  drain: /*i18n*/ { id: 'a drain' },
  opening: /*i18n*/ { id: 'a skylight or a hatch' },
  edge: /*i18n*/ { id: 'an edge' },
  joint: /*i18n*/ { id: 'a slab joint' },
  walk: /*i18n*/ { id: 'a walkway' },
  free: /*i18n*/ { id: 'a place kept free of panels' },
  safety: /*i18n*/ { id: 'a rail, a lifeline or an LA' },
  thing: /*i18n*/ { id: 'a thing on the roof' },
  /** A thing of the Objects step by its kind's name: "the water tank". */
  named: /*i18n*/ { id: 'the {thing}' },
  /** Past three things a line names: the rest at once. */
  others: /*i18n*/ { id: 'other things' },
} as const satisfies Record<SteelClashSaid | 'named' | 'others', { readonly id: string }>;

/** A line names at most this many things before "other things". */
const THINGS_NAMED = 3;

const PERGOLA = {
  title: KIT_FRAME.pergola,
  span: /*i18n*/ { id: 'Posts apart, at most' },
  rain: /*i18n*/ { id: 'Rain' },
  head: /*i18n*/ { id: 'Head room {value}' },
  asked: /*i18n*/ { id: 'it asks {value}' },
  raise: /*i18n*/ { id: 'Raise {value}' },
  sheetBy: /*i18n*/ { id: 'Rain sheet: an engineer gives it. It is not drawn or counted.' },
  beams: /*i18n*/ {
    id: 'Beams: an engineer sizes them. Posts must stand over the slab’s beams, inside the parapet.',
  },
} as const;

/** One name for the points, in More, in their note and on their sheet. */
const NO_RIB = /*i18n*/ { id: 'Points with no rib' };

const RIBS = {
  title: NO_RIB,
  range: /*i18n*/ { id: 'This panel’s clamp range: {value}' },
  points: /*i18n*/ {
    id: '{count, plural, one {# clamp point has no rib in the panel’s range. It is marked.} other {# clamp points have no rib in the panel’s range. They are marked.}}',
  },
  fit: /*i18n*/ {
    id: '{count, plural, =0 {Fit to the ribs slides each row a few centimetres in Panels, with your yes: then every point has a rib.} other {Fit to the ribs slides each row a few centimetres in Panels, with your yes: # would still have no rib, so those rows need rails.}}',
  },
  /** The slide has given all it can. */
  fitNoMore: /*i18n*/ {
    id: 'The rows cannot sit better on these ribs. Use rails, or another frame.',
  },
  allOnRibs: /*i18n*/ { id: 'Every clamp point has a rib in the panel’s range.' },
  useRails: /*i18n*/ { id: 'Use rails' },
  fitIt: /*i18n*/ { id: 'Fit to the ribs' },
} as const;

const MORE = {
  floor: /*i18n*/ { id: 'The floor' },
  floorWhat: /*i18n*/ { id: 'fall, drains, joints, paint' },
  pergola: KIT_FRAME.pergola,
  pergolaWhat: /*i18n*/ { id: 'posts, rain and head room' },
  ribs: NO_RIB,
  ribsWhat: /*i18n*/ { id: 'fit them to the ribs' },
} as const;

export function studioSteelKitsWords(t: T) {
  return {
    maker: {
      title: t(MAKER.title),
      from: t(MAKER.from),
      cable: t(MAKER.cable),
      inRoof: t(MAKER.inRoof),
      name: t(MAKER.name),
      /** Each number of the sheet by its name. */
      number: {
        mostDeg: t(MAKER.mostDeg),
        kgM2: t(MAKER.kgM2),
        anchorGapMm: t(MAKER.anchorGap),
        leastDeg: t(MAKER.leastDeg),
        edgeMm: t(MAKER.edge),
        joinMm: t(MAKER.join),
        lowMm: t(MAKER.low),
        longLeastMm: t(MAKER.longLeast),
        longMostMm: t(MAKER.longMost),
        shortLeastMm: t(MAKER.shortLeast),
        shortMostMm: t(MAKER.shortMost),
      },
      /** What *Keep this maker* waits for. */
      waits: t(MAKER.waits),
      parts: t(MAKER.parts),
      part: t(MAKER.part),
      per: t(MAKER.per),
      n: t(MAKER.n),
      anchorPart: t(MAKER.anchorPart),
      addPart: t(MAKER.addPart),
      dropPart: (part: string) => t(MAKER.dropPart, { part }),
      notNow: t(MAKER.notNow),
      keep: t(MAKER.keep),
      failed: t(MAKER.failed),
      noneCable: t(MAKER.noneCable),
      noneKit: t(MAKER.noneKit),
      cableTitle: t(MAKER.cableTitle),
      typedBy: t(MAKER.typedBy),
      kitTitle: t(MAKER.kitTitle),
      kitScope: t(MAKER.kitScope),
      otherFrames: t(MAKER.otherFrames),
      /**
       * "12 cable lines, 24 anchors, 39 pads, from the table your company typed": each part by the name
       * the company typed, as written; one counted by a unit this app does not know says so.
       */
      counted: (
        lines: number,
        parts: readonly { readonly name: string; readonly n: number | null }[],
      ) =>
        t(MAKER.counted, {
          counted: assembled(
            [
              ...(lines > 0 ? [t(MAKER.lines, { count: lines })] : []),
              ...parts.map(({ name, n }) =>
                n === null ? t(MAKER.partOpen, { name }) : t(MAKER.partCounted, { n, name }),
              ),
            ].join(', '),
          ),
        }),
      moveThem: t(MAKER.moveThem),
      engineerDraws: t(MAKER.engineerDraws),
      closeUp: t(MAKER.closeUp),
    },
    feet: {
      /** `by` already in the reader's units; `thing` from `thing`. */
      moved: (count: number, by: string, thing: TranslatedText) =>
        t(FEET.moved, { count, by, thing }),
      /**
       * "Rows 7 and 9: 5 legs stand on a walkway and a drain": the rows by number, and each thing they
       * stand on, already in words, the first first; past three, "and other things".
       */
      stuck: (rows: readonly number[], count: number, things: readonly TranslatedText[]) =>
        t(FEET.stuck, {
          rows: saidRowsOf(t, rows),
          count,
          thing: listOf(t, [
            ...things.slice(0, THINGS_NAMED),
            ...(things.length > THINGS_NAMED ? [t(FEET_THING.others)] : []),
          ]),
        }),
      stuckWhy: (count: number) => t(FEET.stuckWhy, { count }),
      stuckEnd: (count: number) => t(FEET.stuckEnd, { count }),
      show: t(FEET.show),
      moveRow: t(FEET.moveRow),
      beam: t(FEET.beam),
      thing: (thing: SteelClashSaid) => t(FEET_THING[thing]),
      /** A thing of the Objects step by its kind's name, as a line says it: "the water tank", "2 × water tank". */
      named: (kind: TranslatedText, count: number) =>
        count > 1
          ? assembled(`${count} × ${nameInLine(kind)}`)
          : t(FEET_THING.named, { thing: nameInLine(kind) }),
    },
    pergola: {
      title: t(PERGOLA.title),
      span: t(PERGOLA.span),
      rain: t(PERGOLA.rain),
      head: (value: string) => t(PERGOLA.head, { value }),
      asked: (value: string) => t(PERGOLA.asked, { value }),
      raise: (value: string) => t(PERGOLA.raise, { value }),
      sheetBy: t(PERGOLA.sheetBy),
      beams: t(PERGOLA.beams),
    },
    noRib: {
      title: t(RIBS.title),
      range: (value: string) => t(RIBS.range, { value }),
      points: (count: number) => t(RIBS.points, { count }),
      /** What *Fit to the ribs* does for the points off a rib, by how many it would still leave off. */
      fit: (points: number, after: number) =>
        after >= points ? t(RIBS.fitNoMore) : t(RIBS.fit, { count: after }),
      allOnRibs: t(RIBS.allOnRibs),
      useRails: t(RIBS.useRails),
      fitIt: t(RIBS.fitIt),
    },
    more: {
      floor: t(MORE.floor),
      floorWhat: t(MORE.floorWhat),
      pergola: t(MORE.pergola),
      pergolaWhat: t(MORE.pergolaWhat),
      ribs: t(MORE.ribs),
      ribsWhat: t(MORE.ribsWhat),
    },
  };
}
