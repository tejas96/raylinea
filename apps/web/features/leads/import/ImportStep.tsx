'use client';
import type { LeadImport } from '@raylinea/contracts';
import { useLeadImportActs } from '@raylinea/data/react';
import { TO_NOTES, TO_NOWHERE } from '@raylinea/domain';
import { Accordion, NextStep, PageHead, Progress, TextAct, useFormat } from '@raylinea/ui';
import { saveFile } from '../../../lib/save-file';
import { useGo, useSayFailure } from '../../shared';
import { ImportColumns } from './ImportColumns';
import { ImportMeanings } from './ImportMeanings';
import { ImportPeople } from './ImportPeople';
import { ImportRowList } from './ImportRowList';
import { useT } from './words';

interface StepProps {
  readonly of: LeadImport;
}

/** Where the list stands: one sentence, its one button, and under it all that can still be changed. */
export function ImportStep({ of }: StepProps) {
  const isOpen = of.state === 'checked' || of.state === 'checking' || of.state === 'matching';
  // The first check has no result yet: nothing to show but how far it is.
  const isFirst = of.targets.length === 0;
  return (
    <>
      <PageHead title={of.fileName} />
      <Now of={of} />
      {isOpen && !isFirst ? (
        <div className="flex max-w-form flex-col gap-(--sp-12) pt-(--sp-6)">
          <ImportPeople of={of} />
          <Guessed of={of} />
          {of.state === 'matching' ? null : <ImportRowList of={of} />}
        </div>
      ) : null}
      {of.state === 'saved' || of.state === 'undone' ? (
        <div className="max-w-form pt-(--sp-12)">
          <ImportRowList of={of} />
        </div>
      ) : null}
    </>
  );
}

/** What we read out of the sheet by ourselves: folded, with how much of it is sure. */
function Guessed({ of }: StepProps) {
  const t = useT();
  const { targets, meanings, state } = of;
  const found = targets.filter((each) => each !== TO_NOTES && each !== TO_NOWHERE).length;
  const words = Object.values(meanings).flatMap((each) => Object.values(each));
  const unknown = words.filter((each) => each === null).length;
  return (
    <Accordion
      level={2}
      startOpen={state === 'matching' ? ['columns'] : []}
      rows={[
        {
          key: 'columns',
          title: t('import.columns'),
          fact: t('import.columnsFound', { found, count: targets.length }),
          body: <ImportColumns of={of} />,
        },
        ...(words.length === 0
          ? []
          : [
              {
                key: 'words',
                title: t('import.meanings'),
                fact:
                  unknown === 0 ? t('import.wordsKnown') : t('import.wordsUnknown', { unknown }),
                body: <ImportMeanings of={of} />,
              },
            ]),
      ]}
    />
  );
}

const PROBLEMS = ['unreadable', 'empty', 'tooLong', 'stopped'] as const;

function Now({ of }: StepProps) {
  const t = useT();
  const go = useGo();
  const sayFailure = useSayFailure();
  const { save, undo } = useLeadImportActs();
  const { counts, state, problem } = of;
  const again = {
    label: t('import.otherFile'),
    onPress: () => go('/leads/import'),
  };
  const ready = counts.created + counts.updated;
  switch (state) {
    case 'matching':
      return (
        <NextStep sentence={t('import.needsName')} note={t('import.needsNameWhat')} other={again} />
      );
    case 'checked':
      return ready === 0 ? (
        <NextStep sentence={t('import.noneReady')} note={t('import.noneReadyWhat')} other={again} />
      ) : (
        <NextStep
          sentence={t('import.ready', { count: ready })}
          note={counts.failed + counts.skipped === 0 ? undefined : t('import.rest', counts)}
          act={{
            label: t('import.save', { count: ready }),
            onPress: () => void save.run(of.id).then(sayFailure),
            isOut: save.pending,
          }}
          other={again}
        />
      );
    case 'saved':
      return (
        <div className="flex flex-col gap-(--sp-3)">
          <NextStep
            sentence={t('import.saved', { count: counts.done })}
            note={of.mayUndo ? t('import.undoWhat') : undefined}
            act={{ label: t('import.show'), onPress: () => go('/leads?look=list&view=all') }}
            other={
              of.mayUndo
                ? {
                    label: t('import.undo'),
                    onPress: () => void undo.run(of.id).then(sayFailure),
                    isOut: undo.pending,
                  }
                : undefined
            }
          />
          <Report of={of} />
        </div>
      );
    case 'undone':
      return (
        <NextStep
          sentence={t('import.undone')}
          note={counts.done === 0 ? undefined : t('import.stayed', { count: counts.done })}
          act={again}
        />
      );
    case 'failed': {
      const why = PROBLEMS.find((each) => each === problem) ?? 'stopped';
      return (
        <NextStep
          sentence={t(`import.problem.${why}`)}
          note={t(`import.problemWhat.${why}`)}
          act={again}
        />
      );
    }
    default:
      return <Busy of={of} />;
  }
}

function Busy({ of: { state, counts } }: StepProps) {
  const t = useT();
  const format = useFormat();
  const isSaving = state === 'saving';
  return (
    <Progress
      label={isSaving ? t('import.saving') : t('import.reading')}
      value={isSaving ? counts.done : null}
      max={counts.created + counts.updated}
      write={(done) => format.number(done)}
    />
  );
}

/** Every row with what became of it: to put those right that stayed out. */
function Report({ of }: StepProps) {
  const t = useT();
  const sayFailure = useSayFailure();
  const { report } = useLeadImportActs();
  const take = async () => {
    const answer = await report.run(of.id);
    if (sayFailure(answer) && answer.kind === 'done')
      saveFile(
        t('import.reportName', { name: of.fileName }),
        answer.output,
        'text/csv;charset=utf-8',
      );
  };
  return (
    <span className="text-sm">
      <TextAct onPress={() => void take()}>{t('import.report')}</TextAct>
    </span>
  );
}
