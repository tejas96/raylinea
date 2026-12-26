import type { FootReach } from '@raylinea/domain';
import type { Translator } from '../runtime';

type T = Translator['t'];

/**
 * A leg's feet by hand: blocks, tied blocks or bolts, how deep a bolt or a tied block's bars go against the slab, the slab
 * itself, and a column stub's size. mm and kg are never translated; never a word that says strong, safe,
 * enough or passed.
 */

const FEET = {
  /** The sheet's name; its one branch keeps it apart from the length unit "Feet" (`studio-length.ts`). */
  title: /*i18n*/ { id: '{sheet, select, other {Feet}}' },
  block: /*i18n*/ { id: 'Blocks' },
  tied: /*i18n*/ { id: 'Tied blocks' },
  bolt: /*i18n*/ { id: 'Bolts' },
  blocksSay: /*i18n*/ { id: 'Stuck with bonding grout on bare concrete. No hole in the slab.' },
  tiedSay: /*i18n*/ {
    id: '{count, plural, one {Tied blocks also take # bar glued into the slab; the engineer sets it.} other {Tied blocks also take # bars glued into the slab; the engineer sets them.}}',
  },
  shared: /*i18n*/ { id: 'This leg shares one block with the leg beside it.' },
  slab: /*i18n*/ { id: 'The slab of this roof' },
  thickness: /*i18n*/ { id: 'Thickness' },
  notSaid: /*i18n*/ { id: 'Not said yet: {start} to start' },
  cables: /*i18n*/ { id: 'Cables or hollows in it?' },
  cablesWhy: /*i18n*/ { id: 'then blocks, never bolts' },
  useBlocks: /*i18n*/ { id: 'Use blocks' },
  cabled: /*i18n*/ { id: 'This slab has cables or hollows. Do not drill it. Use blocks.' },
  stone: /*i18n*/ { id: 'This slab is of stone. Do not drill it. Use blocks.' },
  blocksCount: /*i18n*/ {
    id: '{count, plural, one {# block, {kg} on the roof} other {# blocks, {kg} on the roof}}',
  },
  boltsCount: /*i18n*/ {
    id: '{count, plural, one {# foot on bolts, legs {longer} longer} other {# feet on bolts, legs {longer} longer}}',
  },
  other: /*i18n*/ { id: 'This leg stands on its roof’s own foot.' },
  raised: /*i18n*/ {
    id: 'A raised block on the slab, {above} over the soil, the plate in the dry. No bolt goes through the garden’s waterproofing.',
  },
  cap: /*i18n*/ {
    id: 'A cap cast on the column stub, its J-bolts in it. An engineer checks the stub’s bars.',
  },
  stubLong: /*i18n*/ { id: 'Stub length' },
  stubWide: /*i18n*/ { id: 'Stub width' },
} as const;

/** How deep a foot goes into its slab, by what it puts there: its bolts, or a tied block's bars. */
const DEPTH: Readonly<
  Record<FootReach, Readonly<Record<'past' | 'fits' | 'notSaid' | 'picture', { id: string }>>>
> = {
  anchors: {
    past: /*i18n*/ {
      id: 'The bolt goes {depth} deep, past {most} ({share} of the slab). Your engineer decides: a shorter bolt, or blocks.',
    },
    fits: /*i18n*/ { id: 'The bolt goes {depth} deep. The slab takes up to {most}.' },
    notSaid: /*i18n*/ {
      id: 'The bolt goes {depth} deep. Say how thick the slab is, to see if it takes that.',
    },
    picture: /*i18n*/ { id: 'The slab {slab} thick, the bolt {depth} into it' },
  },
  bars: {
    past: /*i18n*/ {
      id: 'The bars go {depth} deep, past {most} ({share} of the slab). Your engineer decides: shorter bars, or blocks that are not tied.',
    },
    fits: /*i18n*/ { id: 'The bars go {depth} deep. The slab takes up to {most}.' },
    notSaid: /*i18n*/ {
      id: 'The bars go {depth} deep. Say how thick the slab is, to see if it takes that.',
    },
    picture: /*i18n*/ { id: 'The slab {slab} thick, the bars {depth} into it' },
  },
};

/** The words of the feet's sheet, one group of the rows' (`studioSteelRowsWords`). */
export function studioSteelFeetWords(t: T) {
  return {
    /** The sheet's title: "Feet", on *This foot* too, as *Legs* is on *This leg*. */
    title: t(FEET.title, { sheet: 'feet' }),
    kind: { block: t(FEET.block), tied: t(FEET.tied), bolt: t(FEET.bolt) },
    blocksSay: t(FEET.blocksSay),
    tiedSay: (count: number) => t(FEET.tiedSay, { count }),
    shared: t(FEET.shared),
    depthPast: (of: FootReach, depth: string, most: string, share: string) =>
      t(DEPTH[of].past, { depth, most, share }),
    depthFits: (of: FootReach, depth: string, most: string) => t(DEPTH[of].fits, { depth, most }),
    depthNotSaid: (of: FootReach, depth: string) => t(DEPTH[of].notSaid, { depth }),
    slab: t(FEET.slab),
    thickness: t(FEET.thickness),
    notSaid: (start: string) => t(FEET.notSaid, { start }),
    cables: t(FEET.cables),
    cablesWhy: t(FEET.cablesWhy),
    useBlocks: t(FEET.useBlocks),
    undrilled: { cabled: t(FEET.cabled), stone: t(FEET.stone) },
    blocksCount: (count: number, kg: string) => t(FEET.blocksCount, { count, kg }),
    boltsCount: (count: number, longer: string) => t(FEET.boltsCount, { count, longer }),
    slabPicture: (of: FootReach, slab: string, depth: string) =>
      t(DEPTH[of].picture, { slab, depth }),
    other: t(FEET.other),
    /** "A raised block on the slab, 150 mm over the soil…": `above` already in the reader's format. */
    raised: (above: string) => t(FEET.raised, { above }),
    cap: t(FEET.cap),
    stubLong: t(FEET.stubLong),
    stubWide: t(FEET.stubWide),
  };
}
