'use client';
import type { Territory } from '@raylinea/contracts';
import { readAs, useColleagues, useCompanyPack } from '@raylinea/data/react';
import { AREA_NAME_MAX, type PlaceKind } from '@raylinea/domain';
import { Input, MultiCombobox, Textarea } from '@raylinea/ui';
import { useState } from 'react';
import { FormPanel } from '../../shared';
import { useAreaForm } from './use-area-form';
import { useReader, useT } from './words';

interface AreaPanelProps {
  /** `null` makes a new one. */
  readonly area: Territory | null;
  readonly open: boolean;
  readonly onClose: () => void;
}

const ROWS = 2;

/** An area by its states, towns or post codes, and the people who look after it. */
export function AreaPanel({ area, open, onClose }: AreaPanelProps) {
  const t = useT();
  const nameOf = usePartNames();
  const form = useAreaForm(area, onClose);
  const [query, setQuery] = useState('');
  const team = useColleagues(query, 'lead', { enabled: open });
  const { value, set, setList, regions } = form;
  const region = nameOf('region');
  const district = nameOf('district');
  const postCode = nameOf('postCode');
  return (
    <FormPanel
      open={open}
      title={area === null ? t('area.new') : t('area.change')}
      isDirty={form.isDirty}
      isOut={form.isOut}
      failure={form.failure}
      act={area === null ? t('area.add') : undefined}
      onSend={() => void form.send()}
      onClose={form.close}
    >
      <Input
        label={t('settings.name')}
        maxLength={AREA_NAME_MAX}
        value={value.name}
        onChange={(name) => set({ name })}
        error={form.isNameAsked ? t('area.nameMissing') : undefined}
      />
      {regions.length === 0 || region === null ? null : (
        <MultiCombobox
          label={t('area.fact', { said: region })}
          placeholder={t('area.pick')}
          value={value.regions}
          onChange={(next) => set({ regions: next })}
          options={regions}
        />
      )}
      {district === null ? null : (
        <Textarea
          label={t('area.fact', { said: district })}
          helper={t('area.commas')}
          rows={ROWS}
          value={value.listOf('district')}
          onChange={(next) => setList('district', next)}
        />
      )}
      <Textarea
        label={t('area.towns')}
        helper={t('area.commas')}
        rows={ROWS}
        value={value.listOf('city')}
        onChange={(next) => setList('city', next)}
        error={form.isPlaceAsked ? t('area.placeMissing') : undefined}
      />
      {postCode === null ? null : (
        <Textarea
          label={t('area.fact', { said: postCode })}
          helper={t('area.codesWhat')}
          rows={ROWS}
          value={value.listOf('postCode')}
          onChange={(next) => setList('postCode', next)}
        />
      )}
      <MultiCombobox
        label={t('area.whose')}
        placeholder={t('area.whosePlaceholder')}
        helper={t('area.whoseWhat')}
        value={value.members}
        onChange={(members) => set({ members })}
        options={{
          onQuery: setQuery,
          found: readAs(team, (people) =>
            people.map(({ id, name }) => ({ value: id, label: name })),
          ),
        }}
      />
    </FormPanel>
  );
}

/** What this market calls a part of an address; `null` when its addresses have none. */
function usePartNames(): (kind: PlaceKind) => string | null {
  const { marketWords } = useReader();
  const read = useCompanyPack();
  const pack = read.kind === 'ready' ? read.value : null;
  return (kind) => {
    const part = pack?.address.parts.find((each) => each.name === kind);
    if (pack === null || part === undefined) return null;
    return marketWords(part.label, `market.${pack.market}.address.${kind}`);
  };
}
