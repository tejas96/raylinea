import {
  type Bom,
  type BomHand,
  type BomLine,
  type CableSizeAsked,
  LEG_SHAPES,
  type ShownBom,
  type ShownLine,
  type StudioDocument,
  steelSectionName,
} from '@raylinea/domain';
import { type BomAsk, cableSizesOf } from '@raylinea/domain/studio-kernel';
import type { BomSizesOffered } from './bom-screen-view';
import type { legOffersOf } from './steel-leg-sheets-of';

/** What the BOM's window reads of its lines: the sizes of a card, and which lines are not what they were. */

export type SectionOffers = ReturnType<typeof legOffersOf>;

const linesIn = ({ groups }: ShownBom): readonly ShownLine[] =>
  groups.flatMap(({ lines }) => lines);
export const lineIn = (bom: ShownBom, key: string): ShownLine | null =>
  linesIn(bom).find((line) => line.key === key) ?? null;

/** How many sizes of a cable stand beside each other: the one of the drawings, and those next to it. */
const CABLE_OFFERS = 3;

function offersRound(all: readonly CableSizeAsked[], drawn: CableSizeAsked) {
  const at = all.findIndex(({ mm2, metal }) => mm2 === drawn.mm2 && metal === drawn.metal);
  const from = Math.max(0, Math.min(at - 1, all.length - CABLE_OFFERS));
  return all.slice(from, from + CABLE_OFFERS);
}

/** The sizes a line may be bought in; `null` where the BOM offers none. */
export function sizesOf(
  { line, change, spec, order, holds }: ShownLine,
  wired: BomAsk['wired'],
  sections: SectionOffers,
): BomSizesOffered | null {
  if (line === null) return null;
  const { size } = change ?? {};
  if (line.spec?.kind === 'bar' && spec?.kind === 'bar') {
    const bars = order * (holds ?? 1);
    const { section } = line.spec;
    const shape = LEG_SHAPES.find((each) => each === section.shape) ?? null;
    return {
      of: 'bar',
      shape,
      offers: shape === null ? [] : sections.offers[shape],
      now: steelSectionName(spec.section),
      steel: section.mat === 'steel',
      kgEach: change?.kgEach ?? (bars > 0 ? spec.kg / bars : spec.section.kgM * spec.barM),
    };
  }
  const cable = cableSizesOf(line, wired);
  if (cable === null) return null;
  const { all, drawn } = cable;
  const now = size !== undefined && 'mm2' in size ? size : drawn;
  return { of: 'cable', offers: offersRound(all, drawn), now, drawn };
}

/** The lines that are not what they were in another list. */
export const changedFrom = (before: ShownBom, now: ShownBom): number => {
  const was = new Map(linesIn(before).map(({ key, order }) => [key, order]));
  return linesIn(now).filter(({ key, order }) => was.get(key) !== order).length;
};

/** Whose change of the BOM is another in the two designs. */
export function linesApart(
  shownIn: (hand: BomHand) => ShownBom,
  was: StudioDocument,
  now: StudioDocument,
): readonly ShownLine[] {
  if (was.bom === now.bom) return [];
  const said = ({ change, own }: ShownLine) => JSON.stringify(change ?? own);
  const [before, after] = [was, now].map(
    ({ bom }) => new Map(linesIn(shownIn(bom ?? {})).map((line) => [line.key, line])),
  );
  if (before === undefined || after === undefined) return [];
  return [...new Set([...before.keys(), ...after.keys()])].flatMap((key) => {
    const [a, b] = [before.get(key), after.get(key)];
    const line = b ?? a;
    return line !== undefined && (a === undefined || b === undefined || said(a) !== said(b))
      ? [line]
      : [];
  });
}

/** The panel of the design with the most of it: a spare is one of those. */
export const mostPanelsOf = (bom: Bom | null): BomLine | undefined =>
  bom?.groups
    .find(({ group }) => group === 'panels')
    ?.lines.reduce((most, line) => (line.qty > most.qty ? line : most));
