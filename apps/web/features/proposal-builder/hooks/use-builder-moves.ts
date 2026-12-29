'use client';
import type { BuilderIntents, OpenMadeFile } from '@raylinea/data/react';
import { PROPOSAL_STEPS, type ProposalStep, SETTINGS_SEGMENT } from '@raylinea/domain';
import { useRouter, useSearchParams } from 'next/navigation';
import { useGuardedMove } from '../../../lib/leave-guard';
import { saveFile } from '../../../lib/save-file';
import { settingsRowPath } from '../../settings';
import { designResultPath, leadPath, proposalBuilderPath, proposalPath } from '../../shell';

/**
 * The builder's web moves — the platform adapter: the step rides the address (`?step=`), so the
 * browser's Back and forward walk the steps; Close leads to the lead, asking first while a value
 * is not stored; a made PDF is saved.
 */
export function useBuilderMoves(proposalId: string): {
  step: ProposalStep | null;
  intents: BuilderIntents;
  openFile: OpenMadeFile;
  /** *See plans*, at the plan's limit. */
  toPlans: () => void;
} {
  const router = useRouter();
  const guarded = useGuardedMove();
  const asked = useSearchParams().get('step');
  return {
    step: PROPOSAL_STEPS.find((step) => step === asked) ?? null,
    intents: {
      toStep: (step) => router.push(proposalBuilderPath(proposalId, step), { scroll: false }),
      toLead: (leadId) => guarded(() => router.push(leadPath(leadId))),
      toDesign: (designId) => guarded(() => router.push(designResultPath(designId))),
      toProposal: (id) => router.push(proposalPath(id)),
    },
    openFile: saveFile,
    toPlans: () => router.push(settingsRowPath(SETTINGS_SEGMENT.billing)),
  };
}
