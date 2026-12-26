'use client';
import {
  type Coordinate,
  type FoundObject,
  findsLeft,
  type History,
  historyAfter,
  OBJECT_LINE_KINDS,
  OBJECT_ROWS_START,
  OBJECTS_MAX,
  OBJECTS_STEP_START,
  type ObjectRows,
  objectGroupsOf,
  objectLinesOf,
  objectsOf,
  objectsStepAfter,
  type Roof,
  type RoofFacts,
  type RoofScene,
  type SiteObject,
  type StudioDocument,
} from '@raylinea/domain';
import { useEffect, useMemo, useReducer, useState } from 'react';
import { copiesMoves, mirrorGuidesOf, NO_CUTS, useObjectsReads } from './objects-copies-moves';
import { foundMoves } from './objects-found-moves';
import { handMoves, useHeldNow } from './objects-hand-moves';
import { kindsMoves } from './objects-kinds-moves';
import { objectGuidesOf, objectLengthsOf } from './objects-lengths';
import { noteOf } from './objects-note-of';
import { bestRestsOf, previewFor, roomForCopiesOf } from './objects-previewed';
import {
  type DragSpot,
  type FoundRead,
  type HeldNumber,
  type HoverSpot,
  offeredOf,
  pickedOf,
} from './objects-screen-of';
import type { ObjectsDrawn, ObjectsMoves, ObjectsScreen, ToRoof } from './objects-screen-view';
import type { GroundShift } from './objects-shifts';
import { shownOf } from './objects-shown';
import { stepMoves } from './objects-step-moves';
import { thingMoves } from './objects-thing-moves';
import { standsOf, viewMoves } from './objects-view-moves';
import { useStableMoves } from './stable-moves';
import { useCheckResumed } from './use-check-resumed';
import type { BuildingReader, BumpReader, GroundReader } from './use-found-objects';

export interface ObjectsInput {
  readonly document: StudioDocument | null;
  readonly latest: { readonly current: History<StudioDocument> | null };
  /** One change of the design; `false` where it was refused (a reader, or the save's size). */
  readonly change: (next: History<StudioDocument>) => boolean;
  readonly editable: boolean;
  /** The Objects step is in hand. */
  readonly here: boolean;
  /**
   * The step in hand shows the things (`stepShows`): the Objects step and every later one. The Roof
   * step draws none and cuts no shade for them; they stay on the design, unseen.
   */
  readonly shows: boolean;
  /** The 3D model as drawn, at the places on screen. */
  readonly scene: RoofScene;
  readonly facts: RoofFacts;
  readonly shownRoofs: readonly Roof[];
  /** Where a thing on the ground shows on the picture on screen (LiDAR: Straight-down). */
  readonly ground: GroundShift;
  readonly found: FoundRead;
  /** What the scan shows raised at a point on screen (tap a bump); `null` with no height data. */
  readonly bumpAt: BumpReader | null;
  /** The scan building a sight meets (a neighbour by hand); `null` with no height data. */
  readonly buildingAt: BuildingReader | null;
  /** The scan's ground at a point on screen: where a neighbour's block stands. */
  readonly groundAt: GroundReader;
  readonly toRoof: ToRoof;
  /** A change was refused for the save's size: the design is full; and that note put away. */
  readonly designFull: boolean;
  readonly closeFull: () => void;
  /** The site's place, for the sun Best spot reads. */
  readonly place: Coordinate | null;
  /** The time strip is open: the picked thing's bar has its Sun line. */
  readonly sunOpen: boolean;
}

/** No thing on the design: one list for every render. */
const NO_THINGS: readonly SiteObject[] = [];

/** The Objects step: its view and its acts. Each change is one Undo step. */
export function useObjectsStep(input: ObjectsInput): {
  readonly screen: ObjectsScreen;
  readonly drawn: ObjectsDrawn;
} {
  const { document, latest, change, editable, here, scene, shownRoofs, found } = input;
  const [state, dispatch] = useReducer(objectsStepAfter, OBJECTS_STEP_START);
  const [hover, setHover] = useState<HoverSpot | null>(null);
  const { shown: drag, now: dragNow, set: setDrag } = useHeldNow<DragSpot>();
  const { shown: held, now: heldNow, set: setHeld } = useHeldNow<HeldNumber>();
  const [full, setFull] = useState(false);
  const [rows, setRows] = useState<ObjectRows>(OBJECT_ROWS_START);
  const [checkTotal, setCheckTotal] = useState(0);
  const objects = useMemo(() => (document === null ? NO_THINGS : objectsOf(document)), [document]);
  // A bump a tap named (frame 8) stands with the finds, glass, until it is added or let go: a
  // person's own tap names it even where a find there was removed before.
  const [bump, setBump] = useState<FoundObject | null>(null);
  const offered = useMemo(() => {
    const finds = offeredOf(document, found);
    if (bump === null || finds.some((thing) => thing.key === bump.key)) return finds;
    const added = objects.flatMap(({ found: key }) => key ?? []);
    return [...finds, ...findsLeft([bump], added)];
  }, [document, found, bump, objects]);

  useCheckResumed(here, state, { found, offered }, dispatch);

  // A thing taken away by Undo, or by a roof that went, is no longer picked.
  const pick = state.picked;
  const object = useMemo(
    () => (pick?.kind === 'placed' ? objects.find(({ id }) => id === pick.id) : null) ?? null,
    [pick, objects],
  );
  const pickedGone = pick?.kind === 'placed' && object === null;
  // The bump goes once something else is picked, or once it is answered.
  const bumpLetGo = bump !== null && (pick?.kind !== 'found' || pick.key !== bump.key);
  useEffect(() => {
    if (bumpLetGo) setBump(null);
  }, [bumpLetGo]);
  // A value held on a slider or a handle belongs to the thing it was held on.
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new pick is the reason to let go
  useEffect(() => setHeld(null), [state.picked]);
  useEffect(() => {
    if (!pickedGone) return;
    setDrag(null);
    dispatch({ type: 'pick', pick: null });
  }, [pickedGone, setDrag]);

  // The design changed since an act was refused: what the foot said of it is over.
  // biome-ignore lint/correctness/useExhaustiveDependencies: the change is the reason, whoever made it
  useEffect(() => dispatch({ type: 'say', what: null }), [document]);

  const { groundAt, ground, place } = input;
  const { panel, job } = state;
  const preview = useMemo(
    () => previewFor({ document, object, panel, job, rows, place, drawn: { scene, shownRoofs } }),
    [document, object, panel, job, rows, place, scene, shownRoofs],
  );
  const shown = useMemo(
    () =>
      document === null || state.hidden || !input.shows
        ? []
        : shownOf({
            ...{ document, shownRoofs, scene, objects, offered, state },
            ...{ held, hover, preview: preview.things, drag, groundAt, ground },
          }),
    // biome-ignore format: one line per group of what the drawing reads
    [document, shownRoofs, ground, scene, objects, offered, state, held, hover, preview, drag, groundAt, input.shows],
  );
  const lengths = useMemo(() => objectLengthsOf(shown, scene), [shown, scene]);
  const picked = useMemo(
    () => pickedOf(state.picked, objects, offered, held, document?.roofs ?? []),
    [state.picked, objects, offered, held, document?.roofs],
  );

  /**
   * One change of the design: refused for a reader, past the cap on things, or past the save's size
   * (the studio's change path, `changeOf`).
   */
  const commit = (next: StudioDocument | null): boolean => {
    const now = latest.current;
    if (!editable || now === null) return false;
    setFull(next === null);
    return next !== null && change(historyAfter(now, next));
  };
  const present = () => latest.current?.present ?? null;
  const pickedObject = (): SiteObject | null => {
    const doc = present();
    const pick = state.picked;
    if (doc === null || pick?.kind !== 'placed') return null;
    return objectsOf(doc).find((object) => object.id === pick.id) ?? null;
  };

  const hand = handMoves({
    ...{ present, commit, dispatch, state, here, editable, scene, shownRoofs, ground, shown },
    ...{ hover, setHover, drag: dragNow, setDrag, lengths, buildingAt: input.buildingAt },
  });
  const bestRests = bestRestsOf(object, place);
  const copies = copiesMoves({
    ...{ present, picked: pickedObject, commit, dispatch, setRows, preview, bestRests },
    ...{ scene, facts: input.facts },
  });
  const finds = foundMoves({
    ...{ present, commit, dispatch, state, offered, setCheckTotal, toRoof: input.toRoof },
  });
  const things = thingMoves({
    ...{ present, commit, dispatch, state, picked: pickedObject, facts: input.facts },
    ...{
      removeFound: finds.removeFound,
      held: heldNow,
      setHeld,
      found,
      scene,
      shown,
      toRoof: input.toRoof,
      roomFor: roomForCopiesOf({ scene, shownRoofs }),
    },
  });
  const { placeAt, ...handOwn } = hand;
  const view = viewMoves({ dispatch });
  const listMoves = kindsMoves({
    ...{ state, dispatch, toRoof: input.toRoof, keepFoundAs: finds.keepFoundAs },
    clearHover: () => setHover(null),
  });
  const own = stepMoves({
    ...{ state, dispatch, here, editable, scene, shown, present, setBump },
    ...{ placeAt, mirrorAt: copies.mirrorAt, bumpAt: input.bumpAt },
    clearHover: () => setHover(null),
    clearFull: () => setFull(false),
    closeFull: input.closeFull,
  });
  const moves: ObjectsMoves = useStableMoves({
    ...copies,
    ...finds,
    ...handOwn,
    ...things,
    ...listMoves,
    ...view,
    ...own,
  });

  // As many things as a design holds: every act that adds one is put away, never offered to fail.
  const atCap = objects.length >= OBJECTS_MAX;
  const note = useMemo(
    () =>
      noteOf({
        ...{ state, offered, found, picked, checkTotal },
        ...{ full: full || input.designFull, bumpKey: bump?.key ?? null, atCap, placed: objects },
      }),
    [state, offered, found, full, input.designFull, picked, checkTotal, bump, atCap, objects],
  );
  const reads = { ...input, shown, pickedId: picked?.id ?? null };
  const { kinds, shadeCuts: cuts, sunShare } = useObjectsReads(state, document, scene, reads);
  // No shade cut in a step that shows no thing: the Roof step shows the scan's shade as it is.
  const shadeCuts = input.shows ? cuts : NO_CUTS;
  const count = objects.length;
  const aimed = state.job?.kind === 'placing' && hover !== null;
  const aimedBlockM = aimed ? (hover?.block?.height ?? null) : null;
  const groups = useMemo(() => objectGroupsOf(document), [document]);
  const stands = useMemo(() => standsOf(shown, document), [shown, document]);
  const parts = {
    here,
    groups,
    count,
    atCap,
    state,
    changing: panel === 'kinds' && pick?.kind === 'found',
    kinds,
    picked,
    stands,
    note,
    rows,
    preview,
    bestRests,
    aimed,
    aimedBlockM,
    sunShare,
    moves,
  };
  // The same object while each of its parts is, so the studio's memoised parts stay put.
  // biome-ignore lint/correctness/useExhaustiveDependencies: every part of the screen is a dependency
  const screen = useMemo(() => parts, Object.values(parts));
  const inHand = drag ?? (state.job?.kind === 'placing' ? hover : null);
  // While Mirror waits, the lines it can be tapped on; else the guides the thing in hand is pulled to.
  const guides = useMemo(
    () => (state.job?.kind === 'mirror' ? mirrorGuidesOf(document, state) : objectGuidesOf(inHand)),
    [state, document, inHand],
  );
  // The power lines through their poles, as the top view draws them (`objectLinesOf`).
  // Worked again only when a pole moves: a drag of anything else keeps the same lines.
  const polesKey = shown
    .filter((thing) => OBJECT_LINE_KINDS.has(thing.kind))
    .map((t) => `${t.kind},${t.at.east},${t.at.north},${t.turnDeg},${t.depth}`)
    .join(';');
  // biome-ignore lint/correctness/useExhaustiveDependencies: the key holds what the lines are made of
  const wires = useMemo(() => objectLinesOf(shown), [polesKey]);
  const drawn = useMemo(
    () => ({ shown, shadeCuts, lengths, guides, wires }),
    [shown, shadeCuts, lengths, guides, wires],
  );
  return { screen, drawn };
}
