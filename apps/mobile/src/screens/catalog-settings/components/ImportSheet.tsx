import { useCatalogImportPanel } from '@raylinea/data/react';
import { catalogImportNotes, catalogImportWords } from '@raylinea/i18n';
import { useI18n } from '@raylinea/i18n/react';
import { CatalogImport, IMPORT_FILE_ACCEPT, IMPORT_FILE_MAX_MB } from '@raylinea/ui';
import { useMemo } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { pickSpreadsheet } from '../../../files/pick-document';

/**
 * The import wizard opened from Catalog settings on the phone: what it draws is
 * `useCatalogImportPanel`'s, the web's too; the catalog's words name it, `CatalogImport` draws it
 * as a sheet. The file comes from the system's document picker (`src/files/pick-document.ts`).
 * Mounted only while open, so each opening starts on the file step with nothing held from the last.
 */
export function ImportSheet({ onClose }: { onClose: () => void }) {
  const { t } = useI18n();
  const { top } = useSafeAreaInsets();
  const words = useMemo(() => catalogImportWords(t), [t]);
  const notes = useMemo(() => catalogImportNotes(t), [t]);
  const panel = useCatalogImportPanel();
  const { wizard, fixes } = panel;
  const requestFile = () =>
    void pickSpreadsheet()
      .then((file) => {
        if (file !== null) wizard.choose(file);
      })
      // A file the phone could not read is said as an upload that failed; the person picks again.
      .catch(() => wizard.couldNotRead(''));

  return (
    <CatalogImport
      open
      onClose={onClose}
      words={words}
      frame={wizard.frame}
      job={wizard.job}
      opening={wizard.jobRead?.kind === 'loading'}
      safeTop={top}
      upload={{
        state: wizard.upload.state,
        accept: IMPORT_FILE_ACCEPT,
        maxSizeMB: IMPORT_FILE_MAX_MB,
        message: notes.upload(wizard.upload, IMPORT_FILE_MAX_MB),
        // A file the phone could not read is picked again; one that failed to upload is resent.
        onRetry: wizard.canRetry ? wizard.retry : requestFile,
      }}
      onFiles={() => undefined}
      onRequestFiles={requestFile}
      onReplace={() => {
        wizard.replace();
        requestFile();
      }}
      mapping={wizard.draft}
      onSheet={wizard.chooseSheet}
      onHeaderRow={wizard.chooseHeaderRow}
      kept={panel.kept}
      onOpenKept={wizard.reopen}
      onPlace={wizard.placeColumn}
      lists={panel.lists}
      scope={panel.scope}
      onScope={panel.toggleScope}
      query={panel.query}
      onQuery={panel.search}
      fixed={fixes.fixed}
      busy={fixes.busy}
      onFix={(card, target, body, undo) => void fixes.fix(card, target, body, undo)}
      onUndo={(row) => void fixes.undo(row)}
      gate={wizard.gate}
      onBack={wizard.back}
      onContinue={() => void wizard.proceed()}
      onRun={() => void wizard.run()}
      onStopWatching={onClose}
      onFixOpenRows={wizard.fixOpenRows}
      notice={notes.notice(panel.failure)}
    />
  );
}
