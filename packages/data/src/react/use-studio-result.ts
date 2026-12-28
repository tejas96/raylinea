'use client';
import type { DesignDetail } from '@raylinea/contracts';
import {
  type CountedStep,
  can,
  type FormatPack,
  holdsOutright,
  type StepInHand,
  type StudioDocument,
} from '@raylinea/domain';
import { bomOf } from '@raylinea/domain/studio-kernel';
import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import type { WiringSaid } from './approval-lines';
import { designCountOf } from './design-count-of';
import { designSizeOf, yearComingOf } from './design-size-of';
import { panelsCommitOf } from './panels-commit';
import { firstNoteOf, listNotesOf, noMeterOf, notesOf, type ResultReads } from './result-notes-of';
import type { BomShown, CustomerLook, ResultScreen } from './result-screen-view';
import { useSameFields } from './same-data';
import { useStableMoves } from './stable-moves';
import { legOffersOf } from './steel-leg-sheets-of';
import { worstSaving } from './studio-save-queue';
import { useApproval } from './use-approval';
import { useBomChanges } from './use-bom-changes';
import { useBomItems } from './use-bom-items';
import { useBomMoney } from './use-bom-money';
import { useBomPapers } from './use-bom-papers';
import { type CustomerShown, customerLookOf } from './use-customer-look';
import { useDesignProposal } from './use-design-proposal';
import type { DesignYearRead } from './use-design-year';
import type { useEnergyHand } from './use-energy-hand';
import { useEnergyPaper } from './use-energy-paper';
import { useEnergyWindow } from './use-energy-window';
import { type HouseSunGround, useHouseSun } from './use-house-sun';
import type { PanelSuns } from './use-panel-suns';
import type { ResultWindow } from './use-result-window';
import { useSession } from './use-session';
import { siteSeenOf } from './use-site-form';

/**
 * The steps done far enough that a line the BOM no longer has is gone. A wiring with no string yet is not,
 * though its boxes are counted: its cables wait for their strings.
 */
function stepsDone({ structure, wiring }: ResultReads): ReadonlySet<CountedStep> {
  const strung = wiring.kind === 'made' && wiring.value.wired.wiring.strings.length > 0;
  return new Set([
    ...(structure.kind === 'made' ? (['structure'] as const) : []),
    ...(strung ? (['wiring'] as const) : []),
  ]);
}

/** The BOM of the design as it stands, counted behind the window that opens. */
function useBomCounted(open: boolean, document: StudioDocument | null, reads: ResultReads) {
  // The window stands first; the count comes a moment after it.
  const counts = useDeferredValue(open);
  const { structure: steel, wiring } = reads;
  const count = useCallback(() => {
    const waits = steel.kind === 'making' || wiring.kind === 'making';
    if (document === null || waits) return null;
    const made = steel.kind === 'made' ? steel.value : null;
    return bomOf({
      document,
      steel: made?.steel ?? null,
      walks: made?.walks ?? [],
      screw: made?.screw ?? null,
      wired: wiring.kind === 'made' ? wiring.value.wired : null,
    });
  }, [document, steel, wiring]);
  const bom = useMemo(() => (counts ? count() : null), [counts, count]);
  const coming =
    (steel.kind === 'made' && steel.coming) || (wiring.kind === 'made' && wiring.coming);
  const done = useMemo(() => stepsDone({ structure: steel, wiring }), [steel, wiring]);
  return { bom, count, coming, done, wired: wiring.kind === 'made' ? wiring.value.wired : null };
}

type Approval = Parameters<typeof useApproval>[0];

/** The window over a design with panels. The signs in the place of the BOM close what stands open in it. */
const windowOver = (
  { at, to }: ResultWindow,
  has: boolean,
  closeBom: () => void,
): ResultWindow => ({
  at: has ? at : null,
  to: (next) => {
    if (next?.tab !== 'bom') closeBom();
    to(next);
  },
});

/** The BOM and the energy of a year stand over the whole house; the signs beside it. */
const coversHouse = (at: ResultWindow['at']) => at?.tab === 'bom' || at?.tab === 'energy';

const leadOf = (opened: DesignDetail | null) => opened?.subject.leadId ?? null;

/**
 * The Result step as the studio holds it: the size of the design, the BOM counted from what the steps
 * before worked out, what a person changes of it, the two signs, and what the customer sees.
 */
export function useStudioResult(
  input: ResultReads &
    HouseSunGround & {
      readonly designId: string;
      readonly step: StepInHand;
      readonly document: StudioDocument | null;
      readonly suns: PanelSuns;
      readonly sun: DesignYearRead;
      /** What a person says of the losses of the year. */
      readonly energy: ReturnType<typeof useEnergyHand>;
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
      readonly opened: DesignDetail | null;
      /** The design is read again, its drawing and its site: it was saved elsewhere. */
      readonly readAgain: () => Promise<unknown>;
      /** What stands open over the result. */
      readonly window: ResultWindow;
      /** What an engineer checks of the wiring before a sign. */
      readonly signs: WiringSaid | null;
      /** A quiet write: shown and saved, asked of nobody. */
      readonly system: Approval['write'];
    } & Pick<
      Approval,
      'queue' | 'saving' | 'facts' | 'scene' | 'rows' | 'objects' | 'drawn' | 'engineer' | 'toThing'
    > &
    Pick<Parameters<typeof useDesignProposal>[0], 'queue'> &
    Pick<Parameters<typeof useBomChanges>[0], 'history' | 'latest' | 'editable'> &
    Parameters<typeof panelsCommitOf>[0] & { readonly formats: FormatPack },
): ResultScreen {
  const { step, document, suns, sun, structure, wiring, unfit, heldWrong, steelToCheck, formats } =
    input;
  const here = step === 'result';
  const size = useMemo(() => designSizeOf(document, suns, sun), [document, suns, sun]);
  const has = size.panels > 0;
  const notes = useMemo(
    () =>
      here && has ? notesOf({ structure, wiring }, { unfit, held: heldWrong, steelToCheck }) : [],
    [here, has, structure, wiring, unfit, heldWrong, steelToCheck],
  );
  const firstNote = useMemo(() => firstNoteOf(notes), [notes]);
  const over = has ? input.window.at : null;
  const open = over?.tab === 'bom';
  // A sign keeps what its version counts, as a paper does.
  const {
    coming,
    count: countBom,
    ...counts
  } = useBomCounted(over !== null && over.tab !== 'energy', document, { structure, wiring });
  const counted = { ...counts, bom: open ? counts.bom : null };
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
  // The window may be closed since a sign was pressed: what it is of is counted then.
  const countNow = () => {
    const now = counts.bom ?? countBom();
    return now && document && designCountOf(now, document, size, { suns, sun });
  };
  const siteNow = () => input.opened && siteSeenOf(input.opened);
  const yearComing = yearComingOf(size.year, sun);
  const { papers, ...paper } = useBomPapers({
    ...{ designId: input.designId, kw: size.kwp, open, choice: held.printing },
    ...{ bom: held.bom, counting: coming || held.counting, notes: listNotes },
    ...{ listNow: bom.listNow, latest: input.latest, rates: rates.queue },
    ...{ count: countNow, site: siteNow, yearComing },
    ...{ queue: input.queue, readAgain: input.readAgain },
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
  const window = windowOver(input.window, has, bom.closeIt);
  const closeWindow = () => window.to(null);
  const look = customerLookOf(input.customer, unfit, () => void input.toStep('panels'));
  const { stands, unfit: count, ...looks } = look;
  const customer = useSameFields<CustomerLook>({ stands, unfit: count, ...useStableMoves(looks) });
  const openBom = () => {
    window.to({ tab: 'bom' });
    bom.openIt();
  };
  const countedOn = {
    ...{ count: () => (coming ? null : countNow()), site: siteNow },
    yearComing: () => yearComing,
    year: () => size.year,
  };
  const approval = useApproval({
    ...input,
    ...{ window, has, here, looked: stands === 'open' },
    ...{ steel: structure, wiring: input.signs },
    write: input.system,
    timeZone: formats.timeZone,
    now: countedOn,
    toStep: (next) => void input.toStep(next),
    print: () => {
      openBom();
      bom.moves.startPrint();
    },
  });
  const sunOf = useHouseSun(input);
  const proposal = useDesignProposal({
    ...{ designId: input.designId, leadId: leadOf(input.opened), on: here && has },
    ...{ saving: input.saving, queue: input.queue, latest: input.latest, rates: rates.queue },
    ...{ now: countedOn, readAgain: input.readAgain, sunOf },
    house: input.customer.house,
  });
  const year = useEnergyWindow({
    ...{ document, size, suns, sun, formats, open: over?.tab === 'energy' },
    ...{ editable: input.editable, hand: input.energy.hand, lossMoves: input.energy.moves },
  });
  const { energy } = year;
  const report = useEnergyPaper({
    ...{ designId: input.designId, energy, size, now: countedOn, sunOf },
    ...{ latest: input.latest, queue: input.queue, readAgain: input.readAgain },
    house: input.customer.house,
  });
  const footOpen = [stands, list, energy, approval.screen.shown, proposal.asks].some(
    (part) => part !== null,
  );
  const saving = worstSaving([rates.saving, own.saving, year.saving]);
  const moves = useStableMoves<ResultScreen['moves']>({
    ...{ openBom, closeBom: closeWindow, letGo: rates.letGo },
    openEnergy: () => window.to({ tab: 'energy' }),
    sendAgain: () => {
      items.again();
      year.again();
      const line = rates.again();
      if (line === null) return;
      if (!open) openBom();
      bom.openRate(line);
    },
    toStep: (next) => void input.toStep(next),
    toNote: (note) =>
      note.kind === 'to_check' ? input.toSteelWaiting() : void input.toStep(note.step),
    leave: closeWindow,
    back: () => {
      if (stands !== null) customer.close();
      else if (proposal.asks !== null) proposal.moves.close();
      else if (![approval, paper, bom, report, year].some((part) => part.back())) closeWindow();
      return footOpen;
    },
  });
  return useSameFields<ResultScreen>({
    ...{ here, size, yearOpens: year.opens, noMeter: noMeterOf(wiring), note: firstNote },
    ...{ list, energy, energyPaper: report.screen },
    covers: coversHouse(over),
    ...{ bomActs, customer, footOpen, moves, saving, approval: approval.screen },
    proposal,
    unsent: rates.waits || saving !== 'saved',
  });
}
