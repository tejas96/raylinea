import type { UiLanguage } from '../format/languages';
import type { BomLabel, DesignLine, ShownBom, ShownLine } from './shown-bom';

/** The papers of a design: who each is for, and what the crew must know that no drawing shows. */

/** Who the BOM is printed for from its own window. */
export const BOM_READERS = ['office', 'supplier', 'crew'] as const;
export type BomReader = (typeof BOM_READERS)[number];
/** `outside`: a customer or a power company, who read what is put up and not what is bought. */
export const PAPER_READERS = [...BOM_READERS, 'outside'] as const;
export type PaperReader = (typeof PAPER_READERS)[number];

/** A paper goes to people of other companies, so it is in one language whatever its maker reads. */
export const PAPER_LANGUAGE: UiLanguage = 'en';

export const PAPER_SIZES = ['a4', 'a3'] as const;
export type PaperSize = (typeof PAPER_SIZES)[number];

/** The longest text on a paper: a typed name with the design's own and a typed specification after it. */
export const PAPER_TEXT_MAX = 1000;
/** The most sentences beside the list: more than a BOM full of changes gives. */
export const PAPER_NOTES_MAX = 1000;

/** A service is no thing that a crew carries, or that stands on a roof. */
const isThing = ({ group }: ShownLine): boolean => group !== 'services';
const FOR_ALL_LINES: ReadonlySet<PaperReader> = new Set(['office', 'supplier']);

/** Whether a line stands on a reader's paper: only what is bought does. */
export const onPaperOf = (reader: PaperReader, line: ShownLine): boolean =>
  line.counts && (FOR_ALL_LINES.has(reader) || isThing(line));

/**
 * A line as it stands at the site: what the design needs, its kilos with it, and nothing that is bought more. Of a
 * person's own item nobody knows more than its order.
 */
export function installedOf(line: ShownLine): {
  readonly line: ShownLine;
  readonly count: number;
  readonly unit: string;
} {
  if (line.qty === null) return { line, count: line.order, unit: line.unit };
  const { qty: count, ownUnit: unit, spec } = line;
  const bought = line.base + line.by;
  if (spec?.kind !== 'bar' || bought === 0) return { line, count, unit };
  return { line: { ...line, spec: { ...spec, kg: (spec.kg * count) / bought } }, count, unit };
}

/** The lines of the list that stand on no paper: the office is told of them, so none is lost in silence. */
export function offPaperOf({ groups }: ShownBom): {
  /** A person took its tick off. */
  readonly leftOut: readonly ShownLine[];
  /** The design has it no more, and nobody said yet what happens to it. */
  readonly gone: readonly ShownLine[];
} {
  const off = groups.flatMap(({ lines }) => lines).filter(({ counts }) => !counts);
  return {
    leftOut: off.filter(({ from }) => from !== 'gone'),
    gone: off.filter(({ from }) => from === 'gone'),
  };
}

/** How what is bought is not what the drawings show. */
export const NOT_AS_DRAWN = [
  'fewer',
  'size',
  'metal',
  'model',
] as const satisfies readonly BomLabel['kind'][];
type Differs = Extract<BomLabel, { kind: (typeof NOT_AS_DRAWN)[number] }>;
const DIFFERS: ReadonlySet<BomLabel['kind']> = new Set(NOT_AS_DRAWN);
const differs = (label: BomLabel): label is Differs => DIFFERS.has(label.kind);

interface NotDrawn {
  readonly line: ShownLine;
  readonly count: number;
  readonly unit: string;
}

export interface CrewFacts {
  /** Bought, and on no drawing: an added item whole, and what is bought more of a drawn one. */
  readonly notDrawn: readonly NotDrawn[];
  /** Where what is bought is not what the drawings show. */
  readonly differs: readonly { readonly line: ShownLine; readonly label: Differs }[];
  /** Drawn, and not bought. */
  readonly leftOut: readonly DesignLine[];
  /** How many of `notDrawn` have no place in the drawings at all. */
  readonly added: number;
}

/** What a crew with the drawings in hand would not find, or would do wrong. */
export function crewFactsOf({ groups }: ShownBom): CrewFacts {
  const lines = groups.flatMap((group) => group.lines).filter(isThing);
  const bought = lines.filter(({ counts }) => counts);
  return {
    notDrawn: bought.flatMap((line): readonly NotDrawn[] => {
      if (line.from === 'own') return [{ line, count: line.order, unit: line.unit }];
      return line.by > 0 ? [{ line, count: line.by, unit: line.ownUnit }] : [];
    }),
    differs: bought.flatMap((line) =>
      line.labels.filter(differs).map((label) => ({ line, label })),
    ),
    leftOut: lines.filter((line): line is DesignLine => line.from === 'design' && !line.counts),
    added: bought.filter(({ from }) => from === 'own').length,
  };
}
