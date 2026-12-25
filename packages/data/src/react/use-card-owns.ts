'use client';
import type {
  CardFrame,
  CodeWindRange,
  EdgeStripRule,
  RoofFacts,
  RoofLineKey,
  RoofScene,
  StudioDocument,
  StudioSteel,
} from '@raylinea/domain';
import { useMemo } from 'react';
import { type CardOwnShown, ownKey, ownShownOf, picksWithOwns } from './steel-card-owns';
import { roofHereOf } from './steel-roof-here';
import type { SteelCardOffered } from './use-steel-card';

/** What the card's view reads of the company frames: the picks as made, each tile, each line's pick. */
export interface CardOwnsShown {
  readonly picks: Readonly<Record<RoofLineKey, CardFrame>>;
  readonly owns: readonly CardOwnShown[];
  readonly ownPicked: Readonly<Record<string, string>>;
}

/**
 * The company frames on the card as its view says them (`steel-card-owns.ts`): each tile with the
 * limits the roof goes past under that frame's own steel, read the way the frames' sheet reads them
 * (`roofHereOf`), and the picks with each company frame's kind on its line.
 */
export function useCardOwns(input: {
  readonly document: StudioDocument | null;
  readonly offered: SteelCardOffered;
  readonly picks: Readonly<Record<RoofLineKey, CardFrame>>;
  readonly scene: RoofScene;
  readonly facts: RoofFacts;
  /** The market's edge strip; absent or `null`: its code names none. */
  readonly rule: EdgeStripRule | null | undefined;
  readonly codeWind: CodeWindRange | null;
}): CardOwnsShown {
  const { document, offered, picks, scene, facts, rule, codeWind } = input;
  const { owns, owned, offers } = offered;
  const shown = useMemo(() => {
    if (document === null || owns.length === 0) return [];
    const hereOf = (steel: StudioSteel) =>
      roofHereOf({ document: { ...document, steel }, scene, facts, rule: rule ?? null, codeWind });
    return owns.map((each) =>
      ownShownOf(each, hereOf, offers?.get(ownKey(each.line.key, each.own.id))),
    );
  }, [document, owns, offers, scene, facts, rule, codeWind]);
  const made = useMemo(() => picksWithOwns(picks, owned), [picks, owned]);
  const ownPicked = useMemo(
    () => Object.fromEntries(owned.map((each) => [each.line.key, each.own.id])),
    [owned],
  );
  return useMemo(() => ({ picks: made, owns: shown, ownPicked }), [made, shown, ownPicked]);
}
