import type { ApprovalShown, ResultScreen } from '@raylinea/data/react';
import type { SaidWith } from '../approval-said';
import type { RoofHousesSeen } from '../hooks/use-roof-houses';

/** What every page of the signs' window is drawn from. */
export interface ApprovalFacts {
  readonly shown: ApprovalShown;
  readonly result: Pick<
    ResultScreen,
    'moves' | 'drawings' | 'approval' | 'roofPapers' | 'afterBuild'
  >;
  readonly said: SaidWith;
  /** The buildings that a roof certificate is made for. */
  readonly roofs: RoofHousesSeen;
}
export type KnownFacts = ApprovalFacts & {
  readonly known: NonNullable<ApprovalShown['known']>;
};
