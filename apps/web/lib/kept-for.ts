import type { KeptFor } from '@raylinea/data/react/studio';
import { STEPS_IN_HAND, type StepInHand } from '@raylinea/domain';
import { inPhoneWebView } from './web-view-host';

/** The browser's storage under one key; a browser that refuses storage, or is full, holds nothing. */
function slotIn(storage: () => Storage) {
  return {
    read(key: string): string | null {
      try {
        return storage().getItem(key);
      } catch {
        return null;
      }
    },
    write(key: string, text: string): boolean {
      try {
        storage().setItem(key, text);
        return true;
      } catch {
        return false;
      }
    },
    remove(key: string): void {
      try {
        storage().removeItem(key);
      } catch {
        // Storage is refused: nothing was held.
      }
    },
  };
}

const ADDRESS_KEY = 'hg.return-to';
const tab = slotIn(() => sessionStorage);

/** An address held, and whose it is; `null` for whoever signs in next. */
interface KeptAddress {
  readonly who: string | null;
  readonly address: string;
}

/** The address as it is held. The release before this one held it bare, for whoever signs in next. */
function heldAddress(): KeptAddress | null {
  const text = tab.read(ADDRESS_KEY);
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

/** The address a visitor was turned away from. It lives as long as the tab. */
export const keptAddress = {
  keep(who: string | null, address: string): void {
    tab.write(ADDRESS_KEY, JSON.stringify({ who, address } satisfies KeptAddress));
  },
  /** What is held for this person; `null` when it is another's, or nothing is. */
  read(who: string): string | null {
    const held = heldAddress();
    return held !== null && (held.who === null || held.who === who) ? held.address : null;
  },
  drop: () => tab.remove(ADDRESS_KEY),
};

const changeKeyOf = (who: string) => `hg.studio.unsaved.${who}`;
/**
 * In a browser a change lives as long as the tab. The phone's app closes the page with the login, so there
 * it waits in the app's own storage.
 */
const changes = slotIn(() => (inPhoneWebView() ? localStorage : sessionStorage));

/** The studio's change that did not go because the login ended, each person's own. */
export const keptChange: KeptFor = {
  keep: (who, text) => changes.write(changeKeyOf(who), text),
  read: (who) => changes.read(changeKeyOf(who)),
  drop: (who) => changes.remove(changeKeyOf(who)),
};

const STEP_KEY = 'hg.studio.step';

/**
 * The step a person left a design in for its Site details, so the studio opens on it again. It lives as
 * long as the tab; the phone's page stands behind its own Site details and is loaded again in place.
 */
export const keptStep = {
  keep(designId: string, step: StepInHand): void {
    tab.write(STEP_KEY, `${designId} ${step}`);
  },
  read(designId: string): StepInHand | null {
    const [held, step] = (tab.read(STEP_KEY) ?? '').split(' ');
    return held === designId ? (STEPS_IN_HAND.find((one) => one === step) ?? null) : null;
  },
  drop: () => tab.remove(STEP_KEY),
};
