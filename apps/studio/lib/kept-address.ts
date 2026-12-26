import { keptInTab } from '@raylinea/studio/host';

const ADDRESS_KEY = 'hg.return-to';

/** An address held, and whose it is; `null` for whoever signs in next. */
interface KeptAddress {
  readonly who: string | null;
  readonly address: string;
}

/** The address as it is held. The release before this one held it bare, for whoever signs in next. */
function heldAddress(): KeptAddress | null {
  const text = keptInTab.read(ADDRESS_KEY);
  if (text === null) return null;
  if (text.startsWith('/')) return { who: null, address: text };
  try {
    const { who, address } = (JSON.parse(text) ?? {}) as { who?: unknown; address?: unknown };
    const known = typeof address === 'string' && (who === null || typeof who === 'string');
    return known ? { who, address } : null;
  } catch {
    return null;
  }
}

/** The address a visitor was turned away from. It lives as long as the keptInTab. */
export const keptAddress = {
  keep(who: string | null, address: string): void {
    keptInTab.write(ADDRESS_KEY, JSON.stringify({ who, address } satisfies KeptAddress));
  },
  /** What is held for this person; `null` when it is another's, or nothing is. */
  read(who: string): string | null {
    const held = heldAddress();
    return held !== null && (held.who === null || held.who === who) ? held.address : null;
  },
  drop: () => keptInTab.remove(ADDRESS_KEY),
};
