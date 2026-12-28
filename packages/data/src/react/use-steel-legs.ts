'use client';
import {
  type Coordinate,
  type FormatPack,
  type History,
  legBayRuleOf,
  type RoofFacts,
  type RoofScene,
  type SteelPick,
  type SteelStepEvent,
  type SteelStepState,
  type StructureFoot,
  type StudioDocument,
  SUN_YEAR,
} from '@raylinea/domain';
import {
  type HandDesign,
  type SteelAnswer,
  type SteelMade,
  steelSiteOf,
} from '@raylinea/domain/studio-kernel';
import { useMemo, useRef, useState } from 'react';
import type { PanelsCommit } from './panels-commit';
import { useSameData } from './same-data';
import { useStableMoves } from './stable-moves';
import { legPullOf, pickedLeg, type TableAxis, tableAxisOf } from './steel-leg-of';
import { heightReadyOf, heightSheetOf, legOffersOf, shapeSheetOf } from './steel-leg-sheets-of';
import type {
  SteelHeightSheet,
  SteelHeightSun,
  SteelLegActs,
  SteelLegPull,
  SteelLegsScreen,
  SteelPullSaid,
} from './steel-legs-view';
import { steelRowAt } from './steel-number-of';
import { legPickOf, steelPartMoves } from './steel-part-moves';

/** What the legs read of the Structure step they stand in. */
export interface LegsInput {
  readonly here: boolean;
  readonly state: SteelStepState;
  readonly dispatch: (event: SteelStepEvent) => void;
  readonly editable: boolean;
  readonly commit: PanelsCommit;
  readonly document: StudioDocument | null;
  readonly latest: { readonly current: History<StudioDocument> | null };
  /** The design's own steel, made; `null` while it is not, or while the card stands. */
  readonly answer: SteelAnswer | null;
  readonly formats: FormatPack;
  readonly facts: RoofFacts;
  /** The roofs as the 3D draws them. */
  readonly scene: RoofScene;
  readonly pin: Coordinate | null;
  /** The design's own steel's figures: its kilos now, for what a sheet changed. */
  readonly figures: { readonly kg: number } | null;
}

/** What a pull along the row says as it goes: the bays either side and the line the longer passes. */
const pullSaidOf =
  (pull: SteelLegPull | null) =>
  (byM: number): SteelPullSaid | null => {
    if (pull === null) return null;
    const at = pull.at + byM;
    const before = pull.prev === null ? null : at - pull.prev;
    const after = pull.next === null ? null : pull.next - at;
    const bayM = Math.max(before ?? 0, after ?? 0);
    const rule = legBayRuleOf(bayM, pull.spanM, pull.sagRodM);
    return { before, after, past: rule === null ? null : { bayM, rule } };
  };

const ALL_ACTS: SteelLegActs = { copy: true, shape: true, height: true, foot: true, out: true };
/** A post a hand's leg lines do not place (a pergola's, a weights frame's): no copy and no take out. */
const POST_ACTS: SteelLegActs = { ...ALL_ACTS, copy: false, out: false };

/** The picked leg's table on the ground, the pull it may take, and the acts its pill holds. */
function useLegPicked(
  foot: StructureFoot | null,
  made: SteelMade | null,
  document: StudioDocument | null,
  editable: boolean,
) {
  const pick = legPickOf(foot);
  const table = pick?.row ?? null;
  const axis = useMemo(
    () => (made === null || table === null ? null : tableAxisOf(made, table)),
    [made, table],
  );
  const at = made === null || table === null ? null : steelRowAt(document, made, table);
  const rules = {
    spanM: at === null ? Infinity : (at.own.hand?.spanM?.metres ?? at.frame.spanM.metres),
    sagRodM: at?.frame.rules.sagRodM ?? 0,
  };
  const picked = foot?.kind === 'part' && made !== null && pick !== null;
  // A pergola's and a weights frame's posts stand on their own: no pull moves them.
  const lined = picked && made.rows[pick.row]?.handLines === true;
  const pull = useSameData(
    editable && picked && lined && axis !== null ? legPullOf(made, axis, pick, rules) : null,
  );
  const leg = editable && picked && pickedLeg(made, pick) !== null;
  const acts = leg ? (lined ? ALL_ACTS : POST_ACTS) : null;
  return { pick, axis, pull, acts };
}

/** The row's height sheet, and what a new height does to the shade on the row behind. */
function useHeightSheet(input: {
  readonly foot: StructureFoot | null;
  readonly design: HandDesign | null;
  readonly made: SteelMade | null;
  readonly axis: TableAxis | null;
  readonly pick: SteelPick | null;
  readonly formats: FormatPack;
}): SteelHeightSheet | null {
  const { foot, design, made, axis, pick, formats } = input;
  const open = foot?.kind === 'leg' && foot.sheet === 'height';
  const table = pick?.row ?? null;
  const ready = useMemo(
    () =>
      !open || design === null || made === null || table === null
        ? null
        : heightReadyOf(design, made, table),
    [open, design, made, table],
  );
  const scope = foot?.kind === 'leg' && foot.scope === 'all' ? 'all' : 'row';
  const read = useMemo(
    () =>
      ready === null || made === null || axis === null || pick === null
        ? null
        : heightSheetOf({ made, ready, axis, pick, facts: formats.steel, scope }),
    [ready, made, axis, pick, formats.steel, scope],
  );
  // The rows behind in shade as the sheet opened: the sheet says what a new height changes.
  const key = read === null ? null : String(table);
  const [from, setFrom] = useState<{ readonly key: string | null; readonly rows: number | null }>({
    key: null,
    rows: null,
  });
  if (from.key !== key) setFrom({ key, rows: read?.shaded ?? null });
  const was = from.key === key ? from.rows : null;
  const sun: SteelHeightSun | null =
    read === null || read.shaded === null
      ? null
      : read.shaded === (was ?? read.shaded)
        ? { kind: 'same' }
        : { kind: 'shades', rows: read.shaded };
  const shown = useMemo(() => {
    if (read === null) return null;
    const { shaded: _shaded, ...rest } = read;
    return { ...rest, sun };
  }, [read, sun]);
  return useSameData(shown);
}

/**
 * A picked leg in the Structure step: the acts
 * its pill holds, what a pull of it may do, its two sheets, and the legs a finger places; for a reader
 * who may only look, none of them.
 */
export function useSteelLegs(input: LegsInput): SteelLegsScreen {
  const { here, state, editable, document, answer, formats } = input;
  const foot = here ? state.foot : null;
  const made = answer?.made ?? null;
  const { pick, axis, pull, acts } = useLegPicked(foot, made, document, editable);
  const offers = useMemo(() => legOffersOf(formats.steel), [formats.steel]);
  const shapeOpen = foot?.kind === 'leg' && foot.sheet === 'shape';
  const shape = useSameData(
    shapeOpen && made !== null
      ? shapeSheetOf({
          ...{ made, document, pick: foot.pick, offers, scope: foot.scope },
          ...{ kgFrom: foot.kgFrom, kgNow: input.figures?.kg ?? null },
        })
      : null,
  );
  // A place and a year for the Panels step's numbers: the year's winter sun reads the shade behind.
  const designOf = (now: StudioDocument | null): HandDesign | null =>
    now === null || input.pin === null
      ? null
      : {
          document: now,
          facts: input.facts,
          panel: formats.panels,
          place: input.pin,
          year: SUN_YEAR,
        };
  // biome-ignore lint/correctness/useExhaustiveDependencies: the design is read anew as it changes
  const design = useMemo(() => designOf(document), [document, input.pin, input.facts]);
  const height = useHeightSheet({ foot, design, made, axis, pick, formats });
  // The roofs as the feet meet them, once for each design, while legs are placed.
  const site = useRef<{
    readonly of: StudioDocument;
    readonly site: ReturnType<typeof steelSiteOf>;
  } | null>(null);
  const moves = useStableMoves(
    steelPartMoves({
      ...{ state, dispatch: input.dispatch, commit: input.commit, editable, made, offers, pull },
      ...{ facts: formats.steel, scene: input.scene },
      kgNow: input.figures?.kg ?? null,
      document: () => input.latest.current?.present ?? null,
      design: () => designOf(input.latest.current?.present ?? null),
      site: () => {
        const now = input.latest.current?.present ?? null;
        if (now === null) return null;
        if (site.current?.of !== now)
          site.current = { of: now, site: steelSiteOf(now, input.facts, now.steel) };
        return site.current.site;
      },
    }),
  );
  const copying = foot?.kind === 'place' && editable ? foot.pick !== null : null;
  const placing = useMemo(() => (copying === null ? null : { copy: copying }), [copying]);
  const pullSaid = useMemo(() => pullSaidOf(pull), [pull]);
  // Legs are added to a frame a hand's lines place: a rail frame, a maker's system, a pergola and a
  // weights frame take none.
  const lined = made?.rows.some((row) => row.handLines) === true;
  const add = here && editable && lined ? moves.add : null;
  // A leg's sheet, legs being placed, or a leg taken out holds the foot over the bar.
  const open = shape !== null || height !== null || placing !== null || foot?.kind === 'leg_out';
  return useMemo(
    () => ({ acts, pull, shape, height, placing, add, open, pullSaid, moves }),
    [acts, pull, shape, height, placing, add, open, pullSaid, moves],
  );
}
