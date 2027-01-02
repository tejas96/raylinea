import type { StoredFile } from '@raylinea/contracts';
import { type FileKind, fileRefusal } from '@raylinea/domain';
import { answerOf } from '../client/answer';
import type { ApiClient } from '../client/client';
import { FileRefusedError } from '../errors/errors';
import { getBytes } from '../transport/get-bytes';
import { type PutOptions, putBytes } from '../transport/put-bytes';

export async function checksumOf(bytes: ArrayBuffer): Promise<string> {
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return btoa(String.fromCharCode(...hash));
}

/** Files go straight to the store by a link that the api signs; the api then reads back what came. */
export function createFileRepository({ file }: ApiClient) {
  return {
    /** Refused here already when its type or its size cannot be, before a byte leaves. */
    async upload(
      { kind, blob, name }: { kind: FileKind; blob: Blob; name: string },
      options?: PutOptions,
    ): Promise<StoredFile> {
      const refusal = fileRefusal(kind, { type: blob.type, bytes: blob.size });
      if (refusal !== null) throw new FileRefusedError(refusal);
      const bytes = await blob.arrayBuffer();
      const { id, upload } = await answerOf(
        file.declare({
          body: {
            kind,
            name,
            contentType: blob.type,
            byteSize: blob.size,
            checksumSha256: await checksumOf(bytes),
          },
        }),
        201,
      );
      await putBytes(upload, bytes, options);
      return answerOf(file.confirm({ params: { id } }), 200);
    },
    link: (id: string, signal?: AbortSignal) =>
      answerOf(file.link({ params: { id }, fetchOptions: { signal } }), 200),
    bytes: async (id: string, signal?: AbortSignal) => {
      const { url } = await answerOf(file.link({ params: { id }, fetchOptions: { signal } }), 200);
      return getBytes(url, signal);
    },
    links: async (ids: string[], signal?: AbortSignal) =>
      (await answerOf(file.links({ body: { ids }, fetchOptions: { signal } }), 200)).items,
  };
}
export type FileRepository = ReturnType<typeof createFileRepository>;
