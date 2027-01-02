'use client';
import { CUSTOMER_TYPES, LEAD_NOTE_MAX } from '@raylinea/domain';
import { NumberField, Select, Textarea } from '@raylinea/ui';
import { Languages, PersonPick, PlaceFields, useDealNames } from '../../shared';
import { type NewLeadForm, typeOf } from './use-new-lead';
import { useT } from './words';

const ROWS = 3;

/** All else that somebody may say on the phone. None of it has to be there. */
export function MoreOfLead({ form }: { readonly form: NewLeadForm }) {
  const t = useT();
  const names = useDealNames();
  const { value, draft, rules, customer } = form;
  return (
    <div className="flex flex-col gap-(--sp-4)">
      <Textarea
        label={t('lead.note')}
        rows={ROWS}
        maxLength={LEAD_NOTE_MAX}
        value={value.note}
        onChange={(note) => draft.set({ note })}
      />
      <div className="grid grid-cols-1 gap-(--sp-4) md:grid-cols-2">
        <NumberField
          label={t('lead.useMonth')}
          unit="kWh"
          min={0}
          steppers={false}
          commits="as-typed"
          value={value.use ?? undefined}
          onCommit={(use) => draft.set({ use })}
          onClear={() => draft.set({ use: null })}
        />
        <NumberField
          label={t('field.billAmount')}
          currency
          min={0}
          commits="as-typed"
          value={value.bill ?? undefined}
          onCommit={(bill) => draft.set({ bill })}
          onClear={() => draft.set({ bill: null })}
        />
      </div>
      {customer === null ? (
        <div className="grid grid-cols-1 gap-(--sp-4) md:grid-cols-2">
          <Select
            label={t('field.type')}
            placeholder={t('lead.notSaid')}
            value={value.type ?? undefined}
            onChange={(type) => draft.set({ type: typeOf(type) })}
            options={CUSTOMER_TYPES.map((each) => ({ value: each, label: names.type(each) }))}
          />
          <Languages
            label={t('field.language')}
            placeholder={t('lead.notSaid')}
            value={value.language}
            onChange={(language) => draft.set({ language })}
          />
        </div>
      ) : null}
      <div className="grid grid-cols-1 gap-(--sp-4) md:grid-cols-2">
        <Select
          label={t('field.source')}
          value={value.source}
          onChange={(source) => draft.set({ source })}
          options={names.choices
            .filter(({ list, isOff }) => list === 'source' && !isOff)
            .map(({ key }) => ({ value: key, label: names.source(key) }))}
        />
        <PersonPick
          label={t('field.partner')}
          isPartner
          value={value.partner}
          canClear
          onChange={(partner) => draft.set({ partner })}
        />
      </div>
      {rules.kind === 'ready' ? (
        <PlaceFields
          value={value.place}
          onChange={(place) => draft.set({ place })}
          rules={rules.value}
          isResting
        />
      ) : null}
    </div>
  );
}
