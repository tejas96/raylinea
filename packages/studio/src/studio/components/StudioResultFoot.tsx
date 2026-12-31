'use client';
import type { StudioScreen } from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button } from '@raylinea/ui';
import type { Ref } from 'react';
import { useSteelFootFocus } from '../hooks/use-steel-foot-focus';
import { StudioApproval } from './StudioApproval';
import { StudioBomWindow } from './StudioBomWindow';
import { StudioCustomerCard } from './StudioCustomerCard';
import { StudioDrawings } from './StudioDrawings';
import { StudioEnergyWindow } from './StudioEnergyWindow';
import { footUndoOf } from './StudioFootUndo';
import { StudioPanelsNotice } from './StudioPanelsNotice';
import { StudioProposalAsk } from './StudioProposalAsk';

/** Panels that no longer fit, said before the customer sees them in the air. It warns, and never locks. */
function CustomerAsks({
  customer,
  words,
  footRef,
}: {
  customer: StudioScreen['result']['customer'];
  words: StudioCanvasWords;
  footRef: Ref<HTMLElement> | null;
}) {
  const { customer: said, goTo } = words.result;
  return (
    <StudioPanelsNotice
      title={words.panel.cutTitle(customer.unfit)}
      lines={[said.unfit(customer.unfit)]}
      words={words}
      footRef={footRef}
      onClose={customer.close}
      wide
      act={
        <>
          <Button variant="ghost" size="md" onClick={customer.showAnyway}>
            {said.anyway}
          </Button>
          <Button variant="primary" size="md" onClick={customer.repair}>
            {goTo('panels')}
          </Button>
        </>
      }
    />
  );
}

/**
 * What stands open at the foot of the Result step: the BOM, the energy of a year, the drawings, the two signs, what a
 * proposal takes, or what the customer sees, which the Structure step opens too.
 */
export function StudioResultFoot({
  studio,
  words,
  phone,
  footRef: given,
}: {
  studio: Pick<
    StudioScreen,
    'result' | 'canUndo' | 'canRedo' | 'moves' | 'editing' | 'units' | 'numberEntry'
  >;
  words: StudioCanvasWords;
  phone: boolean;
  footRef: Ref<HTMLElement> | null;
}) {
  const { result } = studio;
  const { list, energy, bomActs: acts, customer, drawings, approval, proposal } = result;
  // The part that opens takes the keyboard's focus, and gives it back to its opener. The BOM and the
  // energy cover the house: they are not measured, so the camera makes no room for them.
  const { asks } = proposal;
  const beside = [customer.stands, asks, drawings.shown, approval.shown];
  const measured = beside.some((part) => part !== null);
  const footRef = useSteelFootFocus(measured ? given : null);
  if (customer.stands === 'asks') return <CustomerAsks {...{ customer, words, footRef }} />;
  if (customer.stands === 'open') return <StudioCustomerCard {...{ result, words, footRef }} />;
  if (asks !== null) return <StudioProposalAsk {...{ proposal, asks, words, footRef }} />;
  const { shown } = approval;
  const { units } = studio;
  if (shown !== null) {
    return <StudioApproval {...{ result, shown, words, units, phone, footRef }} />;
  }
  if (drawings.shown !== null) {
    return <StudioDrawings {...{ result, shown: drawings.shown, words, units, footRef }} />;
  }
  const tools = footUndoOf(studio, words, studio.editing.kind === 'editor');
  if (energy !== null) {
    const entry = { entry: studio.numberEntry, choose: studio.moves.chooseNumberEntry };
    return <StudioEnergyWindow {...{ energy, result, tools, words, phone, entry, footRef }} />;
  }
  if (list === null) return null;
  return <StudioBomWindow {...{ list, result, acts, tools, words, units, phone, footRef }} />;
}
