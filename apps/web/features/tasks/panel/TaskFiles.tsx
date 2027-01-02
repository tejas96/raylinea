'use client';
import type { Task, TaskFile } from '@raylinea/contracts';
import { useFileLinks, useTaskFileActs, useTaskFiles } from '@raylinea/data/react';
import { FILES_AT_ONCE_MAX } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import {
  AnimatePresence,
  Button,
  ConfirmDialog,
  FileList,
  FileRow,
  Text,
  Unfold,
} from '@raylinea/ui';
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
  const hang = async (fileIds: string[], isWhole: boolean): Promise<void> => {
    const answer = await add.run({ id: task.id, fileIds });
    // A file that was refused keeps its place open, with the reason.
    if (answer.kind === 'done' && isWhole) setAdding(false);
  };
  return (
    <section className="flex flex-col gap-(--sp-2)">
      <div className="flex items-center justify-between gap-(--sp-2)">
        <Text as="h3" variant="heading">
          {t('task.files')}
        </Text>
        <Button size="sm" variant="secondary" onClick={() => setAdding(!isAdding)}>
          {isAdding ? t('save.close') : t('task.filesAdd')}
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
              onAllSent={(sent, isWhole) =>
                hang(
                  sent.map(({ id }) => id),
                  isWhole,
                )
              }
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
              picture={links.kind === 'ready' ? links.value.get(file.id) : undefined}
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
  /** Where its bytes are. Nothing until the link is there. */
  readonly picture: string | undefined;
}

function OneFile({ taskId, file, picture }: OneFileProps) {
  const t = useT();
  const { momentOf } = useMoment();
  const sayFailure = useSayFailure();
  const { remove } = useTaskFileActs();
  const [isAsking, setAsking] = useState(false);
  const { id, name, contentType, addedByName, addedAt, mayRemove } = file;
  const day = momentOf(addedAt, 'inText');
  return (
    <>
      <FileRow
        name={name}
        href={`/files/${id}`}
        picture={contentType.startsWith('image/') ? picture : undefined}
        about={addedByName === null ? day : t('task.fileBy', { who: addedByName, day })}
        remove={
          mayRemove
            ? {
                label: t('task.fileRemove', { name }),
                onPress: () => setAsking(true),
                isOut: remove.pending,
              }
            : undefined
        }
      />
      <ConfirmDialog
        open={isAsking}
        title={t('task.fileRemoveAsk', { name })}
        body={t('task.fileRemoveWhat')}
        confirm={t('task.fileRemoveAct')}
        cancel={t('save.cancel')}
        onCancel={() => setAsking(false)}
        onConfirm={() => {
          setAsking(false);
          void remove.run({ id: taskId, fileId: id }).then(sayFailure);
        }}
      />
    </>
  );
}
