'use client';
import type { RenewFor, StringId, StudioDocument, StudioWiring } from '@raylinea/domain';
import type { WiringCounted, WiringOn } from '@raylinea/domain/studio-kernel';
import { useContext, useRef, useState } from 'react';
import type { InverterOffered } from './inverter-kind-of';
import type { PanelsCommit } from './panels-commit';
import { SiteReaderContext } from './site-readers';
import type { PanelGround } from './use-panel-design';
import { shareAskOf } from './wiring-share-ask';

/** A new share of the roof that a person asked for, laid off the page's thread and then saved as one change. */
export interface WiringShare {
  readonly run: (then: RenewFor, stays?: readonly StringId[]) => void;
  /** It is worked out now. */
  readonly working: boolean;
  /** The number of inverters asked last, while it is worked out: the next press counts on from it. */
  readonly aim: number | null;
  /** What the last one said, while the wiring it gave is the one that stands. */
  readonly last: WiringCounted | null;
  /** The maths itself failed, and not the wish: pressing again asks again. */
  readonly failed: boolean;
}

export function useWiringShare(input: {
  readonly ground: PanelGround | null;
  readonly on: WiringOn | null;
  readonly document: StudioDocument | null;
  readonly models: readonly InverterOffered[] | null;
  readonly commit: PanelsCommit;
}): WiringShare {
  const { ground, on, document, models, commit } = input;
  const { wiring: reader } = useContext(SiteReaderContext);
  const presses = useRef(0);
  const [aim, setAim] = useState<{ readonly count: number | null } | null>(null);
  const [failed, setFailed] = useState(false);
  const [said, setSaid] = useState<{
    readonly counted: WiringCounted;
    readonly wiring: StudioWiring | undefined;
  } | null>(null);
  const run = (then: RenewFor, stays: readonly StringId[] = []) => {
    const from = document;
    if (from?.wiring === undefined || on === null || ground === null) return;
    const ask = shareAskOf(on, from.wiring, then, stays, models ?? []);
    if (ask === null) return;
    presses.current += 1;
    const press = presses.current;
    setAim({ count: then.to === 'count' ? then.count : null });
    setFailed(false);
    void reader('count', { ...ground, ask }).then((counted) => {
      // The last press counts: an earlier one is dropped, so a run of presses is one Undo step.
      if (press !== presses.current) return;
      setAim(null);
      if (counted === null || 'failed' in counted) {
        setFailed(counted !== null);
        return;
      }
      const { answer } = counted;
      if (answer.ok) {
        const { wiring } = answer.laid;
        // Something else changed the design meanwhile: what was laid is not of it any more.
        commit((now) =>
          now.wiring === from.wiring && now.panels === from.panels ? { ...now, wiring } : now,
        );
      }
      setSaid({ counted, wiring: answer.ok ? answer.laid.wiring : from.wiring });
    });
  };
  return {
    run,
    working: aim !== null,
    aim: aim?.count ?? null,
    last: said !== null && said.wiring === document?.wiring ? said.counted : null,
    failed,
  };
}
