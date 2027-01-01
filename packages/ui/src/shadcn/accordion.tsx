import { Accordion as AccordionPrimitive } from '@animate-ui/react/primitives/base-ui/accordion';
import type { ReactElement } from 'react';
import { ShellGlyph } from '../components/AppShell/ShellGlyph';
import { cn, type Styled } from './cn';

/** Base UI's accordion, moved by Animate UI: a row opens under its own line and pushes the rest down. */
export const Accordion = AccordionPrimitive.Root;

export function AccordionItem({ className, ...props }: Styled<AccordionPrimitive.Item.Props>) {
  return (
    <AccordionPrimitive.Item
      data-slot="accordion-item"
      className={cn('border-0 border-b border-solid border-border last:border-b-0', className)}
      {...props}
    />
  );
}

/** The row's whole width is its press; the sign at its end turns over as it opens. */
export function AccordionTrigger({
  className,
  heading,
  children,
  ...props
}: Styled<AccordionPrimitive.Trigger.Props> & {
  /** The heading it stands in: `<h3 />`. */
  heading: ReactElement<Record<string, unknown>>;
}) {
  return (
    <AccordionPrimitive.Header render={heading} className="m-0 font-sans">
      <AccordionPrimitive.Trigger
        data-slot="accordion-trigger"
        className={cn(
          'group flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-sm bg-transparent py-3 text-start text-sm font-medium text-foreground off:cursor-not-allowed off:text-disabled',
          className,
        )}
        {...props}
      >
        {children}
        <span className="inline-flex shrink-0 text-placeholder transition-[rotate,color] group-hover:text-foreground group-data-panel-open:rotate-180 motion-reduce:transition-none">
          <ShellGlyph name="chevron" size="sm" tone="current" still />
        </span>
      </AccordionPrimitive.Trigger>
    </AccordionPrimitive.Header>
  );
}

/**
 * The words of a row. `atOnce`, they are there from the server's first page on: the library draws every
 * panel shut at first and then unfolds it, which would push the page down as it loads.
 */
export function AccordionPanel({
  atOnce,
  className,
  ...props
}: Styled<AccordionPrimitive.Panel.Props> & { atOnce: boolean }) {
  return (
    <AccordionPrimitive.Panel
      data-slot="accordion-panel"
      className={cn(atOnce && 'h-auto! opacity-100! filter-none!', className)}
      {...props}
    />
  );
}
