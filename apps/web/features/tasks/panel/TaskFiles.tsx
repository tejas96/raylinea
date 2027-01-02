'use client';
import type { Task, TaskFile } from '@raylinea/contracts';
import { useFileLinks, useTaskFileActs, useTaskFiles } from '@raylinea/data/react';
import { FILES_AT_ONCE_MAX } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import { AnimatePresence, Button, FileList, FileRow, Text, Unfold } from '@raylinea/ui';
import { useState } from 'react';
import { Failure, FileSend, useMoment, useSayFailure } from '../../shared';

/** Photos from the site and papers of an office. Whoever sees the to-do sees them, and the giver hears of each. */
export function TaskFiles({ task }: { task: Task }) {
  const t = useT();
  const [isAdding, setAdding] = useState(false);
  const read = useTaskFiles(task.id);
  const files = read.kind === 'ready' ? read.value : [];
  const links = useFileLinks(files.map(({ id }) => id));
  const { add } = useTaskFileActs();
  const hang = async (fileIds: string[]): Promise<void> => {
    const answer = await add.run({ id: task.id, fileIds });
    if (answer.kind === 'done') setAdding(false);
  };
  return (
    <section className="flex flex-col gap-(--sp-2)">
      <div className="flex items-center justify-between gap-(--sp-2)">
        <Text as="h3" variant="heading">
          {t('task.files')}
        </Text>
        <Button size="sm" variant="secondary" onClick={() => setAdding(!isAdding)}>
          {isAdding ? t('save.cancel') : t('task.filesAdd')}
        </Button>
      </div>
      <AnimatePresence initial={false}>
        {isAdding ? (
          <Unfold>
            <FileSend
              kind="attachment"
              label={t('task.filesAdd')}
              kinds={t('task.fileKinds')}
              most={FILES_AT_ONCE_MAX}
              onAllSent={(sent) => void hang(sent.map(({ id }) => id))}
            />
            <Failure of={add.failure} />
          </Unfold>
        ) : null}
      </AnimatePresence>
      {files.length === 0 ? null : (
        <FileList label={t('task.files')}>
          {files.map((file) => (
            <OneFile
              key={file.id}
              taskId={task.id}
              file={file}
              href={links.kind === 'ready' ? links.value.get(file.id) : undefined}
            />
          ))}
        </FileList>
      )}
    </section>
  );
}

interface OneFileProps {
  readonly taskId: string;
  readonly file: TaskFile;
  /** Nothing until the link is there. */
  readonly href: string | undefined;
}

function OneFile({ taskId, file, href }: OneFileProps) {
  const t = useT();
  const { momentOf } = useMoment();
  const sayFailure = useSayFailure();
  const { remove } = useTaskFileActs();
  const { id, name, contentType, addedByName, addedAt, mayRemove } = file;
  const day = momentOf(addedAt, 'inText');
  return (
    <FileRow
      name={name}
      href={href}
      picture={contentType.startsWith('image/') ? href : undefined}
      about={addedByName === null ? day : t('task.fileBy', { who: addedByName, day })}
      remove={
        mayRemove
          ? {
              label: t('task.fileRemove', { name }),
              onPress: () => void remove.run({ id: taskId, fileId: id }).then(sayFailure),
              isOut: remove.pending,
            }
          : undefined
      }
    />
  );
}
