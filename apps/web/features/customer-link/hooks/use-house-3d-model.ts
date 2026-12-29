'use client';
import type { House3dBytes, House3dFiles } from '@raylinea/data/react';
import { useCallback, useEffect, useState } from 'react';

const drawing = () => import('../components/house-3d-drawing');
type Drawing = Awaited<ReturnType<typeof drawing>>;

/** The house taken out of its files, and what draws it: neither is in the page before the customer asks for it. */
type Read = Pick<Drawing, 'House3dStage'> & {
  readonly model: Awaited<ReturnType<Drawing['house3dModelOf']>>;
};

async function readOf(bytes: House3dBytes): Promise<Read> {
  const { House3dStage, house3dModelOf } = await drawing();
  return { House3dStage, model: await house3dModelOf(bytes) };
}

/** What came of these files. `lost`: the house was read, and the device could not go on drawing it. */
interface Held {
  readonly of: House3dBytes;
  readonly read: Read | 'broken' | 'lost';
}

export type House3dOpened =
  | { readonly kind: 'coming' }
  | ({ readonly kind: 'ready' } & Read)
  | { readonly kind: 'failed'; readonly offline: boolean; readonly again: () => void };

/** The house as far as it has come: its files, then what they hold. */
export function useHouse3dModel({ read, again }: House3dFiles): {
  readonly opened: House3dOpened;
  readonly lost: () => void;
} {
  const [held, setHeld] = useState<Held | null>(null);
  const [tries, setTries] = useState(0);
  const bytes = read.kind === 'ready' ? read.value : null;
  // biome-ignore lint/correctness/useExhaustiveDependencies: each try reads it again
  useEffect(() => {
    if (bytes === null) return;
    let live = true;
    void readOf(bytes)
      .catch((error: unknown) => {
        console.error('The house in 3D could not be read', error);
        return 'broken' as const;
      })
      .then((came) => {
        if (live) setHeld({ of: bytes, read: came });
      });
    return () => {
      live = false;
    };
  }, [bytes, tries]);
  const lost = useCallback(() => setHeld((at) => at && { ...at, read: 'lost' }), []);
  const came = held !== null && held.of === bytes ? held.read : null;
  const openedOf = (): House3dOpened => {
    if (read.kind === 'failed') {
      return { kind: 'failed', offline: read.failure === 'no_connection', again: read.retry };
    }
    if (came === null) return { kind: 'coming' };
    if (came !== 'broken' && came !== 'lost') return { kind: 'ready', ...came };
    const anew = () => {
      setHeld(null);
      // Files that could not be opened are asked for anew; those of a house that stood are good.
      if (came === 'broken') again();
      setTries((before) => before + 1);
    };
    return { kind: 'failed', offline: false, again: anew };
  };
  return { opened: openedOf(), lost };
}
