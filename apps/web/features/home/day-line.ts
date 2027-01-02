import type { NextStepProps, WorkLine } from '@raylinea/ui';

/** A line of the day in both of its forms: a row, and the one thing to do next. */
export interface DayLine {
  readonly row: WorkLine;
  readonly step: NextStepProps;
}
