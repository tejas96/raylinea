import { useT } from '@raylinea/i18n/react';
import { useLayoutEffect, useRef, useState } from 'react';
import type { Started } from '../../primitives/late';
import type { OpenerProps } from '../../shadcn/opener';
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from '../../shadcn/popover';
import { Press } from '../../shadcn/press';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { QuestionToggle } from '../FilterBar/QuestionToggle';
import { ConditionEditor } from './ConditionEditor';
import type { ConditionMenuProps } from './ConditionMenu';
import type { ConditionColumn } from './Conditions.types';

/** The columns first, then how the chosen one is asked. The list answers while one chooses. */
export function OpenedConditions({
  startsOpen = false,
  columns,
  chosen,
  onChange,
  onOpen,
  question,
  answer,
  only,
}: Started<ConditionMenuProps>) {
  const [at, setAt] = useState<string | null>(only ?? null);
  const show = (key: string | null) => {
    setAt(key);
    if (key !== null) onOpen?.(key);
  };
  // The first press opens it before this code is there, and says nothing.
  const first = useRef({ startsOpen, only, onOpen });
  useLayoutEffect(() => {
    const at = first.current;
    if (at.startsOpen && at.only !== undefined) at.onOpen?.(at.only);
  }, []);
  const column = columns.find(({ key }) => key === at);
  return (
    <Popover
      defaultOpen={startsOpen}
      onOpenChange={(isOpen) => {
        if (isOpen) show(only ?? null);
      }}
    >
      <PopoverTrigger
        render={(opener: OpenerProps) => (
          <QuestionToggle {...opener} question={question} answer={answer} />
        )}
      />
      <PopoverContent align="start" className="w-72 p-3">
        {column === undefined ? (
          <Columns columns={columns} onPick={show} />
        ) : (
          <div className="flex flex-col gap-3">
            <Head column={column} onBack={only === undefined ? () => setAt(null) : undefined} />
            <ConditionEditor
              key={column.key}
              column={column}
              filter={chosen.find(({ field }) => field === column.key) ?? null}
              onChange={(filter) => onChange(column.key, filter)}
            />
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

interface ColumnsProps {
  readonly columns: readonly ConditionColumn[];
  readonly onPick: (key: string) => void;
}

function Columns({ columns, onPick }: ColumnsProps) {
  const t = useT();
  return (
    <div className="-me-2 flex max-h-96 flex-col gap-1 overflow-y-auto pe-2">
      <PopoverTitle className="px-2 pb-1 text-muted-foreground">
        {t('conditions.byWhat')}
      </PopoverTitle>
      {columns.map(({ key, label }) => (
        <Press
          key={key}
          className="flex min-h-control-sm cursor-pointer items-center rounded-md px-2 text-start text-sm text-foreground hover:bg-accent"
          onClick={() => onPick(key)}
        >
          {label}
        </Press>
      ))}
    </div>
  );
}

interface HeadProps {
  readonly column: ConditionColumn;
  readonly onBack: (() => void) | undefined;
}

function Head({ column, onBack }: HeadProps) {
  const t = useT();
  return (
    <div className="flex items-center gap-1">
      {onBack === undefined ? null : (
        <Press
          aria-label={t('conditions.back')}
          className="grid size-8 cursor-pointer place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
          onClick={onBack}
        >
          <ShellGlyph name="chevron-left" size="sm" tone="current" />
        </Press>
      )}
      <PopoverTitle>{column.label}</PopoverTitle>
    </div>
  );
}
