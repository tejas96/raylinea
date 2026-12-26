import {
  type CardLine,
  cardLinesOf,
  floorOn,
  lineBlocked,
  type PanelRow,
  type ReadyAsk,
  ribsShownOf,
  roofNameOf,
  STEEL_PANEL_FRAME_START_MM,
  type SteelStepState,
  type StudioDocument,
  steelAskStartsOf,
  steelUnusualOf,
} from '@raylinea/domain';
import { endClampBoltsOf, steelTablesOf } from '@raylinea/domain/studio-kernel';
import { type CardSource, cardFactsOf, cardSteelOf } from './steel-card-steels';
import type { SteelAskView } from './steel-roofs-view';
import { type SteelTapsShown, steelTapsAskedOf } from './steel-taps-drawn';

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

/** The questions about the panel itself: their answer is said of no roof. */
const OF_PANEL: ReadonlySet<ReadyAsk> = new Set(['frame_mm', 'clamp_range']);

/** The roofs a question's answer is said of, by name; none in a design of one roof. */
const roofsAsked = (document: StudioDocument, ask: ReadyAsk, line: CardLine) =>
  document.roofs.length < 2 || OF_PANEL.has(ask)
    ? []
    : line.roofs.flatMap((at) => roofNameOf(document, at) ?? []);

/**
 * A question the card asked, as its sheet shows it, and what it shows on its line's roofs of a tap
 * that answers it; both `null` with none.
 */
export function steelAskOf(
  foot: SteelStepState['foot'],
  document: StudioDocument | null,
  source: CardSource,
  picks: SteelStepState['picks'],
): { readonly view: SteelAskView | null; readonly shown: SteelTapsShown | null } {
  if (foot?.kind !== 'ask' || document === null) return NOT_ASKED;
  const facts = source.formats.steel;
  const lines = cardLinesOf(document, cardFactsOf(source, document));
  const line = lines.find((each) => each.key === foot.line);
  if (line === undefined || line.roofs.length === 0) return NOT_ASKED;
  const rows = document.panels?.rows.filter((row) => line.rows.includes(row.id)) ?? [];
  const spec = document.panels?.kinds.find((kind) => kind.id === rows[0]?.kind)?.spec;
  const floor = floorOn(document, line.roofIds[0] ?? '') ?? null;
  const starts = steelAskStartsOf(facts, line.material);
  const view: SteelAskView = {
    ...{ ask: foot.ask, line: line.key, material: line.material, floor, starts },
    roofs: roofsAsked(document, foot.ask, line),
    clamp: {
      fromMm: spec?.clampFromMm ?? null,
      toMm: spec?.clampToMm ?? null,
      middleMm: spec?.lengthMm == null ? null : spec.lengthMm / 2,
    },
    frameMm: spec?.frameMm ?? null,
    unusual: steelUnusualOf(floor, line.material, spec?.frameMm ?? null),
    clampBolts: foot.ask === 'frame_mm' ? clampBoltsOf(document, source, lines, picks, rows) : null,
    blocks: lineBlocked(line),
    shown: ribsShownOf(foot.ask, floor, starts),
  };
  return { view, shown: steelTapsAskedOf(foot.ask, line.roofIds) };
}
