import { DRAWING_CODES, type DrawingCode } from '../studio/vocabulary';

/**
 * The papers of a design that a power company names in a rule or a form of its own. A company with none here, or with
 * none for so large a plant, gets the usual set, and the window says so.
 */
export interface UtilityPapers {
  /** The company, as the utility directory spells it. */
  readonly operator: string;
  /** The drawings by their numbers. A pack of a later release may name one that this release does not know. */
  readonly drawings: readonly string[];
  /** Whether it asks for a list of what is put up. */
  readonly bom: boolean;
  /** The largest plant that its paper is for, in kW; `null`: it names none. */
  readonly mostKw: number | null;
  /** Where it says so, and the year of that paper: some have no day on them. */
  readonly source: { readonly name: string; readonly year: number };
}

export interface PapersAsked extends Omit<UtilityPapers, 'drawings'> {
  readonly drawings: readonly DrawingCode[];
}

/** What a power company asks for a plant of so many kW; `null` where the market holds no paper of it for that. */
export function papersAskedBy(
  papers: readonly UtilityPapers[],
  operator: string | null,
  kw: number,
): PapersAsked | null {
  const asked = papers.find(
    (each) => each.operator === operator && (each.mostKw === null || kw <= each.mostKw),
  );
  if (asked === undefined) return null;
  return { ...asked, drawings: DRAWING_CODES.filter((code) => asked.drawings.includes(code)) };
}

/** One whose drawings this release makes, each of them. */
interface Known extends UtilityPapers {
  readonly drawings: readonly DrawingCode[];
}

/** One regulation holds for every power company of the state. */
const GUJARAT = {
  drawings: ['E-02', 'E-03', 'E-05'],
  ...{ bom: false, mostKw: null },
  source: {
    name: 'GERC Grid Interactive Distributed Renewable Energy Sources Regulations',
    year: 2026,
  },
} as const satisfies Omit<Known, 'operator'>;

/**
 * India, each as the company's own paper names them: the single line diagram, the equipment layout, the earthing, the
 * wiring and the list of parts. BSES Yamuna asks for the array layout only where there is a subsidy; here it is
 * always in.
 */
export const IN_UTILITY_PAPERS: readonly Known[] = [
  {
    operator: 'MSEDCL',
    ...{ drawings: ['E-02', 'E-04', 'E-05'], bom: true, mostKw: 20 },
    source: { name: 'Pre-commissioning Testing procedure', year: 2022 },
  },
  {
    operator: 'BSES Rajdhani',
    ...{ drawings: ['E-02'], bom: true, mostKw: null },
    source: { name: 'Check List for Stage-3', year: 2024 },
  },
  {
    operator: 'BSES Yamuna',
    ...{ drawings: ['G-03', 'E-02'], bom: false, mostKw: null },
    source: { name: 'Check List for Registration Form', year: 2021 },
  },
  {
    operator: 'Tata Power DDL',
    ...{ drawings: ['E-02'], bom: true, mostKw: null },
    source: { name: 'Checklist for Net Meter Application', year: 2015 },
  },
  { operator: 'UGVCL', ...GUJARAT },
  { operator: 'MGVCL', ...GUJARAT },
  { operator: 'DGVCL', ...GUJARAT },
  { operator: 'PGVCL', ...GUJARAT },
  { operator: 'Torrent Power', ...GUJARAT },
];
