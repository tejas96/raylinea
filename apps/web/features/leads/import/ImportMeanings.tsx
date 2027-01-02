'use client';
import type { LeadImport } from '@raylinea/contracts';
import { useColleagues, useCompanyPack, useImportFields, usePartners } from '@raylinea/data/react';
import { CUSTOMER_TYPES, ROOF_TYPES, UI_LANGUAGES } from '@raylinea/domain';
import { Select, type SelectOption, Text } from '@raylinea/ui';
import { useDealNames, useLanguageName } from '../../shared';
import { useFieldName } from './ImportColumns';
import { useImportChange } from './use-import-change';
import { useT } from './words';

const NOTHING = 'nothing';
const OWN = 'own.';
const PEOPLE: readonly string[] = ['owner', 'partner'];

/** What the words of the sheet stand for here: its "In progress" is our "Talked to". */
export function ImportMeanings({ of }: { readonly of: LeadImport }) {
  const t = useT();
  const fields = useImportFields();
  const nameOf = useFieldName();
  const optionsOf = useOptions();
  const { change, isOut } = useImportChange(of);
  const groups = Object.entries(of.meanings).filter(([, words]) => Object.keys(words).length > 0);
  const all = fields.kind === 'ready' ? fields.value : [];
  return (
    <div className="flex flex-col gap-(--sp-6) pb-(--sp-4)">
      <Text color="secondary">{t('import.meaningsWhat')}</Text>
      {groups.map(([key, words]) => (
        <div key={key} className="flex flex-col gap-(--sp-2)">
          <Text variant="label" as="h3">
            {nameOf({ key, name: all.find((field) => field.key === key)?.name ?? null })}
          </Text>
          {Object.entries(words).map(([word, means]) => (
            <div
              key={word}
              className="grid grid-cols-1 items-center gap-x-(--sp-6) gap-y-(--sp-1) md:grid-cols-2"
            >
              <span
                data-person={PEOPLE.includes(key)}
                className="inline-block text-sm wrap-anywhere first-letter:uppercase data-[person=true]:capitalize"
              >
                {word}
              </span>
              <Select
                ariaLabel={t('import.means', { word })}
                value={means ?? NOTHING}
                disabled={isOut}
                onChange={(next) =>
                  change({ meanings: { [key]: { [word]: next === NOTHING ? null : next } } })
                }
                options={[
                  ...optionsOf(key),
                  {
                    value: NOTHING,
                    label: key === 'stage' ? t('import.asNew') : t('import.notKnown'),
                  },
                ]}
              />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

/** What a word of a field can mean. */
function useOptions(): (key: string) => SelectOption[] {
  const names = useDealNames();
  const languageOf = useLanguageName();
  const pack = useCompanyPack();
  const team = useColleagues('', 'lead');
  const partners = usePartners();
  const named = (values: readonly string[], nameOf: (value: string) => string): SelectOption[] =>
    values.map((value) => ({ value, label: nameOf(value) }));
  const choices = (list: string) =>
    names.choices.filter((each) => each.list === list && !each.isOff).map(({ key }) => key);
  const people = (read: typeof team): SelectOption[] =>
    read.kind === 'ready' ? read.value.map(({ id, name }) => ({ value: id, label: name })) : [];
  const ways = pack.kind === 'ready' ? pack.value.payments.financing.map(({ id }) => id) : [];
  const stages = names.boards.flatMap((board) => board.stages.map(({ id }) => id));
  return (key) => {
    switch (key) {
      case 'stage':
        return named(stages, (id) => names.stageOf(id, { withBoard: true }));
      case 'source':
        return named(choices('source'), names.source);
      case 'lostReason':
        return named(choices('lostReason'), names.lostReason);
      case 'owner':
        return people(team);
      case 'partner':
        return people(partners);
      case 'type':
        return named(CUSTOMER_TYPES, names.type);
      case 'roofType':
        return named(ROOF_TYPES, names.roof);
      case 'pays':
        return named(ways, names.pays);
      case 'language':
        return named(UI_LANGUAGES, languageOf);
      default: {
        const own = names.ownFields.find(({ id }) => `${OWN}${id}` === key);
        return named(own?.options ?? [], (value) => value);
      }
    }
  };
}
