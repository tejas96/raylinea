import type { Repositories } from './composition';
import { NetworkError } from './errors/errors';

type Method = (...sent: unknown[]) => Promise<unknown>;

/** Holds for `Repositories` only while every method answers with a promise. */
type Later<Of> = {
  [Area in keyof Of]: {
    [Name in keyof Of[Area]]: Of[Area][Name] extends (...sent: never[]) => Promise<unknown>
      ? Of[Area][Name]
      : never;
  };
};

/** Makes each property the first time somebody asks for it, and the same one comes back after that. */
function madeOnce<Made>(make: (name: string) => Made): Readonly<Record<string, Made>> {
  const made = new Map<string, Made>();
  return new Proxy({} as Readonly<Record<string, Made>>, {
    get: (_, name) => {
      if (typeof name !== 'string') return undefined;
      const before = made.get(name) ?? make(name);
      made.set(name, before);
      return before;
    },
  });
}

/**
 * Every repository at once, and the code behind them with the first call. The schemas of the whole api
 * weigh more than most pages, and a page that came with its first answers in it needs none of them yet.
 */
export function repositoriesLater(load: () => Promise<Later<Repositories>>): {
  readonly repositories: Repositories;
  /** Brings the code in before somebody needs it. */
  readonly warm: () => void;
} {
  let asked: Promise<Later<Repositories>> | null = null;
  const all = () => {
    asked ??= load().catch(() => {
      // The network went, or a release took the file away: the next call asks again.
      asked = null;
      throw new NetworkError();
    });
    return asked;
  };
  const repositories = madeOnce((area) =>
    madeOnce<Method>((name) => async (...sent) => {
      const methods = (await all())[area as keyof Repositories] as unknown;
      return (methods as Readonly<Record<string, Method>>)[name]?.(...sent);
    }),
  );
  return {
    repositories: repositories as unknown as Repositories,
    warm: () => void all().catch(() => undefined),
  };
}
