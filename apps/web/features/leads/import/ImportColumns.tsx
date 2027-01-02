'use client';
import type { ImportField, LeadImport } from '@raylinea/contracts';
import { useCompanyPack, useImportFields } from '@raylinea/data/react';
import { TO_NOTES, TO_NOWHERE } from '@raylinea/domain';
import { importFieldText } from '@raylinea/i18n';
import { Input, Select, Text } from '@raylinea/ui';
import { useImportChange } from './use-import-change';
import { useReader, useT } from './words';

const DIAL = /^\+\d{1,4}$/;

/** Which field each column of the sheet goes to. We guessed; a wrong guess is one choice away. */
export function ImportColumns({ of }: { readonly of: LeadImport }) {
  const t = useT();
  const nameOf = useFieldName();
  const fields = useImportFields();
  const { change, isOut } = useImportChange(of);
  const { targets, dialCode } = of;
  // Two columns can have one heading: the place in the sheet tells them apart.
  const headings = of.headings.map((each, at) => ({ ...each, at }));
  const all = fields.kind === 'ready' ? fields.value : [];
  const put = (at: number, target: string) =>
    change({
      // A field stands once: the column that had it before goes into the notes.
      targets: targets.map((each, index) => {
        if (index === at) return target;
        return each === target && target !== TO_NOTES && target !== TO_NOWHERE ? TO_NOTES : each;
      }),
    });
  const options = [
    ...all.map((field) => ({ value: field.key, label: nameOf(field) })),
    { value: TO_NOTES, label: t('import.toNotes') },
    { value: TO_NOWHERE, label: t('import.toNowhere') },
  ];
  return (
    <div className="flex flex-col gap-(--sp-4) pb-(--sp-4)">
      <Text color="secondary">{t('import.columnsWhat')}</Text>
      <ul className="flex flex-col gap-(--sp-3)">
        {headings.map(({ name, samples, at }) => (
          <li
            key={at}
            className="grid grid-cols-1 items-center gap-x-(--sp-6) gap-y-(--sp-1) md:grid-cols-2"
          >
            <span className="flex flex-col wrap-anywhere">
              <Text variant="label">{name === '' ? t('import.noHeading') : name}</Text>
              <Text variant="caption" color="secondary" oneLine>
                {samples.join(', ')}
              </Text>
            </span>
            <Select
              ariaLabel={t('import.goesTo', { name })}
              value={targets[at]}
              disabled={isOut}
              onChange={(target) => put(at, target)}
              options={options}
            />
          </li>
        ))}
      </ul>
      {targets.includes('phone') || targets.includes('phone2') ? (
        <div className="grid grid-cols-1 md:grid-cols-2">
          <Input
            key={dialCode}
            label={t('import.dialCode')}
            helper={t('import.dialCodeWhat')}
            inputMode="tel"
            value={dialCode}
            commitOnBlur
            onCommit={(typed) => {
              const code = typed.trim();
              if (DIAL.test(code) && code !== dialCode) change({ dialCode: code });
            }}
          />
        </div>
      ) : null}
    </div>
  );
}

/** A field by the company's own word, the market's, or ours. */
export function useFieldName(): (field: Pick<ImportField, 'key' | 'name'>) => string {
  const reader = useReader();
  const pack = useCompanyPack();
  const known = pack.kind === 'ready' ? pack.value : null;
  return (field) => importFieldText({ ...reader, pack: known }, field);
}
