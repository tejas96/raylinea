'use client';
import {
  type GroundPoint,
  type History,
  type RoofScene,
  type SightAt,
  type SteelMarketFacts,
  type SteelTap,
  type SteelTapRefusal,
  type StructureFoot,
  type StudioDocument,
  steelTapSecond,
  steelTapSnapped,
  steelTapWaits,
} from '@raylinea/domain';
import { type SteelTapped, steelTapped } from '@raylinea/domain/studio-kernel';
import { useMemo, useRef, useState } from 'react';
import type { PanelsCommit } from './panels-commit';
import { type SteelTapsShown, steelTapsDrawnOf } from './steel-taps-drawn';
import type { SteelTapView } from './steel-taps-view';
import { roofTapped } from './steel-walks-page';
import { useDesignWalked } from './use-design-walked';

/**
 * Taps on the 3D that mark a thing of the floor: where
 * each lands, on which roof, snapped to its edges where it helps, and written on that roof's floor as
 * one change. What the 3D shows is read from the floor itself, so an Undo shows at once; the run keeps
 * only the taps of a line or a pair not yet whole, and starts again whenever the design walks. A tap
 * refused is said on the foot until the next one, and never kept in the run.
 */

type TapFoot = Extract<StructureFoot, { readonly kind: 'tap' }>;

/** The taps of this run on one roof, the newest last, and why the last tap was refused. */
interface TapRun {
  readonly key: string;
  readonly roof: string | null;
  readonly taps: readonly GroundPoint[];
  readonly refused: SteelTapRefusal | null;
}

const NO_RUN: TapRun = { key: '', roof: null, taps: [], refused: null };
const keyOf = (foot: TapFoot) => `${foot.tap}|${foot.on.join(',')}`;

/**
 * The run after a tap at `at` on roof `on`: refused, and kept out of the run (a pair's first tap still
 * waits for its neighbour); the first of a line, waiting for its second with nothing written; or
 * written as one change. A change the design refuses (it would be full) keeps no tap: the design's bar
 * says why.
 */
function runAfter(
  prior: TapRun,
  tap: { readonly tap: SteelTap; readonly on: string; readonly at: GroundPoint },
  context: {
    readonly now: StudioDocument;
    readonly scene: RoofScene;
    readonly facts: SteelMarketFacts;
    readonly commit: PanelsCommit;
  },
): TapRun {
  const { now, scene, facts } = context;
  const next: TapRun = { ...prior, taps: [...prior.taps, tap.at], refused: null };
  const tapped = (doc: StudioDocument): SteelTapped => {
    const roof = doc.roofs.findIndex((one) => one.id === tap.on);
    return roof < 0
      ? { kind: 'kept', document: doc }
      : steelTapped(doc, scene, { tap: tap.tap, roof, taps: next.taps }, facts);
  };
  const told = tapped(now);
  if (told.kind === 'refused') return { ...prior, refused: told.refusal };
  if (told.kind === 'waits' || told.document === now) return next;
  const written = context.commit((doc) => {
    const again = doc === now ? told : tapped(doc);
    return again.kind === 'kept' ? again.document : doc;
  });
  return written ? next : { ...prior, refused: null };
}

export function useSteelTaps(input: {
  readonly foot: StructureFoot | null;
  readonly document: StudioDocument | null;
  readonly latest: () => StudioDocument | null;
  readonly history: { readonly current: History<StudioDocument> | null };
  readonly scene: RoofScene;
  readonly editable: boolean;
  readonly facts: SteelMarketFacts;
  readonly commit: PanelsCommit;
  /**
   * The sheet that starts a kind of tap, open with no taps running: its roofs' floors show what was
   * tapped (`R02`, `R15`).
   */
  readonly asked: SteelTapsShown | null;
}) {
  const { foot: open, document, scene, facts, commit } = input;
  const foot = open?.kind === 'tap' ? open : null;
  const [kept, setKept] = useState<TapRun>(NO_RUN);
  // What a tap reads at the moment it lands, never a render behind: two quick taps make a line.
  const newest = useRef<TapRun>(NO_RUN);
  const setRun = useRef((next: TapRun) => {
    newest.current = next;
    setKept(next);
  }).current;
  const runOf = (one: TapRun) => (foot !== null && one.key === keyOf(foot) ? one : NO_RUN);
  const run = runOf(kept);
  // An Undo or a Redo walks the design: the run starts again.
  useDesignWalked(input.history, document, () => setRun(NO_RUN));
  const waits = foot !== null && run.roof !== null && steelTapWaits(foot.tap, run.taps.length);
  const newestAt = run.taps.at(-1) ?? null;
  const shows = foot ?? input.asked;
  const shown = useMemo(() => {
    if (shows === null || document === null) return null;
    const newest = run.roof === null || newestAt === null ? null : { roof: run.roof, at: newestAt };
    return steelTapsDrawnOf(document, scene, shows, {
      waiting: waits ? newest : null,
      newest: waits ? null : newest,
    });
  }, [shows, document, scene, run.roof, newestAt, waits]);
  const second = foot !== null && run.roof !== null && steelTapSecond(foot.tap, run.taps.length);
  const view = useMemo(
    (): SteelTapView | null =>
      foot === null || shown === null
        ? null
        : { tap: foot.tap, marked: shown.marked, waits, second, refused: run.refused },
    [foot, shown, waits, second, run.refused],
  );
  const tapAt = (sight: SightAt): boolean => {
    const now = input.latest();
    if (foot === null) return false;
    if (!input.editable || now === null) return true;
    const hit = roofTapped(now, scene, sight);
    const roof = hit === null ? undefined : now.roofs.find((one) => one.id === hit.on);
    if (hit === null || roof === undefined || !foot.on.includes(hit.on)) return true;
    const at = steelTapSnapped(foot.tap, roof.corners, hit.at);
    const before = runOf(newest.current);
    const prior = before.roof === hit.on ? before : { ...NO_RUN, key: keyOf(foot), roof: hit.on };
    setRun(runAfter(prior, { tap: foot.tap, on: hit.on, at }, { now, scene, facts, commit }));
    return true;
  };
  const tapBack = (): boolean => {
    const before = runOf(newest.current);
    if (foot === null || before.roof === null || !steelTapWaits(foot.tap, before.taps.length))
      return false;
    setRun({ ...before, taps: before.taps.slice(0, -1) });
    return true;
  };
  return { view, drawn: shown?.drawn ?? null, tapAt, tapBack };
}
