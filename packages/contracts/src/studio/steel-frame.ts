import {
  isSteelPurlinCount,
  PERGOLA_RAINS,
  STEEL_ANCHOR_GAP_MM,
  STEEL_BALLAST_COUNT,
  STEEL_BALLAST_KG,
  STEEL_BAR_M,
  STEEL_BRACES_WORDS,
  STEEL_CABLE_MOST_DEG,
  STEEL_CLAMP_SHARE,
  STEEL_COATS,
  STEEL_END_M,
  STEEL_END_SHARE,
  STEEL_FRAME_PARTS,
  STEEL_GRADE_MAX,
  STEEL_HOLDS,
  STEEL_IN_ROOF_EDGE_MM,
  STEEL_IN_ROOF_JOIN_MM,
  STEEL_IN_ROOF_LEAST_DEG,
  STEEL_IN_ROOF_LOW_MM,
  STEEL_IN_ROOF_PANEL_MM,
  STEEL_KEPT_JOINTS,
  STEEL_KG_M2,
  STEEL_LIMIT_M,
  STEEL_LIMIT_TILT_DEG,
  STEEL_LIMIT_WIND_MS,
  STEEL_PERGOLA_OVERHANG_M,
  STEEL_PERGOLA_SPAN_M,
  STEEL_RAIL_EVERY_M,
  STEEL_RAILLESS_HEIGHT_MM,
  STEEL_RAILLESS_RIB_MOST_MM,
  STEEL_RAILLESS_SCREWS,
  STEEL_RAILLESS_SHEET_LEAST_MM,
  type STEEL_READY,
  STEEL_RULE,
  STEEL_RULE_COUNT,
  STEEL_RULE_MM,
  STEEL_RUN_M,
  STEEL_SAW_MM,
  STEEL_SEAM_NM,
  STEEL_SLOT_LONG_MM,
  STEEL_SLOT_WIDE_MM,
  STEEL_SOURCE_MAX,
  STEEL_SPAN_M,
  STEEL_ZINC_UM,
  type SteelCable,
  type SteelFrame,
  type SteelInRoof,
  type SteelKeptJoint,
  type SteelLimits,
  type SteelRailless,
  type SteelRules,
  type SteelSlots,
} from '@raylinea/domain';
import { z } from 'zod';
import { uuidSchema } from '../common';
import { storedName } from './roof';
import {
  issueAt,
  type KeysNamed,
  makerPartsSchema,
  setNumber,
  setRange,
  setShare,
  steelBoltSchema,
  steelFootSchema,
  steelFrameId,
  steelName,
  steelSizeSchema,
  wholeWithin,
  within,
} from './steel-shared';

/**
 * A frame of a design's steel on the wire (domain's `SteelFrame`). Every reader takes
 * the steel one release before any studio writes it (`CLAUDE.md` §8). As in the panels
 * (`panels.ts`), a key this release does not know is kept and sent back (`.passthrough()`), and the
 * shared values (`steel-shared.ts`, read from here too) stay strict. Each domain type's keys are named
 * by its schema, checked as the code compiles (`KeysNamed`).
 */

export {
  issueAt,
  type KeysNamed,
  makerPartsSchema,
  partId,
  pergolaId,
  setNumber,
  setRange,
  steelBoltSchema,
  steelFootSchema,
  steelFrameId,
  steelName,
  steelSizeSchema,
  walkId,
  wholeWithin,
  within,
} from './steel-shared';

const limitM = within(STEEL_LIMIT_M).optional();
const limitsShape = {
  source: z.string().min(1).max(STEEL_SOURCE_MAX),
  windMs: within(STEEL_LIMIT_WIND_MS).nullable(),
  lowM: limitM,
  spanM: limitM,
  panelLongM: limitM,
  tiltDeg: within(STEEL_LIMIT_TILT_DEG).optional(),
  houseM: limitM,
  ground: z.string().min(1).max(STEEL_GRADE_MAX).optional(),
  edgeStrip: z.boolean().optional(),
};
/** What a frame's own source names (`SteelLimits`): a company's frame is signed up to these. */
export const steelLimitsSchema = z.object(limitsShape).passthrough();

const screws = wholeWithin(STEEL_RAILLESS_SCREWS);
const kitPanel = within(STEEL_IN_ROOF_PANEL_MM);
const rule = within(STEEL_RULE);
/** A slotted hole: its width and its length. */
const slot = z.tuple([within(STEEL_SLOT_WIDE_MM), within(STEEL_SLOT_LONG_MM)]);

/** Each of these, by its key: every one is named. */
const each = <Key extends string, Item extends z.ZodTypeAny>(keys: readonly Key[], item: Item) =>
  z.object(Object.fromEntries(keys.map((key) => [key, item])) as Record<Key, Item>).passthrough();

const raillessShape = {
  heightMm: setNumber(STEEL_RAILLESS_HEIGHT_MM),
  screws: z.object({ rib: screws, crown: screws, seam: screws }).passthrough(),
  ribMostMm: setNumber(STEEL_RAILLESS_RIB_MOST_MM),
  sheetLeastMm: setNumber(STEEL_RAILLESS_SHEET_LEAST_MM),
  seamNm: setNumber(STEEL_SEAM_NM).nullable(),
  parts: makerPartsSchema,
};
const cableShape = {
  maker: steelName,
  mostDeg: setNumber(STEEL_CABLE_MOST_DEG),
  kgM2: setNumber(STEEL_KG_M2),
  anchorGapMm: setNumber(STEEL_ANCHOR_GAP_MM),
  parts: makerPartsSchema,
};
const inRoofShape = {
  maker: steelName,
  leastDeg: setNumber(STEEL_IN_ROOF_LEAST_DEG),
  edgeMm: setNumber(STEEL_IN_ROOF_EDGE_MM),
  joinMm: setNumber(STEEL_IN_ROOF_JOIN_MM),
  panelMm: z
    .object({ long: z.tuple([kitPanel, kitPanel]), short: z.tuple([kitPanel, kitPanel]) })
    .passthrough(),
  lowMm: setNumber(STEEL_IN_ROOF_LOW_MM),
  parts: makerPartsSchema,
};
const pergolaShape = {
  spanM: setRange(STEEL_PERGOLA_SPAN_M),
  overhangM: setRange(STEEL_PERGOLA_OVERHANG_M),
  rain: z.enum(PERGOLA_RAINS),
  beams: steelSizeSchema.nullable(),
};
const rulesShape = {
  rafterSpanM: rule,
  rafterPastM: rule,
  sagRodM: rule,
  braceFromM: rule,
  braceEvery: wholeWithin(STEEL_RULE_COUNT),
  splitGapM: rule,
  hookM: rule,
  railFootM: rule,
  kneeM: rule,
  sawRestMm: within(STEEL_RULE_MM),
  headRoomM: rule,
  lowEdgeM: rule,
  // Read from this release; a frame saved before them has none.
  footClearM: rule.optional(),
  endShareMost: within(STEEL_END_SHARE).optional(),
  pieceLeastM: rule.optional(),
  walkUnderFreeM: rule.nullable().optional(),
};
const slotsShape = { legMm: slot, cleatMm: slot };

export const steelFrameSchema = z
  .object({
    id: steelFrameId,
    ready: storedName,
    railless: z.object(raillessShape).passthrough().optional(),
    cable: z.object(cableShape).passthrough().optional(),
    inRoof: z.object(inRoofShape).passthrough().optional(),
    pergola: z.object(pergolaShape).passthrough().optional(),
    own: uuidSchema.optional(),
    name: steelName.optional(),
    limits: steelLimitsSchema,
    hold: z.enum(STEEL_HOLDS),
    parts: each(STEEL_FRAME_PARTS, steelSizeSchema.nullable()),
    spanM: setRange(STEEL_SPAN_M),
    endShare: setShare(STEEL_END_SHARE),
    endM: setRange(STEEL_END_M).optional(),
    purlins: z.number().refine(isSteelPurlinCount, 'A tier stands on 2, 3 or 4 purlins.'),
    // Read from this release; absent: the maker's own rule for the braces.
    braces: z.enum(STEEL_BRACES_WORDS).optional(),
    clampShare: setShare(STEEL_CLAMP_SHARE),
    shield: z.boolean(),
    foot: steelFootSchema,
    ballast: z
      .object({ kgEach: setNumber(STEEL_BALLAST_KG), count: wholeWithin(STEEL_BALLAST_COUNT) })
      .passthrough()
      .nullable(),
    rail: z
      .object({
        everyM: setRange(STEEL_RAIL_EVERY_M),
        edgeM: setRange(STEEL_RAIL_EVERY_M).nullable(),
      })
      .passthrough()
      .nullable(),
    slots: z.object(slotsShape).passthrough(),
    bolts: each<SteelKeptJoint, typeof steelBoltSchema>(STEEL_KEPT_JOINTS, steelBoltSchema),
    rules: z.object(rulesShape).passthrough(),
    coat: z.enum(STEEL_COATS),
    zincUm: within(STEEL_ZINC_UM).nullable(),
    barM: setRange(STEEL_BAR_M),
    // Read from this release; absent: a whole bar is carried up.
    carryM: setRange(STEEL_BAR_M).optional(),
    sawMm: within(STEEL_SAW_MM),
    runM: setRange(STEEL_RUN_M),
  })
  .passthrough();

/**
 * The block a frame of each ready name carries (`ready: 'cable'` carries `cable`). A name this
 * release does not know is not checked: it may be a later studio's frame.
 */
const READY_BLOCKS = {
  railless: 'railless',
  cable: 'cable',
  in_roof: 'inRoof',
  pergola: 'pergola',
  own: 'own',
} as const satisfies Partial<Record<(typeof STEEL_READY)[number], keyof SteelFrame>>;
const hasBlock = (ready: string): ready is keyof typeof READY_BLOCKS => ready in READY_BLOCKS;

/**
 * An issue for a frame that lacks the block its ready name asks, at `path`. It reads only the ready
 * name and the blocks, so a company's frame, which has no `id`, is checked too.
 */
export function readyBlockChecked(
  frame: Pick<
    z.output<typeof steelFrameSchema>,
    'ready' | (typeof READY_BLOCKS)[keyof typeof READY_BLOCKS]
  >,
  ctx: z.RefinementCtx,
  path: (string | number)[],
): void {
  if (!hasBlock(frame.ready)) return;
  const block = READY_BLOCKS[frame.ready];
  if (frame[block] === undefined) {
    issueAt(ctx, [...path, block], `A frame of ${frame.ready} carries its ${block}.`);
  }
}

/* A key a domain type gains and its schema does not name would travel unchecked: it fails here. */
const EVERY_FRAME_KEY_NAMED: [
  KeysNamed<SteelFrame, typeof steelFrameSchema.shape>,
  KeysNamed<SteelLimits, typeof limitsShape>,
  KeysNamed<SteelRailless, typeof raillessShape>,
  KeysNamed<SteelCable, typeof cableShape>,
  KeysNamed<SteelInRoof, typeof inRoofShape>,
  KeysNamed<NonNullable<SteelFrame['pergola']>, typeof pergolaShape>,
  KeysNamed<SteelRules, typeof rulesShape>,
  KeysNamed<SteelSlots, typeof slotsShape>,
] = [true, true, true, true, true, true, true, true];
void EVERY_FRAME_KEY_NAMED;
