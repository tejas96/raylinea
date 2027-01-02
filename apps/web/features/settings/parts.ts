import type { TranslatedText } from '@raylinea/contracts';
import type { Right } from '@raylinea/domain';
import type { Translate } from '@raylinea/i18n';
import type { ComponentType } from 'react';
import { CompanyPart } from './company/CompanyPart';
import { DataPart } from './data/DataPart';
import { LogPart } from './log/LogPart';
import { LookPart } from './look/LookPart';
import { NumbersPart } from './numbers/NumbersPart';
import { PaidPart } from './paid/PaidPart';
import type { SettingsPartProps } from './part-props';
import { RolesPart } from './roles/RolesPart';
import { TeamPart } from './team/TeamPart';

export interface SettingsPart {
  /** Its name in the address: `/settings/company`. */
  readonly key: string;
  readonly group: 'company' | 'people' | 'safety';
  readonly label: (t: Translate) => TranslatedText;
  /** Any one of them opens it; without one everybody does. */
  readonly rights?: readonly Right[];
  readonly Body: ComponentType<SettingsPartProps>;
  /** What the part shows beside its form (`Beside`), or a list over the whole width. */
  readonly shape?: 'beside' | 'wide';
}

/**
 * **Every page of the settings**, in the order of its short menu. A later part of the product adds its
 * line here, and it is in the menu, in the search and behind its right at once.
 */
export const settingsParts: readonly SettingsPart[] = [
  {
    key: 'company',
    group: 'company',
    label: (t) => t('settings.company'),
    rights: ['company.edit', 'company.numbers'],
    Body: CompanyPart,
    shape: 'beside',
  },
  {
    key: 'look',
    group: 'company',
    label: (t) => t('settings.look'),
    rights: ['company.edit'],
    Body: LookPart,
    shape: 'beside',
  },
  {
    key: 'numbers',
    group: 'company',
    label: (t) => t('settings.numbers'),
    rights: ['company.numbers'],
    Body: NumbersPart,
  },
  {
    key: 'paid',
    group: 'company',
    label: (t) => t('settings.paid'),
    rights: ['books.see'],
    Body: PaidPart,
  },
  {
    key: 'team',
    group: 'people',
    label: (t) => t('menu.team'),
    Body: TeamPart,
    shape: 'wide',
  },
  {
    key: 'roles',
    group: 'people',
    label: (t) => t('settings.roles'),
    rights: ['role.manage'],
    Body: RolesPart,
    shape: 'wide',
  },
  {
    key: 'log',
    group: 'safety',
    label: (t) => t('settings.log'),
    rights: ['log.see'],
    Body: LogPart,
    shape: 'wide',
  },
  {
    key: 'data',
    group: 'safety',
    label: (t) => t('settings.data'),
    rights: ['company.edit'],
    Body: DataPart,
  },
];
