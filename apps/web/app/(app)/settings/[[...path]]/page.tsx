import { SettingsPage } from '../../../../features/settings';

export default async function CompanySettingsPage({
  params,
}: {
  params: Promise<{ path?: string[] }>;
}) {
  const { path = [] } = await params;
  return <SettingsPage path={path} />;
}
