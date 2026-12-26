import type { KeptFor } from '@raylinea/data/react/studio';
import { STEPS_IN_HAND, type StepInHand } from '@raylinea/domain';
import { inPhoneWebView } from './phone-host';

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

/** What lives as long as the keptInTab. */
export const keptInTab = slotIn(() => sessionStorage);

const changeKeyOf = (who: string) => `hg.studio.unsaved.${who}`;
/**
 * In a browser a change lives as long as the keptInTab. The phone's app closes the page with the login, so there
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
    keptInTab.write(STEP_KEY, `${designId} ${step}`);
  },
  read(designId: string): StepInHand | null {
    const [held, step] = (keptInTab.read(STEP_KEY) ?? '').split(' ');
    return held === designId ? (STEPS_IN_HAND.find((one) => one === step) ?? null) : null;
  },
  drop: () => keptInTab.remove(STEP_KEY),
};
