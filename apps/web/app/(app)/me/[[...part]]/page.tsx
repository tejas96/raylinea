import { notFound } from 'next/navigation';
import { isMePart, MePage } from '../../../../features/me';

export default async function OwnPage({ params }: { params: Promise<{ part?: string[] }> }) {
  const { part = [] } = await params;
  const [name = null, ...more] = part;
  if (more.length > 0 || (name !== null && !isMePart(name))) notFound();
  return <MePage asked={name} />;
}
