'use client';
import {
  type History,
  type RenewFor,
  type StringId,
  type StudioDocument,
  type StudioWiring,
  sameWiring,
} from '@raylinea/domain';
import type { WiringAskOf, WiringCounted, WiringOn } from '@raylinea/domain/studio-kernel';
import { useContext, useRef, useState } from 'react';
import type { InverterOffered } from './inverter-kind-of';
import type { PanelsCommit } from './panels-commit';
import { type MakerFailed, SiteReaderContext, type SiteWiringReader } from './site-readers';
import type { PanelGround } from './use-panel-design';
import { linesAskOf, shareAskOf } from './wiring-share-ask';

/** A new share of the roof that a person asked for, laid off the page's thread and then saved as one change. */
export interface WiringShare {
  readonly run: (then: RenewFor, stays?: readonly StringId[]) => void;
  /** It is worked out now. */
  readonly working: boolean;
  /** The number of inverters asked last, while it is worked out: the next press counts on from it. */
  readonly aim: number | null;
  /**
   * What the last one said, while the wiring it gave is the one that stands; `failed`: nothing changed,
   * for the maths failed, another press passed it by, or the design changed meanwhile; `again` presses
   * once more; `same`: it came out as the wiring that stands, which stays.
   */
  readonly last: WiringCounted | 'failed' | 'same' | null;
  readonly again: () => void;
  /** The person went on: what the last one said is not said again. */
  readonly forget: () => void;
}

/** What the maths says of a press: the roof shared over inverters, or small ones laid on their lines. */
function askedOf(
  reader: SiteWiringReader,
  ground: PanelGround,
  { ask, lines }: { readonly ask: CountAsk | null; readonly lines: LinesAsk | null },
): Promise<WiringCounted | MakerFailed | null> {
  if (ask !== null) return reader('count', { ...ground, ask, pressed: true });
  if (lines === null) return Promise.resolve(null);
  return reader('lines', { ...ground, ask: lines, pressed: true }).then((answer) =>
    answer === null || 'failed' in answer ? answer : { ...NOT_COUNTED, answer },
  );
}
/** What an answer lays over the wiring that stands; no `wiring` where it was refused, or came out the same. */
function laidOver(counted: WiringCounted, stands: StudioWiring) {
  const { answer } = counted;
  if (!answer.ok) return { said: counted, wiring: null };
  const { wiring } = answer.laid;
  return sameWiring(stands, wiring)
    ? { said: 'same' as const, wiring: null }
    : { said: counted, wiring };
}

/** Lines of small inverters say nothing of how many inverters the roof feeds. */
const NOT_COUNTED: Omit<WiringCounted, 'answer'> = {
  most: 0,
  least: 0,
  swapped: null,
  better: null,
};

type CountAsk = WiringAskOf<'count'>;
type LinesAsk = WiringAskOf<'lines'>;

export function useWiringShare(input: {
  readonly ground: PanelGround | null;
  readonly on: WiringOn | null;
  readonly latest: { readonly current: History<StudioDocument> | null };
  /** The wiring that stands. */
  readonly wiring: StudioWiring | undefined;
  readonly models: readonly InverterOffered[] | null;
  readonly commit: PanelsCommit;
}): WiringShare {
  const { ground, on, latest, models, commit } = input;
  const { wiring: reader } = useContext(SiteReaderContext);
  const presses = useRef(0);
  /** The presses that wait for the one before: each is one change, so each is one Undo. */
  const line = useRef<Promise<void>>(Promise.resolve());
  const [aim, setAim] = useState<{ readonly count: number | null } | null>(null);
  const [said, setSaid] = useState<{
    readonly counted: WiringCounted | 'failed' | 'same';
    readonly wiring: StudioWiring | undefined;
    readonly press: { readonly then: RenewFor; readonly stays: readonly StringId[] };
  } | null>(null);
  /** One press worked out and saved: what it said, and the wiring that stands after it. */
  const lay = async (then: RenewFor, stays: readonly StringId[]) => {
    const from = latest.current?.present;
    const failed = { counted: 'failed' as const, wiring: from?.wiring };
    if (from?.wiring === undefined || on === null || ground === null) return failed;
    // The press waited, and the panels changed meanwhile: it was pressed for other rows than these.
    if (on.rows !== from.panels?.rows) return failed;
    const counted = await askedOf(reader, ground, {
      ask: shareAskOf(on, from.wiring, then, stays, models ?? []),
      lines: linesAskOf(on, from.wiring, then, models ?? []),
    });
    if (counted === null || 'failed' in counted) return failed;
    const { said: rests, wiring } = laidOver(counted, from.wiring);
    if (wiring === null) return { counted: rests, wiring: from.wiring };
    let stands: StudioWiring | undefined = wiring;
    commit((now) => {
      if (now.wiring === from.wiring && now.panels === from.panels) return { ...now, wiring };
      // Something else changed the design meanwhile: what was laid is not of it any more.
      stands = now.wiring;
      return now;
    });
    return { counted: stands === wiring ? counted : ('failed' as const), wiring: stands };
  };
  const run = (then: RenewFor, stays: readonly StringId[] = []) => {
    presses.current += 1;
    const press = presses.current;
    setAim({ count: then.to === 'count' ? then.count : null });
    setSaid(null);
    line.current = line.current.then(async () => {
      const laid = await lay(then, stays).catch((error: unknown) => {
        // One press that breaks says so, and the next ones still have their turn.
        console.error('wiring: a new share was not laid', { to: then.to, error });
        return { counted: 'failed' as const, wiring: latest.current?.present.wiring };
      });
      // The number pressed last stands on the card till it is laid too.
      if (press !== presses.current) return;
      setAim(null);
      setSaid({ ...laid, press: { then, stays } });
    });
  };
  return {
    run,
    working: aim !== null,
    aim: aim?.count ?? null,
    last: said !== null && said.wiring === input.wiring ? said.counted : null,
    again: () => {
      if (said?.counted === 'failed') run(said.press.then, said.press.stays);
    },
    forget: () => setSaid(null),
  };
}
