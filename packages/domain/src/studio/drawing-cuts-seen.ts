import { MM_PER_M } from '../format/measurement';
import type { DrawingInk } from './drawing-marks';
import { inkOfPiece, type ShopSeen, sectionOf } from './drawing-shop';
import type { SteelCutPlan } from './steel-cuts';
import { STEEL_BAR_KINDS, type SteelBarKind } from './steel-parts';

/** The cut plans as the cutting list shows them, and how its rows stand on sheets. */

/** One piece in a bar. */
export interface CutPiece {
  readonly mm: number;
  /** Its mark with no letter for the holes: they are drilled later. Two parts of one length have two. */
  readonly number: string;
  readonly ink: DrawingInk;
}

/** Bars that are cut in one way, or pieces of one length that no bar is long enough for. */
export interface CutRow {
  readonly pieces: readonly CutPiece[];
  readonly n: number;
  readonly barMm: number;
  readonly over: boolean;
}

/** The bars of one section, of one length. */
export interface CutSection {
  readonly name: string;
  readonly bars: number;
  readonly barM: number;
  readonly sawMm: number;
  readonly restMm: number;
  readonly parts: readonly SteelBarKind[];
  readonly rows: readonly CutRow[];
}

function sectionSeen(shop: ShopSeen, plan: SteelCutPlan): CutSection {
  const { size, stock, bars, patterns, over } = plan;
  const own = shop.marks.filter((mark) => mark.size === size);
  const parts = new Set<SteelBarKind>();
  const pieceOf = (mm: number): CutPiece => {
    const alike = own.filter(({ cutMm }) => cutMm === mm);
    for (const { kinds } of alike) for (const kind of kinds) parts.add(kind);
    const number = [...new Set(alike.map((mark) => mark.number))].join('/');
    const [first] = alike;
    return { mm, number, ink: first === undefined ? 'ink' : inkOfPiece(first) };
  };
  const rows = [
    ...[...new Set(over)].map(
      (mm): CutRow => ({
        ...{ pieces: [pieceOf(mm)], n: over.filter((each) => each === mm).length },
        ...{ barMm: mm, over: true },
      }),
    ),
    ...patterns.map(
      ({ cuts, n }): CutRow => ({
        ...{ pieces: cuts.map(pieceOf), n },
        ...{ barMm: stock.barM * MM_PER_M, over: false },
      }),
    ),
  ];
  const inOrder = STEEL_BAR_KINDS.filter((kind) => parts.has(kind));
  return { name: sectionOf(shop, size), bars, ...stock, parts: inOrder, rows };
}

export const sectionsSeen = (shop: ShopSeen): readonly CutSection[] =>
  shop.cuts.map((plan) => sectionSeen(shop, plan)).filter(({ rows }) => rows.length > 0);

/** The rows of a section on one sheet; `next`: the section began on the sheet before. */
export interface CutPart {
  readonly section: CutSection;
  readonly rows: readonly CutRow[];
  readonly next: boolean;
  /** How far down its name stands. */
  readonly y: number;
}

export interface CutHeights {
  readonly head: number;
  readonly row: number;
  /** Between two sections. */
  readonly apart: number;
  readonly room: number;
}

/** The sections on as many sheets as their rows need, each with its name over its rows. */
export function cutPages(
  sections: readonly CutSection[],
  { head, row, apart, room }: CutHeights,
): readonly (readonly CutPart[])[] {
  const pages: CutPart[][] = [];
  let y = room;
  for (const section of sections) {
    let from = 0;
    while (from < section.rows.length) {
      // A name never stands alone at the foot of a sheet.
      if (pages.length === 0 || y + head + row > room) {
        pages.push([]);
        y = 0;
      }
      const rows = section.rows.slice(from, from + Math.floor((room - y - head) / row));
      pages.at(-1)?.push({ section, rows, next: from > 0, y });
      from += rows.length;
      y += head + rows.length * row + apart;
    }
  }
  return pages;
}
