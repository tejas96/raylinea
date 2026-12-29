'use client';
import {
  type History,
  holdsOutright,
  isBoxId,
  isCableName,
  isStringId,
  STEPS_IN_HAND,
  type StepInHand,
  type StudioDocument,
  type StudioStep,
  type StudioView,
} from '@raylinea/domain';
import { useMemo, useState } from 'react';
import { caseNameOf } from './approval-points';
import { boxInWayOf } from './box-in-way';
import type { ChangeAt, PanelsScreen } from './panels-screen-view';
import { objectsHolderOf } from './size-card';
import { openSteelWaiting } from './steel-waiting';
import { roofStepLeft } from './studio-undo-back';
import { measureClears } from './studio-views';
import { SIGNS_DESIGNS } from './use-approval';
import { useCustomerLook } from './use-customer-look';
import { useObjectsFeet } from './use-objects-feet';
import { usePointing } from './use-pointing';
import { useResultWindow } from './use-result-window';
import { useRowsHeld } from './use-rows-held';
import { useSession } from './use-session';
import { type StepsInHand, stepTaken, useStepIn3d } from './use-step-in-hand';
import { useStudioMeasure } from './use-studio-measure';
import { useStudioObjects } from './use-studio-objects';
import { useStudioPanels } from './use-studio-panels';
import { useStudioResult } from './use-studio-result';
import { useStudioSteel } from './use-studio-steel';
import { useStudioWiring } from './use-studio-wiring';
import type { WiringFootShown } from './wiring-screen-view';

type Objects = Parameters<typeof useStudioObjects>[0];
type Panels = Parameters<typeof useStudioPanels>[0];
type Steel = Parameters<typeof useStudioSteel>[0];
type Wiring = Parameters<typeof useStudioWiring>[0];
type Measure = Parameters<typeof useStudioMeasure>[0];
type Result = Parameters<typeof useStudioResult>[0];

/**
 * What holds a number in the Panels step: a distance of the row in hand or its tilt and gaps, the
 * walkway's width, the one of the safety things that is picked, or the limit of the sun.
 */
function panelsHolderOf({
  row,
  safety,
  item,
  sun,
}: Pick<PanelsScreen, 'row' | 'safety' | 'item' | 'sun'>): string | null {
  if (row !== null && row.typing !== null) return `row:${row.id}:${row.typing.side}`;
  if (row !== null && row.numbers !== null) return `numbers:${row.id}`;
  if (safety !== null) return 'safety:way';
  if (item !== null) return `safety:${item.item.id}`;
  return sun === null ? null : 'sun';
}

/** What holds a number in the Wiring step: its number card, or the slider of how many inverters. */
function wiringHolderOf(foot: WiringFootShown | null): string | null {
  if (foot?.kind === 'boxes') return foot.boxes.slider === null ? null : 'wiring:boxes';
  return foot?.kind === 'number' ? `wiring:${JSON.stringify(foot.number.number)}` : null;
}

/** A thing of the wiring by its name, with what can be done with it: a case, an inverter, a string or a cable. */
function openWired(
  name: string,
  { drawn, screen: { moves } }: Pick<ReturnType<typeof useStudioWiring>, 'drawn' | 'screen'>,
) {
  const stands = drawn.things.find(({ key }) => caseNameOf(key) === name);
  if (stands !== undefined) moves.openMove(stands.thing);
  else if (isBoxId(name)) moves.openBox(name);
  else if (isStringId(name)) moves.openString(name);
  else if (isCableName(name)) moves.openCable(name);
}

/** The step that can change what stands in the way of a panel. */
const stepThatChanges = (at: ChangeAt): StepInHand => {
  if ('stood' in at) return 'wiring';
  return 'roof' in at ? 'roof' : 'objects';
};

/**
 * The steps after the roof — the objects, the panels, the steel, the wiring, then the result — with Measure, which
 * every step has, and the way from one step into another: what is open in the step left closes first.
 */
export function useLaterSteps(
  input: Objects &
    Omit<Panels, 'leadsBack' | 'changeAt' | 'comeBack' | 'rodDone' | 'customer'> &
    Omit<Steel, 'toStep' | 'toRow' | 'toRod' | 'ground' | 'customer' | 'signing'> &
    Omit<
      Wiring,
      'ground' | 'suns' | 'legs' | 'rows' | 'leads' | 'leadsBack' | 'comeBack' | 'signing'
    > &
    Pick<Measure, 'view' | 'lidarOn' | 'scan'> &
    Pick<Result, 'queue' | 'readAgain' | 'saving' | 'site'> & {
      readonly steps: StepsInHand;
      /** The design with its changes: only the BOM's window reads it, which says what an Undo took back. */
      readonly history: History<StudioDocument> | null;
      readonly see: (view: StudioView) => void;
      /** Another step has a view of its own: LiDAR closed there gives back none from before it opened. */
      readonly lidar: { readonly viewPicked: () => void };
      /** The roofs a person has still to check. */
      readonly roofsWaiting: number;
      /** A roof's sheet, or the number of it that is to change. */
      readonly openRoof: (at: Extract<ChangeAt, { readonly roof: string }>) => void;
      /** The Roof step's parts, closed as it is left; told as any step is left, so what Undo said goes. */
      readonly roofStep: () => Omit<Parameters<typeof roofStepLeft>[0], 'lidarAct'>;
    },
) {
  const { steps, roofStep, lidarAct, site, roofsWaiting } = input;
  useStepIn3d(steps.step, input.view, input.see);
  const objects = useStudioObjects(input);
  const look = useCustomerLook(steps.step);
  const window = useResultWindow(steps.step);
  // Who may sign is told there how many things are to check, before the window stands open.
  const signer = holdsOutright(useSession().user?.tenant?.roles ?? [], SIGNS_DESIGNS);
  const signing = signer && steps.step === 'result';
  const customer = look.stands === 'open' || look.house.on;
  // The step that opened another one, to change what is in its way there: *Back to* leads to it.
  const [sentBy, setSentBy] = useState<StepInHand | null>(null);
  const panels = useStudioPanels({
    ...input,
    customer,
    leadsBack: sentBy === 'panels' && steps.step !== 'panels',
    changeAt: (at) => {
      const from = steps.step;
      if (!toStep(stepThatChanges(at))) return;
      setSentBy(from);
      if ('thing' in at) objects.screen.moves.pick(at.thing);
      if ('stood' in at) wiring.screen.moves.openMove(at.stood);
      if ('roof' in at) input.openRoof(at);
    },
    comeBack: () => toStep(sentBy ?? 'panels'),
    rodDone: () => {
      const rod = input.document?.panels?.safety.rods.at(-1);
      if (toStep('structure') && rod !== undefined) steel.screen.hand.moves.openRod(rod.id);
    },
  });
  const steel = useStudioSteel({
    ...input,
    ...{ ground: panels.ground, customer },
    signing: {
      lists: signing,
      marks: signing && window.at?.tab === 'approval' && window.at.kind === 'steel',
    },
    toStep: (next) => toStep(next),
    toRow: (row) => {
      const from = steps.step;
      if (!toStep('panels')) return;
      setSentBy(from);
      panels.screen.rowMoves.pickRow(row);
    },
    toRod: () => {
      if (toStep('panels', 'structure'))
        panels.screen.safetyMoves.drawSafety({ what: 'rod', back: 'structure' });
    },
  });
  const wiring = useStudioWiring({
    ...input,
    ...{ ground: panels.ground, suns: panels.suns, legs: steel.legs, rows: panels.drawn.rows },
    leads: { toRoof: () => void toStep('roof'), toPanels: () => void toStep('panels') },
    leadsBack: sentBy !== null && steps.step === 'wiring',
    comeBack: () => void toStep(sentBy ?? 'wiring'),
    signing,
  });
  // Panels a roof made of something else no longer holds: said in the Roof step and over the result.
  const held = useRowsHeld({
    ...{ here: steps.step === 'roof', document: input.document, facts: input.facts },
    // *Look at the frames* leads to the card itself, where another frame is picked.
    look: () => {
      if (toStep('structure') && input.editable) steel.screen.moves.openCard();
    },
  });
  const result = useStudioResult({
    ...input,
    ...{ window, engineer: steel.screen.engineer, signs: wiring.signs },
    ...{ rows: panels.drawn.rows, objects: objects.drawn.shown, drawn: wiring.drawn },
    toThing: ({ step, things: [thing] }) => {
      const next = STEPS_IN_HAND.find((each) => each === step);
      if (next === undefined || !toStep(next) || thing === undefined) return;
      if (next === 'panels') panels.screen.rowMoves.pickRow(thing);
      else if (next === 'roof') input.openRoof({ roof: thing });
      else if (next === 'objects') objects.screen.moves.pick(thing);
      else openWired(thing, wiring);
    },
    ...{ step: steps.step, suns: panels.suns, sun: panels.sun, ground: panels.ground },
    ...{ structure: steel.read, wiring: wiring.read, customer: look },
    ...{ unfit: panels.screen.cutCount, heldWrong: held.rows, steelToCheck: steel.screen.toCheck },
    toStep: (next) => toStep(next),
    // What waits there stands open: a note once closed is not said again at the foot.
    toSteelWaiting: () => {
      if (toStep('structure')) openSteelWaiting(steel.screen);
    },
  });
  const measure = useStudioMeasure({
    ...{ view: input.view, grids: site.grids, lineUp: site.lineUp, scene: input.scene },
    ...{ lidarOn: input.lidarOn, scan: input.scan, shown: input.shown, step: steps.step },
    closeOthers: () => {
      panels.screen.moves.clear();
      measureClears({ ...roofStep(), here: steps.step, objects: objects.screen.moves });
    },
  });
  const pointing = usePointing({
    ...{ document: input.shown, scene: input.scene, step: steps.step, view: input.view },
    ...{ things: objects.drawn.shown, panels: panels.drawn, steel: steel.drawn.made },
    scan: { on: input.lidarOn, grids: site.grids, lineUp: site.lineUp },
  });
  const take = stepTaken(
    steps,
    {
      roof: () => roofStepLeft({ ...roofStep(), lidarAct }),
      objects: () => {
        objects.screen.moves.leave();
        return true;
      },
      panels: () => {
        panels.screen.moves.leave();
        return true;
      },
      structure: () => {
        steel.screen.moves.leave();
        return true;
      },
      wiring: () => {
        wiring.screen.moves.leave();
        return true;
      },
      result: () => {
        result.moves.leave();
        return true;
      },
    },
    (to) => {
      input.lidar.viewPicked();
      input.see(to);
    },
    // What Undo said in the step left is of that step's moment: no other step says it again.
    () => roofStep().act({ kind: 'step_left' }),
  );
  /** `false` where the step in hand stays; `sentBy`: the step a change made there still belongs to. */
  const toStep = (next: StepInHand, sentBy?: StepInHand): boolean => {
    const taken = take(next, sentBy);
    if (taken) setSentBy(null);
    return taken;
  };
  /** The Objects step's state while it is in hand. */
  const objectsInHand = steps.step === 'objects' ? objects.screen.state : null;
  // A thing put in the Objects step that a leg now stands on: said there, and on Structure's dot.
  const feet = useObjectsFeet({
    ...{ here: steps.step === 'objects', structure: steps.step === 'structure' },
    ...{ document: input.document, facts: input.facts, formats: input.formats },
    latitude: input.pin?.latitude ?? 0,
    look: () => void toStep('structure'),
  });
  const inWay = useMemo(() => boxInWayOf(input.document, steps.step), [input.document, steps.step]);
  const { cutCount } = panels.screen;
  const steelCheck = steel.screen.toCheck + feet.count;
  const wiringCheck = wiring.screen.toCheck;
  const rail = useMemo(() => {
    const waiting: Partial<Record<StudioStep, number>> = {
      roof: roofsWaiting,
      panels: cutCount,
      structure: steelCheck,
      wiring: wiringCheck,
    };
    return steps.rail.map((place) => {
      const waits = waiting[place.step] ?? 0;
      // In its own step what waits is said at the foot; the steel's dot also stands in the head there.
      const saidThere = place.step === steps.step && place.step !== 'structure';
      return { ...place, toCheck: saidThere ? 0 : waits, done: place.done && waits === 0 };
    });
  }, [steps.rail, steps.step, cutCount, roofsWaiting, steelCheck, wiringCheck]);
  return {
    ...{ objects, panels, steel, wiring, result, measure, pointing, toStep, rail },
    /** The legs a thing put in the Objects step now stands under, panels their roof does not hold, and what stands over an inverter. */
    said: { objectsFeet: feet.view, rowsHeld: held.view, boxInWay: inWay },
    /** The step's own part stands at the foot: the Panels, the Structure, the Wiring or the Result step's. */
    footOpen:
      panels.screen.footOpen || steel.screen.footOpen || wiring.screen.footOpen || result.footOpen,
    // What the customer sees stands over the step it was opened from: it closes first.
    stepBack: () =>
      result.moves.back() ||
      objects.screen.moves.back() ||
      panels.screen.moves.back() ||
      steel.screen.moves.back() ||
      wiring.screen.moves.back(),
    /**
     * With nothing left open in a step opened from another, the way back is *Back to* that step. In
     * the Structure step at rest the way back leaves the step, to the panels it stands under; in the
     * Wiring step, to the steel; in the Result step, to the wiring.
     */
    tripBack: () =>
      (sentBy !== null && steps.step !== sentBy && toStep(sentBy)) ||
      (steps.step === 'structure' && toStep('panels')) ||
      (steps.step === 'wiring' && toStep('structure')) ||
      (steps.step === 'result' && toStep('wiring')),
    ...{
      objectsInHand,
      numberHolder:
        objectsHolderOf(objectsInHand) ??
        panelsHolderOf(panels.screen) ??
        wiringHolderOf(wiring.screen.foot),
    },
  };
}
