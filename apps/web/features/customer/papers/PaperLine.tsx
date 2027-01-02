'use client';
import type { Paper, PaperFile } from '@raylinea/contracts';
import { useFileLinks, usePaperActs } from '@raylinea/data/react';
import { FILES_AT_ONCE_MAX } from '@raylinea/domain';
import {
  AnimatePresence,
  Button,
  ConfirmDialog,
  FileList,
  FileRow,
  ShellGlyph,
  type ShellGlyphName,
  Text,
  Unfold,
} from '@raylinea/ui';
import { useState } from 'react';
import { Failure, FileSend, useDealNames, useMoment, useSayFailure } from '../../shared';
import { useCustomerPage } from '../page-state';
import { useT } from '../words';

const GLYPHS: Readonly<Record<string, ShellGlyphName>> = {
  missing: 'ring',
  asked: 'clock',
  received: 'document',
  checked: 'circle-check',
};

/** One paper: whether it is here, its files, and the press that says somebody looked at it. */
export function PaperLine({ paper }: { readonly paper: Paper }) {
  const t = useT();
  const names = useDealNames();
  const said = useSaid(paper);
  const sayFailure = useSayFailure();
  const { customer } = useCustomerPage();
  const { addFiles, check } = usePaperActs();
  const [isAdding, setAdding] = useState(false);
  const links = useFileLinks(paper.files.map(({ id }) => id));
  const { id, type, name, state, files } = paper;
  const title = t('customer.fact', { said: name ?? names.paper(type) });
  const mark = async (isChecked: boolean) => {
    if (id !== null) sayFailure(await check.run({ id, isChecked }));
  };
  return (
    <li className="flex flex-col gap-(--sp-3) border-0 border-b border-solid border-border py-(--sp-4) last:border-b-0">
      <div className="flex flex-wrap items-center gap-x-(--sp-4) gap-y-(--sp-2)">
        <ShellGlyph
          name={GLYPHS[state] ?? 'document'}
          tone={state === 'checked' ? 'primary' : 'secondary'}
        />
        <div className="flex flex-1 flex-col wrap-anywhere">
          <Text as="h3" variant="label">
            {title}
          </Text>
          <Text color="secondary">{said}</Text>
        </div>
        {customer.mayChange ? (
          <div className="flex flex-wrap gap-(--sp-2)">
            {state === 'received' ? (
              <Button size="sm" variant="secondary" onClick={() => void mark(true)}>
                {t('customer.paperRight')}
              </Button>
            ) : null}
            {state === 'checked' ? (
              <Button size="sm" variant="ghost" onClick={() => void mark(false)}>
                {t('customer.paperNotRight')}
              </Button>
            ) : null}
            <Button size="sm" variant="ghost" onClick={() => setAdding(!isAdding)}>
              {isAdding ? t('save.close') : t('customer.addFile')}
            </Button>
          </div>
        ) : null}
      </div>
      <AnimatePresence initial={false}>
        {isAdding ? (
          <Unfold>
            <FileSend
              kind="attachment"
              startsOpen
              label={title}
              kinds={t('customer.fileKinds')}
              most={FILES_AT_ONCE_MAX}
              onAllSent={async (sent, isWhole) => {
                const fileIds = sent.map((file) => file.id);
                const answer = await addFiles.run({ id: customer.id, type, name, fileIds });
                if (answer.kind === 'done' && isWhole) setAdding(false);
              }}
            />
            <Failure of={addFiles.failure} />
          </Unfold>
        ) : null}
      </AnimatePresence>
      {files.length === 0 ? null : (
        <FileList label={title}>
          {files.map((file) => (
            <OneFile
              key={file.id}
              paperId={id}
              file={file}
              picture={links.kind === 'ready' ? links.value.get(file.id) : undefined}
            />
          ))}
        </FileList>
      )}
    </li>
  );
}

function useSaid({ state, askedAt, askedByName, checkedAt, checkedByName }: Paper) {
  const t = useT();
  const { momentOf } = useMoment();
  if (state === 'checked' && checkedAt !== null) {
    return t('customer.paperChecked', {
      day: momentOf(checkedAt, 'inText'),
      who: checkedByName ?? '',
    });
  }
  if (state === 'asked' && askedAt !== null) {
    return t('customer.paperAsked', { day: momentOf(askedAt, 'inText'), who: askedByName ?? '' });
  }
  return state === 'received' ? t('customer.paperHere') : t('customer.paperMissing');
}

interface OneFileProps {
  readonly paperId: string | null;
  readonly file: PaperFile;
  /** Where its bytes are. Nothing until the link is there. */
  readonly picture: string | undefined;
}

function OneFile({ paperId, file, picture }: OneFileProps) {
  const t = useT();
  const { momentOf } = useMoment();
  const sayFailure = useSayFailure();
  const { customer } = useCustomerPage();
  const { removeFile } = usePaperActs();
  const [isAsking, setAsking] = useState(false);
  const { id, name, contentType, addedByName, addedAt, mayRemove } = file;
  const day = momentOf(addedAt, 'inText');
  return (
    <>
      <FileRow
        name={name}
        href={`/files/${id}`}
        picture={contentType.startsWith('image/') ? picture : undefined}
        about={
          addedByName === null
            ? t('customer.fileFromThem', { name: customer.name, day })
            : t('customer.fileBy', { who: addedByName, day })
        }
        remove={
          mayRemove && paperId !== null
            ? {
                label: t('customer.fileRemove', { name }),
                onPress: () => setAsking(true),
                isOut: removeFile.pending,
              }
            : undefined
        }
      />
      <ConfirmDialog
        open={isAsking}
        title={t('customer.fileRemoveAsk', { name })}
        body={t('customer.fileRemoveWhat')}
        confirm={t('customer.fileRemoveAct')}
        cancel={t('customer.keep')}
        onCancel={() => setAsking(false)}
        onConfirm={async () => {
          if (paperId === null) return;
          if (sayFailure(await removeFile.run({ id: paperId, fileId: id }))) setAsking(false);
        }}
      />
    </>
  );
}
