/** As much of webpack as is asked here; the web app has no types of it. */
interface Asked {
  readonly chunkGraph: {
    getModuleChunksIterable(module: unknown): Iterable<{ readonly name?: string | null }>;
  };
}

type Entries = ReadonlySet<string | null | undefined>;

type IsOf = (module: { readonly type?: string }, asked: Asked) => boolean;

const ROOT = 'app/layout';
const DOOR = 'app/(door)/layout';
const FRAME = 'app/(app)/layout';

const entriesOf = (module: unknown, { chunkGraph }: Asked): Entries =>
  new Set([...chunkGraph.getModuleChunksIterable(module)].map(({ name }) => name));

const group = (name: string, isOf: (entries: Entries) => boolean) => {
  const test: IsOf = (module, asked) => {
    if (module.type?.startsWith('css') === true) return false;
    const entries = entriesOf(module, asked);
    // Next lists the files of its own start by itself.
    return !entries.has('main-app') && isOf(entries);
  };
  return { name, test, chunks: 'all', enforce: true, priority: 30 } as const;
};

const isBase = (entries: Entries) => entries.has(ROOT) || (entries.has(DOOR) && entries.has(FRAME));

/**
 * What every page needs in one file, and what every page of the app needs in a second one. Left alone,
 * webpack cuts them into thirty small ones, and on a slow line each is asked for and waited for alone.
 */
export const firstFiles = {
  base: group('base', isBase),
  frame: group('frame', (entries) => entries.has(FRAME) && !isBase(entries)),
};
