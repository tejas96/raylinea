import {
  byEngineerStanding,
  type FormatPack,
  type StudioDocument,
  tableByEngineer,
} from '@raylinea/domain';
import type { SteelAnswer } from '@raylinea/domain/studio-kernel';
import {
  type BomAsk,
  type PartsSaid,
  type SteelAnswered,
  steelFixingName,
} from '@raylinea/domain/studio-kernel';
import type { SteelOwnSaid } from './steel-own-said';
import type { StepRead } from './step-read';
import { steelChosen } from './use-steel-made';

/** What the lines of the steel's parts read of the market and the place. */
export function partsSaidOf(
  { foot, weld, fixingSizes }: FormatPack['steel'],
  /** How far the sea is, km; `null`: not known. */
  seaKm: number | null,
): PartsSaid {
  const nearSea = seaKm !== null && seaKm <= fixingSizes.seaWasherKm;
  return { concrete: foot.block.concrete, weld, nearSea };
}

/** The tables whose frame an engineer draws, by their place in the maker's answer, from 0. */
export const tablesByEngineer = (
  { made }: Pick<SteelAnswer, 'made'>,
  marked: ReadonlySet<string>,
): readonly number[] =>
  made.rows.flatMap((table, at) => (tableByEngineer(table, marked) ? [at] : []));

/** The steel as the BOM counts it. */
export type SteelCounted = Pick<BomAsk, 'steel' | 'walks' | 'screw'>;

/** The design's own steel as the Result step reads it; its lists need an answer for every row. */
export function steelReadOf(
  document: StudioDocument | null,
  { answer, coming, failed, walks }: SteelOwnSaid,
  formats: FormatPack,
  seaKm: number | null,
  retry: () => void,
): StepRead<SteelCounted> {
  if (document === null || !steelChosen(document)) return { kind: 'none' };
  if (failed) return { kind: 'failed', retry };
  if (answer === null || answer.scope !== 'all') return { kind: 'making' };
  const own: SteelAnswered = answer;
  const marked = byEngineerStanding(document.steel?.byEngineer, document.panels);
  const value: SteelCounted = {
    steel: {
      ...{ answer: own, said: partsSaidOf(formats.steel, seaKm) },
      byEngineer: tablesByEngineer(own, marked).length,
    },
    walks: walks.map(({ count }) => count),
    screw: steelFixingName('screw', formats.steel.fixings.screw),
  };
  return { kind: 'made', value, coming };
}
