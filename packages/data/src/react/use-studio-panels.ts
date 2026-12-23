'use client';
import type { DesignDetail } from '@raylinea/contracts';
import {
  type Coordinate,
  type FormatPack,
  type History,
  type RoofFacts,
  type RoofScene,
  type StudioDocument,
  type StudioView,
  showsSteel,
} from '@raylinea/domain';
import { useMemo } from 'react';
import type { PanelsDrawn } from './panels-drawn';
import type { ChangeAt, PanelsScreen } from './panels-screen-view';
import { panelsDrawnOf, rowsHeldStanding, rowsStanding, withCuts } from './panels-shown';
import { usePanelCheck } from './use-panel-check';
import { type PanelGround, usePanelDesign } from './use-panel-design';
import { usePanelsStep } from './use-panels-step';
import type { StepsInHand } from './use-step-in-hand';
import { useSunYield } from './use-sun-yield';

/**
 * The Panels step as the studio holds it (`T-M05-004`): the sun of the place, the design as the panel
 * maths reads it, the step's view and acts, and the rows drawn on the roofs as they are shown.
 */
export function useStudioPanels(input: {
  readonly designId: string;
  readonly formats: FormatPack;
  readonly opened: DesignDetail | null;
  readonly document: StudioDocument | null;
  readonly latest: { readonly current: History<StudioDocument> | null };
  readonly change: (next: History<StudioDocument>) => boolean;
  /** A change past a limit of the design: the studio says it is full. */
  readonly setFull: (full: boolean) => void;
  /** The design as the screen shows it: its roofs, and its rows with them, at the places on screen. */
  readonly shown: StudioDocument | null;
  readonly editable: boolean;
  /** A change is held for a question: what it shows may still be taken back. */
  readonly asking: boolean;
  /** LiDAR only looks: its roofs stand at their true places, and no act of this step works inside it. */
  readonly lidarOn: boolean;
  readonly scene: RoofScene;
  readonly facts: RoofFacts;
  readonly site: Parameters<typeof usePanelDesign>[0]['site'];
  readonly pin: Coordinate | null;
  readonly steps: StepsInHand;
  readonly view: StudioView;
  readonly leadsBack: boolean;
  readonly changeAt: (at: ChangeAt) => void;
  readonly comeBack: () => void;
}): {
  readonly screen: PanelsScreen;
  readonly drawn: PanelsDrawn;
  /** What the panels' layout stands on, from the Panels step on; `null` while it is read. */
  readonly ground: PanelGround | null;
} {
  const { document, shown, scene, formats, steps, opened } = input;
  const here = steps.step === 'panels';
  const roofStands = (document?.roofs.length ?? 0) > 0;
  const sun = useSunYield(input.designId, roofStands);
  // The Structure step reads the same ground: rail-less turns the panels with this step's own layout. So
  // does the Wiring step: its inverters and cables stand on it.
  const grounded = here || showsSteel(steps.step);
  const ground = usePanelDesign({
    ...{ here: grounded, document, facts: input.facts, formats, pin: input.pin, site: input.site },
    sun,
  });
  const latitude = input.pin?.latitude ?? 0;
  const faults = usePanelCheck({ document, facts: input.facts, panel: formats.panels, latitude });
  const { withPanels } = steps;
  const onScreen = withPanels ? shown : null;
  const stands = useMemo(() => rowsStanding(onScreen, scene), [onScreen, scene]);
  const { screen, offer } = usePanelsStep({
    ...{ stands, shown: onScreen, flat: input.view === 'top', pin: input.pin },
    ...{ document, latest: input.latest, change: input.change, setFull: input.setFull },
    ...{ here, editable: input.editable && !input.lidarOn, asking: input.asking },
    ...{ ground, scene, sun, formats, facts: formats.panels, roofFacts: input.facts },
    subject: opened?.subject ?? null,
    loadKw: opened?.site.sanctionedLoadKw ?? null,
    ...{ southern: latitude < 0, faults, leadsBack: input.leadsBack },
    ...{ changeAt: input.changeAt, comeBack: input.comeBack },
  });
  const { hand, rowsHeld, ...offered } = offer;
  const {
    card,
    kind,
    roofs,
    stays,
    ways,
    goes,
    cut,
    place,
    adds,
    safety,
    beside,
    area,
    sun: lit,
  } = offered;
  const inHand = hand?.row.id ?? null;
  const standing = useMemo(
    () => rowsHeldStanding(stands, rowsHeld, { design: document, shown: onScreen }, scene),
    [stands, rowsHeld, document, onScreen, scene],
  );
  // biome-ignore lint/correctness/useExhaustiveDependencies: each part of the offer by itself: the row in hand changes with every move
  const steady = useMemo(
    () => panelsDrawnOf(onScreen, scene, standing, offered, inHand, faults),
    [
      ...[onScreen, scene, standing, card, kind, roofs, ways, goes, cut, place, adds, safety],
      ...[beside, area, lit, stays, inHand, faults],
    ],
  );
  const drawn = useMemo((): PanelsDrawn => {
    if (hand === null) return { ...steady, hand };
    const [row = hand.row] = withCuts([hand.row], faults);
    return { ...steady, hand: { ...hand, row } };
  }, [steady, hand, faults]);
  return { screen, drawn, ground };
}
