'use client';
import type { TranslatedText } from '@raylinea/contracts';
import { Text } from '@raylinea/ui';
import type { ReactNode } from 'react';

/** Fields of a long form that belong together, under their name. */
export function FormSection({ name, children }: { name: TranslatedText; children: ReactNode }) {
  return (
    <section aria-label={name} className="flex flex-col gap-(--sp-4)">
      <Text as="h2" variant="heading">
        {name}
      </Text>
      {children}
    </section>
  );
}
