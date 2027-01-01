/**
 * One small language for every rule in the product: who gets a lead, when an automation runs, which step a
 * project needs, what a saved list shows. A condition is data, so a company writes it and a row keeps it.
 */

/** What a fact can be. `money` is an amount in the company's currency as the wire writes it, `power` is kW. */
export const FACT_KINDS = [
  'text',
  'number',
  'money',
  'power',
  'date',
  'yesNo',
  'oneOf',
  'manyOf',
] as const;
export type FactKind = (typeof FACT_KINDS)[number];

/** A day is `YYYY-MM-DD` and an instant an ISO text. `null` is a fact that is known and has no value. */
export type FactValue = string | number | boolean | readonly string[] | null;

export type ConditionValue = string | number | boolean | readonly (string | number)[];

/** One test: `{ fact: 'task.dueOn', op: 'olderThanDays', value: 3 }`. */
export interface ConditionLine {
  readonly fact: string;
  readonly op: string;
  readonly value?: ConditionValue;
}

/** Lines and groups under `all` or `any`. An empty group asks nothing, so it holds. */
export type Condition =
  | ConditionLine
  | { readonly all: readonly Condition[] }
  | { readonly any: readonly Condition[] };

/** How deep groups may stand in groups, and how many lines one condition may have. */
export const CONDITION_DEPTH_MAX = 3;
export const CONDITION_LINES_MAX = 50;

/** The lines of a condition, in order, with the place of each: `any.1`. */
export function conditionLines(
  condition: Condition,
  path: readonly (string | number)[] = [],
): readonly { readonly line: ConditionLine; readonly path: string }[] {
  if ('fact' in condition) return [{ line: condition, path: path.join('.') }];
  const [name, parts] = 'all' in condition ? ['all', condition.all] : ['any', condition.any];
  return parts.flatMap((part, index) => conditionLines(part, [...path, name, index]));
}
