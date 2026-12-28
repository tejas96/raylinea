'use client';
import { STUDIO_STEPS } from '@raylinea/domain';
import { Button } from '@raylinea/ui';
import type { KnownFacts } from './approval-facts';
import { ApprovalHead, WrittenNote } from './StudioApprovalParts';

/** A design an engineer sent back: what they wrote, over the house with the thing marked, and the way to it. */
export function ApprovalReturned({ facts }: { facts: KnownFacts }) {
  const { shown, known, result, said } = facts;
  const { moves } = result.approval;
  const { approval } = said.words;
  const sign = known.signs[shown.kind];
  const point = sign.line?.point ?? null;
  // A step of a later release has no page here.
  const step = STUDIO_STEPS.find((each) => each === point?.step);
  return (
    <>
      <ApprovalHead facts={facts} title={approval.sentBack} />
      <WrittenNote of={sign.line} facts={facts} />
      <div className="hg-approval-acts">
        <Button
          variant={step === undefined ? 'primary' : 'secondary'}
          size="md"
          onClick={() => moves.toPage(shown.maySign ? 'list' : 'ask')}
        >
          {shown.maySign ? approval.checkAndSign : approval.answer}
        </Button>
        {point === null || step === undefined ? null : (
          <Button variant="primary" size="md" onClick={() => moves.toThing(point)}>
            {approval.open(step)}
          </Button>
        )}
      </div>
    </>
  );
}
