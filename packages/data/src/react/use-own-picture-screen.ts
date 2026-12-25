'use client';
import type { DesignPictureWire } from '@raylinea/contracts';
import {
  type GroundBox,
  type History,
  historyAfter,
  METRES_PER_PLAN_UNIT,
  type OwnPictureSay,
  ownPictureRemoved,
  ownPictureSayWaits,
  ownPictureTurned,
  type PictureStamp,
  type PlanSnap,
  planHidden,
  planLocked,
  planMoved,
  planPaged,
  planRemoved,
  planSeenThrough,
  planSnapAt,
  planTapAt,
  planTurned,
  planUnitPicked,
  roofFromPlanOutline,
  SNAP_M,
  type StudioDocument,
} from '@raylinea/domain';
import { type MutableRefObject, useEffect, useMemo, useState } from 'react';
import { aKey } from '../client/creation-key';
import { useHeldSlides } from './own-picture-held';
import {
  type OwnPictureMoves,
  type OwnPictureView,
  type PlanInHand,
  pictureTurned,
  unlessSame,
} from './own-picture-screen-view';
import { landedBoxOf, ownSayOf, planDragged, planShownOf, unitCardOf } from './own-picture-view';
import { type StudioPicture, tracedOnOf } from './studio-document-state';
import { useDesignPicture, usePlanLines } from './use-design-picture';
import { useOwnPictureFlow } from './use-own-picture';

export type { OwnPictureMoves, OwnPictureView } from './own-picture-screen-view';

/**
 * Your picture and the plan, as the studio draws them and acts on them: the reading
 * pill, the North card, the plan with its card and handles, the unit card, and every act — each one
 * change of the document, so one Undo takes it back.
 */

export function useOwnPictureScreen(input: {
  readonly designId: string;
  readonly document: StudioDocument | null;
  readonly picture: StudioPicture;
  readonly latest: MutableRefObject<History<StudioDocument> | null>;
  readonly change: (next: History<StudioDocument>) => void;
  readonly editable: boolean;
  /** The picture a roof made from a plan's outline keeps, when it is the first (`drawnStampOf`). */
  readonly stamp: PictureStamp | null;
}): {
  readonly view: OwnPictureView;
  readonly moves: OwnPictureMoves;
  /** The picture the ground shows: the one given, turned as a held Turn slider has it. */
  readonly picture: StudioPicture;
} {
  const [northOpen, setNorthOpen] = useState(false);
  const [unitOpen, setUnitOpen] = useState(false);
  const [planPicked, setPlanPicked] = useState(false);
  // An act's line holds until the design changes again.
  const [said, setSaid] = useState<{ say: OwnPictureSay; on: StudioDocument } | null>(null);
  const [planSnap, setPlanSnap] = useState<PlanSnap | null>(null);
  const [landing, setLanding] = useState<'plan' | 'picture' | null>(null);
  // A plan dragged or slid, and your picture's turn slid: drawn as held, kept on release.
  const flow = useOwnPictureFlow({
    designId: input.designId,
    latest: input.latest,
    change: input.change,
    editable: input.editable,
    laid: (what) => {
      setLanding(what === 'plan' || what === 'plan-unitless' ? 'plan' : 'picture');
      setNorthOpen(what === 'photo' || what === 'placeless');
      setPlanPicked(what === 'plan' || what === 'plan-unitless');
      setUnitOpen(what === 'plan-unitless');
    },
  });

  const laidPlan = input.document?.plan ?? null;
  const planRead = useDesignPicture(input.designId, laidPlan?.pictureId ?? null);
  const planPicture: DesignPictureWire | null = planRead.kind === 'ready' ? planRead.value : null;
  const linesRead = usePlanLines(planPicture, laidPlan?.page ?? 1);

  const commit = (next: (present: StudioDocument) => StudioDocument | null) => {
    const at = input.latest.current;
    if (!input.editable || at === null) return;
    const changed = next(at.present);
    if (changed !== null && changed !== at.present) input.change(historyAfter(at, changed));
  };
  const slides = useHeldSlides(commit);
  const { inHand, heldTurn, setInHand } = slides;

  // The plan as drawn, the same object while it, its read and what is held stay.
  const shownPlan = useMemo(
    () => (laidPlan === null || inHand === null ? laidPlan : { ...laidPlan, ...inHand }),
    [laidPlan, inHand],
  );
  const planOn = planPicked && input.editable;
  const plan = useMemo(
    () => planShownOf(shownPlan, planPicture, linesRead, planOn),
    [shownPlan, planPicture, linesRead, planOn],
  );
  const unitCard = unitOpen ? unitCardOf(plan) : null;
  const own = input.document?.ownPicture ?? null;
  const landedBox = landedBoxOf(landing, plan, input.picture);
  // One object per landing, made as soon as its ground is known: the camera frames it once, and a
  // drag of the plan or a later act never makes a new one.
  const [landed, setLanded] = useState<{ readonly box: GroundBox } | null>(null);
  useEffect(() => {
    if (landing === null || landedBox === null) return;
    setLanded({ box: landedBox });
    setLanding(null);
  }, [landing, landedBox]);

  /** The bar says what an act did, on the design the act left. */
  const sayAfter = (say: OwnPictureSay) => {
    const now = input.latest.current?.present;
    if (now !== undefined) setSaid({ say, on: now });
  };

  const roofFromOutline = (line: number): boolean => {
    const outline = plan?.lines.lines[line];
    const at = input.latest.current;
    if (outline === undefined || !outline.closed || at === null || !input.editable) return false;
    const made = roofFromPlanOutline(at.present, outline.points, {
      id: aKey(),
      tracedOn: tracedOnOf(input.picture),
      stamp: input.stamp,
    });
    if (made.kind !== 'made') return false;
    slides.drop();
    setPlanPicked(false);
    input.change(historyAfter(at, made.document));
    // A plan at our guess asks for one length; one at its true scale says its lengths are its own.
    const guessed = made.document.plan?.scaleFrom === 'guess';
    setSaid({ say: guessed ? 'plan_to_size' : 'made_from_plan', on: made.document });
    return true;
  };

  // One view while what it shows stays: a slider elsewhere leaves your picture's parts as they were.
  const { document, picture, editable } = input;
  const turnDeg = northOpen && own != null && editable ? (heldTurn ?? own.turnDeg) : null;
  const shownPicture = useMemo(() => pictureTurned(picture, heldTurn), [picture, heldTurn]);
  const northShown = northOpen && own != null;
  const view = useMemo(() => {
    const say = ownSayOf(
      said !== null && said.on === document ? said.say : null,
      document,
      picture,
      plan,
    );
    return {
      job: flow.job,
      north: turnDeg === null ? null : { turnDeg },
      plan,
      unitCard,
      landed,
      planSnap,
      cardOpen: unitCard !== null || plan?.picked === true || northShown,
      say,
      sayWaits: say !== null && ownPictureSayWaits(say),
    };
  }, [flow.job, turnDeg, plan, unitCard, landed, planSnap, northShown, said, document, picture]);
  const planHeld = (
    held: PlanInHand,
    done: boolean,
    keep: (at: StudioDocument) => StudioDocument,
  ) => {
    if (laidPlan === null || laidPlan.locked) return;
    if (done) slides.release(keep);
    else slides.holdPlan(held);
  };
  return {
    view,
    picture: shownPicture,
    moves: {
      pickFile: flow.pick,
      stopReading: flow.stop,
      dismissRefusal: flow.dismiss,
      turnPicture: (deg, done) => {
        if (done) {
          slides.release((at) =>
            unlessSame(at, ownPictureTurned(at, deg), (d) => d.ownPicture?.turnDeg),
          );
        } else if (editable && own != null) slides.holdTurn(deg);
      },
      dropInHand: () => slides.drop(),
      closeNorth: () => {
        slides.drop();
        setNorthOpen(false);
      },
      removePicture: () => {
        slides.drop();
        setNorthOpen(false);
        commit(ownPictureRemoved);
      },
      pickPlan: (picked) => {
        if (!picked) slides.drop();
        setPlanPicked(picked && laidPlan !== null && !laidPlan.locked);
      },
      dragPlan: (handle, from, to, done) => {
        if (laidPlan === null || laidPlan.locked || plan === null) return;
        if (to === null) {
          setInHand(null);
          return;
        }
        const { at, turnDeg } = planDragged(laidPlan, plan.middle, handle, from, to);
        if (!done) {
          setInHand({ at, turnDeg });
          return;
        }
        setInHand(null);
        commit((present) => planTurned(planMoved(present, at), turnDeg));
      },
      turnPlan: (deg, done) =>
        planHeld({ turnDeg: deg }, done, (at) =>
          unlessSame(at, planTurned(at, deg), (d) => d.plan?.turnDeg),
        ),
      seePlanThrough: (percent, done) =>
        planHeld({ seeThrough: percent }, done, (at) =>
          unlessSame(at, planSeenThrough(at, percent), (d) => d.plan?.seeThrough),
        ),
      lockPlan: (locked) => {
        slides.drop();
        if (locked) setPlanPicked(false);
        commit((present) => planLocked(present, locked));
        if (locked) sayAfter('plan_locked');
      },
      hidePlan: (hidden) => {
        // A hidden plan is put down: no card, no handles, nothing to drag.
        slides.drop();
        if (hidden) setPlanPicked(false);
        commit((present) => planHidden(present, hidden));
      },
      removePlan: () => {
        slides.drop();
        setPlanPicked(false);
        setUnitOpen(false);
        commit(planRemoved);
        sayAfter('plan_removed');
      },
      pagePlan: (by) => {
        const pages = planPicture?.facts?.pages ?? 1;
        const page = laidPlan === null ? 1 : ((laidPlan.page - 1 + by + pages) % pages) + 1;
        commit((present) => planPaged(present, page));
      },
      pickUnit: (unit) => {
        if (plan === null) return;
        const { extent } = plan.lines;
        commit((present) => planUnitPicked(present, METRES_PER_PLAN_UNIT[unit], extent));
      },
      closeUnit: () => setUnitOpen(false),
      landingDone: () => setLanded(null),
      snapSpot: (spot, magnet) => {
        const snapped =
          spot === null || !magnet || plan === null
            ? null
            : planSnapAt(plan.laid, plan.lines.lines, spot, SNAP_M);
        setPlanSnap(snapped);
        return snapped?.point ?? spot;
      },
      tapPlan: (spot, beside) => {
        if (plan === null || !input.editable) return false;
        const reach =
          beside === null ? 0 : Math.hypot(beside.east - spot.east, beside.north - spot.north);
        const tap = planTapAt(plan.laid, plan.lines, plan.picked, spot, reach);
        if (tap.kind === 'pick') setPlanPicked(true);
        if (tap.kind === 'put_down') {
          slides.drop();
          setPlanPicked(false);
        }
        if (tap.kind === 'outline') return roofFromOutline(tap.line);
        return tap.kind !== 'none';
      },
      roofFromOutline,
    },
  };
}
