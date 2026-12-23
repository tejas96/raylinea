import {
  type KnownHold,
  PANEL_LIES,
  type PanelLie,
  type PanelSetup,
  type Roof,
  type RoofChoice,
  type RoofFacts,
  type RoofMaterial,
  roofKindOf,
  roofShapeNow,
  roofSloped,
  type StudioDocument,
} from '@raylinea/domain';
import {
  holdOn,
  type RoofAsk,
  roofMaterialLike,
  roofMountingOf,
} from '@raylinea/domain/studio-kernel';

/**
 * How each roof of a design is asked to be laid: as a person chose on the card now, else
 * as they last chose, else as the roof starts. A choice a later build wrote and this one does not know
 * reads as none.
 */

/** What a person chose for each roof on the open card, by the roof's id. */
export type RoofChoices = Readonly<Record<string, RoofChoice>>;

const knownLie = (lie: string | undefined): PanelLie =>
  PANEL_LIES.find((one) => one === lie) ?? PANEL_LIES[0];

/** A roof's choices as they stand: the card's over the design's. */
export const choiceOf = (setup: PanelSetup | undefined, choice: RoofChoice | undefined) => ({
  ...setup,
  ...choice,
});

/** One roof's ask; `null` where a person took its panels off. */
function roofAskOf(roof: Roof, chosen: ReturnType<typeof choiceOf>): RoofAsk | null {
  if (chosen.none === true) return null;
  const { way, shady, closer, over, levelWith, sidesOff } = chosen;
  return {
    on: roof.id,
    hold: chosen.hold ?? null,
    lie: knownLie(chosen.lie),
    ...(way === undefined ? {} : { way }),
    ...(shady === undefined ? {} : { shady }),
    ...(closer === undefined ? {} : { closer }),
    ...(over === undefined ? {} : { over }),
    ...(levelWith === undefined ? {} : { levelWith }),
    ...(sidesOff === undefined ? {} : { sidesOff }),
  };
}

/** Every roof of the design as it is laid now, a hole no roof; `lie`: every flat one this way. */
export function roofAsksOf(
  document: StudioDocument,
  choices: RoofChoices,
  lie?: PanelLie,
): readonly RoofAsk[] {
  const setups = new Map((document.panels?.setups ?? []).map((setup) => [setup.on, setup]));
  return document.roofs
    .filter((roof) => roofKindOf(roof) !== 'hole')
    .flatMap((roof) => {
      const ask = roofAskOf(roof, choiceOf(setups.get(roof.id), choices[roof.id]));
      return ask === null ? [] : [lie === undefined ? ask : { ...ask, lie }];
    });
}

/** A roof the card can lay: flat, or sloped, with how its panels are held on it. */
export interface RoofToLay {
  readonly roof: Roof;
  readonly sloped: boolean;
  /** What it holds its panels as: an `other` roof, the material a person said it is like. */
  readonly material: RoofMaterial;
  /** `null`: its material or its shape takes no panel. */
  readonly hold: KnownHold | null;
}

/** The roofs a card lays, as the design alone says: before any layout of them is worked out. */
export function roofsToLay(
  document: StudioDocument,
  asks: readonly RoofAsk[],
  facts: RoofFacts,
): readonly RoofToLay[] {
  const asked = new Map(asks.map((ask) => [ask.on, ask]));
  // A stair room's top takes panels once a person put a rail round it, or laid it before.
  const { setups = [], safety } = document.panels ?? {};
  const topped = new Set([...setups, ...(safety?.lines ?? [])].map(({ on }) => on));
  return document.roofs.flatMap((roof): RoofToLay[] => {
    const ask = asked.get(roof.id);
    if (ask === undefined || (roofKindOf(roof) === 'stair_room' && !topped.has(roof.id))) return [];
    const sloped = roofSloped(roof, facts);
    const dome = roofShapeNow(roof, facts) === 'dome';
    const material = roofMaterialLike(roof, document.steel?.floors);
    return [
      {
        roof,
        sloped,
        material,
        hold: dome ? null : holdOn(roofMountingOf(roof), sloped, material, ask.hold),
      },
    ];
  });
}
