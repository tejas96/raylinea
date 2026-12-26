import {
  type GroundPoint,
  PANEL_LINE_MAX_M,
  PANEL_ROD_LEAST_M,
  PANEL_ROD_MAX_M,
  PANEL_ROD_SLIDE_M,
  type PanelMarketFacts,
  panelsOf,
  rodOverOf,
  roofArea,
  type SafetyItem,
  type StudioDocument,
} from '@raylinea/domain';
import type { SafetyItemView } from './panels-safety-view';

/** The one of Safety and free space that is picked, as its card shows it. */

/** A slider's ends, in metres. */
const ROD = { min: PANEL_ROD_LEAST_M, max: PANEL_ROD_SLIDE_M, step: 0.5 } as const;
const LINE = { max: 2, step: 0.05 } as const;
const LIFELINE_MIN_M = 0.5;

export const lengthOf = ({ from, to }: { readonly from: GroundPoint; readonly to: GroundPoint }) =>
  Math.hypot(to.east - from.east, to.north - from.north);

/** The picked one as its card shows it; `null` once it is gone. */
export function safetyItemOf(
  item: SafetyItem,
  document: StudioDocument,
  panel: PanelMarketFacts,
  held: number | null,
  rodOverM: number | null,
): SafetyItemView | null {
  const { safety, keepFree } = panelsOf(document);
  const none = { item, height: null, metres: null, areaM2: null, over: null };
  if (item.kind === 'area') {
    const area = keepFree.find(({ id }) => id === item.id);
    return area === undefined ? null : { ...none, areaM2: roofArea(area.corners) };
  }
  if (item.kind === 'rod') {
    const rod = safety.rods.find(({ id }) => id === item.id);
    if (rod === undefined) return null;
    const { min, max, step } = ROD;
    const value = held ?? rod.height.metres;
    const height = { value, min, max: Math.max(max, value), step, mostM: PANEL_ROD_MAX_M };
    const over = rodOverM === null ? null : rodOverM + value - rod.height.metres;
    return { ...none, over: rodOverOf(over), height };
  }
  const line = safety.lines.find(({ id }) => id === item.id);
  if (line === undefined) return null;
  const value = held ?? line.height?.metres ?? panel.fallWallM;
  const min = item.kind === 'rail' ? panel.fallWallM : LIFELINE_MIN_M;
  const height = { value, min: Math.min(min, value), max: Math.max(LINE.max, value) };
  return {
    ...none,
    height: { ...height, step: LINE.step, mostM: PANEL_LINE_MAX_M },
    metres: lengthOf(line),
  };
}
