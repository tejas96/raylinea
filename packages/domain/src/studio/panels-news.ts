import type { StudioDocument } from './document';
import type { PanelFacts, PanelKind } from './panels';
import { panelsOf } from './panels-edit';
import { endsOnBox } from './wiring';
import type { WiringRules } from './wiring-lengths';
import { wiringRecut } from './wiring-rejoin';

/**
 * A panel of the design beside what the catalog says of it now: a design never changes
 * by itself when the catalog does, so the difference is told, and one yes takes the newer numbers over.
 */

/** A panel as the catalog has it now. */
export type PanelNow = Pick<PanelKind, 'marks' | 'spec'>;

const FACTS = [
  'watt',
  'lengthMm',
  'widthMm',
  'technology',
  'weightKg',
  'vocV',
  'vmpV',
  'iscA',
  'impA',
  'tempCoeffVocPct',
  'tempCoeffPmaxPct',
  'bifacialityPct',
  'warrantyYears',
  'clampFromMm',
  'clampToMm',
  'clampShortSide',
  'holeSpacingMm',
  'maxSystemV',
  'maxFuseA',
  'firstYearFallPct',
  'yearlyFallPct',
] as const satisfies readonly (keyof PanelFacts)[];

/** The two that change what the design makes in a year: a copy without them counts with a usual value. */
const COUNTED: ReadonlySet<string> = new Set<keyof PanelFacts>([
  'firstYearFallPct',
  'yearlyFallPct',
]);

/** The design's copy with the catalog's numbers, what a person filled in here kept. */
function kindNow(kind: PanelKind, now: PanelNow): PanelKind {
  const filled = new Set<string>(kind.filledIn);
  const kept = Object.fromEntries(
    FACTS.filter((fact) => filled.has(fact)).map((fact) => [fact, kind.spec[fact]]),
  );
  return { ...kind, marks: now.marks, spec: { ...now.spec, ...kept } };
}

/**
 * The catalog has other numbers for this panel than the design's copy. A fact missing from the copy (not
 * there at all, not `null`) is no news: it was added after the design was saved, and nothing the person sees
 * changes by it. One that the year is counted with is.
 */
export function kindIsOld(kind: PanelKind, now: PanelNow): boolean {
  const next = kindNow(kind, now);
  const marks = (some: readonly string[]) => [...some].sort().join();
  return (
    marks(next.marks) !== marks(kind.marks) ||
    FACTS.some(
      (fact) =>
        (kind.spec[fact] !== undefined || COUNTED.has(fact)) &&
        (next.spec[fact] ?? null) !== (kind.spec[fact] ?? null),
    )
  );
}

/**
 * The design with the catalog's numbers for some of its panels, by their id in the design. Their volts may
 * be others, so the strings of these panels are cut again where they no longer fit.
 */
export function kindsRenewed(
  document: StudioDocument,
  now: ReadonlyMap<string, PanelNow>,
  rules: WiringRules,
): StudioDocument {
  const panels = panelsOf(document);
  const kinds = panels.kinds.map((kind) => {
    const next = now.get(kind.id);
    return next === undefined ? kind : kindNow(kind, next);
  });
  const renewed = { ...document, panels: { ...panels, kinds } };
  const rows = new Set(panels.rows.filter(({ kind }) => now.has(kind)).map(({ id }) => id));
  const touched = (document.wiring?.strings ?? []).flatMap(({ to, runs }) =>
    endsOnBox(to) && runs.some(({ row }) => rows.has(row)) ? [to] : [],
  );
  return wiringRecut(renewed, touched, rules);
}
