import { Invite } from '../../../../features/door';

export default async function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <Invite token={decodeURIComponent(token)} />;
}
