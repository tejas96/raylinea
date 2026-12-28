import {
  CommandCollection,
  CommandGroup,
  CommandGroupLabel,
  CommandItem,
  CommandList,
} from '../../shadcn/command';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { matchOf } from './SearchPalette.logic';
import type { SearchHit, SearchHitGroup } from './SearchPalette.types';

interface SearchRowsProps {
  query: string;
  waiting: boolean;
  onPick: (hit: SearchHit) => void;
}

export function SearchRows({ query, waiting, onPick }: SearchRowsProps) {
  return (
    <CommandList
      data-waiting={waiting}
      className="transition-opacity data-[waiting=true]:opacity-60"
    >
      {(group: SearchHitGroup) => (
        <CommandGroup key={group.key} items={group.items}>
          <CommandGroupLabel>{group.label}</CommandGroupLabel>
          <CommandCollection>
            {(hit: SearchHit) => (
              <CommandItem
                key={hit.key}
                value={hit}
                onClick={() => (waiting ? undefined : onPick(hit))}
              >
                <SearchRow hit={hit} query={query} />
              </CommandItem>
            )}
          </CommandCollection>
        </CommandGroup>
      )}
    </CommandList>
  );
}

function SearchRow({ hit, query }: { hit: SearchHit; query: string }) {
  const [before, match, after] = matchOf(hit.label, query);
  return (
    <>
      <span className="grid size-8 shrink-0 place-items-center rounded-sm bg-card text-muted-foreground ring ring-border">
        <ShellGlyph name={hit.glyph} size="sm" tone="current" />
      </span>
      <span className="min-w-0 flex-1 truncate font-medium">
        {before}
        {match === '' ? null : (
          <mark className="bg-transparent text-primary underline underline-offset-3">{match}</mark>
        )}
        {after}
      </span>
      {hit.about === undefined ? null : (
        <span className="max-w-1/2 shrink-0 truncate text-body-sm text-muted-foreground">
          {hit.about}
        </span>
      )}
    </>
  );
}
