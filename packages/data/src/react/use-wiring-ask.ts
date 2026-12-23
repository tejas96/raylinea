'use client';
import type { WiringAskOf, WiringWant, WiringWants } from '@raylinea/domain/studio-kernel';
import { useContext, useEffect, useMemo, useState } from 'react';
import { SiteReaderContext, type WiringRead } from './site-readers';
import type { PanelGround } from './use-panel-design';

/** What came back for an ask of the wiring's maths. */
export interface WiringGot<Want extends WiringWant> {
  /** Of the ask made now; while it is worked out, of the last one that was answered. */
  readonly answer: WiringWants[Want]['answer'] | null;
  /** The ask `answer` answers. */
  readonly of: WiringAskOf<Want> | null;
  readonly coming: boolean;
  readonly failed: boolean;
}

interface Kept<Want extends WiringWant> {
  readonly ground: PanelGround;
  readonly ask: WiringAskOf<Want>;
  readonly answer: WiringWants[Want]['answer'];
}

/** So many answers are kept: the two offers a person looks from one to the other of, and the ones before. */
const KEPT = 4;

/** Two asks with the same parts are one: its maths, which reads nothing else, answers it the same. */
function sameAsk(a: object, b: object): boolean {
  const [left, right] = [Object.entries(a), new Map(Object.entries(b))];
  return left.length === right.size && left.every(([key, value]) => right.get(key) === value);
}

/**
 * One ask of the wiring's maths (`T-M05-006`), worked out off the page's thread; `null` asks nothing. The
 * last answer stands while a newer one comes, so a number on the screen changes once.
 */
export function useWiringAsk<Want extends WiringWant>(
  want: Want,
  ground: PanelGround | null,
  ask: WiringAskOf<Want> | null,
  /** A new number asks again (*Try again*). */
  tries: number,
): WiringGot<Want> {
  const { wiring: reader } = useContext(SiteReaderContext);
  const [kept, setKept] = useState<readonly Kept<Want>[]>([]);
  const [failed, setFailed] = useState<{
    readonly ask: WiringAskOf<Want>;
    readonly tries: number;
  }>();
  const known =
    ask === null ? undefined : kept.find((one) => one.ground === ground && sameAsk(one.ask, ask));
  const isKnown = known !== undefined;
  // What was shown last stands while the next is worked out: after an Undo that is the older answer.
  if (known !== undefined && kept[0] !== known) {
    setKept([known, ...kept.filter((one) => one !== known)]);
  }
  useEffect(() => {
    if (ground === null || ask === null || isKnown) return;
    let current = true;
    const input: WiringRead<Want> = { ...ground, ask };
    void reader(want, input).then((answer) => {
      // Passed by a newer ask: that one has its own answer on the way.
      if (answer === null) return;
      // Biome and the compiler read `in` on the union of every want's answers.
      if (typeof answer === 'object' && 'failed' in answer) {
        if (current) setFailed({ ask, tries });
        return;
      }
      const made = answer as WiringWants[Want]['answer'];
      setKept((was) => [{ ground, ask, answer: made }, ...was].slice(0, KEPT));
    });
    return () => {
      current = false;
    };
  }, [reader, want, ground, ask, tries, isKnown]);
  return useMemo(() => {
    const shown = known ?? kept[0];
    const gone = ask !== null && failed?.ask === ask && failed.tries === tries;
    return {
      answer: ask === null ? null : (shown?.answer ?? null),
      of: ask === null ? null : (shown?.ask ?? null),
      coming: ask !== null && known === undefined && !gone,
      failed: known === undefined && gone,
    };
  }, [ask, known, kept, failed, tries]);
}
