'use client';
import type { FilePlace, LeadFiles, PickedFile, ProjectScreen } from '@raylinea/data/react';
import { FILE_SUBJECT_RULES } from '@raylinea/domain';
import { pickFile } from '@raylinea/studio/host';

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
