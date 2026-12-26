import type { BomRateWrite } from '@raylinea/contracts';
import {
  type BoughtTerms,
  type BoughtThing,
  boughtKeyOf,
  NOTHING_SAID,
  NOTHING_STANDS,
  type StandingTerms,
} from '@raylinea/domain';
import { ApiError, DataError } from '../errors/errors';
import { BomRateChangedError } from '../studio/bom-repository';
import type { BomRateTrouble, BookWords } from './bom-money-view';
import {
  afterSent,
  allSaid,
  beyondOf,
  type RateSent,
  type RatesHeld,
  without,
} from './bom-rates-held';
import { BomRatesSeen } from './bom-rates-seen';

/** An answer that the same ask will always have again. */
const REFUSED: ReadonlySet<number> = new Set([400, 403, 404, 422]);

function troubleOf(error: unknown): BomRateTrouble {
  if (error instanceof BomRateChangedError) {
    const { by, now, changed } = error;
    const { on, field } = changed;
    return { kind: 'changed', on, field, by: by?.name || null, to: now[on][field] };
  }
  if (error instanceof DataError && error.failure === 'no_connection') return { kind: 'offline' };
  if (!(error instanceof ApiError)) return { kind: 'failed' };
  if (error.code === 'DOMAIN_RULE_VIOLATION') return { kind: 'noRoom' };
  return { kind: REFUSED.has(error.status) ? 'refused' : 'failed' };
}

/** What the person has seen, once they answer what was changed elsewhere. */
function seenNow({ seen, trouble }: RateSent): StandingTerms | null {
  if (seen === null || trouble?.kind !== 'changed') return seen;
  const { on, field, to } = trouble;
  return { ...seen, [on]: { ...seen[on], [field]: to } };
}

/** A change as it is said. */
interface Said extends Pick<RateSent, 'set' | 'keep' | 'book'> {
  /** What was in sight where it was typed; without it, what is known. */
  readonly seen?: StandingTerms;
  /** What was in sight of the company's own: where it has another by now, or had one unseen, the person is asked. */
  readonly saved?: BoughtTerms;
}

/**
 * The rates a person types in the BOM, one change for each thing, sent one after the other. Each says what
 * stood as it was typed, so a change made elsewhere since is told and never written over. What could not be
 * saved is held here, in sight, until it goes out again or gives way: a rate is never lost in silence, also
 * when its card closed.
 */
export class BomRateQueue {
  private now: RatesHeld = { known: new Map(), sent: new Map(), ticks: new Map(), round: 0 };
  private readonly listeners = new Set<() => void>();
  private last: Promise<void> = Promise.resolve();
  /** What the person had in sight as they typed. */
  readonly seen = new BomRatesSeen();
  /** The names a line had here: what this design still holds under one is the line's own of before. */
  private readonly had = new Set<string>();
  /** The things the lines of the list are bought as. */
  private bought: ReadonlySet<string> = new Set();

  constructor(
    private readonly send: (body: BomRateWrite) => Promise<void>,
    private readonly read: (thing: BoughtThing) => Promise<StandingTerms>,
  ) {}

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };
  readonly held = (): RatesHeld => this.now;

  /** Once each change said up to now is saved, or is known not to be. */
  async settled(): Promise<void> {
    let seen: Promise<void> | null = null;
    while (seen !== this.last) {
      seen = this.last;
      await seen;
    }
  }

  /** The server's answer to what was asked in `round`; one asked before the last change does not know it. */
  answered(round: number, known: ReadonlyMap<string, StandingTerms>): void {
    if (round === this.now.round) this.set({ known: new Map([...this.now.known, ...known]) });
  }

  /** The list has other lines, or lines by another name, as after an Undo. */
  stands(bought: ReadonlySet<string>): void {
    this.bought = bought;
  }

  /** A change of a thing. One of the same thing that is not saved goes out with it. */
  say(thing: BoughtThing, { set, keep, book, seen: shown, saved }: Said): void {
    const key = boughtKeyOf(thing);
    const before = this.now.sent.get(key);
    const stood = before === undefined ? (shown ?? this.seen.over(this.now, key)) : before.seen;
    const seen = stood && saved ? { ...stood, saved } : stood;
    this.put({
      ...{ thing, keep, book, seen, from: before?.from ?? null, trouble: null },
      set: { ...before?.set, ...set },
    });
  }

  /** The tick of the open card. The company's own changes only as the card closes: until then it is one more press. */
  tick(thing: BoughtThing, on: boolean, book: BookWords): void {
    const key = boughtKeyOf(thing);
    this.set({ ticks: new Map(this.now.ticks).set(key, { thing, on, book }) });
    if (!on) this.forDesignAlone(key);
  }

  /**
   * The card is closed: what was typed in it with its tick on is saved for all designs. A name that no line has
   * any more, as after an Undo of it, saves nothing.
   */
  closed(): void {
    const { ticks } = this.now;
    if (ticks.size === 0) return;
    const saves = [...ticks].flatMap(([key, { thing, on, book }]) => {
      const set = on && this.bought.has(key) ? beyondOf(this.now, key) : {};
      if (Object.keys(set).length === 0) return [];
      return [{ thing, said: { set, keep: true, book, saved: this.seen.saved(this.now, key) } }];
    });
    this.dropTicks();
    for (const { thing, said } of saves) this.say(thing, said);
  }

  /** The person leaves what is not saved: the company's own stays as it is. */
  dropTicks(): void {
    if (this.now.ticks.size > 0) this.set({ ticks: new Map() });
  }

  /**
   * The line of a thing has another name: what was said of it goes along, for this design, and its tick with it.
   * What still waited to be saved for all designs waits for the card again. Under the old name it stays for this
   * design too: an Undo brings the line back to it.
   */
  carry(from: BoughtThing, to: BoughtThing): void {
    const [old, key] = [boughtKeyOf(from), boughtKeyOf(to)];
    const ticks = new Map(this.now.ticks);
    const going = this.now.sent.get(old);
    const { on = going?.keep, book = going?.book } = ticks.get(old) ?? {};
    ticks.delete(old);
    if (on !== undefined && book) ticks.set(key, { thing: to, on, book });
    this.set({ ticks });
    this.forDesignAlone(old);
    this.bought = new Set([...this.bought].filter((each) => each !== old)).add(key);
    const stood = this.now.known.get(old);
    const typed = going?.set ?? {};
    const whole = this.had.has(key);
    const set = stood === undefined ? typed : allSaid(stood, typed, whole);
    this.had.add(old).add(key);
    if (stood !== undefined && Object.keys(set).length === 0) return;
    this.put({
      ...{ thing: to, set, keep: false, book: null, trouble: null },
      seen: this.now.known.get(key) ?? null,
      from: stood === undefined ? { thing: going?.from?.thing ?? from, whole } : null,
    });
  }

  /** What was typed goes out again; over a change made elsewhere, once this person saw it. */
  again(key: string): void {
    const held = this.now.sent.get(key);
    if (held?.trouble) this.put({ ...held, seen: seenNow(held), trouble: null });
  }

  /** All that is not saved for such a reason goes out again. */
  againAll(kinds: readonly BomRateTrouble['kind'][]): void {
    for (const [key, { trouble }] of this.now.sent) {
      if (trouble !== null && kinds.includes(trouble.kind)) this.again(key);
    }
  }

  /** What was saved elsewhere counts; all else that was typed with it still goes out. */
  takeTheirs(key: string): void {
    const held = this.now.sent.get(key);
    if (held?.trouble?.kind !== 'changed') return;
    const { on, field } = held.trouble;
    // Theirs is the company's: a rate of this design would still stand over it.
    const over = on === 'saved' && (this.now.known.get(key)?.design[field] ?? null) !== null;
    const set = { ...without(held.set, field), ...(over ? { [field]: null } : {}) };
    if (Object.keys(set).length === 0) this.drop(key);
    else this.put({ ...held, set, seen: seenNow(held), trouble: null });
  }

  private set(change: Partial<RatesHeld>): void {
    this.now = { ...this.now, ...change };
    for (const listener of this.listeners) listener();
  }

  /** The one change of its thing now; each is written in its turn, as it stands by then. */
  private put(sent: RateSent): void {
    const key = boughtKeyOf(sent.thing);
    this.set({ sent: new Map(this.now.sent).set(key, sent) });
    this.last = this.last.then(() => this.write(key));
  }

  private drop(key: string): void {
    const sent = new Map(this.now.sent);
    sent.delete(key);
    this.set({ sent });
  }

  /** One that waits its turn, or could not be saved for all designs, goes out for this one. */
  private forDesignAlone(key: string): void {
    const held = this.now.sent.get(key);
    if (!held?.keep) return;
    if (held.trouble === null) {
      this.put({ ...held, keep: false });
      return;
    }
    this.set({ sent: new Map(this.now.sent).set(key, { ...held, keep: false }) });
    // What another person typed for this design is still theirs or this person's to pick.
    if (held.trouble.kind !== 'changed' || held.trouble.on !== 'design') this.again(key);
  }

  private async write(key: string): Promise<void> {
    const queued = this.now.sent.get(key);
    // It went out with a newer change of the thing, or its line has another name by now.
    if (queued === undefined || queued.trouble !== null) return;
    let sent = queued;
    try {
      const learned = await this.learned(key, queued);
      if (learned === null) return;
      sent = learned.sent;
      const { thing, set, keep, book } = sent;
      const steel = keep && set.rate != null && thing.of === 'steel';
      await this.send({
        ...{ thing, seen: learned.seen, set, keep },
        ...(steel && book !== null ? { book } : {}),
      });
      this.saved(key, sent);
    } catch (error) {
      this.failed(key, sent, error);
    }
  }

  /** The change with all it needs read first; `null`: nothing of it is left to save. */
  private async learned(
    key: string,
    { thing, seen: known, from }: RateSent,
  ): Promise<{ readonly sent: RateSent; readonly seen: StandingTerms } | null> {
    const read = known === null ? await this.read(thing) : null;
    // Nobody saw what the company has for it: a change of that is asked about, never written over.
    const seen = known ?? { design: read?.design ?? NOTHING_SAID, saved: NOTHING_SAID };
    const stood = from === null ? null : await this.read(from.thing);
    if (read !== null && !this.now.known.has(key)) {
      this.set({ known: new Map(this.now.known).set(key, read) });
    }
    // More may be typed of it while that was read.
    const newest = this.now.sent.get(key);
    if (newest === undefined) return null;
    if (known !== null && stood === null) return { sent: newest, seen };
    const set = stood === null ? newest.set : allSaid(stood, newest.set, from?.whole === true);
    if (Object.keys(set).length === 0) {
      this.drop(key);
      return null;
    }
    const sent = { ...newest, set, seen, from: null };
    this.set({ sent: new Map(this.now.sent).set(key, sent) });
    return { sent, seen };
  }

  private saved(key: string, sent: RateSent): void {
    const { known, all } = this.written(key, sent, sent.keep);
    if (this.now.sent.get(key) === sent) all.delete(key);
    this.set({ known, sent: all, round: this.now.round + 1 });
  }

  /** What stands of the thing now that a change of it is written, wherever that is held. */
  private written(key: string, { set, seen }: RateSent, keep: boolean) {
    const what = { set, keep };
    const before = this.now.known.get(key) ?? seen ?? NOTHING_STANDS;
    const known = new Map(this.now.known).set(key, afterSent(before, what));
    this.seen.wrote(key, what);
    const all = new Map(this.now.sent);
    const newest = all.get(key);
    if (newest?.seen) all.set(key, { ...newest, seen: afterSent(newest.seen, what) });
    return { known, all };
  }

  private failed(key: string, sent: RateSent, error: unknown): void {
    const trouble = troubleOf(error);
    // With no room in the price book the design has it all the same.
    const { known, all } =
      trouble.kind === 'noRoom'
        ? this.written(key, sent, false)
        : { known: new Map(this.now.known), all: new Map(this.now.sent) };
    if (error instanceof BomRateChangedError) known.set(key, error.now);
    const newest = all.get(key);
    // Over a newer change of the same thing nothing is said here: that one goes out next, and says its own.
    if (newest !== undefined && this.now.sent.get(key) === sent) {
      all.set(key, { ...newest, trouble });
    }
    const moved = trouble.kind === 'noRoom' || trouble.kind === 'changed';
    this.set({ known, sent: all, round: this.now.round + (moved ? 1 : 0) });
  }
}
