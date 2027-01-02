import type { FactKind } from '../conditions/condition';
import { COMPANY_FACTS } from './company-facts';
import { LEAD_FACTS } from './lead-facts';
import type { FactLine } from './line';
import { MEMBER_FACTS, PERSON_FACTS } from './people-facts';
import { TASK_FACTS } from './task-facts';

/**
 * Every fact a condition, a condition's form, a price rule or a template can name. An area adds its file
 * here and its `FactSource` in the api, and nothing else changes. A name is permanent: rows store it.
 */
export const FACT_CATALOGUE = {
  ...COMPANY_FACTS,
  ...PERSON_FACTS,
  ...MEMBER_FACTS,
  ...TASK_FACTS,
  ...LEAD_FACTS,
} as const satisfies Readonly<Record<string, FactLine>>;

export type FactName = keyof typeof FACT_CATALOGUE;

const LINES: Readonly<Record<FactName, FactLine>> = FACT_CATALOGUE;

export const FACT_NAMES = Object.keys(FACT_CATALOGUE) as readonly FactName[];

/** A stored condition can name a fact of a newer release, or of a module that is gone. */
export function isFactName(name: string): name is FactName {
  return Object.hasOwn(FACT_CATALOGUE, name);
}

export function factLineOf(name: FactName): FactLine {
  return LINES[name];
}

/** The part before the point: the source that gives the fact. */
export function factAreaOf(name: string): string {
  return name.slice(0, name.indexOf('.'));
}

/** What `evaluateCondition` asks about a fact of the catalogue. */
export function factKindOf(name: string): FactKind | null {
  return isFactName(name) ? LINES[name].kind : null;
}
