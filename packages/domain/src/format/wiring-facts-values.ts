import type { AluminiumCable, CableTable, WiringMarketFacts } from './wiring-facts';

/**
 * The values of the wiring's market facts (`wiring-facts.ts`): the code's own, which a pack stored
 * before them and any market with none of its own read, and India's. A number no paper is named for is
 * the product's own, and waits for an engineer's yes.
 */

const OURS = 'Our own working value. An engineer confirms it.';

/**
 * Cables that touch, in one layer on a wall (IEC 60364-5-52, table B.52.17): past nine nothing changes. A
 * cable in a pipe has its own, and the pipes lie in one layer.
 */
const BESIDE = [1, 0.85, 0.79, 0.75, 0.73, 0.72, 0.72, 0.71, 0.7];

/**
 * Solar cable H1Z2Z2-K, plus and minus side by side on a surface. Its ohms are the 20 °C ones of the same
 * sheet, taken to 70 °C (copper: 1.196 times).
 */
const DC_CABLE: CableTable = {
  sizes: [
    { mm2: 4, amps: 44, ohmKm: 6.09 },
    { mm2: 6, amps: 57, ohmKm: 4.06 },
    { mm2: 10, amps: 79, ohmKm: 2.33 },
    { mm2: 16, amps: 107, ohmKm: 1.48 },
  ],
  heat: [
    { upToC: 60, share: 1 },
    { upToC: 70, share: 0.92 },
    { upToC: 80, share: 0.84 },
    { upToC: 90, share: 0.75 },
  ],
  beside: BESIDE,
  hotKindPastC: null,
  source: 'EN 50618, as a cable maker lists it (AEI Cables, H1Z2Z2-K, December 2020).',
};

/**
 * Copper cable with PVC, three wires that carry, in a pipe on a wall (way B2 of the paper). Ohms at 70 °C
 * (IEC 60228, 1.196 times).
 */
const AC_CABLE: CableTable = {
  sizes: [
    { mm2: 4, amps: 27, ohmKm: 5.52 },
    { mm2: 6, amps: 34, ohmKm: 3.69 },
    { mm2: 10, amps: 46, ohmKm: 2.19 },
    { mm2: 16, amps: 62, ohmKm: 1.38 },
    { mm2: 25, amps: 80, ohmKm: 0.87 },
    { mm2: 35, amps: 99, ohmKm: 0.627 },
    { mm2: 50, amps: 118, ohmKm: 0.463 },
    { mm2: 70, amps: 149, ohmKm: 0.321 },
    { mm2: 95, amps: 179, ohmKm: 0.231 },
    { mm2: 120, amps: 206, ohmKm: 0.183 },
    { mm2: 150, amps: 225, ohmKm: 0.148 },
    { mm2: 185, amps: 255, ohmKm: 0.119 },
    { mm2: 240, amps: 297, ohmKm: 0.09 },
    { mm2: 300, amps: 339, ohmKm: 0.072 },
  ],
  heat: [
    { upToC: 30, share: 1 },
    { upToC: 35, share: 0.94 },
    { upToC: 40, share: 0.87 },
    { upToC: 45, share: 0.79 },
    { upToC: 50, share: 0.71 },
    { upToC: 55, share: 0.61 },
    { upToC: 60, share: 0.5 },
    { upToC: 80, share: 0.5 },
    { upToC: 85, share: 0.35 },
  ],
  beside: BESIDE,
  hotKindPastC: 60,
  source:
    'IEC 60364-5-52, tables B.52.4 (way B2, in a pipe) and B.52.14; B.52.17 for pipes side by side, one cable in each. Past 60 °C the shares are of a cable with XLPE cover (tables B.52.5 and B.52.14), which carries at least this much. IS 732:2019 lists the same amps. The paper is paid: an engineer confirms.',
};

/** Aluminium cable with PVC, laid as the copper one. Ohms at 70 °C (IEC 60228, 1.2 times). */
const ALUMINIUM: AluminiumCable = {
  pastMm2: 35,
  atInverterMm2: 240,
  sizes: [
    { mm2: 70, amps: 116, ohmKm: 0.532 },
    { mm2: 95, amps: 139, ohmKm: 0.384 },
    { mm2: 120, amps: 160, ohmKm: 0.304 },
    { mm2: 150, amps: 176, ohmKm: 0.248 },
    { mm2: 185, amps: 199, ohmKm: 0.197 },
    { mm2: 240, amps: 232, ohmKm: 0.15 },
    { mm2: 300, amps: 265, ohmKm: 0.12 },
  ],
  source:
    'IEC 60364-5-52, table B.52.4 (way B2, in a pipe); IS 732:2019 lists the same amps, and KEI the same ohms. Where aluminium starts is our own. Sungrow SG125CX-P2 datasheet: an AC cable of 240 mm² at most. An engineer confirms.',
};

/**
 * Pipes with bends, by the numbers of the electrical paper of Tata Memorial Centre, pages 45 and 46. Its
 * table is for single wires of IS 694: a solar cable is a little thicker, and one cable of four cores has no
 * row in it, so an engineer confirms. A tray past them is the product's own pick.
 */
const CONDUIT: WiringMarketFacts['conduit'] = {
  dc: [
    { toMm2: 6, mm: 25, holds: 4 },
    { toMm2: 25, mm: 32, holds: 2 },
    { toMm2: 35, mm: 40, holds: 2 },
  ],
  ac: [
    { toMm2: 6, mm: 25, holds: 1 },
    { toMm2: 10, mm: 32, holds: 1 },
    { toMm2: 16, mm: 40, holds: 1 },
    { toMm2: 35, mm: 50, holds: 1 },
  ],
  strapMm: 32,
  heldEveryM: 0.5,
  source:
    'Electrical paper of Tata Memorial Centre, pages 45 and 46, for single IS 694 wires. MNRE manual 9.11 for the saddles. An engineer confirms.',
};

/** What a pack stored before these facts reads, and any market with none of its own. */
export const WIRING_FACTS_DEFAULT: WiringMarketFacts = {
  dcLimitV: { building: null, fencedGround: null, source: 'No rule is known for this country.' },
  shutOff: { eachPanel: false, source: 'No rule is known for this country.' },
  strings: {
    riseFrameC: 25,
    riseFlatC: 35,
    tempCoeffPmaxPct: -0.35,
    panelMaxSystemV: 1000,
    panelMaxFuseA: 25,
    shortCircuitTimes: 1.25,
    rearShare: 0.135,
    lateStartV: 1500,
    source: OURS,
  },
  height: {
    per100M: 0.65,
    farWarmestC: 0,
    source: 'The standard air of ISO 2533, and our own care.',
  },
  loss: { dcPercent: 2, acPercent: 2, batteryPercent: 1, source: OURS },
  dcCable: DC_CABLE,
  acCable: AC_CABLE,
  aluminium: ALUMINIUM,
  fuse: {
    leastTimes: 1.5,
    mostTimes: 2.4,
    sizesA: [10, 12, 15, 16, 20, 25, 30, 32, 35, 40, 50, 63],
    source: 'IEC 62548, as others read it. The paper is paid: an engineer confirms.',
  },
  breaker: {
    times: 1.25,
    sizesA: [
      6, 10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250, 320, 400, 500, 630, 800, 1000,
      1250, 1600, 2000, 2500, 3200, 4000, 5000, 6300,
    ],
    smallToA: 63,
    mouldedToA: 1600,
    switchPastM: 3,
    source: OURS,
  },
  surge: { bothEndsPastM: 10, source: OURS },
  leakSwitch: null,
  earth: {
    pits: 1,
    mostOhm: 5,
    wireMm2: 6,
    wireWithRodMm2: 16,
    boxWireMostMm2: 16,
    electrodeMm: 17,
    electrodeLongM: 3,
    testLinkM: 1.5,
    source: OURS,
  },
  supply: {
    shapes: [
      { phases: 1, volts: 230 },
      { phases: 3, volts: 400 },
    ],
    onePhaseUnderKw: null,
    onePhaseBoxesUnderKw: null,
    phaseGapMostKw: 3,
    lowVoltageMostKw: null,
    transformerMostKva: 2500,
    source: OURS,
  },
  powerCompany: {
    name: { en: 'power company', hi: 'बिजली कंपनी', mr: 'वीज कंपनी' },
    counts: 'inverter',
    lastPanelMayPass: false,
    solarMeter: false,
    lockSwitch: false,
    relayAboveKva: null,
    source: 'No rule is known for this country.',
  },
  conduit: CONDUIT,
  boxNames: { dc: { en: 'DCDB' }, ac: { en: 'ACDB' } },
};

/** The ministry's draft quality manual for small roofs (20 September 2022). */
const MNRE_DRAFT = 'MNRE Quality Control Manual, draft of 20 September 2022.';

/**
 * India. A string stands at 1,000 V at most on a building, and at 1,500 V on fenced ground. The loss, the
 * breaker, the earth pits and wires are the ministry's draft manual's. MSEDCL's letter of 7 January 2025
 * counts the panels' kW against the allowed load and lets the last panel just pass it, and takes a
 * 1-phase inverter on a 3-phase meter only for a load under 5 kW; its net metering paper takes under
 * 8 kW on one phase and 150 kW on the low-voltage line of a city.
 */
export const IN_WIRING_FACTS: WiringMarketFacts = {
  ...WIRING_FACTS_DEFAULT,
  dcLimitV: {
    building: 1000,
    fencedGround: 1500,
    source: 'Common practice in India for a building and for fenced ground. An engineer confirms.',
  },
  shutOff: { eachPanel: false, source: 'India asks for none.' },
  loss: { dcPercent: 2, acPercent: 2, batteryPercent: 1, source: MNRE_DRAFT },
  breaker: {
    ...WIRING_FACTS_DEFAULT.breaker,
    source: `${MNRE_DRAFT} The largest MCCB, 1,600 A, is our own. An engineer confirms.`,
  },
  leakSwitch: {
    mA: 100,
    source:
      'MNRE, PM Surya Ghar guidelines, Annexure 3, 7.9: only where the inverter has none inside. The 100 mA is our own. An engineer confirms.',
  },
  earth: {
    ...WIRING_FACTS_DEFAULT.earth,
    pits: 3,
    source: `${MNRE_DRAFT} The size of the rod and the height of the test link are our own. An engineer confirms.`,
  },
  supply: {
    ...WIRING_FACTS_DEFAULT.supply,
    onePhaseUnderKw: 8,
    onePhaseBoxesUnderKw: 5,
    lowVoltageMostKw: 150,
    source:
      'MSEDCL net metering procedure (Annexure 1): under 8 kW on one phase, 150 kW on a city’s low-voltage line. MSEDCL letter 00786 of 7 January 2025: 1-phase inverters under 5 kW.',
  },
  powerCompany: {
    ...WIRING_FACTS_DEFAULT.powerCompany,
    name: { en: 'DISCOM' },
    counts: 'panels',
    lastPanelMayPass: true,
    solarMeter: true,
    lockSwitch: true,
    source: 'MSEDCL letter 00786 of 7 January 2025, and its rooftop solar procedure.',
  },
};
