import type { MarketSigns, MarketStandard } from '../format/drawing-facts';
import { DRAWING_BODY, DRAWING_COLUMN } from './drawing-frame';
import { HEADING_H, headingDrawn } from './drawing-heading';
import { sizeWithin, wordsWide } from './drawing-letters';
import { type LineFactsAsk, supplyOf } from './drawing-line-facts';
import type { DrawingMark, DrawingSheet } from './drawing-marks';
import { dcDutyOf } from './drawing-parts';
import { marksOf, type Room, wordsDrawn } from './drawing-pen';
import type { PlateSaid } from './drawing-safety-words';
import { type BandPlate, bandPlate, DANGER_WIDE, dangerPlate } from './drawing-sign-plates';
import type { SwitchPlanAsk } from './drawing-switch-list';
import { switchPlan } from './drawing-switch-plan';
import { powerSaid } from './drawing-system';
import { factsBlock, notesBlock, stackOf } from './drawing-tables';
import type { DrawingWords } from './drawing-words';
import type { StudioSite } from './site';
import { dcWaysMissing, otherSupplies, sendsDc, shutdownOf } from './wiring-shutdown';
import { connectorPairsOf, dangerPlatesOf, dcPipeM, platesIn } from './wiring-signs';
import { acSourcesOf } from './wiring-sources';

/** E-08: every plate and label of the site as it is made, with how many of each, and the plan at the main switch. */

export interface SignsAsk extends LineFactsAsk, SwitchPlanAsk {
  readonly site: LineFactsAsk['site'] & Pick<StudioSite, 'area'>;
  readonly signs: MarketSigns;
  readonly standards: readonly MarketStandard[];
}

/** One label: what the list calls it, where it goes, how many of it, and its plate. */
interface Label {
  readonly listed: string;
  readonly where: string;
  readonly many: number;
  readonly drawn: (room: Room) => readonly DrawingMark[];
}

/** The word for danger of the place, and whether it is one of the country's own. */
function wordsHere({ site, signs: { danger, dangerIn } }: Pick<SignsAsk, 'site' | 'signs'>) {
  const local = (site.area === null ? undefined : dangerIn[site.area.area]) ?? null;
  return { local, said: local !== null && danger.includes(local) };
}

/** The highest volts on the grid's side: those of the supply, or of an inverter that gives more. */
function acVoltsOf({ wired, site }: SignsAsk): number | null {
  const supply = supplyOf({ wired, site });
  if (supply === null) return null;
  const sources = acSourcesOf(wired.wiring, wired.facts.supply);
  return Math.max(supply.volts, ...sources.map(({ volts }) => volts));
}

const bandLabel = (
  { listed, where, ...said }: PlateSaid,
  many: number,
  look: Pick<BandPlate, 'ink' | 'sign'>,
): Label => ({ listed, where, many, drawn: (room) => bandPlate({ ...said, ...look }, room) });

const SEP = ' · ';

/** The danger plates of the standard: one for the panels' side, and one for the grid's. */
function dangerLabels(ask: SignsAsk, words: DrawingWords): readonly Label[] {
  const { wired, parts, signs } = ask;
  const { volts: said, dangerName, plateOn, notes } = words.electric.safety.signs;
  const volts = { dc: dcDutyOf(wired).volts, ac: acVoltsOf(ask) };
  const plates = dangerPlatesOf(wired, parts);
  return (['dc', 'ac'] as const).flatMap((side): readonly Label[] => {
    const [on, high] = [plates[side], volts[side]];
    if (on.length === 0) return [];
    return [
      {
        ...{ listed: dangerName[side], where: plateOn(on.map(({ at }) => at)), many: platesIn(on) },
        drawn: ({ x, y, h }) =>
          dangerPlate(
            {
              ...{ head: signs.danger.join(SEP), ...wordsHere(ask), addWord: notes.addWord },
              ...{ volts: high === null ? null : words.count(Math.ceil(high)), unit: said[side] },
              // Volts that nobody knows are taken as the worst.
              skull: high === null || high > signs.skullPastV,
            },
            { x, y, w: h * DANGER_WIDE, h },
          ),
      },
    ];
  });
}

function labelsOf(ask: SignsAsk, words: DrawingWords): readonly Label[] {
  const { document, wired, parts, signs, mount } = ask;
  const { signs: say } = words.electric.safety;
  const { local, said } = wordsHere(ask);
  const danger = [...signs.danger, ...(local === null || said ? [] : [local])].join(SEP);
  const steps = shutdownOf(wired, parts);
  const others = otherSupplies(wired);
  const dc = sendsDc(wired);
  const metres = dcPipeM(wired);
  return [
    ...(dc
      ? [
          bandLabel(
            { ...say.cable(signs.cableEachM), head: danger },
            Math.max(1, Math.ceil(metres / signs.cableEachM)),
            { ink: 'warn', sign: 'shock' },
          ),
        ]
      : []),
    ...dangerLabels(ask, words),
    ...steps.map((step, i) =>
      bandLabel(say.off(step, i + 1, steps.length), step.many, { ink: 'act' }),
    ),
    ...(others.battery || others.grid || others.generator === true
      ? [bandLabel(say.supplies(others), 1, { ink: 'sun' })]
      : []),
    bandLabel(
      say.solar({
        ...{ ground: mount === 'ground', power: powerSaid(document, words) },
        ...{ battery: others.battery, meter: others.grid },
      }),
      others.grid ? 2 : 1,
      { ink: 'safe', sign: 'solar' },
    ),
    ...(dc
      ? [bandLabel(say.connector, connectorPairsOf(wired), { ink: 'warn', sign: 'shock' })]
      : []),
  ];
}

const LEFT = DRAWING_BODY.x + 6;
const ROW_W = DRAWING_BODY.w - 12;
const TOP = DRAWING_BODY.y + HEADING_H + 2;
const APART = 6;
/** What is said under a plate, and the room to the next one. */
const SAID_H = 13;
const PLATE_MOST = 50;
const CELL_MOST = 72;
/** With no more labels than these, two stand side by side, else three. */
const WIDE_MOST = 6;

/** The labels side by side, each with its number and its place under it. */
function labelsDrawn(labels: readonly Label[], words: DrawingWords): readonly DrawingMark[] {
  const beside = labels.length <= WIDE_MOST ? 2 : 3;
  const w = (ROW_W - APART * (beside - 1)) / beside;
  const rows = Math.ceil(labels.length / beside);
  const cell = Math.min(CELL_MOST, (DRAWING_BODY.y + DRAWING_BODY.h - 2 - TOP) / rows);
  const h = Math.min(PLATE_MOST, cell - SAID_H);
  return labels.flatMap(({ where, drawn }, i) => {
    const x = LEFT + (i % beside) * (w + APART);
    const y = TOP + Math.floor(i / beside) * cell;
    const name = words.electric.safety.signs.label(i + 1);
    const from = x + wordsWide(name, 3.9) + 3;
    const base = y + h + 5.6;
    return [
      ...drawn({ x, y, w, h }),
      wordsDrawn(name, [x, base], 3.9, { bold: true }),
      wordsDrawn(where, [from, base], sizeWithin(where, 3.9, x + w - from), { ink: 'soft' }),
    ];
  });
}

function notesOf(ask: SignsAsk, words: DrawingWords): readonly string[] {
  const { notes } = words.electric.safety.signs;
  const { wired, parts, standards } = ask;
  const standard = standards.find(({ about }) => about === 'signs')?.names[0];
  const noVolts = dangerPlatesOf(wired, parts).dc.length > 0 && dcDutyOf(wired).volts === null;
  const missing = dcWaysMissing(wired);
  return [
    notes.sizes,
    notes.proof,
    ...(standard === undefined ? [] : [notes.plate(standard)]),
    ...(wordsHere(ask).local === null ? [notes.place] : []),
    ...(noVolts || acVoltsOf(ask) === null ? [notes.askVolts] : []),
    ...(otherSupplies(wired).generator === null ? [notes.askGenerator] : []),
    ...(missing === 0 ? [] : [notes.notCounted(missing)]),
    notes.bom,
  ];
}

export function signsDrawing(ask: SignsAsk, words: DrawingWords): readonly DrawingSheet[] {
  const { signs } = words.electric.safety;
  const labels = labelsOf(ask, words);
  const plan = switchPlan(ask, words);
  const { count } = words;
  return [
    {
      code: 'E-08',
      page: [
        ...headingDrawn(words.title('E-08'), signs.down, {
          ...{ x: LEFT, y: DRAWING_BODY.y + 2, w: ROW_W },
        }),
        ...marksOf('plate', labelsDrawn(labels, words)),
        ...stackOf(
          [
            factsBlock(signs.count, [
              ...labels.map(({ listed, many }, i) => [`${i + 1}  ${listed}`, count(many)] as const),
              ...(plan === null ? [] : [[signs.plan.title, count(1)] as const]),
            ]),
            notesBlock(words.notes, notesOf(ask, words), DRAWING_COLUMN.w),
          ],
          DRAWING_COLUMN,
        ),
      ],
      views: [],
    },
    ...(plan === null ? [] : [plan]),
  ];
}
