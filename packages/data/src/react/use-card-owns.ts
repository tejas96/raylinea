'use client';
import {
  type CardFrame,
  type CodeWindRange,
  landNamesOf,
  type RoofFacts,
  type RoofLineKey,
  type RoofScene,
  type SteelMarketFacts,
  type StudioDocument,
  type StudioSteel,
} from '@raylinea/domain';
import { useMemo } from 'react';
import { type CardOwnShown, ownKey, ownShownOf, picksWithOwns } from './steel-card-owns';
import { roofHereOf } from './steel-roof-here';
import type { SteelCardOffered } from './use-steel-card';
import type { StepSteels } from './use-steel-made';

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
  /** The market's edge strip and its land classes: a limit is judged by them. */
  readonly steelFacts: Pick<SteelMarketFacts, 'edgeStrip' | 'land'>;
  readonly codeWind: CodeWindRange | null;
  /** Each steel as made, by key: its gaps between legs are the built ones. */
  readonly answers: StepSteels['answers'];
}): CardOwnsShown {
  const { document, offered, picks, scene, facts, steelFacts, codeWind, answers } = input;
  const { owns, owned, offers } = offered;
  const shown = useMemo(() => {
    if (document === null || owns.length === 0) return [];
    const read = { scene, facts, rule: steelFacts.edgeStrip ?? null, codeWind };
    const land = landNamesOf(steelFacts);
    return owns.map((each) => {
      const key = ownKey(each.line.key, each.own.id);
      const answer = answers.get(key);
      const made = answer === undefined || answer === 'failed' ? null : answer.made;
      const hereOf = (steel: StudioSteel) =>
        roofHereOf({ ...read, document: { ...document, steel }, made });
      return ownShownOf(each, hereOf, offers?.get(key), land);
    });
  }, [document, owns, offers, answers, scene, facts, steelFacts, codeWind]);
  const made = useMemo(() => picksWithOwns(picks, owned), [picks, owned]);
  const ownPicked = useMemo(
    () => Object.fromEntries(owned.map((each) => [each.line.key, each.own.id])),
    [owned],
  );
  return useMemo(() => ({ picks: made, owns: shown, ownPicked }), [made, shown, ownPicked]);
}
