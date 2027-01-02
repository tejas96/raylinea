import { FilePage } from '../../../../features/files';

export default async function OneFilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <FilePage id={id} />;
}
