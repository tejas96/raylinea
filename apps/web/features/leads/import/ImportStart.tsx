'use client';
import type { LeadImport } from '@raylinea/contracts';
import { useLeadImportActs, useLeadImports } from '@raylinea/data/react';
import { PageHead, Text, TextAct } from '@raylinea/ui';
import { saveFile } from '../../../lib/save-file';
import { AppLink, FileSend, useGo, useMoment, useSayFailure } from '../../shared';
import { useT } from './words';

const CSV = 'text/csv;charset=utf-8';

/** The sheet that somebody has already, and those that came in before. */
export function ImportStart() {
  const t = useT();
  const go = useGo();
  const sayFailure = useSayFailure();
  const { create, template } = useLeadImportActs();
  const start = async (fileId: string) => {
    const answer = await create.run(fileId);
    if (sayFailure(answer) && answer.kind === 'done') go(`/leads/import/${answer.output.id}`, true);
  };
  const takeTemplate = async () => {
    const answer = await template.run(undefined);
    if (sayFailure(answer) && answer.kind === 'done')
      saveFile(t('import.templateName'), answer.output, CSV);
  };
  return (
    <>
      <PageHead title={t('import.start')} lead={t('import.startWhat')} />
      <FileSend
        kind="leadList"
        label={t('import.file')}
        kinds={t('import.kinds')}
        most={1}
        onSent={({ id }) => void start(id)}
      />
      <p className="pt-(--sp-3) text-sm">
        <TextAct onPress={() => void takeTemplate()}>{t('import.template')}</TextAct>
      </p>
      <Earlier />
    </>
  );
}

function Earlier() {
  const t = useT();
  const { momentOf } = useMoment();
  const read = useLeadImports();
  if (read.kind !== 'ready') return null;
  return (
    <section className="flex flex-col gap-(--sp-3) pt-(--sp-12)">
      <Text variant="heading" as="h2">
        {t('import.earlier')}
      </Text>
      <ul className="flex flex-col gap-(--sp-3)">
        {read.value.items.map((each) => (
          <li key={each.id} className="flex flex-col">
            <AppLink href={`/leads/import/${each.id}`}>{each.fileName}</AppLink>
            <Text variant="caption" color="secondary">
              {t('import.by', {
                when: momentOf(each.madeAt),
                name: each.madeByName ?? '',
                state: t(`import.was.${shortOf(each)}`, { count: each.counts.done }),
              })}
            </Text>
          </li>
        ))}
      </ul>
    </section>
  );
}

const shortOf = ({ state }: LeadImport) => {
  if (state === 'saved') return 'saved';
  if (state === 'undone') return 'undone';
  return state === 'failed' ? 'failed' : 'open';
};
