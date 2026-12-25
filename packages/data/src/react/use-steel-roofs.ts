'use client';
import {
  type CardLine,
  cardLinesOf,
  floorAsksOf,
  floorOn,
  type History,
  lineBlocked,
  type PanelRow,
  type RoofScene,
  ribsShownOf,
  roofMaterialNow,
  roofNameOf,
  STEEL_PANEL_FRAME_START_MM,
  type SteelStepEvent,
  type SteelStepState,
  type StepInHand,
  type StudioDocument,
  steelAskStartsOf,
  steelUnusualOf,
} from '@raylinea/domain';
import {
  endClampBoltsOf,
  raiseOf,
  type SteelAnswer,
  steelTablesOf,
} from '@raylinea/domain/studio-kernel';
import { useMemo, useState } from 'react';
import type { PanelsCommit } from './panels-commit';
import { useSameData, useSameFields } from './same-data';
import { useStableMoves } from './stable-moves';
import { type CardSource, cardFactsOf, cardSteelOf } from './steel-card-steels';
import type { SteelTapsDrawn } from './steel-drawn';
import { steelFeetOf } from './steel-feet-of';
import { steelRoofMoves } from './steel-roof-moves';
import type {
  SteelAskView,
  SteelFloorView,
  SteelPergolaView,
  SteelRibsView,
  SteelRoofsScreen,
} from './steel-roofs-view';
import { type SteelTapsShown, steelTapsAskedOf } from './steel-taps-drawn';
import type { SteelMakers } from './use-steel-makers';
import { useSteelTaps } from './use-steel-taps';

/**
 * The card's questions and the sheets of the steel chosen: what each question shows and starts at, the floor of one roof at a time, the legs that met a
 * thing, a pergola's head room and the rail-less points with no rib, with their acts.
 */

const NOT_ASKED = { view: null, shown: null } as const;

/**
 * The end clamps' bolts of a line's rows at any frame height, on the steel the card shows — or the
 * design's own, with nothing picked; `null` where no end clamp holds them.
 */
function clampBoltsOf(
  document: StudioDocument,
  source: CardSource,
  lines: readonly CardLine[],
  picks: SteelStepState['picks'],
  rows: readonly PanelRow[],
): SteelAskView['clampBolts'] {
  const steel = cardSteelOf(document, source, lines, picks, false);
  if (steel === null) return null;
  const { leadOf } = steelTablesOf(document, steel);
  const boltsAt = (mm: number) => endClampBoltsOf(steel, rows, mm, source.formats.steel, leadOf);
  return boltsAt(STEEL_PANEL_FRAME_START_MM).length === 0 ? null : boltsAt;
}

/**
 * A question the card asked, as its sheet shows it, and what it shows on its line's roofs of a tap
 * that answers it; both `null` with none.
 */
function askedOf(
  foot: SteelStepState['foot'],
  document: StudioDocument | null,
  source: CardSource,
  picks: SteelStepState['picks'],
): { readonly view: SteelAskView | null; readonly shown: SteelTapsShown | null } {
  if (foot?.kind !== 'ask' || document === null) return NOT_ASKED;
  const facts = source.formats.steel;
  const lines = cardLinesOf(document, cardFactsOf(source, document));
  const line = lines.find((each) => each.key === foot.line);
  const first = line?.roofs[0];
  if (line === undefined || first === undefined) return NOT_ASKED;
  const rows = document.panels?.rows.filter((row) => line.rows.includes(row.id)) ?? [];
  const spec = document.panels?.kinds.find((kind) => kind.id === rows[0]?.kind)?.spec;
  const floor = floorOn(document, line.roofIds[0] ?? '') ?? null;
  const starts = steelAskStartsOf(facts, line.material);
  const view: SteelAskView = {
    ...{ ask: foot.ask, line: line.key, material: line.material, floor, starts },
    roof: roofNameOf(document, first),
    clamp: { fromMm: spec?.clampFromMm ?? null, toMm: spec?.clampToMm ?? null },
    frameMm: spec?.frameMm ?? null,
    unusual: steelUnusualOf(floor, line.material, spec?.frameMm ?? null),
    clampBolts: foot.ask === 'frame_mm' ? clampBoltsOf(document, source, lines, picks, rows) : null,
    blocks: lineBlocked(line),
    shown: ribsShownOf(foot.ask, floor, starts),
  };
  return { view, shown: steelTapsAskedOf(foot.ask, line.roofIds) };
}

/** The rail-less points with no rib, and the slide of each row that lands the most. */
function ribsOf(answer: SteelAnswer | null) {
  let points = 0;
  let after = 0;
  let slideM = 0;
  const slides = new Map<string, number>();
  for (const table of answer?.made.rows ?? []) {
    for (const note of table.notes) {
      if (note.kind !== 'no_rib') continue;
      points += note.points;
      after += note.after;
      if (slideM === 0) slideM = note.slideM;
      for (const row of table.rows) slides.set(row, note.slideM);
    }
  }
  return { points, after, slideM, slides };
}

/**
 * The rows rail-less holds, and those a slide would move: the sheet reads their panel's clamp range and
 * their roofs' tapped rib from them, so it still reads both once *Fit to the ribs* leaves no point off.
 */
function raillessRows(
  document: StudioDocument,
  slides: ReadonlyMap<string, number>,
): ReadonlySet<string> {
  const frames = new Set(
    document.steel?.frames.flatMap((frame) => (frame.ready === 'railless' ? [frame.id] : [])),
  );
  const held = document.steel?.rows.flatMap((row) => (frames.has(row.frame) ? [row.row] : []));
  return new Set([...slides.keys(), ...(held ?? [])]);
}

export function useSteelRoofs(input: {
  readonly here: boolean;
  readonly state: SteelStepState;
  readonly dispatch: (event: SteelStepEvent) => void;
  readonly document: StudioDocument | null;
  readonly latest: () => StudioDocument | null;
  /** The design's history: an Undo or a Redo starts a run of taps again. */
  readonly history: { readonly current: History<StudioDocument> | null };
  /** The roofs as the 3D draws them: where a tap lands. */
  readonly scene: RoofScene;
  readonly editable: boolean;
  readonly source: CardSource;
  readonly makers: SteelMakers;
  /** The design's own steel as the maker made it; `null` while it is not in or the card stands. */
  readonly own: SteelAnswer | null;
  /** The same, the card shown over it or not. */
  readonly standing: SteelAnswer | null;
  /** Nothing stands over the bar: the legs' line may take the foot. */
  readonly atRest: boolean;
  readonly commitSteel: PanelsCommit;
  readonly commitPanels: PanelsCommit;
  readonly toStep: (step: StepInHand) => boolean;
}): {
  readonly roofs: SteelRoofsScreen;
  readonly open: boolean;
  /** What the floor keeps of the kind being tapped, on the 3D. */
  readonly taps: SteelTapsDrawn | null;
} {
  const { document, state, source, own } = input;
  const foot = input.here ? state.foot : null;
  const facts = source.formats.steel;
  const [floorPick, setFloorPick] = useState<string | null>(null);

  const { view: ask, shown: tapsShown } = useMemo(
    () => askedOf(foot, document, source, state.picks),
    [foot, document, source, state.picks],
  );

  const floor = useMemo((): SteelFloorView | null => {
    if (foot?.kind !== 'floor' || document === null) return null;
    const withPanels = new Set(document.panels?.rows.map((row) => row.on) ?? []);
    // Only roofs the floor asks something of: a slab's facts, a sheet's purlins and ribs, a seam roof's
    // seams, rafters.
    const roofs = document.roofs.flatMap((roof, index) => {
      const material = roofMaterialNow(roof);
      return withPanels.has(roof.id) && floorAsksOf(material).length > 0
        ? [{ id: roof.id, roof: roofNameOf(document, index), material }]
        : [];
    });
    const shown = roofs.find((roof) => roof.id === floorPick) ?? roofs[0];
    if (shown === undefined) return null;
    const said = floorOn(document, shown.id) ?? null;
    return {
      roofs,
      roof: shown.id,
      material: shown.material,
      asks: floorAsksOf(shown.material),
      floor: said,
      unusual: steelUnusualOf(said, shown.material, null),
      fallStart: facts.fallIn,
      starts: steelAskStartsOf(facts, shown.material),
    };
  }, [foot, document, floorPick, facts]);

  const feet = useSameData(
    input.atRest && input.editable && !state.feetSeen ? steelFeetOf(own, document) : null,
  );
  const ribsMade = useMemo(() => ribsOf(own), [own]);
  const steel = document?.steel;
  const pergolaFrame = steel?.frames.find((frame) => frame.pergola !== undefined);
  const pergolaRows = useMemo(() => {
    const id = pergolaFrame?.id;
    return new Set(steel?.rows.filter((row) => row.frame === id).map((row) => row.row) ?? []);
  }, [steel, pergolaFrame]);
  const headM = useMemo(() => {
    const lows = (own?.made.rows ?? [])
      .filter((table) => table.rows.some((row) => pergolaRows.has(row)))
      .flatMap((table) => (table.lowestM === null ? [] : [table.lowestM]));
    return lows.length === 0 ? null : Math.min(...lows);
  }, [own, pergolaRows]);
  // The subsidy's free height where the market asks one (India: 2.44 m), else head room (2.10 m).
  const askedM = source.formats.steel.shield
    ? (facts.rules.walkUnderFreeM ?? facts.rules.headRoomM)
    : facts.rules.headRoomM;
  const raiseM = headM === null ? null : raiseOf(headM, askedM);
  const pergola = useSameData(
    foot?.kind === 'pergola' && pergolaFrame?.pergola !== undefined
      ? ({
          spanM: pergolaFrame.pergola.spanM.metres,
          rain: pergolaFrame.pergola.rain,
          headM,
          askedM,
          raiseM: raiseM === null || raiseM <= 0 ? null : raiseM,
        } satisfies SteelPergolaView)
      : null,
  );
  const ribs = useMemo((): SteelRibsView | null => {
    if (foot?.kind !== 'ribs' || document === null) return null;
    const held = raillessRows(document, ribsMade.slides);
    const row = document.panels?.rows.find((one) => held.has(one.id));
    const spec = document.panels?.kinds.find((kind) => kind.id === row?.kind)?.spec;
    const from = spec?.clampFromMm ?? null;
    const to = spec?.clampToMm ?? null;
    const on = new Set(document.panels?.rows.flatMap((one) => (held.has(one.id) ? [one.on] : [])));
    const tapped = (roof: string) => {
      const floor = floorOn(document, roof);
      return floor?.ribAt !== undefined || floor?.lapAt !== undefined;
    };
    return {
      ribTapped: on.size > 0 && [...on].every(tapped),
      rangeMm: from === null || to === null ? null : to - from,
      points: ribsMade.points,
      after: ribsMade.after,
      slideM: ribsMade.slideM,
    };
  }, [foot, document, ribsMade]);

  const taps = useSteelTaps({
    ...{ foot, document, latest: input.latest, history: input.history, scene: input.scene },
    ...{ editable: input.editable, facts, commit: input.commitSteel, asked: tapsShown },
  });
  const moves = useStableMoves(
    steelRoofMoves({
      dispatch: input.dispatch,
      document: input.latest,
      source: () => source,
      commitSteel: input.commitSteel,
      commitPanels: input.commitPanels,
      toStep: input.toStep,
      makers: input.makers,
      askLine: foot?.kind === 'ask' ? foot.line : null,
      floorRoof: floor?.roof ?? null,
      setFloorRoof: setFloorPick,
      own: () => own,
      standing: () => input.standing,
      raise: () =>
        raiseM === null || raiseM <= 0 || headM === null
          ? null
          : { rows: pergolaRows, toM: lowOfRows(input.latest(), pergolaRows) + raiseM },
      slides: () => ribsMade.slides,
      taps,
    }),
  );
  const maker = useSameData(
    foot?.kind === 'maker'
      ? {
          ready: foot.ready,
          adding: input.makers.adding,
          failed: input.makers.failed,
          addable: input.makers.addable,
        }
      : null,
  );
  const more = useSameData({ pergola: pergolaFrame !== undefined, ribs: ribsMade.points > 0 });
  const roofs = useSameFields<SteelRoofsScreen>({
    ask,
    floor,
    maker,
    feet,
    pergola,
    ribs,
    tap: taps.view,
    more,
    moves,
  });
  const open =
    ask !== null || floor !== null || maker !== null || pergola !== null || ribs !== null;
  return { roofs, open, taps: taps.drawn };
}

/** The lowest low edge of some rows, where they stand now. */
function lowOfRows(document: StudioDocument | null, rows: ReadonlySet<string>): number {
  const lows = (document?.panels?.rows ?? []).filter((row) => rows.has(row.id));
  return lows.length === 0 ? 0 : Math.min(...lows.map((row) => row.low.metres));
}
