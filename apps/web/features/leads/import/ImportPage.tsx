'use client';
import { useLeadImport } from '@raylinea/data/react';
import { FailedRead, PageColumns } from '@raylinea/ui';
import { useEffect, useRef, useState } from 'react';
import { Page } from '../../shell';
import { ImportStart } from './ImportStart';
import { ImportStep } from './ImportStep';
import { useT } from './words';

/** An old list of customers becomes leads: the file, what its columns mean, one press, and a day to undo it. */
export function ImportPage({ id }: { readonly id: string | null }) {
  const t = useT();
  // The page is called like the file, once it is known.
  const [name, setName] = useState<string | null>(null);
  return (
    <Page
      title={id === null || name === null ? t('leads.import') : t('import.named', { name })}
      page="leads"
      right="lead.import"
      above={[
        { label: t('leads.title'), href: '/leads' },
        ...(id === null ? [] : [{ label: t('leads.import'), href: '/leads/import' }]),
      ]}
    >
      <PageColumns head={null}>
        {id === null ? <ImportStart /> : <OneImport id={id} onName={setName} />}
      </PageColumns>
    </Page>
  );
}

interface OneImportProps {
  readonly id: string;
  readonly onName: (name: string) => void;
}

function OneImport({ id, onName }: OneImportProps) {
  const t = useT();
  const frame = useRef<HTMLDivElement>(null);
  const read = useLeadImport(id);
  const name = read.kind === 'ready' ? read.value.fileName : null;
  useEffect(() => {
    if (name !== null) onName(name);
  }, [name, onName]);
  return (
    <div ref={frame} tabIndex={-1}>
      {read.kind === 'failed' ? (
        <FailedRead
          title={t('import.failed')}
          failure={read.failure}
          onRetry={read.retry}
          focusAfter={frame}
        />
      ) : null}
      {read.kind === 'ready' ? <ImportStep of={read.value} /> : null}
    </div>
  );
}
