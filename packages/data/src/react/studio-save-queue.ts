import type { MemberRef, SavedDocument } from '@raylinea/contracts';
import type { StudioDocument } from '@raylinea/domain';
import { aKey } from '../client/creation-key';
import { DataError, isUnanswered, UnauthorizedError } from '../errors/errors';
import { DesignMovedOnError } from '../studio/bom-paper-repository';
import { DesignActRefusedError, DocumentConflictError } from '../studio/studio-repository';

/**
 * Where the design's saving stands, as the Saved pill says it. `offline`: no connection, the change
 * waits and goes when the connection returns. `failed`: the api answered but did not save; the
 * change waits for a retry. The last four stop the queue: someone saved first, another person
 * holds the turn, the design's lead takes no more change, or the api refused the reader outright —
 * their right to edit or to see the design is gone. `readsAgain`: another save came first and nothing of this person
 * waited, so the design is read again, and nobody changes it meanwhile.
 */
export type StudioSaveState =
  | { readonly kind: 'saved'; readonly readsAgain?: true }
  | { readonly kind: 'saving' }
  | { readonly kind: 'offline' }
  | { readonly kind: 'failed' }
  | { readonly kind: 'saved-first'; readonly savedBy: MemberRef | null; readonly savedAt: string }
  | { readonly kind: 'turn-held'; readonly editor: MemberRef }
  | { readonly kind: 'closed' }
  | { readonly kind: 'refused' };

/** A change is not saved yet, also one in flight: leaving now would lose it. */
export const isUnsent = ({ kind }: StudioSaveState): boolean =>
  kind === 'offline' || kind === 'failed' || kind === 'saving';

/** Where the saves beside the document stand: a rate, or the items new designs have. */
export type SideSaving = 'saved' | 'saving' | 'offline' | 'failed';
const WORST_FIRST = ['failed', 'offline', 'saving'] as const satisfies readonly SideSaving[];
export const worstSaving = (all: readonly SideSaving[]): SideSaving =>
  WORST_FIRST.find((each) => all.includes(each)) ?? 'saved';

interface QueueWiring {
  /** Sends one save, made by `opening` — this studio opening's own random id. */
  send(baseVersion: number, document: StudioDocument, opening: string): Promise<SavedDocument>;
  online(): boolean;
  /** The login ended, or may have: this newest change, not saved yet, is held on the device. */
  hold(baseVersion: number, document: StudioDocument, opening: string): void;
  /** The change held is saved after all, or was answered another way: it is held no more. */
  release(): void;
  changed(state: StudioSaveState): void;
  /** Reads the design as it is saved now, and starts the queue again; it throws where it could not be read. */
  readAgain(): Promise<void>;
}

/**
 * The design's one save queue: each change is saved the moment it is made, one save at a time,
 * the newest document winning over any still waiting. Nothing is kept on the device but the one change a
 * lost login turned away (`useLostChange`): a change that could not go waits in memory and goes when
 * the connection returns.
 */
export class StudioSaveQueue {
  private version = 0;
  private waiting: StudioDocument | null = null;
  /** The change on its way; `null` while none is. */
  private out: StudioDocument | null = null;
  /** The design with what the data alone wrote in, shown and not saved; `null` with none. */
  private owed: StudioDocument | null = null;
  /** What waits or is out holds only what the data wrote in: nothing of a person is lost with it. */
  private byData = false;
  /** Why such a write was refused, while the design is read again; told only where that fails. */
  private overtaken: StudioSaveState | null = null;
  /** The login is in doubt: the newest change not saved yet is held on the device until one is saved. */
  private held = false;
  private stopped = false;
  /** This opening of the studio: the api names it when a save that came first was its own. */
  private readonly opening = aKey();
  private settledWaiters: (() => void)[] = [];
  private triedWaiters: (() => void)[] = [];

  constructor(private readonly wiring: QueueWiring) {}

  /** The version the document was read at; a new read starts the queue again. */
  start(version: number): void {
    this.version = version;
    this.waiting = null;
    this.owed = null;
    this.byData = false;
    this.overtaken = null;
    this.stopped = false;
    this.changed({ kind: 'saved' });
  }

  /** Whether this version is the one this opening's own saves made: a read of it says nothing new. */
  madeVersion(version: number): boolean {
    return !this.stopped && version === this.version;
  }

  /** Whether something read at this version is of a design before the last save of this opening. */
  isPast(version: number): boolean {
    return version < this.version;
  }

  /** Whether a change still waits to be saved. */
  get unsaved(): boolean {
    return !this.stopped && (this.waiting !== null || this.out !== null);
  }

  /**
   * The page asks whether its login still stands, and may be closed before the answer: the newest change not
   * saved yet is held until it is, and so is one made while the page still waits.
   */
  holdUnsaved(): void {
    if (this.stopped) return;
    this.held = true;
    const newest = this.waiting ?? this.out;
    if (newest !== null) this.wiring.hold(this.version, newest, this.opening);
  }

  private release(): void {
    if (!this.held) return;
    this.held = false;
    this.wiring.release();
  }

  /** Resolves once nothing waits or is out — at once when nothing does. */
  settled(): Promise<void> {
    if (!this.unsaved) return Promise.resolve();
    return new Promise((resolve) => this.settledWaiters.push(resolve));
  }

  /**
   * One more try, now, to send what waits. Resolves once nothing waits, or once that try did not land (no
   * connection, or the api did not save). While the studio is open its own tries go on after it; once it is
   * closed nothing tries again.
   */
  lastTry(): Promise<void> {
    if (!this.unsaved) return Promise.resolve();
    const tried = new Promise<void>((resolve) => this.triedWaiters.push(resolve));
    void this.flush();
    return tried;
  }

  /**
   * The save that holds everything on the screen, once nothing waits; `null`: it could not be saved. It throws where
   * another save came first and nothing of this person waited: the design is read again.
   */
  async savedVersion(): Promise<number | null> {
    if (this.owed !== null) {
      this.byData = !this.unsaved;
      this.send(this.owed);
    }
    await this.lastTry();
    if (this.overtaken !== null) {
      throw new DesignMovedOnError('The design was saved by another meanwhile.', 'CONFLICT');
    }
    return this.unsaved || this.stopped ? null : this.version;
  }

  private changed(state: StudioSaveState): void {
    this.wiring.changed(state);
    const stuck = state.kind === 'offline' || state.kind === 'failed';
    if (!this.unsaved || stuck) for (const resolve of this.triedWaiters.splice(0)) resolve();
    if (!this.unsaved) for (const resolve of this.settledWaiters.splice(0)) resolve();
  }

  /**
   * What the data alone wrote in is on the screen: no opening saves it by itself, and a paper or a sign, which are
   * made of the design as saved, save it first.
   */
  owe(document: StudioDocument): void {
    if (!this.stopped) this.owed = document;
  }

  /** A change that a person made, or that rides on one. */
  put(document: StudioDocument): void {
    this.tellOvertaken();
    this.byData = false;
    this.send(document);
  }

  private send(document: StudioDocument): void {
    if (this.stopped) return;
    this.waiting = document;
    this.owed = null;
    if (this.held) this.holdUnsaved();
    void this.flush();
  }

  async flush(): Promise<void> {
    if (this.out !== null || this.stopped || this.waiting === null) return;
    if (!this.wiring.online()) {
      this.changed({ kind: 'offline' });
      return;
    }
    const document = this.waiting;
    this.waiting = null;
    this.out = document;
    this.changed({ kind: 'saving' });
    try {
      const saved = await this.wiring.send(this.version, document, this.opening);
      this.version = saved.version;
      this.out = null;
      if (this.waiting !== null) {
        void this.flush();
        return;
      }
      this.release();
      this.changed({ kind: 'saved' });
    } catch (error) {
      this.out = null;
      this.failed(error, document);
    }
  }

  /** Another save came first, or another person edits now: this queue saves no more until the design is read again. */
  private refused({ conflict }: DocumentConflictError, document: StudioDocument): void {
    if (conflict.kind === 'saved-first' && conflict.byThisOpening) {
      // This opening's own save landed while its answer was lost: go on from it. The same person
      // saving from another device is another opening — a conflict like any other.
      this.version = conflict.version;
      this.waiting ??= document;
      void this.flush();
      return;
    }
    this.stopped = true;
    this.waiting = null;
    this.release();
    const why: StudioSaveState =
      conflict.kind === 'saved-first'
        ? { kind: 'saved-first', savedBy: conflict.savedBy, savedAt: conflict.savedAt }
        : { kind: 'turn-held', editor: conflict.editor };
    if (!this.byData) {
      this.changed(why);
      return;
    }
    // Nothing of the person's is in it, so nothing of theirs is lost: what is saved now is read, and nobody is asked.
    this.overtaken = why;
    this.changed({ kind: 'saved', readsAgain: true });
    this.wiring.readAgain().catch(() => this.tellOvertaken());
  }

  private tellOvertaken(): void {
    const why = this.overtaken;
    if (why === null) return;
    this.overtaken = null;
    this.changed(why);
  }

  private failed(error: unknown, document: StudioDocument): void {
    if (error instanceof DocumentConflictError) {
      this.refused(error, document);
      return;
    }
    if (error instanceof DesignActRefusedError) {
      this.stopped = true;
      this.waiting = null;
      this.release();
      this.changed({ kind: 'closed' });
      return;
    }
    if (isUnanswered(error)) {
      this.waiting ??= document;
      this.changed({ kind: 'offline' });
      return;
    }
    if (error instanceof DataError && error.retryable) {
      this.waiting ??= document;
      this.changed({ kind: 'failed' });
      return;
    }
    if (error instanceof UnauthorizedError) {
      this.waiting ??= document;
      this.holdUnsaved();
    } else this.release();
    // Refused outright — the login ended, or the right to edit or to see the design is gone: no
    // retry can land.
    this.stopped = true;
    this.waiting = null;
    this.changed({ kind: 'refused' });
  }
}
