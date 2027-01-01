import { matchOf } from './SearchPalette.logic';

/** A name with the typed words marked in it, so a row shows why it was found. */
export function FoundName({ name, query }: { name: string; query: string }) {
  const [before, match, after] = matchOf(name, query);
  return (
    <>
      {before}
      {match === '' ? null : (
        <mark className="bg-transparent text-chosen underline underline-offset-3">{match}</mark>
      )}
      {after}
    </>
  );
}
