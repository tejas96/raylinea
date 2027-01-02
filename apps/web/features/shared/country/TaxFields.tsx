'use client';
import { basisPointsOfShare, shareOfBasisPoints } from '@raylinea/data/react';
import { OWN_TAX_NAME_MAX } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import { Input, NumberField, Text } from '@raylinea/ui';
import { useState } from 'react';

interface OwnTax {
  readonly taxName: string | null;
  /** In basis points. */
  readonly taxRate: number | null;
}

interface TaxFieldsProps {
  readonly value: OwnTax;
  readonly onChange: (part: Partial<OwnTax>) => void;
}

const MOST_PERCENT = 100;

/** What the tax is called and how high it is, where no list of ours says it. Empty is not known, and not zero. */
export function TaxFields({ value, onChange }: TaxFieldsProps) {
  const t = useT();
  const { taxName, taxRate } = value;
  /** One of the two alone is half a tax; it is said once the person has left them both. */
  const [isIn, setIn] = useState(false);
  const isHalf = !isIn && (taxName === null) !== (taxRate === null);
  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset draws a box and a legend of its own
    <div
      role="group"
      aria-label={t('settings.tax')}
      className="flex flex-col gap-(--sp-2)"
      onFocus={() => setIn(true)}
      onBlur={({ currentTarget, relatedTarget }) =>
        setIn(currentTarget.contains(relatedTarget as Node | null))
      }
    >
      <div className="grid grid-cols-2 gap-(--sp-3)">
        <Input
          label={t('field.taxName')}
          placeholder={t('country.taxNameExample')}
          maxLength={OWN_TAX_NAME_MAX}
          value={taxName ?? ''}
          onChange={(typed) => onChange({ taxName: typed === '' ? null : typed })}
          error={isHalf && taxName === null ? t('country.taxNameMissing') : undefined}
        />
        <NumberField
          label={t('field.taxRate')}
          unit="%"
          value={taxRate === null ? undefined : shareOfBasisPoints(taxRate)}
          min={0}
          max={MOST_PERCENT}
          precision={2}
          outOfRange="refuse"
          steppers={false}
          commits="as-typed"
          onCommit={(percent) => onChange({ taxRate: basisPointsOfShare(percent) })}
          onClear={() => onChange({ taxRate: null })}
          error={isHalf && taxRate === null ? t('country.taxRateMissing') : undefined}
        />
      </div>
      <Text variant="field-helper" color="secondary">
        {t('country.taxLater')}
      </Text>
    </div>
  );
}
