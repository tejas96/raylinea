'use client';
import type { LeadImport } from '@raylinea/contracts';
import { IMPORT_CHOICES } from '@raylinea/domain';
import { RadioGroup } from '@raylinea/ui';
import { useImportChange } from './use-import-change';
import { useT } from './words';

/** What is done with a row whose customer is here already. Asked only when there is one. */
export function ImportPeople({ of }: { readonly of: LeadImport }) {
  const t = useT();
  const { change } = useImportChange(of);
  const { skipped, updated } = of.counts;
  const here = skipped + updated;
  if (here === 0) return null;
  return (
    <RadioGroup
      label={t('import.here', { count: here })}
      value={IMPORT_CHOICES.find((each) => each === of.choice) ?? null}
      onChange={(choice) => change({ choice })}
      options={IMPORT_CHOICES.map((each) => ({
        value: each,
        label: t(`import.choice.${each}`),
        about: t(`import.choiceWhat.${each}`),
      }))}
    />
  );
}
