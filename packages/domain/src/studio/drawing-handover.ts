import { joinedRows, systemRows } from './drawing-cover';
import { manualTables } from './drawing-handover-manual';
import { askedTable, factsTable, numbersTable, signsTable } from './drawing-handover-rows';
import { testTablesOf } from './drawing-handover-tests';
import type { HandoverWords } from './drawing-handover-words';
import type { PlanAsk } from './drawing-plan';
import { planOf } from './drawing-planned';
import type { DrawingAsk } from './drawing-set';
import type { Fact } from './drawing-tables';
import type { DrawingWords } from './drawing-words';
import type { HandoverPaperKind, HandoverSaid, HandoverTable } from './handover-paper';
import { panelsIn } from './panel-rows';
import type { DrawingStage } from './site-changes';
import { siteTestsOf } from './site-tests-of';
import type { WiringRules } from './wiring-lengths';
import { feedingOf } from './wiring-lines';

/**
 * The papers that go with a plant once it is built: the O&M manual, the test report and the work completion report.
 * What a person wrote of the site's changes is not read here: each value of the site has a box to write in by hand.
 */

export interface HandoverAsk extends DrawingAsk {
  readonly rules: WiringRules;
  /** What the drawings of the design are for, and their version. */
  readonly stage: DrawingStage;
  readonly version: number;
  /** Who built it, as the head of the paper has it. */
  readonly company: { readonly name: string; readonly address: string | null };
}
type Asked = HandoverAsk & PlanAsk;

interface Words {
  readonly drawing: DrawingWords;
  readonly own: HandoverWords;
}

/** Whose plant it is, where it stands, and what it is made of. */
function plantFacts(ask: Asked, { drawing, own }: Words): readonly Fact[] {
  const { people, site, stage, version, wired } = ask;
  const { facts } = drawing.cover;
  const { discom, load } = joinedRows(ask, drawing);
  const known = (name: string, says: string | null): readonly Fact[] =>
    says === null || says === '' ? [] : [[name, says]];
  return [
    ...known(facts.customer, people.customer),
    ...known(facts.address, site.address),
    ...(wired?.wiring.grid === 'none' ? [] : [...known(...discom), ...known(...load)]),
    ...systemRows(ask, drawing),
    [own.drawings, own.version(stage, version)],
  ];
}

function contactTable({ company: { name, address } }: Asked, { own }: Words): HandoverTable {
  const { installer, address: at, phone } = own.contact;
  return factsTable(own.part.contact, [
    [installer, name],
    ...(address === null ? [] : [[at, address] as const]),
    [phone, null],
  ]);
}

/** Each inverter by its number, and each small one by its line. */
function invertersNamed({ wired }: Asked, { drawing, own }: Words): readonly string[] {
  if (wired === null) return [];
  const { boxes, strings } = wired.read;
  return [
    ...boxes.map(({ nth }) => drawing.inverter(boxes.length === 1 ? null : nth)),
    ...strings.flatMap(({ line, nth }) =>
      Array.from({ length: line?.units ?? 0 }, (_, i) => own.unitOf(nth, i + 1)),
    ),
  ];
}

function completionTables(ask: Asked, words: Words): readonly HandoverTable[] {
  const { own, drawing } = words;
  const panels = (ask.document.panels?.rows ?? []).reduce((sum, row) => sum + panelsIn(row), 0);
  const inverters = invertersNamed(ask, words);
  const told = { note: own.labels, behind: own.listBehind };
  const nths = Array.from({ length: panels }, (_, i) => drawing.count(i + 1));
  return [
    factsTable(own.part.plant, plantFacts(ask, words)),
    askedTable(own.part.days, own.days),
    ...(inverters.length === 0 ? [] : [numbersTable(own.part.inverterNumbers, inverters, told)]),
    numbersTable(own.part.panelNumbers, nths, told),
    signsTable(own.part.hands, own.sign, own.handedBy),
  ];
}

const TABLES: Readonly<
  Record<HandoverPaperKind, (ask: Asked, words: Words) => readonly HandoverTable[]>
> = {
  manual: (ask, words) => [
    factsTable(words.own.part.plant, plantFacts(ask, words)),
    contactTable(ask, words),
    ...manualTables(ask, words),
  ],
  tests: (ask, words) => {
    const { own } = words;
    const made = ask.steel?.made ?? null;
    return [
      ...testTablesOf(siteTestsOf(ask.document, { made, wired: ask.wired }, ask.rules), words),
      askedTable(own.part.meters, own.meters),
      signsTable(own.part.hands, own.sign, own.testedBy),
    ];
  },
  completion: completionTables,
};

/** What the design has not yet, and this paper would say. */
function lacksOf(
  kind: HandoverPaperKind,
  { wired, steel, stage, yearKwh }: Asked,
  { lacks }: HandoverWords,
): readonly string[] {
  return [
    ...(kind !== 'manual' && stage !== 'as_built' ? [lacks.not_built] : []),
    ...(feedingOf(wired) === null ? [lacks.wiring] : []),
    ...(kind === 'tests' && steel === null ? [lacks.steel] : []),
    ...(kind === 'manual' && yearKwh === null ? [lacks.year] : []),
    ...(kind === 'manual' && yearKwh === 'unread' ? [lacks.year_unread] : []),
  ];
}

/** One of the papers after the build; `null`: the design has no panel, so nothing is built from it. */
export function handoverOf(
  kind: HandoverPaperKind,
  asked: HandoverAsk,
  words: Words,
): HandoverSaid | null {
  if ((asked.document.panels?.rows ?? []).length === 0) return null;
  const ask: Asked = { ...asked, ...planOf(asked) };
  return {
    lacks: lacksOf(kind, ask, words.own),
    tables: TABLES[kind](ask, words),
    notes: words.own.notes[kind],
  };
}
