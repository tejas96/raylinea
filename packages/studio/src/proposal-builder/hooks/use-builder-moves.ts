'use client';
import type { BuilderIntents, OpenMadeFile } from '@raylinea/data/react';
import { PROPOSAL_STEPS, type ProposalStep } from '@raylinea/domain';
import { saveFile, useGuardedMove } from '@raylinea/ui/web';
import { useRouter, useSearchParams } from 'next/navigation';
import { useStudioHost } from '../../host/studio-host';

/**
 * The builder's web moves — the platform adapter: the step rides the address (`?step=`), so the
 * browser's Back and forward walk the steps; Close leads to the lead (to the proposals where the app
 * has no leads), asking first while a value is not stored; a made PDF is saved.
 */
export function useBuilderMoves(proposalId: string): {
  step: ProposalStep | null;
  intents: BuilderIntents;
  openFile: OpenMadeFile;
  /** *See plans*, at the plan's limit. */
  toPlans: () => void;
} {
  const router = useRouter();
  const { paths, product } = useStudioHost();
  const guarded = useGuardedMove();
  const asked = useSearchParams().get('step');
  return {
    step: PROPOSAL_STEPS.find((step) => step === asked) ?? null,
    intents: {
      toStep: (step) => router.push(paths.proposalBuilder(proposalId, step), { scroll: false }),
      toLead: (leadId) => guarded(() => router.push(product?.lead(leadId) ?? paths.proposals)),
      toDesign: (designId) => guarded(() => router.push(paths.designResult(designId))),
      toProposal: (id) => router.push(paths.proposal(id)),
    },
    openFile: saveFile,
    // Offered only to who reads the company's bill, which nobody does without a product page for it.
    toPlans: () => {
      if (product !== null) router.push(product.billing);
    },
  };
}
