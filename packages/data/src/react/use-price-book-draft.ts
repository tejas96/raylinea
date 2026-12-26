'use client';
import type {
  PriceBookPublish,
  PriceBookRateSent,
  PriceBookRateUnread,
  PriceBookVersionHeadWire,
} from '@raylinea/contracts';
import {
  type OfferedRateBasis,
  type PriceBookPublishProblem,
  type PriceBookRateBasis,
  percentWireOf,
  RATE_BASIS_START,
  rateBasesOfferedBeside,
} from '@raylinea/domain';
import { useRef, useState } from 'react';
import { ApiError, DataError } from '../errors/errors';
import type { Action } from './action';
import { type PriceBookActive, usePublishPriceBookVersion } from './use-price-book';

/** One rate being written: its name as the company writes it, how it is charged, and its amount. */
export interface DraftRate {
  readonly key: string;
  readonly name: string;
  /**
   * Any basis a stored rate has, sent back as read while no one changes it; the sheet sets only one
   * the picker offers.
   */
  readonly basis: PriceBookRateBasis;
  readonly amount: string;
  /** The version in force's amount for this rate; `null` for a rate added here. */
  readonly was: string | null;
}

/** The rate the sheet edits: a copy, so *Cancel* leaves the draft as it was. */
export interface EditedRate {
  readonly rate: DraftRate;
  /** Added from *Add a rate*: not in the list until *Done*. */
  readonly added: boolean;
  /** No name yet: *Done* waits for one. */
  readonly nameless: boolean;
  /** The bases the picker offers it: a kg of steel only while no other rate of the version has it. */
  readonly offered: readonly OfferedRateBasis[];
}

/** Why the last publish did not land (`PriceBookPublishProblem`). */
export type PublishProblem = PriceBookPublishProblem;

export interface PriceBookDraft {
  readonly open: boolean;
  /** The version this one starts from; `null` before the first. */
  readonly from: number | null;
  readonly margin: string;
  readonly note: string;
  readonly rows: readonly DraftRate[];
  readonly editing: EditedRate | null;
  /** The draft cannot be sent: a rate without a name or an amount, or no note. */
  readonly incomplete: boolean;
  /** Everything else is ready and only *What changed* is empty — the editor says so. */
  readonly noteMissing: boolean;
  readonly publishing: Action<PriceBookPublish, PriceBookVersionHeadWire>;
  /**
   * Why the last publish did not land, worked out from the body it sent; `null` while it did, none
   * was sent, or the draft changed since.
   */
  readonly problem: PublishProblem | null;
  /** How many rates of the version in force this app cannot show: each goes back as it is. */
  readonly unread: number;
  start(active: PriceBookActive): void;
  close(): void;
  setMargin(margin: string): void;
  setNote(note: string): void;
  setAmount(key: string, amount: string): void;
  /** Opens the rate sheet on a rate of the list. */
  edit(key: string): void;
  /** Opens the rate sheet on a new rate. */
  addRate(): void;
  setEditName(name: string): void;
  setEditBasis(basis: OfferedRateBasis): void;
  /** Keeps the sheet's edits; waits while the rate has no name. */
  doneEdit(): void;
  cancelEdit(): void;
  removeEdited(): void;
  /** The new version's number once it is in force; `null` when it did not land or is incomplete. */
  publish(): Promise<number | null>;
}

const named = (rate: DraftRate) => rate.name.trim() !== '';

/**
 * The new price-book version's draft: it starts as a copy of the version in force,
 * every rate named once in the language the company chooses, and publishes as the whole set —
 * never an edit of the one before.
 */
export function usePriceBookDraft(): PriceBookDraft {
  const [open, setOpen] = useState(false);
  const publishing = usePublishPriceBookVersion(() => setOpen(false));
  const [from, setFrom] = useState<number | null>(null);
  const [margin, setMargin] = useState('');
  const [note, setNote] = useState('');
  const [rows, setRows] = useState<readonly DraftRate[]>([]);
  /* The rates this build cannot read, sent back as they were read. */
  const [unread, setUnread] = useState<readonly PriceBookRateUnread[]>([]);
  const [edited, setEdited] = useState<{ rate: DraftRate; added: boolean } | null>(null);
  /* Worked out when a publish fails, from what it sent: an edit since makes it stale, so any edit clears it. */
  const [problem, setProblem] = useState<PublishProblem | null>(null);
  const next = useRef(0);
  const keyOf = () => {
    next.current += 1;
    return `rate-${next.current}`;
  };
  const change = (key: string, patch: (rate: DraftRate) => DraftRate) => {
    setProblem(null);
    setRows((now) => now.map((rate) => (rate.key === key ? patch(rate) : rate)));
  };
  const patchEdited = (patch: (rate: DraftRate) => DraftRate) => {
    setProblem(null);
    setEdited((now) => (now === null ? now : { ...now, rate: patch(now.rate) }));
  };

  const ratesReady =
    margin.trim() !== '' && rows.every((rate) => named(rate) && rate.amount.trim() !== '');
  const incomplete = note.trim() === '' || !ratesReady;

  return {
    open,
    from,
    margin,
    note,
    rows,
    editing:
      edited === null
        ? null
        : {
            ...edited,
            nameless: !named(edited.rate),
            offered: rateBasesOfferedBeside(
              rows.filter((rate) => rate.key !== edited.rate.key).map((rate) => rate.basis),
            ),
          },
    incomplete,
    noteMissing: ratesReady && note.trim() === '',
    publishing,
    problem,
    unread: unread.length,
    start(active) {
      setProblem(null);
      setFrom(active.version?.number ?? null);
      setMargin(active.defaultMarginPct);
      setNote('');
      setEdited(null);
      setRows(
        active.rates.map((rate) => ({
          key: keyOf(),
          name: rate.name,
          basis: rate.basis,
          amount: rate.amount,
          was: rate.amount,
        })),
      );
      setUnread(active.unread);
      setOpen(true);
    },
    close() {
      setProblem(null);
      setOpen(false);
    },
    setMargin(value) {
      setProblem(null);
      setMargin(value);
    },
    setNote(value) {
      setProblem(null);
      setNote(value);
    },
    setAmount: (key, amount) => change(key, (rate) => ({ ...rate, amount })),
    edit(key) {
      const rate = rows.find((each) => each.key === key);
      if (rate !== undefined) setEdited({ rate, added: false });
    },
    addRate: () =>
      setEdited({
        rate: {
          key: keyOf(),
          name: '',
          basis: RATE_BASIS_START,
          amount: '',
          was: null,
        },
        added: true,
      }),
    setEditName: (name) => patchEdited((rate) => ({ ...rate, name })),
    setEditBasis: (basis) => patchEdited((rate) => ({ ...rate, basis })),
    doneEdit() {
      if (edited === null || !named(edited.rate)) return;
      const { rate, added } = edited;
      setProblem(null);
      setRows((now) =>
        added ? [...now, rate] : now.map((each) => (each.key === rate.key ? rate : each)),
      );
      setEdited(null);
    },
    cancelEdit: () => setEdited(null),
    removeEdited() {
      if (edited === null) return;
      const { key } = edited.rate;
      setProblem(null);
      setRows((now) => now.filter((rate) => rate.key !== key));
      setEdited(null);
    },
    async publish() {
      if (incomplete) return null;
      const body: PriceBookPublish = {
        from: from ?? 0,
        note: note.trim(),
        defaultMarginPct: percentWireOf(margin),
        rates: [...rows.map(wireRateOf), ...unread],
      };
      setProblem(null);
      /* The number the server gave the version this publish put in force. */
      const answer = await publishing.run(body);
      if (answer.kind === 'failed') setProblem(problemOf(answer.error, body, rows.length));
      return answer.kind === 'done' ? answer.output.number : null;
    },
  };
}

/**
 * The rate as a publish takes it, its name and amount trimmed and its basis as it stands. A rate this app
 * cannot read is never a draft row: it goes back as it was read, after the rows.
 */
function wireRateOf(rate: DraftRate): PriceBookRateSent {
  return { name: rate.name.trim(), basis: rate.basis, amount: rate.amount.trim() };
}

/** The rate a refusal's detail points at (`rates.3.basis`): a draft row, or one past them, sent back as read. */
const rateIndexOf = (path: string): number | null => {
  const found = /^rates\.(\d+)\./.exec(path);
  return found === null ? null : Number(found[1]);
};

/**
 * Why a publish did not land, from what the api answered about the body that was SENT — never the
 * rows as they are now, which an edit may have shifted. The sent body holds its `drafted` rates
 * first, then the unread ones (`publish`), so a refusal at or past `drafted` names an unread rate.
 * The billing gate's refusal is told once by the app's denial (`useAction`), so it is no problem here.
 */
function problemOf(
  failure: unknown,
  sent: PriceBookPublish,
  drafted: number,
): PublishProblem | null {
  if (failure instanceof ApiError && failure.code === 'ENTITLEMENT_BLOCKED') return null;
  if (!(failure instanceof ApiError) || failure.status >= 500)
    return failure instanceof DataError
      ? {
          kind: 'failed',
          failure: failure.failure,
          code: failure instanceof ApiError ? failure.code : null,
        }
      : { kind: 'failed', failure: null, code: null };
  const at = (failure.details ?? []).flatMap((detail) => {
    const index = rateIndexOf(detail.path);
    return index === null ? [] : [index];
  });
  if (failure.code === 'CONFLICT' && failure.details?.some(({ path }) => path === 'from'))
    return { kind: 'newer' };
  if (at.some((index) => index >= drafted)) return { kind: 'unread' };
  if (failure.code === 'CONFLICT' && at.length > 0)
    return { kind: 'steel_twice', names: at.map((index) => sent.rates[index]?.name ?? '') };
  return { kind: 'refused' };
}
