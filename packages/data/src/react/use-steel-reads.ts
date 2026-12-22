'use client';
import { type StudioSteel, sameBesideWiring, steelSame } from '@raylinea/domain';
import type { SteelAnswer, SteelAsk } from '@raylinea/domain/studio-kernel';
import { useContext, useEffect, useInsertionEffect, useMemo, useRef, useState } from 'react';
import { SiteReaderContext, type SiteReaders, type SiteSteelReader } from './site-readers';

/** One steel to make, by the name its answer is read under. */
export interface SteelRead<Key extends string> {
  readonly key: Key;
  readonly ask: SteelAsk;
}

/** What came back for one steel: its answer, or that the maker failed on it. */
export type SteelGot = SteelAnswer | 'failed';

/**
 * What an earlier ask gave a name of the list asked now that has no answer of its own yet: for the same
 * ask it is that name's own answer (`ask`); for the same steel on a design changed since, it stands in
 * until the new one comes (`steel`); for another steel under the same name (`name`), only what keeps a
 * picture in place may read it. A failure never stands in: it is asked again.
 */
export interface SteelStandIn {
  readonly got: SteelAnswer;
  readonly same: 'ask' | 'steel' | 'name';
}

/** The answers in, and whether they are of the steels asked now or still of the ones before. */
export interface SteelReads<Key extends string> {
  readonly answers: ReadonlyMap<Key, SteelGot>;
  readonly fresh: boolean;
  /** For each name of the list asked now with no answer of its own yet, what an earlier ask gave. */
  readonly older: ReadonlyMap<Key, SteelStandIn>;
  /**
   * The newest answer an earlier list gave under each name, for any name — one not asked now too, as a
   * name that shares another's ask is not: only what a name showed before may stand on it again.
   */
  readonly named: ReadonlyMap<Key, SteelAnswer>;
  /** The rows in sight of the first steel asked, made before the rest; `null` once every row is in. */
  readonly near: SteelNear<Key> | null;
}

/**
 * The rows in sight of one steel, made ahead of the rest: for the 3D's eye alone. It is half a site, so
 * it stands apart from every answer: no number, no pick and no list ever reads it.
 */
export interface SteelNear<Key extends string> {
  readonly key: Key;
  readonly made: SteelAnswer['made'];
}

/** An ask sent and not answered yet. */
interface Out {
  readonly ask: SteelAsk;
  readonly answer: ReturnType<SiteSteelReader>;
}

/** An answer kept past its own list, with the ask it answers. */
interface Kept<Key extends string> {
  readonly key: Key;
  readonly ask: SteelAsk;
  readonly got: SteelAnswer;
}

interface Got<Key extends string> {
  readonly of: readonly SteelRead<Key>[] | null;
  /** The try the answers came in. */
  readonly tries: number;
  readonly answers: ReadonlyMap<Key, SteelGot>;
  /** The answers of the lists before `of`, newest first. */
  readonly kept: readonly Kept<Key>[];
  readonly near: SteelNear<Key> | null;
}

/** A design of more rows than this has the ones in sight made first, this many at most. */
const NEAR_ROWS = 40;

/** Two steels compared once: the card asks the same pairs again on every answer that comes. */
const compared = new WeakMap<StudioSteel, WeakMap<StudioSteel, boolean>>();
function sameSteel(a: StudioSteel, b: StudioSteel): boolean {
  if (a === b) return true;
  const known = compared.get(a)?.get(b);
  if (known !== undefined) return known;
  const same = steelSame(a, b);
  const row = compared.get(a) ?? new WeakMap<StudioSteel, boolean>();
  row.set(b, same);
  compared.set(a, row);
  return same;
}

/** The same ask: the maker, which reads nothing else, answers it the same. */
const sameAsk = (a: SteelAsk, b: SteelAsk): boolean =>
  sameBesideWiring(a.document, b.document) &&
  a.facts === b.facts &&
  a.latitude === b.latitude &&
  a.pack === b.pack &&
  a.walkUnderFreeM === b.walkUnderFreeM &&
  a.rows === b.rows &&
  a.carryM === b.carryM &&
  sameSteel(a.steel, b.steel);

/** The answers of a list, each with its ask; failures left out. */
function keptOf<Key extends string>(got: Got<Key>): Kept<Key>[] {
  return (got.of ?? []).flatMap((read) => {
    const answer = got.answers.get(read.key);
    return answer === undefined || answer === 'failed'
      ? []
      : [{ key: read.key, ask: read.ask, got: answer }];
  });
}

/**
 * What a newer list keeps of the answers before it, newest first: the newest under each name it asks
 * again, and the newest of each steel it asks again — one answer for each name and one for each steel
 * asked now.
 */
function keptFor<Key extends string>(was: Got<Key>, reads: readonly SteelRead<Key>[]) {
  const kept: Kept<Key>[] = [];
  for (const one of [...keptOf(was), ...was.kept]) {
    const named = reads.some((read) => read.key === one.key);
    const newer = kept.some((each) => each.key === one.key);
    const steel = reads.some((read) => sameSteel(read.ask.steel, one.ask.steel));
    const again = kept.some((each) => sameSteel(each.ask.steel, one.ask.steel));
    if ((named && !newer) || (steel && !again)) kept.push(one);
  }
  return kept;
}

/**
 * The answers of the lists before the one asked now, newest first: while it has no answer in, the
 * answers still shown are of the one before.
 */
const poolOf = <Key extends string>(reads: readonly SteelRead<Key>[], got: Got<Key>) =>
  got.of === reads ? got.kept : [...keptOf(got), ...got.kept];

/** For each name not answered yet, the best an earlier ask gave: the same ask, the same steel, the name. */
function olderOf<Key extends string>(
  reads: readonly SteelRead<Key>[] | null,
  got: Got<Key>,
): ReadonlyMap<Key, SteelStandIn> {
  const older = new Map<Key, SteelStandIn>();
  if (reads === null) return older;
  const fresh = got.of === reads;
  const pool = poolOf(reads, got);
  for (const read of reads) {
    if (fresh && got.answers.has(read.key)) continue;
    const ask = pool.find((one) => sameAsk(one.ask, read.ask));
    const steel = ask ?? pool.find((one) => sameSteel(one.ask.steel, read.ask.steel));
    const name = steel ?? pool.find((one) => one.key === read.key);
    const same = ask !== undefined ? 'ask' : steel !== undefined ? 'steel' : 'name';
    if (name !== undefined) older.set(read.key, { got: name.got, same });
  }
  return older;
}

/** The answers with their failures left out: a try asks those again. */
function retried<Key extends string>(got: Got<Key>): Got<Key> {
  const answers = new Map([...got.answers].filter(([, answer]) => answer !== 'failed'));
  return answers.size === got.answers.size ? got : { ...got, answers };
}

/** The newest answer the lists before gave under each name. */
function namedOf<Key extends string>(
  reads: readonly SteelRead<Key>[] | null,
  got: Got<Key>,
): ReadonlyMap<Key, SteelAnswer> {
  const named = new Map<Key, SteelAnswer>();
  if (reads === null) return named;
  for (const one of poolOf(reads, got)) if (!named.has(one.key)) named.set(one.key, one.got);
  return named;
}

/**
 * The rows in sight of a big design's steel, sent ahead of its every row. `null` on a small design, with
 * no row in sight, passed by a newer one, or failed: the ask of every row says how it went.
 */
async function nearMadeOf(readers: SiteReaders, ask: SteelAsk) {
  if ((ask.document.panels?.rows.length ?? 0) <= NEAR_ROWS) return null;
  const rows = readers.rowsInSight?.(NEAR_ROWS) ?? [];
  if (rows.length === 0) return null;
  const answer = await readers.steel({ ...ask, rows });
  return answer === null || 'failed' in answer ? null : answer.made;
}

/**
 * The steels asked, made in the worker one after the other (`T-M05-005`): the first first — the
 * picked frame, or the design's own steel — so its numbers stand while the others still come. The
 * lane passes by an ask that waits behind a newer one of its kind, so each goes once the one before
 * it is in; a newer list drops what is still coming of the older. `null` asks nothing.
 */
export function useSteelReads<Key extends string>(
  reads: readonly SteelRead<Key>[] | null,
  /** A new number asks the same steels again (*Try again*). */
  tries: number,
  /** Whether a picture waits for the first steel: a big design's rows in sight are then made first. */
  drawn: boolean,
): SteelReads<Key> {
  const readers = useContext(SiteReaderContext);
  const [stored, setGot] = useState<Got<Key>>({
    ...{ of: null, tries, answers: new Map(), kept: [], near: null },
  });
  const out = useRef<Out[]>([]);
  // The answers in so far, for an ask made before: a steel made ahead (the first card's, on the Panels
  // step) or by an earlier list is never made twice.
  const done = useRef(stored);
  useInsertionEffect(() => {
    done.current = stored;
  });
  // A new try asks the same steels again.
  useEffect(() => {
    // The rows in sight of a steel no longer asked first stand no more.
    const lead = reads?.[0]?.key;
    setGot((was) => (was.near === null || was.near.key === lead ? was : { ...was, near: null }));
    if (reads === null || reads.length === 0) return;
    let current = true;
    const answers = new Map<Key, SteelGot>();
    const ask = (one: SteelAsk) => {
      const answer = readers.steel(one);
      const sent = { ask: one, answer };
      out.current = [...out.current, sent];
      void answer.finally(() => {
        out.current = out.current.filter((each) => each !== sent);
      });
      return answer;
    };
    // The same steel already being made for an older list answers this one too: a list made anew with
    // equal steels never waits for its first answer twice.
    const madeBefore = (one: SteelAsk) =>
      done.current.tries !== tries
        ? undefined
        : [...keptOf(done.current), ...done.current.kept].find((each) => sameAsk(each.ask, one));
    const answerFor = async (one: SteelAsk) => {
      const made = madeBefore(one);
      if (made !== undefined) return made.got;
      const same = out.current.find((each) => sameAsk(each.ask, one));
      if (same === undefined) return ask(one);
      const answer = await same.answer;
      // That ask was passed by a newer one of another asker: this list asks it for itself.
      return answer === null && current ? ask(one) : answer;
    };
    const [first] = reads;
    if (drawn && first !== undefined && madeBefore(first.ask) === undefined) {
      const { key } = first;
      void nearMadeOf(readers, first.ask).then((made) => {
        if (made !== null && current && !answers.has(key))
          setGot((was) => ({ ...was, near: { key, made } }));
      });
    }
    void (async () => {
      for (const read of reads) {
        const answer = await answerFor(read.ask);
        if (!current) return;
        // Passed by a newer ask of its scope: the asker that sent it reads that one.
        if (answer === null) continue;
        answers.set(read.key, 'failed' in answer ? 'failed' : answer);
        const now = new Map(answers);
        // A new try of the same list keeps its answers in as stand-ins of their own asks, so only the
        // steels that failed wait for theirs.
        setGot((was) => ({
          of: reads,
          tries,
          answers: now,
          kept: was.of === reads && was.tries === tries ? was.kept : keptFor(was, reads),
          // Every row of a steel is in: the ones in sight of an ask of it before stand no more.
          near: was.near?.key === read.key ? null : was.near,
        }));
      }
    })();
    return () => {
      current = false;
    };
  }, [reads, readers, tries, drawn]);
  // A new try asks the failed steels again: from the press on they are coming, never failed.
  const got = useMemo(() => (stored.tries === tries ? stored : retried(stored)), [stored, tries]);
  const older = useMemo(() => olderOf(reads, got), [reads, got]);
  const named = useMemo(() => namedOf(reads, got), [reads, got]);
  // The answers of an older list stand, marked so, while the newer one's are made; `older` says, for
  // each name asked now, what earlier asks gave it and whether that was the same steel.
  return { answers: got.answers, fresh: got.of === reads, older, named, near: got.near };
}
