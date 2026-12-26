'use client';
import type { StudioScreen } from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import type { Ref } from 'react';
import { useSteelFootFocus } from '../hooks/use-steel-foot-focus';
import { StudioBomWindow } from './StudioBomWindow';
import { StudioCustomerCard } from './StudioCustomerCard';
import { footUndoOf } from './StudioFootUndo';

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
  const footRef = useSteelFootFocus(customer.open ? given : null);
  if (customer.open) return <StudioCustomerCard {...{ result, words, footRef }} />;
  if (list === null) return null;
  const undo = footUndoOf(studio, words.undo, studio.editing.kind === 'editor');
  const tools = undo === null ? null : { undo, onRedo: studio.moves.redo };
  const { units } = studio;
  return <StudioBomWindow {...{ list, moves, acts, tools, words, units, phone, footRef }} />;
}
