'use client';
import type { BomCostAsk } from '@raylinea/contracts';
import {
  BOM_GROUPS,
  type BomGroupName,
  type BomOwn,
  type BoughtBom,
  boughtKeyOf,
  inBos,
  mapRead,
  NOTHING_STANDS,
  ownItemKeyOf,
  type Read,
  type ShownBom,
} from '@raylinea/domain';
import { boughtOf } from '@raylinea/domain/studio-kernel';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { queryKeys } from '../cache/keys';
import { lineIn } from './bom-lines-of';
import {
  type Answered,
  askOf,
  linesOf,
  pricesTroubleOf,
  saidOf,
  sumsOf,
  truthsOf,
} from './bom-money-of';
import type { BomMoney, BomPriced, BomRateMoves, BomSums } from './bom-money-view';
import type { BomRateQueue } from './bom-rate-queue';
import { designHidden, differing, evened, savingOf, waitsForClose } from './bom-rates-held';
import { renamedOf } from './bom-renamed';
import { useRepositories } from './context';
import { useRead } from './read';
import { useSameFields } from './same-data';
import type { SideSaving } from './studio-save-queue';
import { useBomRateQueue } from './use-bom-rate-queue';
import { useConnection } from './use-connection';
import { useSettled } from './use-settled';
import { useTenantId } from './use-tenant-id';

/** − and + pressed fast ask once, for the last count. */
const ASK_WAIT_MS = 250;

/** The server's answer for the counts in sight; one of other counts, or of before a change of a rate, is none. */
function useAnswer(designId: string, ask: string | null, round: number, online: boolean) {
  const repositories = useRepositories();
  const tenantId = useTenantId();
  const settled = useSettled(ask, ASK_WAIT_MS);
  const query = useQuery({
    queryKey: [...queryKeys.studio.design(tenantId, designId), 'bom-cost', settled, round],
    queryFn: async ({ signal }): Promise<Answered> => {
      const asked: BomCostAsk = JSON.parse(settled ?? '');
      return { ask: asked, money: await repositories.bom.cost(designId, asked, signal) };
    },
    enabled: tenantId !== '' && settled !== null && online,
    // The catalog and the price book change it too: an answer is never kept.
    staleTime: 0,
    gcTime: 0,
  });
  const read = useRead(query);
  return { read, settled: settled === ask };
}

/** The sums of the counts in sight; with no connection they are asked again as it comes back. */
function sumsNow(read: Read<Answered>, settled: boolean, online: boolean): Read<BomSums> {
  if (!online) return OFFLINE;
  return settled ? mapRead(read, ({ money }) => sumsOf(money)) : { kind: 'loading' };
}

const OFFLINE = { kind: 'failed', failure: 'no_connection', retry: () => undefined } as const;
const BOS_GROUPS: ReadonlySet<BomGroupName> = new Set(BOM_GROUPS.filter(inBos));
const NO_LINES: BoughtBom = { lines: [], design: null };
const NOT_KNOWN: Pick<BomMoney, 'mayType' | 'suppliers' | 'tax'> = {
  mayType: false,
  suppliers: [],
  tax: { name: '', rates: [] },
};

/**
 * What the BOM costs to buy, asked of the server for the counts in sight and only for a person with the right
 * to money; and the rates they type, which no Undo of the design takes back.
 */
export function useBomMoney({
  designId,
  allowed,
  types,
  bom,
  open,
  still,
  card,
  opening,
  openAt,
}: {
  designId: string;
  allowed: boolean;
  /** The person's role types rates, and does not only see them. */
  types: boolean;
  /** The list; `null` while its count is not there. */
  bom: ShownBom | null;
  /** It is in sight: only then is a price asked. */
  open: boolean;
  /** Its counts are the newest: a sum of others would be wrong beside them. */
  still: boolean;
  /** The line whose card stands open; `null` too while it is counted. */
  card: string | null;
  /** The card that stands open, by its opening. */
  opening: string | null;
  /** The card of a line opens on its rate; `walks`: from one missing rate to the next. */
  openAt: (key: string, walks?: boolean) => void;
}): {
  readonly money: BomMoney | null;
  readonly moves: BomRateMoves;
  /** The rate of an item that was added this moment. */
  readonly sayItem: (item: Omit<BomOwn, 'id'>, priced: BomPriced) => void;
  /** A line has another name: its rate goes with it. */
  readonly renamed: (key: string, before: ShownBom, after: ShownBom) => void;
  /** Whether two lines cost another amount each, or have another tax or supplier. */
  readonly apart: (one: string, other: string) => boolean;
  /** The other of two lines costs what the one does from now on. */
  readonly pair: (one: string, other: string) => void;
  /** Where the rates that were typed stand. */
  readonly saving: SideSaving;
  /** What is typed in the open card is saved for all designs only as it closes: leaving now would lose that. */
  readonly waits: boolean;
  /** What is not saved goes out again. The line whose change the person must decide on; `null`: none. */
  readonly again: () => string | null;
  /** The person leaves without what waits for the card to close. */
  readonly letGo: () => void;
  /** The rates as they stand this moment, also between two renders. */
  readonly queue: Pick<BomRateQueue, 'held' | 'settled'>;
} {
  const { online } = useConnection();
  const { queue, held } = useBomRateQueue(designId, opening, online);
  const [last, setLast] = useState<Answered | null>(null);
  const counted = useMemo(() => (allowed && bom ? boughtOf(bom) : null), [allowed, bom]);
  // A field that is left as its window goes is said after the count went with it.
  const [listed, setListed] = useState(counted);
  if (counted !== null && counted !== listed) setListed(counted);
  const bought = counted ?? listed;
  const asks = useMemo(
    () => (open && counted ? JSON.stringify(askOf(counted)) : null),
    [open, counted],
  );
  const { read, settled } = useAnswer(designId, still ? asks : null, held.round, online);
  const answer = read.kind === 'ready' ? read.value : null;
  if (answer !== null && answer !== last) setLast(answer);
  const { round } = held;
  useEffect(() => {
    if (answer !== null) queue.answered(round, truthsOf(answer.ask, answer.money));
  }, [answer, queue, round]);

  // A rate on its way counts in its line at once, and the sums of before do not have it.
  const going = [...held.sent.values()].some(({ trouble }) => trouble === null);
  const asked = still && settled && !going;
  const sums = useMemo(() => sumsNow(read, asked, online), [read, asked, online]);
  const now = sums.kind === 'ready' ? (answer?.money ?? null) : null;
  const of = useMemo(() => linesOf(bought ?? NO_LINES, held, now, last), [bought, held, now, last]);
  const thingOf = (key: string) => bought?.lines.find((line) => line.key === key)?.thing;
  const thingsOf = (key: string, twin: string | undefined) =>
    [key, twin].flatMap((each) => {
      const thing = each === undefined ? undefined : thingOf(each);
      return thing === undefined ? [] : [thing];
    });
  const things = useMemo(
    () => new Set(bought?.lines.map(({ thing }) => boughtKeyOf(thing))),
    [bought],
  );
  useEffect(() => queue.stands(things), [queue, things]);
  /** The key a change of the line is held under. */
  const heldAt = (key: string) => {
    const thing = thingOf(key);
    return thing === undefined ? '' : boughtKeyOf(thing);
  };
  const moves: BomRateMoves = {
    say: (key, said, book, twin) => {
      // The tick stays as the person sees it, whatever it was before anything was typed. Of two that are
      // bought as one it is on only where it is for both.
      const keeps = [key, twin ?? key].every((each) => of.lines.get(each)?.keeps === true);
      const both = thingsOf(key, twin);
      queue.seen.look(held, both);
      for (const thing of both) {
        queue.say(thing, { set: saidOf(said), keep: false, book });
        if (keeps) queue.tick(thing, true, book);
      }
      if (opening === null || (card !== null && card !== key)) queue.closed();
    },
    enterField: (key, twin) => queue.seen.enter(held, thingsOf(key, twin)),
    leaveField: () => queue.seen.leave(),
    sayPriced: (key, { said, keeps, seen, book }) => {
      const { rate, ...more } = said;
      const thing = thingOf(key);
      const own = of.lines.get(key);
      if (thing === undefined || own === undefined) return;
      // A price for one of a line that is bought by the kilo, or by the piece of a box, is no rate of it: the
      // card asks for that.
      const fits = own.per === (bom && lineIn(bom, key))?.unit;
      if (!fits && rate !== undefined) openAt(key);
      const set = saidOf(fits ? said : more);
      if (Object.keys(set).length === 0) return;
      // Over what this design has the person is asked where the form did not show it, and over what the company
      // saved nothing is written from there.
      queue.say(thing, { set, keep: false, book, seen: seen ?? designHidden(held, thing) });
      if (fits && keeps && own.saved.kind === 'none') queue.tick(thing, true, book);
    },
    keepRate: (key, on, book, twin) => {
      const both = thingsOf(key, twin);
      queue.seen.look(held, both);
      for (const thing of both) queue.tick(thing, on, book);
    },
    takeTheirs: (key) => queue.takeTheirs(heldAt(key)),
    sendAgain: (key) => queue.again(heldAt(key)),
    openRate: openAt,
    find: (what) => {
      const [first] = of[what];
      if (first !== undefined) openAt(first, what === 'missing');
    },
    nextRate: (key) => {
      const order = [...of.lines.keys()];
      const others = of.missing.filter((each) => each !== key);
      const next = others.find((each) => order.indexOf(each) > order.indexOf(key)) ?? others[0];
      if (next !== undefined) openAt(next, true);
    },
  };
  const pricesRead = useMemo(
    () => mapRead(read, ({ money: { tooLarge } }) => ({ tooLarge })),
    [read],
  );
  const trouble = useMemo(
    () => (asked || !online ? pricesTroubleOf(pricesRead, online) : null),
    [asked, online, pricesRead],
  );
  const { mayType, suppliers, tax } = last?.money ?? NOT_KNOWN;
  const money = useSameFields<BomMoney>({
    ...{ designId, sums, mayType, suppliers, tax },
    ...{ lines: of.lines, none: of.none, trouble, bosGroups: BOS_GROUPS },
    ...{ missing: of.missing.length, unsaved: of.unsaved.length },
    typed: held.round > 0 || held.sent.size > 0,
  });
  return {
    money: allowed ? money : null,
    queue,
    saving: savingOf(held, things),
    waits: waitsForClose(held, things),
    moves,
    again: () => {
      queue.againAll(['offline', 'failed']);
      return of.unsaved.find((key) => of.lines.get(key)?.trouble?.kind === 'changed') ?? null;
    },
    letGo: () => queue.dropTicks(),
    renamed: (key, before, after) => {
      const to = types ? renamedOf(key, before, after) : null;
      if (to !== null) queue.carry(to.from, to.to);
    },
    apart: (one, other) => {
      const [a, b] = [of.lines.get(one)?.typed, of.lines.get(other)?.typed];
      return a !== undefined && b !== undefined && differing(a, b).length > 0;
    },
    pair: (one, other) => {
      const [a, b] = [of.lines.get(one)?.typed, of.lines.get(other)?.typed];
      const [its, thing] = [thingOf(one), thingOf(other)];
      if (!types || !its || !thing || a === undefined || b === undefined) return;
      const even = evened(a, b);
      const takes = [[thing, even.other] as const, [its, even.one] as const];
      for (const [to, set] of takes.filter(([, terms]) => Object.keys(terms).length > 0)) {
        queue.say(to, { set, keep: false, book: null });
      }
      const tick = held.ticks.get(heldAt(one));
      queue.seen.look(held, [its, thing]);
      if (tick !== undefined) queue.tick(thing, tick.on, tick.book);
    },
    sayItem: (item, { said, keeps, seen, book }) => {
      const thing = { of: 'part', key: ownItemKeyOf(item) } as const;
      // With no answer in the form nothing was in sight: whatever stands by that name is asked about.
      queue.say(thing, { set: saidOf(said), keep: keeps, book, seen: seen ?? NOTHING_STANDS });
    },
  };
}
