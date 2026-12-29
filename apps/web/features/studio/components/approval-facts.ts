import type { ApprovalShown, ResultScreen } from '@raylinea/data/react';
import type { SaidWith } from '../approval-said';

/** What every page of the signs' window is drawn from. */
export interface ApprovalFacts {
  readonly shown: ApprovalShown;
  readonly result: Pick<ResultScreen, 'moves' | 'drawings' | 'approval'>;
  readonly said: SaidWith;
}
export type KnownFacts = ApprovalFacts & {
  readonly known: NonNullable<ApprovalShown['known']>;
};
