'use client';
import type { StudioScreen } from '@raylinea/data/react';
import type { RoofStepState } from '@raylinea/domain';
import { createContext, type ReactNode, useContext, useMemo } from 'react';

type Sizing = Extract<RoofStepState, { kind: 'sizing' }>;

/** What changes on every move that a part deep in a still one shows: the sun, a length in hand. */
interface Moving {
  readonly sunBar: StudioScreen['sunBar'] | null;
  readonly sizing: Sizing | null;
}

const MovingNow = createContext<Moving>({ sunBar: null, sizing: null });

/**
 * Hands the time strip and a length in hand straight to the parts that show them (the sun's
 * bearing, the length box), so the head they sit in — kept from rendering by its props — is not
 * drawn again for each frame of a play or each step of a slider.
 */
export function StudioMoving({
  studio,
  children,
}: {
  studio: Pick<StudioScreen, 'sunBar' | 'roofStep'>;
  children: ReactNode;
}) {
  const { sunBar, roofStep } = studio;
  const sizing = roofStep.kind === 'sizing' ? roofStep : null;
  const moving = useMemo(() => ({ sunBar, sizing }), [sunBar, sizing]);
  return <MovingNow.Provider value={moving}>{children}</MovingNow.Provider>;
}

export const useMoving = (): Moving => useContext(MovingNow);
