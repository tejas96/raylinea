'use client';
import {
  byEngineerStanding,
  can,
  type FormatPack,
  type GroundPoint,
  type RoofFacts,
  readyOfRow,
  rowsRaised,
  STEEL_WALK,
  type SteelStepEvent,
  type StructureFoot,
  type StudioDocument,
  steelRaiseOf,
  steelRelaid,
  steelTapeStarted,
  steelTapSnapped,
  walkedUnder,
  withTables,
} from '@raylinea/domain';
import { steelFixingName, steelPartLinesOf } from '@raylinea/domain/studio-kernel';
import { useEffect, useMemo, useState } from 'react';
import type { PanelsCommit } from './panels-commit';
import { useStableMoves } from './stable-moves';
import { buildDrawnOf, buildStepsOf, steelBuildOf } from './steel-build-of';
import { STANDING } from './steel-card-keys';
import { steelGroundOf, steelPlanOf } from './steel-ground-of';
import { steelPartsOf } from './steel-parts-of';
import { partsSaidOf } from './steel-read-of';
import { panelsIn } from './steel-shown';
import type { SteelViewDrawn, SteelViewsScreen } from './steel-views-view';
import { steelWalkPartsOf } from './steel-walk-parts-of';
import { steelWalkStartOf } from './steel-walk-start';
import type { WalkCounted } from './steel-walks-view';
import { useSession } from './use-session';
import { useSteelCost } from './use-steel-cost';
import type { StepSteels } from './use-steel-made';

/** Play shows each step of how it is built this long before the next. */
const PLAY_STEP_MS = 3_000;

/**
 * The views of the Structure step's steel: Parts with its price for a reader who may see
 * it, the leg plan, how it is built and the walk under the panels — each read
 * from the design's own steel as the maker answered it for every row. Only the view open is worked out.
 */
export function useSteelViews(input: {
  readonly designId: string;
  readonly foot: StructureFoot | null;
  readonly dispatch: (event: SteelStepEvent) => void;
  readonly document: StudioDocument | null;
  readonly steels: StepSteels;
  readonly facts: RoofFacts;
  readonly formats: FormatPack;
  readonly latitude: number;
  readonly editable: boolean;
  /** What the customer sees is open over the step: the panels stand solid, and a tap is not the steel's. */
  readonly customer: boolean;
  /** One change of the design's steel, and of its panels: each one Undo step. */
  readonly commitSteel: PanelsCommit;
  readonly commitPanels: PanelsCommit;
  /** Each walkway's count: Parts lists their parts too. */
  readonly walks: readonly WalkCounted[];
  /** How far the sea is, km; `null`: not known. */
  readonly seaKm: number | null;
}): { readonly views: SteelViewsScreen } {
  const { document, foot, formats, editable } = input;
  const kind = foot?.kind ?? null;
  const steel = document?.steel ?? null;
  const got = input.steels.answers.get(STANDING);
  // Parts, the plan and the build read the cut plan and the parts list: only an answer for every row has them.
  const answer = got !== undefined && got !== 'failed' && got.scope === 'all' ? got : null;
  const [planAt, setPlanAt] = useState(0);
  const [tapped, setTapped] = useState<GroundPoint | null>(null);
  const [buildAt, setBuildAt] = useState(0);
  const [playing, setPlaying] = useState(false);
  // Each view opens at its start: the first table, the first step, not playing.
  useEffect(() => {
    if (kind === 'plan') setPlanAt(0);
    if (kind === 'build') setBuildAt(0);
    setTapped(null);
    setPlaying(false);
  }, [kind]);

  // Whoever the price route admits sees the price, by the route's own rule: finance's view-only too.
  const roles = useSession().user?.tenant?.roles;
  const prices = useMemo(() => can(roles ?? [], 'onboarding.manage_catalog'), [roles]);
  const { weld } = formats.steel;
  const said = useMemo(() => partsSaidOf(formats.steel, input.seaKm), [formats, input.seaKm]);
  const byEngineer = document?.steel?.byEngineer;
  const panels = document?.panels;
  const marked = useMemo(() => byEngineerStanding(byEngineer, panels), [byEngineer, panels]);
  const partsBase = useMemo(
    () => (kind === 'parts' && answer !== null ? steelPartsOf(answer, said, marked) : null),
    [kind, answer, said, marked],
  );
  const price = useSteelCost(input.designId, partsBase?.buyKg ?? null, prices && kind === 'parts');
  const { walks } = input;
  const screw = steelFixingName('screw', formats.steel.fixings.screw);
  const walkParts = useMemo(() => steelWalkPartsOf(walks, screw), [walks, screw]);
  const unweighed = input.steels.own?.unweighed ?? null;
  const parts = useMemo(
    () => (partsBase === null ? null : { ...partsBase, unweighed, walks: walkParts, price }),
    [partsBase, unweighed, walkParts, price],
  );

  const { facts, latitude } = input;
  const grounded = kind === 'plan' || kind === 'walk';
  const ground = useMemo(
    () =>
      grounded && answer !== null && document !== null && steel !== null
        ? steelGroundOf({ document, facts, latitude, steel, made: answer.made })
        : null,
    [grounded, answer, document, steel, facts, latitude],
  );
  const planned = useMemo(
    () =>
      kind === 'plan' && ground !== null && answer !== null
        ? steelPlanOf(ground, answer.made, planAt, tapped)
        : null,
    [kind, ground, answer, planAt, tapped],
  );

  const steps = useMemo(
    () => (kind === 'build' && answer !== null ? buildStepsOf(answer.made) : null),
    [kind, answer],
  );
  // Each step counts its parts from the very lines Parts lists.
  const buildLines = useMemo(
    () => (kind === 'build' && answer !== null ? steelPartLinesOf(answer, said) : null),
    [kind, answer, said],
  );
  const coat = steel?.floors.some(
    (floor) => floor.coat === 'waterproof' && floor.coatScope !== 'ours',
  );
  const build = useMemo(() => {
    if (steps === null || buildLines === null || answer === null || document === null) return null;
    const view = steelBuildOf(answer, buildLines, steps, buildAt, {
      cureDays: formats.steel.foot.cureDays,
      coat: coat === true,
      weld,
    });
    if (view === null) return null;
    return { ...view, playing, ...(view.step === 'panels' && { panels: panelsIn(document) }) };
  }, [
    steps,
    buildLines,
    answer,
    document,
    buildAt,
    formats.steel.foot.cureDays,
    weld,
    coat,
    playing,
  ]);
  // Play shows each step a while, then the next; it stops at the last.
  const lastStep = build === null || build.at >= build.of - 1;
  // biome-ignore lint/correctness/useExhaustiveDependencies: each step shown asks for the next
  useEffect(() => {
    if (!playing) return;
    if (lastStep) {
      setPlaying(false);
      return;
    }
    const timer = setTimeout(() => setBuildAt((at) => at + 1), PLAY_STEP_MS);
    return () => clearTimeout(timer);
  }, [playing, lastStep, buildAt]);
  const buildDrawn = useMemo(
    () => (build === null || answer === null ? null : buildDrawnOf(answer.made, build.step)),
    [build, answer],
  );

  const askedM = formats.steel.rules.walkUnderFreeM ?? null;
  const walkStart = useMemo(() => {
    if (kind !== 'walk' || ground === null || answer === null) return null;
    const readyOf = document === null ? () => null : readyOfRow(document);
    const under = new Set(
      (document?.panels?.rows ?? [])
        .filter((row) => walkedUnder(row.hold, row.low.metres, readyOf(row)))
        .map((row) => row.id),
    );
    const walkUnder = (rows: readonly string[]) => rows.some((row) => under.has(row));
    return steelWalkStartOf(ground, answer.made, walkUnder, STEEL_WALK.eyeM);
  }, [kind, ground, answer, document]);
  const asked = walkStart?.walkUnder === true ? askedM : null;
  const walk = useMemo(
    () =>
      kind === 'walk'
        ? {
            freeM: walkStart?.freeM ?? null,
            askedM: asked,
            raiseM: editable ? steelRaiseOf(walkStart?.freeM ?? null, asked) : null,
          }
        : null,
    [kind, walkStart, asked, editable],
  );

  const ofPlan = planned?.plan.of ?? 0;
  const ofBuild = build?.of ?? 0;
  const moves = useStableMoves({
    open: (view: Parameters<SteelViewsScreen['moves']['open']>[0]) =>
      input.dispatch({ type: 'open_view', view }),
    planStep: (by: 1 | -1) => {
      setTapped(null);
      setPlanAt((at) => (ofPlan === 0 ? 0 : (at + by + ofPlan) % ofPlan));
    },
    planTap: (tap: GroundPoint) => {
      const plan = planned?.plan;
      if (plan === undefined || !plan.taps || !editable || ground === null) return;
      const roof = ground.asks.find((ask) => ask.index === plan.row)?.roof;
      const own = roof === undefined ? undefined : document?.roofs[roof];
      // The tape starts at the roof's corner where one is near, else on its edge.
      const at = steelTapSnapped('start', own?.corners ?? [], tap);
      if (tapped === null) {
        setTapped(at);
        return;
      }
      const id = own?.id;
      if (id !== undefined) input.commitSteel((now) => steelTapeStarted(now, id, tapped, at));
      setTapped(null);
    },
    buildStep: (by: 1 | -1) => {
      setPlaying(false);
      setBuildAt((at) => Math.min(Math.max(0, at + by), Math.max(0, ofBuild - 1)));
    },
    buildPlay: () => setPlaying((now) => !now),
    raise: () => {
      const by = walk?.raiseM ?? null;
      const rows = walkStart?.rows ?? [];
      const lead = (document?.panels?.rows ?? []).find((row) => row.id === rows[0]);
      if (by === null || lead === undefined) return;
      // The panels and their steel in one change: the raised rows never read as changed while away.
      input.commitPanels((now) =>
        steelRelaid(
          rowsRaised(now, new Set(rows), lead.low.metres + by),
          withTables(now, new Set(rows)),
        ),
      );
    },
  });

  const walkable = answer?.made.rows.some((row) => row.legs > 0 && row.lowestM !== null) ?? false;
  const legless = answer?.made.rows.every((row) => row.legs === 0) ?? false;
  const { customer } = input;
  const drawn = useMemo((): SteelViewDrawn | null => {
    if (customer) return { panels: 'solid', build: null, camera: null, plan: null };
    switch (kind) {
      case 'plan':
        return planned === null
          ? null
          : { panels: 'glass', build: null, camera: planned.camera, plan: planned.plan };
      case 'build':
        return buildDrawn === null
          ? null
          : {
              panels: build?.step === 'panels' ? 'solid' : 'none',
              build: buildDrawn,
              camera: null,
              plan: null,
            };
      case 'walk':
        return { panels: 'solid', build: null, camera: walkStart?.camera ?? null, plan: null };
      default:
        return null;
    }
  }, [customer, kind, planned, buildDrawn, build, walkStart]);

  const views = useMemo(
    (): SteelViewsScreen => ({
      parts,
      plan: planned?.plan ?? (legless ? 'none' : null),
      build,
      walk,
      customer,
      walkable,
      drawn,
      moves,
    }),
    [parts, planned, legless, build, walk, customer, walkable, drawn, moves],
  );
  return { views };
}
