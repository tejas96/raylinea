'use client';
import type { StudioScreen } from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button } from '@raylinea/ui';
import type { Ref } from 'react';
import { useSteelFootFocus } from '../hooks/use-steel-foot-focus';
import { StudioBomWindow } from './StudioBomWindow';
import { StudioCustomerCard } from './StudioCustomerCard';
import { footUndoOf } from './StudioFootUndo';
import { StudioPanelsNotice } from './StudioPanelsNotice';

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

/** What stands open at the foot of the Result step: the BOM, or what the customer sees, which the Structure step opens too. */
export function StudioResultFoot({
  studio,
  words,
  phone,
  footRef: given,
}: {
  studio: Pick<StudioScreen, 'result' | 'canUndo' | 'moves' | 'editing' | 'units'>;
  words: StudioCanvasWords;
  phone: boolean;
  footRef: Ref<HTMLElement> | null;
}) {
  const { result } = studio;
  const { list, bomActs: acts, customer, moves } = result;
  // The part that opens takes the keyboard's focus, and gives it back to its opener. The BOM covers the
  // house: it is not measured, so the camera makes no room for it.
  const footRef = useSteelFootFocus(customer.stands === null ? null : given);
  if (customer.stands === 'asks') return <CustomerAsks {...{ customer, words, footRef }} />;
  if (customer.stands === 'open') return <StudioCustomerCard {...{ result, words, footRef }} />;
  if (list === null) return null;
  const undo = footUndoOf(studio, words.undo, studio.editing.kind === 'editor');
  const tools = undo === null ? null : { undo, onRedo: studio.moves.redo };
  const { units } = studio;
  return <StudioBomWindow {...{ list, moves, acts, tools, words, units, phone, footRef }} />;
}
