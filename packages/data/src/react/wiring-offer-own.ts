'use client';
import {
  type StringId,
  type StudioDocument,
  steelHandsTakenBackOn,
  steelLostOf,
} from '@raylinea/domain';
import { useMemo } from 'react';
import type { SteelWorkGiven } from './steel-held-ask';
import { batteriesGo } from './wiring-ask-views';
import type { OwnGoes } from './wiring-offer-shown';
import { batteriesTaken } from './wiring-share-ask';

/** What a person made themself that goes with the yes to an offer. */
export interface OwnGoing {
  readonly goes: OwnGoes | null;
  /** The same as the guard of every change reads it: it asks no more of what the card named. */
  readonly given: SteelWorkGiven;
}

const NONE: OwnGoing = {
  goes: null,
  given: { kind: 'given', rows: new Set(), strings: new Set() },
};

/** The legs on rows that go whole. Those of a row that only gets shorter may stay: that is asked after the yes. */
function legsGoing(document: StudioDocument, fewer: StudioDocument) {
  const lost = steelLostOf(document, fewer);
  if (lost?.why !== 'changed') return lost;
  const after = new Set((fewer.panels?.rows ?? []).map(({ id }) => id));
  const shorter = new Set(lost.rows.filter((row) => after.has(row)));
  return steelLostOf(
    steelHandsTakenBackOn(document, (row) => shorter.has(row)),
    fewer,
  );
}

function ownGoingOf(document: StudioDocument, fewer: StudioDocument): OwnGoing {
  const wiring = document.wiring ?? null;
  const strings = new Map<StringId, number>();
  wiring?.strings.forEach(({ id, setBy }, i) => {
    if (setBy === 'person') strings.set(id, i + 1);
  });
  const legs = legsGoing(document, fewer);
  const batteries = batteriesGo(batteriesTaken(wiring, { to: 'offer' }, false));
  const none = strings.size === 0 && legs === null && batteries.count === 0;
  return {
    goes: none
      ? null
      : { strings: [...strings.values()], legLines: legs?.legLines ?? null, batteries },
    given: { kind: 'given', rows: new Set(legs?.rows), strings: new Set(strings.keys()) },
  };
}

/** `fewer`: the design an offer for fewer panels leaves; `null`: every panel stays, and a yes takes no steel. */
export const useOwnGoing = (document: StudioDocument | null, fewer: StudioDocument | null) =>
  useMemo(
    () => (document === null || fewer === null ? NONE : ownGoingOf(document, fewer)),
    [document, fewer],
  );
