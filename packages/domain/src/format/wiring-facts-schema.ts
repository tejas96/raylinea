import { z } from 'zod';
import { packLabel } from '../market/stored-values';
import { LOAD_COUNTED, type WiringMarketFacts } from './wiring-facts';
import { WIRING_FACTS_DEFAULT as D } from './wiring-facts-values';

/**
 * `pack.formats.wiring` as a row stores it. Each group a row may leave out reads the code's
 * value (`wiring-facts-values.ts`), and so does each fact of a group, so a pack stored before the wiring
 * opens with them all, and one stored before a later fact opens with that one.
 */

const source = (from: string) => z.string().min(1).max(400).default(from);
const share = z.number().min(0).max(1);
const percent = z.number().min(0).max(100);
const metres = z.number().min(0).max(1_000);
const amps = z.number().positive().max(10_000);
const volts = z.number().positive().max(10_000);
const kw = z.number().positive().max(1_000_000);
const mm2 = z.number().positive().max(1_000);
const degrees = z.number().min(0).max(100);
const times = z.number().min(1).max(10);
/** Smallest first, so the first that is enough is the right one. */
const climbing = <Item>(items: readonly Item[], of: (item: Item) => number) =>
  items.every((item, i) => i === 0 || of(items[i - 1] as Item) < of(item));
const sizes = z
  .array(amps)
  .min(1)
  .max(60)
  .refine((list) => climbing(list, (size) => size), 'Sizes are listed from the smallest.');

const cables = z
  .array(z.object({ mm2, amps, ohmKm: z.number().positive().max(100) }))
  .min(1)
  .max(40)
  .refine((list) => climbing(list, (size) => size.mm2), 'Cables are listed from the thinnest.');

const pipeMm = z.number().positive().max(1_000);
const pipes = z
  .array(z.object({ toMm2: mm2, mm: pipeMm, holds: z.number().int().min(1).max(100) }))
  .min(1)
  .max(20)
  .refine((list) => climbing(list, (pipe) => pipe.toMm2), 'Pipes are listed from the smallest.');

const cableTable = (from: WiringMarketFacts['dcCable']) =>
  z
    .object({
      sizes: cables.default([...from.sizes]),
      heat: z
        .array(z.object({ upToC: degrees, share }))
        .min(1)
        .max(20)
        .refine((list) => climbing(list, (step) => step.upToC), 'Heat is listed from the coolest.')
        .default([...from.heat]),
      beside: z
        .array(share)
        .min(1)
        .max(20)
        .default([...from.beside]),
      hotKindPastC: degrees.nullable().default(from.hotKindPastC),
      source: source(from.source),
    })
    .default({});

const shape = {
  dcLimitV: z
    .object({
      building: volts.nullable().default(D.dcLimitV.building),
      fencedGround: volts.nullable().default(D.dcLimitV.fencedGround),
      source: source(D.dcLimitV.source),
    })
    .default({}),
  shutOff: z
    .object({
      eachPanel: z.boolean().default(D.shutOff.eachPanel),
      source: source(D.shutOff.source),
    })
    .default({}),
  strings: z
    .object({
      riseFrameC: degrees.default(D.strings.riseFrameC),
      riseFlatC: degrees.default(D.strings.riseFlatC),
      tempCoeffPmaxPct: z.number().min(-5).max(0).default(D.strings.tempCoeffPmaxPct),
      panelMaxSystemV: volts.default(D.strings.panelMaxSystemV),
      panelMaxFuseA: amps.default(D.strings.panelMaxFuseA),
      shortCircuitTimes: times.default(D.strings.shortCircuitTimes),
      rearShare: share.default(D.strings.rearShare),
      lateStartV: volts.default(D.strings.lateStartV),
      source: source(D.strings.source),
    })
    .default({}),
  height: z
    .object({
      per100M: z.number().min(0).max(5).default(D.height.per100M),
      farWarmestC: z.number().min(-90).max(60).default(D.height.farWarmestC),
      source: source(D.height.source),
    })
    .default({}),
  loss: z
    .object({
      dcPercent: percent.default(D.loss.dcPercent),
      acPercent: percent.default(D.loss.acPercent),
      batteryPercent: percent.default(D.loss.batteryPercent),
      source: source(D.loss.source),
    })
    .default({}),
  dcCable: cableTable(D.dcCable),
  acCable: cableTable(D.acCable),
  aluminium: z
    .object({
      pastMm2: mm2.default(D.aluminium.pastMm2),
      atInverterMm2: mm2.default(D.aluminium.atInverterMm2),
      sizes: cables.default([...D.aluminium.sizes]),
      source: source(D.aluminium.source),
    })
    .refine(
      ({ pastMm2, sizes: [first] }) => first !== undefined && first.mm2 > pastMm2,
      'Aluminium starts where copper stops.',
    )
    .default({}),
  fuse: z
    .object({
      leastTimes: times.default(D.fuse.leastTimes),
      mostTimes: times.default(D.fuse.mostTimes),
      sizesA: sizes.default([...D.fuse.sizesA]),
      source: source(D.fuse.source),
    })
    .default({}),
  breaker: z
    .object({
      times: times.default(D.breaker.times),
      sizesA: sizes.default([...D.breaker.sizesA]),
      smallToA: amps.default(D.breaker.smallToA),
      mouldedToA: amps.default(D.breaker.mouldedToA),
      switchPastM: metres.default(D.breaker.switchPastM),
      source: source(D.breaker.source),
    })
    .default({}),
  surge: z
    .object({
      bothEndsPastM: metres.default(D.surge.bothEndsPastM),
      source: source(D.surge.source),
    })
    .default({}),
  leakSwitch: z
    .object({ mA: z.number().positive().max(10_000), source: z.string().min(1).max(400) })
    .nullable()
    .default(D.leakSwitch),
  earth: z
    .object({
      pits: z.number().int().min(0).max(20).default(D.earth.pits),
      mostOhm: z.number().positive().max(1_000).default(D.earth.mostOhm),
      wireMm2: mm2.default(D.earth.wireMm2),
      wireWithRodMm2: mm2.default(D.earth.wireWithRodMm2),
      boxWireMostMm2: mm2.default(D.earth.boxWireMostMm2),
      electrodeMm: z.number().positive().max(200).default(D.earth.electrodeMm),
      electrodeLongM: z.number().min(0.5).max(30).default(D.earth.electrodeLongM),
      testLinkM: z.number().min(0).max(10).default(D.earth.testLinkM),
      source: source(D.earth.source),
    })
    .default({}),
  supply: z
    .object({
      shapes: z
        .array(z.object({ phases: z.union([z.literal(1), z.literal(3)]), volts }))
        .min(1)
        .max(10)
        .default([...D.supply.shapes]),
      onePhaseUnderKw: kw.nullable().default(D.supply.onePhaseUnderKw),
      onePhaseBoxesUnderKw: kw.nullable().default(D.supply.onePhaseBoxesUnderKw),
      phaseGapMostKw: kw.default(D.supply.phaseGapMostKw),
      lowVoltageMostKw: kw.nullable().default(D.supply.lowVoltageMostKw),
      transformerMostKva: kw.default(D.supply.transformerMostKva),
      source: source(D.supply.source),
    })
    .default({}),
  powerCompany: z
    .object({
      name: packLabel.default({ ...D.powerCompany.name }),
      counts: z.enum(LOAD_COUNTED).default(D.powerCompany.counts),
      lastPanelMayPass: z.boolean().default(D.powerCompany.lastPanelMayPass),
      solarMeter: z.boolean().default(D.powerCompany.solarMeter),
      lockSwitch: z.boolean().default(D.powerCompany.lockSwitch),
      relayAboveKva: kw.nullable().default(D.powerCompany.relayAboveKva),
      source: source(D.powerCompany.source),
    })
    .default({}),
  conduit: z
    .object({
      dc: pipes.default([...D.conduit.dc]),
      ac: pipes.default([...D.conduit.ac]),
      strapMm: pipeMm.default(D.conduit.strapMm),
      heldEveryM: z.number().min(0.05).max(10).default(D.conduit.heldEveryM),
      source: source(D.conduit.source),
    })
    .default({}),
  boxNames: z
    .object({
      dc: packLabel.default({ ...D.boxNames.dc }),
      ac: packLabel.default({ ...D.boxNames.ac }),
    })
    .default({}),
};

export const WIRING_FACTS_SCHEMA = z.object(shape) satisfies z.ZodType<
  WiringMarketFacts,
  z.ZodTypeDef,
  unknown
>;
