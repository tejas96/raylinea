'use client';
import type { DesignDetail, RoofPaper } from '@raylinea/contracts';
import { type History, type StudioDocument, siteLineOf } from '@raylinea/domain';
import { type DrawingAsk, housesOf } from '@raylinea/domain/studio-kernel';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { queryKeys } from '../cache/keys';
import { DesignMovedOnError } from '../studio/bom-paper-repository';
import { fileOnceMade, stillAsked } from './bom-paper-waits';
import type { PaperTaker } from './bom-papers-view';
import { useRepositories } from './context';
import { type CountedOnNow, designCountedNow } from './design-counted-now';
import { missingOf } from './read';
import type {
  RoofHouse,
  RoofPaperAsk,
  RoofPaperOf,
  RoofPapersScreen,
  RoofPapersShown,
} from './roof-papers-view';
import { useSameFields } from './same-data';
import { useStableMoves } from './stable-moves';
import type { StudioSaveQueue } from './studio-save-queue';
import { NewerPaperError, type PaperPressed, usePaperPresses } from './use-paper-presses';
import { type ResultWindow, roofWindowOf } from './use-result-window';
import { useTenantId } from './use-tenant-id';

type Out = PaperPressed<RoofPaperAsk>;
const IDLE: Out = { kind: 'idle' };
/** Where the press for a paper stands with no form under it; a form has its own place, by its building. */
const PLACE = 'paper';

/** What the form of a building goes on from. */
interface FormAt {
  readonly roof: string;
  readonly stands: RoofPaper | null;
  /** The newest that the person knows of: what they make takes its place, and of a newer one they are told first. */
  readonly seen: string | null;
}

const askedOf = ({ of }: RoofPaperAsk): string =>
  JSON.stringify(of && [of.house.roof, of.house.said.mark, of.written]);

/** The same is asked, of the same building as it stood: a file that is made is handed on only at a press for that very paper. */
const isSameAsk = (one: RoofPaperAsk, other: RoofPaperAsk): boolean =>
  one.use === other.use && askedOf(one) === askedOf(other);

/** The certificate a building has. */
const newestOf = (papers: readonly RoofPaper[], roofIds: readonly string[]): RoofPaper | null =>
  papers.find(({ roof }) => roofIds.includes(roof)) ?? null;

/** The buildings with tables on them, each with its newest certificate. */
function housesWith(papers: readonly RoofPaper[], ask: DrawingAsk): RoofPapersShown['houses'] {
  return (words) => {
    const houses = housesOf(ask, words);
    return houses.flatMap(({ roofIds, ...said }, at) => {
      const [roof] = roofIds;
      if (roof === undefined) return [];
      const newest = newestOf(papers, roofIds);
      const changed = newest !== null && newest.mark !== said.mark;
      const place = { number: at + 1, of: houses.length };
      return [{ roof, roofIds, place, said, newest, changed }];
    });
  };
}

/**
 * The roof certificates of a design. A person who may sign fills one from the design and adds the engineer's words;
 * the newest of a building stands until another is made, and is said to be old once what stands on its roof changed.
 */
export function useRoofPapers(input: {
  readonly designId: string;
  readonly window: ResultWindow;
  /** The page that prints the papers of the design is open: it lists the certificates, and the buildings with none. */
  readonly printing: boolean;
  readonly maySign: boolean;
  readonly opened: DesignDetail | null;
  /** What the design's papers are drawn from, while a window with certificates stands open. */
  readonly drawn: {
    readonly ask: DrawingAsk | null;
    readonly coming: boolean;
    readonly steelFailed: boolean;
  };
  readonly now: CountedOnNow;
  readonly latest: { readonly current: History<StudioDocument> | null };
  readonly queue: Pick<StudioSaveQueue, 'savedVersion'>;
  /** The design is read again: it was saved elsewhere. */
  readonly readAgain: () => Promise<unknown>;
}): { readonly screen: RoofPapersScreen; readonly back: () => boolean } {
  const { designId, window, printing, maySign, opened, drawn, latest, queue } = input;
  const { roofPaper } = useRepositories();
  const cache = useQueryClient();
  const tenantId = useTenantId();
  const at = roofWindowOf(window);
  const isOpen = at !== null;
  const queryKey = queryKeys.studio.roofPapers(tenantId, designId);
  const query = useQuery({
    queryKey,
    queryFn: ({ signal }) => roofPaper.list(designId, signal),
    enabled: (isOpen || printing) && tenantId !== '',
  });
  const { data: papers = null, refetch } = query;
  const { outOf, press, leave } = usePaperPresses<string, RoofPaperAsk>();
  const [paper, setPaper] = useState<RoofPaper | null>(null);
  const [form, setForm] = useState<FormAt | null>(null);
  const open = at?.page === 'roof' ? at.roof : null;
  const here = open ?? PLACE;
  const close = useCallback(() => {
    leave(here);
    setPaper(null);
  }, [leave, here]);
  // Of a window that closed, or a form that was left, nobody waits for a paper.
  useEffect(() => (isOpen ? close : undefined), [isOpen, close]);
  /** What a form sends after it was left is not told in another one. */
  const placeOf = ({ of }: RoofPaperAsk): string =>
    of === null || of.house.roofIds.includes(here) ? here : of.house.roof;
  const now = useStableMoves(input.now);

  /** `signal` stops one that nobody waits for any more; without it the certificate is made and kept all the same. */
  const make = async (
    { house: { roof, roofIds, said }, written }: RoofPaperOf,
    signal: AbortSignal | null,
  ): Promise<RoofPaper> => {
    const isOfForm = (one: FormAt | null) => one !== null && roofIds.includes(one.roof);
    const known = isOfForm(form) ? form?.seen : newestOf(papers ?? [], roofIds)?.id;
    const replaces = known ?? null;
    const of = await designCountedNow({ now, queue, latest });
    if (signal !== null) stillAsked(signal);
    const body = { ...of, ...written, roof, mark: said.mark, replaces };
    const made = await roofPaper.make(designId, body).catch(async (error: unknown) => {
      if (!(error instanceof DesignMovedOnError)) throw error;
      // The next press is for the design as it is saved now, over the newest certificate.
      const [, { data = [] }] = await Promise.all([input.readAgain(), refetch()]);
      const has = newestOf(data, roofIds)?.id ?? null;
      if (has === null || has === replaces) throw error;
      setForm((was) => (was !== null && isOfForm(was) ? { ...was, seen: has } : was));
      throw new NewerPaperError();
    });
    setForm((was) =>
      was !== null && isOfForm(was) ? { ...was, stands: made, seen: made.id } : was,
    );
    // An older read that is still out never puts back the one that this replaces.
    await cache.cancelQueries({ queryKey });
    cache.setQueryData<readonly RoofPaper[]>(queryKey, (was = []) => [
      made,
      ...was.filter((each) => !roofIds.includes(each.roof)),
    ]);
    return made;
  };

  const take = async (
    ask: RoofPaperAsk,
    hands: PaperTaker,
    signal: AbortSignal,
    refused: () => void,
  ): Promise<Out> => {
    if (ask.use === 'look') {
      const made = await make(ask.of, ask.keep ? null : signal);
      stillAsked(signal);
      if (!ask.keep) setPaper(made);
      return IDLE;
    }
    const of = ask.of === null ? paper : await make(ask.of, signal);
    stillAsked(signal);
    if (of === null) return IDLE;
    const file = await fileOnceMade((asked) => roofPaper.file(designId, of.id, asked), signal);
    stillAsked(signal);
    const go = await hands.take(file, signal, refused);
    return go === null ? IDLE : { kind: 'made', ask, go };
  };

  const { ask } = drawn;
  const houses = useMemo(() => {
    if (ask === null || papers === null) return null;
    // Who may not sign sees the certificates that were made, and no form; the print page also names the buildings with none.
    return papers.length > 0 || maySign || printing ? housesWith(papers, ask) : null;
  }, [ask, papers, maySign, printing]);
  const readAgain = useCallback(() => void refetch(), [refetch]);
  const whose = [opened?.subject.customerName, opened && siteLineOf(opened.site)];
  const shown = useSameFields<RoofPapersShown>({
    ...{ houses, open, coming: drawn.coming, failed: drawn.steelFailed },
    stands: open !== null && form?.roof === open ? form.stands : null,
    again: papers === null && missingOf(query) !== 'coming' ? readAgain : null,
    place: whose.filter(Boolean).join(', '),
  });
  const moves = useStableMoves<RoofPapersScreen['moves']>({
    toForm: ({ roof, newest }: RoofHouse) => {
      if (at === null || at.page === 'roof') return;
      setForm({ roof, stands: newest, seen: newest?.id ?? null });
      window.to({ tab: 'approval', kind: at.kind, page: 'roof', roof, from: at.page });
    },
    see: (to) => {
      leave(here);
      setPaper(to);
    },
    take: (asked, hands) => {
      const place = placeOf(asked);
      const before = outOf(place);
      const waits = before.kind === 'made' && isSameAsk(before.ask, asked);
      void press(place, asked, (signal, refused) =>
        waits ? before.go().then(() => IDLE) : take(asked, hands, signal, refused),
      );
    },
    close,
  });
  return {
    screen: useSameFields<RoofPapersScreen>({
      ...{ shown: isOpen || printing ? shown : null, paper },
      ...{ out: outOf(here), moves },
    }),
    back: () => {
      if (paper === null) return false;
      close();
      return true;
    },
  };
}
