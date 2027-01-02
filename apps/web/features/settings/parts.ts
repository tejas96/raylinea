import dynamic from 'next/dynamic';
import type { ComponentType } from 'react';
import { nextTurn, type SettingsPlace, settingsPlaces } from '../shared';
import type { SettingsPartProps } from './part-props';

// Each comes with its own page, and no page carries another one. `dynamic` is written out each time: Next
// reads the file's name from it, and the server then asks for the file with the page.
type Props = SettingsPartProps;
const CompanyPart = dynamic<Props>(() =>
  nextTurn(import('./company/CompanyPart').then((file) => file.CompanyPart)),
);
const LookPart = dynamic<Props>(() =>
  nextTurn(import('./look/LookPart').then((file) => file.LookPart)),
);
const NumbersPart = dynamic<Props>(() =>
  nextTurn(import('./numbers/NumbersPart').then((file) => file.NumbersPart)),
);
const PaidPart = dynamic<Props>(() =>
  nextTurn(import('./paid/PaidPart').then((file) => file.PaidPart)),
);
const TeamPart = dynamic<Props>(() =>
  nextTurn(import('./team/TeamPart').then((file) => file.TeamPart)),
);
const RolesPart = dynamic<Props>(() =>
  nextTurn(import('./roles/RolesPart').then((file) => file.RolesPart)),
);
const LogPart = dynamic<Props>(() =>
  nextTurn(import('./log/LogPart').then((file) => file.LogPart)),
);
const DataPart = dynamic<Props>(() =>
  nextTurn(import('./data/DataPart').then((file) => file.DataPart)),
);

interface PartBody {
  readonly Body: ComponentType<SettingsPartProps>;
  /** What the part shows beside its form (`Beside`), or a list over the whole width. */
  readonly shape?: 'beside' | 'wide';
}

export type SettingsPart = SettingsPlace & PartBody;

/** What each page of the settings draws. Its name, its group and its right are in `settingsPlaces`. */
const BODIES: Readonly<Record<(typeof settingsPlaces)[number]['key'], PartBody>> = {
  company: { Body: CompanyPart, shape: 'beside' },
  look: { Body: LookPart, shape: 'beside' },
  numbers: { Body: NumbersPart },
  paid: { Body: PaidPart },
  team: { Body: TeamPart, shape: 'wide' },
  roles: { Body: RolesPart, shape: 'wide' },
  log: { Body: LogPart, shape: 'wide' },
  data: { Body: DataPart },
};

export const settingsParts: readonly SettingsPart[] = settingsPlaces.map((place) => ({
  ...place,
  ...BODIES[place.key],
}));
