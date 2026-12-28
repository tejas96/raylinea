'use client';
import type { NamedDownload } from '@raylinea/contracts';
import { FILE_SUBJECT_RULES, judgeFileDeclaration } from '@raylinea/domain';
import { useRef, useState } from 'react';
import { ApiError } from '../errors/errors';
import { REFUSED_AS_ANOTHER_TYPE } from '../file/repository';
import { useRepositories } from './context';
import type { FilePickTarget, PickedFile, PickRefusal } from './picked-file';

/** The paper that an engineer from outside signed, as the form of the sign holds it until the sign is given. */
export interface SignedPaper extends FilePickTarget {
  /** What the sign keeps; `null` until the paper is stored. */
  readonly fileId: string | null;
  /** The picked file's own name; `null` with none. */
  readonly picked: string | null;
  readonly uploading: boolean;
  readonly refused: PickRefusal | null;
  readonly drop: () => void;
}

/** A paper is stored against the design before the sign that names it exists. */
export function useSignedPaper(designId: string): SignedPaper {
  const { file: files } = useRepositories();
  const [fileId, setFileId] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [refused, setRefused] = useState<PickRefusal | null>(null);
  const [going, setGoing] = useState<'up' | 'failed' | null>(null);
  const last = useRef<PickedFile | null>(null);
  /** The pick whose answer still counts: one taken out, or picked over, says nothing any more. */
  const turn = useRef<object | null>(null);

  const start = (name: string | null, why: PickRefusal | null) => {
    turn.current = {};
    last.current = null;
    setFileId(null);
    setPicked(name);
    setRefused(why);
    setGoing(null);
  };
  const upload = (file: PickedFile) => {
    const verdict = judgeFileDeclaration(
      FILE_SUBJECT_RULES.design,
      file.contentType,
      file.bytes.byteLength,
    );
    if (verdict !== 'accepted') return start(file.name, verdict);
    start(file.name, null);
    const mine = turn.current;
    last.current = file;
    setGoing('up');
    const kept = { subjectKind: 'design', subjectRef: designId } as const;
    files.store({ ...kept, contentType: file.contentType, bytes: file.bytes }).then(
      ({ id }) => {
        if (turn.current !== mine) return;
        setFileId(id);
        setGoing(null);
      },
      (error: unknown) => {
        if (turn.current !== mine) return;
        // Its bytes are not what its name says: the same file sent again is refused again.
        if (error instanceof ApiError && REFUSED_AS_ANOTHER_TYPE.includes(error.code)) {
          start(file.name, 'type-not-taken');
        } else setGoing('failed');
      },
    );
  };

  return {
    ...{ fileId, picked, refused, upload },
    uploading: going === 'up',
    uploadFailed: going === 'failed',
    refusePick: start,
    retryUpload: () => {
      if (last.current !== null) upload(last.current);
    },
    drop: () => start(null, null),
  };
}

/** A signed paper's short-lived link, to open it, and whether the last press did not open it. */
export function useSignedPaperLink(): {
  readonly linkOf: (fileId: string) => Promise<NamedDownload>;
  readonly failed: boolean;
  readonly sayFailed: () => void;
} {
  const { file: files } = useRepositories();
  const [failed, setFailed] = useState(false);
  return {
    linkOf: (fileId) => {
      setFailed(false);
      return files.downloadUrl(fileId);
    },
    failed,
    sayFailed: () => setFailed(true),
  };
}
