import type { TranslatedText } from '@raylinea/contracts';
import { cn } from '../../shadcn/cn';
import { Press } from '../../shadcn/press';
import { useFormat } from '../LanguageProvider/use-format';
import type { BoardColumn } from './Board.types';
import { DROP } from './use-board-drag';

interface BoardStripProps<Stage extends string> {
  label: TranslatedText;
  columns: readonly Pick<BoardColumn<unknown, Stage>, 'key' | 'label' | 'count' | 'tone'>[];
  shown: ReadonlySet<string>;
  /** The column a card in hand stands over. */
  over: Stage | null;
  /** The column it was taken from. */
  home: Stage | undefined;
  onColumn: (key: Stage) => void;
}

/**
 * Every column with its count, over a board too wide for its window: those in view are lit, a press
 * slides the board to one, and a card can be let go on it.
 */
export function BoardStrip<Stage extends string>({
  label,
  columns,
  shown,
  over,
  home,
  onColumn,
}: BoardStripProps<Stage>) {
  const format = useFormat();
  return (
    <nav
      aria-label={label}
      className="-mx-1 mb-2 flex gap-1 p-1 max-md:overflow-x-auto max-md:[scrollbar-width:none] md:flex-wrap"
    >
      {columns.map(({ key, label: name, count, tone }) => (
        <Press
          key={key}
          {...{ [DROP]: key === home ? undefined : key }}
          data-shown={shown.has(key)}
          onClick={() => onColumn(key)}
          className={cn(
            'inline-flex h-control-sm shrink-0 cursor-pointer items-center gap-2 rounded-md border-0 bg-transparent px-2.5 text-sm text-muted-foreground transition-[background-color] hover:bg-accent hover:text-foreground data-[shown=true]:bg-card data-[shown=true]:text-foreground data-[shown=true]:shadow-xs data-[shown=true]:ring data-[shown=true]:ring-edge',
            over === key && 'outline-2 outline-ring',
          )}
        >
          <ToneDot tone={tone} />
          {name}
          <span className="text-xs text-muted-foreground tabular-nums">{format.number(count)}</span>
        </Press>
      ))}
    </nav>
  );
}

/** The column's colour, as a dot in its words' ink. One without a colour has none. */
export function ToneDot({ tone }: Pick<BoardColumn<unknown>, 'tone'>) {
  if (tone === 'neutral') return null;
  return (
    <span aria-hidden="true" data-tone={tone} className="rl-tone inline-grid bg-transparent!">
      <span className="size-2 rounded-full border-4 border-solid border-current" />
    </span>
  );
}
