import {
  DRAWINGS_NOT_SIGNED,
  type DrawingsPaper,
  type DrawingsPaperAnswer,
  type DrawingsPaperWrite,
  type KeepViews,
  type PaperFile,
  type SignedSheets,
} from '@raylinea/contracts';
import { DESIGN_SIGN_KINDS, type DesignSignKind } from '@raylinea/domain';
import type { ApiClient } from '../client/client';
import { ApiError, bodyAt, bodyOrRefusalsAt } from '../errors/errors';
import { DesignMovedOnError } from './bom-paper-repository';

/** The set of this reader waits for a sign: `missing` says which, as the server knows it. */
export class DrawingsNotSignedError extends ApiError {
  constructor(
    message: string,
    readonly missing: readonly DesignSignKind[],
  ) {
    super(422, message, { code: DRAWINGS_NOT_SIGNED });
    this.name = 'DrawingsNotSignedError';
  }
}

/** A design's drawings on paper, and the paper's files; `null`: the file is still being made. */
export interface DrawingsPaperRepository {
  /**
   * The same sheets with the same frame, made again by the same person on the same day, are the same paper. A design
   * saved elsewhere since is `DesignMovedOnError`; a set that waits for a sign is `DrawingsNotSignedError`.
   */
  make(designId: string, body: DrawingsPaperWrite): Promise<DrawingsPaperAnswer>;
  /** The pictures of a version's 3D, for good: one that it has already stays. */
  keepViews(designId: string, versionId: string, body: KeepViews): Promise<void>;
  /** The sheets that a sign names, as they were signed: they never change. */
  signedSheets(designId: string, signId: string, signal?: AbortSignal): Promise<SignedSheets>;
  pdf(designId: string, paperId: string, signal?: AbortSignal): Promise<PaperFile | null>;
  /** All sheets as one CAD file. */
  dxf(designId: string, paperId: string, signal?: AbortSignal): Promise<PaperFile | null>;
  /** The picture of the sheet at this place in the set, from 1. */
  sheetPng(
    designId: string,
    paperId: string,
    sheet: number,
    signal?: AbortSignal,
  ): Promise<PaperFile | null>;
  /** The paper for the printer's page: signed-out, the grant its whole authority. */
  print(paperId: string, grant: string, signal?: AbortSignal): Promise<DrawingsPaper>;
}

export function createDrawingsPaperRepository(api: ApiClient): DrawingsPaperRepository {
  const routes = api.drawingsPaper;
  return {
    make: async (id, body) => {
      const ask = { params: { id }, body };
      const answer = await bodyOrRefusalsAt(() => routes.make(ask), 200, [202, 409, 422]);
      if (answer.answered) return { answer: 'made', paper: answer.body };
      const { refused } = answer;
      if (refused.status === 202)
        return { answer: 'views_wanted', versionId: refused.body.versionId };
      if (refused.status === 422) {
        const { message, facts } = refused.body.error;
        const missing = DESIGN_SIGN_KINDS.filter((kind) => facts.missing.includes(kind));
        throw new DrawingsNotSignedError(message, missing);
      }
      throw new DesignMovedOnError(refused.body.error.message, refused.body.error.code);
    },
    keepViews: async (id, versionId, body) => {
      await bodyAt(() => routes.keepViews({ params: { id, versionId }, body }), 200);
    },
    signedSheets: (id, signId, signal) =>
      bodyAt(() => routes.signedSheets({ params: { id, signId }, fetchOptions: { signal } }), 200),
    pdf: async (id, paperId, signal) => {
      const ask = { params: { id, paperId }, fetchOptions: { signal } };
      return (await bodyAt(() => routes.pdf(ask), 200)).download;
    },
    dxf: async (id, paperId, signal) => {
      const ask = { params: { id, paperId }, fetchOptions: { signal } };
      return (await bodyAt(() => routes.dxf(ask), 200)).download;
    },
    sheetPng: async (id, paperId, sheet, signal) => {
      const ask = { params: { id, paperId, sheet }, fetchOptions: { signal } };
      return (await bodyAt(() => routes.sheetPng(ask), 200)).download;
    },
    print: (paperId, grant, signal) =>
      bodyAt(
        () => routes.print({ params: { paperId }, query: { grant }, fetchOptions: { signal } }),
        200,
      ),
  };
}
