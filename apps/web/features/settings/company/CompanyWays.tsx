'use client';
import type { MarketRules } from '@raylinea/data/react';
import { MEASUREMENT_SYSTEMS } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import { Combobox, SegmentedControl, Select, SettingRow, useFormat } from '@raylinea/ui';
import { useState } from 'react';
import { DateFormSelect } from '../../shared';
import { FormSection } from './FormSection';
import type { CompanyForm } from './use-company-form';
import { placeOfZone } from './zone-place';

interface CompanyWaysProps {
  readonly value: CompanyForm;
  readonly set: (part: Partial<CompanyForm>) => void;
  readonly rules: MarketRules;
}

/** How the company measures, when its money year begins, and whose clock it follows. */
export function CompanyWays({ value, set, rules }: CompanyWaysProps) {
  const t = useT();
  const format = useFormat();
  return (
    <FormSection name={t('settings.ways')}>
      <div>
        <SettingRow name={t('field.measurementSystem')} about={t('settings.unitsWhat')}>
          <SegmentedControl
            ariaLabel={t('field.measurementSystem')}
            value={value.measurementSystem}
            onChange={(measurementSystem) => set({ measurementSystem })}
            options={MEASUREMENT_SYSTEMS.map((each) => ({
              value: each,
              label: t(`units.${each}`),
            }))}
          />
        </SettingRow>
        <SettingRow
          name={t('field.moneyYearStartMonth')}
          about={
            rules.pack.company.mayChooseMoneyYear
              ? t('settings.moneyYearWhat')
              : t('settings.moneyYearFixed', {
                  month: format.monthNames()[value.moneyYearStartMonth - 1] ?? '',
                })
          }
        >
          {rules.pack.company.mayChooseMoneyYear ? (
            <Select
              ariaLabel={t('field.moneyYearStartMonth')}
              density="functional"
              value={String(value.moneyYearStartMonth)}
              onChange={(month) => set({ moneyYearStartMonth: Number(month) })}
              options={format.monthNames().map((label, at) => ({ value: String(at + 1), label }))}
            />
          ) : null}
        </SettingRow>
        {value.dateForm === null ? null : (
          <SettingRow name={t('field.dateForm')} about={t('country.dateFormWhat')}>
            <DateFormSelect
              isBare
              value={value.dateForm}
              onChange={(dateForm) => set({ dateForm })}
              formats={rules.pack.formats}
            />
          </SettingRow>
        )}
        <SettingRow name={t('field.timeZone')} about={t('settings.timeZoneWhat')}>
          <ZoneSelect
            value={value.timeZone}
            onChange={(timeZone) => set({ timeZone })}
            own={rules.pack.formats.timeZones}
          />
        </SettingRow>
      </div>
    </FormSection>
  );
}

/** No zone is called so. */
const OTHER = 'other';

interface ZoneSelectProps {
  readonly value: string;
  readonly onChange: (zone: string) => void;
  /** The zones of the country, which stand first. */
  readonly own: readonly string[];
}

/** The zones of the country, and behind "Another one" all of the world, found by typing. */
function ZoneSelect({ value, onChange, own }: ZoneSelectProps) {
  const t = useT();
  const [isAll, setAll] = useState(false);
  const near = own.includes(value) ? own : [value, ...own];
  if (isAll) {
    return (
      <Combobox
        label={t('settings.zoneAny')}
        placeholder={t('settings.zoneType')}
        value={null}
        onChange={(zone) => {
          if (zone === null) return;
          onChange(zone.value);
          setAll(false);
        }}
        options={Intl.supportedValuesOf('timeZone').map((zone) => ({
          value: zone,
          label: zone.replaceAll('_', ' '),
        }))}
      />
    );
  }
  return (
    <Select
      ariaLabel={t('field.timeZone')}
      density="functional"
      value={value}
      onChange={(zone) => (zone === OTHER ? setAll(true) : onChange(zone))}
      options={[
        ...near.map((zone) => ({ value: zone, label: placeOfZone(zone) })),
        { value: OTHER, label: t('settings.zoneOther') },
      ]}
    />
  );
}
