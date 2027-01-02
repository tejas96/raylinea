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

const LeadsPart = dynamic<Props>(() =>
  nextTurn(import('./leads/LeadsPart').then((file) => file.LeadsPart)),
);
const RulesPart = dynamic<Props>(() =>
  nextTurn(import('./rules/RulesPart').then((file) => file.RulesPart)),
);
const AreasPart = dynamic<Props>(() =>
  nextTurn(import('./areas/AreasPart').then((file) => file.AreasPart)),
);
const PrivacyPart = dynamic<Props>(() =>
  nextTurn(import('./privacy/PrivacyPart').then((file) => file.PrivacyPart)),
);

interface PartBody {
  readonly Body: ComponentType<SettingsPartProps>;
  /** It draws something beside its form (`Beside`). */
  readonly hasBeside?: true;
}

export type SettingsPart = SettingsPlace & PartBody;

/** What each page of the settings draws. Its name, its group and its right are in `settingsPlaces`. */
const BODIES: Readonly<Record<(typeof settingsPlaces)[number]['key'], PartBody>> = {
  company: { Body: CompanyPart, hasBeside: true },
  look: { Body: LookPart, hasBeside: true },
  numbers: { Body: NumbersPart },
  paid: { Body: PaidPart },
  leads: { Body: LeadsPart },
  rules: { Body: RulesPart },
  areas: { Body: AreasPart },
  team: { Body: TeamPart },
  roles: { Body: RolesPart },
  log: { Body: LogPart },
  privacy: { Body: PrivacyPart },
  data: { Body: DataPart },
};

export const settingsParts: readonly SettingsPart[] = settingsPlaces.map((place) => ({
  ...place,
  ...BODIES[place.key],
}));
