'use client';
import type { TranslatedText } from '@raylinea/contracts';
import type { StudioScreen, SunlessStudio } from '@raylinea/data/react';
import type { FocusParts, MeasurementSystem, StudioView } from '@raylinea/domain';
import type { RoofWordsShown, StudioCanvasWords } from '@raylinea/i18n';
import { type FocusAfter, useFormat } from '@raylinea/ui';
import {
  memo,
  type Ref,
  type RefObject,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { roofTintStyle } from '../constants';
import { useRoofPress } from '../hooks/use-roof-press';
import { circlePoints } from './held-circle-points';
import { placeLabels } from './roof-labels-place';
import { placeRoofMarks, pointText } from './roof-marks-place';
import { roofWordsShown } from './roof-words-shown';
import type { StudioDrive } from './StudioCameraRig';
import { StudioDraftMarks } from './StudioDraftMarks';
import { StudioGuideLine } from './StudioGuideLine';
import { StudioPlanHandles } from './StudioPlanHandles';
import { StudioRoofCurves } from './StudioRoofCurves';
import { StudioRoofEdit } from './StudioRoofEdit';
import { edgeAt, type Revealed, StudioRoofLengths } from './StudioRoofLengths';
import type { RoofMarksHandle, ScreenOf } from './StudioRoofs';
import { RoofSideLines, RoofSlopeTip, StudioRoofTopMarks } from './StudioRoofTopMarks';
import { StudioRoofTops } from './StudioRoofTops';
import { StudioSizePreview } from './StudioSizePreview';
import { type FingerAt, StudioStairsMarks } from './StudioStairsMarks';

type Tag = { text: TranslatedText; bad: boolean; at: string };

/** The tag while drawing: beside the spot, or — a tap refused with no pointer over the map, a
 * finger lifted — by the last corner, where the edge would have started. */
function draftTagOf(
  studio: SunlessStudio,
  words: StudioCanvasWords,
  shown: RoofWordsShown,
  aiming: boolean,
): Tag | null {
  const { draft, roofStep } = studio;
  if (draft === null || roofStep.kind !== 'drawing') return null;
  const last = draft.corners.at(-1);
  if (draft.spot === null && roofStep.refused !== null && last !== undefined) {
    const tag = words.spotTag({ refusal: roofStep.refused, snap: null, angle: null }, shown);
    return tag === null ? null : { ...tag, at: pointText(last) };
  }
  if (aiming || draft.spot === null) return null;
  const { point, snap } = draft.spot;
  const tag = words.spotTag({ refusal: draft.spotRefusal, snap, angle: draft.angle }, shown);
  // A spot the plan took: its tag names the plan's corner or line.
  const onPlan = studio.own.planSnap;
  if (tag === null && onPlan !== null && snap === null) {
    const text = onPlan.on === 'corner' ? words.onPlanCorner : words.onPlanLine;
    return { text, bad: false, at: pointText(point) };
  }
  return tag === null ? null : { ...tag, at: pointText(point) };
}

/** The tag beside the spot or the drag in hand, where it is: the words are the catalog's choice. */
function tagOf(
  studio: SunlessStudio,
  words: StudioCanvasWords,
  shown: RoofWordsShown,
  aiming: boolean,
): Tag | null {
  const { draft, roofStep } = studio;
  if (draft !== null) return draftTagOf(studio, words, shown, aiming);
  if (roofStep.kind !== 'dragging' || studio.dragTagAt === null) return null;
  const { fault, snap } = roofStep.drag;
  const tag = words.dragTag(
    { fault, snap, grip: roofStep.grip.kind, degrees: roofStep.degrees },
    shown,
  );
  return tag === null ? null : { ...tag, at: pointText(studio.dragTagAt) };
}

/** The magnet's mark: a ring where two lines cross, a diamond on a middle, a crossing's ghost. */
function SnapMark({ mark }: { mark: StudioScreen['snapMark'] | StudioScreen['ghost'] }) {
  if (mark === null) return null;
  const at = pointText(mark.at);
  return (
    <span key={at} className="hg-roof-at" data-at={at}>
      <span className="hg-roof-snap" data-mark={mark.mark} />
    </span>
  );
}

/**
 * Each roof's sides, red and dashed for a drag that would be refused; the roof as it stood under a
 * move, a turn or a refused drag; the circle a held length keeps a dragged corner on; and the
 * magnet's guides, dashed right across the map, so they show past a finger; and the pen's cross
 * while drawing.
 */
function RoofLines({ studio, drawing }: { studio: SunlessStudio; drawing: boolean }) {
  const step = studio.roofStep;
  const bad = step.kind === 'dragging' && step.drag.fault !== null ? step.grip.roof : null;
  return (
    <svg className="hg-roof-lines" aria-hidden="true">
      <RoofSlopeTip />
      {studio.roofMarks.map((roof, index) => (
        <g key={roof.id} data-quiet={drawing} style={roofTintStyle(index)}>
          <RoofSideLines studio={studio} index={index} bad={bad === index} />
        </g>
      ))}
      {studio.dragBefore === null ? null : (
        <path
          className="hg-roof-before"
          data-pts={studio.dragBefore.map(pointText).join(';')}
          data-closed="true"
        />
      )}
      {studio.penCross.map((span) => StudioGuideLine({ span, kind: 'cross' }))}
      {studio.guideSpans.map((span) =>
        StudioGuideLine({ span, kind: span.soft === true ? 'soft' : 'held' }),
      )}
      {studio.heldCircle === null ? null : (
        <path
          className="hg-roof-held"
          data-pts={circlePoints(studio.heldCircle)}
          data-closed="true"
        />
      )}
    </svg>
  );
}

/** The roofs' lengths are drawn: the Roof step's, or every edge to read (the Objects step's Dims). */
const LENGTHS_DRAWN: ReadonlySet<string> = new Set(['all', 'read']);

/** What the marks lie on: on the bare grid a side is ink, with no picture to stand out from. */
const groundOf = (studio: SunlessStudio) => (studio.picture.kind === 'none' ? 'grid' : 'picture');

/**
 * Which roofs show their corners and handles, for a person who may change the design: the one roof
 * of a design while looking, and with more roofs only the picked one; in a job, the roof it holds.
 * While a roof is drawn, or the plan is picked and its own handles take the drags, none; none either in a
 * job whose taps and drags land on the roof itself (Match a corner, Line up the picture, Measure).
 */
function editsShown(studio: SunlessStudio, handles: FocusParts['roofHandles']) {
  const off =
    handles === 'hidden' ||
    studio.editing.kind !== 'editor' ||
    studio.roofStep.kind === 'drawing' ||
    studio.own.plan?.picked === true;
  const alone = studio.roofMarks.length === 1 && handles === 'picked';
  return (index: number) => !off && (alone || index === studio.handlesRoof);
}

/**
 * The marks on the roofs, page elements the camera keeps on the model, in the
 * top view only: each roof's line, the draft while drawing, the tag beside the spot in hand, and
 * the one small celebration when a roof closes. The 3D view shows the roofs themselves.
 */
export const StudioRoofMarks = memo(function StudioRoofMarks({
  handle,
  studio,
  view,
  units,
  words,
  aiming,
  lengths,
  handles,
  drive,
  fingerAt,
  onAim,
  onCrowded,
  map,
}: {
  handle: Ref<RoofMarksHandle>;
  studio: SunlessStudio;
  view: StudioView;
  units: MeasurementSystem;
  words: StudioCanvasWords;
  /** A finger aims a corner: its loupe shows the live length and the tag, so the page does not. */
  aiming: boolean;
  /** Focus mode: which of the roofs' lengths show. */
  lengths: FocusParts['lengthLabels'];
  /** Focus mode: whose corners and handles show, and the stairs mark with them. */
  handles: FocusParts['roofHandles'];
  /** The camera, which tells a drag on a mark where on the ground it is. */
  drive: RefObject<StudioDrive | null>;
  /** The ground under a point of the screen, and a finger's half-width to its side: a drag's reach. */
  fingerAt: (clientX: number, clientY: number) => FingerAt;
  /** A finger's drag on a mark shows the loupe. */
  onAim: (at: { x: number; y: number } | null) => void;
  /** Told when the corner held becomes crowded on the screen, or stops being. */
  onCrowded: (crowded: boolean) => void;
  /** The map, where focus goes when a control here leaves with what it acted on. */
  map: FocusAfter;
}) {
  const format = useFormat();
  const press = useRoofPress(drive, onAim);
  const layer = useRef<HTMLDivElement>(null);
  const lastPlace = useRef<ScreenOf | null>(null);
  const wasCrowded = useRef(false);
  // What a placing reads from the newest drawing, kept once the render is committed — first of
  // this part's layout effects, so every placing after it reads the drawing shown.
  const crowdedTold = useRef(onCrowded);
  const handlesOf = useRef(studio.handlesOf);
  const layout = useRef(studio.layoutLabels);
  const placeTag = useRef(studio.placeTag);
  const clearLevel = useRef(studio.clearLevel);
  useLayoutEffect(() => {
    crowdedTold.current = onCrowded;
    handlesOf.current = studio.handlesOf;
    layout.current = studio.layoutLabels;
    placeTag.current = studio.placeTag;
    clearLevel.current = studio.clearLevel;
  });
  const place = (screenOf: ScreenOf) => {
    lastPlace.current = screenOf;
    if (layer.current !== null) {
      layer.current.dataset.placed = 'true';
      const crowded = placeRoofMarks(
        layer.current,
        screenOf,
        (roof, gap) => handlesOf.current(roof, gap),
        layout.current,
        placeTag.current,
        clearLevel.current,
      );
      if (crowded !== wasCrowded.current) {
        wasCrowded.current = crowded;
        crowdedTold.current(crowded);
      }
      placeLabels(layer.current, screenOf, layout.current, clearLevel.current);
    }
  };
  const [revealed, setRevealed] = useState<Revealed>(null);
  useImperativeHandle(handle, () => ({
    place,
    revealAt: (x, y) => setRevealed(layer.current === null ? null : edgeAt(layer.current, x, y)),
  }));
  // Marks that change between two frames — a new corner, a label's new length — take their place
  // before the page is painted.
  useLayoutEffect(() => {
    if (lastPlace.current !== null) place(lastPlace.current);
  });
  const shown = roofWordsShown(format, units, studio.startHeightM, studio.roofNames);
  const { roofStep: step, draft, roofMarks } = studio;
  if (view !== 'top') {
    return (
      <div ref={layer} className="hg-roof-marks" data-view={view}>
        <StudioRoofTops studio={studio} words={words} />
      </div>
    );
  }
  const drawing = step.kind === 'drawing';
  const tag = tagOf(studio, words, shown, aiming);
  const editsOn = editsShown(studio, handles);
  const closedJust = step.kind === 'idle' && step.said?.kind === 'closed' ? roofMarks.at(-1) : null;
  // A corner removed shrinks away where it stood, once, as its edges join.
  const gone = step.kind === 'idle' && step.said?.kind === 'corner_removed' ? step.said : null;

  return (
    <div ref={layer} className="hg-roof-marks" data-view={view} data-ground={groundOf(studio)}>
      <RoofLines studio={studio} drawing={drawing} />
      {LENGTHS_DRAWN.has(lengths) ? (
        <StudioRoofLengths
          roofs={roofMarks}
          studio={studio}
          units={units}
          words={words}
          revealed={revealed}
          read={lengths === 'read'}
        />
      ) : null}
      {roofMarks.map((roof, index) =>
        editsOn(index) ? (
          <StudioRoofEdit
            key={roof.id}
            roof={roof}
            index={index}
            studio={studio}
            words={words}
            press={press}
            picked={index === studio.handlesRoof}
            afterRemove={map}
          />
        ) : null,
      )}
      {/* Each round side: one length, and on the picked roof one handle to bend it. */}
      {roofMarks.map((roof, index) =>
        roof.curves.length === 0 ? null : (
          <StudioRoofCurves
            key={`curves${roof.id}`}
            roof={roof}
            index={index}
            studio={studio}
            words={words}
            units={units}
            press={press}
            picked={editsOn(index) && index === studio.handlesRoof}
          />
        ),
      )}
      <StudioRoofTopMarks studio={studio} words={words} units={units} />
      <StudioStairsMarks
        studio={studio}
        words={words}
        press={press}
        fingerAt={fingerAt}
        shows={handles !== 'hidden'}
        afterRemove={map}
        placeAgain={() => {
          if (lastPlace.current !== null) place(lastPlace.current);
        }}
      />
      {studio.own.plan?.picked && view === 'top' ? (
        <StudioPlanHandles plan={studio.own.plan} studio={studio} words={words} press={press} />
      ) : null}
      {studio.sizeCard === null ? null : <StudioSizePreview card={studio.sizeCard} units={units} />}
      {draft === null ? null : (
        <StudioDraftMarks
          draft={draft}
          units={units}
          words={words}
          aiming={aiming}
          onClose={studio.moves.closeAsDrawn}
          onOverFirst={studio.moves.hover}
        />
      )}
      <SnapMark mark={studio.snapMark} />
      <SnapMark mark={studio.ghost} />
      {tag === null ? null : (
        <span className="hg-roof-at" data-at={tag.at} data-tag="true">
          <span className="hg-roof-tag" data-tone={tag.bad ? 'bad' : undefined} role="status">
            {tag.text}
          </span>
        </span>
      )}
      {gone === null ? null : (
        <span key={pointText(gone.at)} className="hg-roof-at" data-at={pointText(gone.at)}>
          <span className="hg-roof-dot hg-roof-dot-gone" />
        </span>
      )}
      {closedJust == null ? null : (
        <span key={closedJust.id} className="hg-roof-at" data-at={pointText(closedJust.middle)}>
          <span className="hg-roof-ring" />
        </span>
      )}
    </div>
  );
});
