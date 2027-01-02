/**
 * What a person typed and has not saved, kept on this device: the session can end, the tab can close, a
 * new release can come. It is offered back to the same person only, and never holds a password.
 */
const PREFIX = 'raylinea_typed';
const KEPT_MS = 604_800_000;

export interface TypedPlace {
  readonly memberId: string;
  /** The form and its record: `company`, `task:<id>`. */
  readonly name: string;
}

const keyOf = ({ memberId, name }: TypedPlace) => `${PREFIX}:${memberId}:${name}`;

/** A browser can have its storage off or full. The form then works as it did before. */
function tryStorage<T>(act: (storage: Storage) => T, otherwise: T): T {
  try {
    return act(window.localStorage);
  } catch {
    return otherwise;
  }
}

export function readTyped(place: TypedPlace): unknown {
  return tryStorage((storage) => {
    const kept = JSON.parse(storage.getItem(keyOf(place)) ?? 'null') as {
      at: number;
      typed: unknown;
    } | null;
    return kept === null || Date.now() - kept.at > KEPT_MS ? null : kept.typed;
  }, null);
}

export function keepTyped(place: TypedPlace, typed: unknown): void {
  tryStorage(
    (storage) => storage.setItem(keyOf(place), JSON.stringify({ at: Date.now(), typed })),
    undefined,
  );
}

export function dropTyped(place: TypedPlace): void {
  tryStorage((storage) => storage.removeItem(keyOf(place)), undefined);
}

/** For a person who signs out themselves: nothing of theirs stays on the device. */
export function dropAllTyped(): void {
  tryStorage((storage) => {
    for (const key of Object.keys(storage)) if (key.startsWith(PREFIX)) storage.removeItem(key);
  }, undefined);
}
