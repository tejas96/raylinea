import type { ContactChannel } from '@raylinea/domain';
import { fileRefusal } from '@raylinea/domain';
import { answerOf } from '../client/answer';
import type { ApiClient } from '../client/client';
import { FileRefusedError } from '../errors/errors';
import { checksumOf } from '../file/repository';
import { putBytes } from '../transport/put-bytes';

export interface LinkedFile {
  readonly secret: string;
  readonly type: string;
  readonly blob: Blob;
  readonly name: string;
}

/** The papers of a customer, and the page on which they send them without an account. */
export function createPaperRepository({ paper }: ApiClient) {
  return {
    list: async (id: string, signal?: AbortSignal) =>
      (await answerOf(paper.list({ params: { id }, fetchOptions: { signal } }), 200)).items,
    /** Answers with the link for the customer. Nothing is sent: the person sends it by their own app. */
    ask: ({ id, ...body }: { id: string; types: string[]; channel: ContactChannel }) =>
      answerOf(paper.ask({ params: { id }, body }), 200),
    addFiles: ({
      id,
      ...body
    }: {
      id: string;
      type: string;
      name?: string | null;
      fileIds: string[];
    }) => answerOf(paper.addFiles({ params: { id }, body }), 200),
    check: ({ id, isChecked }: { id: string; isChecked: boolean }) =>
      answerOf(paper.check({ params: { id }, body: { isChecked } }), 200),
    removeFile: (params: { id: string; fileId: string }) =>
      answerOf(paper.removeFile({ params }), 200),
    openLink: (secret: string, signal?: AbortSignal) =>
      answerOf(paper.openLink({ body: { secret }, fetchOptions: { signal } }), 200),
    async sendByLink(
      { secret, type, blob, name }: LinkedFile,
      { onShare }: { readonly onShare?: (share: number) => void } = {},
    ) {
      const refusal = fileRefusal('attachment', { type: blob.type, bytes: blob.size });
      if (refusal !== null) throw new FileRefusedError(refusal);
      const bytes = await blob.arrayBuffer();
      const { id, upload } = await answerOf(
        paper.sendByLink({
          body: {
            secret,
            type,
            name,
            contentType: blob.type,
            byteSize: blob.size,
            checksumSha256: await checksumOf(bytes),
          },
        }),
        201,
      );
      await putBytes(upload, bytes, { onShare });
      await answerOf(paper.confirmByLink({ body: { secret, type, fileId: id } }), 204);
    },
  };
}
export type PaperRepository = ReturnType<typeof createPaperRepository>;
