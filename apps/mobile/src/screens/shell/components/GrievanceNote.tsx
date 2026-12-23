import { SHELL } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import { Sheet, UnavailableNote } from '@raylinea/ui';

/**
 * The grievance contact's place. The market pack has not authored the contact yet,
 * so the note says it is not published and names no person or address.
 */
export function GrievanceNote({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useTranslate();
  return (
    <Sheet
      open={open}
      onClose={onClose}
      closeLabel={t(SHELL.close)}
      title={t(SHELL.grievanceOfficer)}
      size="auto"
    >
      <UnavailableNote title={t(SHELL.notPublishedYet)} message={t(SHELL.grievanceNotPublished)} />
    </Sheet>
  );
}
