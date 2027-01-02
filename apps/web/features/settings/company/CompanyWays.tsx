'use client';
import type { MarketRules } from '@raylinea/data/react';
import { MEASUREMENT_SYSTEMS } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import { SegmentedControl, Select, SettingRow, useFormat } from '@raylinea/ui';
import { FormSection } from './FormSection';
import type { CompanyForm } from './use-company-form';

interface CompanyWaysProps {
  readonly value: CompanyForm;
  readonly set: (part: Partial<CompanyForm>) => void;
  readonly rules: MarketRules;
}

/** How the company measures, when its money year begins, and whose clock it follows. */
export function CompanyWays({ value, set, rules }: CompanyWaysProps) {
  const t = useT();
  const format = useFormat();
  const zones = Intl.supportedValuesOf('timeZone');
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
        <SettingRow name={t('field.timeZone')} about={t('settings.timeZoneWhat')}>
          <Select
            ariaLabel={t('field.timeZone')}
            density="functional"
            value={value.timeZone}
            onChange={(timeZone) => set({ timeZone })}
            options={zones.includes(value.timeZone) ? zones : [value.timeZone, ...zones]}
          />
        </SettingRow>
      </div>
    </FormSection>
  );
}
