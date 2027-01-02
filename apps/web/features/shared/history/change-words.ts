'use client';
import type { TimelineEvent } from '@raylinea/contracts';
import {
  ALL_PAGES,
  ALL_RIGHTS,
  MEASUREMENT_SYSTEMS,
  NUMBER_RESTARTS,
  type PlainValue,
  ROLE_PRESETS,
} from '@raylinea/domain';
import type { Translate } from '@raylinea/i18n';
import { useT } from '@raylinea/i18n/react';
import { type MarketFormat, useFormat } from '@raylinea/ui';
import { useCallback } from 'react';

type Say = (told: {
  readonly t: Translate;
  readonly format: MarketFormat;
  readonly value: string;
}) => string;

const MONTH_NAME_FROM = 1;

/** Fields whose stored value is a name of ours, or another form than people write. */
const SAID: Readonly<Record<string, Say>> = {
  dueOn: ({ format, value }) => format.date(value),
  dueTime: ({ format, value }) => format.time(value.slice(0, 'HH:mm'.length)),
  phoneE164: ({ format, value }) => format.phone(value),
  logoFileId: ({ t }) => t('change.picture'),
  photoFileId: ({ t }) => t('change.picture'),
  moneyYearStartMonth: ({ format, value }) =>
    format.monthNames()[Number(value) - MONTH_NAME_FROM] ?? value,
  measurementSystem: ({ t, value }) => {
    const known = MEASUREMENT_SYSTEMS.find((each) => each === value);
    return known === undefined ? value : t(`units.${known}`);
  },
  numberRestarts: ({ t, value }) => {
    const known = NUMBER_RESTARTS.find((each) => each === value);
    return known === undefined ? value : t(`numberRestart.${known}`);
  },
  role: ({ t, value }) => {
    const ready = ROLE_PRESETS.find((each) => each === value);
    return ready === undefined ? value : t(`role.${ready}`);
  },
  rights: ({ t, value }) => {
    const known = ALL_RIGHTS.find((each) => each === value);
    return known === undefined ? value : t(`right.${known}`);
  },
  hiddenPages: ({ t, value }) => {
    const known = ALL_PAGES.find((each) => each === value);
    return known === undefined ? value : t(`page.${known}`);
  },
};

const KNOWN_FIELDS = [
  'about',
  'address',
  'assignee',
  'brandName',
  'colour',
  'companyNumbers',
  'currencyCode',
  'deviceLimit',
  'dueOn',
  'dueTime',
  'email',
  'hiddenPages',
  'legalName',
  'logDays',
  'logoFileId',
  'marketCode',
  'measurementSystem',
  'moneyYearStartMonth',
  'name',
  'nextNumber',
  'note',
  'numberDigits',
  'numberPattern',
  'numberRestarts',
  'phoneE164',
  'photoFileId',
  'rights',
  'role',
  'subject',
  'taxRegistrations',
  'timeZone',
  'title',
  'website',
] as const;

export interface SaidChange {
  readonly key: string;
  readonly field: string;
  readonly from: string;
  readonly to: string;
}

/** Only what the other side does not have: of thirty rights, the one that changed. */
function apart(value: PlainValue, other: PlainValue): PlainValue {
  if (!Array.isArray(value) || !Array.isArray(other)) return value;
  return value.filter((each) => !other.includes(each));
}

/** What changed in a record, old and new, as a person reads both. */
export function useChangeWords(): (changes: TimelineEvent['changes']) => readonly SaidChange[] {
  const t = useT();
  const format = useFormat();
  return useCallback(
    (changes: TimelineEvent['changes']) => {
      const partOf = (field: string, value: PlainValue): string => {
        if (typeof value === 'boolean') return value ? t('change.yes') : t('change.no');
        const text = String(value ?? '');
        return SAID[field]?.({ t, format, value: text }) ?? text;
      };
      const saidOf = (field: string, value: PlainValue): string => {
        const parts = typeof value === 'object' && value !== null ? Object.values(value) : [value];
        const said = parts.filter((part) => part !== null && part !== '');
        if (said.length === 0) return t('change.nothing');
        return said.map((part) => partOf(field, part)).join(', ');
      };
      return changes.map(({ field, from, to }) => {
        const known = KNOWN_FIELDS.find((each) => each === field);
        return {
          key: field,
          field: known === undefined ? field : t(`field.${known}`),
          from: saidOf(field, apart(from, to)),
          to: saidOf(field, apart(to, from)),
        };
      });
    },
    [t, format],
  );
}
