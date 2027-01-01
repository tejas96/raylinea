import type {
  ObjectStore,
  SignedUpload,
  StoredObject,
  UploadLinkRequest,
} from '@raylinea/contracts';

const LINK_PREFIX = 'no-store://files/';

/**
 * What a development machine with no store configured binds, so the api still boots there. It holds
 * nothing: an upload link leads nowhere, every file reads as not uploaded, and a file stored while
 * a store was configured cannot be downloaded. It never runs in production: `objectStoreFor`
 * refuses the boot there.
 */
export class AbsentObjectStore implements ObjectStore {
  readonly provider = 'local' as const;

  async signUpload(request: UploadLinkRequest): Promise<SignedUpload> {
    return { url: `${LINK_PREFIX}${request.key}`, headers: {} };
  }

  async signDownload(): Promise<string> {
    throw new Error('No object store configured: a stored file cannot be downloaded.');
  }

  async head(): Promise<StoredObject | null> {
    return null;
  }

  async readFirstBytes(): Promise<Uint8Array> {
    return new Uint8Array();
  }

  async put(): Promise<void> {
    throw new Error('No object store configured: nothing can be stored.');
  }

  async removeAll(): Promise<void> {
    // There is nothing to remove.
  }
}
