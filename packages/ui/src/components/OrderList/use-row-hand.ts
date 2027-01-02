import { type PointerEvent, useRef, useState } from 'react';

interface Given {
  /** The order that a person made, for the list as it came. */
  readonly of: readonly string[];
  readonly keys: readonly string[];
}

const isSame = (one: readonly string[], other: readonly string[]) =>
  one.length === other.length && one.every((key, at) => key === other[at]);

/** The key at another place, the others closing up behind it. */
function placed(keys: readonly string[], key: string, to: number): readonly string[] {
  const rest = keys.filter((each) => each !== key);
  return [...rest.slice(0, to), key, ...rest.slice(to)];
}

/** A row in hand: the list makes room as it goes, and hears of the new order when it is let go. */
export function useRowHand(came: readonly string[], onOrder: (keys: readonly string[]) => void) {
  const list = useRef<HTMLUListElement>(null);
  const [given, setGiven] = useState<Given | null>(null);
  const [inHand, setInHand] = useState<string | null>(null);
  // What was made holds until the list comes again, which has it, or has it not.
  const keys = given !== null && isSame(given.of, came) ? given.keys : came;

  const put = (key: string, to: number): readonly string[] => {
    const next = placed(keys, key, Math.max(0, Math.min(to, keys.length - 1)));
    if (!isSame(next, keys)) setGiven({ of: came, keys: next });
    return next;
  };
  const placeUnder = (y: number): number => {
    const rows = [...(list.current?.children ?? [])];
    return rows.filter((row) => {
      const { top, height } = row.getBoundingClientRect();
      return y > top + height / 2;
    }).length;
  };
  return {
    list,
    keys,
    inHand,
    /** One place up or down, for the arrow keys. */
    step: (key: string, by: -1 | 1) => {
      const next = put(key, keys.indexOf(key) + by);
      if (!isSame(next, keys)) onOrder(next);
    },
    handle: (key: string) => ({
      onPointerDown: (event: PointerEvent<HTMLElement>) => {
        if (event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        setInHand(key);
      },
      onPointerMove: (event: PointerEvent<HTMLElement>) => {
        if (inHand !== key) return;
        const at = keys.indexOf(key);
        const under = placeUnder(event.clientY);
        // Its own row counts among those above the pointer once the pointer is past its middle.
        put(key, under > at ? under - 1 : under);
      },
      onPointerUp: () => {
        if (inHand !== key) return;
        setInHand(null);
        if (!isSame(keys, came)) onOrder(keys);
      },
      onPointerCancel: () => {
        setInHand(null);
        setGiven(null);
      },
    }),
  };
}
