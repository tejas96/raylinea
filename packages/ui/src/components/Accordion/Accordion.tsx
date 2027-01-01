import { useState } from 'react';
import {
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
  Accordion as BaseAccordion,
} from '../../shadcn/accordion';
import type { AccordionProps } from './Accordion.types';

/** Rows on a hairline each. The browser's own search finds words in a shut row, and opens it. */
export function Accordion({ rows, startOpen, single = false, level = 3 }: AccordionProps) {
  const Heading = `h${level}` as const;
  const [pressed, setPressed] = useState(false);
  return (
    <BaseAccordion
      defaultValue={startOpen && [...startOpen]}
      onValueChange={() => setPressed(true)}
      multiple={!single}
      hiddenUntilFound
    >
      {rows.map(({ key, title, fact, body }) => (
        <AccordionItem key={key} value={key}>
          <AccordionTrigger heading={<Heading />}>
            <span className="min-w-0 flex-1 text-pretty">{title}</span>
            {fact === undefined ? null : (
              <span className="shrink-0 font-normal text-muted-foreground tabular-nums">
                {fact}
              </span>
            )}
          </AccordionTrigger>
          <AccordionPanel atOnce={!pressed && startOpen?.includes(key) === true}>
            <div className="max-w-prose pe-8 pb-4 text-sm text-pretty text-muted-foreground">
              {body}
            </div>
          </AccordionPanel>
        </AccordionItem>
      ))}
    </BaseAccordion>
  );
}
