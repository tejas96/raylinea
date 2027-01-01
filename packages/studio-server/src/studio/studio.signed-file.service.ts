import { HttpException, HttpStatus, Inject, Injectable } from '@nestjs/common';
import { DESIGN_SIGN_REFUSED, designSignRefusedEnvelope } from '@raylinea/contracts';
import { type DesignSignRefusal, PAPER_CONTENT_TYPES } from '@raylinea/domain';
import { refusalWithFacts } from '@raylinea/server/errors/contract-exception';
import { FileService } from '@raylinea/server/file';

export const signRefused = (refusal: DesignSignRefusal) =>
  refusalWithFacts(designSignRefusedEnvelope, HttpStatus.UNPROCESSABLE_ENTITY, {
    code: DESIGN_SIGN_REFUSED,
    message: 'This sign cannot be kept as it was sent.',
    facts: { refusal },
  });

/** A paper that was signed by hand and added to a design: that of a sign, and a signed roof certificate. */
@Injectable()
export class StudioSignedFileService {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(FileService) private readonly files: FileService) {}

  /** Its type, where it is a confirmed file of this very design that a person can open; else the write is refused. */
  async held(
    tenantId: string,
    designId: string,
    fileId: string,
  ): Promise<(typeof PAPER_CONTENT_TYPES)[number]> {
    const stored = await this.files
      .confirmed(tenantId, fileId, 'design')
      .catch((error: unknown) => {
        // Not there, of another kind, or never uploaded.
        if (error instanceof HttpException) return null;
        throw error;
      });
    const type = PAPER_CONTENT_TYPES.find((each) => each === stored?.contentType);
    if (stored?.subjectRef !== designId || type === undefined) throw signRefused('paper');
    return type;
  }
}
