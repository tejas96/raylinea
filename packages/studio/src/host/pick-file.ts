'use client';
import type { FilePickTarget, PickedFile } from '@raylinea/data/react';
import { PAPER_CONTENT_TYPES } from '@raylinea/domain';

/** A photo's longest side once shrunk: readable, and light on a slow network. */
const PHOTO_SIDE_PX = 2048;
const PHOTO_QUALITY = 0.8;

/** The paper that an engineer from outside signed: a PDF, or a photo of it. */
export function pickSignedPaper(target: FilePickTarget): void {
  pickFile(target, PAPER_CONTENT_TYPES);
}

/**
 * The signed paper's file chooser: the pick that did not go up goes again, else the browser's chooser
 * opens for the types the record takes and the chosen file goes up, a photo shrunk first.
 */
function pickFile(target: FilePickTarget, accept: readonly string[]): void {
  if (target.uploadFailed) {
    target.retryUpload();
    return;
  }
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = accept.join(',');
  input.addEventListener('change', () => {
    const file = input.files?.[0];
    if (file === undefined) return;
    // The browser's chooser can be told to show every file; a type the record does not take is
    // said, never dropped. Any photo the browser can draw is taken: it goes up shrunk as a JPEG.
    const photoTaken =
      file.type.startsWith('image/') && accept.some((type) => type.startsWith('image/'));
    if (!accept.includes(file.type) && !photoTaken) {
      target.refusePick(file.name, 'type-not-taken');
      return;
    }
    void pickedOf(file).then(
      (picked) => target.upload(picked),
      () => target.refusePick(file.name, 'type-not-taken'),
    );
  });
  input.click();
}

/** A chosen file as a record takes it: a photo shrunk to a JPEG first, a PDF as it is. */
async function pickedOf(file: File): Promise<PickedFile> {
  if (file.type === 'application/pdf') {
    return {
      bytes: new Uint8Array(await file.arrayBuffer()),
      name: file.name,
      contentType: 'application/pdf',
    };
  }
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, PHOTO_SIDE_PX / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext('2d');
  // Without a context the paper would go up blank.
  if (context === null) throw new Error('the photo could not be drawn');
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/jpeg', PHOTO_QUALITY),
  );
  if (blob === null) throw new Error('the photo could not be shrunk');
  return {
    bytes: new Uint8Array(await blob.arrayBuffer()),
    name: file.name,
    contentType: 'image/jpeg',
  };
}
