import { Reset } from '../../../../features/door';

export default async function ResetPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <Reset token={decodeURIComponent(token)} />;
}
