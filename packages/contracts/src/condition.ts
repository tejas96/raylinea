import {
  CONDITION_DEPTH_MAX,
  CONDITION_LINES_MAX,
  type Condition,
  conditionLines,
} from '@raylinea/domain';
import { z } from 'zod';

const NAME_MAX = 80;
const TEXT_MAX = 200;
const LIST_MAX = 100;

const oneValueSchema = z.union([z.string().max(TEXT_MAX), z.number()]);

/**
 * One test on a fact. The names stay text: a stored condition can come from a newer release, and the
 * service asks `conditionProblems` before it saves one.
 */
const conditionLineSchema = z
  .object({
    fact: z.string().min(1).max(NAME_MAX),
    op: z.string().min(1).max(NAME_MAX),
    value: z.union([oneValueSchema, z.boolean(), z.array(oneValueSchema).max(LIST_MAX)]).optional(),
  })
  .strict();

/** A line, or a group whose parts stand `depth` levels deep. */
function conditionUpTo(depth: number): z.ZodType<Condition> {
  if (depth === 0) return conditionLineSchema;
  const parts = z.array(conditionUpTo(depth - 1)).max(CONDITION_LINES_MAX);
  return z.union([
    conditionLineSchema,
    z.object({ all: parts }).strict(),
    z.object({ any: parts }).strict(),
  ]);
}

/** A condition as it travels and as a row keeps it: an automation, a lead rule, a step that is needed. */
export const conditionSchema = conditionUpTo(CONDITION_DEPTH_MAX).refine(
  (condition) => conditionLines(condition).length <= CONDITION_LINES_MAX,
  { message: 'too many lines' },
);
