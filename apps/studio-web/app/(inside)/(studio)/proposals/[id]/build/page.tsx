import { proposalDocumentPath } from '@raylinea/studio/host';
import { ProposalBuilderScreen } from '@raylinea/studio/proposal-builder';
import { EditorOnly } from '../../../../../../features/frame';

/**
 * Route entry for /proposals/<id>/build — routing only. The step in view rides `?step=`, read by the screen.
 */
export default async function ProposalBuildPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // A second proposal keeps this page mounted with new params: keyed by the id, it starts afresh.
  return (
    <EditorOnly readAt={proposalDocumentPath(id)}>
      <ProposalBuilderScreen key={id} proposalId={id} />
    </EditorOnly>
  );
}
