'use client';
import type {
  FilePickTarget,
  FilePlace,
  LeadFiles,
  PickedFile,
  ProjectScreen,
} from '@raylinea/data/react';
import { FILE_SUBJECT_RULES, PAPER_CONTENT_TYPES } from '@raylinea/domain';

/** A photo's longest side once shrunk: readable, and light on a slow network. */
const PHOTO_SIDE_PX = 2048;
const PHOTO_QUALITY = 0.8;

/** A lead's file — the bill, a roof photo, an ID. */
export function pickLeadFile(files: LeadFiles): void {
  pickFile(files, FILE_SUBJECT_RULES.lead.contentTypes);
}

/** A project's file for a place — what the project page and the installer's job share. */
export function pickProjectFile(screen: ProjectScreen, place: FilePlace): void {
  const failed = screen.uploadFailed;
  pickFile(
    {
      upload: (file) => screen.upload(file, place),
      uploadFailed:
        failed !== null && failed.slot === place.slot && failed.slotKey === place.slotKey,
      retryUpload: screen.retryUpload,
      refusePick: screen.refusePick,
    },
    FILE_SUBJECT_RULES.project.contentTypes,
  );
}

/** The paper that an engineer from outside signed: a PDF, or a photo of it. */
export function pickSignedPaper(target: FilePickTarget): void {
  pickFile(target, PAPER_CONTENT_TYPES);
}

/** A receipt photo: the browser's chooser for images, shrunk, with a local preview. */
export function pickReceiptPhoto(
  onPicked: (photo: { readonly file: PickedFile; readonly preview: string }) => void,
  onRefused: () => void,
): void {
  pickFile(
    {
      upload: (file) =>
        onPicked({
          file,
          preview: URL.createObjectURL(new Blob([file.bytes], { type: file.contentType })),
        }),
      uploadFailed: false,
      retryUpload: () => undefined,
      refusePick: onRefused,
    },
    FILE_SUBJECT_RULES.project.contentTypes.filter((type) => type.startsWith('image/')),
  );
}

/**
 * The web's one file chooser: the pick that did not go up goes again, else the browser's chooser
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
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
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
