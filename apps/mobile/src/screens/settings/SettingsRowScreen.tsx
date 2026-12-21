import { useSettingsScreen } from '@raylinea/data/react';
import type { SettingsRow } from '@raylinea/domain';
import type { StaticScreenProps } from '@react-navigation/native';
import type { ComponentType } from 'react';
import { BillingScreen } from '../billing';
import { BrandingSettingsScreen } from '../branding';
import { CatalogSettingsScreen } from '../catalog-settings';
import { CollectionsSettingsScreen } from '../collections-settings';
import { CompanyProfileSettingsScreen } from '../company-profile';
import { PaymentTermsScreen } from '../payment-terms';
import { ProfileScreen } from '../profile';
import { ProposalTemplateScreen } from '../proposal-template';
import { RolesReferenceScreen } from '../roles-reference';
import { ShellNotFoundState } from '../shell/components/ShellNotFoundState';
import { ShellPage } from '../shell/components/ShellPage';
import { TeamScreen } from '../team';
import { UsageScreen } from '../usage';
import { ComingLaterPage } from './components/ComingLaterPage';
import { useSettingsDrillDown } from './hooks/use-settings-drill-down';

/** `from` names the page that opened this one, when its way back returns there (`?from=` in a link). */
type Props = StaticScreenProps<{ segment: string; from?: string }>;

/** The settings screens that have landed; every other row still opens the placeholder below. */
const BUILT_ROW: Partial<Record<SettingsRow, ComponentType<{ from: string | null }>>> = {
  profile: ProfileScreen,
  company_profile: CompanyProfileSettingsScreen,
  team: TeamScreen,
  roles: RolesReferenceScreen,
  catalog: CatalogSettingsScreen,
  branding: BrandingSettingsScreen,
  proposal_templates: ProposalTemplateScreen,
  payment_terms: PaymentTermsScreen,
  collections: CollectionsSettingsScreen,
  billing: BillingScreen,
  usage: UsageScreen,
};

/**
 * A settings row's screen — inside the same shell with `More` still in view, so no row is dead,
 * as the shell's doors are (`PlaceholderScreen`). A row whose screen has landed opens it, at the
 * same link (`raylinea://more/<segment>`, `M01-61`); any other shows the placeholder under the
 * settings page's own bar — its round way back, its title and the search — as every page opened
 * from the list draws it. A link reaches every row, so one this person's presets do not open says
 * the page does not exist (`F7-48`), as the web's does.
 */
export function SettingsRowScreen({ route }: Props) {
  const row = useSettingsScreen().openedRow(route.params.segment);
  if (row === null) {
    return (
      <ShellPage inView="more">
        <ShellNotFoundState />
      </ShellPage>
    );
  }
  const Built = BUILT_ROW[row];
  return Built === undefined ? (
    <ComingLater row={row} />
  ) : (
    <Built from={route.params.from ?? null} />
  );
}

/** A row whose screen has not landed: the bar names the page, so the body says only that it is coming. */
function ComingLater({ row }: { row: SettingsRow }) {
  return <ComingLaterPage row={row} drillDown={useSettingsDrillDown(row)} />;
}
