import { notFound } from 'next/navigation';
import { HelpPage } from '../../../../features/help';

/** The questions, and with a name the one that stands open. */
export default async function Help({ params }: { params: Promise<{ question?: string[] }> }) {
  const { question = [] } = await params;
  const [name = null, ...more] = question;
  if (more.length > 0) notFound();
  return <HelpPage opened={name} />;
}
