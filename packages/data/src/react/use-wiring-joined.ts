'use client';
import { type FreeJoined, freeJoined, type WiringCables } from '@raylinea/domain';
import type { WiringOn } from '@raylinea/domain/studio-kernel';
import { useMemo } from 'react';
import type { PanelGround } from './use-panel-design';
import { useWiringAsk } from './use-wiring-ask';
import type { WiringWorks } from './use-wiring-works';
import type { WiringLegs } from './wiring-legs';

/** Panels beside their string add less cable than this. */
const FAR_M = 5;

export interface JoinedRead extends FreeJoined {
  /** How much more cable the strings have then; `null` where that is little, and while it is not known. */
  readonly moreM: number | null;
  /** That could not be worked out. */
  readonly failed: boolean;
}

const metresOf = ({ strings }: WiringCables): number =>
  strings.reduce((sum, { metres }) => sum + metres, 0);

/** The string that takes all the panels on none (`T-M05-006`, `E02`), looked for once: a big site takes a while. */
export function useWiringJoined(input: {
  /** `null` while the card about them is not open. */
  readonly works: WiringWorks | null;
  readonly on: WiringOn | null;
  readonly legs: WiringLegs | null;
  readonly ground: PanelGround | null;
  readonly tries: number;
}): JoinedRead | null {
  const { works, on, legs, ground, tries } = input;
  // The wiring as it stands, not its cables, which come later.
  const { document = null, wiring = null, read = null } = works ?? {};
  const joined = useMemo(
    () => document && wiring && read && on && freeJoined(document, wiring, read.free, on.rules),
    [document, wiring, read, on],
  );
  const ask = useMemo(
    () => (joined && on && legs ? { ...on, wiring: joined.wiring, legs } : null),
    [joined, on, legs],
  );
  const then = useWiringAsk('cables', ground, ask, tries);
  const failed = then.failed || works?.failed === true;
  // While either is worked out, its last cables stand: those of two wirings are not measured against each other.
  const known = !failed && !then.coming && works?.coming === false;
  const [far, near] = known ? [then.answer?.cables, works.cables] : [];
  return useMemo(() => {
    if (joined === null) return null;
    const moreM = far && near ? metresOf(far) - metresOf(near) : 0;
    return { ...joined, moreM: moreM < FAR_M ? null : moreM, failed };
  }, [joined, far, near, failed]);
}
