'use client';
import type { OpenedPaperLink } from '@raylinea/contracts';
import { useSendPaper } from '@raylinea/data/react';
import { FILE_KINDS, PAPERS_BY_LINK_MAX } from '@raylinea/domain';
import { Dropzone, FileList, FileRow } from '@raylinea/ui';
import { useFileQueue } from '../../shared';
import { useT } from './words';

interface PaperPlaceProps {
  readonly secret: string;
  readonly paper: OpenedPaperLink['papers'][number];
  readonly name: string;
}

/** One paper that was asked for: where its pages go, and those that are with the company. */
export function PaperPlace({ secret, paper, name }: PaperPlaceProps) {
  const t = useT();
  const { run, pending, share } = useSendPaper();
  const { type, fileNames } = paper;
  const { files, add, remove } = useFileQueue({
    sendOne: (file) => run({ secret, type, blob: file, name: file.name }),
    isSending: pending,
    share,
    // What has come is in the list of the company, and leaves this one.
    onAllSent: async () => undefined,
  });
  const { types, maxBytes } = FILE_KINDS.attachment;
  const label = t('papers.fact', { said: name });
  const room = PAPERS_BY_LINK_MAX - fileNames.length;
  const here = fileNames.map((each, at) => ({ key: `${at} ${each}`, name: each }));
  return (
    <div className="flex flex-col gap-(--sp-1)">
      <Dropzone
        label={label}
        limits={{ accept: types, kinds: t('papers.kinds'), bytes: maxBytes, files: room }}
        files={files}
        onAdd={add}
        onRemove={remove}
        disabled={pending}
      />
      {here.length === 0 ? null : (
        <FileList label={label}>
          {here.map((each) => (
            <FileRow key={each.key} name={each.name} about={t('papers.here')} />
          ))}
        </FileList>
      )}
    </div>
  );
}
