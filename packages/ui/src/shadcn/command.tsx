import { Autocomplete } from '@base-ui/react/autocomplete';
import type { ReactNode } from 'react';
import { cn, type Styled } from './cn';
import { Glide } from './glide';

/**
 * shadcn's command list on Base UI's autocomplete, always open under its field: the arrows walk the
 * rows while the words stay in the field, Enter opens the lit one, and one fill glides between them.
 * What it finds is the caller's; it filters nothing.
 */
export const CommandGroup = Autocomplete.Group;
export const CommandCollection = Autocomplete.Collection;
export const CommandStatus = Autocomplete.Status;

interface CommandProps<Item> {
  value: string;
  onValueChange: (value: string) => void;
  groups: readonly { readonly items: readonly Item[] }[];
  nameOf: (item: Item) => string;
  children: ReactNode;
}

export function Command<Item>({
  value,
  onValueChange,
  groups,
  nameOf,
  children,
}: CommandProps<Item>) {
  return (
    <Autocomplete.Root
      inline
      open
      items={groups}
      filter={null}
      mode="none"
      autoHighlight="always"
      keepHighlight
      value={value}
      itemToStringValue={nameOf}
      onValueChange={(next, { reason }) => {
        // A row that is opened is not words to search for.
        if (reason !== 'item-press') onValueChange(next);
      }}
    >
      {children}
    </Autocomplete.Root>
  );
}

export function CommandInput({ className, ...props }: Styled<Autocomplete.Input.Props>) {
  return (
    <Autocomplete.Input
      data-slot="command-input"
      className={cn(
        'h-full min-w-0 flex-1 border-0 bg-transparent p-0 font-sans text-body-lg text-ellipsis text-foreground outline-none! placeholder:text-placeholder',
        className,
      )}
      {...props}
    />
  );
}

export function CommandList({ className, ...props }: Styled<Autocomplete.List.Props>) {
  return (
    <Autocomplete.List
      data-slot="command-list"
      className={cn(
        'min-h-0 flex-1 scroll-py-2 overflow-y-auto overscroll-contain p-2 outline-none',
        className,
      )}
      {...props}
    />
  );
}

export function CommandGroupLabel({ className, ...props }: Styled<Autocomplete.GroupLabel.Props>) {
  return (
    <Autocomplete.GroupLabel
      data-slot="command-group-label"
      className={cn('px-3 pt-3 pb-1.5 text-xs font-medium text-muted-foreground', className)}
      {...props}
    />
  );
}

type CommandItemProps = Omit<Styled<Autocomplete.Item.Props>, 'render'>;

export function CommandItem({ className, children, ...props }: CommandItemProps) {
  return (
    <Autocomplete.Item
      data-slot="command-item"
      className={cn(
        'relative isolate flex min-h-12 cursor-pointer scroll-my-2 items-center gap-3 rounded-md px-3 text-sm outline-none select-none',
        className,
      )}
      {...props}
      render={(row, { highlighted }) => (
        <div {...row}>
          {highlighted ? <Glide id="command-lit" className="-z-10 rounded-md bg-accent" /> : null}
          {children}
        </div>
      )}
    />
  );
}
