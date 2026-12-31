import { contactSymbol, fuseSymbol, leakSymbol } from './drawing-contacts';
import type { LinePart } from './drawing-electric';
import type { SymbolName } from './drawing-electric-words';
import type { LineFactsAsk } from './drawing-line-facts';
import type { DrawingMark } from './drawing-marks';
import type { PartCounted } from './drawing-parts';
import { marksAt, type Room } from './drawing-pen';
import {
  batterySymbol,
  converterSymbol,
  earthSymbol,
  meterSymbol,
  panelSymbol,
  strokeAcross,
  surgeSymbol,
  wire,
} from './drawing-symbols';
import type { LegendRow } from './drawing-tables';
import type { DrawingWords } from './drawing-words';
import { overLoadOf } from './wiring-faults';
import type { WiringRules } from './wiring-lengths';

/** The legend and the notes of the single line diagram: only of what stands on it. */

/** Each sign in its own millimetres, round the middle of its line, with how high it stands. */
const SIGNS: Readonly<
  Record<SymbolName, { readonly h: number; readonly drawn: readonly DrawingMark[] }>
> = {
  panel: { h: 8, drawn: panelSymbol([0, 0]) },
  isolator: { h: 9, drawn: contactSymbol([0, 0], 'isolator') },
  breaker: { h: 9, drawn: contactSymbol([0, 0], 'breaker') },
  fuse: { h: 8, drawn: fuseSymbol([0, 0]) },
  rccb: { h: 11.5, drawn: leakSymbol([0, 0], false) },
  relay: { h: 11.5, drawn: leakSymbol([0, 0], true) },
  surge: { h: 10.2, drawn: surgeSymbol([0, 0]) },
  earth: { h: 5, drawn: earthSymbol([0, 0.6]) },
  meter: { h: 8, drawn: meterSymbol([0, 0]) },
  battery: { h: 6, drawn: [batterySymbol([0, 3])] },
  optimiser: { h: 7, drawn: converterSymbol({ x: -4.5, y: 0, w: 9, h: 7 }, 'dc', 'dc') },
  small: { h: 7, drawn: converterSymbol({ x: -4.5, y: 0, w: 9, h: 7 }, 'dc', 'ac') },
  several: { h: 6, drawn: [wire(0, 0, 6), strokeAcross([0, 3])] },
};

/** The signs a part stands with; an inverter has its name in its own box. */
function signsOf(part: LinePart): readonly SymbolName[] {
  switch (part.is) {
    case 'combiner':
      return ['fuse', 'isolator', 'surge'];
    case 'fuse':
    case 'battery_fuse':
      return ['fuse'];
    case 'dc_isolator':
    case 'door_isolator':
    case 'ac_isolator':
      return ['isolator'];
    case 'dc_surge':
    case 'ac_surge':
      return ['surge'];
    case 'breaker':
      return ['breaker'];
    case 'leak':
      return [part.guard];
    case 'case':
      if (part.kind === 'controller') return [];
      return [part.kind === 'solar_meter' ? 'meter' : 'isolator'];
    case 'net_meter':
      return ['meter'];
    case 'inverter':
      return ['earth'];
    default:
      return [part.is];
  }
}

const drawnIn =
  (name: SymbolName) =>
  ({ x, y, w, h }: Room): readonly DrawingMark[] => {
    const sign = SIGNS[name];
    const scale = Math.min(1, (h + 1.4) / sign.h);
    return marksAt(sign.drawn, { x: x + w / 2, y: y + (h - sign.h * scale) / 2, scale });
  };

/** `together`: some lines of the diagram stand for several. `strings`: panels stand on it. */
export function lineLegend(
  parts: readonly PartCounted[],
  { together, strings }: { readonly together: boolean; readonly strings: boolean },
  { electric }: DrawingWords,
): readonly LegendRow[] {
  const used = new Set<SymbolName>([
    ...(strings ? (['panel'] as const) : []),
    ...parts.flatMap(({ part }) => signsOf(part)),
    ...(together ? (['several'] as const) : []),
  ]);
  return (Object.keys(SIGNS) as SymbolName[])
    .filter((name) => used.has(name))
    .map((name) => ({ says: electric.lists.symbols[name], drawn: drawnIn(name) }));
}

/** How many strings stand on one input at the most; `null`: one needs a fuse, it is not known of all, or none is on an input. */
function unfusedOn({ read, worked }: LineFactsAsk['wired']): number | null {
  const onBox = read.strings.filter(({ box }) => box !== null);
  const known = worked.strings.length === read.strings.length;
  if (onBox.length === 0 || !known || worked.strings.some(({ needsFuse }) => needsFuse))
    return null;
  return Math.max(...onBox.map(({ twins }) => twins.length));
}

export function lineNotes(
  ask: LineFactsAsk,
  parts: readonly PartCounted[],
  { electric }: DrawingWords,
): readonly string[] {
  const { wired, document, site } = ask;
  const { read, wiring, worked, cables, facts } = wired;
  const { notes } = electric;
  const grid = wiring.grid !== 'none';
  const unfused = parts.some(({ part }) => part.is === 'combiner') ? null : unfusedOn(wired);
  const inside = read.boxes.some(({ spec }) =>
    [spec?.surgeDc, spec?.surgeAc].some((type) => type != null && type !== 'none'),
  );
  const rules: WiringRules = { facts, bandPercent: null };
  const over = grid ? overLoadOf({ read, document, rules }, site.sanctionedLoadKw) : null;
  return [
    ...(over === null ? [] : [notes.load]),
    ...(unfused === null ? [] : [notes.noFuse(unfused)]),
    ...(grid && (wiring.batteries ?? []).length === 0 ? [notes.stops] : []),
    ...(worked.rod ? [notes.lightning] : []),
    ...(inside ? [notes.inside] : []),
    ...(parts.some(({ part }) => part.is === 'leak' && part.guard === 'rccb') ? [notes.leak] : []),
    ...(parts.some(({ part }) => part.is === 'dc_isolator') ? [notes.dcBox] : []),
    ...(cables.earth.pits.length === 0
      ? []
      : [notes.earth(cables.earth.pits.map((pit) => pit.of))]),
    ...(cables.earth.lost === 0 ? [] : [electric.cable.noEarth(cables.earth.lost)]),
    notes.checked,
  ];
}
