'use client';
import {
  BOM_LEFT_STEP,
  type Bom,
  COUNTED_STEPS,
  type CountedStep,
  can,
  type FormatPack,
  holdsOutright,
  type StepInHand,
  type StudioDocument,
} from '@raylinea/domain';
import { bomOf } from '@raylinea/domain/studio-kernel';
import { useDeferredValue, useMemo, useState } from 'react';
import { designCountOf } from './design-count-of';
import { designSizeOf } from './design-size-of';
import { panelsCommitOf } from './panels-commit';
import type { ResultNote } from './result-note-view';
import type { BomShown, CustomerLook, ResultScreen } from './result-screen-view';
import { useSameFields } from './same-data';
import { useStableMoves } from './stable-moves';
import { legOffersOf } from './steel-leg-sheets-of';
import type { SteelCounted } from './steel-read-of';
import type { StepRead } from './step-read';
import { worstSaving } from './studio-save-queue';
import { useBomChanges } from './use-bom-changes';
import { useBomItems } from './use-bom-items';
import { useBomMoney } from './use-bom-money';
import { useBomPapers } from './use-bom-papers';
import { type CustomerShown, customerLookOf } from './use-customer-look';
import type { PanelSuns } from './use-panel-suns';
import { useSession } from './use-session';
import type { SunYieldRead } from './use-sun-yield';
import type { WiringCounted } from './wiring-counted';

interface Reads extends Readonly<Record<CountedStep, StepRead<unknown>>> {
  readonly structure: StepRead<SteelCounted>;
  readonly wiring: StepRead<WiringCounted>;
}

/** Whether the design's wiring has no meter. */
const noMeterOf = (wiring: Reads['wiring']): boolean =>
  wiring.kind === 'made' && wiring.value.wired.wiring.grid === 'none';

/** The warnings of the site, all in one note: one press puts any of them right. */
function siteNoteOf([first, ...more]: WiringCounted['warns']): readonly ResultNote[] {
  return first === undefined ? [] : [{ kind: 'site', step: 'wiring', faults: [first, ...more] }];
}

/** What each step before says of itself, the most serious first: panels that no longer fit, rows their roof does not hold, what Structure has to check, faults, a step that failed, one not done, panels left over, what the site still needs, a house with no meter. */
function notesOf(
  reads: Reads,
  {
    unfit,
    held,
    steelToCheck,
  }: { readonly unfit: number; readonly held: number; readonly steelToCheck: number },
): readonly ResultNote[] {
  const wired = reads.wiring.kind === 'made' ? reads.wiring.value : null;
  const failed = COUNTED_STEPS.flatMap((step): ResultNote[] => {
    const read: StepRead<unknown> = reads[step];
    return read.kind === 'failed' ? [{ kind: 'failed', step, retry: read.retry }] : [];
  });
  const notDone = COUNTED_STEPS.flatMap((step): ResultNote[] =>
    reads[step].kind === 'none' ? [{ kind: 'not_done', step }] : [],
  );
  const wiring = (kind: 'faults' | 'free', count: number): readonly ResultNote[] =>
    count > 0 ? [{ kind, step: 'wiring', count }] : [];
  // Rows held wrong have their own line, which leads to the same step.
  const steel = held === 0 && reads.structure.kind === 'made' ? steelToCheck : 0;
  return [
    ...(unfit > 0 ? [{ kind: 'unfit', step: 'panels', count: unfit } as const] : []),
    ...(held > 0 ? [{ kind: 'hold', step: 'structure', count: held } as const] : []),
    ...(steel > 0 ? [{ kind: 'to_check', step: 'structure', count: steel } as const] : []),
    ...wiring('faults', wired?.red ?? 0),
    ...failed,
    ...notDone,
    ...wiring('free', wired?.free ?? 0),
    ...siteNoteOf(wired?.warns ?? []),
    ...(noMeterOf(reads.wiring) ? [{ kind: 'no_meter', step: 'wiring' } as const] : []),
  ];
}

/**
 * The steps done far enough that a line the BOM no longer has is gone. A wiring with no string yet is not,
 * though its boxes are counted: its cables wait for their strings.
 */
function stepsDone({ structure, wiring }: Reads): ReadonlySet<CountedStep> {
  const strung = wiring.kind === 'made' && wiring.value.wired.wiring.strings.length > 0;
  return new Set([
    ...(structure.kind === 'made' ? (['structure'] as const) : []),
    ...(strung ? (['wiring'] as const) : []),
  ]);
}

/** The BOM of the design as it stands, counted behind the window that opens. */
function useBomCounted(open: boolean, document: StudioDocument | null, reads: Reads) {
  // The window stands first; the count comes a moment after it.
  const counts = useDeferredValue(open);
  const { structure: steel, wiring } = reads;
  const bom = useMemo(() => {
    const waits = steel.kind === 'making' || wiring.kind === 'making';
    if (!counts || document === null || waits) return null;
    const made = steel.kind === 'made' ? steel.value : null;
    return bomOf({
      document,
      steel: made?.steel ?? null,
      walks: made?.walks ?? [],
      screw: made?.screw ?? null,
      wired: wiring.kind === 'made' ? wiring.value.wired : null,
    });
  }, [counts, document, steel, wiring]);
  const coming =
    (steel.kind === 'made' && steel.coming) || (wiring.kind === 'made' && wiring.coming);
  const done = useMemo(() => stepsDone({ structure: steel, wiring }), [steel, wiring]);
  return { bom, coming, done, wired: wiring.kind === 'made' ? wiring.value.wired : null };
}

/** The one line over the first screen: the most serious; with neither step done it names both. */
function firstNoteOf(notes: readonly ResultNote[]): ResultNote | null {
  const [first = null, ...others] = notes;
  if (first?.kind !== 'not_done') return first;
  const also = others.find((note) => note.kind === 'not_done');
  return also === undefined ? first : { ...first, also: also.step };
}

/** The notes over the BOM: the steps' own, and what they hold that no line counts. */
const listNotesOf = (notes: readonly ResultNote[], bom: Bom | null): readonly ResultNote[] => [
  ...notes,
  ...COUNTED_STEPS.flatMap((step): ResultNote[] => {
    const own = bom?.left.filter(({ kind }) => BOM_LEFT_STEP[kind] === step) ?? [];
    return own.length === 0 ? [] : [{ kind: 'left', step, left: own }];
  }),
];

/**
 * The Result step as the studio holds it: the size of the design, the BOM counted from what the steps
 * before worked out, what a person changes of it, and what the customer sees.
 */
export function useStudioResult(
  input: Reads & {
    readonly designId: string;
    readonly step: StepInHand;
    readonly document: StudioDocument | null;
    readonly suns: PanelSuns;
    readonly sun: SunYieldRead;
    /** The panels that no longer fit where they stand. */
    readonly unfit: number;
    /** The rows held in a way their roof does not take. */
    readonly heldWrong: number;
    /** What the Structure step has to put right. */
    readonly steelToCheck: number;
    readonly customer: CustomerShown;
    readonly toStep: (step: StepInHand) => boolean;
    /** Into the Structure step, with what waits there open. */
    readonly toSteelWaiting: () => void;
    readonly documentQuery: { readonly refetch: () => Promise<unknown> };
  } & Pick<Parameters<typeof useBomPapers>[0], 'queue'> &
    Pick<Parameters<typeof useBomChanges>[0], 'history' | 'latest' | 'editable'> &
    Parameters<typeof panelsCommitOf>[0] & { readonly formats: FormatPack },
): ResultScreen {
  const { step, document, suns, sun, structure, wiring, unfit, heldWrong, steelToCheck, formats } =
    input;
  const here = step === 'result';
  const [bomOpen, setBomOpen] = useState(false);
  const size = useMemo(() => designSizeOf(document, suns, sun), [document, suns, sun]);
  const has = size.panels > 0;
  const notes = useMemo(
    () =>
      here && has ? notesOf({ structure, wiring }, { unfit, held: heldWrong, steelToCheck }) : [],
    [here, has, structure, wiring, unfit, heldWrong, steelToCheck],
  );
  const firstNote = useMemo(() => firstNoteOf(notes), [notes]);
  const open = here && has && bomOpen;
  const { coming, ...counted } = useBomCounted(open, document, { structure, wiring });
  const sections = useMemo(() => legOffersOf(formats.steel), [formats.steel]);
  // Who may see what things cost: without it no price is asked for, and none is shown.
  const roles = useSession().user?.tenant?.roles ?? [];
  const prices = can(roles, 'onboarding.manage_catalog');
  /** The two cables of the open card, as their rates stand: those are asked for the list the card is of. */
  const [apart, setApart] = useState(false);
  const bom = useBomChanges({
    ...{ ...counted, open, coming, sections, apart, looks: prices },
    ...{ history: input.history, latest: input.latest, editable: input.editable },
    commit: panelsCommitOf(input, 'bom'),
  });
  const listNotes = useMemo(() => listNotesOf(notes, counted.bom), [notes, counted.bom]);
  const held = useSameFields(bom.held);
  const rates = useBomMoney({
    ...{ designId: input.designId, allowed: prices, bom: held.bom, open },
    ...{ still: !coming && !held.counting, openAt: bom.openRate },
    ...{
      card: held.card?.line.key ?? null,
      opening: bom.opening,
      types: holdsOutright(roles, 'onboarding.manage_catalog'),
    },
  });
  const pair = held.card?.twin && ([held.card.line.key, held.card.twin.line.key] as const);
  const apartNow = pair ? rates.apart(...pair) : false;
  if (apartNow !== apart) setApart(apartNow);
  const { items, setEvery, ...own } = useBomItems(open && input.editable);
  const { money } = rates;
  const { papers, ...paper } = useBomPapers({
    ...{ designId: input.designId, kw: size.kwp, open, choice: held.printing },
    ...{ bom: held.bom, counting: coming || held.counting, notes: listNotes },
    ...{ listNow: bom.listNow, latest: input.latest, rates: rates.queue },
    count: () =>
      counted.bom && document && designCountOf(counted.bom, document, size, { suns, sun }),
    yearComing: size.year.kind === 'coming' || (size.year.kind === 'known' && size.year.coming),
    ...{ queue: input.queue, readAgain: input.documentQuery.refetch },
  });
  const list = useMemo(
    (): BomShown | null =>
      open ? { ...held, coming, notes: listNotes, money, items, papers } : null,
    [open, held, coming, listNotes, money, items, papers],
  );
  const bomActs = useStableMoves<ResultScreen['bomActs']>({
    ...{ ...bom.moves, ...rates.moves, ...paper.moves, setEvery },
    act: (what, key, twin) => {
      const before = what.do === 'words' && what.to.name !== undefined ? bom.listNow() : null;
      bom.moves.act(what, key, twin);
      const after = before && bom.listNow();
      if (before !== null && after !== null) rates.renamed(key, before, after);
    },
    together: (on) => {
      bom.moves.together(on);
      if (on && pair) rates.pair(...pair);
    },
    add: (item, more) => {
      // What did not go into the design is priced nowhere, and no new design has it.
      if (!bom.moves.add(item)) return;
      if (more?.priced) rates.sayItem(item, more.priced);
      if (more?.every) setEvery(item, true);
    },
  });
  const closeBom = () => {
    setBomOpen(false);
    bom.closeIt();
  };
  const look = customerLookOf(input.customer, unfit, () => void input.toStep('panels'));
  const { stands, unfit: count, ...looks } = look;
  const customer = useSameFields<CustomerLook>({ stands, unfit: count, ...useStableMoves(looks) });
  const footOpen = stands !== null || list !== null;
  const openBom = () => {
    setBomOpen(true);
    bom.openIt();
  };
  const saving = worstSaving([rates.saving, own.saving]);
  const moves = useStableMoves<ResultScreen['moves']>({
    ...{ openBom, closeBom, letGo: rates.letGo },
    sendAgain: () => {
      items.again();
      const line = rates.again();
      if (line === null) return;
      if (!open) openBom();
      bom.openRate(line);
    },
    toStep: (next) => void input.toStep(next),
    toNote: (note) =>
      note.kind === 'to_check' ? input.toSteelWaiting() : void input.toStep(note.step),
    leave: closeBom,
    back: () => {
      if (stands !== null) customer.close();
      else if (!paper.back() && !bom.back()) closeBom();
      return footOpen;
    },
  });
  return useSameFields<ResultScreen>({
    ...{ here, size, noMeter: noMeterOf(wiring), note: firstNote, list },
    ...{ bomActs, customer, footOpen, moves, saving },
    unsent: rates.waits || saving !== 'saved',
  });
}
