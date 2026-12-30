'use client';
import {
  type DesignSignKind,
  holdsOutright,
  localDate,
  type StepInHand,
  signsAsOwnWork,
} from '@raylinea/domain';
import { useEffect, useMemo, useState } from 'react';
import {
  electricLinesOf,
  linesOnHouse,
  plainChecksOf,
  steelLinesOf,
  thingsLookedAt,
  type WiringSaid,
} from './approval-lines';
import { aboutThing, type SteelTables, thingAt } from './approval-pick';
import type {
  ApprovalMoves,
  ApprovalPage,
  ApprovalScreen,
  ApprovalShown,
  SignAbout,
  SignPage,
  SignShown,
  SignsKnown,
  SignsUnread,
} from './approval-view';
import { useSameData, useSameFields } from './same-data';
import { firstSignOf, signedNowOf, signsKnownOf, signsSaidOf, wantsSign } from './signs-known';
import { useStableMoves } from './stable-moves';
import type { EngineerScreen } from './steel-follow-view';
import type { StepRead } from './step-read';
import { useApprovalSends } from './use-approval-sends';
import { approvalAt, type ResultWindow, type ResultWindowAt } from './use-result-window';
import { useSession } from './use-session';
import { useSignLists } from './use-sign-list';
import { type SignsHouse, useSignsHouse, useSignsOnHouse } from './use-signs-on-house';

export const SIGNS_DESIGNS = 'studio.approve_designs';

type Sends = Parameters<typeof useApprovalSends>[0];

/** What a person did on a page of the window: gone with it. */
interface InHand {
  readonly at: string | null;
  /** The line looked at last: a note is about it, as long as no other thing is picked. */
  readonly looked: SignAbout | null;
  readonly picking: boolean;
  readonly about: SignAbout | null;
}
const NOTHING: InHand = { at: null, looked: null, picking: false, about: null };

/** Who may sign sees what to check at once, where there is no sign that something else is said of first. */
const pageOf = (page: ApprovalPage, maySign: boolean, sign: SignShown | undefined): ApprovalPage =>
  page === 'stands' && maySign && sign !== undefined && isToCheck(sign) ? 'list' : page;

const NO_TABLES: SteelTables = [];
const tablesOf = (engineer: EngineerScreen | null): SteelTables => engineer?.tables ?? NO_TABLES;

const isToCheck = ({ state, empty }: SignShown): boolean =>
  !empty && state !== 'approved' && state !== 'outdated';

/** The page that a page was opened from: over an old sign what to check is a page of its own. */
const cameFrom = (open: SignsOpen | null, sign: SignShown | undefined): SignPage => {
  if (open?.page === 'roof') return open.from;
  const over = open?.page === 'sign' || open?.page === 'back';
  return sign?.state === 'outdated' && over ? 'list' : 'stands';
};

/**
 * The line of the first screen: still to come while nothing is known, or while the design changed since. Signs that
 * were never read are only said in their window: an api older than them has none.
 */
function firstLineOf(
  known: SignsKnown | null,
  unread: SignsUnread | null,
  leftOf: Parameters<typeof signsSaidOf>[1],
): ApprovalScreen['said'] {
  if (unread === 'coming') return { kind: 'coming' };
  if (known === null) return null;
  return unread === null ? signsSaidOf(known, leftOf) : { kind: 'unread' };
}

/** What a page may say of the signs: one that says how they stand says nothing that may not be so any more. */
function saidOnPage(
  page: ApprovalPage,
  known: SignsKnown | null,
  { sure, unread }: { readonly sure: boolean; readonly unread: SignsUnread },
): Pick<ApprovalShown, 'known' | 'unread'> {
  const hidden = known === null || (!sure && (page === 'stands' || page === 'list'));
  return hidden ? { known: null, unread } : { known, unread: null };
}

/** What the pin stands on: the thing a note is written about, or the one that the open sign was sent back for. */
function markedOf(about: SignAbout | null, open: SignsOpen | null, known: SignsKnown | null) {
  if (open === null) return null;
  if (open.page === 'back') return about && { named: about.what, things: about.things };
  const { state, line } = known?.signs[open.kind] ?? {};
  const point = state === 'returned' ? line?.point : null;
  return point ? { named: point.title, things: point.things } : null;
}
type SignsOpen = Extract<ResultWindowAt, { tab: 'approval' }>;
const signsOpenOf = ({ at }: ResultWindow): SignsOpen | null =>
  at?.tab === 'approval' ? at : null;

/** The person asked for a sign, and an engineer, find it as the first thing to do. */
const isCalled = (
  known: SignsKnown | null,
  me: string,
  roles: Parameters<typeof signsAsOwnWork>[0],
): boolean =>
  known !== null &&
  Object.values(known.signs).some(wantsSign) &&
  (known.ask?.to.userId === me || signsAsOwnWork(roles));

/** No sign was ever given: none counts after a change either, so nothing waits for the answer. */
const isBare = ({ signs }: SignsKnown): boolean =>
  Object.values(signs).every(({ line }) => line === null);

/** What is known of the signs is of the design as it stands now. */
const isSure = (now: unknown, known: SignsKnown | null): boolean =>
  now !== null || (known !== null && isBare(known));

/**
 * The two signs of the design in the Result step: what an engineer checks, the sign, a design sent back, and the
 * ask for a sign. A person who may not sign reads where the signs stand, and asks.
 */
export function useApproval(
  input: Omit<Sends, 'me' | 'on' | 'onSent'> &
    SignsHouse & {
      readonly window: ResultWindow;
      /** The design has panels. */
      readonly has: boolean;
      /** The Result step is in hand. */
      readonly here: boolean;
      /** The customer looks on: whether the design is a draft is said there too, from any step. */
      readonly looked: boolean;
      readonly editable: boolean;
      readonly engineer: EngineerScreen | null;
      readonly steel: StepRead<unknown>;
      readonly wiring: WiringSaid | null;
      readonly timeZone: string;
      readonly toStep: (step: StepInHand) => void;
      /** To the step of a thing, with it in hand there. */
      readonly toThing: ApprovalMoves['toThing'];
      readonly print: () => void;
    },
): { readonly screen: ApprovalScreen; readonly back: () => boolean } {
  const { window, document, engineer, steel, wiring } = input;
  const here = input.has && input.here;
  const { user } = useSession();
  const roles = user?.tenant?.roles ?? [];
  const me = useSameData({ userId: user?.id ?? '', name: user?.name ?? '' });
  const maySign = holdsOutright(roles, SIGNS_DESIGNS);
  const [hand, setHand] = useState(NOTHING);
  const open = here ? signsOpenOf(window) : null;
  if (open === null && hand !== NOTHING) setHand(NOTHING);

  const lines = {
    steel: useMemo(() => steelLinesOf(engineer, steel), [engineer, steel]),
    electric: useMemo(() => electricLinesOf(wiring), [wiring]),
  };
  const house = useSignsHouse(input, here);
  const { lists, tick, clear } = useSignLists(
    useMemo(() => linesOnHouse(lines.steel, house), [lines.steel, house]),
    useMemo(() => linesOnHouse(lines.electric, house), [lines.electric, house]),
  );
  const plain = useMemo(() => plainChecksOf(wiring), [wiring]);
  const toPage = (page: SignPage, kind: DesignSignKind) => {
    // A press that failed with the window closed is told as it opens again.
    if (open !== null) sends.forget();
    setHand((was) => (page === 'back' ? { ...NOTHING, about: was.looked } : NOTHING));
    window.to(approvalAt(kind, page));
  };
  const kind = open?.kind ?? 'steel';
  // Asked as the answer comes: the window may be closed since the press.
  const still = useStableMoves({ open: () => signsOpenOf(window) !== null });
  const reads = input.has && (input.here || input.looked);
  const sends = useApprovalSends({
    ...input,
    ...{ me: me.userId, on: reads },
    onSent: (sent) => {
      // With both signs on the page, the one sent is not always the one in hand.
      const of = sent.what === 'sign' ? sent.kind : kind;
      if (sent.what === 'sign') clear(of);
      if (still.open()) toPage('stands', of);
    },
  });
  const isOpen = open !== null;
  const { forget } = sends;
  useEffect(() => (isOpen ? forget : undefined), [isOpen, forget]);

  const { now, last } = sends;
  const known = useMemo(
    () => (last === null || document === null ? null : signsKnownOf(last, document)),
    [last, document],
  );
  const sure = isSure(now, known);
  const unread = sure ? null : sends.unread;
  const said = firstLineOf(known, unread, (sign) => (maySign ? lists[sign].left : null));
  const calls = maySign && here && sure && isCalled(known, me.userId, roles);

  const { about } = hand;
  const tables = tablesOf(engineer);
  const { place, pin, goTo } = useSignsOnHouse(
    house,
    open !== null,
    markedOf(about, open, known),
    tables,
  );
  const lineOf = (sign: DesignSignKind) => known?.signs[sign].line ?? null;
  const show = (page: SignPage, sign: DesignSignKind) => {
    toPage(page, sign);
    if (page !== 'returned') return;
    goTo(lineOf(sign)?.point?.things ?? []);
  };
  const moves = useStableMoves<ApprovalMoves>({
    open: (sign) => toPage('stands', sign ?? firstSignOf(known)),
    openSaid: () => {
      if (said?.kind === 'returned') show('returned', said.sign);
      else toPage('stands', firstSignOf(known));
    },
    pick: (sign) => toPage('stands', sign),
    toPage: (page) => toPage(page, kind),
    tick: (key) => tick(kind, key),
    look: ({ key, things: of }) => {
      if (!goTo(of)) return;
      const met = lists[kind].lines.find((each) => each.key === key);
      const step = kind === 'steel' ? 'structure' : 'wiring';
      const looked: SignAbout | null =
        met === undefined ? null : { what: met.said, step, things: of };
      setHand((was) => ({ ...was, at: key, looked }));
    },
    toList: () => setHand((was) => ({ ...was, at: null })),
    sign: (written, ticks) => sends.sign(kind, written, ticks),
    sendBack: (note) => sends.sendBack(kind, note),
    takeBack: (sign) => {
      const given = lineOf(sign);
      if (given !== null) sends.takeBack(sign, given.id);
    },
    ask: sends.ask,
    toSigned: (sign) => {
      const given = lineOf(sign);
      if (given !== null && input.editable) sends.toVersion(given.version);
    },
    toThing: input.toThing,
    toStep: input.toStep,
    print: input.print,
    startPicking: () => setHand((was) => ({ ...was, picking: true })),
    stopPicking: () => setHand((was) => ({ ...was, picking: false })),
    dropAbout: () => setHand((was) => ({ ...was, about: null })),
    readAgain: sends.readAgain,
    pickAt: (press) => {
      const met = house === null ? null : thingAt(press, house, tables);
      if (met !== null) setHand((was) => ({ ...was, picking: false, about: aboutThing(met) }));
    },
  });
  const steelFacts = useMemo(
    () =>
      engineer && {
        ...engineer,
        look: (to: Parameters<EngineerScreen['look']>[0]) =>
          moves.look({ key: JSON.stringify(to), things: thingsLookedAt(document, to) }),
      },
    [engineer, document, moves],
  );
  const saidNow = useSameData(reads ? said : null);
  const signedNow = useSameData(signedNowOf(known, sure));
  const { sending } = sends;
  const state = known?.signs[kind];
  const page = pageOf(open?.page ?? 'stands', maySign, state);
  const shown = useSameFields<ApprovalShown>({
    ...{
      ...{ page, kind, from: cameFrom(open, state) },
      ...saidOnPage(page, known, { sure, unread: sends.unread }),
      me,
      today: localDate(Date.now(), input.timeZone),
      designId: input.designId,
      maySign,
      mayEdit: input.editable,
    },
    ...{ lists, steel: steelFacts, electric: plain, sending },
    ...{ at: hand.at, picking: hand.picking, about },
  });
  const screen = useSameFields<ApprovalScreen>({
    ...{ said: saidNow, calls, shown: open === null ? null : shown },
    ...{ ...signedNow, unread },
    ...{ place, pin, moves },
  });
  /** One step back inside the window; `false` where the window itself is what closes. */
  const back = () => {
    if (open === null) return false;
    if (hand.picking) moves.stopPicking();
    else if (hand.at !== null) moves.toList();
    else if (open.page === 'stands' || open.page === 'returned') return false;
    else toPage(shown.from, kind);
    return true;
  };
  return { screen, back };
}
