import type { ComponentType } from 'react';
import { type SettingsPlace, settingsPlaces } from '../shared';
import { CompanyPart } from './company/CompanyPart';
import { DataPart } from './data/DataPart';
import { LogPart } from './log/LogPart';
import { LookPart } from './look/LookPart';
import { NumbersPart } from './numbers/NumbersPart';
import { PaidPart } from './paid/PaidPart';
import type { SettingsPartProps } from './part-props';
import { RolesPart } from './roles/RolesPart';
import { TeamPart } from './team/TeamPart';

interface PartBody {
  readonly Body: ComponentType<SettingsPartProps>;
  /** What the part shows beside its form (`Beside`), or a list over the whole width. */
  readonly shape?: 'beside' | 'wide';
  /** It saves what is typed on it. */
  readonly isForm?: boolean;
}

export type SettingsPart = SettingsPlace & PartBody;

/** What each page of the settings draws. Its name, its group and its right are in `settingsPlaces`. */
const BODIES: Readonly<Record<(typeof settingsPlaces)[number]['key'], PartBody>> = {
  company: { Body: CompanyPart, shape: 'beside', isForm: true },
  look: { Body: LookPart, shape: 'beside', isForm: true },
  numbers: { Body: NumbersPart, isForm: true },
  paid: { Body: PaidPart, isForm: true },
  team: { Body: TeamPart, shape: 'wide' },
  roles: { Body: RolesPart, shape: 'wide' },
  log: { Body: LogPart, shape: 'wide' },
  data: { Body: DataPart, isForm: true },
};

export const settingsParts: readonly SettingsPart[] = settingsPlaces.map((place) => ({
  ...place,
  ...BODIES[place.key],
}));
