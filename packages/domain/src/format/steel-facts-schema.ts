import { z } from 'zod';
import { packLabel } from '../market/stored-values';
import {
  BOLT_FINISHES,
  isBoltSize,
  STEEL_COATS,
  STEEL_FACT_GROUPS,
  STEEL_FIXINGS,
  STEEL_KEPT_JOINTS,
  STEEL_MATS,
  type SteelFactGroup,
} from './steel-facts';
import { STEEL_FACTS_DEFAULT as D } from './steel-facts-values';
import { steelFixingFactsSchema } from './steel-fixing-facts';
import { steelJointFactsSchema } from './steel-joint-facts';
import {
  STEEL_ABOVE_SOIL_MM,
  STEEL_BAR_M,
  STEEL_BOLT_COUNT,
  STEEL_BOLT_LONG_MM,
  STEEL_BOLT_TORQUE_NM,
  STEEL_CLAMP_SHARE,
  STEEL_END_SHARE,
  STEEL_FALL_IN,
  STEEL_FOOT_HIGH_MM,
  STEEL_FOOT_SIZE_MM,
  STEEL_GRADE_MAX,
  STEEL_KG_M,
  STEEL_LIMIT_WIND_MS,
  STEEL_LIP_MM,
  STEEL_PLATE_SIDE_MM,
  STEEL_PLATE_THICK_MM,
  STEEL_RULE,
  STEEL_RULE_COUNT,
  STEEL_RULE_MM,
  STEEL_RUN_M,
  STEEL_SAW_MM,
  STEEL_SIDE_MM,
  STEEL_SLOT_LONG_MM,
  STEEL_SLOT_WIDE_MM,
  STEEL_SOURCE_MAX,
  STEEL_SPAN_M,
  STEEL_THICK_MM,
  STEEL_TIE_BAR_MM,
  STEEL_TIE_BARS,
  STEEL_TIE_DEEP_MM,
  STEEL_USE_DAYS,
  STEEL_USE_HOURS,
  STEEL_WALK_WIDTH_M,
  STEEL_ZINC_UM,
  type SteelRange,
} from './steel-ranges';
import { walkwayBuildOf, walkwayRuleSchema } from './walkway-build-schema';

/**
 * `pack.formats.steel` as a row stores it. Each field a row may leave out reads the
 * code's value (`steel-facts-values.ts`), field by field, so a pack stored before the steel facts
 * opens with them all, and one stored before a later field opens with that one. A value a frame
 * copies is bounded by the range the design's schema holds it to, so a pack never
 * hands a design a number its save would refuse (`steel-ranges.ts`).
 */

/** A field a row may leave out: it reads the code's start. A stored `null` stays `null`. */
const orStart = <Schema extends z.ZodTypeAny, Start>(schema: Schema, start: Start) =>
  schema
    .optional()
    .transform((value: z.output<Schema> | undefined) => (value === undefined ? start : value));

/** A number within a range a frame shares with the pack. */
const within = (range: SteelRange) => z.number().min(range.min).max(range.max);
const whole = (range: SteelRange) => within(range).int();

// Numbers no frame copies: bounded here alone.
const metres = z.number().min(0).max(20);
const mm = z.number().min(0).max(5_000);
const count = z.number().int().min(0).max(100);
const share = z.number().min(0).max(1);
const text = z.string().min(1).max(200);
const source = z.string().min(1).max(400);
/** An edge strip is never wider than this many times the walls' height (EN 1991-1-4 takes 0.2, IS 875 1). */
const EDGE_HEIGHT_SHARE_MAX = 5;
const sectionKey = z.string().min(1).max(40);

/** A base plate's two sides and its thickness; a bare plate is also the foot it makes. */
const plateBox = z.tuple([
  within(STEEL_PLATE_SIDE_MM),
  within(STEEL_PLATE_SIDE_MM),
  within(STEEL_PLATE_THICK_MM),
]);
/** A block's two sides and its height. */
const footBox = z.tuple([
  within(STEEL_FOOT_SIZE_MM),
  within(STEEL_FOOT_SIZE_MM),
  within(STEEL_FOOT_HIGH_MM),
]);
const slot = z.tuple([within(STEEL_SLOT_WIDE_MM), within(STEEL_SLOT_LONG_MM)]);

const section = z.object({
  key: sectionKey,
  shape: z.string().regex(/^[a-z][a-z0-9_]{0,39}$/),
  h: within(STEEL_SIDE_MM),
  b: within(STEEL_SIDE_MM),
  t: within(STEEL_THICK_MM),
  lip: within(STEEL_LIP_MM).optional(),
  kgM: within(STEEL_KG_M),
  mat: z.enum(STEEL_MATS),
  grade: z.string().min(1).max(STEEL_GRADE_MAX),
  source,
});

const band = z.object({
  upToM: metres.nullable(),
  leg: sectionKey,
  rafter: sectionKey,
  purlin: sectionKey,
  brace: sectionKey,
  plateMm: within(STEEL_PLATE_THICK_MM),
});
const BAND_PARTS = ['leg', 'rafter', 'purlin', 'brace'] as const;

const boltSize = z.number().refine(isBoltSize, 'A bolt size the steel knows.');
const bolt = z.object({
  d: boltSize,
  long: within(STEEL_BOLT_LONG_MM),
  n: whole(STEEL_BOLT_COUNT),
  finish: z.enum(BOLT_FINISHES),
});

/** One item for each key: every key names one (a bolt for each joint, a size for each fixing). */
const eachOf = <Key extends string, Item extends z.ZodTypeAny>(keys: readonly Key[], item: Item) =>
  z.object(Object.fromEntries(keys.map((key) => [key, item])) as Record<Key, Item>);

const rule = within(STEEL_RULE);
const rules = z.object({
  rafterSpanM: rule,
  rafterPastM: rule,
  sagRodM: rule,
  braceFromM: rule,
  braceEvery: whole(STEEL_RULE_COUNT),
  splitGapM: rule,
  hookM: rule,
  railFootM: rule,
  kneeM: rule,
  sawRestMm: within(STEEL_RULE_MM),
  headRoomM: rule,
  lowEdgeM: rule,
  footClearM: orStart(rule, D.rules.footClearM),
  endShareMost: orStart(within(STEEL_END_SHARE), D.rules.endShareMost),
  pieceLeastM: orStart(rule, D.rules.pieceLeastM),
  walkUnderFreeM: orStart(rule.nullable(), D.rules.walkUnderFreeM),
});

const foot = z.object({
  block: orStart(z.object({ sizeMm: footBox, concrete: z.string() }), D.foot.block),
  tiedBars: orStart(
    z.object({
      n: whole(STEEL_TIE_BARS),
      dMm: within(STEEL_TIE_BAR_MM),
      deepMm: within(STEEL_TIE_DEEP_MM),
    }),
    D.foot.tiedBars,
  ),
  raisedAboveSoilMm: orStart(within(STEEL_ABOVE_SOIL_MM), D.foot.raisedAboveSoilMm),
  bolt: orStart(z.object({ plateMm: plateBox, tallPlateMm: plateBox, anchor: bolt }), D.foot.bolt),
  slabDepthShare: orStart(share, D.foot.slabDepthShare),
  blocksMm: orStart(z.array(footBox).min(1), D.foot.blocksMm),
  cureDays: orStart(count, D.foot.cureDays),
});

/** A source for each group that carries none of its own, each read by itself. */
const sourceOf = (group: SteelFactGroup) => orStart(source, D.sources[group]);
const sources = z.object(
  Object.fromEntries(STEEL_FACT_GROUPS.map((group) => [group, sourceOf(group)])) as Record<
    SteelFactGroup,
    ReturnType<typeof sourceOf>
  >,
);

const issue = (ctx: z.RefinementCtx, path: (string | number)[], message: string) =>
  ctx.addIssue({ code: z.ZodIssueCode.custom, path, message });

export const STEEL_FACTS_SCHEMA = z
  .object({
    sections: orStart(z.array(section).min(1), D.sections),
    bands: orStart(z.array(band).min(1), D.bands),
    bandsSource: orStart(z.string().min(1).max(STEEL_SOURCE_MAX).nullable(), D.bandsSource),
    spanM: orStart(
      z.object({ low: within(STEEL_SPAN_M), walkUnder: within(STEEL_SPAN_M) }),
      D.spanM,
    ),
    sagRodMm: orStart(mm, D.sagRodMm),
    endShare: orStart(z.object({ start: within(STEEL_END_SHARE) }), D.endShare),
    clamp: orStart(
      z.object({
        share: within(STEEL_CLAMP_SHARE),
        slackMm: mm,
        torqueNm: within(STEEL_BOLT_TORQUE_NM),
      }),
      D.clamp,
    ),
    foot: orStart(foot, D.foot),
    slots: orStart(z.object({ legMm: slot, cleatMm: slot }), D.slots),
    bolts: orStart(eachOf(STEEL_KEPT_JOINTS, bolt), D.bolts),
    joints: orStart(steelJointFactsSchema, D.joints),
    torque: orStart(
      z.object({
        source,
        rows: z.array(
          z.object({
            d: boltSize,
            finish: z.enum(BOLT_FINISHES),
            nm: within(STEEL_BOLT_TORQUE_NM),
          }),
        ),
      }),
      D.torque,
    ),
    coat: orStart(z.enum(STEEL_COATS), D.coat),
    zinc: orStart(
      z.object({ um: within(STEEL_ZINC_UM), choicesUm: z.array(within(STEEL_ZINC_UM)).min(1) }),
      D.zinc,
    ),
    weld: orStart(text, D.weld),
    shield: orStart(z.boolean(), D.shield),
    beamOverThing: orStart(sectionKey, D.beamOverThing),
    weights: orStart(
      z.object({ concrete: z.string(), airMm: z.object({ least: mm, most: mm }) }),
      D.weights,
    ),
    bar: orStart(z.object({ m: within(STEEL_BAR_M), sawMm: within(STEEL_SAW_MM) }), D.bar),
    heatGap: orStart(
      z.object({ steelM: within(STEEL_RUN_M), aluminiumM: within(STEEL_RUN_M), gapMm: mm }),
      D.heatGap,
    ),
    sheetRail: orStart(z.object({ shortMm: mm, sheetLeastMm: mm, screws: count }), D.sheetRail),
    fixings: orStart(eachOf(STEEL_FIXINGS, z.object({ dMm: mm, longMm: mm })), D.fixings),
    fixingSizes: orStart(steelFixingFactsSchema, D.fixingSizes),
    sheetPurlinsM: orStart(within(STEEL_SPAN_M), D.sheetPurlinsM),
    fallIn: orStart(whole(STEEL_FALL_IN), D.fallIn),
    clearM: orStart(z.object({ person: metres }), D.clearM),
    cleaningReachM: orStart(metres, D.cleaningReachM),
    walkway: orStart(
      z.object({
        widthM: within(STEEL_WALK_WIDTH_M),
        busyWidthM: within(STEEL_WALK_WIDTH_M),
        busy: z.object({ days: within(STEEL_USE_DAYS), hours: within(STEEL_USE_HOURS) }),
        rule: walkwayRuleSchema.nullable(),
        build: orStart(walkwayBuildOf(D.walkway.build), D.walkway.build),
      }),
      D.walkway,
    ),
    soilKgM2Per10Cm: orStart(z.number().min(0).max(2_000), D.soilKgM2Per10Cm),
    land: orStart(
      z
        .object({
          code: source,
          classes: z.array(z.object({ short: z.string().min(1).max(40), label: packLabel })).max(8),
        })
        .nullable(),
      D.land,
    ),
    rules: orStart(rules, D.rules),
    tieFromWindMs: orStart(within(STEEL_LIMIT_WIND_MS), D.tieFromWindMs),
    edgeStrip: orStart(
      z
        .object({
          // A share of 0 would hide the strip on every roof without a word: a rule names both.
          heightShare: z.number().positive().max(EDGE_HEIGHT_SHARE_MAX),
          sideShare: share.positive(),
          ridge: z.boolean(),
          source,
        })
        .nullable(),
      D.edgeStrip,
    ),
    sources: orStart(sources, D.sources),
  })
  .superRefine((facts, ctx) => {
    // Every size a band or the beam names is a section of the pack; the bands climb, the open one last.
    const keys = new Set(facts.sections.map(({ key }) => key));
    facts.bands.forEach((band, i) => {
      for (const part of BAND_PARTS) {
        if (!keys.has(band[part]))
          issue(ctx, ['bands', i, part], 'A band names a section of the pack.');
      }
      const below = facts.bands[i - 1]?.upToM;
      if (band.upToM === null) {
        if (i < facts.bands.length - 1)
          issue(ctx, ['bands', i, 'upToM'], 'Only the last band is open above.');
      } else if (typeof below === 'number' && band.upToM <= below) {
        issue(ctx, ['bands', i, 'upToM'], 'The bands go up in height order.');
      }
    });
    if (!keys.has(facts.beamOverThing)) {
      issue(ctx, ['beamOverThing'], 'The beam over a thing is a section of the pack.');
    }
    for (const part of ['stringer', 'railPipe'] as const) {
      if (!keys.has(facts.walkway.build[part]))
        issue(ctx, ['walkway', 'build', part], 'A walkway part is a section of the pack.');
    }
  });
