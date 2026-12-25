import { MM_PER_M } from '../format/measurement';
import type { SteelMarketFacts } from '../format/steel-facts';
import type { SteelCable, SteelFrame, SteelFrameId, SteelInRoof, SteelRailless } from './steel';
import { heightBandOf, OWN_SIZES_SOURCE, readyFrameOf, type SteelGround } from './steel-ready';
import type { RoofFrame } from './steel-ready-words';

/**
 * The ready frames of a sloped roof and the four more frames, from the market's facts:
 * rails of the market's aluminium section on the roof's own feet, at its hook or rail-foot spacing —
 * the same in the edge strip until a rail maker's table names its own; a pergola on the walk-under
 * sizes of its height. A cable frame and an in-roof kit come with the maker the company typed.
 */

const SYSTEM = { setBy: 'system' } as const;
/** A pergola's posts at most this far apart, and its panels' overhang past them (ours, confirm). */
const PERGOLA_SPAN_M = 4;
const PERGOLA_OVERHANG_M = 0.8;
/** A pergola stands this much over the free height it keeps, where its height is not given. */
const PERGOLA_OVER_M = 0.5;
/** A rail-less bracket's start: S-5!'s Protea Bracket brochure; its height ours, confirm. */
export const RAILLESS_START: SteelRailless = {
  heightMm: { value: 70, ...SYSTEM },
  screws: { rib: 4, crown: 4, seam: 0 },
  ribMostMm: { value: 76, ...SYSTEM },
  sheetLeastMm: { value: 0.5, ...SYSTEM },
  seamNm: null,
  parts: [],
};
/** Frames whose rails stand on hooks, flashed feet or seam clamps take the hook spacing. */
const AT_HOOKS: ReadonlySet<string> = new Set(['hook', 'flashed', 'clamp']);

/**
 * A roof frame's rail supports apart at the start: the rule's hook spacing for a frame on hooks, flashed
 * feet or seam clamps, else its rail-foot spacing over the purlins.
 */
export const railStartM = (ready: string, rules: SteelMarketFacts['rules']): number =>
  AT_HOOKS.has(ready) ? rules.hookM : rules.railFootM;

/** The frame of a pergola: the walk-under frame's sizes for its height, its span and overhang. */
function pergolaOf(
  facts: SteelMarketFacts,
  id: SteelFrameId,
  lowM: number,
  ground: SteelGround | undefined,
): SteelFrame | null {
  const base = readyFrameOf('channel', facts, 'walk_under', heightBandOf(facts, lowM), id, ground);
  if (base === null) return null;
  const metres = (value: number) => ({ metres: value, ...SYSTEM });
  return {
    ...base,
    ready: 'pergola',
    limits: { source: OWN_SIZES_SOURCE, windMs: null },
    spanM: metres(PERGOLA_SPAN_M),
    pergola: {
      spanM: metres(PERGOLA_SPAN_M),
      overhangM: metres(PERGOLA_OVERHANG_M),
      rain: 'gaps',
      beams: null,
    },
  };
}

/** A ready frame of a sloped roof or one of the four more frames; `null` where the pack lacks a size. */
export function roofFrameOf(
  ready: RoofFrame,
  facts: SteelMarketFacts,
  id: SteelFrameId,
  kits: {
    readonly cable?: SteelCable;
    readonly inRoof?: SteelInRoof;
    readonly lowM?: number;
    readonly ground?: SteelGround;
  } = {},
): SteelFrame | null {
  if (ready === 'pergola')
    return pergolaOf(facts, id, kits.lowM ?? facts.rules.headRoomM + PERGOLA_OVER_M, kits.ground);
  const base = readyFrameOf('channel', facts, 'flat_on', 0, id);
  const key = ready === 'short_rail' ? 'rail60' : 'rail36x48';
  const section = facts.sections.find((one) => one.key === key);
  if (base === null || section === undefined) return null;
  const { shape, h, b, t, kgM, mat, grade } = section;
  const everyM = railStartM(ready, facts.rules);
  return {
    ...base,
    ready,
    limits: { source: OWN_SIZES_SOURCE, windMs: null, edgeStrip: false },
    parts: {
      leg: null,
      rafter: null,
      purlin: null,
      brace: null,
      rail: { shape, h, b, t, kgM, mat, grade, ...SYSTEM },
    },
    spanM: { metres: everyM, ...SYSTEM },
    foot: { ...base.foot, kind: 'roof' },
    rail: { everyM: { metres: everyM, ...SYSTEM }, edgeM: null },
    runM: { metres: facts.heatGap.aluminiumM, ...SYSTEM },
    shield: false,
    ...(ready === 'railless' ? { railless: RAILLESS_START } : {}),
    ...(ready === 'cable' && kits.cable !== undefined ? { cable: kits.cable } : {}),
    ...(ready === 'in_roof' && kits.inRoof !== undefined ? { inRoof: kits.inRoof } : {}),
  };
}

/**
 * The low edge a frame asks of its rows: a rail-less bracket's or an in-roof kit's own; `null`: its
 * hold's own (`lowOf`), which a row leaving rail-less or in-roof gets back.
 */
export function frameLowM(frame: Pick<SteelFrame, 'ready' | 'railless' | 'inRoof'>): number | null {
  if (frame.ready === 'railless' && frame.railless !== undefined)
    return frame.railless.heightMm.value / MM_PER_M;
  if (frame.ready === 'in_roof' && frame.inRoof !== undefined)
    return frame.inRoof.lowMm.value / MM_PER_M;
  return null;
}
