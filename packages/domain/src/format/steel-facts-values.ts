import type { SteelMarketFacts } from './steel-facts';
import { STEEL_FIXING_FACTS, STEEL_FIXING_SOURCE } from './steel-fixing-facts';
import { STEEL_JOINT_FACTS, STEEL_JOINTS_SOURCE } from './steel-joint-facts';
import { STEEL_SECTIONS } from './steel-sections';
import { WALKWAY_RULES } from './walkway-rules';

/**
 * `T-M05-005` — the start values of the steel, each group with its source (`sources`, which the app
 * shows). A value marked *ours, confirm* is the product's own start: no public number was found, and
 * an installer and an engineer confirm it before the Structure step ships.
 */

/** Hot-dip zinc grade 8.8, the joints' usual bolt; aluminium clamps take SS-304 (MNRE). */
const HDG = 'hdg88';

/**
 * What another market starts from: the same numbers, with no code behind the sizes ("Start sizes:
 * Raylinea's own, not a code"), no wind shield and no walkway rule ("Check your country's rule").
 */
export const STEEL_FACTS_DEFAULT: SteelMarketFacts = {
  sections: STEEL_SECTIONS,
  // MNRE 318/17/2024, clause 3, by the clearance from the roof (also in MSEDCL's tender); MNRE marks
  // it "for reference". Over 3 m the purlin stays the 2–3 m one; the braces are ours, confirm.
  bands: [
    { upToM: 1, leg: 'c70', rafter: 'c70', purlin: 'c60', brace: 'l40', plateMm: 5 },
    { upToM: 2, leg: 'c80', rafter: 'c70', purlin: 'c70', brace: 'l40', plateMm: 6 },
    { upToM: 3, leg: 'sq50', rafter: 'c80', purlin: 'c80', brace: 'l40', plateMm: 8 },
    { upToM: null, leg: 'sq60', rafter: 'box80x40', purlin: 'c80', brace: 'l50', plateMm: 10 },
  ],
  bandsSource: null,
  // MNRE: past 3 m a sag rod; UPNEDA's lists give 2.4 to 2.9 m.
  spanM: { low: 2.5, walkUnder: 3 },
  sagRodMm: 12,
  // A fifth of a span; its most is the rule `endShareMost`.
  endShare: { start: 0.2 },
  // Jinko, LONGi manuals (the panel's own manual wins); 16 Nm is the one value Jinko, LONGi and K2 share.
  clamp: { share: 0.25, slackMm: 50, torqueNm: 16 },
  foot: {
    // MNRE names this footing; bonding grout on bare concrete.
    block: { sizeMm: [400, 400, 300], concrete: 'M20' },
    // Ours, confirm: the engineer sets the bars.
    tiedBars: { n: 4, dMm: 12, deepMm: 100 },
    // Ours, confirm.
    raisedAboveSoilMm: 150,
    // MNRE: anchors at least 100 mm long. A bare plate with no footing, and its width: ours, confirm.
    bolt: {
      plateMm: [150, 150, 5],
      tallPlateMm: [200, 200, 8],
      anchor: { d: 12, long: 100, n: 4, finish: HDG },
    },
    // SELCO, one source; Hilti asks 140 mm of concrete for 110 mm: confirm.
    slabDepthShare: 0.6,
    // The middle one is MNRE's; the other two ours, confirm.
    blocksMm: [
      [300, 300, 250],
      [400, 400, 300],
      [500, 500, 500],
    ],
    // Ours, confirm; the build order says it.
    cureDays: 7,
  },
  // Ours, confirm.
  slots: { legMm: [14, 30], cleatMm: [12, 25] },
  // MNRE for sizes, grade and finish. A cleat takes two bolts, a joint plate four. The panel's own
  // bolts' length: ours, confirm. The J-bolts of a block: M12 × 300 (MNRE).
  bolts: {
    // Kept for the release before, which reads it: the plate is welded, so nothing counts it.
    leg_plate: { d: 12, long: 30, n: 2, finish: HDG },
    // Through the cleat plate between them: two in the leg and two in the rafter, four a joint
    // (the plate and the four: ours, confirm).
    leg_rafter: { d: 12, long: 30, n: 2, finish: HDG },
    rafter_purlin: { d: 10, long: 30, n: 2, finish: HDG },
    brace: { d: 10, long: 25, n: 1, finish: HDG },
    clamp: { d: 8, long: 60, n: 1, finish: 'ss304' },
    panel_bolt: { d: 8, long: 25, n: 4, finish: 'ss304' },
    bar_join: { d: 10, long: 30, n: 4, finish: HDG },
    anchor: { d: 12, long: 300, n: 4, finish: HDG },
  },
  joints: STEEL_JOINT_FACTS,
  // Stainless bolts seize when tightened past their value, so the lubricated columns stand.
  torque: {
    source:
      'Fastenal: Torque Values for A2-70 or A4-70 Metric Stainless Steel Fasteners (Feb 2016), lubricated, K 0.16; Torque-Tension Relationship ISO 898-1 Property Class 8.8 (Jan 2016), lubricated, K 0.15',
    rows: [
      { d: 8, finish: 'ss304', nm: 15.8 },
      { d: 10, finish: 'ss304', nm: 31.3 },
      { d: 12, finish: 'ss304', nm: 54.6 },
      { d: 16, finish: 'ss304', nm: 135 },
      { d: 8, finish: HDG, nm: 19.1 },
      { d: 10, finish: HDG, nm: 37.8 },
      { d: 12, finish: HDG, nm: 66 },
      { d: 16, finish: HDG, nm: 164 },
    ],
  },
  // MNRE took ZAM in on 19 May 2026 (IS 18513), four news reports, the memo to be read: confirm.
  coat: 'hot_dip',
  // IS 4759 gives 460 g/m² (64 µm) for steel of 2 to 5 mm; NISE asks 80, SECI 120.
  zinc: { um: 80, choicesUm: [64, 80, 120] },
  // The base plate is welded to its leg in the workshop, before the zinc: MNRE's list (IS 822); its
  // size and a dye test: ours, confirm.
  weld: 'ER70S-6, all round',
  shield: false,
  // Ours, confirm; an engineer looks at each one.
  beamOverThing: 'box80x40',
  // MNRE 3.12 i; how many and how heavy only from the frame maker's table or the engineer.
  weights: { concrete: 'M25', airMm: { least: 70, most: 150 } },
  // APL Apollo, Tata; DeWalt, Bosch.
  bar: { m: 6, sawMm: 3 },
  // Steel 20 m: ours, confirm. Renusol 12 m, Unirac 12.2 m, K2 15 m.
  heatGap: { steelM: 20, aluminiumM: 12, gapMm: 30 },
  // MNRE 3.12 ii; K2, Schletter.
  sheetRail: { shortMm: 300, sheetLeastMm: 0.5, screws: 4 },
  // Ours, confirm: a self-drilling screw takes cold-formed steel up to 3 mm; a rail maker's own win.
  fixings: {
    screw: { dMm: 6.3, longMm: 25 },
    purlin_screw: { dMm: 5.5, longMm: 75 },
    j_hook: { dMm: 8, longMm: 150 },
    coach_screw: { dMm: 8, longMm: 100 },
  },
  fixingSizes: STEEL_FIXING_FACTS,
  // IS 12093: at most 1.6 to 2.0 m.
  sheetPurlinsM: 1.4,
  // Roofs fall 1 in 80 to 1 in 100: one source, confirm.
  fallIn: 100,
  // The Panels step's own number for a person; a foot's is the rule `footClearM`.
  clearM: { person: 0.5 },
  // Ours, confirm: no public number was found.
  cleaningReachM: 2.4,
  // ISO 14122-2 for occasional use, and AS 1657; past 30 days a year or 2 hours a day, 0.80 m.
  walkway: {
    widthM: 0.6,
    busyWidthM: 0.8,
    busy: { days: 30, hours: 2 },
    rule: null,
    build: {
      gratingSpanM: 0.6,
      stringerSpanM: 1.5, // ours, confirm
      gratingStockM: 3.66,
      kgM2: { frp: 13.5, aluminium: 15, gi: 24, rubber: 20, concrete: 96 },
      stringer: 'c60',
      railPipe: 'pipe48',
      postEveryM: 1.5, // ours, confirm
      stepEveryM: 0.8,
      seamClampEveryM: 0.9,
      cleatsFromDeg: 11,
      stepsFromDeg: 30,
      railBesideFromDeg: 12,
      fragileKeepM: 2,
      edgeNearM: 2,
      tallLowM: 2, // ours, confirm
      guard: 'cage',
      stairsFromDays: 12,
      gratingMm: 25,
      anchor: {
        kn: 22.2,
        source: 'OSHA 1910.140: 22.2 kN a person, or a qualified person’s design',
      },
      source:
        '25 mm FRP grating spans 0.60 m and weighs 12 to 15 kg/m² (two makers), aluminium about 15 kg/m² and GI plank about 24 kg/m² (one maker each); roof steps 0.80 m apart and seam clamps 0.90 m apart (makers); cleats past 11° and steps past 30° (BG BAU, DIN 4426); a rail beside a roof past 12° (AS 1657); 2 m from a fragile sheet and from an edge (HSE HSG33); stairs for monthly use (ISO 14122-1); the stringer span, the post spacing, the tall frame, rubber pads and pavers ours, confirm',
    },
  },
  // 1,800 kg a cubic metre: ours, confirm.
  soilKgM2Per10Cm: 180,
  rules: {
    rafterSpanM: 4.8, // ours, confirm
    rafterPastM: 0.12, // ours, confirm
    sagRodM: 3, // MNRE
    braceFromM: 0.9, // ours, confirm
    braceEvery: 3, // ours, confirm
    splitGapM: 0.13, // two end clamps
    hookM: 0.9, // ours, confirm
    railFootM: 1.2, // ours, confirm
    kneeM: 0.5, // ours, confirm
    sawRestMm: 20, // ours, confirm
    headRoomM: 2.1, // ISO 14122-2
    lowEdgeM: 0.6, // MNRE 318/17/2024, page 27 (3.12 iii h says 500 mm for one upright row: the larger stands)
    footClearM: 0.05, // a foot is not a person: ours, confirm
    endShareMost: 1 / 3, // Unirac, IronRidge
    pieceLeastM: 0.5, // ours, confirm
    walkUnderFreeM: null, // no subsidy rule asks one
  },
  // Ours, confirm.
  tieFromWindMs: 44,
  land: null,
  // No market's code is read for the edge strip until its pack names one.
  edgeStrip: null,
  sources: {
    spanM: 'MNRE 318/17/2024: past 3 m a sag rod; UPNEDA lists give 2.4 to 2.9 m',
    sagRodMm: 'MNRE 318/17/2024',
    endShare: 'Unirac, IronRidge: at most a third; a fifth to start is ours, confirm',
    clamp: 'Jinko and LONGi manuals (the panel’s own manual wins); 16 Nm suits Jinko, LONGi and K2',
    foot: 'MNRE 318/17/2024 for the block, its J-bolts and anchors at least 100 mm long; SELCO for the depth in a slab, one source, confirm; tied bars, a raised block, a bare plate, the other blocks and the days to cure: ours, confirm',
    slots: 'Ours, confirm',
    bolts:
      'MNRE 318/17/2024 for sizes, grade and finish; leg to rafter through a cleat plate, two bolts in the leg and two in the rafter, and the panel’s own bolts: ours, confirm',
    coat: 'MNRE took ZAM in on 19 May 2026 (IS 18513), four news reports: confirm',
    zinc: 'IS 4759: 460 g/m² (64 µm) for steel of 2 to 5 mm; NISE asks 80 µm, SECI 120',
    weld: 'MNRE’s list (IS 822): the base plate welded to its leg before the zinc; its size and a dye test: ours, confirm',
    shield: 'Off: no rule of this market asks one',
    beamOverThing: 'Ours, confirm: an engineer looks at each one',
    weights:
      'MNRE 318/17/2024, 3.12 i; how many and how heavy only from the frame maker’s table or the engineer',
    bar: 'APL Apollo, Tata; DeWalt, Bosch',
    heatGap: 'Renusol 12 m, Unirac 12.2 m, K2 15 m for aluminium; 20 m of steel: ours, confirm',
    sheetRail: 'MNRE 318/17/2024, 3.12 ii; K2, Schletter',
    fixings: 'Ours, confirm: the rail maker’s own screws and bolts win',
    sheetPurlinsM: 'IS 12093: at most 1.6 to 2.0 m',
    fallIn: 'Roofs fall 1 in 80 to 1 in 100: one source, confirm',
    clearM: 'The Panels step’s own number for a person',
    cleaningReachM: 'Ours, confirm: no public number was found',
    walkway: 'ISO 14122-2 for occasional use, and AS 1657',
    soilKgM2Per10Cm: '1,800 kg a cubic metre: ours, confirm',
    rules:
      'MNRE 318/17/2024 for the sag rod and the lowest edge; ISO 14122-2 for the head room; two end clamps for the split gap; Unirac and IronRidge for the end’s most; the rest ours, confirm',
    tieFromWindMs: 'Ours, confirm',
    joints: STEEL_JOINTS_SOURCE,
    fixingSizes: STEEL_FIXING_SOURCE,
  },
};

/**
 * India: MNRE's sizes, its wind shield on subsidy jobs (clause 3.7), the subsidy's 8 feet free under
 * a walk-under frame, IS 4912 and CEA 2023 for walkways.
 */
export const IN_STEEL_FACTS: SteelMarketFacts = {
  ...STEEL_FACTS_DEFAULT,
  bandsSource: 'MNRE 318/17/2024',
  shield: true,
  walkway: { ...STEEL_FACTS_DEFAULT.walkway, rule: WALKWAY_RULES.in },
  // IS 875 Part 3's four terrain categories, by the code's own name and what each looks like.
  land: {
    code: 'IS 875 Part 3: 2015, 6.3.2.1',
    classes: [
      {
        short: 'Category 1',
        label: {
          en: 'Open land or the sea’s edge, nothing round it',
          hi: 'खुली ज़मीन या समुद्र का किनारा, आसपास कुछ नहीं',
          mr: 'मोकळी जमीन किंवा समुद्रकिनारा, आसपास काही नाही',
        },
      },
      {
        short: 'Category 2',
        label: {
          en: 'Open land with a few houses or trees',
          hi: 'कुछ घरों या पेड़ों वाली खुली ज़मीन',
          mr: 'काही घरे किंवा झाडे असलेली मोकळी जमीन',
        },
      },
      {
        short: 'Category 3',
        label: {
          en: 'A town or suburb, houses close together',
          hi: 'क़स्बा या उपनगर, पास-पास घर',
          mr: 'गाव किंवा उपनगर, जवळजवळ घरे',
        },
      },
      {
        short: 'Category 4',
        label: {
          en: 'A city centre with tall buildings',
          hi: 'ऊँची इमारतों वाला शहर का बीच का हिस्सा',
          mr: 'उंच इमारती असलेला शहराचा मध्यभाग',
        },
      },
    ],
  },
  rules: { ...STEEL_FACTS_DEFAULT.rules, walkUnderFreeM: 2.44 },
  // As wide as the wall is high or 0.15 of the short side, the smaller; along the ridge too.
  edgeStrip: {
    heightShare: 1,
    sideShare: 0.15,
    ridge: true,
    source: 'IS 875 Part 3: 2015, Tables 6 and 7',
  },
  sources: {
    ...STEEL_FACTS_DEFAULT.sources,
    shield: 'MNRE 318/17/2024, clause 3.7: on subsidy jobs',
    rules: `${STEEL_FACTS_DEFAULT.sources.rules}; the rooftop subsidy rule for 8 feet (2.44 m) free under a walk-under frame`,
  },
};
