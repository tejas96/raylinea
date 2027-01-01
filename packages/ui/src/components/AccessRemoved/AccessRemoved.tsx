import { ShellGlyph } from '../AppShell/ShellGlyph';
import { Button } from '../Button/Button';
import { EmptyState } from '../EmptyState/EmptyState';
import type { AccessRemovedProps } from './AccessRemoved.types';

/** What happened and the one way on, centred in the page. */
export function AccessRemoved({
  title,
  description,
  actionLabel,
  onAction,
  pending,
}: AccessRemovedProps) {
  return (
    <main className="hg-access-removed">
      <EmptyState
        icon={<ShellGlyph name="lock" size="xl" tone="primary" />}
        title={title}
        description={description}
        action={
          <Button size="lg" loading={pending} onClick={onAction}>
            {actionLabel}
          </Button>
        }
      />
    </main>
  );
}
