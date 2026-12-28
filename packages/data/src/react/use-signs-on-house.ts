'use client';
import type { RoofScene } from '@raylinea/domain';
import { useMemo, useState } from 'react';
import { type SteelTables, thingOf } from './approval-pick';
import { faceOfThings, type HouseDrawn, middleOfPoints, pointsOfThings } from './approval-points';
import type { ApprovalScreen, SignPlace } from './approval-view';
import type { PanelRowShown } from './panel-row-shown';
import type { WiringDrawn } from './wiring-drawn';

export interface SignsHouse {
  readonly document: HouseDrawn['document'] | null;
  readonly scene: RoofScene;
  readonly rows: readonly PanelRowShown[];
  readonly objects: HouseDrawn['objects'];
  readonly drawn: WiringDrawn;
}

/** The thing a note is about, by its name and by what it is on the house. */
interface Marked {
  readonly named: NonNullable<ApprovalScreen['pin']>['named'];
  readonly things: readonly string[];
}

/** The house where the things of the signs are looked for; `null` outside the Result step. */
export function useSignsHouse(
  { document, scene, rows, objects, drawn }: SignsHouse,
  here: boolean,
): HouseDrawn | null {
  return useMemo(
    () => (document === null || !here ? null : { document, scene, rows, objects, wiring: drawn }),
    [document, scene, rows, objects, drawn, here],
  );
}

/** Where on the house the signs lead: the place that is looked at, and the pin on what must change. */
export function useSignsOnHouse(
  house: HouseDrawn | null,
  /** The window of the signs is open: a place looked at goes with it. */
  open: boolean,
  marked: Marked | null,
  tables: SteelTables,
): {
  readonly place: SignPlace | null;
  readonly pin: ApprovalScreen['pin'];
  /** `false`: none of these things stands on the house any more. */
  readonly goTo: (things: readonly string[]) => boolean;
} {
  const [place, setPlace] = useState<SignPlace | null>(null);
  if (!open && place !== null) setPlace(null);
  const { named, things } = marked ?? {};
  const pin = useMemo(() => {
    if (house === null || named === undefined || things === undefined) return null;
    const at = middleOfPoints(pointsOfThings(things, house));
    const [only, ...others] = things;
    // The name was sent in the sender's language: a thing that still stands has it in the reader's.
    const alone = typeof named === 'string' && only !== undefined && others.length === 0;
    return at && { named: (alone && thingOf(only, house, tables)) || named, at };
  }, [house, named, things, tables]);
  const goTo = (to: readonly string[]) => {
    const points = house === null ? [] : pointsOfThings(to, house);
    if (house === null || points.length === 0) return false;
    setPlace({ ask: {}, points, faceDeg: faceOfThings(to, house) });
    return true;
  };
  return { place, pin, goTo };
}
