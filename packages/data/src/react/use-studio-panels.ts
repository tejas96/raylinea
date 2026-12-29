'use client';
import type { DesignDetail } from '@raylinea/contracts';
import {
  type Coordinate,
  type EnergyHand,
  type FormatPack,
  type History,
  heightsInDoubtOf,
  type PanelFault,
  type PanelKind,
  type PanelRow,
  type RoofFacts,
  type RoofScene,
  type StudioDocument,
  type StudioView,
  showsSteel,
} from '@raylinea/domain';
import { useMemo } from 'react';
import { withMarks } from './panel-marks';
import { panelRingsOf } from './panel-rings';
import type { PanelsDrawn } from './panels-drawn';
import type { ChangeAt, PanelsScreen } from './panels-screen-view';
import { panelsDrawnOf, rowsHeldStanding, rowsStanding } from './panels-shown';
import { type DesignYearRead, useDesignYear, type YearWired } from './use-design-year';
import { usePanelCheck } from './use-panel-check';
import { type PanelGround, usePanelDesign } from './use-panel-design';
import { type PanelSuns, usePanelSuns, useSharedCurrents } from './use-panel-suns';
import { usePanelsStep } from './use-panels-step';
import type { StepsInHand } from './use-step-in-hand';
import { useSunYield } from './use-sun-yield';

const NO_ROWS: readonly PanelRow[] = [];
const NO_KINDS: readonly PanelKind[] = [];
const NO_FAULTS: readonly PanelFault[] = [];
const panelRowsOf = (document: StudioDocument | null) => document?.panels?.rows ?? NO_ROWS;
const panelKindsOf = (document: StudioDocument | null) => document?.panels?.kinds ?? NO_KINDS;

/**
 * The Panels step as the studio holds it: the sun of the place, the design as the panel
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
  readonly site: Parameters<typeof usePanelDesign>[0]['site'] & {
    /** The roofs the map reads off their buildings, by id; `null` until it has read them. */
    readonly roofsOff: readonly string[] | null;
  };
  readonly pin: Coordinate | null;
  readonly steps: StepsInHand;
  readonly view: StudioView;
  readonly leadsBack: boolean;
  readonly changeAt: (at: ChangeAt) => void;
  readonly comeBack: () => void;
  readonly rodDone: () => void;
  /** What the customer sees is open: it says what the panels give in a year. */
  readonly customer: boolean;
  /** What a person said of the losses of a year. */
  readonly energy: EnergyHand | undefined;
  /** What the wiring says of them. */
  readonly wired: YearWired;
}): {
  readonly screen: PanelsScreen;
  readonly drawn: PanelsDrawn;
  /** What the panels' layout stands on, from the Panels step on; `null` while it is read. */
  readonly ground: PanelGround | null;
  /** The sun of the rows as they stand, and the year of a kilowatt in this design. */
  readonly suns: PanelSuns;
  readonly sun: DesignYearRead;
} {
  const { document, shown, scene, formats, steps, opened } = input;
  const here = steps.step === 'panels';
  const roofStands = (document?.roofs.length ?? 0) > 0;
  const sun = useSunYield(input.designId, roofStands, opened?.site ?? null);
  // The Structure step reads the same ground: rail-less turns the panels with this step's own layout. So
  // does the Wiring step: its inverters and cables stand on it.
  const grounded = here || showsSteel(steps.step);
  const ground = usePanelDesign({
    ...{ here: grounded, document, facts: input.facts, formats, pin: input.pin, site: input.site },
    sun,
  });
  // One ask for every step that reads it. The Structure step reads it only in what the customer sees.
  const lit = steps.step !== 'structure' || input.customer;
  const strings = useSharedCurrents(document, steps.step === 'wiring');
  const suns = usePanelSuns(
    ...([lit ? ground : null, panelRowsOf(document), panelKindsOf(document), strings] as const),
  );
  const year = useDesignYear({
    ...{ sun, document, suns, facts: formats.energy, hand: input.energy, wired: input.wired },
  });
  const latitude = input.pin?.latitude ?? 0;
  const faults = usePanelCheck({ document, facts: input.facts, panel: formats.panels, latitude });
  const { withPanels } = steps;
  const onScreen = withPanels ? shown : null;
  const stands = useMemo(() => rowsStanding(onScreen, scene), [onScreen, scene]);
  const early = withPanels ? null : shown;
  const rings = useMemo(() => panelRingsOf(early, scene), [early, scene]);
  const { roofsOff } = input.site;
  const heightsInDoubt = useMemo(
    () => (document === null || roofsOff === null ? null : heightsInDoubtOf(document, roofsOff)),
    [document, roofsOff],
  );
  const { screen, offer } = usePanelsStep({
    ...{ stands, shown: onScreen, flat: input.view === 'top', pin: input.pin },
    ...{ document, latest: input.latest, change: input.change, setFull: input.setFull },
    ...{ here, editable: input.editable && !input.lidarOn, asking: input.asking },
    ...{ ground, scene, sun: year, suns, formats, facts: formats.panels, roofFacts: input.facts },
    subject: opened?.subject ?? null,
    loadKw: opened?.site.sanctionedLoadKw ?? null,
    ...{ southern: latitude < 0, faults, leadsBack: input.leadsBack },
    heightsInDoubt,
    ...{ changeAt: input.changeAt, comeBack: input.comeBack, rodDone: input.rodDone },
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
    sun: sunny,
  } = offered;
  const inHand = hand?.row.id ?? null;
  const standing = useMemo(
    () => rowsHeldStanding(stands, rowsHeld, { design: document, shown: onScreen }, scene),
    [stands, rowsHeld, document, onScreen, scene],
  );
  // A customer is shown no fault: the panels that no longer fit look as the others do.
  const marked = input.customer ? NO_FAULTS : faults;
  // biome-ignore lint/correctness/useExhaustiveDependencies: each part of the offer by itself: the row in hand changes with every move
  const steady = useMemo(
    () => panelsDrawnOf(onScreen, scene, standing, offered, inHand, marked),
    [
      ...[onScreen, scene, standing, card, kind, roofs, ways, goes, cut, place, adds, safety],
      ...[beside, area, sunny, stays, inHand, marked],
    ],
  );
  const drawn = useMemo((): PanelsDrawn => {
    if (hand === null) return { ...steady, rings, hand };
    const [row = hand.row] = withMarks([hand.row], { cut: marked });
    return { ...steady, rings, hand: { ...hand, row } };
  }, [steady, rings, hand, marked]);
  return { screen, drawn, ground, suns, sun: year };
}
